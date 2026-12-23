"""Who is in the frame.

The people in this film are not drawn with shapes — they are cel sprites generated on a flat
chroma-green ground, keyed out here, graded into the room's light, and then animated: the lids
close, the mouth opens on the level of the line. Everything else (breath, drift, tilt) is
inherited from the camera.

    python3 cast.py --check      # key every sprite and write build/cast-*.png
"""

import os

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = os.path.join(HERE, "char")
BUILD = os.path.join(HERE, "build")

_sprites = {}
_prepared = {}


# --------------------------------------------------------------------------- the key
def key(path):
    """Chroma green out, despilled, one pixel eroded so no bright rim survives."""
    if path in _sprites:
        return _sprites[path]
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dom = g - np.maximum(r, b)                       # how green a pixel is
    alpha = np.clip((48.0 - dom) / 42.0, 0.0, 1.0)   # 1 inside the figure, 0 on the screen
    alpha = (alpha * 255.0).astype(np.uint8)

    out = Image.fromarray(a.astype(np.uint8), "RGB").convert("RGBA")
    # despill: anything that kept a green cast is pulled back to its own red/blue level
    arr = np.asarray(out).astype(np.float32).copy()
    spill = np.clip(arr[..., 1] - np.maximum(arr[..., 0], arr[..., 2]), 0, None)
    arr[..., 1] -= spill * 0.85
    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")

    al = Image.fromarray(alpha, "L").filter(ImageFilter.MinFilter(3))
    al = al.filter(ImageFilter.GaussianBlur(0.7))
    out.putalpha(al)
    out = out.crop(out.split()[3].getbbox())
    _sprites[path] = out
    return out


def sprite(name):
    return key(os.path.join(CHAR, name + ".png"))


# --------------------------------------------------------------------------- the face
_pal = {}


def palette_px(im, box):
    """Skin, ink and tooth colour for a mouth, lifted from the pixels around it.

    Sampled off the finished frame (already graded, already lit), so the drawn mouth sits in the
    same light as the face wearing it instead of being graded twice.
    """
    a = np.asarray(im.crop(box).convert("RGB")).astype(np.float32)
    px = a.reshape(-1, 3)
    if px.shape[0] < 8:
        return (70, 78, 84), (18, 18, 20), (120, 130, 138)
    lum = px @ np.array([0.299, 0.587, 0.114], np.float32)
    lo, hi = np.percentile(lum, 40), np.percentile(lum, 70)
    mid = px[(lum > lo) & (lum < hi)]
    skin = tuple(int(v) for v in np.median(mid if len(mid) > 8 else px, axis=0))
    ink = tuple(int(v * 0.55) for v in np.median(px[lum < np.percentile(lum, 20)], axis=0))
    # teeth are the one thing in a drawn mouth that is not skin: bone, a shade under the lit
    # cheek, never a white bar
    teeth = tuple(min(255, int(v * 0.96 + 12)) for v in skin)
    return skin, ink, teeth


