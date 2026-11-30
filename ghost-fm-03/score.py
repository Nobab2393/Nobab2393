"""Sound for রাত দুইটার ঘোষণা · পার্ট ৩ — everything except the voice is synthesised here.

Part 3 is the station at its lowest hour: the hum of the mains, a reel running out, a corridor
tube-light, and — after the announcement — the sound of a room that has stopped transmitting.
The signature from parts 1 and 2 (the tuning sweep and the two-note ding-dong) comes back at the
very end, slowed down, over a red light that will not go out.

    python3 score.py                 # build/mix.wav, then mux it into build/video.mp4
    python3 score.py --bed-only      # build/bed.wav, for a quick listen
"""

import argparse
import json
import math
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
SR = 48000
RNG = np.random.default_rng(1111)


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


# --------------------------------------------------------------------------- little synths
def env(n, a=0.004, d=0.2, s=0.0, r=0.05, hold=0.0):
    """Attack / decay / sustain / release envelope in samples."""
    a_n, d_n = max(1, int(a * SR)), max(1, int(d * SR))
    h_n, r_n = int(hold * SR), max(1, int(r * SR))
    out = np.zeros(n, np.float32)
    i = 0
    for seg, shape in ((a_n, "lin"), (d_n, "dec"), (h_n, "flat"), (r_n, "lin")):
        j = min(n, i + seg)
        if j <= i:
            continue
        k = j - i
        if shape == "lin":
            out[i:j] = np.linspace(0, 1, k)
        elif shape == "dec":
            out[i:j] = np.exp(-np.linspace(0, 4, k))
        else:
            out[i:j] = 1.0 if shape == "flat" else np.linspace(1, 0, k)
        i = j
    return out


def onepole(x, cut, mode="low"):
    """A cheap one-pole filter; good enough for rain and muffled phones."""
    a = math.exp(-2 * math.pi * cut / SR)
    y = np.empty_like(x)
    acc = 0.0
    if mode == "low":
        for i, v in enumerate(x):
            acc = (1 - a) * v + a * acc
            y[i] = acc
    else:
        prev = 0.0
        for i, v in enumerate(x):
            acc = (1 - a) * v + a * acc
            y[i] = v - acc
            prev = v
    return y


def noise(n, colour="pink"):
    w = RNG.normal(0, 1, n).astype(np.float32)
    if colour == "pink":
        w = onepole(w, 900) * 3.0 + onepole(w, 5000) * 0.6
    return w


def rain(dur, level=1.0):
    n = int(dur * SR)
    w = noise(n, "pink") * 0.55 + onepole(noise(n), 120, "high") * 0.18
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * 0.07 * np.arange(n) / SR)
    return (w * lfo * level).astype(np.float32)


def room(dur, level=0.05):
    n = int(dur * SR)
    return (onepole(noise(n), 200) * 4.0 * level).astype(np.float32)


def tick(level=1.0, pitch=1.0):
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    click = onepole(RNG.normal(0, 1, n).astype(np.float32), 3000, "high") * np.exp(-t * 180)
    body = np.sin(2 * np.pi * 2200 * pitch * t) * np.exp(-t * 90) * 0.25
    return ((click + body) * level).astype(np.float32)


