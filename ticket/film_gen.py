"""film_gen.py — part 1 rebuilt on generated cel-shaded plates.

Same narration, same timeline, same gates as the PIL version: only the picture
changed, from drawn rectangles to generated cel art.

A shot is a plate plus a camera move. Where a plate does not exist yet the shot
falls back to the best plate that does, rather than to nothing — a film with one
wrong shot is better than a film with a hole in it.
"""

from __future__ import annotations

import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))

import gen_render as g
W, H = g.W, g.H
import film as old          # timeline, lines and gates, unchanged
import tkt_audio
from film import FONT_BN, smoothstep
import bn_text


def text(img, s, size, y, colour=(236, 252, 248), alpha=255, centre=True):
    """Every line of Bengali on screen goes through the real shaper.

    `film.text` walks glyphs left to right with no shaping, which is why "টিকিট"
    came out with its ি signs on the wrong side. Shapes are shaped here instead.
    """
    return bn_text.draw(img, s, size, y, colour=colour, alpha=alpha, centre=centre)

OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part1_cel.mp4")
TOTAL = 124.0

LINES = old.LINES
CLUE_CUTS = old.CLUE_CUTS
B = dict(old.B)
# The script's shot 13 is "রাবেয়ার চোখ তোলে" — a beat of its own, not a caption
# squeezed into the last half-second. It gets 1.75 s before the cut to black.
B["card"] = 121.55

#: shot -> (plate, camera path). The path is (z0, z1, cx0, cx1, cy0, cy1).
SHOTS = [
    ("open",   "shot_open",     (1.34, 1.20, 0.52, 0.50, 0.46, 0.50)),
    ("title",  "shot_open",     (1.26, 1.20, 0.50, 0.50, 0.50, 0.52)),
    ("coach",  "shot_open",     (1.40, 1.30, 0.50, 0.54, 0.44, 0.46)),
    ("door",   "shot_door",     (1.18, 1.34, 0.46, 0.42, 0.50, 0.54)),
    # script shot 5: "দরজা ভাঙা, করিডোরে আলো" — the bolt is torn out, not just shut
    ("broke",  "shot_door_broken", (1.16, 1.30, 0.46, 0.54, 0.50, 0.46)),
    ("plat",   "bg_platform",   (1.16, 1.24, 0.50, 0.62, 0.50, 0.46)),
    ("susp",   "shot_suspects", (1.24, 1.32, 0.52, 0.48, 0.44, 0.42)),
    ("deny",   "bg_corridor",   (1.10, 1.22, 0.50, 0.50, 0.48, 0.44)),
    ("clue1",  "shot_open",     (1.44, 1.50, 0.52, 0.54, 0.44, 0.42)),
    ("clue2",  "shot_scan",     (1.22, 1.30, 0.50, 0.48, 0.46, 0.44)),
    ("ticket", "shot_scan",     (1.34, 1.42, 0.50, 0.52, 0.44, 0.42)),
    ("name",   "shot_mirror",   (1.20, 1.30, 0.66, 0.64, 0.46, 0.44)),
    ("eyes",   "bg_rabea_close", (1.20, 1.44, 0.52, 0.53, 0.42, 0.44)),
    # drawn in-camera: she is *in* the room, so there is no matte to fail
    ("rabea",  "shot_rabea_seated", (1.16, 1.30, 0.50, 0.52, 0.46, 0.48)),
]


def camera(plate, path, u):
    z = path[0] + (path[1] - path[0]) * u
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    return g.crop(plate, z, cx, cy)


_CACHE = {}


def get_plate(name):
    if name not in _CACHE:
        _CACHE[name] = g.plate(name)
    return _CACHE[name]


