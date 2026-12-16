"""Polished cel-art puppet rig.

The character artwork is registered to one body model.  Faces are cleaned and
redrawn from expression parameters, gestures use pivoted cutout limbs, and the
composite is lit from the actual pixels of the background behind the character.
"""
from pathlib import Path
from functools import lru_cache
import math
import cv2
import numpy as np
from PIL import Image, ImageDraw

P = Path(__file__).resolve().parent / 'art'
CACHE = {}

# Registered facial landmarks in the 1000px-high canonical body model.
GEO = {
    'tania-base':     {'eyes': ((260, 120), (318, 120)), 'mouth': (290, 170), 'ew': 39, 'eh': 22, 'neck': 310},
    'tania-shocked':  {'eyes': ((259, 120), (321, 120)), 'mouth': (291, 172), 'ew': 39, 'eh': 23, 'neck': 310},
    'tania-sad':      {'eyes': ((259, 120), (321, 120)), 'mouth': (290, 171), 'ew': 39, 'eh': 21, 'neck': 310},
    'tania-thinking': {'eyes': ((260, 124), (321, 123)), 'mouth': (291, 171), 'ew': 39, 'eh': 21, 'neck': 310},
    'tania-dial':     {'eyes': ((263, 128), (325, 129)), 'mouth': (295, 179), 'ew': 39, 'eh': 20, 'neck': 315},
    'tania-gasp':     {'eyes': ((259, 117), (321, 117)), 'mouth': (291, 171), 'ew': 39, 'eh': 22, 'neck': 310},
    'meem-base':      {'eyes': ((294, 146), (362, 146)), 'mouth': (330, 199), 'ew': 43, 'eh': 23, 'neck': 350},
    'meem-plead':     {'eyes': ((292, 146), (366, 146)), 'mouth': (331, 210), 'ew': 43, 'eh': 23, 'neck': 350},
    'meem-shock':     {'eyes': ((291, 145), (364, 145)), 'mouth': (329, 203), 'ew': 43, 'eh': 24, 'neck': 350},
    'meem-sad':       {'eyes': ((290, 145), (366, 145)), 'mouth': (328, 201), 'ew': 43, 'eh': 22, 'neck': 350},
}

TANIA_KEYS = [
    (0.00, 'shocked', True), (3.05, 'base', False), (5.30, 'sad', False),
    (9.65, 'shocked', True), (17.55, 'dial', True), (21.115, 'thinking', True),
    (21.92, 'shocked', False), (23.00, 'gasp', False), (25.35, 'gasp', True),
    (28.00, 'shocked', False), (31.00, 'sad', False), (33.45, 'sad', True),
    (37.15, 'sad', True), (46.10, 'shocked', True),
]
TANIA_EXP = [
    (0.00, 'shocked'), (3.05, 'normal'), (5.30, 'sad'), (9.65, 'shocked'),
    (17.55, 'thinking'), (21.92, 'shocked'), (25.35, 'shocked'),
    (28.50, 'shocked'), (31.00, 'sad'), (33.45, 'sad'), (46.10, 'shocked'),
]
MEEM_EXP = [(0.00, 'normal'), (25.35, 'shocked'), (31.00, 'sad'), (37.15, 'sad')]
MEEM_G_FILM = [(25.35, 'freeze', True), (28.50, 'drop', False), (35.35, 'plead', False), (37.15, 'rest', False)]
MEEM_G_TEST = [(0.00, 'rest', True), (3.00, 'freeze', False), (4.00, 'plead', False)]
MEEM_POSE_FILM = [(0.00, 'base', True), (25.35, 'shock', True), (31.00, 'sad', False), (35.35, 'plead', True), (37.15, 'sad', True)]
MEEM_POSE_TEST = [(0.00, 'base', True), (3.00, 'shock', False), (4.00, 'plead', False)]

