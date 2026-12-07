"""সালাম, স্যার Part 1 — the renderer.

    .venv/bin/python render.py --stills    # contact sheet, to check the look
    .venv/bin/python render.py --audio     # mix the voice, sfx and bed
    .venv/bin/python render.py --video     # the film

Every frame is a pure function of t. That is what makes the "no frozen frames"
rule enforceable rather than aspirational: if a shot has no motion, the function
cannot produce one, and the stills pass catches it.
"""
import argparse
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, ROOT)

import cine as Cn
import sets as St
import paint as PA
import story as Story
import imageio_ffmpeg
from stick import Figure, Pose, draw_figure, HERO, VILLAIN, FATHER
import shesh.audio as A

W, H, FPS = Cn.W, Cn.H, Cn.FPS
FF = imageio_ffmpeg.get_ffmpeg_exe()
VO = os.path.join(HERE, "vo")
TOTAL = 120.0
NFRAMES = int(TOTAL * FPS)

# ---------------------------------------------------------------- voices
arif_fig = Figure("arif", HERO, 660, identifier="cap")
sikder_fig = Figure("sikder", VILLAIN, 690, identifier="cap")
father_fig = Figure("father", FATHER, 700, identifier="band")

VOICE = {}          # filled by load_voices()
ENV = {}            # per-file loudness envelope at 24 fps


