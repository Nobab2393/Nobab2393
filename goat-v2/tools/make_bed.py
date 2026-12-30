#!/usr/bin/env python3
"""Offline port of lib/anim/audio.ts — bus gains, tone()/nz() primitives, every sfx()
case, the 7 ambience beds and the 0.288 s music sequencer -> build/bed.wav."""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
C = json.load(open(os.path.join(ROOT, "assets", "cues.json")))
TOTAL = C["total"]
N = int(TOTAL * SR) + SR
rng = np.random.default_rng(11)

MASTER, MUSIC_BUS, SFX_BUS, AMB_BUS = 0.9, 0.16, 0.8, 0.5
music = np.zeros(N, dtype=np.float32)
sfx = np.zeros(N, dtype=np.float32)
amb = np.zeros(N, dtype=np.float32)


def _env(n, vol, atk, dur):
    a = max(1, min(n, int(atk * SR)))
    e = np.empty(n, dtype=np.float32)
    e[:a] = np.linspace(0, vol, a)
    if n > a:
        e[a:] = vol * np.geomspace(1, 1e-4, n - a)
    return e


def tone(bus, f, dur, ty, vol, slide=None, delay=0.0, atk=0.005, vib=0.0, global_t=None):
    at = (global_t if global_t is not None else 0.0) + delay
    i0 = int(round(at * SR))
    if i0 >= N or vol <= 0:
        return
    trim = 0
    if i0 < 0:
        trim, i0 = -i0, 0
    n = min(int(dur * SR), N - i0)
    if n <= trim + 8:
        return
    tt = np.arange(n) / SR
    if slide:
        freq = f * (max(20.0, slide) / f) ** (tt / dur)
    else:
        freq = np.full(n, float(f))
    if vib:
        freq = freq + vib * np.sin(2 * np.pi * 22.0 * tt)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    if ty == "sine":
        w = np.sin(ph)
    elif ty == "sawtooth":
        w = 2 * ((ph / (2 * np.pi)) % 1.0) - 1
    elif ty == "square":
        w = np.sign(np.sin(ph))
    else:
        w = 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1.0) - 1) - 1
    w = (w * _env(n, vol, atk, dur)).astype(np.float32)[trim:]
    bus[i0:i0 + len(w)] += w


def _svf(x, fc, q, mode):
    if np.ptp(fc) < 0.5:
        from scipy.signal import butter, lfilter
        f0 = float(fc[0]); bw = max(30.0, f0 / max(q, 0.5))
        lo, hi = max(20.0, f0 - bw / 2), min(SR / 2 - 300, f0 + bw / 2)
        if mode == "lowpass":
            b, a = butter(2, hi, btype="low", fs=SR)
        elif mode == "highpass":
            b, a = butter(2, lo, btype="high", fs=SR)
        else:
            b, a = butter(2, [lo, hi], btype="band", fs=SR)
        return lfilter(b, a, x)
    low = band = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        f = 2.0 * np.sin(np.pi * min(fc[i], SR / 6) / SR)
        low += f * band
        high = x[i] - low - q * band
        band += f * high
        out[i] = low if mode == "lowpass" else high if mode == "highpass" else band
    return out


def nz(bus, dur, ftype, f, vol, q=1.0, slide=None, delay=0.0, global_t=None):
    at = (global_t if global_t is not None else 0.0) + delay
    i0 = int(round(at * SR))
    if i0 >= N or vol <= 0:
        return
    trim = 0
    if i0 < 0:
        trim, i0 = -i0, 0
    n = min(int(dur * SR), N - i0)
    if n <= trim + 8:
        return
    x = rng.uniform(-1, 1, n).astype(np.float32)
    tt = np.arange(n) / SR
    fc = np.full(n, float(f)) if not slide else f * (float(slide) / f) ** (tt / dur)
    y = _svf(x, fc, 1.0 / max(q, 0.5), ftype)
    y = (y * _env(n, vol, min(0.02, dur / 3), dur)).astype(np.float32)[trim:]
    bus[i0:i0 + len(y)] += y * (2.2 if ftype == "bandpass" else 1.0)


