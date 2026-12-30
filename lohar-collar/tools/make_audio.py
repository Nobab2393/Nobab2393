#!/usr/bin/env python3
"""লোহার কলার — src/lib/audio.ts এর হুবহু পোর্ট (WebAudio → numpy/scipy, 48kHz stereo)."""
import json
import math
import os
import sys
import wave

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
DUR = 45.0
N = int(DUR * SR)
TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
CUES = TL["cues"]
SUBS = TL["subs"]

rng = np.random.default_rng(11)
NOISE = rng.uniform(-1, 1, SR * 2)
OUT = np.zeros(N + SR * 3, np.float64)   # headroom for tails


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def smooth(x):
    return x * x * (3 - 2 * x)


def sseg(t, a, b):
    return smooth(clamp((t - a) / (b - a)))


def biquad(x, kind, f, q=1.0, gain=0.0):
    if kind == "lowpass":
        sos = signal.butter(2, f, btype="low", fs=SR, output="sos")
    elif kind == "highpass":
        sos = signal.butter(2, f, btype="high", fs=SR, output="sos")
    elif kind == "bandpass":
        bw = max(60.0, f / max(q, 0.35))
        lo, hi = max(30.0, f - bw / 2), min(SR / 2 - 100, f + bw / 2)
        sos = signal.butter(2, [lo, hi], btype="band", fs=SR, output="sos")
    else:
        return x
    return signal.sosfilt(sos, x)


def osc(kind, freq, n):
    """freq scalar or per-sample array; returns waveform."""
    if np.isscalar(freq):
        ph = np.arange(n) * freq / SR
    else:
        ph = np.cumsum(freq) / SR
    p = ph % 1.0
    if kind == "sine":
        return np.sin(2 * np.pi * p)
    if kind == "square":
        return np.sign(np.sin(2 * np.pi * p))
    if kind == "sawtooth":
        return 2 * p - 1
    return 2 * np.abs(2 * p - 1) - 1


def env(n, vol, dur, attack):
    """0.0001 → vol (exponential) → 0.0001 at dur."""
    a = max(1, int(attack * SR))
    d = max(2, int(dur * SR))
    g = np.full(n, 1e-4)
    k = min(a, d)
    g[:k] = np.exp(np.linspace(math.log(1e-4), math.log(max(vol, 1e-4)), k))
    m = max(k + 1, d)
    if m <= n:
        g[k:m] = np.exp(np.linspace(math.log(max(vol, 1e-4)), math.log(1e-4), m - k))
    return g


def add(buf, sig, at):
    i = int(at * SR)
    if i < 0:
        sig, i = sig[-i:], 0
    n = min(len(sig), len(buf) - i)
    if n > 0:
        buf[i:i + n] += sig[:n]


def tone(kind, f0, f1, dur, vol, delay=0.0, bp=None):
    n = int((dur + 0.05) * SR)
    f = np.geomspace(max(1.0, f0), max(1.0, f1), n)
    sig = osc(kind, f, n)
    sig *= env(n, vol, dur, min(0.012, dur / 4))
    if bp:
        sig = biquad(sig, "bandpass", bp, 3.0)
    add(OUT, sig, delay)


def nb(kind, freq, q, dur, vol, delay=0.0):
    n = int((dur + 0.05) * SR)
    off = int(rng.random() * (len(NOISE) - n - 1))
    sig = NOISE[off:off + n].copy()
    sig = biquad(sig, kind, freq, q)
    sig *= env(n, vol, dur, min(0.01, dur / 3))
    add(OUT, sig, delay)


# ─────────────── continuous layers ───────────────
T = np.arange(N) / SR
one = lambda f: np.full(N, f, np.float64)          # noqa: E731

# alarm: square 760 + tri LFO(1.5Hz)*260 → LP2400
lfo = 260 * osc("triangle", 1.5, N)
alarm = biquad(osc("square", 760 + lfo, N), "lowpass", 2400)
# hiss
hiss = biquad(NOISE[np.arange(N) % len(NOISE)], "highpass", 3000)
# drone
drone = biquad(osc("sawtooth", one(41), N) + osc("sawtooth", one(41.8), N)
               + osc("sawtooth", one(61.5), N), "lowpass", 170)
