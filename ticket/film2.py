"""film2.py — সপ্তম টিকিট, ভাগ ২/৩: "আলিবাই".

124 s, 1080×1920, 30 fps. Part 1 ended on a contradiction: Rabea swears Kabir was
with them all night, but he boarded at Bhairab at 3 a.m. Part 2 is the hour that
follows — the sealed door, the scanner log, the wire, the pen, and the last shot
where he sees his own face at the end of the carriage.

Same rules as part 1:
  · only the eyes blink and the body gestures — no mouth motion, no lip sync
  · every cut is derived from `LINES`, never typed twice
  · cold teal everywhere. Part 2 adds no new warm colour; the seal and the scanner
    window are the brightest things, and they are cold.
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

import tkt_bg as bg
import tkt_char as ch
from film import FONT_BN, W, H, FPS, text, zoom, shake, blink_at, smoothstep  # noqa: F401

VO = os.path.join(HERE, "vo2")
OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part2.mp4")

TOTAL = 124.0

# --------------------------------------------------------------------------
# the narration timeline — computed, never typed twice
# --------------------------------------------------------------------------

#: measured from the delivered mp3s (see README). Order matches LINES below.
VO_DUR = [13.44, 11.96, 14.60, 12.92, 10.16, 10.52, 11.00, 8.52, 4.68, 16.92]
VO_FILE = ["p2_01", "p2_02", "p2_03", "p2_04", "p2_05",
           "p2_06", "p2_07", "p2_08", "p2_09", "p2_10"]

#: silence after each line, before the next one begins. The long one after L1 is
#: the title card; the three after L3/L4/L5 are the clue gates.
GAPS = [2.20, 0.80, 0.85, 0.80, 0.75, 0.55, 0.50, 0.45, 0.55]
COLD = 1.20                     # cold open: no words, just the sealed door
TOTAL = 124.0

#: cumulative start times, derived — a retime can never desync the picture
_starts, _t = [], COLD
for _i, _d in enumerate(VO_DUR):
    _starts.append(round(_t, 2))
    if _i < len(GAPS):
        _t += _d + GAPS[_i]

LINES = [{"n": i + 1, "f": VO_FILE[i], "t0": _starts[i], "d": VO_DUR[i]}
         for i in range(len(VO_DUR))]

LAST_END = round(_starts[-1] + VO_DUR[-1], 2)

#: the series signature — the train is gated dead right after each clue lands.
#: `gate_on_silence` snaps these onto the real nulls and prints every move.
CLUE_CUTS = [(LINES[2]["t0"] + LINES[2]["d"] + 0.10, 0.58),   # end of L3, the log
             (LINES[3]["t0"] + LINES[3]["d"] + 0.10, 0.55),   # end of L4, the wire
             (LINES[4]["t0"] + LINES[4]["d"] + 0.10, 0.55)]   # end of L5, the pen

#: shot boundaries are the narration boundaries. One shot per line, no exceptions.
B = {
    "title":  LINES[0]["t0"] + LINES[0]["d"],
    "contra": LINES[1]["t0"],
    "scan":   LINES[2]["t0"],
    "wire":   LINES[3]["t0"],
    "pen":    LINES[4]["t0"],
    "crash":  LINES[5]["t0"],
    "seven":  LINES[6]["t0"],
    "face":   LINES[7]["t0"],
    "wallet": LINES[8]["t0"],
    "far":    LINES[9]["t0"],
    "end":    LAST_END + 0.05,
    "total":  TOTAL,
}


def line_at(t, n):
    """Local time inside line `n`, or None."""
    L = LINES[n - 1]
    return t - L["t0"] if L["t0"] <= t < L["t0"] + L["d"] else None


# --------------------------------------------------------------------------
# shots
# --------------------------------------------------------------------------

def shot_door(t):                      # 0–15.4  the sealed door, and Kabir standing off it
    img = bg.get("vestibule")
    # he arrives late in the shot, from the left, and stops short of the seal
    walk = smoothstep(1.6, 5.2, t)
    cx = -80 + walk * 700
    img = ch.figure(img, "walking", cx=cx, base=1700, scale=0.96,
                    phase=t * 5.4, blink=blink_at(t, 3.2, 0.4),
                    look=(0.35, 0.0), rim=(168, 232, 226), rim_offset=(8, -6))
    z = 1.0 + 0.13 * smoothstep(0, B["title"], t)
    img = zoom(img, z, cx=0.5, cy=0.46)
    return shake(img, 2 if walk < 0.98 else 1, int(t * FPS))


def shot_title(t):                     # 15.4–29.4  the card, held longer than part 1
    img = zoom(bg.get("vestibule"), 1.22, cx=0.5, cy=0.44)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.42).astype(np.uint8))
    dur = B["contra"] - B["title"]
    a = smoothstep(0.0, 0.9, t) * (1 - smoothstep(dur - 0.9, dur, t))
    fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fade)
    d.rectangle([0, H * 0.34, W, H * 0.60], fill=(2, 8, 12, int(205 * a)))
    img = Image.alpha_composite(img.convert("RGBA"), fade).convert("RGB")
    for i, (s, size) in enumerate([("সপ্তম টিকিট", 92), ("ভাগ ২ / ৩", 42),
                                   ("আলিবাই", 62)]):
        img = text(img, s, size, H * 0.355 + i * size * 1.55,
                   colour=(208, 240, 236) if i < 2 else (150, 214, 212),
                   alpha=int(255 * a))
    return img


def shot_contra(t):                    # 29.4–45  the same aisle, one hour later
    img = bg.get("night")
    # she is telling the story; he is listening to a lie he cannot place
    img = ch.figure(img, "standing", cx=430, base=1700, scale=1.02,
                    hands="clasp", look=(0.30, 0.05), blink=blink_at(t, 3.6, 1.1),
                    rim=(170, 234, 228), rim_offset=(9, -7))
    z = 1.02 + 0.10 * smoothstep(0, B["scan"] - B["contra"], t)
    img = zoom(img, z, cx=0.46, cy=0.50)
    return shake(img, 1, int(t * FPS) + 311)


def shot_scan(t):                      # 45–59  the log, and the seventh scan
    img = bg.get("scan")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.55).astype(np.uint8))
    local = t
    # seven rows; the seventh lands with a hard tick and stays lit
    a = smoothstep(0.4, 1.4, local)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, x1 = W * 0.11, W * 0.89
    y0, y1 = H * 0.26, H * 0.72
    d.rectangle([x0, y0, x1, y1], fill=(2, 13, 19, int(236 * a)))
    d.rectangle([x0, y0, x1, y1], outline=(64, 182, 188, int(255 * a)), width=5)
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    if a > 0.02:
        img = text(img, "স্ক্যানার লগ", 44, H * 0.275, colour=(130, 214, 216), alpha=int(255 * a))
    rows = [("০১   কেবিন ১   টিকিট", "১:০২"),
            ("০২   কেবিন ২   টিকিট", "১:১১"),
            ("০৩   কেবিন ৩   টিকিট", "১:২৪"),
            ("০৪   কেবিন ৪   টিকিট", "১:৩৩"),
            ("০৫   কেবিন ৫   টিকিট", "১:৪১"),
            ("০৬   ডাইনিং    টিকিট", "১:৪৭"),
            ("০৭   কেবিন ৪   স্টাফ কার্ড", "১:৫০")]
    for i, (l, r) in enumerate(rows):
        appear = smoothstep(0.6 + i * 0.55, 1.0 + i * 0.55, local)
        if appear <= 0.01:
            continue
        seven = (i == 6)
        # the seventh line lands hard, and pulses once
        col = (250, 232, 190) if seven else (172, 216, 214)
        yy = H * 0.325 + i * H * 0.048
        img = text(img, l, 36, yy, colour=col, alpha=int(255 * appear), centre=False)
        img = text(img, r, 36, yy, colour=col, alpha=int(255 * appear), centre=True)
    # the red underline on row seven, and the ring around the time
    if local > 4.4:
        p = smoothstep(4.4, 5.0, local)
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        yy = H * 0.325 + 6 * H * 0.048 + 46
        d.line([W * 0.16, yy, W * 0.16 + (W * 0.68) * p, yy], fill=(226, 82, 68, 255), width=5)
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    img = zoom(img, 1.02 + 0.07 * smoothstep(0, B["wire"] - B["scan"], t), cx=0.5, cy=0.46)
    return shake(img, 1, int(t * FPS) + 421)


def shot_wire(t):                      # 59–70.2  the vent, the wire, the latch
    img = bg.get("latch")
    # three sub-beats inside one shot: vent -> wire -> latch, on camera moves only
    local = t
    total = B["pen"] - B["wire"]
    if local < total * 0.40:
        z, cy = 1.06 + 0.10 * smoothstep(0, total * 0.40, local), 0.23
    elif local < total * 0.72:
        z, cy = 1.18 + 0.06 * smoothstep(total * 0.40, total * 0.72, local), 0.30
    else:
        z, cy = 1.12 + 0.10 * smoothstep(total * 0.72, total, local), 0.66
    img = zoom(img, z, cx=0.5, cy=cy)
    # the wire catches the light as it is described
    p = smoothstep(2.6, 3.8, local)
    if p > 0.02:
        img = ch.overlay_glow(img, W * 0.52, H * 0.20, 190, (150, 226, 226), 0.10 * p)
    return shake(img, 1, int(t * FPS) + 501)


def shot_pen(t):                       # 70.2–81.6  the pen with the initials
    img = bg.get("cabin")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.62).astype(np.uint8))
    img = zoom(img, 1.30, cx=0.52, cy=0.34)
    # the pen, held up against the cold — the one warm object in part 2
    p = smoothstep(1.2, 2.6, t)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = W * 0.52, H * 0.40
    ln, wd = 235, 13
    # barrel, thin and long — held at a slight angle so it reads as an object
    d.rounded_rectangle([cx - ln, cy - wd, cx + ln, cy + wd], 8,
                        fill=(238, 211, 152, int(255 * p)))
    # the nib end, tapering to a point
    d.polygon([(cx + ln, cy - wd), (cx + ln + 96, cy + 2), (cx + ln, cy + wd)],
              fill=(196, 109, 64, int(255 * p)))
    d.polygon([(cx + ln + 96, cy + 2), (cx + ln + 128, cy + 2), (cx + ln + 96, cy + 7)],
              fill=(246, 228, 186, int(255 * p)))
    # cap, darker, with the clip riding on top
    d.rounded_rectangle([cx - ln, cy - wd, cx - ln + 150, cy + wd], 8,
                        fill=(196, 109, 64, int(255 * p)))
    d.rectangle([cx - ln + 26, cy - wd - 7, cx - ln + 132, cy - wd + 2],
                fill=(238, 211, 152, int(255 * p)))
    # the engraved band where the initials sit
    d.rectangle([cx - 40, cy - wd, cx + 40, cy + wd],
                fill=(210, 150, 92, int(255 * p)))
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    if p > 0.05:
        img = ch.overlay_glow(img, cx, cy, 300, (238, 211, 152), 0.16 * p)
        img = text(img, "এস. এম.", 54, H * 0.475, colour=(246, 228, 186), alpha=int(255 * p))
    return shake(img, 1, int(t * FPS) + 601)


def shot_crash(t):                     # 81.6–93.4  the derailment, remembered
    img = bg.get("platform")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.55).astype(np.uint8))
    # five years ago: the rails bend where they should not
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    y = H * 0.74
    d.polygon([(0, y), (W * 0.34, y - 26), (W * 0.44, y + 190), (W * 0.62, y + 210),
               (W * 0.74, y - 40), (W, y - 60), (W, y - 44), (W * 0.76, y - 24),
               (W * 0.64, y + 232), (W * 0.42, y + 212), (W * 0.32, y - 4), (0, y + 16)],
              fill=(120, 196, 198, 190))
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    # sixteen markers, one per name: a low band of hard posts under the walkway,
    # not scattered arrows. Appearing in three waves, left to right.
    for i in range(16):
        x = W * 0.10 + i * (W * 0.80 / 15)
        base = H * 0.86
        hgt = 62 if i % 4 else 84
        a_ = smoothstep(0.8 + i * 0.13, 1.3 + i * 0.13, t)
        if a_ <= 0.01:
            continue
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.rectangle([x - 4, base - hgt, x + 4, base],
                    fill=(176, 226, 224, int(230 * a_)))
        d.rectangle([x - 16, base - hgt - 12, x + 16, base - hgt],
                    fill=(146, 206, 208, int(230 * a_)))
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    img = zoom(img, 1.05 + 0.05 * smoothstep(0, B["seven"] - B["crash"], t), cx=0.5, cy=0.52)
    return shake(img, 1, int(t * FPS) + 701)


def shot_seven(t):                     # 93.4–102.6  he boarded at Ashuganj
    img = bg.get("gate")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.80).astype(np.uint8))
    # the seventh passenger, walking through the gate — and away
    walk = smoothstep(0.4, 4.2, t)
    cx = W * 0.22 + walk * W * 0.62
    img = ch.figure(img, "walking", cx=cx, base=1640, scale=0.86,
                    phase=t * 4.6, blink=blink_at(t, 3.4, 2.0),
                    look=(0.2, 0.0), rim=(150, 218, 214), rim_offset=(6, -5),
                    body=(5, 15, 22))
    img = zoom(img, 1.06, cx=0.5, cy=0.55)
    # time stamps, cold, ticking in the corner of the frame
    for i, (lab, tt) in enumerate([("আশুগঞ্জ", "১১:০০"), ("ভৈরব", "০৩:০০")]):
        a = smoothstep(1.0 + i * 3.4, 1.8 + i * 3.4, t)
        if a > 0.02:
            img = text(img, f"{lab}  {tt}", 40, H * 0.835 + i * 62,
                       colour=(150, 212, 210), alpha=int(255 * a), centre=False)
    return shake(img, 2 if 0.4 < t < 4.2 else 1, int(t * FPS) + 801)


def shot_face(t):                      # 102.6–108  "the face is familiar"
    img = bg.get("night")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.80).astype(np.uint8))
    img = ch.figure(img, "standing", cx=540, base=1660, scale=1.24,
                    hands="sides", look=(0.0, 0.10), blink=blink_at(t, 4.2, 0.9),
                    rim=(178, 238, 232), rim_offset=(11, -9))
    # push in on the head, which is the point of the shot
    img = zoom(img, 1.10 + 0.16 * smoothstep(0, B["wallet"] - B["face"], t),
               cx=0.5, cy=0.34)
    return shake(img, 1, int(t * FPS) + 901)


def shot_wallet(t):                    # 108–112.4  the empty pocket
    img = bg.get("night")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.62).astype(np.uint8))
    img = zoom(img, 1.34, cx=0.5, cy=0.40)
    # the gesture: a hand going to the breast pocket and finding nothing
    reach = smoothstep(0.5, 1.4, t)
    img = ch.figure(img, "standing", cx=540, base=1500, scale=1.30,
                    hands="up", reach=reach, look=(0.0, 0.30),
                    blink=blink_at(t, 3.0, 1.7), rim=(170, 232, 226),
                    rim_offset=(10, -8))
    img = zoom(img, 1.0 + 0.10 * smoothstep(0, B["far"] - B["wallet"], t), cx=0.5, cy=0.40)
    return shake(img, 1, int(t * FPS) + 1001)


def shot_far(t, t0=0.0, dur=17.0):     # 112.4–123.3  the man at the end of the aisle
    local = t if not t0 else t0 + t
    u = local / max(dur, 1e-6)
    # four lamps; each one dies by swapping to a background that never had it lit
    lit = 4 - sum(1 for at in (0.28, 0.44, 0.60, 0.76) if u > at)
    img = bg.get(f"far{max(0, lit)}")
    # he is there from the first frame, eyes shut; the camera only now admits it.
    # The eyes open once, late, and nothing else in the frame moves.
    open_at = smoothstep(dur - 6.0, dur - 5.0, local)
    img = ch.figure(img, "standing", cx=540, base=1620, scale=0.78,
                    hands="sides", look=(0.0, 0.0), blink=1.0 - open_at,
                    rim=(196, 246, 240), rim_offset=(9, -7))
    # Escalation, not a slow push: three separate camera positions that get closer
    # as he realises, with the aisle lights dying behind him one by one.
    if u < 0.34:
        z, cy = 1.02 + 0.03 * smoothstep(0, 0.34, u), 0.44
        cut_in = 0.0
    elif u < 0.66:
        z, cy = 1.16 + 0.04 * smoothstep(0.34, 0.66, u), 0.40
        cut_in = 1.0
    else:
        z, cy = 1.32 + 0.16 * smoothstep(0.66, 1.0, u), 0.34
        cut_in = 2.0
    img = zoom(img, z, cx=0.5, cy=cy)
    _ = cut_in

    # his eyes open, once, and stay open
    if u > 0.86:
        img = ch.overlay_glow(img, 540, 800, 110, (200, 246, 240), 0.13)

    # he is not alone: the last two seconds raise a second man out of the floor of
    # the frame — same outline, same face, no explanation. He rises; he never walks.
    if u > 0.91:
        g = smoothstep(0.91, 0.99, u)
        img = ch.figure(img, "standing", cx=250, base=1720 + 210 * g,
                        scale=0.62 + 0.10 * g, hands="sides", look=(0.0, 0.0),
                        blink=0.0, rim=(112, 176, 182), rim_offset=(6, -5),
                        body=(4, 12, 18))
    # the dip as he recognises the outline, then nothing
    dip = 1.0 - 0.34 * smoothstep(dur - 1.5, dur, local)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * dip).clip(0, 255).astype(np.uint8))
    return shake(img, 1, int(t * FPS) + 1101)


def shot_end(t):
    return bg.get("black")


# --------------------------------------------------------------------------
# frame router
# --------------------------------------------------------------------------

def render_frame(t):
    if t < B["title"]:
        return shot_door(t)
    if t < B["contra"]:
        return shot_title(t - B["title"])
    if t < B["scan"]:
        return shot_contra(t - B["contra"])
    if t < B["wire"]:
        return shot_scan(t - B["scan"])
    if t < B["pen"]:
        return shot_wire(t - B["wire"])
    if t < B["crash"]:
        return shot_pen(t - B["pen"])
    if t < B["seven"]:
        return shot_crash(t - B["crash"])
    if t < B["face"]:
        return shot_seven(t - B["seven"])
    if t < B["wallet"]:
        return shot_face(t - B["face"])
    if t < B["far"]:
        return shot_wallet(t - B["wallet"])
    if t < B["end"]:
        return shot_far(t - B["far"])
    return shot_end(t)


# --------------------------------------------------------------------------
# audio
# --------------------------------------------------------------------------

def build_audio(path):
    import tkt_audio
    lines = [(L["t0"], os.path.join(VO, L["f"] + ".mp3")) for L in LINES]
    return tkt_audio.build_audio(path, lines=lines, cuts=CLUE_CUTS, total=TOTAL)


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "ticket2_mix.wav")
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
