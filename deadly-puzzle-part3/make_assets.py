from pathlib import Path
import sys, math
from PIL import Image, ImageDraw, ImageFont, ImageOps
import numpy as np
P = Path(__file__).resolve().parent
sys.path.insert(0, str(P))
import puzzle_gfx as gfx
import puzzle_rig as rig
import family_rig
import part2_fx as fx
import part3_fx as p3

LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def label(d, xy, text, size=24, color=(232, 241, 245, 255), bold=True):
    d.text(xy, text, font=ImageFont.truetype(LATIN if bold else REG, size), fill=color)


def make_backgrounds():
    out = P / 'backgrounds'
    out.mkdir(exist_ok=True)
    # The same chamber at the climax: family screen, two-button cube and toxic gas.
    choice = gfx.paint_room('blackout').convert('RGBA')
    choice = gfx.radial(choice.convert('RGB'), (710, 1050), 850, (53, 124, 67), .44).convert('RGBA')
    d = ImageDraw.Draw(choice, 'RGBA')
    d.rounded_rectangle((330, 420, 950, 1270), 42, fill=(3, 8, 12, 175),
                        outline=(118, 102, 72, 110), width=8)
    d.rectangle((300, 1340, 1010, 1415), fill=(20, 19, 18, 240))
    choice = gfx.grain(choice.convert('RGB'), 16, 101).convert('RGBA')
    choice.save(out / 'choice-room.png')

    macro = gfx.paint_macro(107).convert('RGBA')
    macro = gfx.radial(macro.convert('RGB'), (530, 900), 790, (123, 36, 37), .30).convert('RGBA')
    macro = gfx.radial(macro.convert('RGB'), (790, 820), 560, (166, 125, 28), .20).convert('RGBA')
    macro.save(out / 'button-macro.png')

    white = p3.white_room()
    white.save(out / 'white-room.png')

    diamond = gfx.radial(white.convert('RGB'), (540, 880), 850, (92, 209, 222), .36).convert('RGBA')
    diamond = gfx.radial(diamond.convert('RGB'), (770, 500), 600, (235, 198, 94), .20).convert('RGBA')
    d = ImageDraw.Draw(diamond, 'RGBA')
    d.rounded_rectangle((85, 300, 610, 1180), 25, fill=(4, 21, 26, 45),
                        outline=(112, 232, 222, 90), width=4)
    diamond = gfx.grain(diamond.convert('RGB'), 9, 117).convert('RGBA')
    diamond.save(out / 'diamond-room.png')


