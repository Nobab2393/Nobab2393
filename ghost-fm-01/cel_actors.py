"""The cast, as 2D cel-shaded art (`raw/char-*.png`) instead of the vector rig.

The film was drawn by `rig.py`, which is a real two-tone cel rig but a very simple one: a tube
body, a dot eye, a single crescent of shadow. The character sheet art is the same idea carried
much further — printed ink weight, a proper face, cloth folds done as flat shapes.

So: cut the cream away, tint the drawing down to the plate's teal-and-lamp light, and paste it
where the rig would have stood. The camera still does the moving; the figure itself is held, the
way a cel is held on twos.

Two things keep the cutout from looking pasted:

  * `TINT` pulls the drawing's cream-lit colours toward the plate the same way `film.cine()` pulls
    the whole frame — minus the lift, so the blacks still meet the background.
  * a hard, offset silhouette behind the figure (no blur) sits it in the room.

    python3 film.py --art --stills 5,22      # review frames with the art cast
"""

import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")

ART = {"rj": "char-rj.png", "mitu": "char-mitu.png", "nana": "char-nana.png"}
CREAM = np.array([250, 243, 226])

# how far to pull the drawing into the film's light: cool and a little under
TINT = np.array([0.90, 0.94, 0.97], dtype=np.float32)
SEAT = np.array([0.06, 0.10, 0.12], dtype=np.float32)
SEAT_AMT = 0.10

_cut = {}


def _cutout(cid):
    """RGBA drawing, cream gone, cropped to the ink, tinted for the film."""
    if cid in _cut:
        return _cut[cid]
    im = Image.open(os.path.join(RAW, ART[cid])).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    mask = np.abs(a - CREAM).sum(axis=2) > 46
    ys, xs = np.nonzero(mask)
    pad = 13
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                  min(im.width, xs.max() + pad), min(im.height, ys.max() + pad)))

    # a hair of padding so the ink edge is not cut by the mask blur
    frame = Image.new("RGB", (im.width + 8, im.height + 8), tuple(int(v) for v in CREAM))
    frame.paste(im, (4, 4))
    m = (np.abs(np.asarray(frame).astype(np.int16) - CREAM).sum(axis=2) > 46)
    alpha = Image.fromarray((m.astype(np.uint8) * 255), "L").filter(ImageFilter.GaussianBlur(0.8))
    # eat a pixel of edge so the cream under the ink cannot fringe against a dark plate
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))

    rgb = np.asarray(frame).astype(np.float32) / 255.0
    rgb = rgb * TINT
    rgb = rgb * (1.0 - SEAT_AMT) + SEAT_AMT * SEAT
    out = Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    out.putalpha(alpha)
    _cut[cid] = out
    return out


def figure(cid, h):
    """The drawing, scaled to a body `h` pixels tall."""
    im = _cutout(cid)
    k = max(1e-3, float(h) / im.height)
    size = (max(1, int(round(im.width * k))), max(1, int(round(im.height * k))))
    return im.resize(size, Image.LANCZOS)


def paste(canvas, cid, x, feet, h, shadow=True):
    """Stand `cid` with their centre on `x` and their feet on `feet`."""
    fig = figure(cid, h)
    left = int(round(x - fig.width / 2.0))
    top = int(round(feet - fig.height))
    if shadow:
        # one hard silhouette, nudged right and down — no blur, so it stays ink and not lighting
        sil = Image.new("RGBA", fig.size, (0, 0, 0, 0))
        sil.putalpha(fig.split()[3].point(lambda v: int(v * 0.60)))
        layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        off = min(12.0, 0.018 * h)          # a close-up must not get a sticker outline
        layer.paste((6, 9, 11, 255), (left + int(off), top + int(off * 0.8)), sil)
        canvas.alpha_composite(layer)
    canvas.alpha_composite(fig, (left, top))
    return fig
