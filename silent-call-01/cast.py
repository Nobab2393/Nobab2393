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
            eh = max(1, ey1 - ey0)
            lid = max(1, int(eh * min(1.0, blink)))
            # the lid is the skin just above the eye, pulled down over it
            skin = im.crop((ex0, max(0, ey0 - eh), ex1, ey0)) if ey0 - eh >= 0 else None
            if skin is not None and skin.height == eh:
                out.paste(skin, (ex0, ey0))
            else:
                d.rectangle([ex0, ey0, ex1, ey0 + lid], fill=(26, 34, 38, 255))
            d.line([ex0, ey0 + lid - 1, ex1 - 1, ey0 + lid - 1], fill=(10, 12, 14, 255),
                   width=max(1, int(h * 0.0016)))
    if mouth > 0.02:
        mx0, my0, mx1, my1 = anchors["mouth"]
        mw = (mx1 - mx0) * w
        mh = (my1 - my0) * h
        cx = (mx0 + mx1) * 0.5 * w
        cy = (my0 + my1) * 0.5 * h
        open_h = mh * (0.30 + 0.85 * min(1.0, mouth))
        box = [cx - mw * 0.42, cy - open_h * 0.5, cx + mw * 0.42, cy + open_h * 0.5]
        d.ellipse(box, fill=(18, 8, 10, 255))
        d.ellipse([box[0] + 1, box[1] + open_h * 0.55, box[2] - 1, box[3] - 1],
                  fill=(96, 40, 44, 255))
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
        inner = Image.fromarray(alu).filter(ImageFilter.MinFilter(9))
        edge = np.asarray(Image.fromarray(alu).filter(ImageFilter.GaussianBlur(2.0)),
                          np.float32) - np.asarray(inner, np.float32)
        edge = np.clip(edge / 255.0, 0, 1)[..., None] * rim_amt
        rgb = rgb * (1 - edge) + np.array(rim, np.float32)[None, None, :] * 255.0 * edge
    out = np.concatenate([np.clip(rgb, 0, 255), al], 2)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


# --------------------------------------------------------------------------- into the frame
def place(canvas, sp, x, feet=None, head=None, h=0.6, expo=1.0, tint=(1, 1, 1), lift=0.0,
          rim=None, rim_amt=0.0, shadow=0.55, shadow_dir=(-1.0, 0.4), flip=False):
    """Put one sprite into the frame: feet on the line, graded, with a shadow under it."""
    W, H = canvas.size
    if flip:
        sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    th = int(h * H)
    tw = max(1, int(sp.width * th / sp.height))
    sp = sp.resize((tw, th), Image.LANCZOS)
    if feet is not None:
        top = int(feet - th)
    else:
        top = int(head * H)
    left = int(x * W - tw / 2)

    sp = grade(sp, expo=expo, tint=tint, lift=lift, rim=rim, rim_amt=rim_amt)

    if shadow > 0:
        k = 3.0
        blur = max(3.0, 0.02 * th)
        m = int(blur * 3)
        tw2, th2 = int((tw + 2 * m) / k), int((th + 2 * m) / k)
        sil = sp.split()[3].resize((max(1, int(tw / k)), max(1, int(th / k))), Image.BILINEAR)
        sil = sil.point(lambda v: int(v * shadow * 0.55))
        tile = Image.new("L", (max(1, tw2), max(1, th2)), 0)
        tile.paste(sil, (int(m / k), int(m / k)))
        tile = tile.filter(ImageFilter.GaussianBlur(max(1.5, blur / k)))
        lay = Image.new("RGBA", tile.size, (2, 4, 6, 255))
        lay.putalpha(tile)
        lay = lay.resize((int(tw2 * k), int(th2 * k)), Image.BILINEAR)
        canvas.alpha_composite(lay, (left - m + int(shadow_dir[0] * 0.012 * th),
                                    top - m + int(shadow_dir[1] * 0.010 * th)))

    if feet is not None:                            # the contact shadow, right under the shoes
        rx = max(6.0, 0.10 * tw)
        ry = max(3.0, 0.018 * th)
        m2 = int(max(3.0, 0.01 * th) * 3)
        x0, x1 = int(max(0, left + tw / 2 - rx - m2)), int(min(W, left + tw / 2 + rx + m2))
        y0, y1 = int(max(0, feet - ry - m2)), int(min(H, feet + ry + m2))
        if x1 > x0 and y1 > y0:
            t = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
            ImageDraw.Draw(t).ellipse([left + tw / 2 - rx - x0, feet - ry - y0,
                                       left + tw / 2 + rx - x0, feet + ry * 0.6 - y0],
                                      fill=(2, 4, 6, int(255 * 0.5)))
            t = t.filter(ImageFilter.GaussianBlur(max(3.0, 0.01 * th)))
            canvas.alpha_composite(t, (x0, y0))

    canvas.alpha_composite(sp, (left, top))
    return (left, top, tw, th)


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
