from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def contact(video, times, filename, title, subtitle, cols=3, cell=(360, 640)):
    folder = Path('/tmp') / (Path(filename).stem + '-frames')
    folder.mkdir(exist_ok=True)
    for f in folder.glob('*.png'):
        f.unlink()
    idx = [round(t * 24) for t in times]
    expr = '+'.join(f'eq(n\\,{n})' for n in idx)
    subprocess.run([FF, '-y', '-v', 'error', '-i', str(video), '-vf',
                    f"select='{expr}',scale={cell[0]}:{cell[1]}", '-fps_mode', 'vfr',
                    str(folder / 'f-%02d.png')], check=True)
    files = sorted(folder.glob('f-*.png'))
    assert len(files) == len(times), (len(files), len(times))
    rows = (len(times) + cols - 1) // cols
    out = Image.new('RGB', (cols * cell[0], 100 + rows * cell[1]), (17, 24, 33))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, out.width, 100), fill=(20, 32, 44))
    d.text((25, 16), title, font=ImageFont.truetype(BOLD, 30), fill='white')
    d.text((25, 60), subtitle, font=ImageFont.truetype(BOLD, 19), fill=(199, 217, 222))
    for i, (f, t) in enumerate(zip(files, times)):
        x, y = (i % cols) * cell[0], 100 + (i // cols) * cell[1]
        out.paste(Image.open(f).convert('RGB'), (x, y))
        d.rectangle((x + 8, y + 8, x + 105, y + 43), fill=(5, 11, 20))
        d.text((x + 16, y + 14), f'{t:05.2f}s', font=ImageFont.truetype(BOLD, 18), fill='white')
    out.save(P / filename)


contact(ROOT / 'tania-stickman-acting-test.mp4',
        [.2, .7, 1.3, 2.1, 2.2, 3.2, 4.2, 4.8, 5.3, 6.0, 7.5, 7.9],
        'acting-test-contact.png', 'MOTION TEST — ENCODED FRAMES',
        'Walk • planted feet • blink • listener reaction • gesture • lip sync')
contact(ROOT / 'tania-stickman-2am-1080x1920.mp4',
        [.2, 3.3, 10.2, 18.0, 21.5, 22.3, 24.7, 26.0, 29.0, 34.0, 35.7, 38.5, 43.0, 47.0],
        'film-contact.png', 'FULL FILM — SHOT CONTACT SHEET',
        'Same black rig and fixed accents throughout • hand-painted cinematic plates')

# Tight walking evidence makes knee direction, heel/toe contact and alternating
# swing readable instead of hiding the legs in a full-body vertical thumbnail.
folder = Path('/tmp/stickman-walk-frames')
folder.mkdir(exist_ok=True)
for f in folder.glob('*.png'):
    f.unlink()
times = [.35, .48, .61, .74, .87, 1.00, 1.13, 1.26, 1.39, 1.52, 1.65, 1.78]
idx = [round(t * 24) for t in times]
expr = '+'.join(f'eq(n\\,{n})' for n in idx)
subprocess.run([FF, '-y', '-v', 'error', '-i', str(ROOT / 'tania-stickman-acting-test.mp4'),
                '-vf', f"select='{expr}',crop=620:650:410:1220", '-fps_mode', 'vfr',
                str(folder / 'f-%02d.png')], check=True)
files = sorted(folder.glob('f-*.png'))
assert len(files) == len(times), (len(files), len(times))
out = Image.new('RGB', (4 * 420, 100 + 3 * 470), (17, 24, 33))
d = ImageDraw.Draw(out)
d.rectangle((0, 0, out.width, 100), fill=(20, 32, 44))
d.text((25, 16), 'WALK CYCLE — LEG DETAIL', font=ImageFont.truetype(BOLD, 30), fill='white')
d.text((25, 60), 'Forward-bending knees • alternating steps • planted stance • heel-to-toe roll',
       font=ImageFont.truetype(BOLD, 19), fill=(199, 217, 222))
for i, (f, t) in enumerate(zip(files, times)):
    x, y = (i % 4) * 420, 100 + (i // 4) * 470
    out.paste(Image.open(f).convert('RGB').resize((420, 439), Image.Resampling.LANCZOS), (x, y))
    d.rectangle((x + 8, y + 8, x + 105, y + 43), fill=(5, 11, 20))
    d.text((x + 16, y + 14), f'{t:05.2f}s', font=ImageFont.truetype(BOLD, 18), fill='white')
out.save(P / 'walking-contact.png')