PARAMS = {
    'normal':  dict(open=1.00, brow=0.00, sad=0.00, anger=0.00, smile=0.12, mouth=0.00, look=0.0, asym=0.0),
    'happy':   dict(open=0.06, brow=0.20, sad=0.00, anger=0.00, smile=1.00, mouth=0.12, look=0.0, asym=0.0),
    'angry':   dict(open=0.72, brow=-0.35, sad=0.00, anger=1.00, smile=-0.48, mouth=0.00, look=0.0, asym=0.0),
    'sad':     dict(open=0.78, brow=0.18, sad=1.00, anger=0.00, smile=-0.42, mouth=0.00, look=-0.2, asym=0.0),
    'shocked': dict(open=1.25, brow=1.00, sad=0.00, anger=0.00, smile=-0.08, mouth=0.48, look=0.0, asym=0.0),
    'thinking':dict(open=0.90, brow=0.10, sad=0.00, anger=0.00, smile=-0.08, mouth=0.00, look=0.8, asym=1.0),
}


def clamp(x):
    return max(0.0, min(1.0, x))


def smooth(x):
    x = clamp(x)
    return x * x * x * (x * (x * 6 - 15) + 10)


def premul_resize(im, size):
    return im.convert('RGBa').resize(size, Image.Resampling.LANCZOS).convert('RGBA')


def premul_rotate(im, angle, center):
    if abs(angle) < .01:
        return im.copy()
    return im.convert('RGBa').rotate(angle, resample=Image.Resampling.BICUBIC,
                                     expand=False, center=center).convert('RGBA')


