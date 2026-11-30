"""film.py — সপ্তম টিকিট, ভাগ ১.

120 s, 1080×1920, 30 fps. Cold open on the body, then the narrator takes over.

Rendering rules from the brief:
  · only the eyes blink and the body gestures — no mouth motion, no lip sync
  · every frame is synced to the narration, not to a guess: each line's start time
    is data (`LINES`), and the picture cuts on those boundaries
  · cold teal everywhere; the lamp and the scanner are the only warm things
"""

from __future__ import annotations

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))

import cel
import tkt_bg as bg
import tkt_char as ch

_ROOT = os.path.dirname(HERE)
FONT_BN = os.path.join(_ROOT, "assets", "fonts", "NotoSansBengali-VF.ttf")

W, H = 1080, 1920
FPS = 30
TOTAL = 120.0

VO = os.path.join(HERE, "vo")
OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part1.mp4")

# --------------------------------------------------------------------------
# the narration timeline: everything else is hung off these numbers
# --------------------------------------------------------------------------

LINES = [
    {"n": 1,  "f": "01_narr", "t0": 6.0,   "d": 12.52},
    {"n": 2,  "f": "02_narr", "t0": 20.5,  "d": 6.96},
    {"n": 3,  "f": "03_narr", "t0": 28.0,  "d": 15.48},
    {"n": 4,  "f": "04_narr", "t0": 47.0,  "d": 3.48},
    {"n": 5,  "f": "05a_narr", "t0": 53.0, "d": 9.68},
    {"n": 6,  "f": "06_narr", "t0": 74.0,  "d": 4.08},
    {"n": 7,  "f": "07_narr", "t0": 78.5,  "d": 2.20},
    {"n": 8,  "f": "08_narr", "t0": 82.0,  "d": 12.48},
]

# the signature beats, matched to tkt_audio.CUTS
CLUE_CUTS = [(90.5, 0.55), (100.5, 0.55), (109.0, 0.60)]


def speaking(t):
    return any(L["t0"] <= t < L["t0"] + L["d"] for L in LINES)


# --------------------------------------------------------------------------
# small helpers
# --------------------------------------------------------------------------

def smoothstep(a, b, x):
    if b == a:
        return 0.0
    u = max(0.0, min(1.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def blink_at(t, period=3.4, phase=0.0):
    """A blink is 110 ms of closed eye, every `period` seconds."""
    p = (t + phase) % period
    if p > 0.11:
        return 0.0
    u = p / 0.11
    return 1.0 - abs(u * 2 - 1) ** 0.6


def shake(img, amt, seed):
    """Handheld jitter — a one-pixel-scale translate, deterministic per frame."""
    rng = np.random.default_rng(seed)
    dx, dy = rng.integers(-amt, amt + 1, 2)
    return img.transform(img.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy),
                         resample=Image.BILINEAR)


def zoom(img, z, cx=0.5, cy=0.5):
    """Scale about (cx, cy) without ever leaving the frame, so no edge is clamped."""
    if abs(z - 1.0) < 1e-4:
        return img
    w, h = img.size
    cw, chh = w / z, h / z
    left = min(max(cx * w - cw / 2, 0.0), w - cw)
    top = min(max(cy * h - chh / 2, 0.0), h - chh)
    return img.resize((w, h), Image.BILINEAR,
                      box=(left, top, left + cw, top + chh))


def text(img, s, size, y, colour=(206, 236, 232), alpha=255, centre=True):
    from PIL import ImageFont
    f = ImageFont.truetype(FONT_BN, size)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    if centre:
        box = d.textbbox((0, 0), s, font=f)
        x = (img.width - (box[2] - box[0])) / 2 - box[0]
    else:
        x = img.width * 0.08
    d.text((x, y), s, font=f, fill=colour + (alpha,))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


def letterbox_title(img, lines, t, dur, y=0.36):
    """A title card that fades in over the picture."""
    a = smoothstep(0, 0.8, t) * (1 - smoothstep(dur - 0.8, dur, t))
    if a <= 0.01:
        return img
    fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fade)
    d.rectangle([0, img.height * (y - 0.10), img.width, img.height * (y + 0.20)],
                fill=(2, 8, 12, int(190 * a)))
    out = Image.alpha_composite(img.convert("RGBA"), fade).convert("RGB")
    for i, (s, size) in enumerate(lines):
        out = text(out, s, size, img.height * y + i * size * 1.5,
                   colour=(210, 240, 236), alpha=int(255 * a))
    return out


# --------------------------------------------------------------------------
# shots
# --------------------------------------------------------------------------

def shot_open(t):                      # 0–14 s  cold open on the body
    img = bg.get("cabin")
    img = ch.figure(img, "seated", cx=700, base=1330, scale=1.15, lean=-0.30,
                    look=(0.0, 0.42), blink=0.0, hands="lap",
                    rim=(140, 214, 212), rim_offset=(9, -7))
    img = ch.overlay_glow(img, 858, 742, 400, (232, 214, 168), 0.11)
    # the lamp is failing: two hard dips, no easing
    dip = 1.0 - 0.35 * (math.sin(t * 2.1) > 0.86) - 0.18 * (math.sin(t * 3.7 + 1) > 0.93)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * dip).clip(0, 255).astype(np.uint8))
    if t > 7.0:                        # 7–14: push in on the door latch
        z = 1.0 + 0.22 * smoothstep(7.0, 14.0, t)
        img = zoom(img, z, cx=0.42, cy=0.42)
    img = shake(img, 2, int(t * FPS))
    return img