def ring(dur=2.6, level=1.0, pitch=1.0, muffle=0):
    """The 11:11 ring: two tones alternating in short bursts, like an old handset."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    burst, gap = 0.34, 0.20
    i = 0.0
    while i < dur:
        m = (t >= i) & (t < min(dur, i + burst))
        if m.any():
            tt = t[m] - i
            f = (440 if int(i / (burst + gap)) % 2 == 0 else 480) * pitch
            e = np.minimum(1, tt / 0.01) * np.exp(-tt * 5.5)
            out[m] += (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * 2 * f * tt)) * e
        i += burst + gap
    if muffle:
        out = onepole(out, muffle)
    return (out * 0.32 * level).astype(np.float32)


def beep(dur=0.16, f=1000.0, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 6) * 0.30 * level).astype(np.float32)


def thump(f=70.0, dur=0.35, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t * np.exp(-t * 1.5)) * np.exp(-t * 9) * level).astype(np.float32)


def heartbeat(dur, bpm=64.0, level=1.0):
    n = int(dur * SR)
    out = np.zeros(n, np.float32)
    beat = 60.0 / bpm
    t = 0.0
    while t < dur:
        i = int(t * SR)
        for off, g in ((0.0, 1.0), (0.16, 0.55)):
            j = i + int(off * SR)
            if j < n:
                s = thump(58.0 + 4 * g, 0.30, g * level * 0.5)
                k = min(n - j, len(s))
                out[j:j + k] += s[:k]
        t += beat
        bpm = min(128.0, bpm * 1.035)
        beat = 60.0 / bpm
    return out


def creak(dur=0.9, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 240 + 160 * np.sin(2 * np.pi * 0.7 * t) + 40 * np.sin(2 * np.pi * 5.5 * t)
    wob = np.sin(2 * np.pi * np.cumsum(f) / SR)
    grind = onepole(RNG.normal(0, 1, n).astype(np.float32), 1400, "high") * 0.35
    return ((wob * 0.25 + grind) * np.exp(-t * 1.6) * 0.4 * level).astype(np.float32)


def paper(dur=0.5, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    grains = onepole(RNG.normal(0, 1, n).astype(np.float32), 4200, "high")
    am = (np.sin(2 * np.pi * 17 * t) > 0.2).astype(np.float32)
    return (grains * am * np.exp(-t * 3.2) * 0.5 * level).astype(np.float32)


def gravel(dur=0.55, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    grit = onepole(RNG.normal(0, 1, n).astype(np.float32), 2600) * np.exp(-t * 14)
    low = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 26) * 0.4
    return ((grit + low) * 0.5 * level).astype(np.float32)


def bird(dur=0.4, base=2600.0, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = base * (1 + 0.35 * np.sin(2 * np.pi * 9 * t)) * (1 + 0.1 * np.sin(2 * np.pi * 3 * t))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 0.16 * level).astype(np.float32)


def piano(f, dur=2.4, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    for k, g in ((1, 1.0), (2, 0.42), (3, 0.18), (4, 0.09), (5, 0.04)):
        s += g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.1 + 0.45 * k))
    return (s * 0.16 * level).astype(np.float32)


def drone(dur, f=55.0, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) * 0.5 + np.sin(2 * np.pi * f * 1.005 * t) * 0.5
         + np.sin(2 * np.pi * f * 2.01 * t) * 0.16)
    lfo = 0.7 + 0.3 * np.sin(2 * np.pi * 0.06 * t)
    return (s * lfo * 0.10 * level).astype(np.float32)


def swell(dur, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    for f in (220.0, 261.63, 329.63, 440.0):
        s += np.sin(2 * np.pi * f * t) * 0.25
    return (s * np.linspace(0, 1, n) ** 2 * 0.12 * level).astype(np.float32)


def siren(dur, level=1.0):
    """A distance-flattened two-tone — the sound of the street, not of the car."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 620.0 + 240.0 * np.sin(2 * np.pi * 0.55 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.35 * np.sin(2 * ph)) * 0.16
    env = np.minimum(1.0, np.minimum(t / 0.5, (dur - t) / 0.8))
    return (s * np.clip(env, 0, 1) * level).astype(np.float32)


# --------------------------------------------------------------------------- assembly
def static_bed(dur, level=1.0):
    """A carrier with nothing on it: filtered noise, slowly breathing."""
    k = int(dur * SR)
    x = noise(k, "white")
    y = onepole(x, 2600.0)
    y = y - onepole(y, 420.0)
    y = y * (0.75 + 0.25 * np.sin(np.linspace(0, 7.0, k)))
    return y / max(1e-6, np.abs(y).max()) * level


def tick_loop(dur, rate=1.0, level=1.0):
    """A clock: one tick a second, with the escapement audible."""
    k = int(dur * SR)
    out = np.zeros(k, np.float32)
    step = int(SR / rate)
    one = tick(1.0, 1.0)
    for i in range(0, k - step, step):
        m = min(len(one), k - i)
        out[i:i + m] += one[:m]
    return out / max(1e-6, np.abs(out).max()) * level


