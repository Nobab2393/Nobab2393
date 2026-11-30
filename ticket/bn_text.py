"""bn_text.py — real Bengali shaping for the on-screen text.

Pillow's built-in text layout is a simple left-to-right glyph walk: it has no
Unicode shaping, so conjuncts do not form ("টিকিট" comes out as ট + ি + ক + ি + ট
with the two ি sitting on the wrong side of their consonants) and the vowel signs
land on the wrong consonant. That is what made the title cards look wrong.

This module does it properly and does not need Pango or Cairo, neither of which
can be installed here:

  1. HarfBuzz shapes the run — conjuncts are formed, the ি signs are reordered to
     sit *before* their consonant, mark placement comes from the font's GPOS.
  2. FreeType rasterises each glyph.
  3. Each glyph is blitted at its shaped pen position plus its HarfBuzz offset,
     which is where the combining marks are lifted onto the base letter.

Only the shaper lives here; drawing decisions stay in the film code.
"""

from __future__ import annotations

import os

import numpy as np
from PIL import Image

import freetype
import uharfbuzz as hb

_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_BN = os.path.join(_ROOT, "assets", "fonts", "NotoSansBengali-VF.ttf")

#: glyph cache keyed by (font_path, size, gid)
_GLYPH_CACHE: dict = {}
_HB_CACHE: dict = {}
_FT_CACHE: dict = {}


def _hb(path):
    if path not in _HB_CACHE:
        blob = hb.Blob.from_file_path(path)
        face = hb.Face(blob)
        font = hb.Font(face)
        _HB_CACHE[path] = (blob, face, font)
    return _HB_CACHE[path]


def _ft(path):
    if path not in _FT_CACHE:
        face = freetype.Face(path)
        face.set_pixel_sizes(0, 64)          # size is set per glyph request
        _FT_CACHE[path] = face
    return _FT_CACHE[path]


def shape(s, size, font_path=FONT_BN):
    """Shape `s` and return (glyphs, width, ascent, descent) in pixels.

    Each glyph is (gid, x, y, w, h, bitmap_or_None) where x/y is the top-left of the
    bitmap relative to the pen origin at the baseline of the first glyph.
    """
    _, face, hbfont = _hb(font_path)
    hbfont.scale = (face.upem, face.upem)
    buf = hb.Buffer()
    buf.add_str(s)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf)

    ft = _ft(font_path)
    ft.set_pixel_sizes(0, int(size))
    scale = size / face.upem

    glyphs = []
    pen = 0.0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        key = (font_path, int(size), info.codepoint)
        if key not in _GLYPH_CACHE:
            ft.load_glyph(info.codepoint, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_NORMAL)
            g = ft.glyph
            bm = g.bitmap
            arr = None
            if bm.rows and bm.width:
                buf_arr = np.frombuffer(bytes(bm.buffer), dtype=np.uint8)
                arr = buf_arr.reshape(bm.rows, bm.pitch)[:, : bm.width]
            _GLYPH_CACHE[key] = (g.bitmap_left, g.bitmap_top, bm.width, bm.rows, arr)
        bl, bt, w, h, arr = _GLYPH_CACHE[key]
        x = pen + pos.x_offset * scale
        y = -pos.y_offset * scale            # HB y is up-positive, PIL is down
        glyphs.append((bl, bt, w, h, arr, x, y))
        pen += pos.x_advance * scale

    asc = ft.size.ascender / 64.0
    desc = ft.size.descender / 64.0
    return glyphs, pen, asc, desc


def measure(s, size, font_path=FONT_BN):
    _, w, asc, desc = shape(s, size, font_path)
    return w, asc, desc


def draw(img, s, size, centre_y, colour=(236, 252, 248), alpha=255,
         font_path=FONT_BN, centre=True, x=None, left=None):
    """Draw shaped text onto `img` (RGB or RGBA) and return a new RGB image.

    `centre_y` is the visual middle of the line, not its baseline, because that is
    what a layout code actually wants to say.
    """
    glyphs, width, asc, desc = shape(s, size, font_path)
    if not glyphs:
        return img
    base = img.convert("RGBA")
    lay = Image.new("RGBA", base.size, (0, 0, 0, 0))
    if x is None:
        x = (img.width - width) / 2 if centre else (left if left is not None else img.width * 0.08)
    line_h = asc + abs(desc)
    baseline = centre_y - line_h / 2 + asc
    a = max(0, min(255, int(alpha)))
    if a:
        for bl, bt, w, h, arr, gx, gy in glyphs:
            if arr is None or w <= 0 or h <= 0:
                continue
            px = int(round(x + gx + bl))
            py = int(round(baseline + gy - bt))
            if px > img.width or py > img.height or px + w < 0 or py + h < 0:
                continue
            # the glyph's own alpha, tinted with the ink colour
            m = Image.fromarray(arr, mode="L")
            gimg = Image.new("RGBA", (w, h), tuple(colour) + (a,))
            lay.paste(gimg, (px, py), m)
    return Image.alpha_composite(base, lay).convert("RGB")
