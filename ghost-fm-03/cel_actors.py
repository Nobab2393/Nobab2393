"""পার্ট ৩-এর কাস্ট: পাঁচটি আঁকা ২ডি সেল-শেড ফিগার, আর তাদের মুখে দুইটা নড়াচড়া।

Parts 1 and 2 asked for one rule and kept it — *only the eyes blink, only the lips move* — so the
face is rebuilt on top of the drawing instead of being animated:

  * **blink** — an eyelid is drawn down over the eye. The eye is an ellipse the drawing already
    agrees with; the lid is a skin-toned shape clipped to it plus one lash line. Four frames.
  * **mouth** — the drawn mouth is covered with skin and redrawn as two lips whose gap follows the
    level of the narration. Nothing else in the face moves.

Both are placed from `FACES`, measured once off each drawing in fractions of the figure's height,
so the same numbers work at any camera size.
"""

import math
import os

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW1 = os.path.join(HERE, "..", "ghost-fm-01", "raw")
RAW2 = os.path.join(HERE, "..", "ghost-fm-02", "raw")
RAW3 = os.path.join(HERE, "raw")

ART = {
    "rj":      os.path.join(RAW1, "char-rj.png"),
    "mitu":    os.path.join(RAW1, "char-mitu.png"),
    "rahmat":  os.path.join(RAW2, "char-rahmat.png"),
    "jalil":   os.path.join(RAW2, "char-jalil.png"),
    "salma":   os.path.join(RAW3, "char-salma.png"),
    "rahmat95": os.path.join(RAW3, "char-rahmat1995.png"),
}
CREAM = np.array([250, 243, 226])

# Part 3 is the dark one: everything the drawings give is pulled down a stop and a half and sat
# toward the cold end, so a cream kurta reads grey-blue under the lamp instead of white.
TINT = np.array([0.78, 0.83, 0.88], dtype=np.float32)
SEAT = np.array([0.05, 0.09, 0.11], dtype=np.float32)
SEAT_AMT = 0.18

