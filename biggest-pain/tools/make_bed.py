#!/usr/bin/env python3
"""Offline port of lib/ep/audio.ts (AudioEngine) for "দুনিয়ার সবচেয়ে বড় কষ্ট".
Reads assets/audio.json (the episode's SFX/NOTES/curves + derived footstep events),
renders every sfx() case, the violin/flute/bass note(), the two-layer rain bed and the
music/rain gain curves through the same bus gains as the browser engine -> build/bed.wav.
The engine's cartoon `mumble()` voice is NOT rendered: real TTS takes cover the 4 lines."""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
A = json.load(open(os.path.join(ROOT, "assets", "audio.json")))
DUR = float(A["dur"])
N = int((DUR + 3.0) * SR)
rng = np.random.default_rng(23)

MASTER, MUSIC_GAIN, SFX_GAIN = 0.9, 0.5, 0.9
sfx = np.zeros(N, dtype=np.float32)
music = np.zeros(N, dtype=np.float32)
rain = np.zeros(N, dtype=np.float32)
mtof = lambda m: 440.0 * 2.0 ** ((m - 69) / 12.0)


def curve_gain(pts, n=N):
    t = np.arange(n) / SR
    ts = [p[0] for p in pts]
    vs = [p[1] for p in pts]
    return np.interp(t, ts, vs).astype(np.float32)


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


def exp_env(n, at, att, dur, peak):
    """WebAudio: 0 at `at`, linear to peak at at+att, exponential decay to 1e-4 at at+dur"""
    e = np.full(n, 0.0, dtype=np.float32)
    i0 = int(at * SR)
    ia = int((at + att) * SR)
    i1 = int((at + dur) * SR)
    if i1 <= i0:
        return e
    ia = min(max(ia, i0 + 1), i1)
    e[i0:ia] = np.linspace(0.0, peak, ia - i0)
    if i1 > ia:
        e[ia:i1] = peak * np.geomspace(1.0, 1e-4 / max(peak, 1e-6), i1 - ia) * peak / max(peak, 1e-6)
        e[ia:i1] = peak * np.geomspace(1.0, 1e-4 / max(peak, 1e-9), i1 - ia)
    return e


def write(bus, t, sig, gain=1.0):
    i0 = int(round(t * SR))
    if i0 >= N:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    bus[i0:i0 + n] += (sig[:n] * gain).astype(np.float32)


def osc(kind, freq, n, phase=0.0):
    ph = 2 * np.pi * np.cumsum(freq) / SR + phase
    fr = (ph / (2 * np.pi)) % 1.0
    w = {"sine": np.sin(ph), "square": np.sign(np.sin(ph)),
         "sawtooth": 2 * fr - 1, "triangle": 2 * np.abs(2 * fr - 1) - 1}[kind]
    return w.astype(np.float32)


def sweep(f0, f1, n, dur, linear=False):
    tt = np.arange(n) / SR
    if linear:
        return f0 + (f1 - f0) * np.minimum(tt / max(dur, 1e-6), 1.0)
    return f0 * (max(20.0, f1) / f0) ** (np.minimum(tt, dur) / max(dur, 1e-6))


def burst(dur, ftype, f, q, peak, when, at=0.0, att=0.004, ftox=None):
    """noise burst; ftox=(f_start, f_end, sweep_dur) optional exponential sweep on the filter"""
    n = int((at + dur + 0.06) * SR)
    x = rng.uniform(-1, 1, n).astype(np.float32)
    if ftox:
        fc = sweep(ftox[0], ftox[1], n, ftox[2])
        fc[: int(at * SR)] = ftox[0]
    else:
        fc = np.full(n, float(f))
    y = svf(x, fc, q, ftype)
    y = y * exp_env(n, at, att, dur, peak)
    write(sfx, when, y)


def tone(wname, f0, f1, dur, peak, when, at=0.0, att=0.005, lp=0.0, vib=None):
    n = int((at + dur + 0.06) * SR)
    freq = sweep(f0, f1, n, dur)
    freq[: int(at * SR)] = f0
    if vib:
        hz, depth = vib
        tt = np.arange(n) / SR
        freq = freq + depth * np.sin(2 * np.pi * hz * tt)
    y = osc(wname, freq, n)
    if lp:
        y = svf(y, np.full(n, float(lp)), 0.7, "lowpass")
    write(sfx, when, y * exp_env(n, at, att, dur, peak))