#: The six-name montage (L5). Each cut lands a quarter-second *before* the name is
#: spoken and holds through the pause that follows it, so the face is already on
#: screen when the narrator says who it is. The cut times come from a silence pass
#: over `vo/05a_narr.mp3` (gaps at 1.16, 1.81, 2.55, 3.03, 4.08, 4.80, 5.58, 6.20,
#: 7.40, 7.83 s) — they are measured, not guessed.
#:
#: Every plate is *drawn in its room*, not cut out and pasted into one. That is the
#: difference between a character standing in a carriage and a sticker on a photo:
#: the bedding behind her is compressed by her weight, the corridor light falls on
#: his cheek. `eye` boxes are per eye, in plate fractions, measured on the plate.
FACES = [
    ("meher", "face_meher", 53.12,
     [(0.440, 0.2640, 0.5000, 0.2860), (0.530, 0.2640, 0.5920, 0.2860)],
     (1.10, 1.20, 0.50, 0.51, 0.40, 0.41)),
    ("siam", "face_siam", 54.56,
     [(0.440, 0.2280, 0.5000, 0.2500), (0.640, 0.2280, 0.7000, 0.2500)],
     (1.12, 1.22, 0.50, 0.51, 0.40, 0.41)),
    ("rabea", "face_rabea", 55.78,
     [(0.330, 0.3560, 0.3800, 0.3760), (0.470, 0.3560, 0.5200, 0.3760)],
     (1.10, 1.20, 0.50, 0.49, 0.40, 0.41)),
    ("harun", "ch_harun", 57.55,
     [(0.450, 0.2990, 0.5050, 0.3210), (0.570, 0.2990, 0.6250, 0.3210)],
     (1.14, 1.24, 0.50, 0.51, 0.38, 0.39)),
    ("faria", "ch_faria", 58.95,
     [(0.465, 0.3020, 0.5150, 0.3240), (0.550, 0.3020, 0.6000, 0.3240)],
     (1.12, 1.22, 0.50, 0.50, 0.39, 0.40)),
    ("jalil", "ch_jalil", 60.58,
     [(0.480, 0.3520, 0.5300, 0.3720), (0.580, 0.3520, 0.6300, 0.3720)],
     (1.12, 1.22, 0.50, 0.51, 0.39, 0.40)),
]
FACE_END = 62.18          # last name's pause runs out here; Kabir takes the frame back
FACE_HOLD = 2.2           # no single face may sit on screen longer than this


def face_shot(spec, t, dur, frame_no):
    """One suspect, one slow push, one blink. No mouth motion — the brief is strict."""
    _, plate_name, _, eye_boxes, path = spec
    p = get_plate(plate_name)
    u = smoothstep(0, 1, t / max(dur, 1e-6))
    z = path[0] + (path[1] - path[0]) * u
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    m = g.crop_map(p, z, cx, cy)
    boxes = [g.to_frame(p, m, b) for b in eye_boxes]
    img = g.crop(p, z, cx, cy)
    # first blink 0.55 s into the cut, then every 1.9 s
    img = g.blink_skin(img, boxes, t - 0.55, period=1.9)
    img = g.vignette(img, 0.42)
    return g.jitter(img, 1, frame_no)


#: A face whose plate is not on disk must not punch a hole in the film, and a face
#: that *does* exist must not hold the screen for seven seconds because its
#: neighbours are missing. Each present face takes its own measured cut and holds
#: for `FACE_HOLD`; the gaps belong to the corridor.
FACES = [f for f in FACES if os.path.exists(os.path.join(g.PLATES, f[1] + ".png"))]


#: shots where a cut-out character stands in a room instead of filling the frame
COMPOSITES = {
    # `pan` walks the figure across the frame as the room pushes in behind it, so a
    # long hold is a tracking shot instead of a frozen still
    # `tint` is the room's own colour cast (r, g, b multipliers); `floor` is the
    # amount of the floor's bounce light that reaches the figure from below. Both are
    # what "the character is in the room" means: a cut-out that is merely pasted has
    # neither, and reads as a sticker however good its matte is.
    "suspects": dict(bg="bg_corridor", sheet="ch_kabir_sheet", third=0,
                     h=1180, x=0.50, base=0.86, pan=0.0,
                     tint=(0.93, 1.00, 1.06), floor=0.16, shadow=0.60, wrap=0.50),
}