# Where the eyes and the mouth sit, in fractions of the *cut* figure (the padded one — the drawing
# sits 17 px in from its top-left corner after the flood-fill and the cream frame). Both are
# fractions of the figure's height, x of its width, so the same numbers survive a zoom.
#   eyes: two centres; erx/ery: the eye's half-extent; mouth: the lip line's centre,
#   mw/mh: its half-width and half-height
FACES = {
    "rj": dict(eyes=[(0.4323, 0.1296), (0.5752, 0.1296)], erx=0.0177, ery=0.0096,
               mouth=(0.4887, 0.1746), mw=0.0164, mh=0.0055, pad=(1.45, 1.05, 1.55),
               lid=(44, 26, 24), lip=(96, 44, 44)),
    "rahmat": dict(eyes=[(0.4565, 0.1111), (0.5942, 0.1111)], erx=0.0203, ery=0.0108,
                   mouth=(0.5072, 0.1660), mw=0.0285, mh=0.0054, pad=(1.42, 1.00, 1.45),
                   lid=(40, 24, 22), lip=(92, 42, 42)),
    "jalil": dict(eyes=[(0.3960, 0.1113), (0.4812, 0.1113)], erx=0.0179, ery=0.0096,
                  mouth=(0.4311, 0.1621), mw=0.0261, mh=0.0082, pad=(1.45, 1.00, 1.30),
                  lid=(50, 32, 28), lip=(88, 40, 40)),
    "mitu": dict(eyes=[(0.4642, 0.1157), (0.6075, 0.1157)], erx=0.0220, ery=0.0096,
                 mouth=(0.5283, 0.1625), mw=0.0210, mh=0.0096, pad=(1.40, 1.00, 1.25),
                 lid=(38, 22, 22), lip=(150, 60, 62)),
    # — the two drawings new to part 3, measured off build/grid-*.png (see tools/measure.py)
    "salma": dict(eyes=[(0.4300, 0.1080), (0.5750, 0.1080)], erx=0.0120, ery=0.0080,
                  mouth=(0.5020, 0.1585), mw=0.0155, mh=0.0060, pad=(1.45, 1.05, 1.55),
                  lid=(40, 24, 22), lip=(118, 48, 50)),
    "rahmat95": dict(eyes=[(0.4340, 0.1230), (0.5710, 0.1230)], erx=0.0140, ery=0.0075,
                     mouth=(0.5040, 0.1680), mw=0.0185, mh=0.0058, pad=(1.42, 1.00, 1.45),
                     lid=(40, 24, 22), lip=(92, 42, 42)),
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
    alpha = Image.fromarray((m.astype(np.uint8) * 255), "L").filter(ImageFilter.GaussianBlur(0.4))
    # erode twice: a drawing dropped on a dark plate shows a one-pixel cream fringe that reads
    # as a cut-out edge. Two pixels in, and the edge is the drawing's own ink.
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MinFilter(3))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.35))

    rgb = np.asarray(frame).astype(np.float32) / 255.0
    rgb = rgb * TINT
    rgb = rgb * (1.0 - SEAT_AMT) + SEAT_AMT * SEAT
    out = Image.fromarray(np.clip(rgb * 255.0, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    out.putalpha(alpha)
    _cut[cid] = out
    return out


_lit = {}


def _shade(fig, light=(0.0, -0.4), key=(1.0, 0.97, 0.92), expo=1.0, wrap=(0.0, 0.0, 0.0),
           wrap_amt=0.0, strength=0.55):
    """Light the drawing like the room around it.

    A cutout carries its own flat light, so dropped into a lamp-lit plate it always looks
    brighter than the wall behind it. Three cheap things sell it:

      * a directional gradient across the figure along the practical's direction — the side away
        from the bulb falls off;
      * an exposure match to the plate behind the figure (a dark corner darkens the drawing);
      * a light wrap: the outermost pixels of the silhouette take a little of the background's
        own colour, so the edge sits in the room instead of on top of it.
    """
    a = np.asarray(fig.convert("RGBA")).astype(np.float32) / 255.0
    rgb, al = a[..., :3], a[..., 3:]
    h, w = rgb.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    g = ((xx / max(1, w - 1)) - 0.5) * light[0] + ((yy / max(1, h - 1)) - 0.5) * light[1]
    g = np.clip(g * 2.0, -1.0, 1.0)
    mult = 1.0 + strength * g
    rgb = rgb * mult[..., None]
    lit = np.clip(g, 0, 1)[..., None]
    rgb = rgb * (1.0 - 0.22 * lit) + rgb * np.array(key, np.float32) * (0.22 * lit * 1.25)
    rgb = rgb * expo
    if wrap_amt > 0.0:
        edge = al[..., 0] - np.asarray(
            Image.fromarray((al[..., 0] * 255).astype(np.uint8), "L")
            .filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.6)),
            np.float32) / 255.0
        edge = np.clip(edge, 0, 1)[..., None] * wrap_amt
        rgb = rgb * (1.0 - edge) + np.array(wrap, np.float32)[None, None, :] * edge
    a = np.concatenate([np.clip(rgb, 0, 1), al], axis=2)
    return Image.fromarray((a * 255).astype(np.uint8), "RGBA")


def figure(cid, h, light=(0.0, -0.4), key=(1.0, 0.97, 0.92), expo=1.0, wrap=(0.0, 0.0, 0.0),
           wrap_amt=0.0):
    ck = (cid, int(h), round(light[0], 2), round(light[1], 2), tuple(round(v, 2) for v in key),
          round(expo, 3), tuple(round(v, 3) for v in wrap), round(wrap_amt, 2))
    if ck in _lit:
        return _lit[ck]
    im = _cutout(cid)
    k = max(1e-3, float(h) / im.height)
    size = (max(1, int(round(im.width * k))), max(1, int(round(im.height * k))))
    im = im.resize(size, Image.LANCZOS)
    im = _shade(im, light, key, expo, wrap, wrap_amt)
    if len(_lit) > 64:
        _lit.clear()
    _lit[ck] = im
    return im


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
    """One eyelid, lowered over the eye. `amount` 0 = open, 1 = shut.

    The lid is the eye's own ellipse, filled with the cheek's tone and pushed down by `amount`;
    the drawing keeps its outline and its upper lash, so what changes is only the white and the
    iris. One curved lash rides the new edge. Four frames, and that is a blink.
    """
    w, h = fig.size
    d = ImageDraw.Draw(canvas)
    for (fx, fy) in f["eyes"]:
        cx, cy = left + fx * w, top + fy * h
        rx, ry = f["erx"] * h, f["ery"] * h
        if amount <= 0.02:
            continue
        orx, ory = rx * 0.86, ry * 0.92
        cheek = np.asarray(canvas.crop((int(cx - orx), int(cy + ory * 0.9),
                                        int(cx + orx), int(cy + ory * 2.8))).convert("RGB"))
        skin = tuple(int(v) for v in np.median(cheek.reshape(-1, 3), axis=0))
        edge = cy - ory + 2.0 * ory * amount
        sag = ory * 0.16

        def lid_pt(u):
            return (cx - orx + 2.0 * orx * u, edge + math.sin(math.pi * u) * sag)

        oval = Image.new("L", canvas.size, 0)
        ImageDraw.Draw(oval).ellipse([cx - orx, cy - ory, cx + orx, cy + ory], fill=255)
        cover = Image.new("L", canvas.size, 0)
        pts = [(cx - orx, cy - ory - 2.0)] + [lid_pt(i / 16.0) for i in range(17)]
        pts += [(cx + orx, cy - ory - 2.0)]
        ImageDraw.Draw(cover).polygon(pts, fill=255)
        mask = Image.fromarray((np.asarray(oval) & np.asarray(cover)).astype(np.uint8))
        mask = mask.filter(ImageFilter.GaussianBlur(max(0.6, ry * 0.10)))
        lay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        lay.paste(skin + (255,), (0, 0), mask)
        canvas.alpha_composite(lay)
        if amount > 0.14:
            d.line([lid_pt(i / 16.0) for i in range(17)], fill=f["lid"],
                   width=max(2, int(ry * 0.28)), joint="curve")


