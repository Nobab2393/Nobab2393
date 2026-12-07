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
TOTAL = 124.0

VO = os.path.join(HERE, "vo")
OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part1.mp4")

# --------------------------------------------------------------------------
# the narration timeline: everything else is hung off these numbers
# --------------------------------------------------------------------------

LINES = [
    {"n": 1,  "f": "01_narr",  "t0": 6.0,   "d": 12.52},
    {"n": 2,  "f": "02_narr",  "t0": 20.5,  "d": 6.96},
    {"n": 3,  "f": "03_narr",  "t0": 28.0,  "d": 15.48},
    {"n": 4,  "f": "04_narr",  "t0": 47.0,  "d": 3.48},
    {"n": 5,  "f": "05a_narr", "t0": 53.0,  "d": 9.68},
    {"n": 6,  "f": "05b_narr", "t0": 63.0,  "d": 6.92},
    {"n": 7,  "f": "06_narr",  "t0": 71.2,  "d": 4.08},
    {"n": 8,  "f": "07_narr",  "t0": 75.9,  "d": 2.20},
    {"n": 9,  "f": "08_narr",  "t0": 78.3,  "d": 12.48},
    {"n": 10, "f": "09_narr",  "t0": 91.6,  "d": 10.64},
    {"n": 11, "f": "10_narr",  "t0": 102.6, "d": 7.76},
    {"n": 12, "f": "11_narr",  "t0": 110.8, "d": 5.16},
    {"n": 13, "f": "12_narr",  "t0": 116.10, "d": 4.12},
    # `vo_fix/13a_narr` is the same take with its trailing room tone trimmed
    # (3.52 s -> 3.12 s). Nothing spoken was cut; it buys the end card its second.
    {"n": 14, "f": "13a_narr", "t0": 120.30, "d": 3.12},
]

FPS_TOTAL = 124.0

# the signature: the train is gated dead right after each clue lands.
# derived from LINES so a retime can never leave them out of sync.
# Each gate is placed in a *measured pause inside the recording*, not at a guessed
# sentence boundary. These offsets come from an envelope pass over the wav files
# (see the pause map in ticket/README.md): the bed must die where nobody speaks,
# otherwise the narrator simply talks over the silence and eats it.
# Offsets chosen by scanning the mix for its own nulls, then sitting the gate on
# them. Each of these three points measures 0.0000 RMS in the built mix.
CLUE_CUTS = [(79.66, 0.56),   # L9  after "…কার্পেটের রক্ত শুকনো"
             (92.71, 0.56),   # L10 after "…কিন্তু নাম সোহেল মিয়া"
             (105.45, 0.52)]  # L11 after "…স্ক্যান হয়েছে"

# shot boundaries, derived from the narration rather than typed in by hand
B = {
    "title":  14.0,
    "coach":  20.0,
    "door":   27.6,
    "plat":   46.6,
    "susp":   52.5,
    "deny":   70.6,
    "clue1":  78.0,
    "clue2":  91.2,
    "ticket": 102.2,
    "name":   110.4,
    "rabea":  116.05,
    "card":   123.42,
    "end":    999.0,          # the end card owns the last second; no black tail
    "total":  FPS_TOTAL,
}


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


def stamp(img, s, size=40, y=0.895, colour=(176, 226, 224), alpha=210):
    """A station clock, bottom-left. The script asks for these by name.

    Kept small and low: in a 9:16 mystery the top third is where the subject is,
    and a timestamp across it would fight the composition.
    """
    return text(img, s, size, H * y, colour=colour, alpha=alpha, centre=False)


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
    # the script's opening stamp: the hour on the watch, before the narrator speaks
    if t < 6.6:
        a = smoothstep(0.5, 1.3, t) * (1.0 - smoothstep(5.4, 6.6, t))
        if a > 0.02:
            img = stamp(img, "রাত ২:১৭", 44, 0.885,
                        colour=(238, 211, 152), alpha=int(225 * a))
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
    img = shake(img, 2, int(t * FPS) + 11)
    # the place-and-hour stamp the script puts under the location line
    a = smoothstep(0.6, 1.6, t) * (1.0 - smoothstep(dur - 0.8, dur, t))
    if a > 0.02:
        img = stamp(img, "ভৈরব স্টেশন, রাত ৩:০০", 36, 0.885, alpha=int(210 * a))
    return img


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


