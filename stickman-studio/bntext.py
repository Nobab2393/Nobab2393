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


def _runs(text):
    """ল্যাটিন/বাংলা আলাদা script-run-এ ভাগ (Common চিহ্ন আগের রানে যোগ)।"""
    runs, cur = [], None
    for ch in text:
        o = ord(ch)
        if 0x980 <= o <= 0x9FF:
            s = "Beng"
        elif o < 128 and (ch.isalnum() or ch in "-'’"):
            s = "Latn"
        else:
            s = None
        if s is None:
            if cur is None:
                cur = ["Latn", ""]
            cur[1] += ch
        elif cur is None:
            cur = [s, ch]
        elif cur[0] == s:
            cur[1] += ch
        else:
            runs.append(tuple(cur))
            cur = [s, ch]
    if cur:
        runs.append(tuple(cur))
    return runs


def _layout(text, size, weight, tracking=0.0):
    """প্রতি রান আলাদা script দিয়ে shape → (gid, x_off, y_off, x_adv) + মোট প্রস্থ।"""
    font = _hb_font(size, weight)
    out, pen = [], 0.0
    for script, run in _runs(text):
        buf = hb.Buffer()
        buf.add_str(run)
        buf.direction = "ltr"
        buf.script = "beng" if script == "Beng" else "latn"
        buf.language = "bn" if script == "Beng" else "en"
        hb.shape(font, buf, {"kern": True, "liga": True, "ccmp": True, "locl": True})
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append((info.codepoint, pen + pos.x_offset / 64.0, pos.y_offset / 64.0,
                        pos.x_advance / 64.0))
            pen += pos.x_advance / 64.0 + tracking
    return out, pen


def measure(text, size, weight=700, tracking=0.0):
    """(width, height, ascent, descent) of one line in pixels."""
    glyphs, w = _layout(text, size, weight, tracking)
    return (max(1.0, w), size * 1.32, size * 0.95, size * 0.37)


def render(text, size, color=(255, 255, 255), weight=700, tracking=0.0,
           pad=0):
    """Render one line of Bangla text to an RGBA image."""
    size = int(round(size))
    key = (text, size, tuple(color), weight, round(tracking, 2), pad)
    img = _cache.get(key)
    if img is not None:
        return img

    glyphs, w = _layout(text, size, weight, tracking)
    asc, desc = size * 0.95, size * 0.37
    W = int(w + 2 * pad + 4)
    H = int(asc + desc + 2 * pad + 4)
    img = Image.new("RGBA", (max(1, W), max(1, H)), (0, 0, 0, 0))

    ft = _ft_face(size, weight)
    pen_x = pad + 2.0
    base_y = pad + 2 + asc
    with _lock:
        for gid, xo, yo, xa in glyphs:
            gx = pen_x + xo
            gy = base_y - yo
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
