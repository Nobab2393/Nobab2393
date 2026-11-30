"""gen_render.py — turn generated cel-shaded plates into animated frames.

The plates are stills at 768x1376. Animation comes from four moves only, which is
what a real limited-animation thriller does anyway:

  · a slow push or pull on the plate (camera), with the crop clamped in-frame
  · a horizontal or vertical pan across a plate that is wider than the frame
  · a blink, drawn over the eyes, timed to the narration
  · a 1-2 px handheld jitter, deterministic per frame

No plate is ever warped, morphed or "AI-interpolated": a still that moves is
honest, a still that melts is not.
"""

from __future__ import annotations

import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
FPS = 30

PLATES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images", "tkt")


def plate(name):
    """Load a plate and scale it so it can be pushed/zoomed without leaving frame."""
    p = os.path.join(PLATES, name + ".png")
    im = Image.open(p).convert("RGB")
    # upscale to 1.34x the frame so every camera move has pixels to spend
    tw, th = int(W * 1.34), int(H * 1.34)
    if im.width / im.height > tw / th:
        nh = th
        nw = int(im.width * th / im.height)
    else:
        nw = tw
        nh = int(im.height * tw / im.width)
    return im.resize((nw, nh), Image.LANCZOS)


def crop_map(im, z, cx=0.5, cy=0.5):
    """Where `crop` will look: (left, top, cw, ch) in plate pixels."""
    w, h = im.size
    cw, chh = w / z, h / z
    left = min(max(cx * w - cw / 2, 0), w - cw)
    top = min(max(cy * h - chh / 2, 0), h - chh)
    return left, top, cw, chh


def crop(im, z, cx=0.5, cy=0.5):
    """Crop a window of size (W/z, H/z) centred on (cx, cy), clamped in-frame."""
    left, top, cw, chh = crop_map(im, z, cx, cy)
    return im.resize((W, H), Image.BILINEAR, box=(left, top, left + cw, top + chh))


def to_frame(im, m, box):
    """Map a fractional box on the plate (0..1) into frame pixels for a crop `m`.

    Without this the lash line drifts off the eyes as soon as the camera pushes,
    because a plate fraction is not a frame fraction.
    """
    pw, ph = im.size
    left, top, cw, chh = m
    sx, sy = W / cw, H / chh
    x0, y0, x1, y1 = box
    px0 = (x0 * pw - left) * sx
    px1 = (x1 * pw - left) * sx
    py0 = (y0 * ph - top) * sy
    py1 = (y1 * ph - top) * sy
    return (int(px0), int(py0), int(px1), int(py1))


