"""Backgrounds, Bangla typography, phone inserts, cards and atmosphere."""
from pathlib import Path
from functools import lru_cache
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageFont
import freetype
import uharfbuzz as hb
P = Path(__file__).resolve().parent
ROOT = P.parent
W, H = 1080, 1920
FONT = ROOT / '303-cinematic-part1/HindSiliguri-Regular.ttf'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG = {p.stem: ImageOps.fit(Image.open(p).convert('RGBA'), (W, H), Image.Resampling.LANCZOS)
      for p in (P / 'backgrounds').glob('*.png')}
HBF = hb.Face(FONT.read_bytes())


@lru_cache(maxsize=512)
def bn(s, size=48, color=(255, 255, 255, 255)):
    face = freetype.Face(str(FONT))
    face.set_pixel_sizes(0, size)
    font = hb.Font(HBF)
    font.scale = (size * 64, size * 64)
    hb.ot_font_set_funcs(font)
    buf = hb.Buffer()
    buf.add_str(s)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    im = Image.new('RGBA', (3000, 220))
    x, y = 20 * 64, 145 * 64
    for inf, pos in zip(buf.glyph_infos, buf.glyph_positions):
        face.load_glyph(inf.codepoint, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_NORMAL)
        slot = face.glyph
        b = slot.bitmap
        if b.width and b.rows:
            mask = Image.fromarray(np.array(b.buffer, dtype=np.uint8).reshape(b.rows, abs(b.pitch))[:, :b.width], 'L')
            p = Image.new('RGBA', mask.size, color)
            p.putalpha(mask)
            im.alpha_composite(p, (int((x + pos.x_offset) / 64) + slot.bitmap_left,
                                   int((y - pos.y_offset) / 64) - slot.bitmap_top))
        x += pos.x_advance
        y -= pos.y_advance
    box = im.getbbox()
    return im.crop(box) if box else im.crop((0, 0, 1, 1))


def text(im, s, x, y, size=46, color=(255, 255, 255, 255), center=False, outline=0, anchor=None):
    p = bn(s, size, color)
    if anchor == 'mm':
        x, y = x - p.width / 2, y - p.height / 2
    elif center:
        x = x - p.width / 2
    if outline:
        a = p.getchannel('A').filter(ImageFilter.MaxFilter(outline * 2 + 1))
        b = Image.new('RGBA', p.size, (0, 0, 0, 255))
        b.putalpha(a)
        im.alpha_composite(b, (round(x), round(y)))
    im.alpha_composite(p, (round(x), round(y)))
    return p


def background(name):
    return BG[name].copy()


def camera(im, zoom=1.0, px=0, py=0):
    if abs(zoom - 1) < .0001 and not px and not py:
        return im
    cw, ch = round(W / zoom), round(H / zoom)
    x = round((W - cw) / 2 + px)
    y = round((H - ch) / 2 + py)
    x, y = max(0, min(W - cw, x)), max(0, min(H - ch, y))
    return im.crop((x, y, x + cw, y + ch)).resize((W, H), Image.Resampling.BILINEAR)


def caption_image(s, size=48, max_width=980):
    # One subtitle line at a time; key story words are yellow.
    keys = ('কবুল', 'দেখা', 'অফিস', '৫০', 'টাকা', 'বিকাশ', 'মীম', 'বিয়ে', 'বাবা', 'A—সব', 'B—চুপ', 'কমেন্টে')
    words = s.split()
    rows = [[]]
    width = 0
    for word in words:
        col = (255, 222, 72, 255) if any(k in word for k in keys) else (255, 255, 255, 255)
        p = bn(word, size, col)
        gap = 12 if rows[-1] else 0
        if rows[-1] and width + gap + p.width > max_width:
            rows.append([])
            width = 0
            gap = 0
        rows[-1].append((p, col))
        width += gap + p.width
    heights = [max(p.height for p, _ in row) for row in rows]
    out = Image.new('RGBA', (W, sum(heights) + 22 * (len(rows) - 1) + 26))
    y = 13
    for row, h in zip(rows, heights):
        rw = sum(p.width for p, _ in row) + 12 * (len(row) - 1)
        x = (W - rw) // 2
        for p, col in row:
            a = p.getchannel('A').filter(ImageFilter.MaxFilter(3))
            outline = a.filter(ImageFilter.MaxFilter(11))
            b = Image.new('RGBA', p.size, (0, 0, 0, 255))
            b.putalpha(outline)
            ink = Image.new('RGBA', p.size, col)
            ink.putalpha(a)
            out.alpha_composite(b, (x, y))
            out.alpha_composite(ink, (x, y))
            x += p.width + 12
        y += h + 22
    return out


def split_cue(cue, size=48, max_width=980):
    """Split long dialogue into sequential one-line subtitle cards."""
    words = cue['text'].split()
    lines, current = [], []
    for word in words:
        trial = ' '.join(current + [word])
        if current and bn(trial, size).width > max_width:
            lines.append(' '.join(current))
            current = [word]
        else:
            current.append(word)
    if current:
        lines.append(' '.join(current))
    if len(lines) == 1:
        return [cue]
    if len(lines) == 2:
        best = None
        for i in range(1, len(words)):
            a, b = ' '.join(words[:i]), ' '.join(words[i:])
            wa, wb = bn(a, size).width, bn(b, size).width
            if wa <= max_width and wb <= max_width:
                score = abs(wa - wb)
                if best is None or score < best[0]:
                    best = (score, a, b)
        if best:
            lines = [best[1], best[2]]
    total = sum(max(1, len(x)) for x in lines)
    out, start = [], cue['start']
    duration = cue['end'] - cue['start']
    for i, line in enumerate(lines):
        share = duration * max(1, len(line)) / total
        end = cue['end'] if i == len(lines) - 1 else start + share
        out.append({'start': start, 'end': end, 'text': line})
        start = end
    return out


def phone_card(im, mode, x, y, w, h, t=0):
    d = ImageDraw.Draw(im)
    pulse = .5 + .5 * math.sin(t * 4)
    glow = Image.new('RGBA', im.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle((x - 24, y - 24, x + w + 24, y + h + 24), 42,
                         fill=(78, 191, 174, round(18 + 12 * pulse)))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    im.alpha_composite(glow)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((x - 12, y - 12, x + w + 12, y + h + 12), 34, fill=(8, 13, 20, 255))
    d.rounded_rectangle((x, y, x + w, y + h), 24, fill=(228, 231, 219, 255))
    d.rounded_rectangle((x, y, x + w, y + 88), 22, fill=(20, 104, 80, 255))
    text(im, 'অফিস', x + 28, y + 18, 38, (255, 255, 255, 255))
    if mode == 'message':
        d.rounded_rectangle((x + 24, y + 126, x + w - 30, y + 310), 22, fill=(250, 250, 239, 255))
        text(im, 'কাল কবুল বলার পরও...', x + 44, y + 151, 34, (27, 40, 42, 255))
        text(im, 'আগের মতোই দেখা হবে তো?', x + 44, y + 211, 34, (27, 40, 42, 255))
    elif mode == 'clues':
        d.rounded_rectangle((x + 24, y + 118, x + w - 24, y + 286), 20, fill=(226, 92, 139, 255))
        text(im, 'bKash: 50,000 Tk sent', x + 42, y + 141, 31, (255, 255, 255, 255))
        text(im, 'to 017XX-XXXXXX', x + 42, y + 194, 31, (255, 255, 255, 255))
        d.rounded_rectangle((x + 24, y + 318, x + w - 64, y + 448), 20, fill=(250, 250, 239, 255))
        text(im, 'টাকা লাগবে না।', x + 46, y + 353, 36, (27, 40, 42, 255))
        text(im, 'নাম সেভ: অফিস', x + 36, y + 493, 32, (24, 67, 56, 255))
    elif mode == 'dial':
        text(im, '017XX-XXXXXX', x + 54, y + 152, 43, (27, 42, 47, 255))
        d.ellipse((x + w / 2 - 54, y + 302, x + w / 2 + 54, y + 410), fill=(44, 151, 88, 255))
        d.polygon([(x + w / 2 - 18, y + 324), (x + w / 2 + 28, y + 356),
                   (x + w / 2 - 18, y + 388)], fill=(250, 250, 240, 255))
        text(im, 'কল দেওয়া হচ্ছে...', x + 78, y + 476, 31, (43, 55, 59, 255))


def choice_cards(im, t, end=False):
    d = ImageDraw.Draw(im)
    ak = 1 if 38.70 <= t < 42.0 else .78
    bk = 1 if 42.0 <= t < 45.96 else .78
    for box, col, k in (((45, 270, 430, 700), (185, 45, 58), ak),
                        ((650, 270, 1035, 700), (37, 86, 158), bk)):
        fill = tuple(round(c * k) for c in col) + (238,)
        d.rounded_rectangle(box, 27, fill=fill, outline=(245, 241, 222, 255), width=5)
    text(im, 'A', 237, 302, 96, (255, 255, 255, 255), True)
    text(im, 'সব ফাঁস করো', 237, 450, 42, (255, 255, 255, 255), True)
    text(im, 'বাবার ঝুঁকি', 237, 535, 33, (255, 227, 170, 255), True)
    text(im, 'B', 842, 302, 96, (255, 255, 255, 255), True)
    text(im, 'চুপ থাকো', 842, 450, 42, (255, 255, 255, 255), True)
    text(im, 'ছেলেটার জীবন নষ্ট', 842, 535, 30, (210, 230, 255, 255), True)
    d.rounded_rectangle((110, 120, 970, 225), 18, fill=(10, 19, 30, 235))
    text(im, 'তুমি হলে কী করতে?', 540, 140, 55, (255, 236, 145, 255), True)


def atmosphere(im, t, seed=0, fog=True):
    """Moving dust and low fog give the painted plates atmospheric depth."""
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rng = np.random.default_rng(seed)
    for _ in range(34):
        x = float(rng.uniform(0, W))
        y = float(rng.uniform(160, 1660))
        speed = float(rng.uniform(3, 12))
        xx = (x + t * speed) % (W + 40) - 20
        yy = y + math.sin(t * .35 + x) * 8
        r = float(rng.uniform(1.0, 2.8))
        d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=(210, 226, 220, int(rng.uniform(18, 52))))
    if fog:
        for i in range(3):
            yy = 1230 + i * 125 + math.sin(t * .16 + i) * 18
            d.ellipse((-220 + i * 120, yy, 760 + i * 120, yy + 170), fill=(126, 157, 165, 10))
    im.alpha_composite(layer)


def vignette(im, strength=38):
    a = np.zeros((H, W), dtype=np.uint8)
    yy, xx = np.mgrid[:H, :W]
    dist = ((xx - W / 2) / (W * .62)) ** 2 + ((yy - H / 2) / (H * .60)) ** 2
    alpha = np.clip((dist - .35) * strength, 0, strength).astype(np.uint8)
    layer = Image.fromarray(np.dstack([np.zeros_like(alpha), np.zeros_like(alpha), np.zeros_like(alpha), alpha]), 'RGBA')
    im.alpha_composite(layer)
    return im