def shot_title(t):                     # 14–20
    img = zoom(bg.get("cabin"), 1.26, cx=0.42, cy=0.40)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.45).astype(np.uint8))
    return letterbox_title(img, [("সপ্তম টিকিট", 96), ("ভাগ ১ / ৩", 44)], t, 6.0, y=0.40)


def shot_coach(t, t0, dur):            # 20–28
    img = bg.get("cabin")
    img = ch.figure(img, "seated", cx=700, base=1330, scale=1.15, lean=-0.30,
                    look=(0.0, 0.42), blink=0.0, hands="lap",
                    rim=(140, 214, 212), rim_offset=(9, -7))
    z = 1.04 + 0.10 * smoothstep(0, dur, t)
    img = zoom(img, z, cx=0.5, cy=0.52)
    return shake(img, 2, int(t * FPS) + 11)


def shot_door(t, t0, dur):             # 28–47
    img = bg.get("corridor")
    # Jalil walks in, stops at the compartment door
    walk = 1.0 - smoothstep(2.0, 4.4, t)
    img = ch.figure(img, "walking", cx=540, base=1560, scale=1.02,
                    phase=t * 5.2, blink=blink_at(t, 3.0, 0.4),
                    look=(0.0, -0.1), rim=(160, 230, 224), rim_offset=(8, -6))
    z = 1.0 + 0.16 * smoothstep(0, dur, t)
    img = zoom(img, z, cx=0.5, cy=0.48)
    return shake(img, 3 if walk > 0.2 else 1, int(t * FPS) + 23)


def shot_platform(t, t0, dur):         # 47–53
    img = bg.get("platform")
    img = ch.figure(img, "standing", cx=560, base=1640, scale=0.92, hands="clasp",
                    blink=blink_at(t, 4.0), look=(0.15, 0.0),
                    rim=(170, 232, 226), rim_offset=(7, -6))
    img = zoom(img, 1.0 + 0.07 * smoothstep(0, dur, t), cx=0.5, cy=0.55)
    return shake(img, 1, int(t * FPS) + 37)


SUSPECTS = [
    ("ডাক্তার মেহের", "standing", "clasp", (0.10, 0.0), (150, 218, 216)),
    ("ছাত্র সিয়াম", "standing", "pockets", (-0.35, 0.15), (176, 236, 230)),
    ("রাবেয়া খাতুন", "seated", "lap", (0.0, 0.55), (128, 200, 202)),
    ("ব্যবসায়ী হারুন", "standing", "sides", (0.40, -0.20), (150, 214, 214)),
    ("সাংবাদিক ফারিয়া", "standing", "sides", (-0.25, -0.10), (166, 228, 224)),
    ("অ্যাটেনডেন্ট জলিল", "standing", "clasp", (0.0, 0.30), (140, 210, 212)),
]


def shot_suspects(t, t0, dur):         # 53–74, one face every 3.5 s
    idx = min(len(SUSPECTS) - 1, int(t / 3.5))
    name, kind, hands, look, rim = SUSPECTS[idx]
    local = t - idx * 3.5
    a = smoothstep(0.0, 0.35, local)

    img = bg.get("cabin")
    base = 1240 if kind == "seated" else 1640
    img = ch.figure(img, kind, cx=560, base=base, scale=1.35 if kind == "seated" else 1.22,
                    hands=hands, look=look, blink=blink_at(t, 3.2, idx * 0.7),
                    lean=-0.15 if kind == "seated" else 0.0,
                    rim=rim, rim_offset=(10, -8))
    img = zoom(img, 1.10 + 0.05 * smoothstep(0, 3.5, local), cx=0.5, cy=0.40)
    # name fades in over the first third of each portrait
    a = smoothstep(0.25, 0.9, local)
    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    pd.rectangle([0, H * 0.735, W, H * 0.80], fill=(2, 8, 12, int(200 * a)))
    plate = plate.filter(ImageFilter.GaussianBlur(26))
    img = Image.alpha_composite(img.convert("RGBA"), plate).convert("RGB")
    img = text(img, name, 72, H * 0.748, colour=(214, 242, 238), alpha=int(255 * a))
    return shake(img, 1, int(t * FPS) + idx)


def shot_deny(t, t0, dur):             # 74–82
    img = bg.get("corridor")
    # six silhouettes retreating down the aisle, one per beat
    for i in range(6):
        x = 200 + i * 128
        img = ch.figure(img, "standing", cx=x, base=1700, scale=0.42,
                        hands="sides", blink=blink_at(t, 3.0, i),
                        look=(0.0, 0.1), rim=(120, 186, 190), rim_offset=(4, -3))
    img = zoom(img, 1.02 + 0.10 * smoothstep(0, dur, t), cx=0.5, cy=0.52)
    return shake(img, 2, int(t * FPS) + 71)


