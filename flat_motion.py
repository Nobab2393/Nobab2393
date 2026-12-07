"""Flat-vector house style: animated sample.

Frontal only, by the style's own rules (style_ref/STYLE_FLAT.md). So motion is
squash, sway, and rotation at the neck — never a walk that implies depth.
Mouth is three states, switched from the voice envelope and never interpolated:
interpolating a flat mouth reads as chewing rather than speech.

    .venv/bin/python flat_motion.py    -> output/flat_style_sample.mp4
"""
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio_ffmpeg
import flatcast as F
import shesh.audio as A

W, H, FPS = 1080, 1350, 30
DUR = 6.0
N = int(DUR * FPS)
FF = imageio_ffmpeg.get_ffmpeg_exe()

# ------------------------------------------------------------------ voice
x = A.trim(A.read_mono("shesh/vo/n01_b1.mp3"))
hop = A.SR // FPS
env = np.abs(x)
rms = np.array([math.sqrt(float(np.mean(env[i * hop:(i + 1) * hop] ** 2)))
                for i in range(max(1, len(env) // hop))])
rms = rms / (rms.max() or 1.0)


def mouth_state(t):
    """Three states: 0 shut, 1 half, 2 open. Snapped, never blended."""
    i = int(t * FPS)
    if i >= len(rms):
        return 0
    v = float(rms[i])
    if v < 0.20:
        return 0
    if v < 0.52:
        return 1
    return 2


def blink_at(t):
    """Irregular: 2.2-3.4 s. A fixed interval reads as a machine."""
    period = 2.2 + 1.2 * ((math.sin(t * 0.37) + 1) / 2)
    ph = (t + 1.1) % period
    return 0.10 if ph < 2.0 / FPS else 1.0


# ------------------------------------------------------------------ build one
def build_character(look, mouth, blink, raise_hand, lean):
    """Draw a character at a given expression.

    Every piece is re-drawn per state rather than rotated as a flat image: a
    flat-vector head that merely rotates shows its jaw sliding off the neck.
    Redrawing costs ~30 ms and keeps the outline weight identical everywhere.
    """
    cx = W * 0.5
    head_cy = H * 0.255 + lean * 5
    head_h = H * 0.275
    head_w = head_h / 1.75
    hw, hh = head_w * 0.5, head_h * 0.5
    lw = max(3, int(round(W * 0.0064)))
    lw2 = max(2, int(round(W * 0.0028)))

    sh_y = head_cy + hh * 0.80 + head_h * 0.155
    sh_x = W * 0.315
    hem = H * 0.965

    c = F.Canvas(W, H)
    bg = F.Canvas(W, H)
    # ground: a warm flat field with one big soft disc behind the head
    bg.d.rectangle([0, 0, W * 3, H * 3], fill=F.GROUNDS[look.ground] + (255,))
    bg.ellipse(cx, head_cy + hh * 0.5, W * 0.42, W * 0.42,
               tuple(int(v * 0.93) for v in F.GROUNDS[look.ground]), stroke=False)
    out = bg.img.copy()

    # neck
    c.blob([(cx - head_w * 0.17, head_cy + hh * 0.70),
            (cx + head_w * 0.17, head_cy + hh * 0.70),
            (cx + head_w * 0.15, sh_y + head_h * 0.02),
            (cx - head_w * 0.15, sh_y + head_h * 0.02)], look.skin, width=lw)
    # torso
    c.blob([(cx - sh_x, hem), (cx - sh_x * 1.03, sh_y + head_h * 0.09),
            (cx - sh_x * 0.60, sh_y - head_h * 0.02), (cx, sh_y + head_h * 0.075),
            (cx + sh_x * 0.60, sh_y - head_h * 0.02), (cx + sh_x * 1.03, sh_y + head_h * 0.09),
            (cx + sh_x, hem)], look.top, width=lw)
    if look.top2:
        c.blob([(cx, sh_y + head_h * 0.06), (cx + sh_x * 1.03, sh_y + head_h * 0.09),
                (cx + sh_x, hem), (cx, hem)], look.top2, width=lw)
    # arms: upper arm, forearm at an elbow angle, mitten hand. Only the near arm
    # moves; the far one rests. A straight tube from shoulder to hem reads as a plank.
    for side in (-1, 1):
        ax = cx + side * sh_x * 0.90
        ay = sh_y + head_h * 0.10
        lift = raise_hand if side < 0 else 0.0
        # elbow swings out and up as the hand lifts
        ex = ax + side * (W * 0.055 + W * 0.070 * lift)
        ey = ay + H * 0.135 - H * 0.045 * lift
        hx = ex + side * W * 0.020 - side * W * 0.075 * lift
        hy = ey + H * 0.135 - H * 0.115 * lift
        c.blob([(ax - W * 0.040, ay - H * 0.012), (ex - W * 0.038, ey - H * 0.010),
                (ex + W * 0.042, ey + H * 0.008), (ax + W * 0.040, ay + H * 0.022)],
               look.top, width=lw)
        c.blob([(ex - W * 0.038, ey - H * 0.012), (hx - W * 0.034, hy - H * 0.010),
                (hx + W * 0.034, hy + H * 0.012), (ex + W * 0.040, ey + H * 0.012)],
               look.top, width=lw)
        c.ellipse(hx, hy + H * 0.022, W * 0.036, H * 0.028, look.skin, width=lw)

    # placket and buttons: three marks turn a blank slab into a garment
    c.line([(cx, sh_y + head_h * 0.035), (cx, hem * 0.99)], F.INK_SOFT, lw2 * 1.4)
    for i in range(3):
        by = sh_y + head_h * 0.14 + i * head_h * 0.115
        if by < hem:
            c.ellipse(cx + W * 0.006, by, W * 0.0075, W * 0.0075, F.INK_SOFT, stroke=False)
    # a soft fold at each side: two short strokes, never a full crease
    for side in (-1, 1):
        c.line([(cx + side * sh_x * 0.66, sh_y + head_h * 0.16),
                (cx + side * sh_x * 0.78, hem * 0.94)], F.INK_SOFT, lw2 * 0.9)

    # a folded gamchha over the near shoulder: gives the torso something to be
    if look.accent:
        c.blob([(cx - sh_x * 0.30, sh_y - head_h * 0.010),
                (cx - sh_x * 1.06, sh_y + head_h * 0.010),
                (cx - sh_x * 0.99, sh_y + head_h * 0.105),
                (cx - sh_x * 0.22, sh_y + head_h * 0.085)], look.accent, width=lw)

    # head
    hp = []
    for i in range(72):
        a = 2 * math.pi * i / 72 - math.pi / 2
        k = 1.0 - (0.10 * math.sin(a) ** 2 if math.sin(a) > 0 else 0.0)
        hp.append((cx + math.cos(a) * hw, head_cy + math.sin(a) * hh * k))
    c.blob(hp, look.skin, width=lw)
    for s in (-1, 1):
        c.ellipse(cx + s * hw * 1.0, head_cy + hh * 0.10, hw * 0.13, hh * 0.17,
                  look.skin, width=lw)

    # hair
    if look.hair_style not in ("bald",):
        c.blob([(cx - hw * 0.97, head_cy - hh * 0.40), (cx - hw * 0.84, head_cy - hh * 0.90),
                (cx - hw * 0.34, head_cy - hh * 1.08), (cx + hw * 0.34, head_cy - hh * 1.08),
                (cx + hw * 0.84, head_cy - hh * 0.90), (cx + hw * 0.97, head_cy - hh * 0.40),
                (cx + hw * 0.70, head_cy - hh * 0.60), (cx + hw * 0.20, head_cy - hh * 0.48),
                (cx - hw * 0.24, head_cy - hh * 0.62), (cx - hw * 0.70, head_cy - hh * 0.54)],
               look.hair, width=lw)
    if look.hair_style == "bun":
        c.ellipse(cx, head_cy - hh * 1.06, hw * 0.27, hw * 0.25, look.hair, width=lw)
    if look.hair_style == "puffs":
        for s in (-1, 1):
            c.ellipse(cx + s * hw * 1.06, head_cy - hh * 0.50, hw * 0.40, hw * 0.40,
                      look.hair, width=lw)
            c.ellipse(cx + s * hw * 1.18, head_cy - hh * 0.60, hw * 0.12, hw * 0.12,
                      F.RED, width=lw2)
    if look.hair_style == "bald":
        for s in (-1, 1):
            c.ellipse(cx + s * hw * 1.00, head_cy - hh * 0.36, hw * 0.16, hw * 0.14,
                      F.PAPER, width=lw)
    if look.hair_style == "headband":
        c.rrect(cx - hw * 1.02, head_cy - hh * 0.80, cx + hw * 1.02, head_cy - hh * 0.58,
                hw * 0.1, F.PAPER, width=lw)

    # eyes: shut, open, or blinking
    eye_dx, eye_dy = hw * 0.40, hh * 0.04
    eye_r = max(W * 0.011, hw * 0.088)
    for s in (-1, 1):
        if blink < 0.5:
            c.line([(cx + s * eye_dx - eye_r, head_cy + eye_dy),
                    (cx + s * eye_dx + eye_r, head_cy + eye_dy)], F.INK_SOFT, lw2 * 2)
        else:
            c.ellipse(cx + s * eye_dx, head_cy + eye_dy, eye_r, eye_r, F.INK_SOFT, stroke=False)
    brow_y = head_cy + eye_dy - hh * 0.30
    for s in (-1, 1):
        c.line([(cx + s * eye_dx - hw * 0.15, brow_y + hh * 0.03),
                (cx + s * eye_dx + hw * 0.15, brow_y - hh * 0.03)], F.INK_SOFT, lw2 * 2)
    if look.glasses:
        gr = hw * 0.235
        for s in (-1, 1):
            c.ellipse(cx + s * eye_dx, head_cy + eye_dy, gr, gr, look.skin,
                      stroke=F.INK, width=lw2 * 1.7)
    c.line([(cx, head_cy + hh * 0.18), (cx - hw * 0.05, head_cy + hh * 0.34)], F.INK, lw2 * 1.6)

    # mouth: three discrete flaps
    my = head_cy + hh * 0.62
    if look.facial_hair == "beard":
        c.blob([(cx - hw * 0.92, head_cy + hh * 0.30), (cx - hw * 0.70, head_cy + hh * 1.02),
                (cx, head_cy + hh * 1.14), (cx + hw * 0.70, head_cy + hh * 1.02),
                (cx + hw * 0.92, head_cy + hh * 0.30), (cx + hw * 0.62, head_cy + hh * 0.56),
                (cx, head_cy + hh * 0.44), (cx - hw * 0.62, head_cy + hh * 0.56)],
               F.PAPER, width=lw)
    if mouth == 0:
        c.arc(cx, my - hw * 0.10, hw * 0.26, 20, 160, F.INK_SOFT, lw2 * 1.8)
    elif mouth == 1:
        c.blob([(cx - hw * 0.20, my - hh * 0.02), (cx + hw * 0.20, my - hh * 0.02),
                (cx + hw * 0.13, my + hh * 0.10), (cx - hw * 0.13, my + hh * 0.10)],
               F.INK_SOFT, width=lw2)
    else:
        c.blob([(cx - hw * 0.22, my - hh * 0.04), (cx + hw * 0.22, my - hh * 0.04),
                (cx + hw * 0.14, my + hh * 0.18), (cx - hw * 0.14, my + hh * 0.18)],
               F.INK_SOFT, width=lw2)

    if look.bindi:
        c.ellipse(cx, head_cy - hh * 0.30, W * 0.010, W * 0.011, F.RED, stroke=False)
    if look.cheeks:
        for s in (-1, 1):
            c.ellipse(cx + s * hw * 0.66, head_cy + hh * 0.34, hw * 0.19, hw * 0.13,
                      (238, 148, 152), stroke=False)

    out.alpha_composite(c.img)
    return out.resize((W, H), Image.LANCZOS).convert("RGB")


LOOK = F.Look("Dadu", "Wise grandfather", "cream", (185, 130, 89), hair_style="bald",
              top=F.PAPER, accent=F.RED, facial_hair="beard", glasses=True)

frames = []
cache = {}
for i in range(N):
    t = i / FPS
    # gestures snap and hold: quantise the raise to two-frame steps
    raw = max(0.0, min(1.0, math.sin((t - 2.2) / 2.0 * math.pi))) if 2.2 <= t < 4.6 else 0.0
    raise_q = round(raw * 2) / 2.0
    lean = round(math.sin(t * 1.1) * 2) / 2.0
    key = (mouth_state(t), round(blink_at(t), 1), raise_q, lean)
    if key not in cache:
        cache[key] = build_character(LOOK, key[0], key[1], key[2], key[3])
    frames.append(np.asarray(cache[key]))

out = os.path.join(F.BUILD, "_flat_anim.mp4")
p = subprocess.Popen([FF, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                      "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "19",
                      "-pix_fmt", "yuv420p", OUT if False else "-movflags", "+faststart", out],
                     stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for f in frames:
    p.stdin.write(f.tobytes())
p.stdin.close()
p.wait()

mix = os.path.join(F.BUILD, "_flat_mix.m4a")
subprocess.run([FF, "-y", "-i", "shesh/vo/n01_b1.mp3", "-t", str(DUR),
                "-af", "afade=t=out:st=5.4:d=0.6", "-c:a", "aac", "-b:a", "128k", mix],
               capture_output=True)
final = os.path.join(F.HERE, "output", "flat_style_sample.mp4")
subprocess.run([FF, "-y", "-i", out, "-i", mix, "-c:v", "copy", "-c:a", "aac",
                "-shortest", "-movflags", "+faststart", final], capture_output=True)
print("final ->", final, os.path.getsize(final) // 1024, "KB", N, "frames")

tiles = [Image.fromarray(frames[int(i * (N - 1) / 7)]).resize((W // 4, H // 4), Image.LANCZOS)
         for i in range(8)]
sheet = Image.new("RGB", (W // 4 * 4, H // 4 * 2))
for i, tl in enumerate(tiles):
    sheet.paste(tl, ((i % 4) * W // 4, (i // 4) * H // 4))
sheet.save(os.path.join(F.BUILD, "_flat_anim_sheet.png"))
print("sheet saved")