# stat / rumble
stat = biquad(NOISE[np.arange(N) % len(NOISE)][::-1], "bandpass", 1900, 0.6)
rumble = biquad(NOISE[np.arange(N) % len(NOISE)], "lowpass", 170)
# hum
hum = osc("sine", one(118), N) + 0.25 * osc("sawtooth", one(236), N)
# riser
rf = np.array([80 * 2 ** (4.2 * sseg(t, 41, 42.55)) for t in T])
riser = biquad(osc("sawtooth", rf, N), "lowpass", 2200)


def levels(t):
    alarm_l = (0.0 if t < 0.08 else 0.06 if t < 3 else 0.06 * (1 - (t - 3) / 0.7) if t < 3.7
               else 0.018 if 37 < t < 41 else 0.0)
    hiss_l = (0.0 if t < 13 else 0.1 * ((t - 13) / 2) if t < 15 else 0.1 if t < 30
              else 0.06 if t < 36 else 0.0 if t < 37 else 0.05 if t < 42.6 else 0.0)
    drone_l = (0.05 if t < 3 else 0.08 if t < 22 else 0.16 if t < 36
               else 0.0 if t < 37 else 0.2 if t < 42.6 else 0.1)
    stat_l = 0.05 + 0.1 * sseg(t, 25.1, 29.5) if 25.1 < t < 30 else 0.0
    rumble_l = 0.35 if 30 < t < 33.8 else 0.0
    hum_l = 0.05 + 0.02 * math.sin(t * 7) if 37 < t < 42.6 else 0.0
    riser_l = 0.14 * sseg(t, 41, 42.55) if 41 < t < 42.6 else 0.0
    return alarm_l, hiss_l, drone_l, stat_l, rumble_l, hum_l, riser_l


def smooth_gain(fn, tau):
    """setTargetAtTime স্টাইল exponential smoothing (per-sample clamp 0..1)।"""
    out = np.empty(N)
    v = fn(0.0)
    a = 1 - math.exp(-1 / (tau * SR))
    for i in range(N):
        target = fn(i / SR)
        v += (target - v) * a
        out[i] = v
    return out