def key(path):
    """Chroma key with a recovered, despilled antialiased edge."""
    rgb = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    h, w = rgb.shape[:2]
    corners = np.concatenate([rgb[:50, :50].reshape(-1, 3), rgb[:50, -50:].reshape(-1, 3),
                             rgb[-50:, :50].reshape(-1, 3), rgb[-50:, -50:].reshape(-1, 3)])
    bg = np.median(corners, axis=0)
    dist = np.sqrt(np.sum((rgb - bg) ** 2, axis=2))
    a = np.clip((dist - 14.0) / 48.0, 0, 1)
    a8 = (a * 255).astype(np.uint8)
    a8 = cv2.morphologyEx(a8, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    a = a8.astype(np.float32) / 255.0
    # Recover straight foreground colour on the antialiased boundary.
    aa = np.maximum(a[..., None], .06)
    recovered = (rgb - (1.0 - aa) * bg) / aa
    edge = (a > .015) & (a < .96)
    out = np.where(edge[..., None], recovered, rgb)
    # Remove the remaining green reflection only on the edge, never on costume greens.
    rb = np.maximum(out[:, :, 0], out[:, :, 2])
    spill = edge & (out[:, :, 1] > rb * 1.02)
    out[:, :, 1] = np.where(spill, rb, out[:, :, 1])
    out = np.clip(out, 0, 255)
    alpha = cv2.GaussianBlur(a, (3, 3), .42)
    alpha[alpha < .018] = 0
    return Image.fromarray(np.dstack([out.astype(np.uint8), (alpha * 255).astype(np.uint8)]), 'RGBA')


def canon(im, name):
    if name.startswith('meem'):
        # Register every authored Meem pose to the same foot line and centre.
        a = np.array(im)
        mask = (a[:, :, 3] > 120).astype(np.uint8)
        num, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
        ids = [i for i, st in enumerate(stats[1:], 1) if st[4] > 200]
        keep = np.isin(labels, ids).astype(np.uint8)
        ys, xs = np.where(keep)
        if not len(xs):
            return im
        crop = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        bw = round(crop.width * 950 / crop.height)
        crop = premul_resize(crop, (bw, 950))
        canvas = Image.new('RGBA', (658, 1000), (0, 0, 0, 0))
        canvas.alpha_composite(crop, ((658 - bw) // 2, 30))
        im = canvas
    else:
        if name.startswith('tania'):
            box = (490, 25, 925, 765)
        else:
            box = (0, 0, im.width, im.height)
        im = im.crop(box)
        h = 1000
        w = round(im.width * h / im.height)
        im = premul_resize(im, (w, h))
    # The final resample creates a new one-pixel matte. Neutralise any residual
    # green reflection on that matte only; costume interiors keep their colour.
    a = np.array(im).astype(np.float32)
    al = a[:, :, 3]
    edge = (al > 2) & (al < 250)
    rb = np.maximum(a[:, :, 0], a[:, :, 2])
    spill = edge & (a[:, :, 1] > rb)
    a[:, :, 1] = np.where(spill, rb, a[:, :, 1])
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def sprite(name):
    if name not in CACHE:
        CACHE[name] = canon(key(P / f'{name}.png'), name)
    return CACHE[name].copy()


def _clean_face(name):
    """Remove the generated facial drawing, retaining skin and hair shading."""
    ck = name + '-clean'
    if ck in CACHE:
        return CACHE[ck].copy()
    im = sprite(name)
    if name not in GEO:
        return im
    geo = GEO[name]
    a = np.array(im)
    rgb = a[:, :, :3].copy()
    alpha = a[:, :, 3]
    # A skin-coloured inpaint source prevents transparent green leaking into the face.
    samples = []
    for ex, ey in geo['eyes']:
        samples.append(rgb[ey + 30:ey + 43, ex - 10:ex + 11][alpha[ey + 30:ey + 43, ex - 10:ex + 11] > 150])
    samples = [s for s in samples if len(s)]
    skin = np.median(np.concatenate(samples), axis=0) if samples else np.array([180, 120, 88])
    src = rgb.copy()
    src[alpha < 20] = skin
    h, w = alpha.shape
    yy, xx = np.mgrid[:h, :w]
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    eye_region = np.zeros((h, w), np.uint8)
    for ex, ey in geo['eyes']:
        rx, ry = (32, 36) if name.startswith('tania') else (34, 48)
        eye_region[((xx - ex) / rx) ** 2 + ((yy - ey) / ry) ** 2 <= 1] = 255
    # Remove only the old ink/white pixels, preserving the nose and skin shadow shapes.
    features = (((gray < 135) | (gray > 225)) & (eye_region > 0) & (alpha > 20)).astype(np.uint8)
    features = cv2.dilate(features, np.ones((3, 3), np.uint8), iterations=2) * 255
    mask = features
    # In the gasp artwork the hand is intentionally in front of the mouth.
    if not name.endswith('gasp'):
        mx, my = geo['mouth']
        mouth_mask = (((xx - mx) / 40) ** 2 + ((yy - my) / 25) ** 2 <= 1)
        mouth_mask &= yy >= (156 if name.startswith('tania') else 184)
        mask[mouth_mask] = 255
    mask[alpha < 20] = 0
    clean = cv2.inpaint(src, mask, 5, cv2.INPAINT_TELEA)
    out = np.dstack([clean, alpha]).astype(np.uint8)
    CACHE[ck] = Image.fromarray(out, 'RGBA')
    return CACHE[ck].copy()


def blink(t, phase=0):
    """Natural 2–4 second blink; the fully closed phase lasts two frames."""
    q = (t + phase) % 3.35
    if q < .045:
        return 1
    if q < .125:
        return 2
    if q < .175:
        return 1
    return 0


def _emotional_eye(t, events, value):
    for event in events:
        u = (t - event) / .20
        if 0 <= u <= 1:
            value = min(value, abs(2 * u - 1) * 1.15)
    return value


def _expr_at(name, t, fallback, test=False):
    if name == 'meem' and test:
        keys = [(0, 'normal'), (2, 'shocked'), (4, 'sad')]
    elif name == 'meem':
        keys = MEEM_EXP
    else:
        keys = TANIA_EXP
    idx = 0
    for i, (start, _) in enumerate(keys):
        if t >= start:
            idx = i
    start, target = keys[idx]
    prev = keys[idx - 1][1] if idx else target
    u = smooth((t - start) / .30) if target != prev else 1
    a, b = PARAMS[prev], PARAMS[target]
    return {k: a[k] + (b[k] - a[k]) * u for k in a}


def _tania_state(t):
    idx = 0
    for i, (start, _, _) in enumerate(TANIA_KEYS):
        if t >= start:
            idx = i
    start, pose, cut = TANIA_KEYS[idx]
    im = _clean_face('tania-' + pose)
    if idx and not cut:
        prev = TANIA_KEYS[idx - 1][1]
        if prev != pose and t - start < .48:
            u = smooth((t - start) / .48)
            im = morph('tania-' + prev, 'tania-' + pose, u)
    return im, pose


@lru_cache(maxsize=256)
def _morph_cached(a, b, step):
    A, B = _clean_face(a), _clean_face(b)
    if A.size != B.size:
        B = B.resize(A.size, Image.Resampling.LANCZOS)
    aa = np.array(A).astype(np.float32)
    bb = np.array(B).astype(np.float32)
    # Optical flow on luminance; warp premultiplied colour to avoid dark fringes.
    ga = cv2.cvtColor(aa[:, :, :3].astype(np.uint8), cv2.COLOR_RGB2GRAY)
    gb = cv2.cvtColor(bb[:, :, :3].astype(np.uint8), cv2.COLOR_RGB2GRAY)
    fab = cv2.calcOpticalFlowFarneback(ga, gb, None, .5, 4, 25, 4, 7, 1.5, 0)
    fba = cv2.calcOpticalFlowFarneback(gb, ga, None, .5, 4, 25, 4, 7, 1.5, 0)
    h, w = ga.shape
    x, y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    u = step / 24.0
    for z in (aa, bb):
        z[:, :, :3] *= z[:, :, 3:4] / 255.0

    def warp(src, mx, my):
        return cv2.remap(src, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT,
                         borderValue=(0, 0, 0, 0))

    aw = warp(aa, x - u * fab[:, :, 0], y - u * fab[:, :, 1])
    bw = warp(bb, x + (1 - u) * fba[:, :, 0], y + (1 - u) * fba[:, :, 1])
    out = np.clip((1 - u) * aw + u * bw, 0, 255)
    alpha = out[:, :, 3:4]
    out[:, :, :3] = out[:, :, :3] * 255.0 / np.maximum(alpha, 1)
    return Image.fromarray(out.astype(np.uint8), 'RGBA')


def morph(a, b, u):
    if u <= .001:
        return _clean_face(a)
    if u >= .999:
        return _clean_face(b)
    return _morph_cached(a, b, max(1, min(23, round(u * 24))))


def _limb_masks(w, h, side):
    mask_u = np.zeros((h, w), np.uint8)
    mask_f = np.zeros((h, w), np.uint8)
    if side == 'l':
        up = [[75, 305], [218, 300], [232, 405], [202, 552], [102, 565], [70, 445]]
        fo = [[102, 500], [207, 500], [182, 690], [139, 760], [71, 742], [61, 638]]
    else:
        up = [[w - 75, 305], [w - 218, 300], [w - 232, 405], [w - 202, 552], [w - 102, 565], [w - 70, 445]]
        fo = [[w - 102, 500], [w - 207, 500], [w - 182, 690], [w - 139, 760], [w - 71, 742], [w - 61, 638]]
    cv2.fillPoly(mask_u, [np.array(up, np.int32)], 255)
    cv2.fillPoly(mask_f, [np.array(fo, np.int32)], 255)
    return mask_u, mask_f


def _arm_layers(name):
    keyname = name + '-limbs-v2'
    if keyname in CACHE:
        return CACHE[keyname]
    base = _clean_face(name + '-base') if name == 'meem' else _clean_face(name)
    if name == 'tania':
        # Tania's authored gesture poses are used instead of deforming her torso.
        return base
    w, h = base.size
    arr = np.array(base)
    torso = arr.copy()
    combined = np.zeros((h, w), np.uint8)
    limbs = {}
    for side in ('l', 'r'):
        mu, mf = _limb_masks(w, h, side)
        combined = np.maximum(combined, np.maximum(mu, mf))
        for part, mask in (('u', mu), ('f', mf)):
            z = arr.copy()
            z[:, :, 3] = np.where(mask > 0, z[:, :, 3], 0)
            limbs[side + part] = Image.fromarray(z, 'RGBA')
    torso[combined > 0, 3] = 0
    limbs['torso'] = Image.fromarray(torso, 'RGBA')
    CACHE[keyname] = limbs
    return limbs


def _gesture_state(name, t, gesture, test=False):
    if name == 'meem':
        keys = MEEM_G_TEST if test else MEEM_G_FILM
        idx = 0
        for i, (start, _, _) in enumerate(keys):
            if t >= start:
                idx = i
        start, target, cut = keys[idx]
        prev = keys[idx - 1][1] if idx else target
        u = 1 if target == prev else smooth((t - start) / .48)
        return prev, target, u
    return gesture, gesture, 1


ANGLES = {
    'rest':   ((0, 0), (0, 0)),
    'drop':   ((0, 0), (0, 0)),
    'freeze': ((-11, -7), (11, 7)),
    'shock':  ((-23, -10), (23, 10)),
    'plead':  ((36, 48), (-36, -48)),
    'heart':  ((28, 38), (-28, -38)),
}


def _meem_state(t, test=False):
    keys = MEEM_POSE_TEST if test else MEEM_POSE_FILM
    idx = 0
    for i, (start, _, _) in enumerate(keys):
        if t >= start:
            idx = i
    start, pose, cut = keys[idx]
    im = _clean_face('meem-' + pose)
    if idx and not cut:
        prev = keys[idx - 1][1]
        if prev != pose and t - start < .48:
            im = morph('meem-' + prev, 'meem-' + pose, smooth((t - start) / .48))
    return im, 'meem-' + pose


def _meem_assemble(t, gesture, test=False):
    L = _arm_layers('meem')
    w, h = L['torso'].size
    prev, target, u = _gesture_state('meem', t, gesture, test)
    pa, ta = ANGLES.get(prev, ANGLES['rest']), ANGLES.get(target, ANGLES['rest'])
    vals = []
    for side in range(2):
        for joint in range(2):
            a, b = pa[side][joint], ta[side][joint]
            value = a + (b - a) * u
            if a != b:
                value += math.sin(math.pi * u) * (1.4 if joint == 0 else 2.0) * (1 if b > a else -1)
            vals.append(value)
    (la, lf), (ra, rf) = (vals[0], vals[1]), (vals[2], vals[3])
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    pivots = {'l': ((169, 352), (158, 534)), 'r': ((w - 169, 352), (w - 158, 534))}
    for side, upper, fore in (('l', la, lf), ('r', ra, rf)):
        sh, el = pivots[side]
        up = premul_rotate(L[side + 'u'], upper, sh)
        tu, tf = math.radians(upper), math.radians(fore)
        Ru = np.array([[math.cos(tu), math.sin(tu)], [-math.sin(tu), math.cos(tu)]])
        Rf = np.array([[math.cos(tf), math.sin(tf)], [-math.sin(tf), math.cos(tf)]])
        A = Rf @ Ru
        elprime = Ru @ (np.array(el) - np.array(sh)) + np.array(sh)
        trans = elprime - A @ np.array(sh)
        M = np.hstack([A, trans.reshape(2, 1)]).astype(np.float32)
        fa = np.array(L[side + 'f']).astype(np.float32)
        fa[:, :, :3] *= fa[:, :, 3:4] / 255.0
        wa = cv2.warpAffine(fa, M, (w, h), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
        wa[:, :, :3] *= 255.0 / np.maximum(wa[:, :, 3:4], 1)
        fr = Image.fromarray(np.clip(wa, 0, 255).astype(np.uint8), 'RGBA')
        out.alpha_composite(up)
        out.alpha_composite(fr)
    out.alpha_composite(L['torso'])
    return out


def _almond(draw, cx, cy, w, h, fill, outline, width=3):
    pts = []
    for i in range(17):
        u = i / 16
        x = cx - w / 2 + w * u
        y = cy - h * .58 * math.sin(math.pi * u)
        pts.append((x, y))
    for i in range(17):
        u = i / 16
        x = cx + w / 2 - w * u
        y = cy + h * .52 * math.sin(math.pi * u)
        pts.append((x, y))
    draw.polygon(pts, fill=fill)
    draw.line(pts + [pts[0]], fill=outline, width=width, joint='curve')


def _draw_face(im, name, pose, p, eyes, viseme, look, talking, t):
    geo = GEO.get(pose, GEO['meem-base'])
    d = ImageDraw.Draw(im)
    ink = (42, 30, 31, 255)
    eye_white = (239, 226, 207, 255)
    mouth_dark = (88, 34, 43, 255)
    gaze = max(-1, min(1, p['look'] + look * .55))
    for idx, (ex, ey) in enumerate(geo['eyes']):
        openness = max(0, min(1.35, p['open']))
        if eyes == 2:
            openness = min(openness, .03)
        elif eyes == 1:
            openness = min(openness, .40)
        openness = _emotional_eye(t, (21.92, 25.35) if name == 'tania' else (25.35,), openness)
        brow = p['brow'] + (p['asym'] * (.55 if idx == 0 else -.35))
        # Eyebrows carry sad/angry acting without changing the model.
        outer_y = ey - 27 - brow * 8
        inner_y = ey - 29 - brow * 11
        if p['sad']:
            outer_y += 7 * p['sad']
            inner_y -= 8 * p['sad']
        if p['anger']:
            outer_y -= 7 * p['anger']
            inner_y += 10 * p['anger']
        left, right = ex - 21, ex + 21
        if idx == 0:
            d.line((left, outer_y, right, inner_y), fill=ink, width=6)
        else:
            d.line((left, inner_y, right, outer_y), fill=ink, width=6)
        if openness < .12:
            d.arc((ex - 23, ey - 13, ex + 23, ey + 18), 195, 345, fill=ink, width=5)
            continue
        eh = geo['eh'] * min(openness, 1.15)
        _almond(d, ex, ey, geo['ew'], eh, eye_white, ink, 3)
        if openness > .30:
            px = ex + gaze * 5
            py = ey + 1
            pr = max(4, round(7 * min(openness, 1.1)))
            d.ellipse((px - pr, py - pr, px + pr, py + pr), fill=(38, 31, 31, 255))
            d.ellipse((px - 2, py - 3, px + 2, py + 1), fill=(250, 246, 231, 255))
            # The upper lid covers the iris on partial blinks, never scales the eye drawing.
            lid_y = ey - eh * .56 + (1 - min(openness, 1)) * eh * .35
            d.line((ex - 21, lid_y, ex + 21, lid_y), fill=ink, width=4)
    mx, my = geo['mouth']
    if name == 'tania' and pose == 'tania-gasp':
        # The authored hand-to-mouth pose already contains the acting silhouette.
        return im
    if viseme:
        if viseme == 2:
            box = (mx - 21, my - 23, mx + 21, my + 27)
        elif viseme == 3:
            box = (mx - 15, my - 19, mx + 15, my + 22)
        elif viseme == 4:
            box = (mx - 25, my - 9, mx + 25, my + 12)
        else:
            box = (mx - 14, my - 9, mx + 14, my + 13)
        d.ellipse(box, fill=mouth_dark, outline=ink, width=3)
        if viseme in (2, 4):
            d.rectangle((box[0] + 5, box[1] + 3, box[2] - 5, box[1] + 11), fill=(250, 244, 228, 255))
        if viseme == 2:
            d.ellipse((mx - 9, my + 12, mx + 9, my + 24), fill=(190, 82, 88, 255))
    elif p['mouth'] > .20:
        h = round(10 + 20 * p['mouth'])
        d.ellipse((mx - 14, my - h // 2, mx + 14, my + h // 2), fill=mouth_dark, outline=ink, width=3)
    elif p['smile'] > .35:
        d.arc((mx - 31, my - 22, mx + 31, my + 27), 10, 170, fill=mouth_dark, width=6)
        if p['smile'] > .75:
            d.chord((mx - 27, my - 10, mx + 27, my + 28), 10, 170, fill=mouth_dark)
            d.rectangle((mx - 20, my - 5, mx + 20, my + 2), fill=(250, 244, 228, 255))
    elif p['smile'] < -.20:
        d.arc((mx - 28, my - 4, mx + 28, my + 34), 195, 345, fill=mouth_dark, width=5)
    else:
        d.arc((mx - 23, my - 8, mx + 23, my + 16), 12, 168, fill=mouth_dark, width=4)
    if name == 'meem' and p['sad'] > .6:
        for ex, ey in geo['eyes']:
            d.line((ex - 8, ey + 20, ex - 11, ey + 48), fill=(143, 211, 222, 255), width=4)
    return im


def assemble(name, pose, expression, eyes, viseme, gesture, head_tilt, t=None, talking=False, test=False, look=0):
    if name == 'tania':
        if t is not None:
            im, actual_pose = _tania_state(t)
        else:
            actual_pose = 'tania-' + pose
            im = _clean_face(actual_pose)
        p = _expr_at(name, t, expression, test) if t is not None else PARAMS[expression].copy()
        im = _draw_face(im, name, actual_pose, p, eyes, viseme, look, talking, t or 0)
        neck = GEO.get(actual_pose, GEO['tania-base'])['neck']
    else:
        if t is not None:
            im, actual_pose = _meem_state(t, test)
        else:
            actual_pose = 'meem-base'
            im = _clean_face(actual_pose)
        p = _expr_at(name, t, expression, test) if t is not None else PARAMS[expression].copy()
        im = _draw_face(im, name, actual_pose, p, eyes, viseme, look, talking, t or 0)
        neck = GEO.get(actual_pose, GEO['meem-base'])['neck']
    if head_tilt:
        # Small, eased head motion; the torso and planted feet never counter-rotate.
        angle = head_tilt * .22 + .30 * math.sin((t or 0) * .72)
        w, h = im.size
        body = im.copy()
        body.paste((0, 0, 0, 0), (0, 0, w, neck))
        head = im.crop((0, 0, w, min(h, neck + 30)))
        canvas = Image.new('RGBA', im.size, (0, 0, 0, 0))
        canvas.alpha_composite(head, (0, 0))
        head = premul_rotate(canvas, angle, (w // 2, neck))
        body.alpha_composite(head)
        im = body
    return im


# Fallback scene lighting; actual background pixels refine these values per shot.
SCENE = {
    'bedroom':    ((26, 62, 66), (112, 195, 184), 'right'),
    'corridor':   ((15, 50, 43), (92, 184, 151), 'right'),
    'meem-room':  ((87, 56, 25), (246, 183, 107), 'right'),
    'father-room':((50, 43, 45), (211, 176, 139), 'left'),
    'choice-room':((19, 31, 54), (142, 173, 211), 'left'),
}


def _lighting(im, bbox, scene):
    W, H = im.size
    x0, y0, x1, y1 = bbox
    pad = 100
    cx0, cy0 = max(0, round(x0 - pad)), max(0, round(y0 - pad))
    cx1, cy1 = min(W, round(x1 + pad)), min(H, round(y1 + pad))
    base = im.convert('RGB')
    crop = np.array(base.crop((cx0, cy0, cx1, cy1))).astype(np.float32)
    if not crop.size:
        return np.array([55, 65, 70.]), np.array([130, 160, 170.]), SCENE.get(scene, SCENE['bedroom'])[2]
    lum = crop.mean(axis=2)
    cutoff = np.percentile(lum, 25)
    lit = crop[lum >= cutoff]
    amb = np.median(lit, axis=0)
    hi = crop[lum >= np.percentile(lum, 82)]
    key = np.mean(hi, axis=0) if len(hi) else np.array([150, 170, 180.])
    # Compare the actual background on either side of the actor.
    def strip(a, b):
        a, b = max(0, round(a)), min(W, round(b))
        if b <= a:
            return 0
        q = np.array(base.crop((a, max(0, round(y0)),
                                             b, min(H, round(y1))))).astype(np.float32)
        return float(q.mean()) if q.size else 0
    left = strip(x0 - pad, x0 + 12)
    right = strip(x1 - 12, x1 + pad)
    side = 'right' if right > left + 3 else ('left' if left > right + 3 else SCENE.get(scene, SCENE['bedroom'])[2])
    return amb, key, side


def _integrate(art, im, bbox, scene):
    if scene == 'sheet':
        return art, 0, 'right', np.array([30, 30, 35.])
    amb, key, side = _lighting(im, bbox, scene)
    arr = np.array(art).astype(np.float32)
    rgb, alpha = arr[:, :, :3], arr[:, :, 3]
    mask = alpha > 20
    if not mask.any():
        return art, .2, side, amb * .25
    lum = rgb.mean(axis=2)
    char_lum = float(np.median(lum[mask]))
    amb_lum = float(np.mean(amb))
    target = max(62, min(112, amb_lum * .55 + 43))
    factor = max(.70, min(1.03, target / max(char_lum, 1)))
    rgb *= factor
    # Ambient colour enters the fills without washing out the registered design.
    chroma = amb / max(amb_lum, 1)
    rgb = rgb * .88 + (lum[..., None] * chroma) * .12
    shadows = mask & (lum < 72)
    rgb[shadows] = rgb[shadows] * .78 + amb * .22
    highlights = mask & (lum > 155)
    rgb[highlights] = rgb[highlights] * .94 + key * .06
    # Saturation follows the subdued night palette.
    gray = rgb.mean(axis=2, keepdims=True)
    rgb = gray + (rgb - gray) * .94
    a8 = alpha.astype(np.uint8)
    edge = (a8 - cv2.erode(a8, np.ones((5, 5), np.uint8))) > 0
    yy, xx = np.mgrid[:alpha.shape[0], :alpha.shape[1]]
    xs = np.where(mask)[1]
    cx = (xs.min() + xs.max()) / 2
    side_mask = xx > cx if side == 'right' else xx < cx
    rim = edge & side_mask & mask
    rim_col = np.clip(key * 1.18 + 20, 0, 255)
    rgb[rim] = rgb[rim] * .38 + rim_col * .62
    out = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a8])
    return Image.fromarray(out, 'RGBA'), .30, side, np.clip(amb * .24, 0, 255)


def _contact_shadow(im, x, ground, w, side, strength, colour):
    if strength <= 0:
        return
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    off = -round(w * .055) if side == 'right' else round(w * .055)
    c = tuple(int(v) for v in colour) + (round(255 * strength),)
    c2 = tuple(int(v) for v in colour) + (round(255 * min(.52, strength + .16)),)
    d.ellipse((x - w * .34 + off, ground - 13, x + w * .34 + off, ground + 12), fill=c)
    d.ellipse((x - w * .20 - off * .2, ground - 8, x + w * .20 - off * .2, ground + 8), fill=c2)
    im.alpha_composite(sh)


def draw(im, name, pose, x, ground, height, t, expression='normal', eyes=0, viseme=0,
         gesture='rest', head_tilt=0, scene='bedroom', talking=False, timeline=False,
         look=0, test=False):
    art = assemble(name, pose, expression, eyes, viseme, gesture, head_tilt, t,
                   talking, test, look)
    w = round(art.width * height / art.height)
    h = round(height * (1 + .0022 * math.sin(t * 1.65)))
    w = round(w * (1 + .0008 * math.sin(t * 1.65 + .6)))
    art, shadow, side, shadow_col = _integrate(art, im, (x - w / 2, ground - h, x + w / 2, ground), scene)
    art = premul_resize(art, (w, h))
    _contact_shadow(im, x, ground, w, side, shadow, shadow_col)
    im.alpha_composite(art, (round(x - w / 2), round(ground - h)))
    return (x - w / 2, ground - h, w, h)


def sleeping(im, name, x, y, width, t, scene='bedroom'):
    art = sprite(name)
    h0 = round(art.height * width / art.width)
    art, _, _, _ = _integrate(art, im, (x - width / 2, y - h0 / 2, x + width / 2, y + h0 / 2), scene)
    h = round(h0 * (1 + .004 * math.sin(t * 1.35)))
    art = premul_resize(art, (round(width), h))
    im.alpha_composite(art, (round(x - width / 2), round(y - h / 2)))