def dj_wind(dur, level=1.0):
    k = int(dur * SR)
    y = onepole(noise(k, "pink"), 700.0)
    y = y * np.linspace(0.4, 1.0, k) * np.linspace(1.0, 0.35, k)
    return y / max(1e-6, np.abs(y).max()) * level


def dj_fox(dur, level=1.0):
    """One sharp animal cry, far off — the kind a village night is full of."""
    k = int(dur * SR)
    t = np.arange(k) / SR
    f = 780 + 220 * np.sin(2 * np.pi * 2.2 * t)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 6.0)
    return (x / max(1e-6, np.abs(x).max()) * level).astype(np.float32)


def place(buf, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i < 0:
        sig = sig[-i:]
        i = 0
    if i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    if n <= 0:
        return
    l = math.sqrt(max(0.0, 0.5 * (1 - pan)))
    r = math.sqrt(max(0.0, 0.5 * (1 + pan)))
    buf[i:i + n, 0] += sig[:n] * gain * l
    buf[i:i + n, 1] += sig[:n] * gain * r


def build_bed(tl, verbose=True):
    """The dark bed: mains hum, a reel running down, and one room at the end of its shift."""
    total = tl["total"]
    n = int(total * SR)
    buf = np.zeros((n, 2), np.float32)
    b = {x["id"]: x for x in tl["beats"]}

    def at(key, frac=0.0):
        return b[key]["at"] + frac * b[key]["dur"]

    def sweep(dur=1.6, level=1.0):
        """A tuning knob crossing the band: noise whose centre frequency drifts."""
        k = int(dur * SR)
        x = noise(k, "white")
        out = np.zeros(k, np.float32)
        block = int(0.02 * SR)
        for i in range(0, k - block, block):
            out[i:i + block] = onepole(x[i:i + block], 400 + 2400 * (i / k))
        envl = np.linspace(0.10, 0.9, k) * np.linspace(1.0, 0.15, k)
        return out * envl / max(1e-6, np.abs(out * envl).max()) * level

    def dingdong(level=1.0, slow=1.0):
        a = beep(0.55 * slow, 1046.5 / slow, 0.9) * 0.55 + beep(0.55 * slow, 2093.0 / slow, 0.4) * 0.25
        c = beep(0.85 * slow, 784.0 / slow, 0.7) * 0.55 + beep(0.85 * slow, 1568.0 / slow, 0.3) * 0.22
        return np.concatenate([a, np.zeros(int(0.12 * slow * SR), np.float32), c])

    def mains(dur, level=1.0):
        """The building's own 50 Hz, and the third harmonic that makes it sound like a room."""
        k = int(dur * SR)
        t = np.arange(k, dtype=np.float32) / SR
        x = (np.sin(2 * np.pi * 50.0 * t) * 0.6 + np.sin(2 * np.pi * 150.0 * t) * 0.22
             + np.sin(2 * np.pi * 100.0 * t) * 0.12)
        x += noise(k, "pink") * 0.10
        fade = np.minimum(1.0, np.minimum(t * 2.0, (dur - t) * 2.0))
        return x * fade / max(1e-6, np.abs(x * fade).max()) * level

    def reel(dur, level=1.0):
        """A reel turning, with the head bumping the spool once a revolution."""
        k = int(dur * SR)
        x = np.zeros(k, np.float32)
        t = np.arange(k, dtype=np.float32) / SR
        x += np.sin(2 * np.pi * 42.0 * t) * 0.10
        x += noise(k, "pink") * 0.06
        for i in range(int(dur / 1.9) + 1):
            i0 = int(i * 1.9 * SR)
            if i0 >= k:
                break
            bump = thump(58, 0.16, 0.5)
            m = min(k - i0, len(bump))
            x[i0:i0 + m] += bump[:m] * 0.6
        fade = np.minimum(1.0, np.minimum(t * 3.0, (dur - t) * 1.5))
        return x * fade / max(1e-6, np.abs(x * fade).max()) * level

    def buzbuzz(dur, level=1.0):
        """A tube light: 100 Hz with a rasp on it, and the flicker in the level."""
        k = int(dur * SR)
        t = np.arange(k, dtype=np.float32) / SR
        x = (np.sin(2 * np.pi * 100.0 * t) + 0.4 * np.sin(2 * np.pi * 300.0 * t))
        x *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)
        x += noise(k, "white") * 0.03
        fade = np.minimum(1.0, np.minimum(t * 4.0, (dur - t) * 2.0))
        return x * fade / max(1e-6, np.abs(x * fade).max()) * level

    def birdcall(level=1.0, spread=1.0):
        out = np.zeros(int(1.6 * SR), np.float32)
        for j, (f0, t0) in enumerate(((2400, 0.0), (2900, 0.28), (2150, 0.72), (2650, 1.05))):
            sig = bird(0.26, f0 * spread, 0.7)
            i = int(t0 * SR)
            m = min(len(sig), len(out) - i)
            if m > 0:
                out[i:i + m] += sig[:m]
        return out / max(1e-6, np.abs(out).max()) * level

    # ---- the building, all night
    place(buf, mains(total + 0.5, 1.0), 0.0, 0.10)
    place(buf, static_bed(total, 0.8), 0.0, 0.030)
    place(buf, drone(total, 44.0, 1.0), 0.4, 0.13)
    place(buf, drone(total, 66.0, 0.6), 0.4, 0.07)

    # ---- the open: the knob crossing the band, then the hook
    place(buf, sweep(1.7, 1.0), 0.15, 0.30)
    place(buf, dingdong(0.9), tl["beats"][0]["at"] - 0.55, 0.13, pan=0.1)
    place(buf, thump(46, 1.6, 1.0), at("b01", 0.34), 0.34)
    place(buf, thump(52, 1.2, 1.0), at("b01", 0.78), 0.22)

    # ---- b02/b03 · the corridor, the peon, and 1995
    place(buf, buzbuzz(6.0, 1.0), at("b02") - 0.4, 0.10)
    place(buf, gravel(0.5, 1.0), at("b02", 0.06), 0.10, pan=-0.2)
    place(buf, gravel(0.5, 1.0), at("b02", 0.62), 0.07, pan=0.2)
    place(buf, drone(b["b02"]["dur"] + 1.0, 37.0, 0.8), at("b02") - 0.2, 0.12)
    place(buf, buzbuzz(5.0, 0.8), at("b03") - 0.2, 0.07)
    place(buf, piano(196.0, 3.4, 0.8), at("b03", 0.12), 0.10, pan=-0.15)
    place(buf, piano(147.0, 3.8, 0.7), at("b03", 0.55), 0.09, pan=0.15)
    place(buf, thump(40, 1.4, 1.0), at("b03", 0.86), 0.16)

    # ---- b04/b05 · the night she stopped, and the boy who did not
    place(buf, static_bed(b["b04"]["dur"] + 1.2, 0.9), at("b04") - 0.3, 0.075)
    place(buf, reel(b["b05"]["dur"] + 0.8, 1.0), at("b05") - 0.3, 0.10)
    place(buf, drone(b["b05"]["dur"] + 0.6, 33.0, 0.9), at("b05") - 0.2, 0.14)
    place(buf, heartbeat(6.0, 58.0, 1.0), at("b05", 0.55), 0.16)
    place(buf, piano(174.6, 4.2, 0.7), at("b05", 0.20), 0.075, pan=-0.2)

    # ---- b06/b07 · the choice, and the walk to the microphone
    place(buf, swell(2.6, 0.9), at("b06", 0.62), 0.16)
    place(buf, heartbeat(b["b06"]["dur"] + 0.4, 66.0, 1.0), at("b06", 0.30), 0.14)
    place(buf, creak(1.1, 1.0), at("b07", 0.10), 0.12, pan=-0.25)
    place(buf, creak(0.9, 1.0), at("b07", 0.44), 0.09, pan=0.2)
    place(buf, paper(0.6, 1.0), at("b07", 0.70), 0.08, pan=0.25)
    place(buf, drone(b["b07"]["dur"] + 1.4, 29.0, 1.0), at("b07") - 0.3, 0.17)

    # ---- b08 · the announcement: everything goes out from under it
    a0 = at("b08")
    q0, q1 = int((a0 - 0.25) * SR), int((a0 + b["b08"]["dur"] * 0.55) * SR)
    buf[q0:q1] *= 0.42                  # the room holds its breath while he reads the name
    place(buf, drone(b["b08"]["dur"] + 0.8, 24.5, 1.0), a0 - 0.1, 0.22)
    place(buf, thump(34, 2.6, 1.0), at("b08", 0.52), 0.42)

    # ---- b09 · the static stops: 2.4 s of nothing, then one tired voice
    g0 = int((at("b09") - 0.05) * SR)
    g1 = int((at("b09") + b["b09"]["dur"] + 0.15) * SR)
    seg = buf[g0:g1].copy()
    buf[g0:g1] = seg * 0.16             # the bed drops away for the answer
    place(buf, piano(130.8, 5.2, 0.9), at("b09") - 0.15, 0.13, pan=-0.10)
    place(buf, piano(196.0, 4.4, 0.6), at("b09") + 0.75, 0.075, pan=0.12)

    # ---- b10 · the dial dies, and the first bird
    place(buf, tick(1.0, 1.0), at("b10", 0.06), 0.14, pan=0.2)
    place(buf, tick(0.9, 0.8), at("b10", 0.16), 0.11, pan=0.2)
    place(buf, tick(0.7, 0.6), at("b10", 0.26), 0.08, pan=0.2)
    place(buf, beep(0.10, 720, 0.7), at("b10", 0.36), 0.12)
    place(buf, birdcall(0.9), at("b10", 0.60), 0.10, pan=0.35)
    place(buf, piano(155.6, 5.0, 0.7), at("b10", 0.30), 0.085, pan=0.10)

    # ---- b11/b12 · the new voice, the light, the sky
    place(buf, swell(3.2, 1.0), at("b11") - 0.5, 0.20)
    place(buf, drone(b["b11"]["dur"] + b["b12"]["dur"] + 3.0, 18.0, 1.0), at("b11") - 0.4, 0.20)
    place(buf, birdcall(1.0), at("b11", 0.70), 0.13, pan=-0.3)
    place(buf, birdcall(0.8, 1.1), at("b12", 0.55), 0.10, pan=0.3)
    place(buf, static_bed(3.4, 0.7), at("b12") + 0.9, 0.10)

    # ---- the cut: the picture tears, the carrier drops, then true silence
    place(buf, beep(0.12, 1100, 1.0), tl["black_at"] - 0.46, 0.55)
    i = int((tl["black_at"] - 0.05) * SR)
    buf[i:i + int(1.00 * SR)] *= 0.0
    place(buf, thump(38, 2.2, 1.0), tl["black_at"] + 0.05, 0.78)
    place(buf, dingdong(0.8, slow=1.55), tl["card_at"] + 0.05, 0.20)
    place(buf, swell(2.4, 0.9), tl["card_at"], 0.55)
    place(buf, static_bed(max(1.0, tl["total"] - tl["card_at"] - 0.3), 0.6),
          tl["card_at"] + 0.25, 0.10)
    place(buf, drone(tl["total"] - tl["card_at"], 41.0, 0.8), tl["card_at"] + 0.2, 0.17)
    return buf


