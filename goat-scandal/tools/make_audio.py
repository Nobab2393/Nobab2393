#!/usr/bin/env python3
"""Offline port of the engine's WebAudio graph (audio.ts) — music moods + SFX cues -> WAV.

Mirrors: master 0.9, music bus 0.16, sfx bus 0.55; osc()/noise() primitives; step8() mood
sequencer; every case of sfx(); CUES + MOODS from timeline.ts.
"""
import wave
import numpy as np

SR = 48000
DUR = 120.0
N = int(SR * DUR)
rng = np.random.default_rng(7)

music = np.zeros(N, dtype=np.float32)
sfx = np.zeros(N, dtype=np.float32)


def _env(n, vol, dur):
    a = max(1, min(n, int(min(0.02, dur * 0.3) * SR)))
    e = np.empty(n, dtype=np.float32)
    e[:a] = np.geomspace(1e-4, vol, a)
    if n > a:
        e[a:] = np.geomspace(vol, 1e-4, n - a)
    return e


def osc(bus, ty, f, at, dur, vol, f2=None, vib=0.0):
    i0 = int(round(at * SR))
    if i0 >= N:
        return
    n = int(dur * SR)
    trim = 0
    if i0 < 0:
        trim = -i0
        i0 = 0
    n = min(n, N - i0)
    if n <= trim:
        return
    tt = np.arange(n) / SR
    if f2:
        freq = f * (max(20.0, f2) / f) ** (tt / dur)
    else:
        freq = np.full(n, float(f), dtype=np.float64)
    if vib:
        freq = freq + vib * np.sin(2 * np.pi * 6.0 * tt)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    if ty == "sine":
        w = np.sin(ph)
    elif ty == "sawtooth":
        w = 2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    elif ty == "square":
        w = np.sign(np.sin(ph))
    elif ty == "triangle":
        w = 2.0 * np.abs(2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0) - 1.0
    else:
        w = np.sin(ph)
    w = (w * _env(n, vol, dur)).astype(np.float32)[trim:]
    bus[i0:i0 + len(w)] += w


def _svf(x, fc, q, mode):
    """Biquad (scipy) for constant cutoff, Chamberlin SVF when the cutoff sweeps."""
    if np.ptp(fc) < 0.5:
        from scipy.signal import butter, lfilter
        f0 = float(fc[0])
        bw = max(30.0, f0 / max(q, 0.5))
        lo, hi = max(20.0, f0 - bw / 2), min(SR / 2 - 200, f0 + bw / 2)
        if mode == "lowpass":
            b, a = butter(2, hi, btype="low", fs=SR)
        elif mode == "highpass":
            b, a = butter(2, lo, btype="high", fs=SR)
        else:
            b, a = butter(2, [lo, hi], btype="band", fs=SR)
        return lfilter(b, a, x)
    low = 0.0
    band = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        f = 2.0 * np.sin(np.pi * min(fc[i], SR / 6.0) / SR)
        low += f * band
        high = x[i] - low - q * band
        band += f * high
        out[i] = low if mode == "lowpass" else high if mode == "highpass" else band
    return out


def noise(bus, at, dur, vol, ty, f, f2=None, q=1.0):
    i0 = int(round(at * SR))
    if i0 >= N:
        return
    n = int(dur * SR)
    trim = 0
    if i0 < 0:
        trim = -i0
        i0 = 0
    n = min(n, N - i0)
    if n <= trim:
        return
    x = rng.uniform(-1, 1, n)
    tt = np.arange(n) / SR
    fc = np.full(n, float(f)) if not f2 else f * (float(f2) / f) ** (tt / dur)
    y = _svf(x, fc, 1.0 / max(q, 0.5), ty)
    y = (y * _env(n, vol, dur)).astype(np.float32)[trim:]
    # SVF output is quiet for narrow bands; normalise a touch
    bus[i0:i0 + len(y)] += y * (2.2 if ty == "bandpass" else 1.0)


