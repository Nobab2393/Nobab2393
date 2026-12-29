#!/usr/bin/env python3
"""music + sfx + room bed, ported from lib/ep/audio.ts (master 0.9, musicBus 0.8).

SFX come from the engine (src/events.ts -> buildSfx -> assets/events.json).
The music loop (AudioEngine.music) and the per-shot room tone (AudioEngine.bed)
are private Web Audio methods, so they are re-created here with the same
constants: 104 bpm, the 8-note saw bass, hats on the off-beat, a triangle stab
every 4 beats, a kick every other 4; room loops band-passed per shot.
"""
import json, os, wave
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EV = json.load(open(os.path.join(ROOT, "assets", "events.json")))
META = json.load(open(os.path.join(ROOT, "assets", "meta.json")))
DUR = float(EV["dur"]); N = int(DUR * SR) + SR
rng = np.random.default_rng(23)
SFX = np.zeros(N); MUS = np.zeros(N); BED = np.zeros(N)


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
    fr = np.geomspace(max(20, f), max(20, slide), n) if slide else np.full(n, f)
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


def sfx(k, t, g=1.0):
    if k == "step":
        noise(t, 0.07, 0.35 * g, "lowpass", 700, 200); tone(110, t, 0.09, "sine", 0.25 * g, 50)
    elif k == "thud":
        tone(90, t, 0.35, "sine", 0.7 * g, 38); noise(t, 0.18, 0.5 * g, "lowpass", 500, 120)
    elif k == "slap":
        noise(t, 0.10, 0.9 * g, "bandpass", 2200, 900); tone(300, t, 0.08, "square", 0.25 * g, 90)
    elif k == "boing":
        tone(220, t, 0.18, "sine", 0.35, 620); tone(620, t + 0.18, 0.30, "sine", 0.35, 180)
    elif k == "thunder":
        noise(t, 0.2, 0.9, "highpass", 3000, 1500)
        noise(t + 0.05, 2.6, 1.0, "lowpass", 260, 60)
        tone(60, t + 0.1, 1.6, "sine", 0.5, 28)
    elif k == "sting":
        for i, d in enumerate((0, 0.14, 0.28)):
            tone(330 * (1, 1.5, 2)[i], t + d, 0.16, "sawtooth", 0.18)
        noise(t, 0.5, 0.2, "highpass", 4000, 8000)
    elif k == "beep":
        tone(1000, t, 0.11, "sine", 0.22)
    elif k == "revbeep":
        tone(1100, t, 0.22, "square", 0.09)
    elif k == "ding":
        tone(1760, t, 0.7, "sine", 0.16, 1750); tone(2640, t, 0.5, "sine", 0.08, 2600)
    elif k == "brake":
        tone(1900, t, 0.9, "sawtooth", 0.05, 700); noise(t, 0.9, 0.18, "bandpass", 3000, 1200)
    elif k == "tap":
        tone(260, t, 0.12, "triangle", 0.5, 120)
    elif k == "slapfish":
        noise(t, 0.12, 0.7, "bandpass", 900, 400)
    elif k == "cash":
        noise(t, 0.3, 0.3, "highpass", 4000, 6000)
    elif k == "slurp":
        noise(t, 0.55, 0.3, "bandpass", 700, 1600)
    elif k == "key":
        noise(t, 0.03, 0.4 * g, "highpass", 4500, 5000)
    elif k == "notify":
        tone(880, t, 0.15, "sine", 0.25); tone(1320, t + 0.12, 0.3, "sine", 0.25)
    elif k == "pop":
        tone(500, t, 0.09, "sine", 0.4 * g, 1000)
    elif k == "rimshot":
        noise(t, 0.12, 0.8, "bandpass", 1800, 1200); tone(160, t, 0.14, "sine", 0.7, 60)
        noise(t + 0.22, 0.12, 0.8, "bandpass", 1800, 1200); tone(160, t + 0.22, 0.14, "sine", 0.7, 60)
        noise(t + 0.55, 0.9, 0.5, "highpass", 6000, 3000)
    else:
        print("  ? unknown sfx", k)


for e in EV["sfx"]:
    sfx(e["k"], float(e["t"]), float(e.get("g", 1.0)))

# --- music: AudioEngine.music -------------------------------------------------
bpm = 104.0
beat = 60.0 / bpm
bass = [55, 55, 65.4, 82.4, 55, 55, 73.4, 65.4]


def hot(t):
    if 11 < t < 14.2: return 1.9
    if 3 < t < 8.7: return 1.5
    if t > 33: return 1.3
    return 1.0


i = 0
notes = 0
while i * beat < DUR:
    tt = i * beat
    k = hot(tt)
    if i % 2 == 0:
        tone(bass[int(i / 2) % len(bass)], tt, beat * 0.9, "sawtooth", 0.045 * k, None, MUS); notes += 1
    noise(tt + beat * 0.5, 0.05, 0.035 * k, "highpass", 7000, 7000, MUS)
    if i % 4 == 0:
        for f in (220, 261.6, 329.6):
            tone(f, tt, beat * 1.6, "triangle", 0.018 * k, None, MUS); notes += 1
    if i % 4 == 2:
        tone(70, tt, 0.2, "sine", 0.08 * k, 40, MUS); notes += 1
    i += 1

# --- room tone per shot: AudioEngine.bed -------------------------------------
ROOM = {"studio": (5000, 0.05), "closeup": (5000, 0.05), "icu": (4500, 0.07),
        "split": (500, 0.10), "field": (900, 0.08)}


def loop_band(a, b, f, vol, lfo=0.0):
    n = int((b - a) * SR)
    if n < SR // 4:
        return
    x = rng.standard_normal(n)
    y = one_pole(x, np.full(n, f)) - one_pole(x, np.full(n, f * 0.5))
    ramp = np.ones(n)
    f30 = min(int(0.3 * SR), n // 3)
    if f30:
        ramp[:f30] = np.linspace(0, 1, f30); ramp[-f30:] = np.linspace(1, 0, f30)
    if lfo:
        ramp *= 1.0 + 0.5 * np.sin(2 * np.pi * lfo * np.arange(n) / SR)
    add(BED, y * ramp * vol * 3.0, a)


for s in META["cuts"]:
    f, vol = ROOM.get(s["scene"], (1000, 0.05))
    loop_band(float(s["start"]), float(s["end"]), f, vol, 0.6 if s["scene"] == "split" else (0.4 if s["scene"] == "field" else 0.0))
hum = np.sin(2 * np.pi * 62 * np.arange(N) / SR) * 0.02
BED[:len(hum)] += hum

mix = (SFX + MUS * 0.8 + BED) * 0.9
mix = mix / (np.abs(mix).max() + 1e-9) * 0.55
n = int(DUR * SR)
st = np.clip(np.stack([mix[:n], mix[:n]], 1), -1, 1)
out = os.path.join(ROOT, "build", "bed.wav")
os.makedirs(os.path.dirname(out), exist_ok=True)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
print("wrote", out, "%.2fs" % (len(st) / SR), len(EV["sfx"]), "sfx", notes, "music notes")