def sfx_at(t, ty, v=1.0):
    T = t
    S = sfx
    o = lambda f, d, k, vol, **kw: tone(S, f, d, k, vol, global_t=T, **kw)
    n = lambda d, ft, f, vol, **kw: nz(S, d, ft, f, vol, global_t=T, **kw)
    if ty == "bleat":
        dur = 1.05
        i0 = int(T * SR); nn = min(int(dur * SR), N - i0)
        tt = np.arange(nn) / SR
        f = np.interp(tt, [0, 0.25, 1.0], [300, 390, 260]) + 26 * np.sin(2 * np.pi * 24 * tt)
        o_sig = 2 * ((np.cumsum(f) / SR) % 1.0) - 1
        env = np.interp(tt, [0, 0.08, 0.7, 1.05], [0, 0.9 * v, 0.7 * v, 0])
        env *= np.geomspace(1, 1e-3, nn) ** 0.25
        S[i0:i0 + nn] += (o_sig * env * 0.7).astype(np.float32)
    elif ty == "shutter":
        n(0.04, "highpass", 3500, 0.5 * v); n(0.05, "highpass", 2500, 0.4 * v, delay=0.07)
    elif ty == "ding":
        o(880, 0.35, "sine", 0.35 * v); o(1320, 0.45, "sine", 0.3 * v, delay=0.1)
    elif ty == "notif":
        for i in range(4):
            o(900 + (i % 2) * 400, 0.12, "sine", 0.22 * v, delay=i * 0.07)
    elif ty == "step":
        o(130, 0.09, "sine", 0.45 * v, slide=55); n(0.05, "lowpass", 600, 0.22 * v)
    elif ty == "sstep":
        o(170, 0.06, "sine", 0.22 * v, slide=80); n(0.04, "lowpass", 900, 0.12 * v)
    elif ty == "run":
        o(120, 0.07, "sine", 0.5 * v, slide=50); n(0.07, "bandpass", 1200, 0.25 * v)
    elif ty == "thud":
        o(100, 0.28, "sine", 0.7 * v, slide=38); n(0.12, "lowpass", 300, 0.35 * v)
    elif ty == "whoosh":
        n(0.4, "bandpass", 500, 0.4 * v, slide=2500, q=0.8)
    elif ty == "door":
        o(90, 0.22, "square", 0.3 * v, slide=50); n(0.2, "lowpass", 500, 0.4 * v)
    elif ty == "tick":
        o(1900, 0.02, "square", 0.18 * v)
    elif ty == "tock":
        o(1300, 0.025, "square", 0.18 * v)
    elif ty == "jingle":
        for i, f in enumerate([523, 659, 784, 1047]):
            o(f, 0.22, "sawtooth", 0.2 * v, delay=i * 0.11)
        o(1047, 0.7, "square", 0.14 * v, delay=0.48)
    elif ty == "page":
        n(0.22, "highpass", 1800, 0.3 * v, slide=5000)
    elif ty == "screw":
        for i in range(7):
            o(420, 0.04, "square", 0.12 * v, delay=i * 0.07)
            n(0.03, "highpass", 4000, 0.1 * v, delay=i * 0.07)
    elif ty == "paper":
        n(0.3, "bandpass", 3200, 0.3 * v, q=0.6)
    elif ty == "clink":
        o(2400, 0.14, "sine", 0.2 * v); o(3300, 0.1, "sine", 0.12 * v)
    elif ty == "pop":
        o(700, 0.09, "sine", 0.4 * v, slide=180)
    elif ty == "ting":
        o(2200, 0.5, "sine", 0.22 * v); o(3300, 0.35, "sine", 0.14 * v, delay=0.05)
    elif ty == "bell":
        o(1250, 0.6, "sine", 0.3 * v); o(1880, 0.4, "sine", 0.18 * v); o(2500, 0.25, "sine", 0.1 * v)
    elif ty == "fly":
        for i in range(12):
            o(180 + (i % 3) * 14, 0.1, "sawtooth", 0.05 * v, delay=i * 0.1, vib=10)
    elif ty == "gasp":
        n(0.35, "bandpass", 1400, 0.4 * v, slide=2600, q=1.2)
    elif ty == "boing":
        o(200, 0.32, "sine", 0.4 * v, slide=600)
    elif ty == "honk":
        o(330, 0.4, "square", 0.18 * v); o(415, 0.4, "square", 0.18 * v)
    elif ty == "chain":
        for i in range(4):
            o(2600 + i * 300, 0.07, "triangle", 0.14 * v, delay=i * 0.06)
    elif ty == "cuff":
        for i in range(3):
            o(3100 - i * 400, 0.12, "triangle", 0.18 * v, delay=i * 0.1)
        n(0.06, "highpass", 6000, 0.12 * v)
    elif ty == "sad":
        o(260, 0.9, "sawtooth", 0.16 * v, slide=120, vib=6)
    elif ty == "cash":
        o(1568, 0.1, "square", 0.12 * v); o(2093, 0.35, "square", 0.12 * v, delay=0.1)
    elif ty == "punch":
        o(150, 0.14, "sine", 0.6 * v, slide=50); n(0.1, "lowpass", 800, 0.4 * v)
    elif ty == "cheer":
        n(0.8, "bandpass", 1200, 0.35 * v, q=0.5, slide=2000)
    elif ty == "cough":
        n(0.12, "bandpass", 700, 0.3 * v); n(0.1, "bandpass", 800, 0.25 * v, delay=0.16)
    elif ty == "mumble":
        o(180 + rng.uniform() * 80, 0.07, "sawtooth", 0.1 * v)
    else:
        print("  ? unknown sfx", ty)


