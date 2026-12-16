"""Dialogue edit and a new original dark-horror score for the stickman film."""
from pathlib import Path
import json, math, wave
import numpy as np
P = Path(__file__).resolve().parent
ROOT = P.parent
SR = 48000
D = 50.0
N = SR * 50
STARTS = {'message': 0.0, 'setup': 3.05, 'clues': 9.65, 'call': 17.55,
          'ring': 21.92, 'reveal': 25.35, 'father': 33.45, 'meem': 35.35,
          'choice': 37.15, 'loop': 46.10}
T = json.loads((P / 'timing.json').read_text())


def add(dst, at, v, amp=1.0):
    j = round(at * SR)
    if j < 0:
        v = v[-j:]
        j = 0
    if j >= len(dst):
        return
    v = v[:len(dst) - j]
    dst[j:j + len(v)] += v * amp


def tone(freq, dur, amp=.1, decay=0, phase=0):
    n = round(dur * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / .012) * np.minimum(1, (dur - t) / .04)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.sin(2 * np.pi * freq * t + phase)).astype('float32')


def noise(dur, amp=.1, seed=1, decay=0):
    n = round(dur * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / .01) * np.minimum(1, (dur - t) / .06)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.random.default_rng(seed).standard_normal(n)).astype('float32')


def low(x, k=15):
    return np.convolve(x, np.ones(k, dtype='float32') / k, mode='same')


def piano(freq, dur=2.2, amp=.045):
    n = round(dur * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / .008) * np.exp(-t * 2.15)
    sig = np.sin(2 * np.pi * freq * t) + .28 * np.sin(2 * np.pi * freq * 2.003 * t) + .11 * np.sin(2 * np.pi * freq * 3.01 * t)
    return (amp * env * sig).astype('float32')


def heartbeat(amp=.12):
    a = tone(54, .18, amp, 10)
    b = tone(47, .22, amp * .72, 9)
    out = np.zeros(round(.52 * SR), dtype='float32')
    add(out, 0, a)
    add(out, .21, b)
    return out


def creak():
    n = round(1.25 * SR)
    t = np.arange(n) / SR
    f = 122 + 48 * np.sin(t * 3.3) + 21 * np.sin(t * 9.1)
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = low(noise(1.25, .14, 12, 1.0), 13) + .025 * np.sin(phase) * np.exp(-t * .8)
    return (sig * np.minimum(1, t / .03) * np.minimum(1, (1.25 - t) / .12)).astype('float32')


def stamp(x):
    ms = round(x * 1000)
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'


def make_audio():
    voice = np.zeros(N, dtype='float32')
    music = np.zeros(N, dtype='float32')
    sfx = np.zeros(N, dtype='float32')
    clips = []
    for c in T['clips']:
        with wave.open(str(P / 'timed' / f"{c['name']}.wav"), 'rb') as w:
            v = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768
        add(voice, c['start'], v, .96)
        clips.append(c)

    t = np.arange(N, dtype='float32') / SR
    # Original cold drone: three slightly detuned oscillators and slow amplitude drift.
    drift = .72 + .28 * np.sin(2 * np.pi * .055 * t + .7)
    drone = (np.sin(2 * np.pi * 41.2 * t) + .34 * np.sin(2 * np.pi * 61.73 * t + .4)
             + .16 * np.sin(2 * np.pi * 82.41 * t + 1.1))
    music += (drone * drift * .014 * np.minimum(1, t / .5) * np.minimum(1, (D - t) / .5)).astype('float32')
    # Wind and sparse, newly voiced piano notes.
    wind = low(noise(50, .026, 31), 81)
    music += wind * (0.45 + .55 * np.sin(2 * np.pi * .035 * t) ** 2)
    for at, f in ((4.2, 130.81), (8.8, 123.47), (12.4, 110.0), (16.7, 98.0),
                  (25.7, 146.83), (28.55, 138.59), (31.2, 123.47), (33.6, 110.0),
                  (36.0, 98.0), (38.4, 110.0), (41.8, 92.5), (44.5, 82.41)):
        add(music, at, piano(f, 2.4, .047))
    # Night insects and clock: different pattern from the earlier human-art version.
    rng = np.random.default_rng(91)
    for at in np.arange(.7, 50, 2.13):
        add(sfx, float(at), tone(3450 + rng.uniform(-320, 320), .07, .0038, 10))
    for at in np.arange(9.65, 21.115, .625):
        add(sfx, float(at), tone(1320 if int(at * 2) % 2 else 990, .035, .011, 17))
    add(sfx, .03, tone(740, .12, .085, 14))
    add(sfx, .03, tone(1110, .10, .045, 13))
    add(sfx, .10, heartbeat(.20))
    add(sfx, 49.76, tone(740, .12, .08, 14))
    # Door, reveal and choice impacts.
    add(sfx, 24.25, creak())
    add(sfx, 28.48, heartbeat(.32))
    add(sfx, 28.50, noise(.38, .10, 7, 8))
    add(sfx, 35.35, heartbeat(.17))
    add(sfx, 37.15, heartbeat(.22))
    for at in np.arange(25.35, 37.0, .78):
        add(sfx, float(at), heartbeat(.065))
    # A new distant two-bell ringtone, only after the scripted dead silence.
    ring = tone(784, .15, .034, 7) + tone(1046, .15, .018, 8)
    for at in np.arange(21.92, 25.28, .44):
        add(sfx, float(at), ring)
        add(sfx, float(at + .19), ring * .72)
    # Dialogue-first sidechain, then exact digital silence for 0.805 seconds.
    sm = np.zeros(N, dtype='float32')
    for c in clips:
        j = round(c['start'] * SR)
        k = min(N, round(c['end'] * SR) + SR // 4)
        sm[j:k] = 1
    sm = np.convolve(sm, np.ones(2401, dtype='float32') / 2401, mode='same')
    mix = voice + (music + sfx) * (1 - .46 * sm)
    mix *= .88 / max(.10, float(np.max(np.abs(mix))))
    j0, j1 = round(21.115 * SR), round(21.92 * SR)
    fade = round(.02 * SR)
    mix[j0 - fade:j0] *= np.linspace(1, 0, fade, dtype='float32')
    mix[j1:j1 + fade] *= np.linspace(0, 1, fade, dtype='float32')
    mix[j0:j1] = 0
    stereo = np.column_stack([mix, mix])
    with wave.open(str(P / 'mix.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((stereo * 32767).astype('<i2').tobytes())
    srt = '\n\n'.join(f"{i}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}"
                           for i, c in enumerate(T['cues'], 1)) + '\n'
    (ROOT / 'tania-stickman-2am-bangla.srt').write_text(srt, encoding='utf-8')
    print('New score mixed; peak', float(np.max(np.abs(mix))), 'silence RMS',
          float(np.sqrt(np.mean(mix[j0:j1] ** 2))))


if __name__ == '__main__':
    make_audio()
