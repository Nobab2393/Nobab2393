"""Every shot, one frame, on one sheet — for reviewing framing before a full render.

    python3 tools/sheet.py               # build/shot-sheet.png (6 x 6, 300 x 533 thumbs)
"""

import json
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

import deva  # noqa: E402
import film  # noqa: E402

BUILD = os.path.join(ROOT, "build")
COLS, TW, TH, GAP, PAD = 6, 300, 533, 10, 18


def main():
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    shots = tl["shots"]
    rows = (len(shots) + COLS - 1) // COLS
    W = PAD * 2 + COLS * TW + (COLS - 1) * GAP
    H = PAD * 2 + rows * (TH + 26) + (rows - 1) * GAP
    sheet = Image.new("RGBA", (W, H), (10, 12, 16, 255))
    d = ImageDraw.Draw(sheet)
    for i, s in enumerate(shots):
        t = (s["t0"] + s["t1"]) / 2
        im = film.frame_at(t, tl).resize((TW, TH), Image.LANCZOS)
        x = PAD + (i % COLS) * (TW + GAP)
        y = PAD + (i // COLS) * (TH + 26 + GAP)
        sheet.paste(im, (x, y))
        deva.draw_text(sheet, (x + 4, y + TH + 12), "%s · %.1f s" % (s["id"], t), 16, 500,
                       (198, 208, 206), anchor="lm")
    out = os.path.join(BUILD, "shot-sheet.png")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size, "%d shots" % len(shots))


if __name__ == "__main__":
    main()
