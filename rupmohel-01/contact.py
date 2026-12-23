"""A contact sheet: twelve frames, in order, with the beat under each one.

    python3 contact.py build/eleven-eleven-p3.mp4 eleven-eleven-p3-contact.png
"""

import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw

import deva
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
COLS, ROWS = 6, 4      # the 22 shots of রূপমহল, episode 1
TW, TH = 268, 476          # a 1080×1920 frame at a quarter, eight to a row
GAP, PAD, HEAD = 12, 40, 138


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def grab(video, t, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-ss", "%.3f" % t, "-i", video,
                    "-frames:v", "1", out], check=True)
    return Image.open(out).convert("RGB")


def main(video, out):
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    total = tl["total"]
    # one frame from the middle of a shot, twelve shots spread across the film
    shots = tl["shots"]
    n = len(shots)
    times = [(s["t0"] + s["t1"]) / 2 for s in shots]
    W = PAD * 2 + COLS * TW + (COLS - 1) * GAP
    rows = (len(times) + COLS - 1) // COLS
    H = HEAD + PAD + rows * TH + (rows - 1) * GAP + PAD
    sheet = Image.new("RGBA", (W, H), (18, 14, 11, 255))
    d = ImageDraw.Draw(sheet)
    deva.draw_text(sheet, (PAD, 52), L.TITLE, 52, 700, (234, 242, 232), anchor="lm")
    deva.draw_text(sheet, (PAD + 470, 58), "%s · %d শট · %0.1f সেকেন্ড · ৩০ fps"
                   % (L.SUBTITLE, len(times), total), 22, 500, (196, 172, 130), anchor="lm")
    d.line([(PAD, 104), (W - PAD, 104)], fill=(214, 172, 96), width=2)

    for i, t in enumerate(times):
        im = grab(video, t, os.path.join(BUILD, "_grab.png"))
        im = im.resize((TW, TH), Image.LANCZOS)
        x = PAD + (i % COLS) * (TW + GAP)
        y = HEAD + (i // COLS) * (TH + GAP)
        sheet.alpha_composite(im.convert("RGBA"), (x, y))
        deva.draw_text(sheet, (x + 8, y + TH - 6), "%0.1f s" % t, 22, 500, (220, 216, 208),
                       anchor="lm")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size)


if __name__ == "__main__":
    v = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "raat-dutar-ghoshona-p1-1080x1920.mp4")
    o = sys.argv[2] if len(sys.argv) > 2 else os.path.join(
        os.path.join(HERE, "raat-dutar-ghoshona-p1-contact.png"))
    main(v, o)
