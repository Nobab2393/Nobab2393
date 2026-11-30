"""film3.py — সপ্তম টিকিট, ভাগ ৩/৩: "আয়না".

124 s, 1080×1920, 30 fps. The last instalment pays off everything:

  · the pen was never the lawyer's — it was the clerk's
  · the seventh scan was a staff card, and the card was signed out in Kabir's name
  · the "murderer" in the corridor had Kabir's face because it *was* his face
  · the door nobody could open had a mirror behind it, and a mirror is not a door

Structural rule, carried over from part 2 and now enforced by a test:
durations are the only hand-typed numbers. Every start time and every cut is
derived. `python -c "import film3"` prints the whole schedule.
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

VO = os.path.join(HERE, "vo3t")   # the 1.08x pass — same text, tighter read
OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part3.mp4")

TOTAL = 124.0

# --------------------------------------------------------------------------
# the narration timeline
# --------------------------------------------------------------------------

#: measured from the delivered mp3s.
VO_DUR = [13.93, 10.82, 10.67, 11.46, 9.93, 11.05, 13.86, 11.11, 9.31, 9.80]
VO_FILE = ["p3_01", "p3_02", "p3_03", "p3_04", "p3_05",
           "p3_06", "p3_07", "p3_08", "p3_09", "p3_10"]

#: silence after each line. The long one after L1 is the title; the gaps after the
#: three revelations (L6, L7, L8) are the series gates.
GAPS = [3.20, 0.42, 0.40, 0.38, 0.38, 0.60, 0.60, 0.55, 0.45]
COLD = 1.00

_starts, _t = [], COLD
for _i, _d in enumerate(VO_DUR):
    _starts.append(round(_t, 2))
    if _i < len(GAPS):
        _t += _d + GAPS[_i]

LINES = [{"n": i + 1, "f": VO_FILE[i], "t0": _starts[i], "d": VO_DUR[i]}
         for i in range(len(VO_DUR))]

LAST_END = round(_starts[-1] + VO_DUR[-1], 2)

#: the three gates land on the three answers, not on the three questions
CLUE_CUTS = [(LINES[5]["t0"] + LINES[5]["d"] + 0.12, 0.55),   # after L6 "জ্যাকেটটা কে দিয়েছে"
             (LINES[6]["t0"] + LINES[6]["d"] + 0.12, 0.60),   # after L7 "ভিডিওতে আমি হাসছি"
             (LINES[7]["t0"] + LINES[7]["d"] + 0.12, 0.55)]   # after L8 "নিজের কলার ছুঁল"

B = {
    "title":  LINES[0]["t0"] + LINES[0]["d"],
    "derail": LINES[1]["t0"],
    "clerk":  LINES[2]["t0"],
    "rabea":  LINES[3]["t0"],
    "ticket": LINES[4]["t0"],
    "jalil":  LINES[5]["t0"],
    "cctv":   LINES[6]["t0"],
    "leave":  LINES[7]["t0"],
    "mirror": LINES[8]["t0"],
    "end":    TOTAL - 0.55,
    "total":  TOTAL,
}


# --------------------------------------------------------------------------
# shots
# --------------------------------------------------------------------------

def shot_under(t):                     # 0–B.title: under the last lamp, two of him
    img = bg.get("far")
    local = t
    # he does not turn around — the whole first shot is a man refusing to look
    img = ch.figure(img, "standing", cx=380, base=1600, scale=0.92,
                    hands="sides", look=(0.0, 0.0), blink=blink_at(t, 4.2, 0.3),
                    rim=(196, 246, 240), rim_offset=(9, -7))
    if local > 3.0:
        g = smoothstep(3.0, 5.6, local)
        img = ch.figure(img, "standing", cx=760, base=1640, scale=0.88,
                        hands="sides", look=(0.0, 0.0), blink=0.0,
                        rim=(126, 190, 194), rim_offset=(7, -6), body=(4, 12, 18))
    z = 1.02 + 0.06 * smoothstep(0, B["title"], t)
    return shake(zoom(img, z, cx=0.5, cy=0.44), 1, int(t * FPS))


def shot_title(t):                     # the card, over the two of them
    img = zoom(bg.get("far"), 1.30, cx=0.5, cy=0.40)
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.38).astype(np.uint8))
    dur = B["derail"] - B["title"]
    a = smoothstep(0.0, 0.45, t) * (1 - smoothstep(dur - 0.45, dur, t))
    fade = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(fade)
    d.rectangle([0, H * 0.31, W, H * 0.58], fill=(2, 8, 12, int(225 * a)))
    img = Image.alpha_composite(img.convert("RGBA"), fade).convert("RGB")
    for i, (s, size, col) in enumerate([
            ("সপ্তম টিকিট", 84, (232, 252, 248)),
            ("ভাগ ৩ / ৩", 40, (150, 214, 212)),
            ("আয়না", 58, (196, 240, 236))]):
        # rows are spaced by *pixel* advance, not by font size: Bengali ascenders
        # reach above the em box and a size-relative step collides badly.
        rows = (H * 0.345, H * 0.424, H * 0.474)
        img = text(img, s, size, rows[i], colour=col, alpha=int(255 * a))
    return img


def shot_derail(t):                    # the derailment, five years back
    img = bg.get("platform")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.50).astype(np.uint8))
    img = zoom(img, 1.10 + 0.06 * smoothstep(0, B["clerk"] - B["derail"], t), cx=0.5, cy=0.60)
    # seventeen names: sixteen plates and one gap. The gap is the clue, so it is
    # the only thing in the frame that is lit.
    for i in range(17):
        x = W * 0.08 + i * (W * 0.84 / 16)
        a = smoothstep(0.6 + i * 0.11, 1.1 + i * 0.11, t)
        if a <= 0.01:
            continue
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        y = H * 0.80
        if i == 16:                    # the missing body: an outline, unfilled
            d.rectangle([x - 16, y - 78, x + 16, y - 56], outline=(226, 82, 68, int(240 * a)), width=4)
            d.rectangle([x - 4, y - 56, x + 4, y], outline=(226, 82, 68, int(200 * a)), width=3)
        else:
            d.rectangle([x - 4, y - 62, x + 4, y], fill=(150, 206, 206, int(220 * a)))
            d.rectangle([x - 15, y - 74, x + 15, y - 62], fill=(126, 188, 190, int(220 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    return shake(img, 1, int(t * FPS) + 1301)


def shot_clerk(t):                     # 3. the clerk who punched the tickets
    img = bg.get("gate")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.72).astype(np.uint8))
    # he works the window: a small counter, a lamp, and a hand that never stops
    img = zoom(img, 1.14, cx=0.5, cy=0.44)
    img = ch.figure(img, "standing", cx=690, base=1560, scale=0.80,
                    hands="clasp", look=(-0.35, 0.10),
                    blink=blink_at(t, 5.0, 1.4), rim=(148, 214, 212),
                    rim_offset=(7, -6))
    img = ch.overlay_glow(img, 700, 1120, 260, (238, 211, 152), 0.12)
    # the ticket rolls out of the machine, one per second
    for i in range(int(t * 1.2) % 4):
        img = text(img, "০০০০০০০", 26, H * 0.70 + i * 30,
                   colour=(150, 206, 206), alpha=120, centre=False)
    return shake(img, 1, int(t * FPS) + 1401)


def shot_rabea(t):                     # 4. Rabea was right — he *was* there
    img = bg.get("rabea")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.86).astype(np.uint8))
    img = zoom(img, 1.06 + 0.08 * smoothstep(0, B["ticket"] - B["rabea"], t), cx=0.5, cy=0.42)
    img = ch.figure(img, "seated", cx=560, base=1420, scale=1.30, lean=0.05,
                    hands="lap", look=(0.0, -0.25), blink=blink_at(t, 4.6, 2.2),
                    rim=(160, 224, 220), rim_offset=(10, -8))
    img = ch.overlay_glow(img, 60, 760, 300, (150, 220, 216), 0.09)
    return shake(img, 1, int(t * FPS) + 1501)


def shot_ticket(t):                    # 5. the seventh ticket in his own lap
    img = bg.get("cabin")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.58).astype(np.uint8))
    img = zoom(img, 1.44, cx=0.5, cy=0.52)
    # the ticket, held: a pale card with one warm line of print
    y = H * 0.50
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    p = smoothstep(0.6, 1.6, t)
    d.rounded_rectangle([W * 0.18, y - 210, W * 0.82, y + 210], 10,
                        fill=(196, 226, 220, int(255 * p)))
    d.line([W * 0.24, y + 40, W * 0.76, y + 40], fill=(90, 150, 152, int(255 * p)), width=3)
    d.line([W * 0.24, y + 96, W * 0.60, y + 96], fill=(90, 150, 152, int(255 * p)), width=3)
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    if p > 0.05:
        img = text(img, "০৭", 120, y - 190, colour=(22, 60, 66), alpha=int(255 * p))
        img = text(img, "ভৈরব — ফেরার পথ", 34, y - 70,
                   colour=(150, 60, 48), alpha=int(255 * p))
        img = text(img, "১:৫০", 40, y + 130, colour=(40, 86, 92), alpha=int(255 * p))
    return shake(img, 1, int(t * FPS) + 1601)


def shot_jalil(t):                     # 6. "who gave you the jacket?"
    img = bg.get("night")
    img = Image.fromarray((np.asarray(img).astype(np.float32) * 0.78).astype(np.uint8))
    img = zoom(img, 1.08 + 0.10 * smoothstep(0, B["cctv"] - B["jalil"], t), cx=0.5, cy=0.50)
    img = ch.figure(img, "standing", cx=330, base=1700, scale=1.04,
                    hands="clasp", look=(0.40, 0.0), blink=blink_at(t, 3.8, 0.7),
                    rim=(168, 230, 224), rim_offset=(9, -7))
    img = ch.figure(img, "standing", cx=760, base=1700, scale=1.04,
                    hands="pockets", look=(-0.30, 0.0), blink=blink_at(t, 4.4, 2.9),
                    rim=(140, 204, 206), rim_offset=(7, -6), body=(5, 15, 22))
    return shake(img, 1, int(t * FPS) + 1701)


def shot_cctv(t):                      # 7. the recording — and he is smiling
    img = bg.get("cctv")
    img = zoom(img, 1.02 + 0.05 * smoothstep(0, B["leave"] - B["cctv"], t), cx=0.5, cy=0.46)
    # a figure walks out of the scan lane, unhurried
    walk = smoothstep(1.0, 8.0, t)
    img = ch.figure(img, "walking", cx=W * 0.30 + walk * W * 0.34, base=1210, scale=0.52,
                    phase=t * 4.2, blink=0.0, look=(0.0, 0.0),
                    rim=(120, 196, 200), rim_offset=(5, -4), body=(6, 20, 28))
    # the timestamp counts up; the last one is the one that matters
    stamp = 1.0
    if t > 4.2:
        stamp = 1.0 - smoothstep(4.2, 4.6, t)
    if stamp > 0.01:
        img = text(img, "০১:২০", 40, H * 0.585, colour=(178, 236, 236),
                   alpha=int(235 * stamp), centre=True)
    if t > 4.6:
        img = text(img, "০১:৫০", 44, H * 0.585, colour=(242, 226, 186), centre=True)
    return shake(img, 1, int(t * FPS) + 1801)


def shot_leave(t):                     # 8. the platform, seen leaving it
    img = bg.get("edge")
    z = 1.06 + 0.20 * smoothstep(0, B["mirror"] - B["leave"], t)
    img = zoom(img, z, cx=0.62, cy=0.40)
    # the figure under the last lamp, raising a hand — and then not
    img = ch.figure(img, "standing", cx=W * 0.72, base=H * 0.56, scale=0.34,
                    hands="up", reach=0.6 * smoothstep(1.6, 3.0, t),
                    look=(0.0, 0.0), blink=0.0,
                    rim=(176, 232, 226), rim_offset=(4, -3))
    # horizontal motion blur: the camera is on a train that has already left
    if t > 0.4:
        arr = np.asarray(img).astype(np.float32)
        k = 0.35 * smoothstep(0.4, 2.0, t)
        shifted = np.roll(arr, 14, axis=1)
        img = Image.fromarray(np.clip(arr * (1 - k) + shifted * k, 0, 255).astype(np.uint8))
    return shake(img, 2, int(t * FPS) + 1901)


def shot_mirror(t):                    # 9. the door opens on a mirror
    img = bg.get("mirror")
    local = t
    d = B["end"] - B["mirror"]
    # the mirror's reflection is *him*, standing where the body used to sit
    refl = smoothstep(0.5, 2.2, local)
    grin = smoothstep(d - 5.4, d - 4.6, local) if local > d - 5.4 else 0.0
    if refl > 0.02:
        img = ch.figure(img, "standing", cx=W * 0.46, base=H * 0.84,
                        scale=0.50 + 0.16 * smoothstep(0, d, local),
                        hands="sides", look=(0.0, 0.0),
                        blink=blink_at(local, 4.0, 0.5),
                        rim=(190, 242, 238), rim_offset=(6, -5), body=(9, 28, 38),
                        grin=grin)
    img = zoom(img, 1.02 + 0.10 * smoothstep(0, d, local), cx=0.5, cy=0.50)
    if grin > 0.02:
        img = ch.overlay_glow(img, W * 0.46, H * 0.62, 240, (188, 244, 240), 0.10 * grin)
        img = text(img, "সে হাসছে।", 40, H * 0.905,
                   colour=(206, 240, 236), alpha=int(230 * grin))
    return shake(img, 1, int(t * FPS) + 2001)


def shot_end(t):
    return bg.get("black")


# --------------------------------------------------------------------------
# frame router
# --------------------------------------------------------------------------

def render_frame(t):
    if t < B["title"]:
        return shot_under(t)
    if t < B["derail"]:
        return shot_title(t - B["title"])
    if t < B["clerk"]:
        return shot_derail(t - B["derail"])
    if t < B["rabea"]:
        return shot_clerk(t - B["clerk"])
    if t < B["ticket"]:
        return shot_rabea(t - B["rabea"])
    if t < B["jalil"]:
        return shot_ticket(t - B["ticket"])
    if t < B["cctv"]:
        return shot_jalil(t - B["jalil"])
    if t < B["leave"]:
        return shot_cctv(t - B["cctv"])
    if t < B["mirror"]:
        return shot_leave(t - B["leave"])
    if t < B["end"]:
        return shot_mirror(t - B["mirror"])
    return shot_end(t)


# --------------------------------------------------------------------------
# audio / main
# --------------------------------------------------------------------------

def build_audio(path):
    import tkt_audio
    lines = [(L["t0"], os.path.join(VO, L["f"] + ".mp3")) for L in LINES]
    return tkt_audio.build_audio(path, lines=lines, cuts=CLUE_CUTS, total=TOTAL)


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "ticket3_mix.wav")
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