def sfx_at(name, when, vol=1.0):
    if name == "thunder":
        burst(2.6, "lowpass", 260, 0.7, 0.9 * vol, when, 0.0, 0.12, ftox=(380, 70, 2.6))
        tone("sine", 50, 30, 1.8, 0.7 * vol, when + 0.05, 0.0, 0.1)
    elif name == "zip":
        d = 0.66
        n = int(0.7 * SR)
        x = rng.uniform(-1, 1, n).astype(np.float32)
        fc = sweep(900, 5200, n, 0.62)
        y = svf(x, fc, 3.0, "bandpass")
        tt = np.arange(n) / SR
        lfo = np.sign(np.sin(2 * np.pi * np.cumsum(np.where(tt < 0.62, 48 + (95 - 48) * np.minimum(tt / 0.62, 1), 95)) / SR))
        y = y * (1.0 + 0.5 * lfo)                      # square LFO on the tooth gain
        env = np.zeros(n, dtype=np.float32)
        env[: int(0.03 * SR)] = np.linspace(0, 1.1 * vol, int(0.03 * SR))
        env[int(0.03 * SR): int(0.6 * SR)] = 1.1 * vol
        k = int(0.6 * SR)
        env[k: int(0.66 * SR)] = np.linspace(1.1 * vol, 0, max(1, int(0.66 * SR) - k))
        write(sfx, when, y * env)
    elif name == "clack":
        burst(0.07, "highpass", 2400, 0.8, 1.2 * vol, when)
        tone("sine", 220, 90, 0.14, 0.9 * vol, when)
        tone("square", 1700, 900, 0.03, 0.25 * vol, when)
    elif name == "doorBang":
        burst(0.22, "lowpass", 1100, 0.7, 1.1 * vol, when)
        tone("sine", 110, 45, 0.3, 0.9 * vol, when)
        burst(0.5, "bandpass", 700, 2, 0.25 * vol, when, 0.1)
    elif name == "foot":
        burst(0.08, "lowpass", 520, 0.8, 0.5 * vol, when)
        tone("sine", 85, 50, 0.09, 0.35 * vol, when)
    elif name == "heart":
        tone("sine", 62, 38, 0.2, 1.0 * vol, when, 0.0, 0.01)
        tone("sine", 58, 36, 0.2, 0.75 * vol, when + 0.2, 0.0, 0.01)
    elif name == "wail":
        d = 2.5
        n = int((d + 0.2) * SR)
        tt = np.arange(n) / SR
        f = np.where(tt < 0.5, 560 + (610 - 560) * np.minimum(tt / 0.5, 1),
                     610 * (300 / 610) ** (np.clip(tt - 0.5, 0, None) / 1.9))
        f = f + 14 * np.sin(2 * np.pi * 5.5 * tt)
        y = osc("sawtooth", f, n)
        y = svf(y, np.full(n, 900.0), 3.0, "bandpass")
        y = svf(y, np.full(n, 1100.0), 1.0, "lowpass")
        env = np.interp(tt, [0, 0.4, 1.6, d], [0, 0.18 * vol, 0.14 * vol, 0])
        write(sfx, when, y * env)
    elif name == "tick":
        burst(0.02, "highpass", 3200, 1, 0.55 * vol, when)
        tone("sine", 1400, 900, 0.03, 0.2 * vol, when)
    elif name == "tickSlow":
        burst(0.03, "highpass", 2200, 1, 0.7 * vol, when)
        tone("sine", 900, 500, 0.06, 0.3 * vol, when)
    elif name == "lizard":
        for i in range(4):
            tone("square", 2900, 2200, 0.035, 0.12 * vol, when + i * 0.13 + (0.05 if i == 3 else 0), 0.0, 0.003, lp=5000)
    elif name == "sigh":
        burst(1.1, "bandpass", 900, 0.9, 0.35 * vol, when, 0.0, 0.35, ftox=(1100, 380, 1.1))
    elif name == "gasp":
        burst(0.35, "bandpass", 700, 1, 0.55 * vol, when, 0.0, 0.12, ftox=(400, 1500, 0.3))
    elif name == "gulp":
        tone("sine", 260, 110, 0.14, 0.5 * vol, when, 0.0, 0.01)
        tone("sine", 200, 90, 0.1, 0.35 * vol, when + 0.16, 0.0, 0.01)
    elif name == "groan":
        d = 1.5
        n = int((d + 0.2) * SR)
        tt = np.arange(n) / SR
        f = np.where(tt < 1.4, 105 + (72 - 105) * np.minimum(tt / 1.4, 1), 72) + 9 * np.sin(2 * np.pi * 7 * tt)
        y = svf(osc("sawtooth", f, n), np.full(n, 520.0), 1.0, "lowpass")
        env = np.interp(tt, [0, 0.25, 1.0, d], [0, 0.5 * vol, 0.35 * vol, 0])
        write(sfx, when, y * env)
    elif name == "belt":
        tone("triangle", 2600, 2400, 0.14, 0.3 * vol, when, 0.0, 0.002)
        tone("triangle", 3300, 3100, 0.1, 0.22 * vol, when + 0.02, 0.0, 0.002)
        burst(0.05, "highpass", 3000, 1, 0.3 * vol, when)
    elif name == "whoosh":
        burst(0.5, "bandpass", 300, 1.2, 0.9 * vol, when, 0.0, 0.18, ftox=(300, 4200, 0.45))
        tone("sine", 900, 120, 0.25, 0.4 * vol, when + 0.3)
    elif name == "meow":
        n = int(0.75 * SR)
        tt = np.arange(n) / SR
        f = np.where(tt < 0.2, 560 + (980 - 560) * np.minimum(tt / 0.2, 1),
                     980 + (520 - 980) * np.clip((tt - 0.2) / 0.4, 0, 1))
        y = svf(osc("sawtooth", f, n), np.full(n, 1300.0), 2.5, "bandpass")
        env = np.interp(tt, [0, 0.1, 0.65], [0, 0.2 * vol, 0])
        write(sfx, when, y * env)
    elif name == "drip":
        tone("sine", 1500, 700, 0.07, 0.25 * vol, when)
    else:
        print("  ? unknown sfx", name)


