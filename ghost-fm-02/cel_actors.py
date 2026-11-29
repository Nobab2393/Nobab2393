"""পার্ট ২-এর কাস্ট: চারটি আঁকা ২ডি সেল-শেড ফিগার, আর তাদের মুখে দুইটা নড়াচড়া।

Part 1 held the drawings perfectly still. Part 2 asked for the other half of the rule — *only the
eyes blink, only the lips move* — so the face is rebuilt on top of the drawing instead of being
animated:

  * **blink** — an eyelid is drawn down over the eye. The eye is an ellipse the drawing already
    agrees with; the lid is a skin-toned shape clipped to it plus one lash line. Four frames.
  * **mouth** — the drawn mouth is covered with skin and redrawn as two lips whose gap follows the
    level of the narration. Nothing else in the face moves.

Both are placed from `FACES`, measured once off each drawing in fractions of the figure's height,
so the same numbers work at any camera size.
"""

import os

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW1 = os.path.join(HERE, "..", "ghost-fm-01", "raw")
RAW2 = os.path.join(HERE, "raw")

ART = {
    "rj":     os.path.join(RAW1, "char-rj.png"),
    "mitu":   os.path.join(RAW1, "char-mitu.png"),
    "rahmat": os.path.join(RAW2, "char-rahmat.png"),
    "jalil":  os.path.join(RAW2, "char-jalil.png"),
}
CREAM = np.array([250, 243, 226])

TINT = np.array([0.90, 0.94, 0.97], dtype=np.float32)
SEAT = np.array([0.06, 0.10, 0.12], dtype=np.float32)
SEAT_AMT = 0.10

# where the eyes and the mouth sit, in fractions of the cropped figure
#   eyes: (x as a fraction of width, y as a fraction of height); erx/ery in fractions of height
FACES = {
    "rj": dict(eyes=[(0.3810, 0.1019), (0.6061, 0.1019)], erx=0.0158, ery=0.0086,
               mouth=(0.4935, 0.1550), mw=0.0143, mh=0.0043,
               lid=(44, 26, 24), lip=(96, 44, 44)),
    "rahmat": dict(eyes=[(0.4357, 0.0967), (0.6141, 0.0967)], erx=0.0142, ery=0.0071,
                   mouth=(0.5228, 0.1309), mw=0.0156, mh=0.0036,
                   lid=(40, 24, 22), lip=(92, 42, 42)),
    "jalil": dict(eyes=[(0.7473, 0.0953), (0.8571, 0.0953)], erx=0.0144, ery=0.0101,
                  mouth=(0.8407, 0.1515), mw=0.0188, mh=0.0144,
                  lid=(50, 32, 28), lip=(88, 40, 40)),
    "mitu": dict(eyes=[(0.3850, 0.0980), (0.6050, 0.0980)], erx=0.0160, ery=0.0090,
                 mouth=(0.4950, 0.1500), mw=0.0150, mh=0.0048,
                 lid=(38, 22, 22), lip=(150, 60, 62)),
}

_cut = {}


def _cutout(cid):
    if cid in _cut:
        return _cut[cid]
    im = Image.open(ART[cid]).convert("RGB")
    # the cream is only *background* where it touches the border — a white kurta is not a hole,
    # so the paper is flooded from the four corners instead of matched by colour
    flood = im.copy()
    for corner in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)):
        ImageDraw.floodfill(flood, corner, (255, 0, 255), thresh=30)
    a = np.asarray(flood)
    mask = ~((a[..., 0] == 255) & (a[..., 1] == 0) & (a[..., 2] == 255))
    ys, xs = np.nonzero(mask)
    pad = 13
    im = im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad),
                  min(im.width, xs.max() + pad), min(im.height, ys.max() + pad)))

    frame = Image.new("RGB", (im.width + 8, im.height + 8), tuple(int(v) for v in CREAM))
    frame.paste(im, (4, 4))
    # pad with cream, then flood again so the padding stays background and the figure stays solid
    flood2 = frame.copy()
    for corner in ((0, 0), (frame.width - 1, 0), (0, frame.height - 1),
                   (frame.width - 1, frame.height - 1)):
        ImageDraw.floodfill(flood2, corner, (255, 0, 255), thresh=30)
    fa = np.asarray(flood2)
    m = ~((fa[..., 0] == 255) & (fa[..., 1] == 0) & (fa[..., 2] == 255))
    alpha = Image.fromarray((m.astype(np.uint8) * 255), "L").filter(ImageFilter.GaussianBlur(0.8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))

    rgb = np.asarray(frame).astype(np.float32) / 255.0
    rgb = rgb * TINT
    rgb = rgb * (1.0 - SEAT_AMT) + SEAT_AMT * SEAT
    out = Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    out.putalpha(alpha)
    _cut[cid] = out
    return out


def figure(cid, h):
    im = _cutout(cid)
    k = max(1e-3, float(h) / im.height)
    size = (max(1, int(round(im.width * k))), max(1, int(round(im.height * k))))
    return im.resize(size, Image.LANCZOS)


def _local(canvas, box, blur):
    """The frame under a box, blurred — used as the fill for a lid or a lip cover, so the patch
    keeps the drawing's own light instead of flattening it to one sampled colour."""
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(canvas.width, x1), min(canvas.height, y1)
    if x1 <= x0 or y1 <= y0:
        return None, (x0, y0)
    piece = canvas.crop((x0, y0, x1, y1)).convert("RGB").filter(ImageFilter.GaussianBlur(blur))
    return piece.convert("RGBA"), (x0, y0)