def smoothstep(a, b, x):
    if b == a:
        return 0.0
    u = max(0.0, min(1.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def jitter(img, amt, seed):
    rng = np.random.default_rng(seed)
    dx, dy = rng.integers(-amt, amt + 1, 2)
    return img.transform(img.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy),
                         resample=Image.BILINEAR)


def blink(img, box, t, period=3.6, phase=0.0, colour=(2, 10, 14)):
    """Close the eyes for 110 ms.

    `box` is (x0, y0, x1, y1) around the eyes *in frame coordinates*. The lash is a
    hard line, filled with the ink colour — no fade, no blur, because the whole
    film is flat.
    """
    p = (t + phase) % period
    if p > 0.11:
        return img
    u = p / 0.11
    k = 1.0 - abs(u * 2 - 1) ** 0.6        # 0 at the ends, 1 mid-blink
    x0, y0, x1, y1 = box
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    mid = (y0 + y1) / 2
    hgt = max(1, (y1 - y0)) * k
    d.rectangle([x0, mid - hgt / 2, x1, mid + hgt / 2], fill=tuple(colour) + (255,))
    return Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")


def blink_skin(img, boxes, t, period=3.4, phase=0.0, ink=(6, 20, 26)):
    """A blink on generated art.

    An ink bar over a painted face reads as a smudge, so the *aperture* of each eye
    is filled with skin sampled from a ring around it — the bright quartile of that
    ring, which is always lit skin and never the lash line or the shadow under the
    brow — and closed with one thin lash arc. The fill is a lens, not a rectangle,
    so no edge of it can read as a bar.

    `boxes` is one box or a list of them, in frame pixels. Three frames at 30 fps,
    which is how long a real blink lasts.
    """
    p = (t + phase) % period
    if p > 0.10:
        return img
    k = 1.0 - abs((p / 0.10) * 2 - 1) ** 0.7
    hgt_frac = k
    if hgt_frac < 0.05:
        return img
    if boxes and isinstance(boxes[0], (int, float)):
        boxes = [boxes]
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    drew = False
    for box in boxes:
        x0, y0, x1, y1 = [int(v) for v in box]
        if x1 - x0 < 6 or y1 - y0 < 2:
            continue
        pad = max(8, int((y1 - y0) * 1.6))
        rx0, ry0 = max(0, x0 - pad), max(0, y0 - pad)
        rx1, ry1 = min(img.width, x1 + pad), min(img.height, y1 + pad)
        ring = img.crop((rx0, ry0, rx1, ry1))
        px = sorted(ring.getdata(), key=lambda c: c[0] * 3 + c[1] * 6 + c[2])
        bright = px[int(len(px) * 0.70):] or px
        skin = tuple(sum(c[i] for c in bright) // len(bright) for i in range(3))
        hgt = (y1 - y0) * hgt_frac
        if hgt < 1.2:
            continue
        drew = True
        if hgt_frac >= 0.995:
            d.ellipse([x0, y0, x1, y1], fill=skin + (255,))
            d.line([(x0 + 2, (y0 + y1) / 2), (x1 - 2, (y0 + y1) / 2)],
                   fill=ink + (240,), width=max(2, (y1 - y0) // 4))
        else:
            m = Image.new("L", img.size, 0)
            dm = ImageDraw.Draw(m)
            dm.ellipse([x0, y0, x1, y1], fill=255)
            dm.rectangle([0, int(y0 + hgt), img.width, img.height], fill=0)
            lay.paste(Image.new("RGBA", img.size, skin + (255,)), (0, 0), m)
            d.line([(x0 + 2, y0 + hgt), (x1 - 2, y0 + hgt)],
                   fill=ink + (int(210 * k),), width=max(2, (y1 - y0) // 6))
    if not drew:
        return img
    return Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")


def cut_white(im, thresh=240):
    """Remove a character sheet's white background, keeping white *inside* the art.

    A naive `pixel > 240` test also deletes the highlights on white hair and the
    bright rim light. So the white is taken as the connected region that touches the
    border — everything white not reachable from the edge is part of the drawing.
    """
    from collections import deque

    a = np.asarray(im.convert("RGBA")).astype(np.int16)
    h, w = a.shape[:2]
    white = (a[..., 0] > thresh) & (a[..., 1] > thresh) & (a[..., 2] > thresh)
    seen = np.zeros((h, w), dtype=bool)
    dq = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not seen[y, x]:
                seen[y, x] = True
                dq.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not seen[y, x]:
                seen[y, x] = True
                dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                dq.append((ny, nx))
    out = im.convert("RGBA").copy()
    out.putalpha(Image.fromarray(np.where(seen, 0, 255).astype(np.uint8)))
    return out.crop(out.getbbox())


def character_plate(name, box=None):
    """A single pose out of a character sheet, cut out and scaled to the frame height."""
    im = Image.open(os.path.join(PLATES, name + ".png")).convert("RGB")
    if box:
        im = im.crop(box)
    im = cut_white(im)
    return im


def zoom_to_frame(im, z, cx=0.5, cy=0.5):
    return crop(im, z, cx, cy)


def vignette(img, s=0.55):
    y, x = np.ogrid[:H, :W]
    r = np.sqrt(((x - W / 2) / (W * 0.60)) ** 2 + ((y - H / 2) / (H * 0.60)) ** 2)
    v = np.clip(1 - s * np.clip(r - 0.35, 0, None) ** 1.3, 0, 1)
    a = np.asarray(img).astype(np.float32) * v[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