tq = np.linspace(0, DUR, N // 240 + 2)          # coarse sample for envelope lookups
lv = [np.array(fn(t) for fn in [None]) for _ in ()]  # noqa

# দ্রুত: প্রতি 240 স্যাম্পলে লেভেল বের করে interpolate
def gain_curve(idx, tau):
    tt = np.arange(0, N, 240) / SR
    vals = np.array([levels(t)[idx] for t in tt], dtype=np.float64)
    g = np.interp(np.arange(N), np.arange(0, N, 240), vals)
    a = 1 - math.exp(-240 / (tau * SR))
    return signal.lfilter([a], [1, -(1 - a)], g, zi=[g[0] * (1 - a)])[0]


for i, layer in enumerate((alarm, hiss, drone, stat, rumble, hum, riser)):
    OUT[:N] += layer * gain_curve(i, 0.06)

# ─────────────── one-shot cues ───────────────
def fire(n):
    if n == "clang":
        for i, f in enumerate([155, 233, 391, 547, 813, 1190]):
            tone("sine", f, f * 0.995, 1.8 - i * 0.2, 0.2 / (1 + i * 0.35))
        nb("bandpass", 3500, 1, 0.1, 0.5)
        tone("triangle", 70, 45, 0.5, 0.6)
    elif n == "click":
        nb("highpass", 2500, 0.7, 0.03, 0.55)
        tone("square", 1700, 900, 0.025, 0.14)
        tone("sine", 120, 70, 0.08, 0.3)
    elif n == "snap":
        nb("bandpass", 2800, 2, 0.1, 0.9)
        tone("triangle", 1100, 260, 0.16, 0.55)
        tone("square", 480, 200, 0.06, 0.3)
        nb("lowpass", 900, 1, 0.35, 0.3, 0.05)
    elif n == "scratch":
        nb("bandpass", 4200, 6, 0.1, 0.25)
        nb("bandpass", 3200, 5, 0.07, 0.2, 0.11)
    elif n == "drop":
        tone("sine", 150, 28, 1.9, 0.6)
        nb("lowpass", 220, 1, 1.3, 0.3)
    elif n == "brush":
        nb("bandpass", 1500, 0.8, 0.4, 0.2)
    elif n == "play":
        nb("highpass", 2000, 0.7, 0.03, 0.5)
        tone("square", 420, 420, 0.05, 0.1)
    elif n == "thud":
        tone("sine", 78, 32, 0.6, 0.8)
        nb("lowpass", 130, 1, 0.35, 0.35)
    elif n == "beep":
        tone("square", 1320, 1320, 0.12, 0.12)
    elif n == "keyfail":
        tone("sawtooth", 140, 120, 0.5, 0.2)
    elif n == "sting":
        for f in (466, 494, 698, 740):
            tone("sawtooth", f, f * 0.985, 1.1, 0.045, 0, 1400)
        tone("sine", 110, 40, 1.2, 0.5)
    elif n == "boom":
        tone("sine", 90, 28, 1.8, 0.85)
        nb("lowpass", 420, 1, 0.8, 0.4)
    elif n == "zap":
        nb("highpass", 1500, 0.5, 0.55, 0.9)
        nb("bandpass", 5200, 0.8, 0.14, 0.95)
        tone("sine", 100, 26, 2.2, 0.95)
        tone("sawtooth", 1800, 90, 0.3, 0.25)
    elif n == "chuckle":
        for k in range(4):
            tone("sawtooth", 110 - k * 8, 70, 0.17, 0.2, k * 0.25, 650 + k * 60)
        nb("lowpass", 300, 1, 1.5, 0.12)
    elif n == "torch":
        nb("highpass", 2800, 0.7, 0.025, 0.5)
        tone("square", 900, 600, 0.04, 0.1)


for c in CUES:
    fire(c["n"])

# ─────────────── heartbeat ───────────────
def thump(vol, at):
    if at > DUR:
        return
    tone("sine", 70, 38, 0.2, vol * 0.9, at)
    tone("sine", 58, 34, 0.2, vol * 0.6, at + 0.17)
    nb("lowpass", 140, 1, 0.12, vol * 0.25, at)


t = 3.0
while t < 42.5:
    if (3 < t < 36) or (37 < t < 42.5):
        k = clamp((t - 3) / 27)
        bpm = 64 + k * 78
        vol = 0.9 if (38.1 < t < 40) else 0.25 + 0.45 * k
        thump(vol, t)
        t += 60 / bpm
    else:
        t += 0.05

# ─────────────── recorder formant babble ───────────────
tt = 25.4
while tt < 29.9:
    f = 95 + rng.random() * 45
    bp = 380 + rng.random() * 2000
    dur = 0.1 + rng.random() * 0.18
    tone("sawtooth", f, f * 0.9, dur, 0.1, tt, bp)
    tt += 0.09 + rng.random() * 0.17

# ─────────────── master: gate + comp + fade ───────────────
mix = OUT[:N].copy()
gate = np.where((T >= 36) & (T < 37), 0.0, 0.9)
a = 1 - math.exp(-1 / (0.01 * SR))
g = signal.lfilter([a], [1, -(1 - a)], gate, zi=[gate[0] * (1 - a)])[0]
mix *= g
mix[int(36.05 * SR):int(36.95 * SR)] = 0.0     # dead silence — হুবহু শূন্য


def compress(x, thr_db=-16, ratio=6.0, atk=0.003, rel=0.25):
    """ব্লক-RMS ডিটেক্টর + asymmetric smooth (WebAudio compressor-এর কাছাকাছি)।"""
    blk = 256
    nb_ = len(x) // blk
    rms = np.sqrt(np.mean(x[:nb_ * blk].reshape(nb_, blk) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    over = np.maximum(0, db - thr_db)
    gain_db = -over * (1 - 1 / ratio)
    g = 10 ** (gain_db / 20)
    ar = math.exp(-1 / (rel * SR / blk))
    aa = math.exp(-1 / (atk * SR / blk))
    out = np.empty(nb_)
    e = g[0]
    for i in range(nb_):                     # ৮ হাজার ব্লক — দ্রুত
        e = (aa if g[i] < e else ar) * e + (1 - (aa if g[i] < e else ar)) * g[i]
        out[i] = e
    gg = np.repeat(out, blk)
    return x[:nb_ * blk] * gg


mix = compress(mix)
mix = np.tanh(mix * 1.02) * 0.98
peak = np.max(np.abs(mix)) or 1.0
mix *= min(1.0, 0.89 / peak)

os.makedirs(os.path.join(ROOT, "build"), exist_ok=True)
st = np.stack([mix, mix], axis=1)
pcm = (np.clip(st, -1, 1) * 32767).astype("<i2")
out = os.path.join(ROOT, "build", "lc-audio.wav")
w = wave.open(out, "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(SR)
w.writeframes(pcm.tobytes())
w.close()
rms = 20 * math.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)
print("audio", out, "%.2fs peak %.2f dB rms %.1f dB" % (N / SR, 20 * math.log10(np.max(np.abs(mix))), rms))