def onset_of(x, thr_db=-32.0):
    """First window with real level — measured the same way verify.py hears a line start."""
    win = int(0.02 * SR)
    n = len(x) // win
    if not n:
        return 0
    env = np.abs(x[:n * win]).reshape(n, win).max(axis=1)
    db = 20 * np.log10(np.maximum(env, 1e-9))
    hit = np.nonzero(db > thr_db)[0]
    return int(hit[0]) * win if len(hit) else 0


FILTERS = {
    # the caller, through a cheap handset in a village at night
    "mitu": ",highpass=f=320,lowpass=f=3400,"
            "acompressor=threshold=0.12:ratio=3.2:attack=3:release=90,"
            "aecho=0.55:0.35:120:0.22,volume=1.06",
    # the peon: older, closer, half a whisper, a corridor behind him
    "jalil": ",asetrate=%d,aresample=%d,atempo=1.1111,highpass=f=150,lowpass=f=4200,"
             "aecho=0.4:0.3:70:0.12,volume=1.04" % (int(SR * 0.90), SR),
    # 2010 on a 1978 tape, and the tired voice that answers the announcement:
    # the same throat as the RJ, pitched down a little and rolled off at the top
    "rahmat": ",asetrate=%d,aresample=%d,atempo=1.0638,highpass=f=170,lowpass=f=3300,"
              "aecho=0.55:0.42:110|230:0.20|0.09,volume=1.02" % (int(SR * 0.93), SR),
    # the new voice on the carrier: the RJ's own clip, turned cold — narrow, thin, no bottom
    "cold": ",highpass=f=520,lowpass=f=5000,"
            "equalizer=f=1600:t=q:w=1.6:g=3.2,"
            "aecho=0.7:0.45:70|190:0.13|0.05,"
            "acompressor=threshold=0.10:ratio=4.0:attack=2:release=70,volume=1.10",
}


