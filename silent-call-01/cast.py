"""Who is in the frame.

The people in this film are not drawn with shapes — they are cel sprites generated on a flat
chroma-green ground, keyed out here, graded into the room's light, and then animated: the lids
close, the mouth opens on the level of the line. Everything else (breath, drift, tilt) is
inherited from the camera.

    python3 cast.py --check      # key every sprite and write build/cast-*.png
"""

import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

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
def face(im, anchors, blink=0.0, mouth=0.0, mouth_dark=0.72):
    """Close the lids and move the mouth on an already sized sprite.

    `anchors` are fractions of the sprite: eye boxes as (x0, y0, x1, y1) per eye, the mouth as
    (x0, y0, x1, y1). Blink is 0..1, mouth 0..1 — both are quantised by the caller so the
    drawing does not shimmer.
    """
    if blink <= 0.02 and mouth <= 0.02:
        return im
    w, h = im.size
    out = im.copy()
    d = ImageDraw.Draw(out)
    if blink > 0.02:
        for (x0, y0, x1, y1) in anchors["eyes"]:
            ex0, ey0 = int(x0 * w), int(y0 * h)
            ex1, ey1 = int(x1 * w), int(y1 * h)
            eh = max(2, ey1 - ey0)
            # squash the eye itself rather than pasting skin over it: the lid is already
            # drawn in the sprite, and a squeeze keeps it
            pad = int(eh * 0.35)
            top = max(0, ey0 - pad)
            box = (ex0, top, ex1, min(h, ey1 + pad))
            seg = im.crop(box)
            if seg.height <= 2:
                continue
            keep = max(2, int(seg.height * (1.0 - 0.72 * blink)))
            sq = seg.resize((seg.width, keep), Image.LANCZOS)
            oy = top + (seg.height - keep) // 2
            mask = Image.new("L", (seg.width, keep), 255).filter(ImageFilter.GaussianBlur(1.0))
            out.paste(sq, (box[0], oy), mask)
    if mouth > 0.02:
        mx0, my0, mx1, my1 = anchors["mouth"]
        mw = (mx1 - mx0) * w
        mh = (my1 - my0) * h
        cx = (mx0 + mx1) * 0.5 * w
        cy = (my0 + my1) * 0.5 * h
        open_h = max(1.0, mh * (0.22 + 0.62 * min(1.0, mouth)))
        d.ellipse([cx - mw * 0.40, cy - open_h * 0.5, cx + mw * 0.40, cy + open_h * 0.5],
                  fill=(10, 8, 9, 255))
        if open_h > mh * 0.45:
            d.ellipse([cx - mw * 0.26, cy + open_h * 0.10, cx + mw * 0.26, cy + open_h * 0.42],
                      fill=(84, 58, 54, 180))
    return out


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
def grade(im, expo=1.0, tint=(1.0, 1.0, 1.0), lift=0.0, rim=None, rim_amt=0.0):
    """Exposure, colour cast, lifted blacks — and light wrapping round the silhouette."""
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3:]
    rgb = rgb * expo
    rgb = rgb * np.array(tint, np.float32)
    rgb = rgb + lift * 255.0 * (1.0 - rgb / 255.0)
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
            shadow=0.55, shadow_dir=(-1.0, 0.35)):
    """Scale, grade and build the two shadow layers once — the frame loop only composites them.

    Keyed on everything that changes the pixels, so a shot with three blinks and six mouth shapes
    pays for nine renders, not for every frame.
    """
    key = (id(sp), int(h_px), round(expo, 3), tint, round(lift, 3), rim, round(rim_amt, 3),
           round(shadow, 3), shadow_dir)
    if key in _prepared:
        return _prepared[key]
    th = int(h_px)
    tw = max(1, int(sp.width * th / sp.height))
    small = sp.resize((tw, th), Image.LANCZOS)
    small = grade(small, expo=expo, tint=tint, lift=lift, rim=rim, rim_amt=rim_amt)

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