# ---------------- SFX ----------------
def sfx_at(name, t):
    B = sfx
    o = lambda ty, f, a, d, v, f2=None, vib=0.0: osc(B, ty, f, t + a, d, v, f2, vib)
    n = lambda a, d, v, ty, f, f2=None, q=1.0: noise(B, t + a, d, v, ty, f, f2, q)
    if name == "violin":
        for f in (196, 233.1, 294):
            o("sawtooth", f, 0, 2.4, 0.07, None, 3)
            o("sawtooth", f * 1.006, 0, 2.4, 0.05, None, 3)
        o("sawtooth", 98, 0, 2.6, 0.1)
    elif name == "bleat":
        for f, v in ((260, 0.2), (520, 0.1), (780, 0.07)):
            o("sawtooth", f, 0, 0.9, v, f * 0.82, 14)
        n(0, 0.9, 0.2, "bandpass", 1100, 700, 4)
    elif name == "goatLaugh":
        for i in range(6):
            o("sawtooth", 420, i * 0.18, 0.14, 0.14, 300, 20)
            n(i * 0.18, 0.12, 0.1, "bandpass", 1300, 900, 3)
    elif name == "flash":
        n(0, 0.12, 0.5, "highpass", 3000)
        o("sine", 3500, 0, 0.3, 0.1, 6000)
    elif name == "camera":
        n(0, 0.03, 0.5, "highpass", 4000)
        n(0.05, 0.04, 0.4, "bandpass", 2500)
    elif name == "cup":
        o("sine", 1800, 0, 0.12, 0.3, 1400)
        o("sine", 2400, 0.09, 0.1, 0.2)
        n(0, 0.05, 0.3, "highpass", 3000)
        o("sine", 1700, 0.28, 0.08, 0.15)
    elif name == "cashreg":
        o("sine", 1500, 0, 0.35, 0.25)
        o("sine", 2300, 0.08, 0.5, 0.22)
        for i in range(6):
            n(i * 0.025, 0.02, 0.3, "highpass", 3500)
    elif name == "glass":
        n(0, 0.35, 0.5, "highpass", 4000, 2500)
        for i in range(6):
            o("sine", 2500 + rng.uniform() * 3000, 0.04 + i * 0.07, 0.12, 0.12)
    elif name == "murmur":
        for i in range(7):
            n(i * 0.35, 0.5, 0.1, "bandpass", 500 + i * 80, 400 + i * 50, 2)
    elif name == "typing":
        for i in range(22):
            n(i * 0.09 + rng.uniform() * 0.03, 0.02, 0.22, "highpass", 2500)
    elif name == "bus":
        n(0, 3.8, 0.12, "lowpass", 220, 260, 2)
        o("sawtooth", 60, 0, 3.8, 0.05)
    elif name == "boing":
        o("sine", 300, 0, 0.35, 0.3, 700, 8)
    elif name == "buzz":
        o("square", 140, 0, 0.18, 0.18, None, 30)
        o("square", 150, 0.22, 0.18, 0.18, None, 30)
    elif name == "spit":
        n(0, 0.45, 0.45, "bandpass", 900, 2500, 1.5)
    elif name == "flatline":
        o("sine", 1000, 0, 2.2, 0.16)
    elif name == "alarm":
        for i in range(6):
            o("square", 660 if i % 2 else 880, i * 0.25, 0.24, 0.1)
    elif name == "thunder":
        n(0, 2.4, 0.7, "lowpass", 600, 80)
        n(0, 0.2, 0.5, "highpass", 2000)
    elif name == "static":
        n(0, 0.9, 0.2, "highpass", 1500)
        o("sine", 60, 0, 0.8, 0.2)
    elif name == "pop":
        o("sine", 800, 0, 0.1, 0.3, 200)
    elif name == "brake":
        o("sawtooth", 2200, 0, 1.4, 0.07, 700)
        n(0, 1.4, 0.25, "bandpass", 3000, 1200, 6)
        o("sine", 70, 1.1, 0.3, 0.4, 40)
    elif name == "page":
        n(0, 0.25, 0.3, "bandpass", 3000, 1000, 1)
    elif name == "pat":
        o("sine", 140, 0, 0.1, 0.3, 80)
        o("sine", 140, 0.3, 0.1, 0.3, 80)
    elif name == "wind":
        n(0, 3.5, 0.18, "bandpass", 400, 900, 1)
    elif name == "clang":
        for f in (620, 1130, 1700, 2380):
            o("sine", f, 0, 0.9, 0.16)
        n(0, 0.05, 0.5, "highpass", 2000)
    elif name == "door":
        o("sawtooth", 120, 0, 0.9, 0.08, 220, 10)
        n(0, 0.9, 0.06, "bandpass", 900, 1800, 5)
        o("sine", 80, 1.0, 0.2, 0.4, 45)
    elif name == "thud":
        o("sine", 90, 0, 0.15, 0.4, 45)
    elif name == "tick":
        o("sine", 1700, 0, 0.04, 0.4)
    elif name == "clock":
        o("square", 900, 0, 0.03, 0.2)
    elif name == "whistle":
        mel = [880, 988, 1175, 988, 880, 784, 880, 1047, 880, 784]
        for i, f in enumerate(mel):
            o("sine", f, i * 0.45, 0.4, 0.14, f * 1.02, 8)
    elif name == "balloon":
        n(0, 0.9, 0.35, "highpass", 3000, 800)
        o("sawtooth", 1200, 0, 0.8, 0.05, 300)
    elif name == "trombone":
        for i, (f, a) in enumerate(((196, 0), (185, 0.5), (175, 1.0))):
            o("sawtooth", f, a, 0.45, 0.2, f * (0.7 if i == 2 else 0.98), 5)
            o("square", f * 2, a, 0.45, 0.05)
    elif name == "cuff":
        o("sine", 2800, 0, 0.05, 0.3)
        o("sine", 3300, 0.1, 0.05, 0.3)
        n(0, 0.06, 0.3, "highpass", 4000)
    elif name == "ping":
        o("sine", 1800, 0, 0.4, 0.2)
    else:
        print("  ? unknown cue", name)


