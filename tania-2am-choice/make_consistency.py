"""Encoded-master evidence that each lead keeps one registered character model."""
from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
import art_rig

P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def decode_frames(times, folder):
    folder = Path(folder)
    folder.mkdir(exist_ok=True)
    for old in folder.glob('*.png'):
        old.unlink()
    indices = [round(t * 24) for t in times]
    expr = '+'.join(f'eq(n\\,{n})' for n in indices)
    subprocess.run([FF, '-y', '-v', 'error', '-i', str(ROOT / 'tania-2am-choice-1080x1920.mp4'),
                    '-vf', f"select='{expr}',scale=540:960", '-fps_mode', 'vfr',
                    str(folder / 'frame-%02d.png')], check=True)
    files = sorted(folder.glob('frame-*.png'))
    assert len(files) == len(times), (len(files), len(times))
    return files


def shot_sheet(name, times, filename):
    files = decode_frames(times, Path('/tmp') / f'{name}-consistency-frames')
    rows = (len(times) + 1) // 2
    out = Image.new('RGBA', (1080, 104 + rows * 960 + 80), (18, 25, 35, 255))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, 1080, 104), fill=(24, 39, 53, 255))
    title = 'TANIA — SAME CHARACTER IN EVERY SHOT' if name == 'tania' else 'MEEM — SAME CHARACTER IN EVERY SHOT'
    d.text((34, 20), title, font=ImageFont.truetype(BOLD, 35), fill='white')
    d.text((34, 65), 'Fixed face • body • hair • outfit • colours | encoded film frames',
           font=ImageFont.truetype(REG, 21), fill=(205, 220, 224, 255))
    for i, (path, t) in enumerate(zip(files, times)):
        im = Image.open(path).convert('RGB')
        x, y = (i % 2) * 540, 104 + (i // 2) * 960
        out.alpha_composite(im.convert('RGBA'), (x, y))
        d = ImageDraw.Draw(out)
        d.rounded_rectangle((x + 12, y + 12, x + 260, y + 56), 9, fill=(7, 14, 24, 225))
        d.text((x + 25, y + 22), f'{name.upper()}  {t:05.2f}s', font=ImageFont.truetype(BOLD, 22), fill='white')
    y = out.height - 80
    d.rectangle((0, y, 1080, out.height), fill=(24, 39, 53, 255))
    d.text((28, y + 21), 'One locked base per character • no generated pose-image swaps',
           font=ImageFont.truetype(BOLD, 24), fill=(255, 231, 146, 255))
    out.convert('RGB').save(P / filename)


shot_sheet('tania', [0.42, 5.0, 10.21, 18.0, 22.42, 26.0, 34.0, 38.0], 'tania-consistency.png')
shot_sheet('meem', [25.60, 29.0, 31.50, 35.60, 36.10, 36.70], 'meem-consistency.png')

# Neutral-background identity strip: registration and silhouette can be compared
# without scene lighting, camera scale or background detail hiding model changes.
out = Image.new('RGBA', (1800, 1430), (235, 232, 222, 255))
d = ImageDraw.Draw(out)
d.rectangle((0, 0, 1800, 112), fill=(24, 39, 53, 255))
d.text((42, 20), 'IDENTITY LOCK — SAME BASE, ACTING LAYERS ONLY', font=ImageFont.truetype(BOLD, 42), fill='white')
d.text((42, 70), 'Fixed foot line, centre, body proportions, face, hair, outfit and colours',
       font=ImageFont.truetype(REG, 23), fill=(205, 220, 224, 255))
states = [('NORMAL', 'normal', 'rest'), ('HAPPY', 'happy', 'rest'), ('ANGRY', 'angry', 'freeze'),
          ('SAD', 'sad', 'drop'), ('SHOCKED', 'shocked', 'freeze'), ('THINKING', 'thinking', 'thinking')]
for row, name in enumerate(('tania', 'meem')):
    y = 135 + row * 640
    d.text((35, y + 245), name.upper(), font=ImageFont.truetype(BOLD, 28), fill=(30, 45, 55, 255))
    for col, (label, expression, gesture) in enumerate(states):
        art = art_rig.assemble(name, 'base', expression, 0, 0, gesture, 0)
        art = art_rig.premul_resize(art, (round(art.width * 560 / art.height), 560))
        x = 180 + col * 275
        out.alpha_composite(art, (round(x - art.width / 2), y + 40))
        d.line((x - 110, y + 600, x + 110, y + 600), fill=(145, 143, 135, 255), width=2)
        d.text((x - 73, y + 608), label, font=ImageFont.truetype(BOLD, 18), fill=(42, 52, 58, 255))
out.convert('RGB').save(P / 'identity-lock.png')
