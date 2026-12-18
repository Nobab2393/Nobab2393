"""Decode Part 3, verify the blackout and motion, and build review assets."""
from pathlib import Path
import json, re, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

P = Path(__file__).resolve().parent
ROOT = P.parent
VIDEO = ROOT/'deadly-puzzle-part3-1080x1920.mp4'
FF = imageio_ffmpeg.get_ffmpeg_exe()
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
T = json.loads((P/'timing.json').read_text())
points = [1.0, 3.8, 6.8, 9.2, 12.3, 15.1, 17.9, 20.6, 22.5, 24.6,
          (T['zero_time']+T['white_time'])/2, T['white_time']+.45,
          29.8, 32.5, 35.7, 38.2, 41.0, 44.3]
want = {round(t*24): t for t in points}
saved, black_means, motion = {}, [], []
reader = imageio_ffmpeg.read_frames(str(VIDEO))
meta = next(reader)
prev = None
count = 0
for i, data in enumerate(reader):
    im = Image.frombytes('RGB', meta['size'], data)
    small = np.asarray(im.resize((64, 114), Image.Resampling.BILINEAR), dtype=np.int16)
    if prev is not None: motion.append(float(np.abs(small-prev).mean()))
    prev = small
    t = i/24
    if T['zero_time'] <= t < T['white_time']:
        black_means.append(float(np.asarray(im, dtype=np.float32).mean()))
    if i in want: saved[want[i]] = im.copy()
    count += 1
assert count == 1080, count
assert meta['size'] == (1080, 1920), meta
assert abs(meta['fps']-24) < .01, meta
assert abs(meta['duration']-45) < .05, meta
assert len(saved) == len(points), (len(saved), len(points))
assert black_means and max(black_means) < .01, black_means[:5]

# Actual decoded-frame contact sheet, including the one-second blackout.
tw, th, lh = 270, 480, 32
sheet = Image.new('RGB', (tw*6, (th+lh)*3), (13, 20, 28))
d = ImageDraw.Draw(sheet)
font = ImageFont.truetype(LATIN, 18)
for i, t in enumerate(points):
    x, y = (i % 6)*tw, (i//6)*(th+lh)
    sheet.paste(saved[t].resize((tw, th), Image.Resampling.LANCZOS), (x, y))
    d.rectangle((x, y+th, x+tw, y+th+lh), fill=(17, 27, 37))
    d.text((x+10, y+th+5), f'{int(t//60)}:{t%60:04.1f}', font=font, fill=(224, 239, 246))
sheet.save(P/'full-film-contact.png', quality=94)

thumb = saved[38.2].copy().convert('RGBA')
over = Image.new('RGBA', thumb.size, (0, 0, 0, 0))
d = ImageDraw.Draw(over)
d.rectangle((0, 0, 1080, 285), fill=(4, 8, 14, 212))
d.rectangle((0, 1580, 1080, 1920), fill=(4, 8, 14, 220))
for text, y, size, col in [
    ('THE DEADLY PUZZLE', 68, 62, (247, 250, 255, 255)),
    ('PART 3 — GRAND FINALE', 169, 57, (255, 220, 68, 255)),
    ('THE DIAMOND KEY', 1650, 62, (169, 244, 255, 255)),
    ('WOULD YOU HAVE PRESSED A BUTTON?', 1750, 31, (224, 239, 246, 255))]:
    f = ImageFont.truetype(LATIN, size)
    bb = d.textbbox((0, 0), text, font=f)
    d.text(((1080-(bb[2]-bb[0]))/2, y), text, font=f, fill=col,
           stroke_width=3, stroke_fill=(8, 10, 14, 255))
d.rectangle((22, 22, 1058, 1898), outline=(255, 201, 60, 225), width=8)
thumb.alpha_composite(over)
thumb.convert('RGB').save(P/'thumbnail.png', quality=95)
saved[41.0].save(P/'cta-frame.png', quality=95)
saved[1.0].save(P/'hook-frame.png', quality=95)
saved[(T['zero_time']+T['white_time'])/2].save(P/'black-frame.png', quality=95)

# Full audio/video decode and loudness measurements.
decode = subprocess.run([FF, '-v', 'error', '-i', str(VIDEO), '-map', '0:v:0', '-map', '0:a:0',
                         '-f', 'null', '-'], text=True, stdout=subprocess.PIPE,
                        stderr=subprocess.STDOUT)
assert decode.returncode == 0, decode.stdout
vol = subprocess.run([FF, '-hide_banner', '-i', str(VIDEO), '-map', '0:a:0',
                      '-af', 'volumedetect', '-f', 'null', '-'], text=True,
                     stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
mean = float(re.search(r'mean_volume: ([-\d.]+) dB', vol.stdout).group(1))
peak = float(re.search(r'max_volume: ([-\d.]+) dB', vol.stdout).group(1))
report = {
    'file': str(VIDEO), 'bytes': VIDEO.stat().st_size, 'decoded_av': True,
    'frames': count, 'fps': meta['fps'], 'duration_seconds': meta['duration'],
    'size': meta['size'], 'codec': meta['codec'], 'pixel_format': meta['pix_fmt'],
    'audio_codec': meta.get('audio_codec'), 'audio_mean_volume_db': mean,
    'audio_peak_db': peak, 'blackout_verified': True,
    'blackout_frame_count': len(black_means),
    'mean_adjacent_frame_difference': float(np.mean(motion)),
    'minimum_adjacent_frame_difference': float(np.min(motion)),
    'maximum_adjacent_frame_difference': float(np.max(motion)),
    'subtitle_cards': len(json.loads((P/'subtitle-cards.json').read_text())),
    'approvals': {'scene1_visual_test': 'approved', 'cipher_callback': 'LOOK BEHIND YOU',
                  'red_button': 'SAVE FAMILY', 'gold_button': 'TAKE GOLD',
                  'family': 'real reunion', 'prize': 'diamond key only',
                  'projection': 'Bangla'},
}
(P/'qc-report.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