def make_character_sheet():
    im = Image.new('RGBA', (1800, 1640), (15, 23, 32, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 1800, 128), fill=(9, 18, 29, 255))
    label(d, (48, 23), 'THE DEADLY PUZZLE — PART 3 GRAND FINALE', 40)
    label(d, (50, 79), 'Continuity lock • the real family returns after the hologram test', 22,
          (178, 209, 224, 255), False)
    keys = [('ORKO', (37, 145, 246, 255), '#2591F6'),
            ('MOTHER', (64, 206, 126, 255), '#40CE7E'),
            ('BROTHER', (255, 111, 176, 255), '#FF6FB0'),
            ('SAVE FAMILY', (255, 42, 45, 255), '#FF2A2D'),
            ('TAKE GOLD', (255, 201, 60, 255), '#FFC93C'),
            ('DIAMOND KEY', (169, 244, 255, 255), '#A9F4FF')]
    for i, (name, col, hx) in enumerate(keys):
        x = 40 + (i % 3) * 585
        y = 150 + (i // 3) * 92
        d.rounded_rectangle((x, y, x + 555, y + 72), 14, fill=(24, 36, 48, 255))
        d.rounded_rectangle((x + 11, y + 11, x + 62, y + 60), 10, fill=col)
        label(d, (x + 80, y + 10), name, 18)
        label(d, (x + 80, y + 39), hx, 16, (164, 190, 203, 255), False)
    for x in (240, 880, 1450):
        gfx.shadow(im, x, 1205, 170, .34)
    rig.draw_orko(im, 240, 1205, 850, 1.0, mood='focused', gesture='freeze', look=1,
                  tremble=.35, rim=(169, 244, 255, 255))
    family_rig.draw_family(im, 'mother', 880, 1205, 830, 1.0, look=-1, tremble=0)
    family_rig.draw_family(im, 'brother', 1450, 1205, 690, 1.4, look=-1, tremble=0)
    label(d, (105, 1245), 'ORKO — BLUE / UNCHANGED RIG', 20)
    label(d, (700, 1245), 'MOTHER — GREEN / REAL REUNION', 20)
    label(d, (1300, 1245), 'BROTHER — PINK / REAL REUNION', 20)
    d.rounded_rectangle((50, 1320, 1750, 1435), 18, fill=(25, 39, 49, 255),
                        outline=(101, 169, 166, 255), width=3)
    label(d, (90, 1342), 'CALLBACK: LOOK BEHIND YOU', 29, (255, 103, 91, 255))
    label(d, (900, 1342), 'HOLOGRAM: CYAN / REAL: FIXED COLOURS', 26,
          (98, 233, 226, 255))
    label(d, (55, 1480), 'CHOICE: RED = SAVE FAMILY  •  GOLD = TAKE GOLD  •  ORKO PRESSES NEITHER',
          22, (255, 220, 120, 255))
    label(d, (55, 1530), 'Final jewel: one faceted diamond key; no second treasure chamber.',
          20, (181, 209, 221, 255), False)
    label(d, (55, 1575), 'Family is non-graphic: hologram scan lines during the test, safe reunion in white light.',
          18, (158, 188, 202, 255), False)
    im.convert('RGB').save(P / 'character-family-list.png')


def make_background_list():
    files = ['choice-room', 'button-macro', 'white-room', 'diamond-room']
    out = Image.new('RGBA', (1500, 1780), (15, 23, 32, 255))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, 1500, 120), fill=(9, 18, 29, 255))
    label(d, (45, 22), 'THE DEADLY PUZZLE — PART 3 BACKGROUNDS', 38)
    label(d, (46, 76), 'Same chamber • choice macro • white reveal • diamond-key finale', 21,
          (177, 207, 221, 255), False)
    for i, name in enumerate(files):
        src = Image.open(P / 'backgrounds' / f'{name}.png').convert('RGB')
        thumb = ImageOps.fit(src, (680, 720), Image.Resampling.LANCZOS)
        x, y = 45 + (i % 2) * 730, 150 + (i // 2) * 790
        out.alpha_composite(thumb.convert('RGBA'), (x, y))
        d.rectangle((x, y + 720, x + 680, y + 770), fill=(24, 38, 49, 255))
        label(d, (x + 16, y + 731), name.upper(), 23)
    out.convert('RGB').save(P / 'background-list.png')


def make_markdown():
    (P / 'colour-and-background-list.md').write_text(
        '# The Deadly Puzzle — Part 3: approved pre-production lock\n\n'
        '## Confirmed choices\n\n'
        '- Exact supplied Bangla VO is preserved; runtime follows narration and may differ slightly from 45 seconds.\n'
        '- **Red button = SAVE FAMILY. Gold button = TAKE GOLD.** Orko presses neither.\n'
        '- The bound family was a hologram test. The real green mother and pink brother return safely in the white-light reunion.\n'
        '- The faceted **diamond key is the world’s greatest jewel**. No second treasure chamber.\n'
        '- The mastermind message is projected in **Bangla**.\n'
        '- The deduction callback is **LOOK BEHIND YOU**.\n\n'
        '## Character colours\n\n'
        '- **Orko:** blue `#2591F6`, unchanged fixed rig and magnifier.\n'
        '- **Mother:** green `#40CE7E`, long dark hair.\n'
        '- **Younger brother:** pink `#FF6FB0`, short dark hair.\n'
        '- **Save Family:** red `#FF2A2D`. **Take Gold:** gold `#FFC93C`.\n'
        '- **Diamond key:** ice blue `#A9F4FF`. **Hologram:** cyan `#62E9E2`.\n'
        '- **Toxic gas:** green `#60E27D`. **Reveal light:** near-white `#EFFBFF`.\n\n'
        '## Backgrounds\n\n'
        '`choice-room` · `button-macro` · `white-room` · `diamond-room`\n\n'
        'The same chamber geometry and fixed bronze cube continue. New mechanisms are animated props; character artwork is not regenerated per pose.\n', encoding='utf-8')


if __name__ == '__main__':
    make_backgrounds()
    make_character_sheet()
    make_background_list()
    make_markdown()
    print('Part 3 lists and backgrounds created.')