AMB = {
    "market": [("bandpass", 900, 0.6, 0.35, 0.23), ("lowpass", 300, 0.5, 0.25, 0.1), ("bandpass", 2200, 1, 0.06, 0.4)],
    "tea": [("bandpass", 700, 0.7, 0.2, 0.2), ("highpass", 5000, 0.5, 0.025, 0.5)],
    "bus": [("lowpass", 240, 0.7, 0.55, 0.5), ("bandpass", 800, 0.6, 0.08, 0.15)],
    "office": [("lowpass", 400, 0.6, 0.1, 0.15), ("bandpass", 1500, 0.8, 0.02, 0.3)],
    "studio": [("lowpass", 500, 0.6, 0.1, 0.2), ("bandpass", 1000, 0.7, 0.07, 0.3)],
    "night": [("lowpass", 200, 0.6, 0.06, 0.1)],
    "phone": [("bandpass", 1400, 0.8, 0.1, 0.8)],
}
HUM = {"tea": [(110, 0.03)], "bus": [(58, 0.12)], "office": [(120, 0.04)], "studio": [(60, 0.05)], "night": [(50, 0.04)]}


def build_amb():
    for s in C["scenes"]:
        name = s["amb"]
        if not name or name not in AMB:
            continue
        a0, a1 = int(s["start"] * SR), int((s["start"] + s["dur"]) * SR)
        n = a1 - a0
        if n <= 0:
            continue
        tt = np.arange(n) / SR
        seg = np.zeros(n, dtype=np.float32)
        for ftype, f, q, vol, lfo in AMB[name]:
            x = rng.uniform(-1, 1, n).astype(np.float32)
            y = _svf(x, np.full(n, float(f)), 1 / max(q, 0.5), ftype)
            mod = 1.0 + 0.5 * np.sin(2 * np.pi * lfo * tt)
            seg += (y * vol * mod).astype(np.float32) * (2.2 if ftype == "bandpass" else 1.0)
        for f, vol in HUM.get(name, []):
            seg += (vol * np.sin(2 * np.pi * f * tt)).astype(np.float32)
        fade = np.ones(n, dtype=np.float32)
        fi, fo = int(0.6 * SR), int(0.4 * SR)
        fade[:fi] = np.linspace(0, 1, fi)
        fade[-fo:] = np.linspace(1, 0, fo)
        amb[a0:a1] += seg * fade


