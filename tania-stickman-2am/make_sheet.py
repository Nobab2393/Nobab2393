from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import rig
P = Path(__file__).resolve().parent
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BG = (233, 231, 222, 255)
INK = (25, 34, 43, 255)


def label(d, xy, text, size=20, color=INK, bold=True):
    d.text(xy, text, font=ImageFont.truetype(BOLD if bold else REG, size), fill=color)


def head_icon(name, expression, eyes=0, viseme=0, gesture='rest'):
    cell = Image.new('RGBA', (1000, 1000), (218, 217, 209, 255))
    info = rig.draw_character(cell, name, 500, 950, 1000, 1.0, expression=expression,
                              eyes=eyes, viseme=viseme, gesture=gesture, look=0,
                              rim=(135, 196, 211, 255))
    hx, hy = info['head']
    crop = cell.crop((round(hx - 120), round(hy - 130), round(hx + 120), round(hy + 120)))
    return crop.resize((220, 220), Image.Resampling.LANCZOS)


im = Image.new('RGBA', (1800, 1480), BG)
d = ImageDraw.Draw(im)
d.rectangle((0, 0, 1800, 116), fill=(20, 31, 42, 255))
label(d, (50, 22), 'TANIA — 2 AM CHOICE | CINEMATIC STICKMAN', 43, 'white')
label(d, (52, 73), 'Thin black bodies • large white eyes • fixed hair styles and accents', 22, (197, 215, 220))
entries = [('tania', 'TANIA', 'Blue ribbon • long hair'), ('meem', 'MEEM', 'Pink ribbon + braid • long hair'),
           ('husband', 'HUSBAND', 'Orange cap • short hair'), ('father', 'FATHER', 'Grey hair + beard')]
for i, (name, title, desc) in enumerate(entries):
    x = 220 + i * 455
    rig.shadow(im, x, 900, 650, .20)
    rig.draw_character(im, name, x, 900, 650, 1.0, expression='normal', rim=(120, 175, 190, 255))
    label(d, (x - 160, 935), title, 25)
    label(d, (x - 160, 973), desc, 18, (69, 77, 82), False)
label(d, (52, 1020), 'FACE STATES — same head, eyes, proportions and accent; only expression layers change', 23)
states = [('NORMAL', 'normal', 0, 0), ('HAPPY', 'happy', 0, 0), ('ANGRY', 'angry', 0, 0),
          ('SAD', 'sad', 0, 0), ('SHOCKED', 'shocked', 0, 0), ('THINKING', 'thinking', 0, 1)]
for row, name in enumerate(('tania', 'meem')):
    y = 1070 + row * 200
    label(d, (50, y + 72), name.upper(), 24)
    for col, (text, expression, eyes, viseme) in enumerate(states):
        icon = head_icon(name, expression, eyes, viseme)
        x = 220 + col * 255
        im.alpha_composite(icon, (x, y))
        label(d, (x + 39, y + 220 - 18), text, 16, (56, 63, 67))
d.line((50, 1450, 1750, 1450), fill=(127, 130, 125, 255), width=2)
label(d, (52, 1457), 'Identity lock: black body / big white eyes / fixed accent / fixed proportions in every scene', 18, (66, 73, 78), False)
im.convert('RGB').save(P / 'character-sheet.png')

# Required background list, before animation.
files = ['bedroom', 'corridor', 'meem-room', 'father-room', 'choice-room']
thumb_w, thumb_h = 430, 764
out = Image.new('RGBA', (1500, 1780), (22, 29, 38, 255))
d = ImageDraw.Draw(out)
label(d, (45, 25), 'BACKGROUND LIST — hand-painted cinematic plates', 38, 'white')
label(d, (45, 76), 'Generated before animation • unchanged within each shot • clear centre/lower-third stage', 21, (196, 213, 219))
for i, name in enumerate(files):
    src = Image.open(P / 'backgrounds' / f'{name}.png').convert('RGB')
    thumb = ImageOps.fit(src, (thumb_w, thumb_h), Image.Resampling.LANCZOS)
    x = 45 + (i % 3) * 490
    y = 135 + (i // 3) * 810
    out.alpha_composite(thumb.convert('RGBA'), (x, y))
    d.rectangle((x, y + thumb_h, x + thumb_w, y + thumb_h + 42), fill=(28, 40, 52, 255))
    label(d, (x + 12, y + thumb_h + 8), name.upper(), 21, 'white')
out.convert('RGB').save(P / 'background-list.png')