def load_voices():
    for lid, fn, t0 in Story.VO:
        p = os.path.join(VO, fn)
        if not os.path.exists(p):
            continue
        x = A.trim(A.read_mono(p))
        VOICE[lid] = (t0, len(x) / A.SR)
        hop = A.SR // FPS
        rms = np.array([math.sqrt(float(np.mean(x[i * hop:(i + 1) * hop] ** 2)))
                        for i in range(max(1, len(x) // hop))])
        rms = rms / (rms.max() or 1.0)
        rms = np.convolve(rms, np.array([0.22, 0.56, 0.22]), "same")
        ENV[lid] = rms


def mouth_of(t, lid):
    """Mouth opening for a line, with a release so the jaw shuts between words."""
    if lid not in VOICE:
        return 0.0
    t0, dur = VOICE[lid]
    if t < t0 or t > t0 + dur:
        return 0.0
    e = ENV[lid]
    i = int((t - t0) * FPS)
    if i < 0 or i >= len(e):
        return 0.0
    v = float(e[i]) ** 1.2
    p = float(e[max(0, i - 2)]) ** 1.2
    return min(1.0, max(v, 0.45 * p))


def speaking_at(t, lid, pad=0.0):
    if lid not in VOICE:
        return False
    t0, dur = VOICE[lid]
    return t0 - pad <= t <= t0 + dur + pad


def blink_at(t, seed=0.0):
    period = 2.1 + 1.7 * ((math.sin(t * 0.37 + seed) + 1) / 2)
    return 0.0 if (t + seed * 3.1) % period < 2.0 / FPS else 1.0


def active_line(t):
    """Which line owns the mouth at time t (only ever one)."""
    for lid, fn, t0 in Story.VO:
        if speaking_at(t, lid):
            return lid
    return None


# ---------------------------------------------------------------- acting
def arif_pose(t, mood="still", hand_lift=0.0, head_turn=0.0, face=1, tremble=0.0):
    """Arif is cold, not bouncy. Breath, micro-sway, and a tremble on the hands
    only when the script asks for it."""
    breath = math.sin(t * math.tau * 0.26)
    sway = math.sin(t * math.tau * 0.17 + 0.6)
    tr = math.sin(t * 61.0) * tremble
    return Pose(
        lean=0.02 + breath * 0.006,
        head_turn=head_turn + sway * 0.06,
        head_tilt=sway * 0.04,
        arm_n=(-0.18 - hand_lift * 0.9 + sway * 0.03 + tr, 0.30 + hand_lift * 0.5),
        arm_f=(0.18 + sway * 0.03 - tr, 0.30),
        blink=blink_at(t),
        face=face,
    )


def draw_actor(img, fig, pose, origin, t, joint_key="hands", rim_side=1.0):
    """Composite a figure with a contact shadow and a rim pass."""
    fig_img, joints = draw_figure(W, H, fig, pose, origin=origin)
    return Image.alpha_composite(img.convert("RGBA"), fig_img).convert("RGB"), joints


# ---------------------------------------------------------------- shots
def plant(fig, pose, origin, ground_y, tries=3):
    """Draw a figure so its lowest foot rests on `ground_y`.

    Stick figures were floating above their sets because each shot guessed a hip
    origin by eye. This measures the real foot joint and re-draws until the sole
    meets the floor plane, which is the only thing that makes a figure look
    *in* a room rather than pasted onto it.
    """
    ox, oy = origin
    # Solving the ground contact costs a full draw_figure (three full-frame
    # resizes). Cache the solved y offset per (figure, pose signature, ground)
    # so a static shot pays for it once instead of every frame — this was 50 %
    # of the whole render budget.
    key = (id(fig), round(fig.height, 1), round(pose.lean, 3),
           tuple(round(v, 2) for v in pose.arm_n), tuple(round(v, 2) for v in pose.arm_f),
           round(pose.head_turn, 2), round(ground_y, 1))
    cached = _PLANT_CACHE.get(key)
    if cached is not None:
        oy = origin[1] + cached
        im, j = draw_figure(W, H, fig, pose, origin=(ox, oy))
        return im, j
    for _ in range(tries):
        im, j = draw_figure(W, H, fig, pose, origin=(ox, oy))
        low = max(f[1] for f in j["feet"])
        dy = ground_y - low
        if abs(dy) < 2.0:
            break
        oy += dy
    if len(_PLANT_CACHE) > 64:
        _PLANT_CACHE.clear()
    _PLANT_CACHE[key] = oy - origin[1]
    return im, j


def shot_mirror_eyes(t, lt):
    """0-4 s. ONLY the eyes in the mirror, and the line. No intro."""
    base = St.car_interior(t)
    # extreme close on the mirror: crop into the glass so the eyes fill the frame
    mx, my = W * 0.5, 210
    z = 3.15
    eyes = Cn.camera(base, z=z, cx=mx, cy=my + 4 + math.sin(t * 0.7) * 1.2)
    # the eyes themselves, drawn large and still
    img = eyes.copy()
    d = ImageDraw.Draw(img)
    pc = (W / 2, H * 0.46)
    sep = 128
    er = 40
    open_k = 1.0 if blink_at(t) > 0.5 else 0.12
    for s in (-1, 1):
        d.ellipse([pc[0] + s * sep - er, pc[1] - er * open_k,
                   pc[0] + s * sep + er, pc[1] + er * open_k], fill=(232, 240, 240))
        if open_k > 0.5:
            d.ellipse([pc[0] + s * sep - 15, pc[1] - 15, pc[0] + s * sep + 15, pc[1] + 15],
                      fill=(14, 20, 24))
    # a catchlight, the only white in a teal frame besides the eyes
    for s in (-1, 1):
        if open_k > 0.5:
            d.ellipse([pc[0] + s * sep - 24, pc[1] - 24, pc[0] + s * sep - 12, pc[1] - 12],
                      fill=(255, 255, 255))
    img = Cn.fog(img, t, amount=0.10, drift=0.2)
    img = Cn.key_rim(img, key=(0.30, 0.42), rim_power=0.30)
    return img


def shot_car_wide(t, lt):
    """4-8 s: pull back to the whole cabin. Arif at the wheel, the passenger
    laughing on his phone behind."""
    base = St.car_interior(t)
    img = base
    # driver: only his head and shoulders ride in frame, small, at the wheel
    pose = arif_pose(t, hand_lift=0.55, head_turn=0.15)
    img, j1 = draw_actor(img, arif_fig, pose, (W * 0.26, H * 0.60), t)
    # passenger: a silhouette with a lit phone
    sx, sy = W * 0.72, H * 0.50
    d = ImageDraw.Draw(img)
    d.ellipse([sx - 62, sy - 66, sx + 62, sy + 58], fill=(10, 16, 20))
    d.rounded_rectangle([sx - 118, sy + 30, sx + 118, H], radius=40, fill=(10, 16, 20))
    # the phone: a legal bright thing
    ph = (sx + 40, sy + 40)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(120, 0, -8):
        a = int(40 * (1 - r / 120) ** 2)
        gd.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=(180, 214, 230, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([ph[0] - 20, ph[1] - 34, ph[0] + 20, ph[1] + 34], radius=6,
                        fill=(196, 226, 240))
    img = Cn.key_rim(img, key=(0.22, 0.18))
    img = Cn.protect(img, [(ph[0], ph[1], 1.0, (190, 222, 236))], radius=110, keep=0.60)
    PROTECT["spots"] = [(ph[0], ph[1], 1.0, (200, 230, 244))]
    return img


def shot_tv_news(t, lt):
    base = St.newsroom(t)
    img = base
    # the CRT headline, in Bangla, on the screen
    cx, cy = W * 0.5, H * 0.40
    img = Cn.text(img, "ব্রেকিং নিউজ", 34, cy - 96, (240, 238, 232), xc=cx)
    for i, ln in enumerate(["ভবন ধসে দুর্নীতি,", "হিসাবরক্ষক রহিম", "উদ্দিন গ্রেপ্তার"]):
        img = Cn.text(img, ln, 27, cy - 40 + i * 40, (226, 232, 226), xc=cx)
    img = Cn.key_rim(img, key=(0.5, 0.36), rim_power=0.35)
    img = Cn.protect(img, [(cx, cy, 1.0, (30, 54, 60))], radius=300, keep=0.45)
    return img


def shot_arrest(t, lt):
    """Father in cuffs in the crowd, boy watching. The crowd is silhouettes; the
    father is the only green in the film."""
    base = St.newsroom(t, tv_on=0.4)
    base = Image.blend(base, Cn.darkness(), 0.45)
    img = base.convert("RGBA")
    crowd = St.crowd_silhouettes(y=H * 0.72)
    img = Image.alpha_composite(img, crowd).convert("RGB")

    # father: small, centre, walking slowly forward under the crowd line
    fp = Pose(
        lean=0.10,
        arm_n=(-0.34, -0.55), arm_f=(-0.30, -0.58),   # hands together, cuffed
        leg_n=(0.30, 0.0), leg_f=(-0.28, 0.0),
        blink=1.0, mouth_shape="line", face=1,
    )
    img, jf = draw_actor(img, father_fig, fp,
                         (W * 0.50 + math.sin(lt * 0.9) * 6, H * 0.50), t)

    # the boy: smaller, foreground, back to us — just blue shoulders
    bimg, _ = draw_figure(W, H, Figure("boy", HERO, 420, identifier="cap"),
                          Pose(face=-1, blink=1.0), origin=(W * 0.22, H * 0.86))
    img = Image.alpha_composite(img.convert("RGBA"), bimg).convert("RGB")

    # flashlight bursts from the press
    for i in range(2):
        k = (math.sin(t * 5.0 + i * 2.4) + 1) / 2
        if k > 0.86:
            img = Cn.flash(img, 0.16 * (k - 0.86) / 0.14)
    img = Cn.key_rim(img, key=(0.44, 0.30), rim_power=0.5)
    return img


def shot_door(t, lt):
    """The cell door closing. The last thing the father says is already heard."""
    img = Cn.darkness()
    # a corridor of bars, closing — painted steel, not a barcode
    k = Cn.clamp01(lt / 6.0)
    gap = W * (0.62 - 0.34 * Cn.ease(k))
    x0 = W / 2 - gap / 2
    img = PA.overlay_plane(img, [(x0, -20), (x0 + gap, -20), (x0 + gap, H + 20),
                                 (x0, H + 20)],
                           (0.055, 0.090, 0.105), seed=431, blur=11, breakup=0.40)
    img = PA.overlay_glow(img, (W * 0.5, H * 0.30), 400, (0.10, 0.17, 0.19),
                          power=0.30, seed=432, squash=1.1)
    for i in range(7):
        bx = x0 + i * gap / 7
        img = PA.overlay_plane(img, [(bx - 9, -20), (bx + 9, -20), (bx + 9, H + 20),
                                     (bx - 9, H + 20)],
                               (0.020, 0.034, 0.042), seed=433 + i, blur=6, breakup=0.35)
    img = PA.overlay_plane(img, [(-40, -20), (x0, -20), (x0, H + 20), (-40, H + 20)],
                           (0.020, 0.034, 0.042), seed=441, blur=9, breakup=0.40)
    img = PA.overlay_plane(img, [(x0 + gap, -20), (W + 40, -20), (W + 40, H + 20),
                                 (x0 + gap, H + 20)],
                           (0.020, 0.034, 0.042), seed=442, blur=9, breakup=0.40)
    # the father's silhouette behind the bars, shrinking into the dark
    fi = Cn.clamp01(1.0 - lt / 5.2)
    if fi > 0.02:
        f, _ = draw_figure(W, H, Figure("f", FATHER, 520, identifier="band"),
                           Pose(lean=0.14, head_tilt=0.2, blink=1.0, mouth_shape="line"),
                           origin=(W * 0.5, H * 0.52))
        import PIL.ImageEnhance as IE
        f = IE.Brightness(f).enhance(0.55 + 0.85 * fi)
        img = Image.alpha_composite(img.convert("RGBA"), f).convert("RGB")
    img = Cn.key_rim(img, key=(0.5, 0.2), rim_power=0.25)
    return img


def shot_crowd_gone(t, lt):
    base = St.newsroom(t, tv_on=0.0)
    base = Image.blend(base, Cn.darkness(), 0.55)
    img = base
    bimg, _ = draw_figure(W, H, Figure("boy", HERO, 560, identifier="cap"),
                          Pose(face=-1, lean=0.16, head_tilt=0.22, blink=blink_at(t),
                               mouth_shape="frown", arm_n=(0.05, 0.10), arm_f=(-0.05, 0.10)),
                          origin=(W * 0.48, H * 0.60))
    img = Image.alpha_composite(img.convert("RGBA"), bimg).convert("RGB")
    img = Cn.key_rim(img, key=(0.30, 0.22), rim_power=0.45)
    return img


def shot_bathroom(t, lt):
    """Shaving. Trembling hands. The mirror is the shot."""
    img = St.bathroom(t)
    # Arif seen in the mirror, facing us
    pose = arif_pose(t, hand_lift=0.95, tremble=0.10, head_turn=0.0, face=1)
    fig_img, joints = draw_figure(W, H, arif_fig, pose,
                                  origin=(W * 0.50, H * 0.44))
    # mirror reflection sits inside the glass, so tint and clip it
    glass = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glass)
    mw, mh = W * 0.66, H * 0.52
    gd.rounded_rectangle([W * 0.50 - mw / 2 + 14, H * 0.40 - mh / 2 + 14,
                          W * 0.50 + mw / 2 - 14, H * 0.40 + mh / 2 - 14],
                         radius=20, fill=255)
    fig_img.putalpha(Image.composite(fig_img.split()[3], Image.new("L", (W, H), 0), glass))
    img = Image.alpha_composite(img.convert("RGBA"), fig_img).convert("RGB")
    img = Cn.key_rim(img, key=(0.12, 0.12), rim_power=0.55)
    return img


def shot_id_card(t, lt):
    """Macro on the new identity card. The name change is the inciting act."""
    img = Cn.darkness()
    # card, filling most of the frame but the shot pushes in
    cw, ch = W * 0.82, H * 0.44
    cx, cy = W * 0.5, H * 0.44
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2],
                        radius=26, fill=(16, 28, 34), outline=(56, 84, 92), width=5)
    # photo box
    d.rounded_rectangle([cx - cw * 0.42, cy - ch * 0.34, cx - cw * 0.10, cy + ch * 0.30],
                        radius=10, fill=(24, 40, 46))
    # a tiny blue bust in the photo
    d.ellipse([cx - cw * 0.31, cy - ch * 0.24, cx - cw * 0.21, cy - ch * 0.06], fill=HERO)
    d.rounded_rectangle([cx - cw * 0.35, cy - ch * 0.04, cx - cw * 0.17, cy + ch * 0.28],
                        radius=18, fill=HERO)
    # the name
    img = Cn.text(img, "কবির হোসেন", 52, cy - ch * 0.14, (232, 240, 240), xc=cx + cw * 0.14)
    img = Cn.text(img, "ড্রাইভার", 30, cy + ch * 0.02, (120, 190, 210), xc=cx + cw * 0.14)
    img = Cn.text(img, "পরিচয়পত্র", 24, cy + ch * 0.24, (90, 120, 130), xc=cx + cw * 0.14)
    # the card is held, so it trembles very slightly
    img = Cn.camera(img, z=1.0 + 0.06 * Cn.ease(lt / 7.0),
                    cx=cx, cy=cy + math.sin(t * 1.4) * 1.5)
    img = Cn.key_rim(img, key=(0.18, 0.20), rim_power=0.4)
    return img


def shot_office(t, lt):
    """Sikder's office. Low angle: he has the power. His hand on Arif's shoulder."""
    img = St.office(t)
    # Sikder, big, from a low angle — the camera sits near his knees
    sp = Pose(lean=-0.04, arm_n=(-0.72, -0.62), arm_f=(0.22, 0.20),
              blink=blink_at(t, 1.7), head_turn=-0.12, face=-1,
              mouth=mouth_of(t, "v01"))
    # feet must reach the office floor plane (~0.84H), not float above it
    s_img, sj = plant(sikder_fig, sp, (W * 0.56, H * 0.545), H * 0.845)
    img = Image.alpha_composite(img.convert("RGBA"), s_img).convert("RGB")
    # Arif, small, foreground left, seen from behind and below
    ap = arif_pose(t, hand_lift=0.10, head_turn=-0.2, face=1)
    a_img, aj = plant(Figure("a2", HERO, 780, identifier="cap"), ap,
                      (W * 0.22, H * 0.655), H * 0.905)
    img = Image.alpha_composite(img.convert("RGBA"), a_img).convert("RGB")
    img = Cn.key_rim(img, key=(0.78, 0.58), rim=(0.10, 0.30), rim_power=0.55)
    return img


def shot_dashcam(t, lt):
    """Macro: the recorder's red light under the dash. The only bright thing."""
    img = Cn.darkness()
    # dashboard underside
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, H * 0.28], fill=(9, 15, 19))
    d.line([(0, H * 0.28), (W, H * 0.28)], fill=(30, 48, 54), width=4)
    d.rectangle([0, H * 0.86, W, H], fill=(11, 18, 22))
    # the recorder: a small slab with a grille and a red LED
    rx, ry = W * 0.50, H * 0.52
    rw, rh = 210, 132
    d.rounded_rectangle([rx - rw / 2, ry - rh / 2, rx + rw / 2, ry + rh / 2],
                        radius=12, fill=(46, 56, 62), outline=(120, 140, 146), width=5)
    for i in range(6):
        d.rectangle([rx - rw * 0.34, ry - rh * 0.28 + i * 12,
                     rx + rw * 0.10, ry - rh * 0.28 + i * 12 + 5], fill=(18, 24, 28))
    # the LED, pulsing like a recording light
    pulse = 0.55 + 0.45 * (math.sin(t * 4.2) > 0.2)
    led = (rx + rw * 0.30, ry - rh * 0.10)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(230, 0, -10):
        a = int(78 * pulse * (1 - r / 230) ** 2)
        gd.ellipse([led[0] - r, led[1] - r, led[0] + r, led[1] + r], fill=(255, 40, 34, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    d.ellipse([led[0] - 15, led[1] - 15, led[0] + 15, led[1] + 15], fill=(255, 56, 46))
    d.ellipse([led[0] - 6, led[1] - 6, led[0] + 6, led[1] + 6], fill=(255, 190, 180))
    # a small torch pool on the recorder so it is legible, not a black hole
    torch = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(torch)
    for r in range(520, 0, -20):
        a = int(30 * (1 - r / 520) ** 1.5)
        td.ellipse([rx - r, ry - r * 0.8, rx + r, ry + r * 0.8], fill=(150, 185, 195, a))
    img = Image.alpha_composite(img.convert("RGBA"), torch).convert("RGB")
    img = Cn.key_rim(img, key=(0.5, 0.5), rim_power=0.30)
    img = Cn.protect(img, [(led[0], led[1], 1.0, (255, 60, 50))], radius=170, keep=0.75)
    PROTECT["spots"] = [(led[0], led[1], 1.0, (255, 70, 58))]
    return img


def shot_night_drop(t, lt):
    """The bag on the seat. Empty road. He is told to deliver it."""
    img = St.car_exterior_dark(t)
    # the open rear door: painted, soft-edged, not a vector wedge
    img = PA.overlay_plane(img, [(W * 0.56, H * 0.52), (W * 0.86, H * 0.44),
                                 (W * 0.92, H * 0.62), (W * 0.60, H * 0.70)],
                           (0.028, 0.048, 0.058), seed=401, blur=13, breakup=0.45)
    # the car body around the doorway, so the door sits in a vehicle
    img = PA.overlay_plane(img, [(W * 0.50, H * 0.70), (W * 0.95, H * 0.635),
                                 (W * 0.99, H * 0.80), (W * 0.47, H * 0.82)],
                           (0.020, 0.034, 0.044), seed=402, blur=11, breakup=0.45)
    # the bag on the seat, lit from the left
    bx, by = W * 0.70, H * 0.56
    img = PA.overlay_blob(img, [bx - 96, by - 60, bx + 96, by + 34],
                          (0.095, 0.125, 0.140), seed=403, blur=9, alpha=0.95)
    img = PA.overlay_plane(img, [(bx - 96, by - 22), (bx + 96, by - 34),
                                 (bx + 96, by - 6), (bx - 96, by + 6)],
                           (0.055, 0.078, 0.090), seed=404, blur=7, breakup=0.4)
    img = PA.overlay_textured(img, (bx - 96, by - 60, bx + 96, by + 34), seed=405,
                              amount=0.28, cells=6)
    # zip pull, a small hard detail is fine
    d = ImageDraw.Draw(img)
    d.rectangle([bx - 18, by - 14, bx + 18, by + 2], fill=(88, 100, 104))
    # Arif standing at the door, back to us
    a_img, _ = draw_figure(W, H, Figure("a3", HERO, 640, identifier="cap"),
                           Pose(face=-1, lean=0.16, arm_n=(-0.55, -0.35),
                                arm_f=(0.20, 0.15), blink=blink_at(t)),
                           origin=(W * 0.34, H * 0.50))
    img = Image.alpha_composite(img.convert("RGBA"), a_img).convert("RGB")
    img = Cn.key_rim(img, key=(0.16, 0.30), rim=(0.9, 0.5), rim_power=0.65)
    return img


def shot_bag_open(t, lt):
    """The zip, the file, the forged signatures. Music off: breathing and zips.

    This is a pure practical-light shot: one interior lamp above the bag. The
    first version relied on a torch added before the grade, which the grade ate;
    here the bag and file are painted bright enough to survive it and a lamp spot
    is registered so they come back afterwards.
    """
    # the room behind is painted dark, then the bag is *laid on* as paint
    img = PA.to_img(PA.blank((0.035, 0.055, 0.065)))
    img = PA.overlay_glow(img, (W * 0.50, H * 0.34), 620, (0.30, 0.40, 0.42),
                          power=0.22, seed=411, squash=0.9)
    # the open bag, seen from above, filling the frame
    img = PA.overlay_plane(img, [(W * 0.11, H * 0.27), (W * 0.89, H * 0.27),
                                 (W * 0.92, H * 0.85), (W * 0.08, H * 0.85)],
                           (0.28, 0.33, 0.35), seed=412, blur=16, breakup=0.40)
    img = PA.overlay_textured(img, (0, int(H * 0.24), W, int(H * 0.88)), seed=413,
                              amount=0.34, cells=9)
    # the bag's stitched edge catches the lamp
    img = PA.overlay_blob(img, [W * 0.09, H * 0.25, W * 0.91, H * 0.30],
                          (0.42, 0.48, 0.50), seed=414, blur=14, alpha=0.55)
    # unzipped mouth of the bag: a dark void, soft edges
    img = PA.overlay_blob(img, [W * 0.15, H * 0.31, W * 0.85, H * 0.51],
                          (0.045, 0.062, 0.072), seed=415, blur=18, alpha=0.98)
    # the file, sliding out over time — paper is a painted plane now
    k = Cn.clamp01(lt / 5.0)
    fy = H * (0.40 + 0.16 * Cn.ease(k))
    fw, fh = W * 0.56, H * 0.30
    img = PA.overlay_plane(img, [(W / 2 - fw / 2, fy - fh / 2), (W / 2 + fw / 2 - 8, fy - fh / 2 + 6),
                                 (W / 2 + fw / 2, fy + fh / 2), (W / 2 - fw / 2 + 6, fy + fh / 2 - 4)],
                           (0.80, 0.79, 0.73), seed=416, blur=6, breakup=0.22)
    img = PA.overlay_textured(img, (int(W / 2 - fw / 2), int(fy - fh / 2),
                                    int(W / 2 + fw / 2), int(fy + fh / 2)),
                              seed=417, amount=0.16, cells=7)
    # forged signature practice lines
    d = ImageDraw.Draw(img)
    for i in range(5):
        yy = fy - fh * 0.34 + i * fh * 0.16
        d.line([(W / 2 - fw * 0.38, yy), (W / 2 + fw * 0.38, yy)], fill=(120, 132, 130), width=2)
        d.line([(W / 2 - fw * 0.30, yy - 6), (W / 2 + fw * 0.10, yy + 4)],
               fill=(48, 56, 60), width=3)
    img = Cn.key_rim(img, key=(0.5, 0.36), rim_power=0.38)
    PROTECT["spots"] = [(W * 0.5, H * 0.56, 1.0, (215, 214, 200)),
                        (W * 0.5, H * 0.44, 0.8, (150, 165, 168))]
    return img


def shot_note(t, lt):
    """Slow zoom onto the handwritten note. The reveal of the whole film."""
    img = Cn.darkness()
    # the note, a torn scrap — painted, with fibre texture and a soft lit edge
    nw, nh = W * 0.70, H * 0.40
    cx, cy = W * 0.5, H * 0.44
    img = PA.overlay_glow(img, (cx, cy), 520, (0.30, 0.34, 0.32), power=0.20, seed=421)
    img = PA.overlay_plane(img, [(cx - nw / 2, cy - nh / 2 + 12), (cx + nw / 2 - 8, cy - nh / 2),
                                 (cx + nw / 2, cy + nh / 2 - 10), (cx - nw / 2 + 10, cy + nh / 2)],
                           (0.78, 0.75, 0.68), seed=422, blur=7, breakup=0.26)
    img = PA.overlay_textured(img, (int(cx - nw / 2), int(cy - nh / 2),
                                    int(cx + nw / 2), int(cy + nh / 2)),
                              seed=423, amount=0.20, cells=8)
    img = PA.overlay_grime(img, (int(cx - nw / 2), int(cy - nh / 2),
                                 int(cx + nw / 2), int(cy + nh / 2)), seed=424, amount=0.30)
    d = ImageDraw.Draw(img)
    # the handwriting
    img = Cn.text(img, "কাজ শেষ।", 46, cy - nh * 0.20, (34, 30, 28), xc=cx)
    img = Cn.text(img, "টাকা পাঠিয়ে দিও।", 42, cy + nh * 0.02, (34, 30, 28), xc=cx)
    img = Cn.text(img, "— মামা", 40, cy + nh * 0.24, (34, 30, 28), xc=cx)
    # slow zoom, the signature moment of the act
    z = 1.0 + 0.55 * Cn.ease(lt / 11.0)
    img = Cn.camera(img, z=z, cx=cx, cy=cy - nh * 0.05)
    img = Cn.key_rim(img, key=(0.5, 0.4), rim_power=0.18)
    return img


def shot_phone_stare(t, lt):
    """He is stone. The phone rings: মামা ❤️."""
    img = Cn.darkness()
    d = ImageDraw.Draw(img)
    # Arif, close, face lit only by the phone from below
    pose = arif_pose(t, hand_lift=1.35, head_turn=0.0, tremble=0.05, face=1)
    pose.arm_n = (-1.35, -1.05)
    fig_img, joints = draw_figure(W, H, Figure("a4", HERO, 900, identifier="cap"),
                                  pose, origin=(W * 0.50, H * 0.70))
    img = Image.alpha_composite(img.convert("RGBA"), fig_img).convert("RGB")
    # the phone in his hand, screen up
    hx, hy = joints["hands"][0]
    ph = (hx, hy - 40)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(300, 0, -12):
        a = int(58 * (1 - r / 300) ** 2)
        gd.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=(180, 214, 232, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([ph[0] - 46, ph[1] - 80, ph[0] + 46, ph[1] + 80], radius=10,
                        fill=(198, 226, 240))
    img = Cn.text(img, "মামা", 26, ph[1] - 20, (26, 34, 40), xc=ph[0], outline=0)
    img = Cn.text(img, "❤️", 20, ph[1] + 22, (200, 60, 60), xc=ph[0], outline=0)
    img = Cn.key_rim(img, key=(0.5, 0.6), rim_power=0.12)
    img = Cn.protect(img, [(ph[0], ph[1], 1.0, (198, 228, 240))], radius=210, keep=0.62)
    PROTECT["spots"] = [(ph[0], ph[1], 1.0, (206, 236, 248))]
    return img


def shot_sikder_back(t, lt):
    """The rear door opens. Sikder rises out of the dark holding the recorder."""
    img = St.car_exterior_dark(t)
    # the door swings wider
    d = ImageDraw.Draw(img)
    d.polygon([(W * 0.56, H * 0.52), (W * 0.94, H * 0.40), (W * 0.99, H * 0.66),
               (W * 0.60, H * 0.74)], fill=(6, 10, 14))
    # Sikder emerging: rises and grows over the shot
    rise = Cn.ease(lt / 3.6)
    scale = 0.55 + 0.45 * rise
    f = Figure("sk", VILLAIN, 620 * scale, identifier="cap")
    sp = Pose(lean=-0.03, arm_n=(-0.42, -0.85), arm_f=(0.26, 0.20),
              blink=1.0, face=-1, head_turn=-0.1, mouth_shape="line")
    s_img, sj = plant(f, sp, (W * 0.74, H * (0.62 - 0.05 * rise)), H * 0.855)
    img = Image.alpha_composite(img.convert("RGBA"), s_img).convert("RGB")
    # the recorder in his hand, red light on
    hx, hy = sj["hands"][0]
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(180, 0, -10):
        a = int(64 * (1 - r / 180) ** 2)
        gd.ellipse([hx - r, hy - r, hx + r, hy + r], fill=(255, 44, 38, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([hx - 26, hy - 18, hx + 26, hy + 18], radius=4, fill=(26, 30, 34))
    d.ellipse([hx + 14, hy - 6, hx + 24, hy + 4], fill=(255, 60, 50))
    img = Cn.key_rim(img, key=(0.16, 0.30), rim=(0.74, 0.5), rim_power=0.75)
    img = Cn.protect(img, [(hx, hy, 1.0, (255, 60, 50))], radius=150, keep=0.7)
    PROTECT["spots"] = [(hx, hy, 1.0, (255, 74, 62))]
    return img


def shot_sikder_close(t, lt):
    """Push in on the cold smile, then the whisper."""
    img = Cn.darkness()
    sp = Pose(lean=-0.02, arm_n=(-0.55, -0.75), arm_f=(0.24, 0.18),
              blink=blink_at(t, 2.3), head_turn=-0.05, face=-1,
              mouth=mouth_of(t, "v02"), mouth_shape="line", brow=-0.3)
    fig_img, _ = draw_figure(W, H, Figure("sk2", VILLAIN, 980, identifier="cap"),
                             sp, origin=(W * 0.50, H * 0.34))
    img = Image.alpha_composite(img.convert("RGBA"), fig_img).convert("RGB")
    z = 1.0 + 0.30 * Cn.ease(lt / 7.0)
    img = Cn.camera(img, z=z, cx=W * 0.5, cy=H * 0.40)
    img = Cn.key_rim(img, key=(0.20, 0.20), rim=(0.88, 0.34), rim_power=0.95)
    return img


def shot_black(t, lt):
    """Two seconds of total silence. Black, and one red dot fading."""
    img = Cn.darkness()
    k = 1.0 - Cn.clamp01(lt / 2.0)
    if k > 0.01:
        d = ImageDraw.Draw(img)
        d.ellipse([W / 2 - 7, H / 2 - 7, W / 2 + 7, H / 2 + 7],
                  fill=(int(50 * k), int(10 * k), int(10 * k)))
    return img


def shot_end_card(t, lt):
    img = Cn.darkness()
    img = Cn.text(img, "পার্ট ২", 60, H * 0.36, (232, 66, 60), xc=W / 2)
    img = Cn.text(img, "মামা কেন?", 76, H * 0.44, (236, 242, 244), xc=W / 2)
    img = Cn.text(img, "ফলো করুন", 34, H * 0.60, (120, 190, 210), xc=W / 2)
    img = Cn.text(img, "পরের পার্ট মিস করবেন না", 28, H * 0.645, (90, 120, 130), xc=W / 2)
    return img


DISPATCH = {
    "mirror_eyes": shot_mirror_eyes,
    "car_wide": shot_car_wide,
    "tv_news": shot_tv_news,
    "arrest": shot_arrest,
    "door": shot_door,
    "crowd_gone": shot_crowd_gone,
    "bathroom": shot_bathroom,
    "id_card": shot_id_card,
    "office": shot_office,
    "dashcam": shot_dashcam,
    "night_drop": shot_night_drop,
    "bag_open": shot_bag_open,
    "note": shot_note,
    "phone_stare": shot_phone_stare,
    "sikder_back": shot_sikder_back,
    "sikder_close": shot_sikder_close,
    "black": shot_black,
    "end_card": shot_end_card,
}

CAMERA = {
    "slow_push":  lambda lt, dur: 1.0 + 0.10 * Cn.ease(lt / dur),
    "pull_back":  lambda lt, dur: 1.16 - 0.12 * Cn.ease(lt / dur),
    "push":       lambda lt, dur: 1.0 + 0.14 * Cn.ease(lt / dur),
    "track":      lambda lt, dur: 1.06,
    "slow_zoom":  lambda lt, dur: 1.02 + 0.06 * Cn.ease(lt / dur),
    "hold_drift": lambda lt, dur: 1.0 + 0.03 * Cn.ease(lt / dur),
    "mirror":     lambda lt, dur: 1.0 + 0.07 * Cn.ease(lt / dur),
    "macro":      lambda lt, dur: 1.12 - 0.10 * Cn.ease(lt / dur),
    "low_angle":  lambda lt, dur: 1.0 + 0.08 * Cn.ease(lt / dur),
    "reveal":     lambda lt, dur: 1.18 - 0.16 * Cn.ease(lt / dur),
    "push_in":    lambda lt, dur: 1.0 + 0.16 * Cn.ease(lt / dur),
    "hold_tension": lambda lt, dur: 1.0 + 0.02 * Cn.ease(lt / dur),
    "none":       lambda lt, dur: 1.0,
}


def shot_at(t):
    for (t0, t1, name, cam, note) in Story.SHOTS:
        if t0 <= t < t1:
            return t0, t1, name, cam, note
    return Story.SHOTS[-1]


def brightness_guard(img):
    """Enforce the colour law: nothing is bright except the recorder light and a
    phone screen. If the frame is too bright overall, pull it back."""
    a = np.asarray(img).astype(np.float32) / 255.0
    lum = a.mean(2)
    bright = float((lum > 0.72).mean())
    if bright > 0.02:
        a = np.clip(a * (1.0 - min(0.35, (bright - 0.02) * 6)), 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8))


# bright things that must survive the grade: filled by each shot function
_PLANT_CACHE = {}
PROTECT = {}


def frame(t):
    t0, t1, name, cam, note = shot_at(t)
    lt = t - t0
    dur = max(0.001, t1 - t0)
    PROTECT.clear()
    img = DISPATCH[name](t, lt)
    spots = list(PROTECT.get("spots", []))

    # camera: the shot's own move, plus a real handheld
    z = CAMERA[cam](lt, dur)
    hx, hy, hr = Cn.handheld(t, amp=0.7 if cam != "hold_tension" else 1.0)
    img = Cn.camera(img, z=z, shake=(hx, hy), roll=hr)
    if name not in ("black", "end_card"):
        img = Cn.teal_grade(img, strength=1.0)
        # the colour law, restated after the grade: only these two things are bright
        if spots:
            img = Cn.protect(img, spots, radius=190, keep=0.70)
    img = Cn.grain(img, int(t * FPS))
    img = Cn.vignette(img, power=1.0)
    img = brightness_guard(img)

    # subtitles: narration, then Sikder's own lines
    for (s0, s1, txt, key) in Story.SUBS:
        if s0 <= t < s1:
            img = Cn.subtitle(img, txt, key=key)
            break
    for (s0, s1, txt, key) in Story.SINDER_SUBS:
        if s0 <= t < s1:
            img = Cn.subtitle(img, txt, key=key, keycol=(255, 120, 110))
            break

    # titles
    for (s0, s1, main, sub) in Story.TITLES:
        if s0 <= t < s1:
            k = Cn.clamp01((t - s0) / 0.6) * Cn.clamp01((s1 - t) / 0.6)
            img = Cn.text(img, main, 76, H * 0.30, (238, 244, 246), xc=W / 2,
                          alpha=int(255 * k))
            img = Cn.text(img, sub, 34, H * 0.335, (150, 210, 225), xc=W / 2,
                          alpha=int(255 * k))
    if name == "end_card":
        img = Cn.flash(img, max(0.0, 0.45 - (t - t0) * 2.0))
    return img


# ---------------------------------------------------------------- audio
def build_audio():
    import shesh.audio as Sa
    plan = []
    for lid, fn, t0 in Story.VO:
        p = os.path.join(VO, fn)
        if os.path.exists(p):
            plan.append((t0, p))

    # bed: a low drone for the whole film, ducked hard where the script asks
    bed = Sa.drone(TOTAL, freqs=(46.0, 69.0)) if hasattr(Sa, "drone") else None
    out = os.path.join(HERE, "salam_mix.mp3")
    fx = []
    # heartbeat in the hook
    if hasattr(Sa, "heartbeat"):
        for i in range(6):
            fx.append((0.8 + i * 0.92, "heartbeat"))
    # zips in the discovery scene
    if hasattr(Sa, "feedback"):
        pass
    Sa.build(out, TOTAL, plan, silences=Story.SILENCE, voice_gain=1.0,
             mix_gain=0.55, beats=[], fx=fx, fade_out=1.2)
    return out


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", action="store_true")
    ap.add_argument("--audio", action="store_true")
    ap.add_argument("--video", action="store_true")
    ap.add_argument("--range", nargs=2, type=float, metavar=("A", "B"),
                    help="render only seconds A..B to salam_seg.mp4")
    a = ap.parse_args()
    load_voices()

    if a.audio:
        print("audio ->", build_audio())
        return

    if a.stills:
        ts = [1.0, 3.0, 6.0, 10.0, 17.0, 26.0, 32.0, 39.0, 45.0, 52.0, 60.0,
              68.0, 78.0, 88.0, 98.0, 103.0, 108.0, 115.0, 119.0]
        tiles = []
        for t0 in ts:
            im = frame(t0).resize((W // 5, H // 5), Image.LANCZOS)
            tiles.append((t0, im))
        cols = 6
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * W // 5, rows * H // 5), (0, 0, 0))
        d = ImageDraw.Draw(sheet)
        for i, (t0, im) in enumerate(tiles):
            x, y = (i % cols) * W // 5, (i // cols) * H // 5
            sheet.paste(im, (x, y))
            d.text((x + 4, y + 4), f"{t0:.0f}s", fill=(255, 80, 80))
        p = os.path.join(ROOT, "build", "_salam_sheet.png")
        os.makedirs(os.path.dirname(p), exist_ok=True)
        sheet.save(p)
        print("sheet ->", p)
        return

    if a.range:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        a0, b0 = a.range
        f0, f1 = int(round(a0 * FPS)), int(round(b0 * FPS))
        seg = os.path.join(HERE, "salam_seg.mp4")
        p = subprocess.Popen([ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                              "-c:v", "libx264", "-crf", "20", "-preset", "medium",
                              "-pix_fmt", "yuv420p", seg],
                             stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL)
        for i in range(f0, f1):
            p.stdin.write(np.asarray(frame(i / FPS)).tobytes())
            if i % 24 == 0:
                print(f"  {i}/{f1}", flush=True)
        p.stdin.close(); p.wait()
        print("seg ->", seg)
        return

    if a.video:
        import imageio_ffmpeg
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        # Chunked + resumable. A single 2880-frame run on a 4 GB box got killed
        # at frame 960 with no output, losing 40 minutes. Each chunk is its own
        # mp4; the chunks are concatenated at the end.
        chunk = int(os.environ.get("SALAM_CHUNK", "240"))
        start = int(os.environ.get("SALAM_START", "0"))
        segdir = os.path.join(HERE, "seg")
        os.makedirs(segdir, exist_ok=True)
        for c0 in range(start, NFRAMES, chunk):
            c1 = min(c0 + chunk, NFRAMES)
            seg = os.path.join(segdir, f"seg_{c0:04d}_{c1:04d}.mp4")
            if os.path.exists(seg) and os.path.getsize(seg) > 1000:
                print(f"  skip {c0}-{c1}", flush=True)
                continue
            p = subprocess.Popen([ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                                  "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                  "-c:v", "libx264", "-crf", "20", "-preset", "veryfast",
                                  "-pix_fmt", "yuv420p", seg],
                                 stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                                 stderr=subprocess.DEVNULL)
            for i in range(c0, c1):
                p.stdin.write(np.asarray(frame(i / FPS)).tobytes())
                if i % 48 == 0:
                    print(f"  {i}/{NFRAMES}", flush=True)
            p.stdin.close()
            p.wait()
            print(f"  chunk {c0}-{c1} done", flush=True)
        lst = os.path.join(segdir, "list.txt")
        with open(lst, "w") as fh:
            for c0 in range(0, NFRAMES, chunk):
                c1 = min(c0 + chunk, NFRAMES)
                fh.write(f"file '{segdir}/seg_{c0:04d}_{c1:04d}.mp4'\n")
        raw = os.path.join(HERE, "salam_raw.mp4")
        subprocess.run([ff, "-y", "-f", "concat", "-safe", "0", "-i", lst,
                        "-c", "copy", raw], check=True)
        print("raw ->", raw)
        return

    if False:
        p = subprocess.Popen([ff, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                              "-c:v", "libx264", "-crf", "20", "-preset", "medium",
                              "-pix_fmt", "yuv420p", raw],
                             stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL)
        for i in range(NFRAMES):
            p.stdin.write(np.asarray(frame(i / FPS)).tobytes())
            if i % 240 == 0:
                print(f"  {i}/{NFRAMES}", flush=True)
        p.stdin.close()
        p.wait()
        print("raw ->", raw)
        return


if __name__ == "__main__":
    main()
