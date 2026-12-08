"""Bangla text rendering: HarfBuzz shaping + FreeType rasterising.

PIL (this build) has no Raqm, so complex-script shaping is done here by hand:
shape the string with uharfbuzz to get glyph ids + positions, then blit each
glyph through FreeType.  Result is an RGBA image with correct conjuncts,
matras and the taka sign (৳).
"""
import os
import threading

import freetype
import uharfbuzz as hb
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_PATH = os.path.join(HERE, "fonts", "NotoSansBengali-VF.ttf")
_FB = os.path.join(HERE, "fonts", "NotoSansBengali-Bold.ttf")

_lock = threading.Lock()
_cache = {}
_faces = {}


def _font_bytes():
    return open(FONT_PATH, "rb").read()


_BLOB = None


def _hb_font(size, weight=700):
    global _BLOB
    if _BLOB is None:
        _BLOB = _font_bytes()
    face = hb.Face(_BLOB)
    font = hb.Font(face)
    font.scale = (int(size * 64), int(size * 64))
    if weight is not None:
        try:
            font.set_variations({"wght": float(weight), "wdth": 100.0})
        except Exception:
            pass
    return font


def _ft_face(size, weight=700):
    key = (int(size), int(weight or 400))
    f = _faces.get(key)
    if f is None:
        f = freetype.Face(FONT_PATH)
        try:
            f.set_var_design_coords([float(weight or 400), 100.0])
        except Exception:
            pass
        f.set_char_size(int(round(size * 64)))
        _faces[key] = f
    return f


def measure(text, size, weight=700, tracking=0.0):
    """(width, height, ascent, descent) of one line in pixels."""
    font = _hb_font(size, weight)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    w = sum(p.x_advance for p in buf.glyph_positions) / 64.0
    w += tracking * max(0, len(buf.glyph_infos) - 1)
    asc = font.scale[1] * 0.0 or size
    return (max(1.0, w), size * 1.32, size * 0.95, size * 0.37)


def render(text, size, color=(255, 255, 255), weight=700, tracking=0.0,
           pad=0):
    """Render one line of Bangla text to an RGBA image."""
    size = int(round(size))
    key = (text, size, tuple(color), weight, round(tracking, 2), pad)
    img = _cache.get(key)
    if img is not None:
        return img

    font = _hb_font(size, weight)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": True})
    infos, poss = buf.glyph_infos, buf.glyph_positions

    w = sum(p.x_advance for p in poss) / 64.0 + tracking * max(0, len(infos) - 1)
    asc, desc = size * 0.95, size * 0.37
    W = int(w + 2 * pad + 4)
    H = int(asc + desc + 2 * pad + 4)
    img = Image.new("RGBA", (max(1, W), max(1, H)), (0, 0, 0, 0))

    ft = _ft_face(size, weight)
    pen_x = pad + 2.0
    base_y = pad + 2 + asc
    with _lock:
        for info, pos in zip(infos, poss):
            gid = info.codepoint
            gx = pen_x + pos.x_offset / 64.0
            gy = base_y - pos.y_offset / 64.0
            try:
                ft.load_glyph(gid, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_NO_HINTING)
                bmp = ft.glyph.bitmap
                if bmp.width and bmp.rows:
                    mode = "L" if bmp.pixel_mode == freetype.FT_PIXEL_MODE_GRAY else "1"
                    glyph = Image.frombytes(mode, (bmp.width, bmp.rows), bytes(bmp.buffer))
                    if glyph.mode != "L":
                        glyph = glyph.convert("L")
                    mask = Image.new("L", img.size, 0)
                    mask.paste(glyph, (int(round(gx + ft.glyph.bitmap_left)),
                                       int(round(gy - ft.glyph.bitmap_top))))
                    img.paste(Image.new("RGBA", img.size, tuple(color) + (255,)), (0, 0), mask)
            except Exception:
                pass
            pen_x += pos.x_advance / 64.0 + tracking
    _cache[key] = img
    return img


def draw(canvas, xy, text, size, color=(255, 255, 255), weight=700,
         tracking=0.0, anchor="ls"):
    """Blit a line onto an RGBA/L canvas.  anchor: ls (left-baseline),
    ls -> left/top by default ('la'), 'mm' centre, 'rm' right."""
    img = render(text, size, color, weight, tracking)
    x, y = xy
    if anchor in ("mm", "mc"):
        x -= img.width / 2
        y -= img.height / 2
    elif anchor in ("rm", "rc"):
        x -= img.width
        y -= img.height / 2
    elif anchor in ("ma", "mt"):
        x -= img.width / 2
    elif anchor == "ra":
        x -= img.width
    elif anchor == "lm":
        y -= img.height / 2
    elif anchor in ("ls", "la", "lt"):
        pass
    if canvas.mode == "RGBA":
        canvas.alpha_composite(img, (int(round(x)), int(round(y))))
    else:
        canvas.paste(img, (int(round(x)), int(round(y))), img)
    return img


def width(text, size, weight=700, tracking=0.0):
    return render(text, size, (255, 255, 255), weight, tracking).width


def wrap(text, size, maxw, weight=700, tracking=0.0):
    """Greedy word wrap by measured width."""
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if measure(t, size, weight, tracking)[0] <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines
