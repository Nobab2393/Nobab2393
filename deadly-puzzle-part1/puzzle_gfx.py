"""Hand-painted cinematic plates, atmosphere and Bangla typography.

The room layout is painted once and only its lighting changes at the scripted
alarm/blackout beats. No character artwork or photographic assets are used.
"""
from pathlib import Path
from functools import lru_cache
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import freetype
import uharfbuzz as hb

P = Path(__file__).resolve().parent
ROOT = P.parent
W, H = 1080, 1920
FONT = ROOT / '303-cinematic-part1/HindSiliguri-Regular.ttf'
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
HBF = hb.Face(FONT.read_bytes())
BG = {}


def gradient(w, h, top, bottom):
    a = np.zeros((h, w, 3), dtype=np.uint8)
    for i in range(3):
        a[:, :, i] = np.linspace(top[i], bottom[i], h, dtype=np.uint8)[:, None]
    return Image.fromarray(a, 'RGB')


def radial(im, center, radius, color, strength=1.0):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    q = np.sqrt((xx - center[0]) ** 2 + (yy - center[1]) ** 2) / radius
    a = np.clip(1 - q, 0, 1) ** 2 * strength
    base = np.array(im.convert('RGB'), dtype=np.float32)
    col = np.array(color, dtype=np.float32)
    base = base * (1 - a[:, :, None]) + col * a[:, :, None]
    return Image.fromarray(np.uint8(np.clip(base, 0, 255)), 'RGB')


def grain(im, amount=9, seed=1):
    rng = np.random.default_rng(seed)
    small = rng.integers(0, amount + 1, (240, 135, 1), dtype=np.uint8)
    noise = Image.fromarray(small[:, :, 0], 'L').resize(im.size, Image.Resampling.BILINEAR)
    n = np.array(noise, dtype=np.int16)
    a = np.array(im.convert('RGB'), dtype=np.int16)
    a = np.clip(a + n[:, :, None] - amount // 2, 0, 255).astype(np.uint8)
    return Image.fromarray(a, 'RGB')


def paint_room(mode='cyan', seed=12):
    """Paint one consistent abandoned puzzle chamber."""
    wall = gradient(W, 1420, (6, 13, 24), (18, 29, 35))
    im = Image.new('RGB', (W, H), (7, 10, 15))
    im.paste(wall, (0, 0))
    d = ImageDraw.Draw(im, 'RGBA')
    # Broad, rough masonry brushwork rather than clean vector rectangles.
    rng = np.random.default_rng(seed)
    for row, y in enumerate(range(220, 1370, 142)):
        d.line((0, y, W, y + rng.integers(-9, 10)), fill=(83, 104, 110, 28), width=4)
        offset = 0 if row % 2 else 160
        for x in range(offset, W, 320):
            d.line((x, y, x - 22, y + 142), fill=(70, 90, 98, 22), width=3)
    for _ in range(45):
        x, y = int(rng.integers(0, W)), int(rng.integers(180, 1300))
        pts = [(x, y)]
        for j in range(4):
            x += int(rng.integers(-42, 43)); y += int(rng.integers(18, 70))
            pts.append((x, y))
        d.line(pts, fill=(2, 7, 12, 70), width=int(rng.integers(2, 7)), joint='curve')
    # Deep side alcoves and shelves establish parallax planes.
    d.rounded_rectangle((-100, 340, 210, 1320), 85, fill=(2, 6, 12, 175))
    d.polygon([(0, 285), (177, 390), (177, 1325), (0, 1230)], fill=(3, 8, 14, 120))
    for y in (590, 845, 1100):
        d.rectangle((35, y, 232, y + 26), fill=(37, 35, 32, 150))
        for x in (64, 116, 171):
            d.polygon([(x, y), (x + 30, y - 10), (x + 25, y - 100), (x - 4, y - 82)],
                      fill=(16, 24, 28, 180))
    d.polygon([(900, 250), (1120, 190), (1120, 1370), (860, 1280)], fill=(2, 5, 10, 150))
    # Floor, clean ground line and perspective seams.
    floor = gradient(W, H - 1320, (19, 26, 29), (4, 7, 11))
    im.paste(floor, (0, 1320))
    d = ImageDraw.Draw(im, 'RGBA')
    d.line((0, 1335, W, 1335), fill=(90, 116, 119, 65), width=5)
    for x in range(-400, 1601, 240):
        d.line((540, 1335, x, 1920), fill=(78, 95, 98, 35), width=3)
    for y in range(1450, 1921, 125):
        d.line((0, y, W, y), fill=(62, 78, 80, 28), width=3)
    # Heavy central table, leaving the left/centre acting lane clear.
    d.polygon([(390, 1150), (890, 1150), (985, 1245), (285, 1245)], fill=(12, 12, 14, 245))
    d.polygon([(390, 1150), (890, 1150), (858, 1186), (350, 1186)], fill=(76, 61, 42, 150))
    d.line((390, 1150, 890, 1150), fill=(154, 133, 92, 95), width=7)
    for x in (350, 865):
        d.polygon([(x, 1220), (x + 75, 1220), (x + 106, 1810), (x + 36, 1810)], fill=(6, 8, 11, 245))
        d.line((x + 10, 1240, x + 48, 1790), fill=(80, 75, 61, 45), width=8)
    # Soft painted shadows and atmospheric depth.
    shade = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.ellipse((-330, 50, 560, 1710), fill=(0, 0, 0, 92))
    sd.ellipse((840, 160, 1430, 1790), fill=(0, 0, 0, 130))
    shade = shade.filter(ImageFilter.GaussianBlur(75))
    im = Image.alpha_composite(im.convert('RGBA'), shade).convert('RGB')
    if mode == 'cyan':
        im = radial(im, (655, 1060), 720, (28, 126, 158), .48)
        im = radial(im, (655, 1030), 310, (89, 208, 225), .28)
    elif mode == 'red':
        im = radial(im, (655, 1060), 760, (146, 20, 28), .56)
        im = radial(im, (655, 1010), 340, (255, 55, 44), .28)
    else:
        im = radial(im, (655, 1080), 490, (84, 7, 15), .36)
        im = Image.fromarray((np.array(im, dtype=np.float32) * .43).astype(np.uint8))
    return grain(im, 12 if mode != 'blackout' else 17, seed + (0 if mode == 'cyan' else 3))


def paint_macro(seed=29):
    """A detail insert of the same bronze mechanisms and stone chamber."""
    im = gradient(W, H, (8, 16, 23), (5, 8, 12))
    d = ImageDraw.Draw(im, 'RGBA')
    rng = np.random.default_rng(seed)
    for _ in range(75):
        x, y = int(rng.integers(-150, W + 150)), int(rng.integers(100, 1400))
        r = int(rng.integers(30, 180))
        d.ellipse((x - r, y - r, x + r, y + r), fill=(47, 74, 80, int(rng.integers(5, 18))))
    # Out-of-focus table plane and a single cyan practical-light reflection.
    d.polygon([(0, 1350), (1080, 1190), (1080, 1920), (0, 1920)], fill=(14, 14, 15, 230))
    d.line((0, 1350, 1080, 1190), fill=(149, 126, 77, 75), width=16)
    im = radial(im, (650, 970), 780, (32, 142, 164), .35)
    im = grain(im.filter(ImageFilter.GaussianBlur(.55)), 14, seed)
    return im


def make_backgrounds():
    (P / 'backgrounds').mkdir(exist_ok=True)
    for name, mode in [('room-cyan', 'cyan'), ('room-red', 'red'), ('room-blackout', 'blackout')]:
        im = paint_room(mode)
        im.save(P / 'backgrounds' / f'{name}.png')
    paint_macro().save(P / 'backgrounds' / 'mechanism-macro.png')


def background(name):
    if not BG:
        for p in (P / 'backgrounds').glob('*.png'):
            BG[p.stem] = Image.open(p).convert('RGBA')
    return BG[name].copy()


def camera(im, zoom=1.0, px=0, py=0):
    if abs(zoom - 1) < .0001 and abs(px) < .01 and abs(py) < .01:
        return im
    cw, ch = round(W / zoom), round(H / zoom)
    x = max(0, min(W - cw, round((W - cw) / 2 + px)))
    y = max(0, min(H - ch, round((H - ch) / 2 + py)))
    return im.crop((x, y, x + cw, y + ch)).resize((W, H), Image.Resampling.BILINEAR)


@lru_cache(maxsize=8)
def vignette_layer(strength=42):
    yy, xx = np.mgrid[0:H, 0:W]
    q = np.sqrt(((xx - W / 2) / (W * .66)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
    a = np.clip((q - .40) * strength, 0, 150).astype(np.uint8)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.putalpha(Image.fromarray(a, 'L'))
    return out


@lru_cache(maxsize=8)
def grain_tile(seed=4):
    rng = np.random.default_rng(seed)
    a = rng.integers(0, 255, (180, 180), dtype=np.uint8)
    tile = Image.new('RGBA', (180, 180), (255, 255, 255, 0))
    tile.putalpha(Image.fromarray(a, 'L').point(lambda p: 10 if p > 127 else 5))
    return tile


def atmosphere(im, t, seed=0, mode='cyan', fog=True):
    """Moving fog, dust and grain; the underlying painted plate never moves."""
    if fog:
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        color = (151, 190, 201, 18) if mode == 'cyan' else ((220, 100, 94, 18) if mode == 'red' else (111, 112, 124, 12))
        for i in range(4):
            yy = 760 + i * 245 + math.sin(t * .21 + i * 1.7) * 80
            xx = -300 + ((t * (17 + i * 4) + i * 350) % 1500)
            d.ellipse((xx, yy, xx + 760, yy + 220), fill=color)
        layer = layer.filter(ImageFilter.GaussianBlur(48))
        im.alpha_composite(layer)
    # Sparse dust in the box's practical light.
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(seed + 40)
    for i in range(34):
        x = (rng.uniform(70, 1010) + math.sin(t * .31 + i) * 18) % W
        y = (rng.uniform(220, 1630) - t * (4 + i % 7)) % 1650 + 80
        r = 1 + (i % 3 == 0)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(190, 225, 226, 50 + i % 55))
    tile = grain_tile(seed)
    ox, oy = int(t * 24) % 180, int(t * 37) % 180
    for y in range(-180, H, 180):
        for x in range(-180, W, 180):
            im.alpha_composite(tile, (x + ox, y + oy))
    im.alpha_composite(vignette_layer(42))
    return im


def shadow(im, x, ground, width, opacity=.45):
    d = ImageDraw.Draw(im, 'RGBA')
    d.ellipse((x - width, ground - 22, x + width, ground + 25), fill=(0, 0, 0, round(255 * opacity)))
    d.ellipse((x - width * .55, ground - 12, x + width * .55, ground + 15),
              fill=(0, 0, 0, round(255 * min(.7, opacity + .15))))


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
    im = Image.new('RGBA', (3200, 240))
    x, y = 20 * 64, 155 * 64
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


def text(im, s, x, y, size=46, color=(255, 255, 255, 255), center=False, outline=0):
    p = bn(s, size, color)
    if center:
        x -= p.width / 2
    if outline:
        a = p.getchannel('A').filter(ImageFilter.MaxFilter(outline * 2 + 1))
        b = Image.new('RGBA', p.size, (0, 0, 0, 255))
        b.putalpha(a)
        im.alpha_composite(b, (round(x), round(y)))
    im.alpha_composite(p, (round(x), round(y)))
    return p


def latin(im, s, x, y, size=42, color=(255, 255, 255, 255), center=False):
    font = ImageFont.truetype(LATIN, size)
    d = ImageDraw.Draw(im)
    if center:
        box = d.textbbox((0, 0), s, font=font)
        x -= (box[2] - box[0]) / 2
    d.text((x, y), s, font=font, fill=color, stroke_width=2, stroke_fill=(0, 0, 0, 255))


YELLOW = (255, 220, 68, 255)
RED = (255, 77, 76, 255)
KEYS = ('বাক্স', 'গুপ্তধন', 'মৃত্যু', 'অর্ক', '৩০০', '৩টি', 'ধাঁধা', 'টাইমার', '৬০', 'ভুল', 'پیছনে', 'পেছনে', 'Part 2')


def caption_image(s, size=48, max_width=980):
    words = s.split()
    rows, row, width = [], [], 0
    for word in words:
        col = RED if any(k in word for k in ('মৃত্যু', 'ভুল', '৬০')) else (YELLOW if any(k in word for k in KEYS) else (255, 255, 255, 255))
        p = bn(word, size, col)
        gap = 12 if row else 0
        if row and width + gap + p.width > max_width:
            rows.append(row); row = []; width = 0; gap = 0
        row.append((p, col)); width += gap + p.width
    if row:
        rows.append(row)
    heights = [max(p.height for p, _ in r) for r in rows]
    out = Image.new('RGBA', (W, sum(heights) + 22 * (len(rows) - 1) + 24))
    y = 12
    for r, h in zip(rows, heights):
        rw = sum(p.width for p, _ in r) + 12 * (len(r) - 1)
        x = (W - rw) // 2
        for p, col in r:
            alpha = p.getchannel('A')
            outline = Image.new('RGBA', p.size, (0, 0, 0, 255))
            outline.putalpha(alpha.filter(ImageFilter.MaxFilter(11)))
            ink = Image.new('RGBA', p.size, col)
            ink.putalpha(alpha.filter(ImageFilter.MaxFilter(3)))
            out.alpha_composite(outline, (x, y)); out.alpha_composite(ink, (x, y))
            x += p.width + 12
        y += h + 22
    return out


def split_cue(cue, size=48, max_width=980):
    words = cue['text'].split()
    lines, current = [], []
    for word in words:
        trial = ' '.join(current + [word])
        if current and bn(trial, size).width > max_width:
            lines.append(' '.join(current)); current = [word]
        else:
            current.append(word)
    if current:
        lines.append(' '.join(current))
    if len(lines) <= 1:
        return [cue]
    total = sum(max(1, len(x)) for x in lines)
    out, start = [], cue['start']
    duration = cue['end'] - cue['start']
    for i, line in enumerate(lines):
        end = cue['end'] if i == len(lines) - 1 else start + duration * max(1, len(line)) / total
        out.append({'start': start, 'end': end, 'text': line})
        start = end
    return out


if __name__ == '__main__':
    make_backgrounds()
    print('Painted puzzle-room backgrounds.')