# ---------------- music ----------------
R = 55.0


def hz(s, o=1):
    return R * o * 2 ** (s / 12.0)


def step8(mood, i, t):
    B = music
    bass = lambda f, d=0.2, v=0.35, ty="triangle": osc(B, ty, f, t, d, v)
    kick = lambda: osc(B, "sine", 140, t, 0.16, 0.6, 45)
    hat = lambda v=0.1: noise(B, t, 0.04, v, "highpass", 7000)
    if mood == "funk":
        dur = 60 / 112 / 2
        b = [0, 0, 7, 0, 5, 0, 3, 5][i % 8]
        bass(hz(b, 2), dur * 0.9)
        if i % 4 == 0:
            kick()
        hat(0.08 if i % 2 else 0.04)
        mel = [12, -1, 15, 12, -1, 10, 12, -1][i % 8]
        if mel >= 0:
            osc(B, "square", hz(mel, 8), t, dur * 0.7, 0.08)
        return dur
    if mood == "tense":
        dur = 60 / 120 / 2
        bass(hz([0, 0, 1, 0][i % 4], 2), dur, 0.4, "sawtooth")
        if i % 4 == 0:
            kick()
        if i % 2:
            hat(0.06)
        if i % 8 == 4:
            osc(B, "sawtooth", hz(12 + (i % 16), 4), t, dur * 3, 0.05)
        return dur
    if mood == "dread":
        if i % 4 == 0:
            osc(B, "sawtooth", hz(-12, 2), t, 2, 0.25, None, 2)
        if i % 2:
            osc(B, "sine", 1500, t, 0.03, 0.05)
        return 0.5
    if mood == "suspense":
        if i % 4 == 0:
            for s in (0, 3, 7):
                osc(B, "sawtooth", hz(s + 12, 2), t, 1.6, 0.06, None, 3)
        if i % 8 == 6:
            kick()
        return 0.43
    if mood == "drama":
        dur = 60 / 76 / 2
        if i % 8 == 0:
            for s in (0, 3, 7):
                osc(B, "sawtooth", hz(s + 12, 2), t, dur * 7, 0.05, None, 2)
        if i % 4 == 0:
            kick()
        bass(hz(0, 1), dur * 1.5, 0.35, "sine")
        return dur
    if mood == "sad":
        dur = 60 / 60 / 2
        nn = [0, 3, 7, 3, 5, 3, 2, 3][i % 8]
        osc(B, "sine", hz(nn, 4), t, dur * 1.8, 0.2)
        if i % 8 == 0:
            bass(hz(-12, 2), dur * 8, 0.3, "sine")
        return dur
    if mood == "sneaky":
        dur = 60 / 100 / 2
        nn = [0, -1, 3, -1, 5, 3, -1, 1][i % 8]
        if nn >= 0:
            osc(B, "triangle", hz(nn, 4), t, dur * 0.5, 0.35)
        if i % 4 == 2:
            hat(0.05)
        return dur
    if mood == "comic":
        dur = 60 / 128 / 2
        if i % 2 == 0:
            bass(hz([0, 7, 5, 7][int(i / 2) % 4], 2), dur * 1.4, 0.4)
        else:
            for s in (4, 7):
                osc(B, "square", hz(s, 8), t, dur * 0.5, 0.04)
        if i % 4 == 0:
            kick()
        return dur
    return 0.25


