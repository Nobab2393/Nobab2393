#!/usr/bin/env python3
"""music + sfx bed, ported from lib/ep/audio.ts (master 0.9, musicBus 0.8).
   43 SFX events (20 kinds) + 333 music notes/drums, all synthesised here."""
import json, os, wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EV = json.load(open(os.path.join(ROOT, "assets", "events.json")))
DUR = float(EV["dur"]); N = int(DUR * SR) + SR
rng = np.random.default_rng(23)
SFX = np.zeros(N); MUS = np.zeros(N)


def add(buf, sig, t):
    i = max(0, int(t * SR)); n = min(len(sig), N - i)
    if n > 0:
        buf[i:i + n] += sig[:n]


def env(n, a, d):
    t = np.arange(n) / SR
    up = np.clip(t / max(a, 1e-4), 0, 1)
    dn = np.exp(-np.maximum(t - a, 0) / max((d - a) / 3.2, 1e-4))
    return up * dn


def tone(f, t, d, kind="sine", g=0.1, slide=None, buf=None):
    n = max(2, int(d * SR))
    if slide:
        fr = np.geomspace(max(20, f), max(20, slide), n)
    else:
        fr = np.full(n, f)
    ph = np.cumsum(2 * np.pi * fr / SR)
    if kind == "sine":
        w = np.sin(ph)
    elif kind == "triangle":
        w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif kind == "square":
        w = np.sign(np.sin(ph)).astype(np.float64)
    else:
        w = 2 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    add(buf if buf is not None else SFX, w * env(n, min(0.01, d / 4), d) * g, t)


def one_pole(x, fc):
    a = 1.0 - np.exp(-2.0 * np.pi * np.clip(fc, 10, SR * 0.45) / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc); y[i] = acc
    return y


def noise(t, d, g=0.2, ftype="bandpass", f0=1000, f1=None, buf=None):
    n = max(2, int(d * SR))
    x = rng.standard_normal(n)
    if ftype == "highpass":
        y = x - one_pole(x, np.full(n, min(f0, f1 or f0)))
    elif ftype == "lowpass":
        y = one_pole(x, np.linspace(f0, f1 or f0, n))
    else:
        hi = np.linspace(f0, f1 or f0, n)
        y = one_pole(x, hi) - one_pole(x, np.full(n, min(f0, f1 or f0) * 0.5))
    add(buf if buf is not None else SFX, y * env(n, 0.004, d) * g, t)


def h1(x):
    v = np.sin(x * 12.9898 + 78.233) * 43758.5453
    return float(v - np.floor(v))


def sfx(k, t, g=1.0):
    if k == "news":
        for i, f in enumerate([220, 277, 330, 440]):
            tone(f, t + i * 0.09, 0.5, "sawtooth", 0.07)
        noise(t, 0.7, 0.12, "bandpass", 300, 4000)
    elif k == "ding":
        tone(1568, t, 0.5, "sine", 0.18); tone(2093, t, 0.4, "sine", 0.1)
    elif k == "whoosh":
        noise(t, 0.32, 0.22 * g, "bandpass", 400, 3800)
    elif k == "buzz":
        tone(95, t, 0.1, "square", 0.12); tone(190, t, 0.1, "square", 0.05)
    elif k == "pop":
        tone(900, t, 0.09, "sine", 0.22 * g, 220)
    elif k == "thunder":
        noise(t, 2.4, 0.5, "lowpass", 380, 60); tone(60, t, 1.4, "sine", 0.3, 30)
    elif k == "zap":
        noise(t, 0.16, 0.3, "highpass", 3000)
    elif k == "stab":
        for f in (330, 415, 494):
            tone(f, t, 0.35, "square", 0.05)
    elif k == "step":
        noise(t, 0.09, 0.28 * g, "lowpass", 600, 150); tone(95, t, 0.08, "sine", 0.22 * g, 50)
    elif k == "whack":
        noise(t, 0.2, 0.7, "bandpass", 3000, 600)
        tone(260, t, 0.18, "square", 0.25, 60); tone(70, t, 0.3, "sine", 0.5, 35)
    elif k == "clatter":
        for i in range(5):
            tone(1200 + h1(i) * 1800, t + i * 0.045 + h1(i + 4) * 0.02, 0.07, "triangle", 0.12 * g)
        noise(t, 0.25, 0.1 * g, "bandpass", 2500, 900)
    elif k == "thud":
        tone(90, t, 0.22, "sine", 0.5, 40); noise(t, 0.15, 0.3, "lowpass", 500, 100)
    elif k == "siren":
        tone(660, t, 0.25, "sine", 0.12, 880); tone(880, t + 0.25, 0.25, "sine", 0.12, 660)
    elif k == "beep":
        tone(1000, t, 0.12, "sine", 0.18)
    elif k == "scratch":
        noise(t, 0.3, 0.3, "bandpass", 3000, 500); tone(400, t, 0.25, "sawtooth", 0.08, 120)
    elif k == "bell":
        tone(1900, t, 0.5, "sine", 0.16); tone(2500, t, 0.4, "sine", 0.12); tone(1900, t + 0.14, 0.5, "sine", 0.14)
    elif k == "sip":
        noise(t, 0.25, 0.1, "bandpass", 1400, 700)
    elif k == "notif":
        tone(880, t, 0.12, "sine", 0.2); tone(1320, t + 0.1, 0.2, "sine", 0.2)
    elif k == "rim":
        noise(t, 0.08, 0.35, "highpass", 2500); tone(300, t, 0.08, "square", 0.2, 150)
        noise(t + 0.18, 0.1, 0.35, "highpass", 2500); tone(160, t + 0.18, 0.2, "sine", 0.4, 60)
    elif k == "trombone":
        for i, f in enumerate([392, 370, 349, 311]):
            tone(f, t + i * 0.32, 1.4 if i == 3 else 0.3, "sawtooth", 0.1, 200 if i == 3 else f * 0.97)


def drum(k, t, g):
    if k == "kick":
        tone(140, t, 0.16, "sine", g, 45, MUS)
    elif k == "snare":
        noise(t, 0.14, g, "highpass", 1800, None, MUS); tone(190, t, 0.09, "triangle", g * 0.6, None, MUS)
    else:
        noise(t, 0.05, g, "highpass", 7000, None, MUS)


for e in EV["sfx"]:
    if e.get("kind") == "sfx" or "k" in e:
        sfx(e["k"], float(e["t"]), float(e.get("g", 1.0)))
    elif e.get("kind") == "note":
        tone(float(e["f"]), float(e["t"]), float(e.get("d", 0.2)), e.get("type", "sine"), float(e.get("g", 0.1)), None, MUS)
    elif e.get("kind") == "drum":
        drum(e.get("k", "hat"), float(e["t"]), float(e.get("g", 0.1)))

for e in EV["music"]:
    if e["kind"] == "note":
        tone(float(e["f"]), float(e["t"]), float(e.get("d", 0.2)), e.get("type", "sine"), float(e.get("g", 0.1)), None, MUS)
    elif e["kind"] == "drum":
        drum(e.get("k", "hat"), float(e["t"]), float(e.get("g", 0.1)))

mix = (SFX + MUS * 0.8) * 0.9
mix = mix / (np.abs(mix).max() + 1e-9) * 0.55
n = int(DUR * SR)
st = np.clip(np.stack([mix[:n], mix[:n]], 1), -1, 1)
out = os.path.join(ROOT, "build", "bed.wav")
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("wrote", out, "%.2fs" % (len(st) / SR), len(EV["sfx"]), "sfx", len(EV["music"]), "music events")
