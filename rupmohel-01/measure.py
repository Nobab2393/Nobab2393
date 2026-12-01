"""Measure the face on a finished sprite: two eye boxes and a mouth box, in sprite fractions.

Nothing here is guessed by eye. The sclera is the only near-white thing in these drawings that is
*surrounded by ink* — the dress lace, the kurta and the paper are white but they sit in white
company. So: find the white blobs, keep the ones whose ring is dark, and take the pair that faces
each other across the middle of the head. The mouth is then the biggest dark mass under them.

    python3 measure.py            # prints FACE dict, writes build/facebox.png

A first pass, not the last word: it finds tia, tuku and sajib cleanly, but glasses (rafi, natyada)
break the mouth/eye separation, and their boxes were read off an enlarged grid instead. Whatever
lands in `film.HEAD_ANCHORS` has been checked on build/blink_steps2.png — open eyes, half, shut.
"""

import os
from collections import deque

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
CHAR = os.path.join(HERE, "char")
IDS = ["tia", "rafi", "sajib", "tuku", "natyada"]


def blobs(mask):
    """Connected components, 4-connected, on a boolean array. Yields (ys, xs) per blob."""
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    out = []
    for y0, x0 in zip(*np.nonzero(mask)):
        if seen[y0, x0]:
            continue
        q = deque([(y0, x0)])
        seen[y0, x0] = True
        ys, xs = [], []
        while q:
            y, x = q.popleft()
            ys.append(y)
            xs.append(x)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    q.append((ny, nx))
        out.append((np.array(ys), np.array(xs)))
    return out


def dilate(mask, k=2):
    m = mask.copy()
    for _ in range(k):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def fill_holes(mask):
    """Everything inside the mask's own outline — the eyes are holes in a skin mask."""
    h, w = mask.shape
    ys, xs = np.nonzero(mask)
    if not len(ys):
        return mask
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    sub = mask[y0:y1, x0:x1]
    sh, sw = sub.shape
    outside = np.zeros_like(sub)
    q = deque()
    for x in range(sw):
        for y in (0, sh - 1):
            if not sub[y, x] and not outside[y, x]:
                outside[y, x] = True
                q.append((y, x))
    for y in range(sh):
        for x in (0, sw - 1):
            if not sub[y, x] and not outside[y, x]:
                outside[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < sh and 0 <= nx < sw and not sub[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True
                q.append((ny, nx))
    out = np.zeros((h, w), bool)
    out[y0:y1, x0:x1] = ~outside
    return out


def erode(mask, k=2):
    m = mask.copy()
    for _ in range(k):
        m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m


def measure(name):
    """Eyes as a mirrored pair of blobs that have white inside them; the mouth as the blob under them."""
    im = Image.open(os.path.join(CHAR, name + ".png")).convert("RGB")
    a = np.asarray(im).astype(np.int16)
    h, w = a.shape[:2]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)

    # the face: the biggest skin-coloured mass in the top half
    skin = (r > 95) & (r > g + 26) & (g > b + 2) & (lum > 55)
    skin[int(h * 0.5):] = False
    faces = blobs(skin)
    if not faces:
        return None
    ys, xs = max(faces, key=lambda f: len(f[0]))
    fy0, fy1, fx0, fx1 = ys.min(), ys.max(), xs.min(), xs.max()
    face = np.zeros((h, w), bool)
    face[ys, xs] = True
    inner = erode(fill_holes(dilate(face, 1)), 4)       # eyes and mouth are holes in the skin
    if not inner.any():
        return None

    dark = (lum < 96) & inner
    white = (a.min(2) > 150) & ((a.max(2) - a.min(2)) < 60)
    items = []
    for bys, bxs in blobs(dark):
        if len(bys) < 30:
            continue
        bx0, bx1 = bxs.min(), bxs.max() + 1
        by0, by1 = bys.min(), bys.max() + 1
        if bx1 - bx0 < w * 0.015 or by1 - by0 < h * 0.005:
            continue
        sub = white[by0:by1, bx0:bx1]
        items.append(dict(box=(bx0, by0, bx1, by1), area=len(bys),
                          cy=float(bys.mean()), cx=float(bxs.mean()),
                          white=float(sub.mean()) if sub.size else 0.0))

    fcx = (fx0 + fx1) * 0.5
    fw = fx1 - fx0
    # the eyes: a left and a right blob at the same height, mirrored about the face's centre,
    # each of them holding a bit of white
    best, pair = -1.0, None
    for i, p in enumerate(items):
        for q in items[i + 1:]:
            if abs(p["cy"] - q["cy"]) > (fy1 - fy0) * 0.18:
                continue
            if abs((p["cx"] + q["cx"]) * 0.5 - fcx) > fw * 0.16:
                continue
            if abs(abs(p["box"][0] - fcx) - abs(q["box"][0] - fcx)) > fw * 0.14:
                continue
            if min(p["white"], q["white"]) < 0.02:
                continue
            score = p["area"] + q["area"]
            if score > best:
                best, pair = score, (p, q)
    if pair is None:
        return None
    eyes = sorted([pair[0]["box"], pair[1]["box"]])
    ey1 = max(pair[0]["box"][3], pair[1]["box"][3])

    # the mouth: the biggest dark mass below the eyes, near the middle of the face
    mouth, best = None, 0
    for it in items:
        bx0, by0, bx1, by1 = it["box"]
        if by0 < ey1 - (fy1 - fy0) * 0.02:
            continue
        if by1 > ey1 + (fy1 - fy0) * 0.42:
            continue
        if abs(it["cx"] - fcx) > fw * 0.22:
            continue
        if it["area"] > best:
            best, mouth = it["area"], it["box"]
    if mouth is None:
        mouth = (int(fcx - fw * 0.16), ey1 + int(h * 0.02), int(fcx + fw * 0.16),
                 ey1 + int(h * 0.05))

    frac = lambda bb: tuple(round(float(v) / (w if i % 2 == 0 else h), 3)
                            for i, v in enumerate(bb))
    return dict(eyes=[frac(bb) for bb in eyes], mouth=frac(mouth))


def boxes(name, data):
    im = Image.open(os.path.join(CHAR, name + ".png")).convert("RGB")
    w, h = im.size
    d = ImageDraw.Draw(im)
    for (x0, y0, x1, y1) in data["eyes"]:
        d.rectangle([x0 * w, y0 * h, x1 * w, y1 * h], outline=(0, 255, 60), width=3)
    x0, y0, x1, y1 = data["mouth"]
    d.rectangle([x0 * w, y0 * h, x1 * w, y1 * h], outline=(255, 0, 220), width=3)
    return im.crop((0, 0, w, int(h * 0.42)))


if __name__ == "__main__":
    got = {}
    for name in IDS:
        d = measure(name)
        print("%-8s" % name, d)
        if d:
            got[name] = d
    tiles = [boxes(n, d) for n, d in got.items()]
    W = max(t.width for t in tiles)
    Hs = sum(t.height for t in tiles)
    sheet = Image.new("RGB", (W, Hs), (0, 0, 0))
    y = 0
    for t in tiles:
        sheet.paste(t, (0, y))
        y += t.height
    sheet.save(os.path.join(HERE, "build", "facebox.png"))
    print("build/facebox.png", sheet.size)
