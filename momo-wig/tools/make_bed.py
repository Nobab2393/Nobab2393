#!/usr/bin/env python3
"""music + sfx bed, ported from lib/ep/audio.ts (AudioEngine).
   buses: master 0.9, music 0.16, sfx 0.9, voice 0.55 -- same as the WebAudio graph."""
import json, os, wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
META = json.load(open(os.path.join(ROOT, "assets", "meta.json")))
DUR = float(os.environ.get("DUR_OVERRIDE") or META["dur"])
MUSIC_ONLY = os.environ.get("MUSIC_ONLY") == "1"
OUT_NAME = os.environ.get("BED_OUT") or "bed.wav"
N = int(DUR * SR) + SR
rng = np.random.default_rng(11)
BUS = {k: np.zeros(N) for k in ("sfx", "music", "voice")}
GAIN = {"sfx": 0.9, "music": 0.16, "voice": 0.55}


def add(sig, t, bus="sfx"):
    i = max(0, int(t * SR)); n = min(len(sig), N - i)
    if n > 0:
        BUS[bus][i:i + n] += sig[:n]


def env(n, a, dur):
    t = np.arange(n) / SR
    up = np.clip(t / max(a, 1e-4), 0, 1)
    dn = np.exp(-np.maximum(t - a, 0) / max((dur - a) / 3.5, 1e-4))
    return up * dn


def osc(kind, f0, f1, dur, peak, a=0.005):
    n = max(1, int(dur * SR))
    f = np.geomspace(max(20, f0), max(20, f1), n) if f1 != f0 else np.full(n, f0)
    ph = np.cumsum(2 * np.pi * f / SR)
    if kind == "sine":
        w = np.sin(ph)
    elif kind == "triangle":
        w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif kind == "square":
        w = np.sign(np.sin(ph)).astype(np.float64)
    else:
        w = 2 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    return w * env(n, a, dur) * peak


def one_pole(x, fc):
    a = 1.0 - np.exp(-2.0 * np.pi * np.clip(fc, 10, SR * 0.45) / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc); y[i] = acc
    return y


def nz(dur, peak, ftype, f0, f1, q=1.0):
    n = max(1, int(dur * SR))
    x = rng.standard_normal(n)
    hi = np.linspace(max(f0, f1), min(f0, f1), n)
    if ftype == "lowpass":
        y = one_pole(x, hi)
    elif ftype == "highpass":
        y = x - one_pole(x, np.full(n, min(f0, f1)))
    else:  # bandpass  (sweep, q sharper = narrower)
        lo = np.minimum(hi, max(f0, f1)) * (0.5 / max(q, 0.5))
        y = one_pole(x, hi) - one_pole(x, np.full(n, min(f0, f1)) * (0.6 if q <= 2 else 0.85))
    return y * env(n, 0.004, dur) * peak


def hash1(x):
    v = np.sin(x * 12.9898 + 78.233) * 43758.5453
    return float(v - np.floor(v))


