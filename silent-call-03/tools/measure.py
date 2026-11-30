"""Measure a character sheet: cut it out, then print a zoomed head with a fractional grid.

The FACES table in cel_actors.py is in fractions of the *cutout* (padded, cream-framed), so the
grid here is drawn in exactly those units. Read the eye centres and the lip line off the zoom,
put them in FACES, then `--probe` draws what the numbers actually do on the face.

    python3 tools/measure.py salma              # build/cut-salma.png + build/grid-salma.png
    python3 tools/measure.py salma --probe      # + build/probe-salma.png (blink + mouth wide open)
"""

import argparse
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

import cel_actors as C  # noqa: E402

BUILD = os.path.join(ROOT, "build")


def cut(cid):
    """The cutout, exactly as the film builds it (flood-fill from the four corners)."""
    im = Image.open(C.ART[cid]).convert("RGB")
    flood = im.copy()
    for corner in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
        ImageDraw.floodfill(flood, corner, (255, 0, 255), thresh=30)
    a = np.asarray(flood)
    mask = ~((a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255))
    ys, xs = np.nonzero(mask)
    pad = 13
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad),
           min(im.width, xs.max() + pad), min(im.height, ys.max() + pad))
    crop = im.crop(box)
    frame = Image.new("RGB", (crop.width + 8, crop.height + 8), (250, 243, 226))
    frame.paste(crop, (4, 4))
    return frame, box


def head_box(w, h):
    """The head, generously: the top 26% of the cutout, full width."""
    return (0, 0, w, int(h * 0.26))


def grid(cid, scale=3, win=None):
    os.makedirs(BUILD, exist_ok=True)
    frame, box = cut(cid)
    w, h = frame.size
    frame.save(os.path.join(BUILD, "cut-%s.png" % cid))
    hx0, hy0, hx1, hy1 = head_box(w, h)
    if win:
        hx0, hy0, hx1, hy1 = [int(round(v * d)) for v, d in
                              zip(win, (w, h, w, h))]
    head = frame.crop((hx0, hy0, hx1, hy1)).resize(((hx1 - hx0) * scale, (hy1 - hy0) * scale),
                                                   Image.LANCZOS)
    d = ImageDraw.Draw(head)
    step = 0.01 if (hy1 - hy0) * scale / h < 400 else 0.005
    for i in range(1, 400):                    # thin lines every 0.01 of height
        fy = i * step
        if fy * h > (hy1 - hy0):
            break
        y = fy * h * scale
        col = (255, 120, 60) if abs(fy * 20 - round(fy * 20)) < 1e-6 else (120, 160, 200)
        d.line([(0, y), (head.width, y)], fill=col, width=1)
        d.text((3, y + 1), "%.3f" % fy, fill=(255, 180, 120))
    for i in range(1, 600):
        fx = i * step
        if fx * w > (hx1 - hx0):
            break
        x = fx * w * scale
        col = (255, 120, 60) if abs(fx * 20 - round(fx * 20)) < 1e-6 else (120, 160, 200)
        d.line([(x, 0), (x, head.height)], fill=col, width=1)
        d.text((x + 1, 2), "%.3f" % fx, fill=(255, 180, 120))
    head.save(os.path.join(BUILD, "grid-%s.png" % cid))
    print("%-10s sheet %s  cutout %dx%d  (crop box %s)" % (cid, C.ART[cid], w, h, box))
    print("           head zoom -> build/grid-%s.png  (%dx%d)" % (cid, head.width, head.height))


def probe(cid, scale=3):
    """Draw the FACES numbers on the face: eyes shut, mouth at full openness."""
    f = C.FACES[cid]
    frame, _ = cut(cid)
    w, h = frame.size
    im = frame.convert("RGBA").copy()
    left, top = 0, 0
    fig = im
    C._eye(im, fig, left, top, f, 1.0)
    C._mouth(im, fig, left, top, f, 1.0)
    x0, y0, x1, y1 = head_box(w, h)
    out = im.convert("RGB").crop((x0, y0, x1, y1))
    out = out.resize((out.width * scale, out.height * scale), Image.LANCZOS)
    out.save(os.path.join(BUILD, "probe-%s.png" % cid))
    print("wrote build/probe-%s.png" % cid)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("cid")
    ap.add_argument("--probe", action="store_true")
    ap.add_argument("--scale", type=int, default=3)
    ap.add_argument("--win", default="", help="x0,y0,x1,y1 in fractions, for a tight zoom")
    a = ap.parse_args()
    if a.probe:
        probe(a.cid, a.scale)
    else:
        win = [float(v) for v in a.win.split(",")] if a.win else None
        grid(a.cid, a.scale, win)