def narration_track(tl):
    n = int(tl["total"] * SR)
    buf = np.zeros((n, 2), np.float32)
    tmp = os.path.join(BUILD, "sped.wav")
    for item in tl["narration"]:
        extra = FILTERS.get(item.get("who"), "")
        subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", item["path"],
                        "-filter:a", ("atempo=%0.3f,highpass=f=85,"
                                     "equalizer=f=300:t=q:w=1.0:g=-1.5,"
                                     "equalizer=f=2800:t=q:w=1.2:g=2.4,"
                                     "acompressor=threshold=0.20:ratio=2.2:attack=6:release=140,"
                                     "alimiter=limit=0.95" + extra)
                                     % item.get("speed", tl["speed"]),
                        "-ar", str(SR), "-ac", "1", tmp], check=True)
        raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", tmp, "-f", "s16le", "-ac", "1",
                              "-ar", str(SR), "-"], capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
        x /= max(1e-6, np.abs(x).max()) / 0.92
        head = min(0.60, onset_of(x) / SR)
        place(buf, x, item["at"] - head, 1.0)
    return buf


def mux(video, audio, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", video, "-i", audio,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", out], check=True)


def duck(voice, depth=0.70, win=0.02):
    """Pull the bed down under every syllable, so the words always win."""
    w = int(win * SR)
    n = len(voice) // w
    env = np.abs(voice[:n * w]).reshape(n, w, 2).max(axis=(1, 2))
    env = np.convolve(env, np.ones(9) / 9.0, mode="same")
    g = 1.0 - depth * np.clip(env / max(1e-6, env.max() * 0.30), 0.0, 1.0)
    out = np.repeat(g, w)
    if len(out) < len(voice):
        out = np.concatenate([out, np.full(len(voice) - len(out), out[-1])])
    return out[:len(voice)][:, None]