def play(kind, t, v=1.0):
    if kind == "step":
        add(nz(0.07, 0.22 * v, "lowpass", 700, 200), t); add(osc("sine", 120, 55, 0.09, 0.3 * v), t)
    elif kind == "punch":
        add(nz(0.14, 0.7, "lowpass", 1800, 200), t); add(osc("sine", 260, 40, 0.2, 0.9), t)
    elif kind == "whoosh":
        add(nz(0.28, 0.25 * v, "bandpass", 300, 2600, 2), t)
    elif kind == "thud":
        add(osc("sine", 110, 45, 0.16, 0.5 * v), t)
    elif kind == "clink":
        add(osc("sine", 2400, 2300, 0.18, 0.18), t); add(osc("sine", 3300, 3200, 0.14, 0.12), t + 0.02)
    elif kind == "chew":
        add(nz(0.1, 0.35, "bandpass", 500, 900, 3), t); add(osc("sine", 180, 90, 0.08, 0.2), t)
    elif kind == "pull":
        add(nz(0.35, 0.18, "highpass", 2000, 6000, 2), t)
    elif kind == "sting":
        add(osc("sawtooth", 520, 210, 0.5, 0.35), t); add(osc("square", 780, 300, 0.5, 0.15), t)
    elif kind == "clatter":
        for i in range(5):
            add(osc("sine", 1800 + hash1(i) * 1600, 1700 + hash1(i) * 1400, 0.09, 0.18), t + i * 0.07 + i * i * 0.012)
    elif kind == "stool":
        add(osc("triangle", 240, 120, 0.1, 0.5), t)
        add(osc("triangle", 220, 110, 0.08, 0.4), t + 0.16)
        add(osc("triangle", 200, 100, 0.06, 0.25), t + 0.26)
    elif kind == "bonk":
        add(osc("sine", 420, 160, 0.2, 0.6), t); add(osc("sine", 1400, 1300, 0.7, 0.18), t + 0.05)
    elif kind == "woof":
        add(osc("sawtooth", 260, 140, 0.2, 0.3), t); add(osc("sawtooth", 240, 120, 0.2, 0.25), t + 0.3)
    elif kind == "gasp":
        add(nz(0.3, 0.3, "bandpass", 900, 2400, 2), t)
    elif kind == "gulp":
        add(osc("sine", 260, 90, 0.14, 0.45), t)
    elif kind == "doorKick":
        add(nz(0.2, 0.6, "lowpass", 1500, 150), t); add(osc("sine", 140, 40, 0.25, 0.8), t)
    elif kind == "slam":
        add(nz(0.35, 0.8, "lowpass", 2500, 100), t); add(osc("sine", 90, 30, 0.45, 1.0), t)
    elif kind == "giggle":
        for i in range(5):
            add(osc("triangle", 640 + hash1(i + t) * 260, 760 + hash1(i) * 200, 0.08, 0.2), t + i * 0.11, "voice")
    elif kind == "laugh":
        for i in range(6):
            add(osc("sawtooth", 210 + (i % 2) * 40, 180, 0.12, 0.16), t + i * 0.17, "voice")
            add(nz(0.1, 0.1, "bandpass", 900, 1200, 2), t + i * 0.17, "voice")
    elif kind == "pop":
        add(osc("sine", 900, 200, 0.08, 0.5), t)
    elif kind == "bell":
        add(osc("sine", 2200, 2100, 0.5, 0.25), t); add(osc("sine", 2200, 2100, 0.5, 0.25), t + 0.18)
    elif kind == "tada":
        for i, f in enumerate([523, 659, 784, 1047]):
            add(osc("triangle", f, f, 0.5, 0.3), t + i * 0.09)


if not MUSIC_ONLY:
    for e in META["events"]:
        play(e["kind"], float(e["t"]), float(e.get("v", 1.0)))

# ---------------- music: bouncy pizzicato, mood follows the story ----------------
def mood(t):
    if DUR < 30: return dict(bpm=118, scale=[0, 2, 4, 7, 9], root=60, bass=[0, 7, 5, 7])
    if t < 12: return dict(bpm=112, scale=[0, 2, 4, 7, 9], root=60, bass=[0, 7, 5, 7])
    if t < 30: return dict(bpm=122, scale=[0, 3, 5, 7, 10], root=57, bass=[0, 0, 5, 3])
    if t < 36: return dict(bpm=172, scale=[0, 3, 5, 7, 10], root=62, bass=[0, 7, 0, 10])
    if t < 50: return dict(bpm=100, scale=[0, 2, 4, 7, 9], root=55, bass=[0, 5, 0, 7])
    return dict(bpm=92, scale=[0, 2, 4, 7, 9], root=60, bass=[0, 5, 7, 0])


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12.0)


T = 0.0
while T < DUR:
    m = mood(T); step = 60 / m["bpm"] / 2
    i = int(np.ceil(T / step))
    while i * step < min(DUR, T + 0.25):
        t = i * step
        beat = i % 8; bar = i // 8
        if beat % 2 == 0:
            n = m["root"] - 12 + m["bass"][int((bar + beat / 2) % 4)]
            add(osc("triangle", hz(n), hz(n), step * 1.6, 0.5), t, "music")
        if hash1(i * 1.7 + 3) > 0.3:
            nn = m["scale"][int(hash1(i * 3.1) * len(m["scale"]))] + (12 if hash1(i) > 0.7 else 0)
            f = hz(m["root"] + 12 + nn)
            add(osc("square", f, f * 0.995, step * 0.9, 0.16), t, "music")
        if beat % 2 == 1:
            add(nz(0.04, 0.18, "highpass", 6000, 6000), t, "music")
        i += 1
    T += 0.25

mix = sum(BUS[k] * GAIN[k] for k in BUS) * 0.9
peak = np.abs(mix).max() + 1e-9
mix = mix / peak * 0.85
st = np.clip(np.stack([mix, mix], 1), -1, 1)
out = os.path.join(ROOT, "build", OUT_NAME)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("wrote", out, "%.2fs" % (len(st) / SR), len(META["events"]), "events")