def _matte(pose, erode=2):
    """Cut a clean matte instead of a white-fringed one.

    `cut_white` returns binary alpha, so every anti-aliased edge pixel — a blend of
    ink and the sheet's white — stays fully opaque and shows up as a pale halo. The
    halo lives in the outer two pixels, so the matte is pulled in by two and then
    feathered; at 1080 wide that costs nothing and the fringe is gone.
    """
    al = pose.split()[3].filter(ImageFilter.MinFilter(2 * erode + 1))
    al = al.filter(ImageFilter.GaussianBlur(0.8))
    out = pose.copy()
    out.putalpha(al)
    return out


def _lightwrap(pose, bg, box, amount=0.45, band=3):
    """Bleed the room's light onto the figure's edge, which is what stops a cut-out
    from reading as a sticker pasted on a photograph."""
    x, y = box
    w, h = pose.size
    bw, bh = bg.size
    src = bg.crop((max(0, x), max(0, y), min(bw, x + w), min(bh, y + h)))
    canvas = Image.new("RGB", (w, h), (6, 18, 22))
    canvas.paste(src, (max(0, -x), max(0, -y)))
    canvas = canvas.filter(ImageFilter.GaussianBlur(10))
    al = np.asarray(pose.split()[3]).astype(np.float32) / 255.0
    edge = Image.fromarray((np.clip(1.0 - al, 0, 1) * 255).astype(np.uint8))
    edge = edge.filter(ImageFilter.MaxFilter(2 * band + 1)).filter(ImageFilter.GaussianBlur(3))
    wgt = (np.asarray(edge).astype(np.float32) / 255.0) * amount
    p = np.asarray(pose.convert("RGB")).astype(np.float32)
    b = np.asarray(canvas).astype(np.float32)
    mixed = p * (1 - wgt[..., None]) + b * wgt[..., None]
    out = Image.fromarray(np.clip(mixed, 0, 255).astype(np.uint8)).convert("RGBA")
    out.putalpha(pose.split()[3])
    return out


def _grade(pose, tint=(1.0, 1.0, 1.0), floor=0.0, floor_colour=(9, 54, 56)):
    """Sit the figure in the room's light instead of on top of it.

    `tint` is the room's own colour cast, channel by channel. `floor` adds the floor's
    bounce from below, weighted by how low the pixel is in the figure — a real body in
    a lit room is never lit only from above, and the missing bounce is half of why a
    cut-out reads as pasted even when the matte is perfect.
    """
    a = np.asarray(pose).astype(np.float32)
    rgb = a[..., :3] * np.array(tint, dtype=np.float32)
    if floor > 0:
        h = rgb.shape[0]
        grad = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None, None] ** 1.7
        rgb = rgb + grad * np.array(floor_colour, dtype=np.float32) * floor
    a[..., :3] = rgb
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def _rim(pose, colour=(64, 173, 171), width=3, side="left"):
    """A hard rim light down one silhouette edge — the corridor is lit from behind."""
    al = pose.split()[3]
    shifted = Image.new("L", al.size, 0)
    dx = width if side == "left" else -width
    shifted.paste(al, (dx, 0))
    band = np.asarray(al).astype(np.int16) - np.asarray(shifted).astype(np.int16)
    band = np.clip(band, 0, 255).astype(np.uint8)
    m = Image.fromarray(band, "L").filter(ImageFilter.GaussianBlur(0.6))
    lay = Image.new("RGBA", pose.size, tuple(colour) + (0,))
    lay.putalpha(m.point(lambda v: int(v * 0.55)))
    out = pose.convert("RGBA")
    return Image.alpha_composite(out, lay)


