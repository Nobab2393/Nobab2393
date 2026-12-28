#!/usr/bin/env python3
"""music + sfx bed for the momo/hair episode. Ports lib/ep/audio.ts:
   play(kind) for the 14 kinds, the step sequencer in music(T), the per-line
   bleeps for masked words, and the chase footsteps."""
import json
import os

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
UNCUT = os.environ.get("UNCUT") == "1"
META = json.load(open(os.path.join(ROOT, "assets", "meta.json")))
DUR = float(META["dur"])
N = int(DUR * SR) + SR
L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)
rng = np.random.default_rng(7)

FOOT = 2500.0  # world units per second, only used for footstep distance


def idx(t):
    return max(0, int(t * SR))


def one_pole(x, fc):
    """one-pole lowpass with a per-sample cutoff array"""
    fc = np.asarray(fc, dtype=np.float64)
    a = 1.0 - np.exp(-2.0 * np.pi * np.clip(fc, 10, SR * 0.45) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def lp(x, fc):
    return one_pole(x, np.full(len(x), fc) if np.isscalar(fc) else fc)


def hp(x, fc):
    return x - lp(x, fc)


def bp(x, f0, f1):
    lo = np.full(len(x), min(f0, f1) * 0.6)
    hi = np.linspace(max(f0, f1), min(f0, f1), len(x))
    return lp(x, np.minimum(hi, SR * 0.4)) - lp(x, lo)


def add(sig, t, gain=1.0, pan=0.0):
    i = idx(t)
    if i >= N:
        return
    n = min(len(sig), N - i)
    if n <= 0:
        return
    g = gain
    L[i:i + n] += sig[:n] * g * (1.0 - max(0.0, pan))
    R[i:i + n] += sig[:n] * g * (1.0 + min(0.0, pan))


def noise(dur, f0, f1, gain, mode="bandpass", q=1.0):
    n = max(1, int(dur * SR))
    x = rng.standard_normal(n)
    if mode == "bandpass":
        y = bp(x, f0, f1)
    elif mode == "lowpass":
        y = lp(x, np.linspace(max(f0, f1), min(f0, f1), n))
    elif mode == "highpass":
        y = hp(x, min(f0, f1))
    else:
        y = x
    env = np.exp(-np.linspace(0, 5, n))
    return y * env * gain


def tone(dur, f0, f1, gain, kind="sine"):
    n = max(1, int(dur * SR))
    f = np.geomspace(max(20.0, f0), max(20.0, f1), n)
    ph = np.cumsum(2 * np.pi * f / SR)
    if kind == "sine":
        w = np.sin(ph)
    elif kind == "triangle":
        w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif kind == "square":
        w = np.sign(np.sin(ph))
    else:  # saw
        w = 2 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    env = np.exp(-np.linspace(0, 4.5, n))
    return w * env * gain


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def play(kind, t, vol=1.0):
    if kind == "punch":
        add(noise(0.12, 1800, 300, 0.7 * vol), t)
        add(tone(0.14, 160, 60, 0.9 * vol), t)
    elif kind == "kick":
        add(noise(0.18, 1400, 200, 0.8 * vol), t)
        add(tone(0.2, 130, 45, 1.0 * vol), t)
    elif kind == "boom":
        add(noise(0.5, 1200, 80, 1.0 * vol, "lowpass"), t)
        add(tone(0.5, 110, 30, 1.2 * vol), t)
        add(tone(0.3, 300, 80, 0.4, "square"), t + 0.02)
    elif kind == "thud":
        add(noise(0.25, 500, 60, 0.9 * vol, "lowpass"), t)
        add(tone(0.25, 90, 35, 1.0 * vol), t)
    elif kind == "door":
        add(noise(0.35, 900, 100, 1.0 * vol, "lowpass"), t)
        add(tone(0.3, 200, 50, 1.1 * vol, "triangle"), t)
        add(tone(0.4, 140, 90, 0.4, "saw"), t + 0.25)
    elif kind == "slam":
        add(noise(0.22, 1500, 150, 0.9 * vol), t)
        add(tone(0.2, 180, 70, 0.8 * vol, "triangle"), t)
    elif kind == "plate":
        add(tone(0.12, 1800, 1500, 0.3, "triangle"), t)
        add(noise(0.05, 5000, 3000, 0.3, "highpass"), t)
    elif kind == "stool":
        add(noise(0.12, 1200, 400, 0.6 * vol), t)
        add(tone(0.12, 300, 180, 0.5, "square"), t)
        add(tone(0.1, 260, 160, 0.3, "square"), t + 0.16)
    elif kind == "gasp":
        add(noise(0.28, 800, 2400, 0.35, "bandpass"), t)
    elif kind == "caw":
        for i in range(3):
            add(tone(0.14, 900, 500, 0.12, "saw"), t + i * 0.17)
    elif kind == "bark":
        add(tone(0.12, 380, 220, 0.25, "saw"), t)
        add(noise(0.1, 1200, 500, 0.2), t)
        add(tone(0.12, 400, 230, 0.2, "saw"), t + 0.22)
    elif kind == "bleep":
        n = int(0.42 * SR)
        env = np.minimum(1.0, np.minimum(np.arange(n) / (0.01 * SR), (n - np.arange(n)) / (0.01 * SR)))
        add(np.sin(2 * np.pi * 1000 * np.arange(n) / SR) * env * 0.18, t)
    elif kind == "foot":
        add(noise(0.06, 600, 150, 0.35 * vol, "lowpass"), t)
        add(tone(0.06, 90, 50, 0.3 * vol), t)
    elif kind == "run":
        add(noise(0.07, 800, 200, 0.5 * vol, "lowpass"), t)
        add(tone(0.08, 110, 55, 0.4 * vol), t)


# ---------------------------------------------------------------- sfx events
for e in META["sfx"]:
    if UNCUT and e["k"] == "bleep":
        continue  # uncut: no masking bleeps
    play(e["k"], float(e["t"]), 1.0)

# ---------------------------------------------------------------- chase steps
t = 30.0
while t < 35.9:
    play("run", t, 0.85)
    play("run", t + 0.125, 0.55)
    t += 0.25

# ---------------------------------------------------------------- bleeps
# mirror AudioEngine.speakLine(): every word containing '*' gets a bleep at its
# proportional position inside the line
timing = {c["clip"]: c["dur"] for c in json.load(open(os.path.join(ROOT, "assets", "vo", "timing.json")))}
for i, ln in enumerate(META["lines"]) if not UNCUT else []:
    words = ln["text"].split()
    d = timing.get("l%d" % (i + 1), ln["t1"] - ln["t0"])
    for j, w in enumerate(words):
        if "*" in w:
            play("bleep", ln["t0"] + (j / len(words)) * d, 1.0)

# ---------------------------------------------------------------- music
# music(T): chase 29.5-36 (6 steps/s), fight 9-20 (5), calm >=36 (4), else 4
SCALE = [0, 2, 4, 7, 9]
ROOTS = [48, 53, 55, 50]


def music_at(T):
    chase = 29.5 <= T < 36
    fight = 9 <= T < 20
    calm = T >= 36
    rate = 6 if chase else 5 if fight else 4
    n = int(T * rate)
    bar = (n // 8) % 4
    root = ROOTS[bar]
    idx5 = (n * 3 + n // 5) % 5
    oct_ = (12 if n % 8 == 0 else 0) + (12 if chase else 0)
    vol = 0.16 if (fight or chase) else 0.09 if calm else 0.11
    if n % 2 == 0 or chase:
        f = mtof(root + 12 + SCALE[idx5] + oct_)
        add(tone(0.18, f, f * 0.99, vol, "sine" if calm else "triangle"), T)
    if n % 4 == 0:
        f = mtof(root - 12)
        add(tone(0.3, f, f * 0.98, vol * 2, "sine"), T)
    if (chase or fight) and n % 2 == 1:
        add(noise(0.05, 7000, 6000, 0.05, "highpass"), T)
    if (not calm) and n % 4 == 2:
        add(tone(0.1, 180, 90, 0.08), T)


step = 1.0 / 6.0
T = 0.0
while T < DUR:
    music_at(T)
    T += step

# ---------------------------------------------------------------- master
mixL = L * 0.35
mixR = R * 0.35
peak = max(np.abs(mixL).max(), np.abs(mixR).max(), 1e-9)
mixL, mixR = mixL / peak * 0.85, mixR / peak * 0.85
st = np.stack([mixL, mixR], axis=1)
st = np.clip(st, -1, 1)
import wave

out = os.path.join(ROOT, "build", "bed.wav")
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("wrote", out, "%.2fs" % (len(st) / SR), "sfx", len(META["sfx"]), "events")