CUES = [(0.05, "violin"), (1.85, "cup"), (3.0, "flash"), (3.05, "bleat"), (7.1, "camera"), (8.0, "pat"),
        (13.0, "cashreg"), (14.6, "murmur"), (17.0, "ping"), (20.8, "glass"), (22.0, "typing"), (26.0, "bus"),
        (32.6, "boing"), (33.4, "boing"), (34.1, "boing"), (40.3, "buzz"), (41.0, "buzz"), (41.7, "buzz"),
        (42.3, "spit"), (42.7, "cup"), (44.6, "flatline"), (46.0, "alarm"), (47.2, "camera"), (48.6, "camera"),
        (49.4, "camera"), (50.2, "camera"), (54.7, "thunder"), (54.7, "camera"), (55.7, "static"), (56.2, "pop"),
        (59.9, "brake"), (63.0, "page"), (64.2, "page"), (65.4, "page"), (66.6, "page"), (70.6, "goatLaugh"),
        (72.3, "wind"), (74.2, "clang"), (75.9, "door"), (76.9, "thud"), (82.0, "tick"), (82.45, "tick"),
        (82.9, "tick"), (83.35, "tick"), (83.8, "tick"), (84.25, "tick"), (85.0, "whistle"), (93.6, "balloon"),
        (94.0, "trombone"), (102.2, "clock"), (102.7, "clock"), (103.2, "clock"), (103.7, "clock"),
        (107.9, "cuff"), (109.0, "bleat"), (118.0, "ping")]

MOODS = [(0, 4, "suspense"), (4, 22, "funk"), (22, 46, "tense"), (46, 50.8, "dread"), (52.5, 72, "drama"),
         (72, 81, "sad"), (81, 92, "sneaky"), (92, 102, "comic"), (102, 120, "funk")]


def main():
    for t, name in sorted(CUES):
        sfx_at(name, t)
        print("  cue", t, name, flush=True)
    for t0, t1, mood in MOODS:
        i, t = 0, t0 + 0.05
        while t < t1:
            d = step8(mood, i, t)
            t += d
            i += 1
        print("  mood", mood, t0, t1, "steps", i, flush=True)
    mix = (music * 0.16 + sfx * 0.55) * 0.9
    rms0 = float(np.sqrt(np.mean(mix ** 2)))
    mix *= 10 ** ((-20.0 - 20 * np.log10(rms0 + 1e-12)) / 20)  # lift bed to -20 dB RMS
    mix = 0.89 * np.tanh(mix / 0.89)                            # soft-limit, peak stays <= -1 dB
    out = "build/goat-bed.wav"
    st = np.stack([mix, mix], axis=1)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
    pk = float(np.max(np.abs(mix)))
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)
    for a, b in ((0, 22), (22, 46), (46, 55), (55, 72), (72, 92), (92, 102), (102, 120)):
        seg = mix[int(a * SR):int(b * SR)]
        print("  %5.1f-%5.1f s rms %6.2f dB" % (a, b, 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)))
    print("wrote", out, "peak %.2f dB" % (20 * np.log10(pk)), "rms %.2f dB" % rms)


if __name__ == "__main__":
    main()