def build_music():
    step = 0.288
    bass = [110, 0, 110, 0, 165, 0, 147, 0, 110, 0, 110, 0, 131, 0, 165, 0]
    mar = [0, 440, 0, 523, 0, 659, 0, 0, 0, 440, 0, 0, 392, 0, 523, 0]
    nsteps = int(TOTAL / step)
    for k in range(nsteps):
        t = k * step
        sc = None
        for s in C["scenes"]:
            if s["start"] <= t < s["start"] + s["dur"]:
                sc = s
        if sc is None:
            continue
        music_curve = sc["music"]
        idx = min(len(music_curve) - 1, int((t - sc["start"]) / 0.05))
        level = music_curve[idx][1]
        if level < 0.02:
            continue
        g = MUSIC_BUS * level
        i = k % 16
        if bass[i]:
            tone(music, bass[i], 0.22, "triangle", 0.5 * g, global_t=t)
        if mar[i] and (k >> 4) % 2 == 1:
            tone(music, mar[i], 0.28, "sine", 0.3 * g, global_t=t)
        if i % 4 == 2:
            nz(music, 0.03, "highpass", 7000, 0.1 * g, global_t=t)


def build_amb_events():
    """ambTick(): birds in the market, crickets at night, honks on the bus, cups in the tea shop"""
    for s in C["scenes"]:
        name = s["amb"]
        if not name:
            continue
        t, end = s["start"], s["start"] + s["dur"]
        if name == "market":
            while t < end:
                t += 0.9 + rng.uniform() * 1.6
                f = 300 + rng.uniform() * 120
                tone(sfx, f, 0.7, "sawtooth", 0.035 * SFX_BUS, slide=f * (0.8 + rng.uniform() * 0.5), vib=8, global_t=t)
        elif name == "night":
            while t < end:
                t += 0.12
                tone(sfx, 4300, 0.05, "sine", 0.008 * SFX_BUS, global_t=t)
        elif name == "bus":
            while t < end:
                t += 3 + rng.uniform() * 4
                if rng.uniform() > 0.6:
                    sfx_at(t, "honk", 0.18)
        elif name == "tea":
            while t < end:
                t += 2 + rng.uniform() * 3
                sfx_at(t, "clink", 0.3)


def main():
    build_amb()
    build_music()
    build_amb_events()
    for e in C["sfx"]:
        sfx_at(e["t"], e["type"], e.get("vol", 1.0))
    print("sfx events", len(C["sfx"]))
    mix = (music * MUSIC_BUS / MUSIC_BUS if False else music) + sfx * SFX_BUS / 0.8 * 0.0  # placeholder
    mix = music_mixed = None
    mix = (music + sfx) * 1.0
    # buses already applied inside (music scaled by MUSIC_BUS*level, sfx by caller vol*SFX_BUS)
    mix = sfx * SFX_BUS + music + amb * AMB_BUS
    mix = mix[: int(TOTAL * SR)]
    env_db = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)
    print("bed rms before lift %.2f dB  peak %.2f dB" % (env_db, 20 * np.log10(np.abs(mix).max())))
    g = 10 ** ((-24.0 - env_db) / 20)
    mix = mix * g
    mix = 0.9 * np.tanh(mix / 0.9)
    out = os.path.join(ROOT, "build", "bed.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
    print("wrote", out, "peak %.2f dB  rms %.2f dB" % (20 * np.log10(np.abs(mix).max()), 20 * np.log10(np.sqrt(np.mean(mix ** 2)))))


if __name__ == "__main__":
    main()
