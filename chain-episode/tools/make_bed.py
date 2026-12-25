#!/usr/bin/env python3
"""Offline port of lib/ep/audio.ts (Sound.fire + ambience layers) for the 49.4 s episode.
Reads assets/events.json (buildAudio() output), skips the synthesised vowel/cons voice
tokens (real TTS takes voices those lines), renders every SFX / music / ambience event
through the same bus gains as the browser engine -> build/bed.wav"""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
EV = json.load(open(os.path.join(ROOT, "assets", "events.json")))
DUR = 49.4
N = int(DUR * SR) + SR // 2
rng = np.random.default_rng(7)

SFX_GAIN, MUSIC_GAIN, VOICE_GAIN, MASTER = 0.9, 0.42, 1.0, 1.0
sfx = np.zeros(N, dtype=np.float32)
music = np.zeros(N, dtype=np.float32)
voice = np.zeros(N, dtype=np.float32)


def env(n, a, d, peak, rel=0.04):
    e = np.full(n, 0.0001, dtype=np.float32)
    ai = max(1, int(a * SR))
    di = int((d + rel) * SR)
    ri = max(1, int(rel * SR))
    ai = min(ai, n)
    e[:ai] = np.linspace(0.0001, peak, ai)
    hold_end = min(n, max(ai, int(max(a, d - rel) * SR)))
    if hold_end > ai:
        e[ai:hold_end] = peak
    lo = max(hold_end, n - ri)
    if n > lo:
        e[lo:] = np.linspace(peak, 0.0001, n - lo)
    return e


def tone(bus, t, d, f, f2, ty, peak, a=0.005):
    i0 = int(round(t * SR))
    if i0 >= N or peak <= 0:
        return
    trim = 0
    if i0 < 0:
        trim, i0 = -i0, 0
    n = min(int((d + 0.12) * SR), N - i0)
    if n <= trim + 8:
        return
    tt = np.arange(n) / SR
    if f2 is not None and abs(f2 - f) > 1e-6:
        freq = f * (max(20.0, f2) / f) ** (np.minimum(tt, d) / max(d, 1e-6))
    else:
        freq = np.full(n, float(f))
    ph = 2 * np.pi * np.cumsum(freq) / SR
    fr = (ph / (2 * np.pi)) % 1.0
    w = {"sine": np.sin(ph), "sawtooth": 2 * fr - 1, "square": np.sign(np.sin(ph)),
         "triangle": 2 * np.abs(2 * fr - 1) - 1}[ty]
    w = (w * env(n, a, d, peak)).astype(np.float32)[trim:]
    bus[i0:i0 + len(w)] += w


def svf(x, fc, q, mode):
    from scipy.signal import butter, lfilter
    if np.ptp(fc) < 0.5:
        f0 = float(fc[0])
        bw = max(30.0, f0 / max(q, 0.5))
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
    qq = 1.0 / max(q, 0.5)
    for i in range(len(x)):
        f = 2.0 * np.sin(np.pi * min(fc[i], SR / 6) / SR)
        low += f * band
        high = x[i] - low - qq * band
        band += f * high
        out[i] = low if mode == "lowpass" else high if mode == "highpass" else band
    return out


def nz(bus, t, d, f, q, peak, ftype="bandpass", f2=None):
    i0 = int(round(t * SR))
    if i0 >= N or peak <= 0:
        return
    trim = 0
    if i0 < 0:
        trim, i0 = -i0, 0
    n = min(int((d + 0.1) * SR), N - i0)
    if n <= trim + 8:
        return
    x = rng.uniform(-1, 1, n).astype(np.float32)
    tt = np.arange(n) / SR
    fc = np.full(n, float(f)) if not f2 else f * (float(f2) / f) ** (np.minimum(tt, d) / max(d, 1e-6))
    y = svf(x, fc, q, ftype)
    y = (y * env(n, 0.005, d, peak, 0.03)).astype(np.float32)[trim:]
    bus[i0:i0 + len(y)] += y * (2.2 if ftype == "bandpass" else 1.0)


def hashf(v):
    x = np.sin(v * 12.9898) * 43758.5453
    return float(x - np.floor(x))