def _mouth(canvas, fig, left, top, f, openness):
    """Lips, redrawn at 24 fps from the level of the line.

    The drawn mouth is covered with the face's own blurred light, then rebuilt as four shapes —
    upper lip, opening, teeth, lower lip — so the mouth reads as a mouth and not as a soft patch.
    """
    w, h = fig.size
    d = ImageDraw.Draw(canvas)
    cx, cy = left + f["mouth"][0] * w, top + f["mouth"][1] * h
    mw, mh = f["mw"] * h, f["mh"] * h
    lip = f["lip"]

    # the cover reaches the lip corners sideways and the chin line below, but stops short of the
    # moustache above — Rahmat's is the one thing the mouth must not smear
    # how far the cover reaches: per face, because the drawing decides where the lip corners are
    # and what sits right above them (Rahmat's and Jalil's moustaches are the fragile ones)
    kx, kt, kb = f.get("pad", (1.50, 1.15, 1.80))
    bx = (cx - mw * kx, cy - mh * kt, cx + mw * kx, cy + mh * kb)
    patch, (px, py) = _local(canvas, bx, max(1.5, mw * 0.30))
    if patch is not None:
        # pull the patch toward the skin on either side of the mouth, or the patch reads as a
        # lighter rectangle sitting on the cheeks — the drawing has no such rectangle
        sides = []
        for sx in (-1, 1):
            box = (canvas, (cx + sx * mw * (kx + 0.25) - mw * 0.35, cy - mh * 0.4,
                            cx + sx * mw * (kx + 0.25) + mw * 0.35, cy + mh * 0.9))
            piece, _ = _local(box[0], box[1], 1.0)
            if piece is not None:
                sides.append(np.asarray(piece.convert("RGB")).reshape(-1, 3))
        if sides:
            tone = np.median(np.concatenate(sides), axis=0)
            a = np.asarray(patch.convert("RGB")).astype(np.float32)
            a = a * 0.45 + tone[None, None, :] * 0.55
            patch = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
        m = Image.new("L", patch.size, 0)
        ImageDraw.Draw(m).ellipse([patch.width * 0.02, patch.height * 0.10,
                                   patch.width * 0.98, patch.height * 0.92], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(max(1.2, mw * 0.26)))
        patch.putalpha(m)
        canvas.alpha_composite(patch, (px, py))

    o = max(0.0, min(1.0, openness))
    lipw = max(2, int(mh * 0.55))
    if o < 0.12:                                   # shut: one soft line, no lipstick
        d.line([(cx - mw * 0.95, cy - mh * 0.10), (cx - mw * 0.30, cy + mh * 0.10),
                (cx, cy + mh * 0.16), (cx + mw * 0.30, cy + mh * 0.10),
                (cx + mw * 0.95, cy - mh * 0.10)], fill=(58, 32, 32),
               width=max(1, int(mh * 0.45)), joint="curve")
        d.line([(cx - mw * 0.62, cy + mh * 0.95), (cx + mw * 0.62, cy + mh * 0.95)],
               fill=(124, 84, 74), width=max(1, int(mh * 0.28)))
        return

    gap = mh * (0.45 + 2.3 * o)
    half = mw * (0.86 + 0.10 * o)
    # the opening is built on a mask, so the teeth and the tongue are cut to the lens instead of
    # floating over it as bars and blobs
    lens = [cx - half, cy - gap * 0.34, cx + half, cy + gap * 0.74]
    op = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(op).ellipse(lens, fill=255)
    op = op.filter(ImageFilter.GaussianBlur(max(0.5, mh * 0.09)))
    tint = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    t = ImageDraw.Draw(tint)
    t.ellipse(lens, fill=(34, 13, 15, 255))
    if o > 0.40:                                   # teeth catch the tube light at the top
        t.polygon([(cx - half * 0.88, cy - gap * 0.34), (cx + half * 0.88, cy - gap * 0.34),
                   (cx + half * 0.80, cy - gap * 0.08), (cx - half * 0.80, cy - gap * 0.08)],
                  fill=(203, 195, 183, 255))
    if o > 0.28:                                   # and the tongue sits at the bottom
        t.ellipse([cx - half * 0.60, cy + gap * 0.36, cx + half * 0.60, cy + gap * 0.80],
                  fill=(120, 52, 58, 255))
    tint.putalpha(ImageChops.multiply(tint.split()[3], op))
    canvas.alpha_composite(tint)
    # the lips, drawn over the opening so the shape closes properly
    d.line([(cx - half * 1.06, cy - gap * 0.30), (cx - half * 0.38, cy - gap * 0.46),
            (cx, cy - gap * 0.38), (cx + half * 0.38, cy - gap * 0.46),
            (cx + half * 1.06, cy - gap * 0.30)], fill=lip, width=lipw, joint="curve")
    d.line([(cx - half * 0.94, cy + gap * 0.66), (cx - half * 0.30, cy + gap * 0.82),
            (cx, cy + gap * 0.78), (cx + half * 0.30, cy + gap * 0.82),
            (cx + half * 0.94, cy + gap * 0.66)], fill=lip, width=lipw, joint="curve")
    d.arc([cx - half * 0.9, cy + gap * 0.84, cx + half * 0.9, cy + gap * 1.45], 200, 340,
          fill=(120, 76, 70), width=max(1, int(mh * 0.40)))


