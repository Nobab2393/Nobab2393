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


def blink_skin(img, boxes, t, period=3.4, phase=0.0, ink=(6, 20, 26), lid=0.90):
    """A blink on generated art.

    The ink bar that works on the flat PIL film reads as a smudge over painted skin,
    and a rectangle of skin reads as a patch. So each eye is closed as an *inscribed
    ellipse* the width and height of its own eye box — the shape can never leave the
    aperture, so it cannot touch the glasses, the brow or the nose bridge — filled
    with the face's own skin tone darkened by `lid` (a closed lid is always a shade
    below the cheek), and struck with one lash stroke.

    `boxes` is one box or a list of them, in frame pixels. Three frames at 30 fps,
    which is how long a real blink lasts.
    """
    p = (t + phase) % period
    if p > 0.10:
        return img
    k = 1.0 - abs((p / 0.10) * 2 - 1) ** 0.7
    if k < 0.05:
        return img
    if boxes and isinstance(boxes[0], (int, float)):
        boxes = [boxes]
    a = np.asarray(img).astype(np.float32)
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    drew = False
    for box in boxes:
        x0, y0, x1, y1 = [int(v) for v in box]
        x0, y0 = max(0, x0), max(0, y0)
        x1, y1 = min(img.width, x1), min(img.height, y1)
        if x1 - x0 < 6 or y1 - y0 < 3:
            continue
        pad = max(8, int((y1 - y0) * 1.6))
        rx0, ry0 = max(0, x0 - pad), max(0, y0 - pad)
        rx1, ry1 = min(img.width, x1 + pad), min(img.height, y1 + pad)
        ring = a[ry0:ry1, rx0:rx1].reshape(-1, 3)
        lum = ring @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
        hi = ring[lum >= np.percentile(lum, 72)]
        skin = hi.mean(axis=0) if len(hi) else ring.mean(axis=0)
        tone = tuple(int(min(255, v * lid)) for v in skin)
        # the lid closes from above; at k=1 the whole aperture is shut
        hgt = (y1 - y0) * k
        if hgt < 1.5:
            continue
        drew = True
        m = Image.new("L", img.size, 0)
        dm = ImageDraw.Draw(m)
        dm.ellipse([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=255)
        if k < 0.995:
            dm.rectangle([0, int(y0 + hgt), img.width, img.height], fill=0)
        if not m.getbbox():
            continue
        lay.paste(Image.new("RGBA", img.size, tone + (255,)), (0, 0), m)
        # one lash stroke, only as wide as the part of the eye that is covered
        w = m.getbbox()
        if w:
            ly = y0 + 1 + hgt if k < 0.995 else (y0 + y1) / 2
            d.line([(w[0] + 1, ly), (w[2] - 1, ly)],
                   fill=ink + (int(230 * min(1.0, k * 1.6)),),
                   width=max(2, (y1 - y0) // 5))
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