def fire(e):
    t = float(e["t"])
    k = e["k"]
    g = float(e.get("g", 1.0))
    d = float(e["d"]) if e.get("d") is not None else None
    S, M, V = sfx, music, voice
    if k in ("vowel", "cons", "amb"):
        return                      # voices come from the TTS track, ambience handled separately
    if k == "knock":
        tone(S, t, 0.09, 170, 70, "sine", 0.9 * g); nz(S, t, 0.05, 1200, 1, 0.5 * g)
    elif k == "door":
        nz(S, t, 0.35, 500, 3, 0.25 * g, "bandpass", 260); tone(S, t, 0.4, 210, 130, "sawtooth", 0.07 * g, 0.05)
    elif k == "slam":
        tone(S, t, 0.25, 110, 40, "sine", 1.0 * g); nz(S, t, 0.2, 900, 0.7, 0.9 * g, "lowpass", 200)
    elif k == "foot":
        nz(S, t, 0.06, 420 + hashf(t * 9) * 160, 1.2, 0.42 * g, "lowpass"); tone(S, t, 0.07, 130, 60, "sine", 0.35 * g)
    elif k == "thud":
        tone(S, t, 0.2, 90, 40, "sine", 0.9 * g); nz(S, t, 0.1, 500, 1, 0.5 * g, "lowpass")
    elif k == "whoosh":
        nz(S, t, d or 0.3, 600, 1.2, 0.4 * g, "bandpass", 3000)
    elif k == "zip":
        dd = d or 0.5
        n = int(dd * 55)
        for i in range(n):
            u = i / max(1, n)
            nz(S, t + u * dd, 0.012, 1800 + u * 2600, 6, 0.34 * g, "bandpass")
    elif k == "clunk":
        tone(S, t, 0.07, 700, 300, "square", 0.28 * g); nz(S, t, 0.05, 2500, 3, 0.4 * g)
    elif k == "flush":
        nz(S, t, d or 1.2, 700, 0.6, 0.45 * g, "bandpass", 2400)
    elif k == "drip":
        tone(S, t, 0.07, 1500, 700, "sine", 0.35 * g); tone(S, t + 0.05, 0.08, 1100, 600, "sine", 0.15 * g)
    elif k == "bird":
        for i in range(3):
            tone(S, t + i * 0.08, 0.06, 2400 + i * 300, 3400 + i * 200, "sine", 0.12 * g)
    elif k == "scream":
        dd = d or 1.0
        for m, gg in ((1, 0.5), (2.01, 0.2)):
            i0 = int(t * SR); n = min(int((dd + 0.3) * SR), N - i0)
            tt = np.arange(n) / SR
            f = np.where(tt < dd * 0.35, 330 * m * (700 / 330) ** (tt / max(dd * 0.35, 1e-6)),
                         700 * m * (620 / 700) ** (np.clip(tt - dd * 0.35, 0, None) / max(dd * 0.65, 1e-6)))
            f = f + 22 * m * np.sin(2 * np.pi * 7 * tt)
            ph = 2 * np.pi * np.cumsum(f) / SR
            fr = (ph / (2 * np.pi)) % 1.0
            src = 2 * fr - 1
            out = np.zeros(n, dtype=np.float32)
            for fq, q, ga in ((850, 6, 1.0), (1300, 8, 0.7), (2800, 10, 0.3)):
                out += (svf(src, np.full(n, float(fq)), q, "bandpass") * ga * 2.4).astype(np.float32)
            out = svf(out, np.full(n, 5000.0), 0.7, "lowpass")
            V[i0:i0 + n] += (out * env(n, 0.04, dd, gg * g, 0.12)).astype(np.float32)
        nz(V, t, dd, 2500, 0.8, 0.12 * g, "highpass")
    elif k == "sting":
        for f in (220, 277, 330):
            tone(S, t, 0.45, f, f * 0.99, "sawtooth", 0.12 * g, 0.03)
    elif k == "ding":
        tone(S, t, 0.9, 1760, 1750, "sine", 0.3 * g); tone(S, t, 0.6, 2637, 2630, "sine", 0.12 * g)
    elif k == "rim":
        nz(S, t, 0.07, 200, 0.8, 0.8, "lowpass"); nz(S, t + 0.18, 0.05, 6000, 1, 0.4, "highpass")
        nz(S, t + 0.34, 0.5, 5500, 1, 0.4, "highpass"); tone(S, t, 0.12, 200, 90, "sine", 0.7)
    elif k == "gasp":
        nz(S, t, 0.25, 1800, 1.5, 0.35 * g, "bandpass", 3200)
    elif k == "tick":
        tone(S, t, 0.02, 1900, 1700, "square", 0.12 * g)
    elif k == "clap":
        nz(M, t, 0.08, 1700, 0.8, 0.5 * g)
    elif k == "hat":
        nz(M, t, 0.03, 8000, 1, 0.18 * g, "highpass")
    elif k == "kick":
        tone(M, t, 0.16, 140, 42, "sine", 0.9 * g)
    elif k == "snare":
        nz(M, t, 0.12, 1900, 0.7, 0.4 * g); tone(M, t, 0.08, 220, 150, "triangle", 0.3 * g)
    elif k == "tom":
        f = float(e.get("f", 110)); tone(M, t, 0.3, f, f * 0.5, "sine", 0.9 * g)
    elif k == "note":
        f = float(e.get("f", 220)); dd = d or 0.2; w = e.get("w", "pluck")
        if w == "bass":
            tone(M, t, dd, f, f, "triangle", 0.5 * g, 0.01); tone(M, t, dd, f * 2, f * 2, "sine", 0.12 * g, 0.01)
        elif w == "pad":
            for m in (1.0, 1.005, 1.5):
                tone(M, t, dd, f * m, f * m, "triangle", 0.13 * g, 0.25)
        elif w == "bell":
            tone(M, t, dd, f, f, "sine", 0.22 * g, 0.004); tone(M, t, dd * 0.5, f * 2.76, f * 2.76, "sine", 0.07 * g, 0.004)
        elif w == "brass":
            tone(M, t, dd, f, f, "sawtooth", 0.12 * g, 0.02); tone(M, t, dd, f * 1.5, f * 1.5, "sawtooth", 0.07 * g, 0.02)
        else:
            tone(M, t, dd, f, f * 0.995, "square", 0.09 * g, 0.004)


