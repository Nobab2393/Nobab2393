"""Semi-painterly set painting for সালাম, স্যার.

The sets were flat vector fills: hard polygon edges, literal checkerboard tiles,
perfect circles for bokeh. This module replaces "draw a shape" with "lay down
paint", which is a different operation:

  * every shape is a *soft mask* — drawn, blurred, then broken up with fractal
    noise so its edge reads as a brush rather than a path;
  * light is volumetric — beams and pools added as blurred additive fields, not
    as concentric ellipses;
  * depth is built in planes, with haze between them, so the frame has air;
  * a canvas texture modulates the whole plate so no region is ever flat.

All arithmetic happens in float32 0..1. The earlier grain bug came from mixing
an 0..255 plate into an 0..1 pipeline; keeping one domain everywhere prevents it.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from cine import W, H


# ------------------------------------------------------------------ noise
def _smooth(t):
    return t * t * (3.0 - 2.0 * t)


_NPAD = -1


def _noise_cache(h, w, cy, cx, seed):
    """Cache the integer index grids: they are identical for every call at a
    given size, and rebuilding them was most of the noise cost."""
    key = (h, w, cy, cx, seed)
    if key not in _NC:
        rng = np.random.default_rng(seed)
        g = rng.random((cy + 1, cx + 1), dtype=np.float32)
        ys = np.linspace(0, cy, h, endpoint=False, dtype=np.float32)
        xs = np.linspace(0, cx, w, endpoint=False, dtype=np.float32)
        y0 = ys.astype(np.int32)
        x0 = xs.astype(np.int32)
        fy = _smooth(ys - y0).astype(np.float32)[:, None]
        fx = _smooth(xs - x0).astype(np.float32)[None, :]
        # flatten the corners into four (h,w) views with a single fancy index
        gi = (y0[:, None] * (cx + 1) + x0[None, :])
        gf = g.ravel()
        _NC[key] = (gf, gi, cx + 1, fy, fx)
        if len(_NC) > 400:
            _NC.clear()
            _NC[key] = (gf, gi, cx + 1, fy, fx)
    return _NC[key]


_NC = {}


def _value_noise(h, w, cy, cx, seed):
    """Smooth bilinear value noise. The four corners are gathered from a flat
    gradient array with one index grid, which avoids the (h,w) temp arrays that
    made the first version allocate gigabytes."""
    gf, gi, stride, fy, fx = _noise_cache(h, w, cy, cx, seed)
    g00 = gf[gi]
    g10 = gf[gi + 1]
    g01 = gf[gi + stride]
    g11 = gf[gi + stride + 1]
    top = g00 + (g10 - g00) * fx
    bot = g01 + (g11 - g01) * fx
    return top + (bot - top) * fy


_FBM = {}
_FBM_ORDER = []
_FBM_BYTES = 0
_FBM_BUDGET = 520 * 1024 * 1024      # stay well inside the 4 GB box


def fbm(h, w, seed=0, cx=5, cy=5, octaves=3, persistence=0.55):
    """Fractal noise, 0..1. The backbone of every painted surface here.

    This is 60-65 % of total render time, and the fields are deterministic, so
    they are memoised in a byte-budgeted LRU. Stored as float16: the values feed
    brush masks and 8-bit output, so 16-bit precision is invisible, and it halves
    the memory. An unbounded float32 cache OOM-killed this 4 GB box earlier.
    """
    key = (h, w, seed, cx, cy, octaves, persistence)
    hit = _FBM.get(key)
    if hit is not None:
        _FBM_ORDER.remove(key)
        _FBM_ORDER.append(key)
        return hit.astype(np.float32)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        out += amp * _value_noise(h, w, max(1, cy * 2 ** o), max(1, cx * 2 ** o),
                                  seed + o * 131)
        tot += amp
        amp *= persistence
    out /= tot
    global _FBM_BYTES
    size = out.size * 2
    if size <= _FBM_BUDGET // 4:
        while _FBM_BYTES + size > _FBM_BUDGET and _FBM_ORDER:
            k0 = _FBM_ORDER.pop(0)
            _FBM_BYTES -= _FBM.pop(k0).nbytes
        _FBM[key] = out.astype(np.float16)
        _FBM_BYTES += size
        _FBM_ORDER.append(key)
    return out


def streaks(h, w, seed=0, cx=3, cy=40, octaves=3):
    """Vertical drag — damp running down a wall, paint pulled by a brush."""
    return fbm(h, w, seed=seed, cx=cx, cy=cy, octaves=octaves)


# ------------------------------------------------------------------ domain
def to_arr(img):
    return np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0


def to_img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def blank(colour=(0.02, 0.04, 0.05)):
    a = np.zeros((H, W, 3), np.float32)
    a[:] = np.array(colour, np.float32)
    return a


# ------------------------------------------------------------------ masks
def mask(fn, blur=5.0, breakup=0.45, seed=0, cells=6):
    """Turn a drawing callback into a painterly mask (0..1).

    Drawn hard, blurred so the edge is not a vector path, then modulated by
    fractal noise so the coverage breaks up like dry brush on canvas.
    """
    m = Image.new("L", (W, H), 0)
    fn(ImageDraw.Draw(m))
    if blur:
        m = m.filter(ImageFilter.GaussianBlur(blur))
    a = np.asarray(m, dtype=np.float32) / 255.0
    a = np.clip((a - 0.10) * 1.45, 0, 1)          # keep interiors solid
    if breakup:
        n = fbm(H, W, seed=seed, cx=cells, cy=cells, octaves=4)
        a = np.clip(a * (1.0 - breakup + breakup * 1.9 * n), 0, 1)
    return a


def grad(top, bottom):
    """A vertical colour ramp as an HxWx3 field, for shading inside a shape."""
    t = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    return (np.array(top, np.float32) * (1 - t) + np.array(bottom, np.float32) * t)


def paint(arr, m, colour, alpha=1.0, shade=None, tex=None):
    """Composite a colour through a mask. `shade` overrides flat colour with a
    field; `tex` multiplies the result by a surface texture."""
    k = (m * alpha)[..., None]
    col = shade if shade is not None else np.array(colour, np.float32)
    if tex is not None:
        col = col * tex[..., None]
    return arr * (1 - k) + col * k


def light(arr, m, colour, power=1.0):
    """Additive light through a mask — how every practical source is built."""
    return np.clip(arr + (m * power)[..., None] * np.array(colour, np.float32), 0, 1)


# ------------------------------------------------------------------ atmosphere
def _lofi(seed, cx, cy, octaves=3, step=8):
    """A full-frame noise field computed at 1/step resolution and upscaled.

    canvas()/surface() ask for *low-frequency* variation, which by definition has
    no detail below `step` pixels, so generating it at full resolution was pure
    waste — it ran on every frame of every shot.
    """
    h, w = H // step, W // step
    n = fbm(h, w, seed=seed, cx=max(2, cx // step), cy=max(2, cy // step),
            octaves=octaves)
    im = Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8))
    im = im.resize((W, H), Image.BILINEAR)
    return np.asarray(im, np.float32) / 255.0


def canvas(arr, seed=0, amount=0.09):
    """Low-frequency value variation over the whole plate. This single step is
    what stops a set looking like flat vector art."""
    n = _lofi(seed, 4, 7, octaves=4)
    f = 1.0 + (n - 0.5) * 2.0 * amount
    return np.clip(arr * f[..., None], 0, 1)


def haze(arr, y0, y1, colour, power=0.30, drift=0.0, seed=3, softness=0.35):
    """A band of suspended air between two depth planes."""
    yy = np.arange(H, dtype=np.float32)[:, None]
    k = np.clip((yy - y0) / max(1.0, (y1 - y0)), 0, 1)
    band = np.exp(-((k - 0.5) ** 2) / max(1e-3, softness ** 2))
    n = fbm(H, W, seed=seed, cx=3, cy=3, octaves=3)
    m = band * (0.55 + 0.75 * n) * power
    return np.clip(arr + m[..., None] * np.array(colour, np.float32), 0, 1)


def beam(arr, apex, tip, width, colour, power=0.5, seed=1, spread=1.0):
    """A volumetric shaft of light — a soft triangle blurred into the air."""
    ax, ay = apex
    tx, ty = tip
    dx, dy = tx - ax, ty - ay
    ln = max(1e-3, (dx * dx + dy * dy) ** 0.5)
    nx, ny = -dy / ln, dx / ln
    w0 = width * 0.18
    w1 = width * spread

    def draw(d):
        d.polygon([(ax + nx * w0, ay + ny * w0), (ax - nx * w0, ay - ny * w0),
                   (tx - nx * w1, ty - ny * w1), (tx + nx * w1, ty + ny * w1)], fill=255)

    m = mask(draw, blur=42, breakup=0.55, seed=seed, cells=4)
    # falloff along the shaft
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    proj = ((xx - ax) * dx + (yy - ay) * dy) / (ln * ln)
    fall = np.clip(1.0 - proj, 0, 1) ** 1.3
    return light(arr, m * fall * 0.85, colour, power)


def glow(arr, xy, radius, colour, power=0.5, seed=2, squash=1.0):
    """A soft pool of light. Not a hard disc — a blurred, broken bloom."""
    x, y = xy
    r = radius
    m = mask(lambda d: d.ellipse([x - r, y - r * squash, x + r, y + r * squash], fill=255),
             blur=r * 0.34, breakup=0.35, seed=seed, cells=5)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d2 = np.sqrt((xx - x) ** 2 + ((yy - y) / squash) ** 2) / r
    fall = np.clip(1.0 - d2, 0, 1) ** 1.8
    return light(arr, m * fall, colour, power)


def bokeh(arr, n, band, seed, rmin, rmax, colour, power=0.22, t=0.0, twinkle=0.0):
    """Out-of-focus highlights behind the subject. Every disc is drawn into ONE
    layer and blurred once — calling mask() per disc cost half a second each.

    A real bokeh disc has a bright rim and a dimmer core, which is why there are
    two layers here.
    """
    rng = np.random.default_rng(seed)
    y0, y1 = band
    discs = []
    for i in range(n):
        x = rng.uniform(-40, W + 40)
        y = rng.uniform(y0, y1)
        r = rng.uniform(rmin, rmax)
        tw = 1.0
        if twinkle:
            tw = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(t * 1.7 + i * 2.1))
        discs.append((x, y, r, power * rng.uniform(0.35, 1.0) * tw))
    if not discs:
        return arr
    rbar = float(np.mean([d[2] for d in discs]))

    def rings(d):
        for (x, y, r, am) in discs:
            d.ellipse([x - r, y - r, x + r, y + r], outline=int(255 * min(1.0, am * 6.0)),
                      width=max(2, int(r * 0.22)))

    def cores(d):
        for (x, y, r, am) in discs:
            d.ellipse([x - r * 0.92, y - r * 0.92, x + r * 0.92, y + r * 0.92],
                      fill=int(255 * min(1.0, am * 4.0)))

    rm = mask(rings, blur=rbar * 0.30, breakup=0.30, seed=seed, cells=3)
    cm = mask(cores, blur=rbar * 0.55, breakup=0.30, seed=seed + 99, cells=3)
    return light(arr, cm * 0.42 + rm * 0.75, colour, 1.0)


def rain(arr, t, n=150, seed=9, colour=(0.42, 0.62, 0.68), density=0.30,
         region=(60, 0, W - 60, H * 0.80), slant=1.6, speed=1.0):
    """Rain on glass, as soft *drops* rather than hairlines.

    A 1 px vertical line is the wrong primitive here: once the grade's steep
    shadow curve quantises it, the line breaks into beads and reads as snow.
    Drops also survive compression, and they are what a wet pane actually shows
    at this focal length.
    """
    x0, y0, x1, y1 = region
    span = max(1.0, y1 - y0)
    layer = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(layer)
    rng = np.random.default_rng(seed)
    for i in range(n):
        rx = rng.uniform(x0, x1)
        base = rng.uniform(0, span)
        ry = y0 + ((base + t * 90.0 * speed) % span)
        r = rng.uniform(1.1, 3.4)
        al = int(rng.uniform(46, 132))
        # the drop, plus a short fading tail above it
        d.ellipse([rx - r * 0.75, ry - r, rx + r * 0.75, ry + r], fill=al)
        d.line([(rx, ry - r), (rx + slant * 0.5, ry - r - r * 3.2)], fill=int(al * 0.45),
               width=1)
    m = np.asarray(layer.filter(ImageFilter.GaussianBlur(2.0)), np.float32) / 255.0
    return light(arr, m, colour, density)


def dust(arr, t, n=90, seed=11, colour=(0.55, 0.70, 0.74), power=0.18,
         region=None):
    """Suspended motes catching the key light. Drawn as tiny soft dots that rise
    and drift so the air itself is moving."""
    x0, y0, x1, y1 = region if region else (0, 0, W, H)
    layer = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(layer)
    rng = np.random.default_rng(seed)
    for i in range(n):
        bx = rng.uniform(x0, x1)
        by = rng.uniform(y0, y1)
        r = rng.uniform(1.0, 2.6)
        x = bx + np.sin(t * 0.6 + i) * 9
        y = y0 + ((by - y0 - t * 13) % max(1.0, y1 - y0))
        d.ellipse([x - r, y - r, x + r, y + r], fill=int(rng.uniform(110, 255)))
    m = np.asarray(layer.filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255.0
    return light(arr, m, colour, power)


# ------------------------------------------------------------------ brush shapes
def plane(arr, pts, colour, seed=0, blur=6.0, breakup=0.35, shade=None, alpha=1.0):
    """A painted slab: a polygon with a brush edge and optional internal shading."""
    m = mask(lambda d: d.polygon(pts, fill=255), blur=blur, breakup=breakup, seed=seed)
    return paint(arr, m, colour, alpha=alpha, shade=shade)


def blob(arr, box, colour, seed=0, blur=None, squash=1.0, alpha=1.0, shade=None):
    x0, y0, x1, y1 = box
    r = max(4, (x1 - x0) * 0.5)
    m = mask(lambda d: d.ellipse([x0, y0, x1, y1], fill=255),
             blur=blur if blur is not None else r * 0.30,
             breakup=0.40, seed=seed)
    return paint(arr, m, colour, alpha=alpha, shade=shade)


def surface(arr, box, colour, seed=0, amount=0.22, cells=8):
    """Modulate a region with paint texture — walls, seats, metal. Makes a fill
    read as a material instead of a colour."""
    x0, y0, x1, y1 = [int(v) for v in box]
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(W, x1), min(H, y1)
    if x1 <= x0 or y1 <= y0:
        return arr
    sub = arr[y0:y1, x0:x1]
    step = 6
    hh, ww = max(2, (y1 - y0) // step), max(2, (x1 - x0) // step)
    n = fbm(hh, ww, seed=seed, cx=max(2, (cells // 3) // step), cy=max(2, cells // step),
            octaves=3)
    im = Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8))
    im = im.resize((x1 - x0, y1 - y0), Image.BILINEAR)
    n = np.asarray(im, np.float32) / 255.0
    f = 1.0 + (n - 0.5) * 2.0 * amount
    arr[y0:y1, x0:x1] = np.clip(sub * f[..., None], 0, 1)
    return arr


def vignette_planes(arr, top=0.0, bottom=0.55):
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    f = 1.0 - bottom * np.clip((yy - 0.45) / 0.55, 0, 1) ** 1.4
    return np.clip(arr * f[..., None], 0, 1)


# ------------------------------------------------------------------ overlays
# Shots still need to place set-scale geometry (an open door, a bag on a seat)
# *after* the set has been painted. These wrappers take a PIL image in and give
# a PIL image out, so a shot can lay paint on top of a finished plate without
# dropping back to hard vector fills.
def overlay_plane(img, pts, colour, seed=0, blur=7.0, breakup=0.42, alpha=1.0):
    a = to_arr(img)
    a = plane(a, pts, colour, seed=seed, blur=blur, breakup=breakup, alpha=alpha)
    return to_img(a)


def overlay_blob(img, box, colour, seed=0, blur=None, alpha=1.0, squash=1.0):
    a = to_arr(img)
    a = blob(a, box, colour, seed=seed, blur=blur, alpha=alpha, squash=squash)
    return to_img(a)


def overlay_glow(img, xy, radius, colour, power=0.5, seed=2, squash=1.0):
    a = to_arr(img)
    a = glow(a, xy, radius, colour, power=power, seed=seed, squash=squash)
    return to_img(a)


def overlay_light(img, m, colour, power=1.0):
    return to_img(light(to_arr(img), m, colour, power))


def overlay_textured(img, box, seed=0, amount=0.24, cells=7):
    """Break up a region so an overlaid slab belongs to the same material world
    as the painted set behind it."""
    a = to_arr(img)
    a = surface(a, box, None, seed=seed, amount=amount, cells=cells)
    return to_img(a)


def overlay_grime(img, box, seed=0, amount=0.55):
    """Dirt and wear: irregular darker patches inside a box."""
    x0, y0, x1, y1 = box
    n = fbm(H, W, seed=seed, cx=7, cy=7, octaves=3)
    a = to_arr(img)
    k = np.clip((n - 0.45) / 0.55, 0, 1) * amount
    mask_box = np.zeros((H, W), np.float32)
    mask_box[int(y0):int(y1), int(x0):int(x1)] = 1.0
    k = k * mask_box
    a = a * (1.0 - k[..., None] * 0.65)
    return to_img(a)
