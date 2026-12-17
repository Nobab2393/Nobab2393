"""Five-second hook approval-test soundtrack and exact subtitle timing."""
from pathlib import Path
import json, math, subprocess, wave
import numpy as np
import imageio_ffmpeg

P = Path(__file__).resolve().parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
D = 5.0
N = SR * 5


def read(path):
    with wave.open(str(path), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768


def add(dst, at, v, amp=1.0):
    j = round(at * SR)
    if j < 0:
        v = v[-j:]; j = 0
    if j >= len(dst):
        return
    v = v[:len(dst) - j]
    dst[j:j + len(v)] += v * amp


def tone(freq, dur, amp=.1, decay=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t / .008) * np.minimum(1, (dur - t) / .04)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.sin(2 * np.pi * freq * t)).astype('float32')


def noise(dur, amp, seed, decay=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t / .008) * np.minimum(1, (dur - t) / .05)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.random.default_rng(seed).standard_normal(len(t))).astype('float32')


def convert(src, dst, tempo=None):
    cmd = [FF, '-y', '-v', 'error', '-i', str(src)]
    if tempo:
        cmd += ['-af', f'atempo={tempo}']
    cmd += ['-ar', str(SR), '-ac', '1', str(dst)]
    subprocess.run(cmd, check=True)


def make():
    convert(P / 'voice/hook_a.wav', P / 'timed/hook_a_test.wav')
    convert(P / 'voice/hook_b.wav', P / 'timed/hook_b_test.wav', 1.75)
    a, b = read(P / 'timed/hook_a_test.wav'), read(P / 'timed/hook_b_test.wav')
    voice = np.zeros(N, dtype='float32')
    add(voice, .05, a, .98)
    add(voice, 2.55, b, .98)
    music = np.zeros(N, dtype='float32')
    sfx = np.zeros(N, dtype='float32')
    t = np.arange(N, dtype='float32') / SR
    drone = np.sin(2 * np.pi * 43 * t) + .32 * np.sin(2 * np.pi * 64.5 * t + .4)
    music += (drone * .018 * np.minimum(1, t / .3)).astype('float32')
    # Fast cinematic ticking and two heavy drum hits.
    for at in np.arange(.45, 5.0, .5):
        add(sfx, float(at), tone(1900 if int(at * 2) % 2 else 1420, .035, .026, 18))
    add(sfx, .02, tone(58, .42, .24, 8))
    add(sfx, .02, noise(.20, .08, 2, 11))
    add(sfx, 2.52, tone(49, .55, .30, 7))
    add(sfx, 2.52, noise(.36, .10, 4, 9))
    for at in (3.25, 3.75, 4.25):
        add(sfx, at, tone(165, .11, .035, 14))
        add(sfx, at, tone(330, .08, .022, 15))
    sm = np.zeros(N, dtype='float32')
    sm[:round(4.98 * SR)] = 1
    sm = np.convolve(sm, np.ones(2401, dtype='float32') / 2401, mode='same')
    mix = voice + (music + sfx) * (1 - .42 * sm)
    mix *= .88 / max(.1, float(np.max(np.abs(mix))))
    stereo = np.column_stack([mix, mix])
    with wave.open(str(P / 'test.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((stereo * 32767).astype('<i2').tobytes())
    cues = [
        {'start': .05, 'end': .05 + len(a) / SR, 'text': 'এই বাক্সটা যে খুলতে পারবে,'},
        {'start': 2.55, 'end': 2.55 + len(b) / SR, 'text': 'সে পাবে বিশ্বের সবচেয়ে বড় গুপ্তধন!'},
    ]
    (P / 'test-timing.json').write_text(json.dumps({'duration': 5, 'fps': 24, 'cues': cues}, ensure_ascii=False, indent=2))
    print('Test audio', [(c['start'], round(c['end'], 3), c['text']) for c in cues])


if __name__ == '__main__':
    make()