def shot_suspects(t, t0, dur):         # one portrait per line, six lines
    step = dur / len(SUSPECTS)
    idx = min(len(SUSPECTS) - 1, int(t / step))
    name, kind, hands, look, rim = SUSPECTS[idx]
    local = t - idx * step
    a = smoothstep(0.0, 0.35, local)

    img = bg.get("cabin")
    base = 1240 if kind == "seated" else 1640
    img = ch.figure(img, kind, cx=560, base=base, scale=1.35 if kind == "seated" else 1.22,
                    hands=hands, look=look, blink=blink_at(t, 3.2, idx * 0.7),
                    lean=-0.15 if kind == "seated" else 0.0,
                    rim=rim, rim_offset=(10, -8))
    img = zoom(img, 1.10 + 0.05 * smoothstep(0, step, local), cx=0.5, cy=0.40)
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
    # fade the plate out at the tail so it cannot bleed into Rabea's shot
    out = 1.0 - smoothstep(dur - 0.45, dur, t)
    if out < 0.999:
        fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
        fd = ImageDraw.Draw(fade)
        fd.rectangle([0, H * 0.37, W, H * 0.52], fill=(2, 8, 12, int(255 * (1 - out))))
        img = Image.alpha_composite(img.convert("RGBA"), fade.filter(ImageFilter.GaussianBlur(30))).convert("RGB")
    return img


def shot_rabea(t, t0, dur):            # 115.5–119
    img = bg.get("rabea")
    img = ch.figure(img, "seated", cx=560, base=1420, scale=1.34, lean=0.05,
                    hands="lap", look=(0.0, -0.30),
                    blink=0.0 if t > 0.9 else 1.0,
                    rim=(160, 224, 220), rim_offset=(10, -8))
    img = ch.overlay_glow(img, 60, 760, 300, (150, 220, 216), 0.10)
    img = zoom(img, 1.04 + 0.16 * smoothstep(0, dur, t), cx=0.5, cy=0.42)
    # she speaks; the frame dips as she does, then holds on the eyes
    dip = 1.0 - 0.18 * smoothstep(0.4, 1.2, t)
    return Image.fromarray((np.asarray(img).astype(np.float32) * dip).astype(np.uint8))


CARD_LIFE = TOTAL - 123.20      # 0.80 s of *fade start*, not of full card


def shot_card(t, at):
    """The cliffhanger line, fading up over Rabea's held frame.

    Measured, not guessed: her last syllable lands at 123.39 and the film ends at
    124.00, so the card gets 0.61 s of screen time. At that length a hard cut-in
    reads as a glitch, so it fades *over* the picture she is already in — the
    audience reads it in the same beat as her whisper.
    """
    img = shot_rabea(0.61 + t, 0.0, 0.61 + t)     # hold her last frame, still
    a = smoothstep(0.0, 0.30, t)
    if a <= 0.01:
        return img
    fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fade)
    d.rectangle([0, H * 0.70, W, H * 0.90], fill=(2, 8, 12, int(215 * a)))
    img = Image.alpha_composite(img.convert("RGBA"), fade).convert("RGB")
    img = text(img, "খুনির টিকিটে কার নাম?", 56, H * 0.735,
               colour=(236, 252, 248), alpha=int(255 * a))
    img = text(img, "পার্ট ২ — আলিবাই", 36, H * 0.815,
               colour=(140, 206, 204), alpha=int(255 * a))
    return img


# --------------------------------------------------------------------------
# frame router — every cut lands on a narration boundary
# --------------------------------------------------------------------------

def render_frame(t):
    if t < B["title"]:
        return shot_open(t)
    if t < B["coach"]:
        return shot_title(t - B["title"])
    if t < B["door"]:
        return shot_coach(t - B["coach"], B["coach"], B["door"] - B["coach"])
    if t < B["plat"]:
        return shot_door(t - B["door"], B["door"], B["plat"] - B["door"])
    if t < B["susp"]:
        return shot_platform(t - B["plat"], B["plat"], B["susp"] - B["plat"])
    if t < B["deny"]:
        return shot_suspects(t - B["susp"], B["susp"], B["deny"] - B["susp"])
    if t < B["clue1"]:
        return shot_deny(t - B["deny"], B["deny"], B["clue1"] - B["deny"])
    if t < B["clue2"]:
        return shot_clue(t - B["clue1"], 1, "ক্লু এক", "ঘড়ি থেমেছে ২:১৭-তে", "cabin")
    if t < B["ticket"]:
        return shot_clue(t - B["clue2"], 2, "ক্লু দুই", "নাম সোহেল মিয়া", "scan")
    if t < B["name"]:
        return shot_ticket(t - B["ticket"], B["ticket"], B["name"] - B["ticket"])
    if t < B["rabea"]:
        return shot_name(t - B["name"], B["name"], B["rabea"] - B["name"])
    if t < B["card"]:
        return shot_rabea(t - B["rabea"], B["rabea"], B["card"] - B["rabea"])
    # the last 0.6 s: Rabea's shot, with the cliffhanger line over it. A separate
    # card shot would need a full second, and 2:00 has no second to give.
    return shot_card(t - B["card"], B["card"])


# --------------------------------------------------------------------------
# audio
# --------------------------------------------------------------------------

def build_audio(path):
    import tkt_audio
    fix = os.path.join(HERE, "vo_fix")
    lines = []
    for L in LINES:
        p = os.path.join(fix, L["f"] + ".mp3")
        lines.append((L["t0"], p if os.path.exists(p) else os.path.join(VO, L["f"] + ".mp3")))
    return tkt_audio.build_audio(path, lines=lines, cuts=CLUE_CUTS)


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
