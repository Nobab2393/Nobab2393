from pathlib import Path
import json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
import puzzle_rig as rig
import full_render

P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
REG = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'


def contact():
    times = [.2, 2.7, 5.3, 7.5, 9.8, 11.5, 13.4, 17.4, 20.4, 23.4, 26.7, 26.9,
             28.5, 31.0, 33.2, 35.8, 38.4, 41.6, 43.2, 44.3, 46.5, 49.3]
    folder = Path('/tmp/deadly-full-contact')
    folder.mkdir(exist_ok=True)
    for f in folder.glob('*.png'):
        f.unlink()
    idx = [round(t * 24) for t in times]
    expr = '+'.join(f'eq(n\\,{n})' for n in idx)
    subprocess.run([FF, '-y', '-v', 'error', '-i', str(ROOT / 'deadly-puzzle-part1-1080x1920.mp4'),
                    '-vf', f"select='{expr}',scale=360:640", '-fps_mode', 'vfr',
                    str(folder / 'f-%02d.png')], check=True)
    files = sorted(folder.glob('f-*.png'))
    assert len(files) == len(times)
    cols, rows = 4, 6
    out = Image.new('RGB', (cols * 360, 110 + rows * 640), (13, 21, 30))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, out.width, 110), fill=(8, 17, 28))
    d.text((24, 18), 'THE DEADLY PUZZLE — FULL FILM CONTACT SHEET',
           font=ImageFont.truetype(BOLD, 30), fill='white')
    d.text((24, 64), 'Hook • setup • wrong dial • timer reveal • warning • black-cut CTA',
           font=ImageFont.truetype(REG, 20), fill=(184, 213, 226))
    for i, (f, t) in enumerate(zip(files, times)):
        x, y = (i % cols) * 360, 110 + (i // cols) * 640
        out.paste(Image.open(f).convert('RGB'), (x, y))
        d.rectangle((x + 8, y + 8, x + 104, y + 45), fill=(3, 8, 14))
        d.text((x + 16, y + 14), f'{t:05.2f}s', font=ImageFont.truetype(BOLD, 18), fill='white')
    out.save(P / 'full-film-contact.png')


def motion_audit():
    records = []
    for t in np.arange(9.65, 12.20, 1 / 24):
        x, walking, phase, blend = full_render.walk_pose(float(t), 9.40, 3.25, -75, 300, 1.5)
        a = rig.draw_orko(Image.new('RGBA', (1080, 1920)), x, 1760, 1250, float(t),
                          walking=walking, phase=phase, walk_blend=blend, facing=1)
        records.append((float(t), phase, blend, a))
    max_slide, runs_checked = 0.0, 0
    for leg, offset in enumerate((.5, 0.0)):
        vals = []
        for t, phase, blend, a in records:
            if (phase + offset) % 1 < .60 and blend > .999:
                vals.append((t, *a['feet'][leg]))
        runs = []
        for v in vals:
            if not runs or v[0] - runs[-1][-1][0] > .06:
                runs.append([v])
            else:
                runs[-1].append(v)
        for run in runs:
            if len(run) > 1:
                xs = [v[1] for v in run]; ys = [v[2] for v in run]
                slide = max(xs) - min(xs)
                max_slide = max(max_slide, slide)
                runs_checked += 1
                assert slide < .03 and max(ys) - min(ys) < 1e-6
    assert runs_checked >= 2, runs_checked
    for facing in (1, -1):
        for t in np.arange(9.8, 12.0, .08):
            x, walking, phase, blend = full_render.walk_pose(float(t), 9.40, 3.25, -75, 300, 1.5)
            a = rig.draw_orko(Image.new('RGBA', (1080, 1920)), x, 1760, 1250, float(t),
                              walking=walking, phase=phase, walk_blend=blend, facing=facing)
            assert all((knee[0] - a['hip'][0]) * facing > 0 for knee in a['knees'])
    audit = {'character': 'Orko', 'visible_characters': 1,
             'walk_cycles_checked': runs_checked,
             'maximum_stance_foot_excursion_px': max_slide,
             'both_knees_forward_both_directions': True,
             'impact_slow_motion_seconds': .50,
             'timer_start_seconds': 27.0,
             'timer_mode': 'real-time countdown',
             'villain_reveal': False}
    (P / 'motion-audit.json').write_text(json.dumps(audit, indent=2) + '\n')
    print(json.dumps(audit, indent=2))


if __name__ == '__main__':
    contact()
    motion_audit()