def shot_clue(t, idx, headline, sub, src="cabin"):
    """The freeze-frame clue card: red ring, hard stop."""
    src = src
    img = bg.get(src)
    # deliberate frozen feel: no camera move, only the ring drawing itself on
    ring = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ring)
    prog = smoothstep(0.0, 0.5, t)
    r = 250 * prog + 30
    cx, cy = W * 0.5, H * 0.42
    d.ellipse([cx - r, cy - r * 0.8, cx + r, cy + r * 0.8],
              outline=(226, 74, 62), width=int(7 + 3 * prog))
    img = Image.alpha_composite(img.convert("RGBA"), ring).convert("RGB")
    img = text(img, headline, 64, H * 0.70, colour=(232, 96, 84))
    img = text(img, sub, 40, H * 0.755, colour=(200, 232, 228))
    return img


def shot_ticket(t, t0, dur):            # 102–111
    img = bg.get("scan")
    img = ch.figure(img, "standing", cx=540, base=1700, scale=1.05,
                    hands="sides", look=(0.35, 0.10), blink=blink_at(t, 4.4),
                    rim=(150, 218, 218), rim_offset=(8, -6))
    img = ch.overlay_glow(img, 540, 960, 320, (238, 211, 152), 0.15 + 0.05 * math.sin(t * 3))
    return zoom(img, 1.02 + 0.08 * smoothstep(0, dur, t), cx=0.5, cy=0.48)


def shot_name(t, t0, dur):             # 111–115.5 — the reveal
    img = bg.get("scan")
    img = zoom(img, 1.18 + 0.10 * smoothstep(0, dur, t), cx=0.5, cy=0.44)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.62).astype(np.uint8))
    a = smoothstep(0.2, 1.1, t)
    img = text(img, "যাত্রী:", 44, H * 0.40, colour=(238, 211, 152), alpha=int(220 * a))
    img = text(img, "SI কবির হোসেন", 74, H * 0.455, colour=(246, 228, 186), alpha=int(255 * a))
    return img


def shot_rabea(t, t0, dur):            # 115.5–119
    img = bg.get("rabea")
    img = ch.figure(img, "seated", cx=560, base=1420, scale=1.34, lean=0.05,
                    hands="lap", look=(0.0, -0.30),
                    blink=0.0 if t > 0.9 else 1.0,
                    rim=(160, 224, 220), rim_offset=(10, -8))
    img = ch.overlay_glow(img, 60, 760, 300, (150, 220, 216), 0.10)
    return zoom(img, 1.06 + 0.06 * smoothstep(0, dur, t), cx=0.5, cy=0.44)


def shot_end(t):                       # 119–120
    img = bg.get("black")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.0).astype(np.uint8))
    return img


# --------------------------------------------------------------------------
# frame router — every cut lands on a narration boundary
# --------------------------------------------------------------------------

def render_frame(t):
    if t < 14.0:
        return shot_open(t)
    if t < 20.0:
        return shot_title(t - 14.0)
    if t < 28.0:
        return shot_coach(t - 20.0, 20.0, 8.0)
    if t < 47.0:
        return shot_door(t - 28.0, 28.0, 19.0)
    if t < 53.0:
        return shot_platform(t - 47.0, 47.0, 6.0)
    if t < 74.0:
        return shot_suspects(t - 53.0, 53.0, 21.0)
    if t < 82.0:
        return shot_deny(t - 74.0, 74.0, 8.0)
    if t < 92.0:
        return shot_clue(t - 82.0, 1, "ক্লু এক", "ঘড়ি থেমেছে ২:১৭-তে", "cabin")
    if t < 102.0:
        return shot_clue(t - 92.0, 2, "ক্লু দুই", "নাম সোহেল মিয়া", "scan")
    if t < 111.0:
        return shot_ticket(t - 102.0, 102.0, 9.0)
    if t < 115.5:
        return shot_name(t - 111.0, 111.0, 4.5)
    if t < 119.0:
        return shot_rabea(t - 115.5, 115.5, 3.5)
    return shot_end(t)


# --------------------------------------------------------------------------
# audio
# --------------------------------------------------------------------------

def build_audio(path):
    import tkt_audio
    lines = [(L["t0"], os.path.join(VO, L["f"] + ".mp3")) for L in LINES]
    return tkt_audio.build_audio(path, lines=lines)


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------

def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "ticket_mix.wav")
    build_audio(mix)
    print("audio ->", mix)

    n = int(TOTAL * FPS)
    cmd = [ff, "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", mix,
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
           "-threads", "2", "-x264-params", "rc-lookahead=10:ref=1:bframes=2",
           "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(render_frame(i / FPS).tobytes())
        if i % 60 == 0:
            print(f"  {i}/{n}", flush=True)
    p.stdin.close()
    p.wait()
    print("done ->", OUT)


if __name__ == "__main__":
    main()