def note(n, t0):
    when = t0 + n["t"]
    f = mtof(n["midi"])
    dur = n["dur"]
    vol = n.get("vol", 1.0)
    if n["kind"] in ("violin", "bass"):
        m = int((dur + 1.0) * SR)
        tt = np.arange(m) / SR
        det = 7 / 1200.0                      # ±7 cents
        vib_depth = 0.0 if n["kind"] == "bass" else 14 / 1200.0
        vib = vib_depth * np.minimum(tt / 0.6, 1.0) * np.sin(2 * np.pi * 5.2 * tt)
        y = np.zeros(m, dtype=np.float32)
        for s in (-1, 1):
            y += osc("sawtooth", f * (1 + s * det + vib), m)
        y = svf(y, np.full(m, 420.0 if n["kind"] == "bass" else 2200.0), 0.6, "lowpass") * 0.5
        peak = (0.2 if n["kind"] == "bass" else 0.11) * vol
        env = np.interp(tt, [0, min(0.5, dur * 0.4), dur, dur + 0.7], [0, peak, peak, 0])
        write(music, when, y * env)
    else:                                       # flute
        m = int((dur + 0.6) * SR)
        tt = np.arange(m) / SR
        y = osc("sine", f + 7 * np.sin(2 * np.pi * 5 * tt), m) + 0.15 * osc("triangle", np.full(m, f * 2), m)
        br = rng.uniform(-1, 1, m).astype(np.float32)
        y += 0.05 * svf(br, np.full(m, f * 3), 2.0, "bandpass")
        env = np.interp(tt, [0, 0.12, dur, dur + 0.35], [0, 0.22 * vol, 0.2 * vol, 0])
        write(music, when, y * env)


def rain_bed():
    """two looping noise layers (high 1400-7500 Hz, low <500 Hz) under the RAIN_CURVE"""
    x = rng.uniform(-1, 1, N).astype(np.float32)
    hi = svf(x, np.full(N, 4500.0), 0.7, "bandpass")
    lo = svf(rng.uniform(-1, 1, N).astype(np.float32), np.full(N, 500.0), 0.7, "lowpass")
    hi = svf(hi, np.full(N, 4700.0), 0.7, "lowpass")
    g = curve_gain(A["rainCurve"])
    rain[:] = (hi * 1.0 + lo * 0.6) * g


def main():
    rain_bed()
    for e in A["sfx"]:
        sfx_at(e["name"], float(e["t"]), float(e.get("vol", 1.0)))
    for nt in A["notes"]:
        note(nt, 0.0)
    print("sfx", len(A["sfx"]), "notes", len(A["notes"]))
    mg = curve_gain(A["musicCurve"])
    bed = sfx * SFX_GAIN + music * mg * MUSIC_GAIN + rain
    bed = bed[: int(DUR * SR)]
    rms = 20 * np.log10(np.sqrt(np.mean(bed ** 2)) + 1e-12)
    print("bed rms %.2f dB  peak %.2f dB" % (rms, 20 * np.log10(np.abs(bed).max() + 1e-12)))
    bed = bed * 10 ** ((-24.0 - rms) / 20)
    bed = 0.9 * np.tanh(bed / 0.9)
    out = os.path.join(ROOT, "build", "bed.wav")
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(bed, -1, 1) * 32767).astype("<i2").tobytes())
    print("wrote %s  peak %.2f dB  rms %.2f dB" % (out, 20 * np.log10(np.abs(bed).max()),
          20 * np.log10(np.sqrt(np.mean(bed ** 2)) + 1e-12)))


if __name__ == "__main__":
    main()