def _skin(fig, f):
    """Skin tone, read off the bridge of the nose — the one patch that is always skin."""
    w, h = fig.size
    ex = (f["eyes"][0][0] + f["eyes"][1][0]) * 0.5
    x = int(ex * w)
    y = int((f["eyes"][0][1] * 0.55 + f["mouth"][1] * 0.45) * h)
    r = max(2, int(0.008 * h))
    patch = np.asarray(fig.crop((x - r, y - r, x + r, y + r)))[..., :3].reshape(-1, 3)
    return tuple(int(v) for v in np.median(patch, axis=0))


def _eye(canvas, fig, left, top, f, amount):
    """One eyelid, drawn down over the eye. `amount` 0 = open, 1 = shut."""
    w, h = fig.size
    d = ImageDraw.Draw(canvas)
    for (fx, fy) in f["eyes"]:
        cx, cy = left + fx * w, top + fy * h
        rx, ry = f["erx"] * h, f["ery"] * h
        lid = (6, 9, 11)
        # the lid: skin dropped from the top of the eye down to `amount`
        bottom = cy - ry + 2.0 * ry * amount
        if bottom <= cy - ry:
            continue
        m = Image.new("L", canvas.size, 0)
        ImageDraw.Draw(m).ellipse([cx - rx * 1.08, cy - ry * 1.15, cx + rx * 1.08, cy + ry * 1.15],
                                  fill=255)
        cut = Image.new("L", canvas.size, 0)
        ImageDraw.Draw(cut).rectangle([0, 0, canvas.width, int(bottom)], fill=255)
        m = Image.fromarray((np.asarray(m) & np.asarray(cut)).astype(np.uint8))
        bx = (cx - rx * 1.3, cy - ry * 1.4, cx + rx * 1.3, cy + ry * 1.4)
        patch, (px, py) = _local(canvas, bx, max(1.4, ry * 0.9))
        if patch is not None:
            pm = m.crop((px, py, px + patch.width, py + patch.height))
            patch.putalpha(pm)
            canvas.alpha_composite(patch, (px, py))
        # the lash line sits on the bottom edge of the lid
        if amount > 0.16:
            d.line([(cx - rx * 0.98, bottom), (cx + rx * 0.98, bottom)],
                   fill=lid, width=max(2, int(ry * 0.55)))
        if amount > 0.55:   # shut: one crease under the lash
            d.line([(cx - rx * 0.80, bottom + ry * 0.55), (cx + rx * 0.80, bottom + ry * 0.55)],
                   fill=(150, 110, 96), width=max(2, int(ry * 0.34)))


def _mouth(canvas, fig, left, top, f, openness):
    w, h = fig.size
    d = ImageDraw.Draw(canvas)
    cx, cy = left + f["mouth"][0] * w, top + f["mouth"][1] * h
    mw, mh = f["mw"] * h, f["mh"] * h
    # paint the drawn mouth out with the face's own light, not a flat swatch
    bx = (cx - mw * 1.5, cy - mh * 1.7, cx + mw * 1.5, cy + mh * 1.8)
    patch, (px, py) = _local(canvas, bx, max(1.3, mw * 0.32))
    if patch is not None:
        m = Image.new("L", patch.size, 0)
        ImageDraw.Draw(m).ellipse([patch.width * 0.06, patch.height * 0.10,
                                   patch.width * 0.94, patch.height * 0.92], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(max(1.0, mw * 0.22)))
        patch.putalpha(m)
        canvas.alpha_composite(patch, (px, py))
    gap = mh * (0.30 + 3.2 * max(0.0, min(1.0, openness)))
    if gap < mh * 0.55:            # closed: one lip line, and the shadow under the lower lip
        d.line([(cx - mw * 1.05, cy), (cx + mw * 1.05, cy)], fill=f["lip"],
               width=max(2, int(mh * 1.15)))
        d.line([(cx - mw * 0.80, cy + mh * 1.15), (cx + mw * 0.80, cy + mh * 1.15)],
               fill=(120, 78, 70), width=max(1, int(mh * 0.5)))
        return
    d.ellipse([cx - mw * 1.05, cy - gap * 0.55, cx + mw * 1.05, cy + gap],
              fill=(28, 14, 16))
    d.ellipse([cx - mw * 0.80, cy + gap * 0.10, cx + mw * 0.80, cy + gap * 0.75],
              fill=(116, 52, 56))
    d.line([(cx - mw * 1.12, cy - gap * 0.52), (cx + mw * 1.12, cy - gap * 0.52)],
           fill=f["lip"], width=max(2, int(mh * 0.9)))


def paste(canvas, cid, x, feet, h, shadow=True, blink=0.0, mouth=None):
    """Stand `cid` with their centre on `x`, feet on `feet`, then move only the face."""
    fig = figure(cid, h)
    left = int(round(x - fig.width / 2.0))
    top = int(round(feet - fig.height))
    if shadow:
        sil = Image.new("RGBA", fig.size, (0, 0, 0, 0))
        sil.putalpha(fig.split()[3].point(lambda v: int(v * 0.60)))
        layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        off = min(12.0, 0.018 * h)
        layer.paste((6, 9, 11, 255), (left + int(off), top + int(off * 0.8)), sil)
        canvas.alpha_composite(layer)
    canvas.alpha_composite(fig, (left, top))
    if cid in FACES and h > 900:          # only where a face is actually big enough to read
        f = FACES[cid]
        if mouth is not None and h > 1150:
            _mouth(canvas, fig, left, top, f, mouth)
        if blink > 0.0:
            _eye(canvas, fig, left, top, f, blink)
    return fig
