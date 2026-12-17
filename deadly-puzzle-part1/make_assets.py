from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import puzzle_gfx as gfx
import puzzle_rig as rig
import props

P = Path(__file__).resolve().parent
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def label(d, xy, text, size=24, color=(232, 241, 245, 255), bold=True):
    d.text(xy, text, font=ImageFont.truetype(LATIN if bold else REG, size), fill=color)


def make_character_sheet():
    im = Image.new('RGBA', (1800, 1580), (15, 23, 32, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1800, 128), fill=(9, 18, 29, 255))
    label(d, (48, 23), 'THE DEADLY PUZZLE — CHARACTER COLOUR LOCK', 43)
    label(d, (50, 79), 'One visible character • fixed bright-blue Orko • no villain reveal in Part 1', 22,
          (178, 209, 224, 255), False)
    # Fixed colour keys.
    keys = [('ORKO / HERO', (37, 145, 246, 255), '#2591F6'),
            ('THREAT / RESERVED', (255, 48, 46, 255), '#FF302E'),
            ('CUBE / BRONZE', (105, 82, 47, 255), '#69522F'),
            ('CUBE LIGHT / CYAN', (71, 215, 236, 255), '#47D7EC')]
    for i, (name, col, hx) in enumerate(keys):
        x = 52 + i * 438
        d.rounded_rectangle((x, 156, x + 400, 242), 14, fill=(24, 36, 48, 255))
        d.rounded_rectangle((x + 14, 170, x + 80, 228), 10, fill=col)
        label(d, (x + 98, 170), name, 20)
        label(d, (x + 98, 202), hx, 17, (164, 190, 203, 255), False)
    # Full-body model and prop interaction.
    for x in (210, 710, 1210):
        gfx.shadow(im, x, 1110, 160, .34)
    rig.draw_orko(im, 210, 1110, 850, 1.0, mood='normal', look=0,
                  rim=(112, 196, 232, 255))
    rig.draw_orko(im, 710, 1110, 850, 1.35, mood='focused', gesture='inspect', look=1,
                  rim=(112, 211, 235, 255))
    info = rig.draw_orko(im, 1210, 1110, 850, 1.7, mood='confident', gesture='dial', look=1,
                         rim=(126, 208, 238, 255))
    rig.magnifier(im, info['hands'][1], info['scale'], -35)
    label(d, (76, 1150), 'NEUTRAL / BLINK + BREATH', 20)
    label(d, (564, 1150), 'FIXED MAGNIFIER + SHORT HAIR', 20)
    label(d, (1070, 1150), 'DIAL-REACH POSE', 20)
    # Face states, using exactly the same head and hair.
    label(d, (50, 1225), 'FACE STATES — same blue head, white eyes, dark swept hair and proportions', 24)
    states = [('NORMAL', 'normal', 0), ('FOCUSED', 'focused', 0), ('CONFIDENT', 'confident', 0),
              ('SHOCKED', 'shocked', 0), ('SCARED', 'scared', 0), ('BLINK', 'normal', 2)]
    for col, (name, mood, eyes) in enumerate(states):
        cell = Image.new('RGBA', (1000, 1000), (24, 36, 48, 255))
        info = rig.draw_orko(cell, 500, 950, 1000, 1.0, mood=mood, eyes=eyes,
                             rim=(119, 207, 237, 255))
        hx, hy = info['head']
        icon = cell.crop((round(hx - 125), round(hy - 150), round(hx + 125), round(hy + 130)))
        icon = icon.resize((220, 220), Image.Resampling.LANCZOS)
        x = 55 + col * 288
        im.alpha_composite(icon, (x, 1270))
        label(d, (x + 42, 1500), name, 17, (195, 218, 229, 255))
    d.line((48, 1544, 1752, 1544), fill=(77, 102, 116, 255), width=2)
    label(d, (50, 1552), 'Identity lock: no extra visible characters, no colour change, no outfit or face swap.', 18,
          (166, 194, 207, 255), False)
    im.convert('RGB').save(P / 'character-colour-list.png')


def make_background_list():
    files = ['room-cyan', 'mechanism-macro', 'room-red', 'room-blackout']
    out = Image.new('RGBA', (1500, 1780), (15, 23, 32, 255))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, 1500, 120), fill=(9, 18, 29, 255))
    label(d, (45, 22), 'THE DEADLY PUZZLE — BACKGROUND LIST', 40)
    label(d, (46, 76), 'Hand-painted cinematic plates • same room geometry • clear acting stage', 21,
          (177, 207, 221, 255), False)
    tw, th = 680, 720
    for i, name in enumerate(files):
        src = Image.open(P / 'backgrounds' / f'{name}.png').convert('RGB')
        thumb = ImageOps.fit(src, (tw, th), Image.Resampling.LANCZOS)
        x, y = 45 + (i % 2) * 730, 150 + (i // 2) * 790
        out.alpha_composite(thumb.convert('RGBA'), (x, y))
        d.rectangle((x, y + th, x + tw, y + th + 50), fill=(24, 38, 49, 255))
        label(d, (x + 16, y + th + 11), name.upper(), 23)
    out.convert('RGB').save(P / 'background-list.png')


def make_markdown():
    (P / 'colour-and-background-list.md').write_text(
        '# The Deadly Puzzle — Part 1: colour and background lock\n\n'
        '## Character colour list\n\n'
        '- **Orko / hero:** bright blue **#2591F6**, white expressive eyes, fixed short dark swept hair, '
        'fixed magnifier. No outfit or face swap.\n'
        '- **Threat:** red **#FF302E**, reserved for light/timer only. No villain is visible in Part 1.\n'
        '- **Time-lock cube:** aged bronze **#69522F**, cyan **#47D7EC** symbols, three physical dials.\n'
        '- No other characters.\n\n'
        '## Background list\n\n'
        '1. `room-cyan` — hook and setup; one cyan practical light from the cube.\n'
        '2. `mechanism-macro` — matching close-up insert of the same chamber and table.\n'
        '3. `room-red` — same chamber geometry under the red alarm.\n'
        '4. `room-blackout` — lights out; faint red cube glow and Orko’s close-up stage.\n\n'
        'All plates are painted before animation, retain a clear central/lower-third acting area and '
        'remain unchanged within each scene.\n', encoding='utf-8')


if __name__ == '__main__':
    gfx.make_backgrounds()
    make_character_sheet()
    make_background_list()
    make_markdown()
    print('Character colour list and background list created.')