def write_wav(path, buf):
    import wave
    x = np.clip(buf, -1.0, 1.0)
    pcm = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--bed-only", action="store_true")
    ap.add_argument("--video", default=os.path.join(BUILD, "video.mp4"))
    ap.add_argument("--out", default=None)
    a = ap.parse_args()

    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    bed = build_bed(tl)
    if a.bed_only:
        peak = np.abs(bed).max()
        write_wav(os.path.join(BUILD, "bed.wav"), bed / max(1e-6, peak) * 0.6)
        print("build/bed.wav  %.2f s  peak %.2f" % (len(bed) / SR, peak))
        raise SystemExit

    voice = narration_track(tl)
    mix = voice * 0.96 + bed * duck(voice) * 0.36
    mix = np.tanh(mix * 1.03)
    peak = np.abs(mix).max()
    mix *= 0.93 / max(1e-6, peak)
    write_wav(os.path.join(BUILD, "mix.wav"), mix)
    print("build/mix.wav  %.2f s  voice peak %.2f  mix peak %.2f" %
          (len(mix) / SR, np.abs(voice).max(), np.abs(mix).max()))

    out = a.out or os.path.join(HERE, "raat-dutar-ghoshona-p3-1080x1920.mp4")
    mux(a.video, os.path.join(BUILD, "mix.wav"), out)
    print("wrote", out)