def paste(canvas, cid, x, feet, h, shadow=True, blink=0.0, mouth=None, tilt=0.0, bob=0.0,
          sway=0.0, light=(0.0, -0.4), key=(1.0, 0.97, 0.92), expo=1.0, wrap=(0.0, 0.0, 0.0),
          wrap_amt=0.0):
    """Stand `cid` with their centre on `x`, feet on `feet`, then move them a little.

    `tilt` rocks the whole figure about its feet (a weight shift, not a head turn — a cutout has
    no neck to break), `bob` lifts it a pixel or two on the stressed syllables, `sway` slides it.
    """
    fig = figure(cid, h, light, key, expo, wrap, wrap_amt)
    if abs(tilt) > 0.02:
        fig = fig.rotate(tilt, Image.BICUBIC, center=(fig.width / 2.0, fig.height))
    x = x + sway
    left = int(round(x - fig.width / 2.0))
    top = int(round(feet - fig.height + bob))
    if shadow:
        # a cast shadow, thrown away from the practical rather than straight down. Drawn on a
        # tile the size of the figure (plus the blur), not on the whole frame.
        sx = int(-light[0] * 0.05 * h)
        sy = int(-light[1] * 0.03 * h + 0.004 * h)
        blur = max(2.0, 0.006 * h)
        m = int(blur * 3)
        k = 3.0                                   # the shadow is soft: build it at a third size
        tw, th = int((fig.width + 2 * m) / k), int((fig.height + 2 * m) / k)
        sil = fig.split()[3].resize((max(1, int(fig.width / k)), max(1, int(fig.height / k))),
                                    Image.BILINEAR)
        sil = sil.point(lambda v: int(v * 0.34))
        tile = Image.new("L", (max(1, tw), max(1, th)), 0)
        tile.paste(sil, (int(m / k), int(m / k)))
        tile = tile.filter(ImageFilter.GaussianBlur(max(1.5, blur / k)))
        lay = Image.new("RGBA", tile.size, (5, 8, 10, 255))
        lay.putalpha(tile)
        lay = lay.resize((int(tw * k), int(th * k)), Image.BILINEAR)
        canvas.alpha_composite(lay, (left + sx - m, top + sy - m))
    canvas.alpha_composite(fig, (left, top))
    if cid in FACES and h > 900:          # only where a face is actually big enough to read
        f = FACES[cid]
        if mouth is not None and h > 1150:
            _mouth(canvas, fig, left, top, f, mouth)
        if blink > 0.0:
            _eye(canvas, fig, left, top, f, blink)
    return fig
