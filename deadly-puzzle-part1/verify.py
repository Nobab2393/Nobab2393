"""Mechanical QC for The Deadly Puzzle — Part 1. Visual approval is separate."""
from pathlib import Path
import json, subprocess, wave, re
import numpy as np
import imageio_ffmpeg
import puzzle_gfx as gfx

P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
T = json.loads((P / 'timing.json').read_text())
assert T['duration'] == 50 and T['fps'] == 24 and T['sample_rate'] == SR
assert T['voices'] == {'narrator': 'voice-66'}
assert len(T['clips']) == 14
cards = json.loads((P / 'subtitle-cards.json').read_text())
assert len(cards) == 15
for a, b in zip(cards, cards[1:]):
    assert a['end'] <= b['start'] + .001, (a, b)
assert all(gfx.bn(c['text'], 48).width <= 980 for c in cards)
srt = (ROOT / 'deadly-puzzle-part1-bangla.srt').read_text()
assert srt.count(' --> ') == len(cards)
for required in ('বিশ্বের সবচেয়ে বড় গুপ্তধন', '৩০০ বছরের পুরনো', '৩টি লজিক্যাল ধাঁধা',
                 'ডিজিটাল টাইমার', '৬০ সেকেন্ড', 'তুমি প্রথম ভুলটি করে ফেলেছো',
                 'অর্কর পেছনে আসলে কী দাঁড়িয়ে আছে?', 'পার্ট-২ (Part 2)'):
    assert required in srt, required
source = (P / 'full_render.py').read_text()
assert 'Look Behind You' in (P / 'props.py').read_text()
assert 'PART 2 COMING TOMORROW!' in source and 'Follow for Part 2' in source
with wave.open(str(P / 'mix.wav'), 'rb') as w:
    assert (w.getframerate(), w.getnchannels(), w.getnframes()) == (SR, 2, SR * 50)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype('float32') / 32768
peak = float(np.max(np.abs(a)))
assert .80 < peak < .95, peak
for c in T['clips']:
    q = a[round(c['start'] * SR):round(c['end'] * SR)]
    rms = float(np.sqrt(np.mean(q * q)))
    assert rms > .015, (c['name'], rms)
print('Audio:', len(T['clips']), 'exact voice cues;', len(cards), 'one-line subtitle cards; peak', round(peak, 3))

path = ROOT / 'deadly-puzzle-part1-1080x1920.mp4'
info = subprocess.run([FF, '-hide_banner', '-i', str(path)], capture_output=True, text=True).stderr
assert '1080x1920' in info and '24 fps' in info and 'Duration: 00:00:50.00' in info, info
raw = subprocess.check_output([FF, '-v', 'error', '-i', str(path), '-map', '0:v:0',
                               '-vf', 'scale=64:64', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'])
assert len(raw) == 1200 * 4096, len(raw)
ar = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 64, 64).astype('float32')
diff = np.mean(np.abs(np.diff(ar, axis=0)), axis=(1, 2))
moving = float(np.mean(diff > .005))
assert moving > .25, moving
run = best = 0
for value in diff:
    run = run + 1 if value < .005 else 0
    best = max(best, run)
assert best <= 36, best
print('Video: 1200 frames; moving ratio', round(moving, 3), 'longest still run', best)
# The wrong-dial impact must produce a genuine red picture change.
red_raw = subprocess.check_output([FF, '-v', 'error', '-i', str(path), '-map', '0:v:0',
                                   '-vf', "select='eq(n,645)+eq(n,646)',scale=32:32",
                                   '-fps_mode', 'vfr', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'])
red = np.frombuffer(red_raw, dtype=np.uint8).reshape(-1, 32, 32, 3)
assert red.shape[0] == 2 and red[1, :, :, 0].mean() > red[1, :, :, 1].mean() * 1.5
print('Impact frame: red alarm picture verified at 26.875 seconds.')
for f in ('character-colour-list.png', 'background-list.png', 'thumbnail.png',
          'cta-frame.png', 'scene1-test-contact.png'):
    assert (P / f).exists(), f
print('Required sheets, thumbnail and CTA frame are present.')
print('Technical QC complete; subjective artwork, motion feel and pronunciation remain for review.')