def mouth_on(canvas, box, viseme, amt=1.0):
    """Draw the shape the mouth is making: আ open, ই spread, ও round, ম/ব/প pressed.

    `box` is the mouth rectangle in canvas pixels. Everything grows downward from the lip line,
    the way a jaw actually opens, so the sprite's own upper lip stays where it is and only the
    lower lip and the dark inside move.
    """
    x0, y0, x1, y1 = box
    mw, mh = x1 - x0, y1 - y0
    if mw < 4 or mh < 3:
        return canvas
    cx = (x0 + x1) * 0.5
    lip_y = y0 + mh * 0.46
    pad = int(mh * 1.3)
    skin, ink, teeth = palette_px(canvas, (int(x0 - pad), int(y0 - pad),
                                           int(x1 + pad), int(y1 + pad)))
    amt = max(0.0, min(1.0, amt * 0.88))
    S = 4
    lw, lh = int(mw * 1.7) + 12, int(mh * 3.4) + 12
    lay = Image.new("RGBA", (lw * S, lh * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    ccx, ccy = lw * S / 2, (lip_y - y0 + 6 + mh * 1.2) * S

    def lift(dx, dy, rx, ry, colour):
        d.ellipse([ccx + (dx - rx) * S, ccy + (dy - ry) * S,
                   ccx + (dx + rx) * S, ccy + (dy + ry) * S], fill=colour)

    lipc = tuple(int(v * 0.94) for v in skin)
    dim_teeth = teeth

    if viseme == 1:                              # pressed: lips narrow, no opening
        lift(0, 0, mw * 0.50, mh * 0.13 * (0.7 + 0.3 * amt), ink + (255,))
    elif viseme == 2:                            # আ — jaw down
        ry = mh * (0.18 + 0.26 * amt)
        rx = mw * 0.36
        lift(0, ry * 0.78, rx + mw * 0.04, ry + mh * 0.04, lipc + (255,))
        lift(0, ry * 0.78, rx, ry, (11, 10, 12, 255))                 # the dark inside
        lift(0, ry * 1.45, rx * 0.62, ry * 0.34, (70, 40, 40, 225))   # tongue
        lift(0, ry * 0.52, rx * 0.70, ry * 0.26, dim_teeth + (238,))  # upper teeth
        lift(0, ry * 0.40, rx * 0.62, ry * 0.19, (11, 10, 12, 255))   # ...with a dark lip over
    elif viseme == 3:                            # ই / এ — wide, thin, teeth
        ry = mh * (0.09 + 0.13 * amt)
        rx = mw * 0.44
        lift(0, ry * 0.9, rx + mw * 0.03, ry + mh * 0.03, lipc + (255,))
        lift(0, ry * 0.9, rx, ry, (12, 11, 13, 255))
        lift(0, ry * 0.62, rx * 0.74, ry * 0.50, dim_teeth + (238,))
        lift(0, ry * 0.40, rx * 0.70, ry * 0.26, (12, 11, 13, 255))
    elif viseme == 4:                            # ও / উ — round and forward
        ry = mh * (0.17 + 0.19 * amt)
        rx = mw * 0.25
        lift(0, ry * 0.9, rx + mw * 0.03, ry + mh * 0.03, lipc + (255,))
        lift(0, ry * 0.9, rx, ry, (11, 10, 12, 255))
        lift(0, ry * 1.35, rx * 0.55, ry * 0.30, (66, 38, 38, 210))

    lay = lay.resize((lw, lh), Image.LANCZOS)
    at = (int(cx - lw / 2), int(lip_y - (ccy / S) + 0))
    if canvas.mode == "RGBA":
        canvas.alpha_composite(lay, at)
    else:
        canvas.paste(lay, at, lay)
    return canvas


def face(im, anchors, blink=0.0, mouth=0.0):
    """Close the lids: the skin comes down over the eye, and a lash line draws itself.

    `anchors` are fractions of the sprite: eye boxes as (x0, y0, x1, y1) per eye. Blink is 0..1,
    quantised by the caller so the drawing does not shimmer. The mouth is drawn later, on the
    frame itself (`mouth_on`), so a moving mouth costs no new sprite.
    """
    if blink <= 0.02:
        return im
    w, h = im.size
    out = im.copy()
    for (x0, y0, x1, y1) in anchors["eyes"]:
        _lid(out, x0 * w, y0 * h, x1 * w, y1 * h, min(1.0, blink))
    return out


def _lid(im, ex0, ey0, ex1, ey1, blink, S=4):
    """One eyelid, drawn over the sprite's own eye.

    Cartoons do not squash: the eye has painted lashes and a highlight, and squeezing them into a
    slit turns the whole face to mush. So the lid is drawn the way an animator would draw it —
    skin comes down over the eye, and a thick lash line is laid across, sagging in the middle.
    The ellipse is inset inside the anchor box so the sprite's own outline, lashes and glasses
    survive the fill.
    """
    ew, eh = ex1 - ex0, ey1 - ey0
    if ew < 4 or eh < 4:
        return
    cx0, cy0 = int(max(0, ex0 - ew * 0.35)), int(max(0, ey0 - eh * 0.60))
    cx1, cy1 = int(min(im.width, ex1 + ew * 0.35)), int(min(im.height, ey1 + eh * 0.60))
    if cx1 - cx0 < 8 or cy1 - cy0 < 8:
        return
    box = (cx0, cy0, cx1, cy1)
    crop = im.crop(box)
    a = np.asarray(crop.convert("RGB")).astype(np.float32)
    ring = np.concatenate([a[:2].reshape(-1, 3), a[-2:].reshape(-1, 3),
                           a[:, :2].reshape(-1, 3), a[:, -2:].reshape(-1, 3)])
    # only warm pixels: a crop that catches the edge of the figure must never teach the lid that
    # skin is green
    warm = ((ring[:, 0] > ring[:, 1] + 16) & (ring[:, 0] > ring[:, 2] + 26)
            & (ring[:, 0] > 70) & (ring[:, 0] < 253))
    skin = np.median(ring[warm] if warm.sum() > 24 else ring, axis=0)
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    dark = a[lum <= np.percentile(lum, 10)]
    dark = dark[(dark[:, 1] < dark[:, 0] + 40) & (dark[:, 2] < dark[:, 1] + 40)]
    ink = np.median(dark, axis=0) if len(dark) > 8 else skin * 0.22

    # the eye's own ellipse: inset at the top so the lashes survive, and reaching a little below
    # the box so a big iris is covered when the lid is fully down
    ix0, iy0 = ex0 - cx0 + ew * 0.04, ey0 - cy0 + eh * 0.04
    ix1, iy1 = ex1 - cx0 - ew * 0.04, ey1 - cy0 + eh * 0.30
    icx = (ix0 + ix1) * 0.5
    lid = (ey0 - cy0) + eh * (0.06 + 0.76 * blink)
    sag = eh * 0.22
    lw = max(1.6, eh * 0.19)

    cw, ch = crop.size
    layer = Image.new("RGBA", (cw * S, ch * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # 1. the skin that has come down over the eye
    ell = Image.new("L", (cw * S, ch * S), 0)
    ImageDraw.Draw(ell).ellipse([ix0 * S, iy0 * S, ix1 * S, iy1 * S], fill=255)
    cut = Image.new("L", layer.size, 255)
    ImageDraw.Draw(cut).rectangle([0, int((lid + lw * 0.55) * S), layer.size[0], layer.size[1]],
                                  fill=0)
    ell = ImageChops.multiply(ell, cut).filter(ImageFilter.GaussianBlur(0.9 * S))
    layer.paste(Image.new("RGBA", layer.size, tuple(int(v) for v in skin) + (255,)), (0, 0), ell)

    # 2. the lash line, corner to corner, sagging through the middle
    t = np.linspace(-1.0, 1.0, 56)
    xs = icx + t * (ix1 - ix0) * 0.5
    ys = lid + sag * (1.0 - t * t)
    top = [(float(x) * S, (float(y) - lw * 0.5) * S) for x, y in zip(xs, ys)]
    bot = [(float(x) * S, (float(y) + lw * 0.5) * S) for x, y in zip(xs[::-1], ys[::-1])]
    d.polygon(top + bot, fill=tuple(int(v) for v in ink) + (255,))

    # 3. a breath of shadow just under it, so the lid sits on something round
    shade = tuple(int(v * 0.90) for v in skin) + (150,)
    top2 = [(float(x) * S, (float(y) + lw * 0.5) * S) for x, y in zip(xs, ys)]
    bot2 = [(float(x) * S, (float(y) + lw * 1.5) * S) for x, y in zip(xs[::-1], ys[::-1])]
    d.polygon(top2 + bot2, fill=shade)

    layer = layer.resize((cw, ch), Image.LANCZOS)
    base = crop.convert("RGBA")
    alpha = base.split()[3]
    base.alpha_composite(layer)
    im.paste(base.convert("RGB") if im.mode == "RGB" else base, (cx0, cy0),
             alpha if im.mode != "RGB" else None)
    return


    if mouth > 0.02:
        mx0, my0, mx1, my1 = anchors["mouth"]
        mw = (mx1 - mx0) * w
        mh = (my1 - my0) * h
        cx = (mx0 + mx1) * 0.5 * w
        cy = (my0 + my1) * 0.5 * h
        open_h = max(1.0, mh * (0.35 + 0.95 * min(1.0, mouth)))
        d.ellipse([cx - mw * 0.40, cy - open_h * 0.5, cx + mw * 0.40, cy + open_h * 0.5],
                  fill=(10, 8, 9, 255))
        if open_h > mh * 0.6:
            d.ellipse([cx - mw * 0.28, cy + open_h * 0.06, cx + mw * 0.28, cy + open_h * 0.44],
                      fill=(86, 58, 54, 190))
        d.line([cx - mw * 0.42, cy + open_h * 0.52, cx + mw * 0.42, cy + open_h * 0.52],
               fill=(150, 122, 112, 120), width=max(1, int(h * 0.0018)))
    return out


# --------------------------------------------------------------------------- the grade
def grade(im, expo=1.0, tint=(1.0, 1.0, 1.0), lift=0.0, rim=None, rim_amt=0.0,
          haze=None, haze_amt=0.0):
    """Exposure, colour cast, lifted blacks, a little air in front — and the rim.

    `lift` is the room's ambient sitting in the sprite's shadows; `haze` is the room's own colour
    mixed back over the figure, which is what puts a body *inside* a fog of lamp light instead of
    on top of it.
    """
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3:]
    rgb = rgb * expo
    rgb = rgb * np.array(tint, np.float32)
    rgb = rgb + lift * 255.0 * (1.0 - rgb / 255.0)
    if haze is not None and haze_amt > 0:
        hz = np.array(haze, np.float32) * 255.0
        keep = al[..., :1] / 255.0
        rgb = rgb * (1 - haze_amt * keep) + hz[None, None, :] * (haze_amt * keep)
    if rim is not None and rim_amt > 0:
        alu = al[..., 0].astype(np.uint8)
        # the rim is a soft edge a few pixels wide: work it at half size and bring it back
        ai = Image.fromarray(alu)
        k = 2 if max(ai.size) > 500 else 1
        if k > 1:
            ai = ai.resize((max(1, ai.width // k), max(1, ai.height // k)), Image.BILINEAR)
        inner = ai.filter(ImageFilter.MinFilter(5))
        edge_i = Image.fromarray((np.asarray(ai.filter(ImageFilter.GaussianBlur(1.6)), np.float32)
                                  - np.asarray(inner, np.float32)).astype(np.uint8))
        if k > 1:
            edge_i = edge_i.resize((alu.shape[1], alu.shape[0]), Image.BILINEAR)
        edge = np.asarray(edge_i, np.float32)
        edge = np.clip(edge / 255.0, 0, 1)[..., None] * rim_amt
        rgb = rgb * (1 - edge) + np.array(rim, np.float32)[None, None, :] * 255.0 * edge
    out = np.concatenate([np.clip(rgb, 0, 255), al], 2)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


# --------------------------------------------------------------------------- into the frame
def prepare(sp, h_px, expo=1.0, tint=(1, 1, 1), lift=0.0, rim=None, rim_amt=0.0,
            shadow=0.55, shadow_dir=(-1.0, 0.35), soft=0.0, haze=None, haze_amt=0.0):
    """Scale, grade and build the two shadow layers once — the frame loop only composites them.

    Keyed on everything that changes the pixels, so a shot with three blinks and six mouth shapes
    pays for nine renders, not for every frame.
    """
    key = (id(sp), int(h_px), round(expo, 3), tint, round(lift, 3), rim, round(rim_amt, 3),
           round(shadow, 3), shadow_dir, round(soft, 2), haze, round(haze_amt, 3))
    if key in _prepared:
        return _prepared[key]
    th = int(h_px)
    tw = max(1, int(sp.width * th / sp.height))
    small = sp.resize((tw, th), Image.LANCZOS)
    small = grade(small, expo=expo, tint=tint, lift=lift, rim=rim, rim_amt=rim_amt,
                  haze=haze, haze_amt=haze_amt)
    if soft > 0.05:
        # a figure further from the lens is a little softer than the wall behind it
        small = small.filter(ImageFilter.GaussianBlur(soft))

    sh = None
    if shadow > 0:
        k = 3.0
        blur = max(3.0, 0.02 * th)
        m = int(blur * 3)
        tw2, th2 = max(1, int((tw + 2 * m) / k)), max(1, int((th + 2 * m) / k))
        sil = small.split()[3].resize((max(1, int(tw / k)), max(1, int(th / k))), Image.BILINEAR)
        sil = sil.point(lambda v: int(v * shadow * 0.55))
        tile = Image.new("L", (tw2, th2), 0)
        tile.paste(sil, (int(m / k), int(m / k)))
        tile = tile.filter(ImageFilter.GaussianBlur(max(1.5, blur / k)))
        lay = Image.new("RGBA", tile.size, (2, 4, 6, 255))
        lay.putalpha(tile)
        lay = lay.resize((int(tw2 * k), int(th2 * k)), Image.BILINEAR)
        sh = (lay, -m + int(shadow_dir[0] * 0.012 * th), -m + int(shadow_dir[1] * 0.010 * th))

    ct = None
    if shadow > 0:
        rx = max(6.0, 0.10 * tw)
        ry = max(3.0, 0.018 * th)
        m2 = int(max(3.0, 0.01 * th) * 3)
        w2, h2 = int(2 * rx + 2 * m2), int(ry + m2 + ry * 0.6)
        if w2 > 0 and h2 > 0:
            t = Image.new("RGBA", (w2, h2), (0, 0, 0, 0))
            ImageDraw.Draw(t).ellipse([m2, m2 * 0.2, m2 + 2 * rx, m2 * 0.2 + ry + ry * 0.6],
                                      fill=(2, 4, 6, int(255 * 0.5)))
            t = t.filter(ImageFilter.GaussianBlur(max(3.0, 0.01 * th)))
            ct = (t, int(-rx - m2), int(-ry - m2 * 0.2 - ry))

    out = dict(sprite=small, w=tw, h=th, shadow=sh, contact=ct)
    if len(_prepared) > 96:
        _prepared.clear()
    _prepared[key] = out
    return out


def blit(canvas, prep, left, top, feet=None):
    W, H = canvas.size
    if prep["shadow"]:
        lay, dx, dy = prep["shadow"]
        canvas.alpha_composite(lay, (left + dx, top + dy))
    if feet is not None and prep["contact"]:
        lay, dx, dy = prep["contact"]
        canvas.alpha_composite(lay, (int(left + prep["w"] / 2 + dx), int(feet + dy)))
    canvas.alpha_composite(prep["sprite"], (left, top))


def place(canvas, sp, x, feet=None, head=None, h=0.6, expo=1.0, tint=(1, 1, 1), lift=0.0,
          rim=None, rim_amt=0.0, shadow=0.55, shadow_dir=(-1.0, 0.35), flip=False):
    W, H = canvas.size
    if flip:
        sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    prep = prepare(sp, int(h * H), expo=expo, tint=tint, lift=lift, rim=rim, rim_amt=rim_amt,
                   shadow=shadow, shadow_dir=shadow_dir)
    top = int(feet - prep["h"]) if feet is not None else int(head * H)
    left = int(x * W - prep["w"] / 2)
    blit(canvas, prep, left, top, feet=feet)
    return (left, top, prep["w"], prep["h"])


if __name__ == "__main__":
    import sys
    if "--check" in sys.argv:
        os.makedirs(BUILD, exist_ok=True)
        for f in sorted(os.listdir(CHAR)):
            if not f.endswith(".png"):
                continue
            sp = key(os.path.join(CHAR, f))
            bg = Image.new("RGBA", (sp.width + 80, sp.height + 80), (10, 16, 20, 255))
            bg.alpha_composite(sp, (40, 40))
            out = os.path.join(BUILD, "cast-" + f)
            bg.convert("RGB").save(out)
            print("%-24s %s -> %s" % (f, sp.size, out))