def _contact_shadow(frame, box, strength=0.55):
    """The dark the figure stands in — without it a cut-out floats."""
    x0, y0, x1, y1 = box
    m = Image.new("L", frame.size, 0)
    ImageDraw.Draw(m).ellipse([x0 - 10, y1 - 40, x1 + 10, y1 + 46], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(22))
    dark = 1.0 - (np.asarray(m).astype(np.float32) / 255.0) * strength
    a = np.asarray(frame).astype(np.float32) * dark[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def composite(name, plate, t, dur, frame_no, pan=None):
    spec = COMPOSITES[name]
    u = t / max(dur, 1e-6)
    bgp = g.zoom_to_frame(g.plate(spec["bg"]), 1.06 + 0.05 * u)
    im = Image.open(os.path.join(g.PLATES, spec["sheet"] + ".png")).convert("RGB")
    w, h = im.size
    third = w // 3
    pose = g.cut_white(im.crop((spec["third"] * third, 0,
                                 w if spec["third"] == 2 else (spec["third"] + 1) * third, h)))
    pose = _matte(pose)
    ph = spec["h"]
    pose = pose.resize((max(1, int(pose.width * ph / pose.height)), ph), Image.LANCZOS)
    # the figure drifts across and grows slightly as the room pushes in
    p_amt = spec.get("pan", 0.0) if pan is None else pan
    x = spec["x"] + p_amt * (u - 0.5)
    grow = 1.0 + 0.10 * (u - 1.0)
    nw, nh = max(1, int(pose.width * grow)), max(1, int(pose.height * grow))
    if (nw, nh) != pose.size:
        pose = pose.resize((nw, nh), Image.LANCZOS)
    px = int(g.W * x - pose.width / 2)
    py = int(g.H * spec["base"] - pose.height)
    frame = _contact_shadow(bgp, (px, py, px + pose.width, py + pose.height),
                            spec.get("shadow", 0.55))
    pose = _rim(pose, colour=spec.get("rim", (74, 186, 184)),
                side="left", width=spec.get("rim_w", 3))
    pose = _grade(pose, spec.get("tint", (1, 1, 1)), spec.get("floor", 0.0))
    pose = _lightwrap(pose, frame, (px, py), spec.get("wrap", 0.45))
    frame.paste(pose, (px, py), pose)
    return frame


#: eye boxes for the end close-up, in plate fractions (measured on the plate)
EYES_BOX = [(0.404, 0.333, 0.469, 0.352), (0.578, 0.333, 0.643, 0.352)]


def _eyes_shot(t, dur, frame_no):
    """The end close-up: a push that tightens on the eyes, one blink, no more."""
    _, plate_name, path = next(s for s in SHOTS if s[0] == "eyes")
    p = get_plate(plate_name)
    u = smoothstep(0, 1, t / max(dur, 1e-6))
    z = path[0] + (path[1] - path[0]) * u
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    m = g.crop_map(p, z, cx, cy)
    boxes = [g.to_frame(p, m, b) for b in EYES_BOX]
    img = g.crop(p, z, cx, cy)
    img = g.blink_skin(img, boxes, t - 0.18, period=1.05)
    img = g.vignette(img, 0.46)
    return g.jitter(img, 1, frame_no)


def shot(shot_name, t, dur, frame_no):
    if shot_name == "eyes":
        return _eyes_shot(t, dur, frame_no)
    if shot_name in COMPOSITES:
        return composite(shot_name, None, t, dur, frame_no)
    _, plate_name, path = next(s for s in SHOTS if s[0] == shot_name)
    p = get_plate(plate_name)
    u = smoothstep(0, 1, t / max(dur, 1e-6))
    img = camera(p, path, u)
    if shot_name == "title":
        img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.40).astype(np.uint8))
        a = smoothstep(0, 0.8, t) * (1 - smoothstep(dur - 0.8, dur, t))
        fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(fade)
        d.rectangle([0, H * 0.36, W, H * 0.60], fill=(2, 8, 12, int(200 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), fade).convert("RGB")
        rows = (H * 0.375, H * 0.442)
        for i, (s, size) in enumerate([("সপ্তম টিকিট", 84), ("ভাগ ১ / ৩", 38)]):
            img = text(img, s, size, rows[i] + size * 0.62,
                       colour=(236, 252, 248), alpha=int(255 * a))
    img = g.vignette(img, 0.42)
    return g.jitter(img, 1, frame_no)


def render_frame(t, frame_no):
    if t < B["title"]:
        return shot("open", t, B["title"], frame_no)
    if t < B["coach"]:
        return shot("title", t - B["title"], B["coach"] - B["title"], frame_no)
    if t < B["door"]:
        return shot("coach", t - B["coach"], B["door"] - B["coach"], frame_no)
    if t < B["plat"]:
        # 27.6-46.6 is 19 s: two shots, the bolt, then the door hanging open
        SPLIT = 38.0
        if t < SPLIT:
            return shot("door", t - B["door"], SPLIT - B["door"], frame_no)
        return shot("broke", t - SPLIT, B["plat"] - SPLIT, frame_no)
    if t < B["susp"]:
        return shot("plat", t - B["plat"], B["susp"] - B["plat"], frame_no)
    if t < B["deny"]:
        if not FACES or t < FACES[0][2]:
            return shot("susp", t - B["susp"], FACES[0][2] - B["susp"], frame_no)
        for i, spec in enumerate(FACES):
            # a face may run into a missing neighbour's gap, but never overlap the
            # next face that actually exists
            nxt = FACES[i + 1][2] if i + 1 < len(FACES) else FACE_END
            end = min(spec[2] + FACE_HOLD, nxt, FACE_END)
            if spec[2] <= t < end:
                return face_shot(spec, t - spec[2], end - spec[2], frame_no)
        # Kabir walks the corridor while all six deny it — a figure keeps the beat
        # alive where an empty carriage would just be a still for eight seconds
        return composite("suspects", None, t - FACES[0][2], B["deny"] - FACES[0][2],
                          frame_no, pan=0.16)
    if t < B["clue1"]:
        # Kabir has been in frame since the montage; break him out briefly so twenty
        # seconds of the same figure is two shots instead of one long hold
        KABIR_OUT = 74.0
        if t < KABIR_OUT:
            return composite("suspects", None, t - FACES[0][2], KABIR_OUT - FACES[0][2],
                             frame_no, pan=0.16)
        return shot("deny", t - KABIR_OUT, B["clue1"] - KABIR_OUT, frame_no)
    if t < B["clue2"]:
        return shot("clue1", t - B["clue1"], B["clue2"] - B["clue1"], frame_no)
    if t < B["ticket"]:
        img = shot("clue2", t - B["clue2"], B["ticket"] - B["clue2"], frame_no)
        return text(img, "ক্লু দুই", 62, H * 0.72 + 38, colour=(232, 96, 84))
    if t < B["name"]:
        return shot("ticket", t - B["ticket"], B["name"] - B["ticket"], frame_no)
    if t < B["rabea"]:
        img = shot("name", t - B["name"], B["rabea"] - B["name"], frame_no)
        a = smoothstep(0.2, 1.1, t - B["name"])
        # a scrim, so the name reads against the corridor instead of over the face
        scrim = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(scrim).rectangle([0, H * 0.665, W, H * 0.815],
                                        fill=(2, 8, 12, int(190 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), scrim).convert("RGB")
        img = text(img, "যাত্রী:", 44, H * 0.695 + 30, colour=(238, 211, 152), alpha=int(230 * a))
        img = text(img, "এসআই কবির হোসেন", 74, H * 0.745 + 46, colour=(246, 228, 186), alpha=int(255 * a))
        return img
    if t < B["card"]:
        return shot("rabea", t - B["rabea"], B["card"] - B["rabea"], frame_no)
    return end_card(t - B["card"], frame_no)


def end_card(t, frame_no):
    """Shot 13 and 14 of the script: she lifts her eyes, then black.

    The script asks for "রাবেয়ার চোখ তোলে" and then "কালো, হুইসেল". So the last
    1.45 s is not a caption over a held frame any more: it is the close-up, the eyes
    already on the lens, a slow push into them, then a hard fade to black on the
    whistle. The cliffhanger line rides the push as a caption, which is all the time
    it can have before the black.
    """
    SPAN = TOTAL - B["card"]          # 121.55 -> 124.00
    BLACK_AT = 1.75                   # relative: the cut to black, on the whistle
    if t >= BLACK_AT:
        return Image.new("RGB", (W, H), (0, 0, 0))
    img = shot("eyes", t, BLACK_AT, frame_no)
    # a caption, then the black takes it with the picture
    a = smoothstep(0.55, 0.95, t)
    scrim = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(scrim).rectangle([0, H * 0.775, W, H * 0.875],
                                    fill=(2, 8, 12, int(150 * a)))
    img = Image.alpha_composite(img.convert("RGBA"), scrim).convert("RGB")
    img = text(img, "খুনির টিকিটে কার নাম?", 50, H * 0.808 + 31,
               colour=(238, 252, 248), alpha=int(235 * a))
    fade = smoothstep(BLACK_AT - 0.10, BLACK_AT, t)
    if fade > 0:
        a2 = (1.0 - fade) * 255.0
        img = Image.fromarray((np.asarray(img).astype(np.float32) * (a2 / 255.0) + 3 * fade)
                              .astype(np.uint8))
    return img


#: The script's shot 14 is "কালো, হুইসেল" — black, and a whistle. The film had
#: neither: the picture held on the last caption and the bed just faded out under
#: it. So the tail is authored here instead of being left to the fade:
#:   · the train bed is cut dead at the cut to black, the way the three clue gates
#:     cut it dead — the signature silence, used one last time for the cliffhanger
#:   · one whistle lands *on* the black, not under it
END_CUT = 123.30        # same instant the picture cuts to black
BLACK_AT = 124.0 - 0.02  # (kept explicit: the tail is exactly TOTAL)
WHISTLE_AT = 123.32


def build_audio(path):
    """The part-1 mix.

    The narration takes are not in this checkout any more (they were never
    committed — `ticket/vo/` is gitignored, and the sandbox was reset). The
    delivered mix *is* committed with the mp4, so it is the source of truth: it is
    the exact bed the picture was cut against, gates included. The ending is then
    authored on top of it.
    """
    import wave

    base = os.path.join(HERE, "..", "build", "part1_bed.wav")
    if not os.path.exists(base):
        raise SystemExit("missing build/part1_bed.wav (extract it from the last mp4)")
    with wave.open(base) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        raw = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
    bed = raw.reshape(-1, ch).copy()
    total = int(TOTAL * sr)
    if len(bed) < total:
        bed = np.vstack([bed, np.zeros((total - len(bed), ch), dtype=np.float32)])
    bed = bed[:total]

    # 1. the bed dies at the cut to the close-up, over 40 ms — a cut, not a fade-out
    i0 = int(END_CUT * sr)
    ramp = int(0.040 * sr)
    bed[i0:i0 + ramp] *= np.linspace(1.0, 0.0, ramp, dtype=np.float32)[:, None]
    bed[i0 + ramp:] = 0.0

    # 2. the whistle, on the black
    # `tkt_audio` works at its own rate; generate in *seconds* and resample to the
    # bed's rate, otherwise the whistle lands somewhere in the middle of nowhere
    wh = tkt_audio.whistle(dur=TOTAL, at=(WHISTLE_AT,), amp=0.16)
    if tkt_audio.SR != sr:
        idx = (np.arange(int(len(bed) * tkt_audio.SR / sr)) * sr / tkt_audio.SR).astype(np.int64)
        idx = np.clip(idx, 0, len(wh) - 1)
        wh = wh[idx]
    if len(wh) < len(bed):
        wh = np.vstack([wh, np.zeros((len(bed) - len(wh), wh.shape[1]), dtype=np.float32)])
    bed = bed + wh[:len(bed)].astype(np.float32)

    peak = float(np.max(np.abs(bed))) or 1.0
    if peak > 0.97:
        bed *= 0.97 / peak
    with wave.open(path, "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(bed, -1, 1) * 32767).astype(np.int16).tobytes())
    return path


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    mix = os.path.join(HERE, "..", "build", "ticket_cel_mix.wav")
    build_audio(mix)
    print("audio ok")
    n = int(TOTAL * g.FPS)
    cmd = [ff, "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{g.W}x{g.H}", "-r", str(g.FPS), "-i", "-",
           "-i", mix, "-c:v", "libx264", "-preset", "medium", "-crf", "19",
           "-threads", "2", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(render_frame(i / g.FPS, i).tobytes())
        if i % 120 == 0:
            print(f"  {i}/{n}", flush=True)
    p.stdin.close()
    p.wait()
    print("done ->", OUT)


if __name__ == "__main__":
    main()