AMB_NAMES = ("fan", "hum", "crowd", "street")


def build_amb():
    """layer noise/tone beds, gain driven by the 'amb' events (setTargetAtTime tc=0.12)"""
    for name in AMB_NAMES:
        evs = [e for e in EV if e["k"] == "amb" and e.get("name") == name]
        if not evs:
            continue
        evs.sort(key=lambda e: e["t"])
        gain = np.zeros(N, dtype=np.float32)
        prev_t, prev_g = 0.0, 0.0
        for e in evs:
            i0 = int(e["t"] * SR)
            i0 = min(max(i0, 0), N)
            # one-pole approach toward the previous target over the gap
            seg_t = np.arange(max(0, i0 - int(prev_t * SR))) / SR
            a = np.exp(-seg_t / 0.12)
            gain[int(prev_t * SR):i0] = (prev_g + (0 - prev_g) * 0) * 0 + prev_g + (float(e.get("g", 0)) - prev_g) * (1 - a) * 0
            gain[int(prev_t * SR):i0] = prev_g + (float(e.get("g", 0)) - prev_g) * (1 - a)
            prev_t, prev_g = e["t"], float(e.get("g", 0))
        i0 = min(N, int(prev_t * SR))
        tt = np.arange(N - i0) / SR
        gain[i0:] = prev_g
        # settle the first 0.2 s
        tt0 = np.arange(N) / SR
        if name == "fan":
            base = svf(rng.uniform(-1, 1, N).astype(np.float32), np.full(N, 900.0), 0.7, "bandpass") * 2.2 * 0.5
            base *= 1.0 + 0.25 * np.sin(2 * np.pi * 11 * tt0)
        elif name == "hum":
            base = np.zeros(N, dtype=np.float32)
            for f in (100, 200, 300):
                base += (0.05 / (f / 100)) * (2 * np.abs(2 * ((f * tt0) % 1.0) - 1) - 1)
        elif name == "crowd":
            base = svf(rng.uniform(-1, 1, N).astype(np.float32), np.full(N, 480.0), 0.5, "bandpass") * 2.2 * 0.5
            base *= 1.0 + 0.3 * np.sin(2 * np.pi * 0.7 * tt0)
        else:
            base = svf(rng.uniform(-1, 1, N).astype(np.float32), np.full(N, 260.0), 0.4, "lowpass")
        sfx[:] += (base * gain).astype(np.float32)
        print("  amb %-6s %d events  max gain %.2f" % (name, len(evs), gain.max()))


def main():
    build_amb()
    n_sfx = 0
    for e in EV:
        if e["k"] in ("vowel", "cons", "amb"):
            continue
        fire(e)
        n_sfx += 1
    print("fired", n_sfx, "non-voice events")
    # echo send on the voice bus (delay 0.13 s, fb 0.32, out 0.5)
    dly = int(0.13 * SR)
    wet = np.zeros(N, dtype=np.float32)
    src = voice * 0.5
    amp = 1.0
    for k in range(1, 12):
        amp *= 0.32
        wet[k * dly:] += (src[: N - k * dly] * amp)
    bed = sfx * SFX_GAIN + music * MUSIC_GAIN + (voice + wet) * VOICE_GAIN
    bed = bed[: int(DUR * SR)]
    rms = 20 * np.log10(np.sqrt(np.mean(bed ** 2)) + 1e-12)
    peak = 20 * np.log10(np.abs(bed).max() + 1e-12)
    print("bed rms %.2f dB  peak %.2f dB" % (rms, peak))
    bed = bed * 10 ** ((-24.0 - rms) / 20)
    bed = 0.9 * np.tanh(bed / 0.9)
    out = os.path.join(ROOT, "build", "bed.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(bed, -1, 1) * 32767).astype("<i2").tobytes())
    print("wrote %s  peak %.2f dB rms %.2f dB" % (out, 20 * np.log10(np.abs(bed).max()),
          20 * np.log10(np.sqrt(np.mean(bed ** 2)) + 1e-12)))


if __name__ == "__main__":
    main()
