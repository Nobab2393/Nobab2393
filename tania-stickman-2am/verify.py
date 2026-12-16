"""Mechanical QC for the cinematic stickman film. Visual approval remains separate."""
from pathlib import Path
import json, wave, subprocess, sys, re, hashlib
import numpy as np
import imageio_ffmpeg
P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
T = json.loads((P / 'timing.json').read_text())
assert T['duration'] == 50 and T['fps'] == 24
assert T['voices'] == {'narrator': 'voice-64', 'meem': 'voice-65'}
assert len(T['cues']) == 18
srt = (ROOT / 'tania-stickman-2am-bangla.srt').read_text()
assert srt.count(' --> ') == 18
assert 'আপা, বাবা মরে যাবে!' in srt
assert not re.search(r'01[3-9]\d{8}', (P / 'render.py').read_text())
# Dialogue and caption coverage.
for c in T['clips']:
    with wave.open(str(P / 'timed' / f"{c['name']}.wav"), 'rb') as w:
        v = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768
    for i in range(0, len(v), 2400):
        q = v[i:i + 2400]
        if len(q) and np.sqrt(np.mean(q * q)) > .008:
            t = c['start'] + (i + len(q) / 2) / SR
            assert any(x['start'] <= t < x['end'] for x in T['cues']), ('uncaptioned', c['name'], t)
with wave.open(str(P / 'mix.wav'), 'rb') as w:
    assert (w.getframerate(), w.getnchannels(), w.getnframes()) == (SR, 2, SR * 50)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1, 2).astype('float32') / 32768
peak = float(np.max(np.abs(a)))
assert .8 < peak < .95, peak
quiet = a[round(21.12 * SR):round(21.92 * SR)]
qr = float(np.sqrt(np.mean(quiet * quiet)))
assert qr == 0, qr
ring = a[round(21.93 * SR):round(22.35 * SR)]
rr = float(np.sqrt(np.mean(ring * ring)))
assert rr > .01, rr
print('Audio: 18 exact dialogue cues; peak', round(peak, 3), 'dead-silence RMS', qr, 'ring RMS', round(rr, 4))

sys.path.insert(0, str(P))
import render, rig, gfx
# One-line subtitle cards and actual mouth movement on Meem's speech.
assert all(gfx.bn(c['text'], 48).width <= 980 for c in render.SUBS)
assert len(render.SUBS) >= len(T['cues'])
for local in np.arange(0, 1.65, .02):
    v = render.V['meem']
    c = round(local * SR)
    n = round(.045 * SR)
    q = v[max(0, c - n // 2):min(len(v), c + n // 2)]
    if len(q) and np.sqrt(np.mean(q * q)) > .04:
        assert render.viseme('meem', local) != 0, ('mouth closed on speech', local)
for phase in (.15, .6, 1.2):
    for start in np.arange(0, 46, 2):
        assert any(rig.blink(float(t), phase) == 2 for t in np.arange(start, start + 4, .01)), ('no blink', phase, start)
# Exact stance-foot planting for both directions during every stance phase.
for facing in (1, -1):
    for offset in (0, .5):
        positions = []
        for u in np.linspace(0, .25 if offset == 0 else .06, 30):
            phase = 2 * u
            root = facing * rig.walk_root(0, 1250, 2, u)
            fx, lift = rig.foot_pose(phase + offset, True, 1.25)
            positions.append(root + facing * fx * 1.25)
        assert max(positions) - min(positions) < 1e-6, (facing, offset, max(positions) - min(positions))
print('Rig: fixed accents, one-line captions, speech visemes, recurring blinks, planted stance feet')


def decode(name, frames, duration, still_limit=36):
    path = ROOT / name
    info = subprocess.run([FF, '-hide_banner', '-i', str(path)], capture_output=True, text=True).stderr
    assert '1080x1920' in info and '24 fps' in info, info
    assert f'Duration: 00:00:{duration:05.2f}' in info, info
    srms = rrms = 0.0
    if duration >= 22:
        raw_a = subprocess.check_output([FF, '-v', 'error', '-i', str(path), '-map', '0:a:0',
                                         '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'])
        aa = np.frombuffer(raw_a, dtype='<f4').reshape(-1, 2)
        silence = aa[round(21.12 * SR):round(21.92 * SR)]
        srms = float(np.sqrt(np.mean(silence * silence)))
        assert srms < .0002, (name, 'silence not preserved', srms)
        ring = aa[round(21.93 * SR):round(22.35 * SR)]
        rrms = float(np.sqrt(np.mean(ring * ring)))
        assert rrms > .008, (name, 'ring missing', rrms)
    raw = subprocess.check_output([FF, '-v', 'error', '-i', str(path), '-map', '0:v:0',
                                   '-vf', 'scale=64:64', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'])
    assert len(raw) == frames * 4096, (name, len(raw))
    ar = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 64, 64).astype('float32')
    diff = np.mean(np.abs(np.diff(ar, axis=0)), axis=(1, 2))
    moving = float(np.mean(diff > .005))
    assert moving > .25, (name, 'not enough motion', moving)
    run = best = 0
    for value in diff:
        run = run + 1 if value < .005 else 0
        best = max(best, run)
    assert best <= still_limit, (name, 'still run exceeds limit', best)
    print(name, ':', frames, 'frames; moving ratio', round(moving, 3), 'longest still run', best, 'silence', round(srms, 6), 'ring', round(rrms, 4))
    return ar


decode('tania-stickman-acting-test.mp4', 192, 8)
decode('tania-stickman-2am-1080x1920.mp4', 1200, 50)
decode('tania-stickman-2am-end-card-1080x1920.mp4', 1200, 50)
a = np.array(render.frame(49.958))
b = np.array(render.frame(0))
assert np.array_equal(a, b), 'final picture is not frame one'
for f in ('character-sheet.png', 'background-list.png', 'thumbnail.png', 'end-card.png'):
    assert (P / f).exists(), f
print('Loop picture is exactly frame one; sheet, backgrounds, thumbnail and end card are present.')
print('Technical QC complete; subjective artwork, motion feel, pronunciation and mix review remain outstanding.')
