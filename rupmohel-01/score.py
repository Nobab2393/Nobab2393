"""Sound for রূপমহল · পর্ব ১ — everything except the voice is synthesised here.
A theatre that has lost its roof, four children with invented jobs, and an island that turns out
to be a raft. So the bed is a warm one: a hall with the fan turning in it, a four-note theme on a
cheap piano that the children keep getting wrong, a rickshaw bell in the lane, water under
everything from the ghat onwards, and — when the island finally sails — the theme, played right.

    python3 score.py                 # build/mix.wav, then mux it into the picture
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


def bell(f=1568.0, dur=1.6, level=1.0):
    """A thin silver ring — the bracelet going back on a wrist."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    for k, g, d in ((1.0, 1.0, 3.2), (2.02, 0.5, 4.6), (3.01, 0.28, 6.4), (4.7, 0.14, 9.0)):
        x += g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d)
    x *= np.minimum(1.0, t / 0.004)
    return (x / max(BELOW, np.abs(x).max()) * level).astype(np.float32)


def latch(level=1.0):
    """Iron: a handle turned, and the bolt letting go inside the door."""
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    clank = onepole(noise(n, "white"), 5200, "high") * np.exp(-t * 60)
    ring = (np.sin(2 * np.pi * 412 * t) + 0.6 * np.sin(2 * np.pi * 661 * t)) * np.exp(-t * 16)
    thud = np.sin(2 * np.pi * 74 * t) * np.exp(-t * 20) * 0.7
    x = clank * 0.5 + ring * 0.30 + thud
    return (x / max(BELOW, np.abs(x).max()) * level).astype(np.float32)


def twin_clocks(dur, level=1.0, period=0.92, offset=0.31):
    """Two wall clocks, a third of a beat apart, both skipping every tenth tick."""
    a = clock_ticks(dur, period, 1.0, skip_every=10)
    b = clock_ticks(max(0.4, dur - offset), period * 1.045, 1.0, skip_every=10)
    n = int(dur * SR)
    out = np.zeros(n, np.float32)
    out[:len(a)] += a * 0.72
    i = int(offset * SR)
    m = min(len(b), n - i)
    out[i:i + m] += b[:m] * 0.45
    return out / max(BELOW, np.abs(out).max()) * level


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



# --------------------------------------------------------------------------- the film's own sounds
BELOW = 1e-9


def knock(level=1.0, pitch=1.0):
    """A knuckle on the mouthpiece of a cheap handset: a click with a little body behind it."""
    n = int(0.30 * SR)
    t = np.arange(n) / SR
    click = noise(n, "white") * np.exp(-t * 150.0)
    body = np.sin(2 * np.pi * 180.0 * pitch * t) * np.exp(-t * 22.0) * 0.55
    body += np.sin(2 * np.pi * 430.0 * pitch * t) * np.exp(-t * 40.0) * 0.22
    x = (click * 0.5 + body) * env(n, a=0.0008, d=0.28, r=0.02)
    x = onepole(x, 2600.0, "low")
    echo = np.zeros(n + int(0.27 * SR), np.float32)
    for delay, gain in ((0.0, 1.0), (0.13, 0.26), (0.27, 0.10)):
        i = int(delay * SR)
        echo[i:i + n] += x * gain
    return echo / max(BELOW, np.abs(echo).max()) * level


def mains(dur, level=1.0, f=50.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) * 0.6 + np.sin(2 * np.pi * f * 2 * t) * 0.25
    x += np.sin(2 * np.pi * f * 3 * t + 0.7) * 0.10
    x += noise(n, "pink") * 0.05
    return x / max(BELOW, np.abs(x).max()) * level


def clock_ticks(dur, period=0.92, level=1.0, skip_every=10):
    """The signature from all three parts: every tenth tick is missing."""
    n = int(dur * SR)
    out = np.zeros(n, np.float32)
    k = 0
    t = 0.0
    while t < dur - 0.3:
        if (k + 1) % skip_every:
            x = tick(1.0, 1.0 if k % 2 == 0 else 1.14)
            i = int(t * SR)
            m = min(len(x), n - i)
            if m > 0:
                out[i:i + m] += x[:m] * (1.0 if k % 2 == 0 else 0.8)
        k += 1
        t += period
    return out / max(BELOW, np.abs(out).max()) * level


def hiss(dur, level=1.0, cut=2600.0):
    n = int(dur * SR)
    x = onepole(noise(n, "white"), cut, "low")
    return x / max(BELOW, np.abs(x).max()) * level


def hum(dur, level=1.0, notes=(392.0, 349.2, 329.6, 293.7, 261.6, 293.7, 329.6, 261.6)):
    """A mother's lullaby, remembered rather than sung: one soft vowel, no words."""
    n = int(dur * SR)
    out = np.zeros(n, np.float32)
    step = 0.62
    t = 0.0
    i = 0
    while t < dur - step:
        f = notes[i % len(notes)]
        k = int(step * 1.25 * SR)
        tt = np.arange(k) / SR
        vib = 1.0 + 0.006 * np.sin(2 * np.pi * 4.6 * tt)
        x = np.sin(2 * np.pi * f * tt * vib) * 0.6
        x += np.sin(2 * np.pi * f * 2 * tt) * 0.16
        x += np.sin(2 * np.pi * f * 3 * tt) * 0.06
        x *= np.minimum(1.0, tt / 0.09) * np.exp(-tt * 1.7)
        e = int(t * SR)
        m = min(k, n - e)
        if m > 0:
            out[e:e + m] += x[:m]
        t += step
        i += 1
    out = onepole(out, 1500.0, "low")
    return out / max(BELOW, np.abs(out).max()) * level


def riser(dur, level=1.0):
    n = int(dur * SR)
    x = noise(n, "white")
    k = int(0.03 * SR)
    out = np.zeros(n, np.float32)
    for i in range(0, n - k, k):
        f = 300.0 + 3200.0 * (i / n) ** 2
        out[i:i + k] = onepole(x[i:i + k], f)
    ramp = np.linspace(0.02, 1.0, n) ** 2.2
    low = np.sin(2 * np.pi * np.linspace(38, 74, n) / SR * np.arange(n)) * 0.35
    y = (out + low) * ramp
    return y / max(BELOW, np.abs(y).max()) * level


def pad(dur, f=110.0, level=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t + 0.4)
    x += 0.25 * np.sin(2 * np.pi * f * 2.01 * t + 1.1)
    e = np.minimum(1.0, t / 1.2) * np.minimum(1.0, (dur - t) / 1.6)
    return x * e / max(BELOW, np.abs(x * e).max()) * level


# the knocks, as they land in the picture: shot -> offsets from the cut (mirrors film.KNOCKS)
KNOCKS = {"s06": [0.45, 1.55], "s07": [0.10, 0.95], "s08": [0.40, 1.30, 2.10, 2.70],
          "s20": [0.30, 0.62, 0.92, 1.38, 1.66, 2.06, 2.52, 2.92, 3.30, 3.72, 4.10]}
MORSE_END = 2.10          # after the last dash the line goes quiet, then one more knock


def build_bed(tl, verbose=True):
    """The hall, the lane, the river — and one four-note figure that keeps coming back."""
    total = tl["total"]
    n = int(total * SR)
    buf = np.zeros((n, 2), np.float32)
    b = {x["id"]: x for x in tl["beats"]}

    def at(key, frac=0.0):
        return b[key]["at"] + frac * b[key]["dur"]

    def dur(key):
        return b[key]["dur"]

    def theme(t0, level=0.15, spread=0.0, notes=(261.6, 392.0, 440.0, 329.6)):
        """Four notes on an old upright — the theatre's own signature."""
        for i, f in enumerate(notes):
            place(buf, piano(f, 2.8, level), t0 + i * (0.56 + spread), 1.0, pan=-0.2 + 0.13 * i)

    def quiet(t0, t1, to=0.22):
        i0, i1 = int(t0 * SR), int(t1 * SR)
        i0, i1 = max(0, i0), min(n, i1)
        if i1 > i0:
            buf[i0:i1] *= np.linspace(1.0, to, i1 - i0)[:, None]

    # 1. the hall itself: room, the wiring in the walls, the ceiling fan
    place(buf, room(total, 0.055), 0.0, 1.0)
    place(buf, mains(total, 0.10), 0.0, 1.0)
    place(buf, hiss(total, 0.030, 700.0), 0.0, 1.0)
    place(buf, drone(total, 58.0, 0.045), 0.0, 1.0)
    for k in range(int(total / 1.05) + 1):
        place(buf, tick(0.10, 0.55), k * 1.05, 0.34, pan=-0.35)   # the fan's slow bearing

    # 2. the lane outside, in the morning: sparrows, a bell, and the theme, half remembered
    for k in range(7):
        place(buf, bird(0.34, 2450.0 + 160.0 * k, 0.13), at("b01") + 0.7 + k * 1.35,
              1.0, pan=(-0.7 if k % 2 else 0.7))
    place(buf, bell(1450.0, 1.1, 0.13), at("b01") + 2.2, 1.0, pan=0.5)
    place(buf, bell(1230.0, 0.9, 0.09), at("b01") + 2.62, 1.0, pan=0.5)
    theme(at("b01") + 1.10, 0.11)
    place(buf, swell(3.4, 0.20), at("b01") + 2.6, 1.0)

    # 3. the script he cannot finish: paper, the stool, and a low worry under it
    p0 = at("b02") + 0.25
    place(buf, paper(0.55, 0.40), p0, 1.0)
    place(buf, paper(0.45, 0.30), p0 + 1.6, 1.0)
    place(buf, creak(0.7, 0.22), at("b02") + 0.15, 1.0)
    place(buf, pad(8.0, 110.0, 0.16), at("b02") - 0.30, 1.0)
    place(buf, piano(146.8, 3.2, 0.13), at("b02") + 1.10, 1.0)
    place(buf, piano(174.6, 3.4, 0.11), at("b02") + 2.75, 1.0)
    place(buf, piano(130.8, 4.0, 0.10), at("b02") + 4.40, 1.0)

    # 4. the shout: everything bright for two seconds, then the hall again
    s0 = at("b03") + 0.10
    place(buf, riser(min(1.6, dur("b03") * 0.5), 0.20), at("b03") - 0.20, 1.0)
    place(buf, piano(523.3, 1.4, 0.20), s0, 1.0)
    place(buf, piano(392.0, 1.6, 0.16), s0 + 0.32, 1.0)
    place(buf, thump(62.0, 0.40, 0.24), s0 + 0.05, 1.0)

    # 5. the empty hall: the sound is taken away, and there is a drip in it
    quiet(at("b04") - 0.15, at("b04") + 1.5, 0.26)
    place(buf, pad(7.0, 65.4, 0.20), at("b04") + 0.20, 1.0)
    place(buf, piano(98.0, 3.6, 0.12), at("b04") + 0.70, 1.0)
    for k in range(4):
        place(buf, tick(0.14, 0.42), at("b04") + 2.30 + k * 1.55, 1.0, pan=0.3)
    place(buf, bird(0.30, 2700.0, 0.09), at("b04") + 3.60, 1.0, pan=-0.6)

    # 6. the queen: three bells, and the theme played badly on purpose
    q0 = at("b05") + 0.05
    for i, f in enumerate((1568.0, 2093.0, 2637.0)):
        place(buf, bell(f, 1.5, 0.16), q0 + i * 0.19, 1.0, pan=-0.3 + 0.3 * i)
    place(buf, piano(392.0, 1.2, 0.15), q0 + 0.55, 1.0)
    place(buf, piano(440.0, 1.2, 0.13), q0 + 0.80, 1.0)
    place(buf, piano(523.3, 2.0, 0.12), q0 + 1.05, 1.0)

    # 7. three investigations: footsteps, a magnifier, and one chocolate wrapper
    for k in range(16):
        place(buf, tick(0.07, 1.1 + 0.03 * k), at("b06") + 0.20 + k * 0.42, 0.5, pan=-0.4 + 0.05 * k)
    place(buf, paper(0.40, 0.34), at("b06") + 0.90, 1.0)
    place(buf, bell(2349.0, 1.0, 0.12), at("b06") + 3.30, 1.0, pan=0.4)
    place(buf, piano(196.0, 1.6, 0.13), at("b06") + 3.55, 1.0)
    place(buf, piano(233.1, 1.6, 0.12), at("b06") + 3.80, 1.0)
    place(buf, piano(174.6, 2.6, 0.12), at("b06") + 4.10, 1.0)
    place(buf, creak(1.0, 0.30), at("b06") + 0.78 * dur("b06"), 1.0)

    # 8. the other side of the canvas: the theme, going up, and a bell on the word island
    d0 = at("b07") + 0.10
    place(buf, swell(4.2, 0.26), d0, 1.0)
    for i, f in enumerate((196.0, 246.9, 293.7, 392.0)):
        place(buf, piano(f, 2.6, 0.14), d0 + 0.40 + i * 0.62, 1.0, pan=-0.2 + 0.13 * i)
    place(buf, bell(1760.0, 2.0, 0.18), at("b07") + 0.52 * dur("b07"), 1.0)

    # 9. the ghat: water, gulls, and a boat leaning on its rope
    g0 = at("b08") - 0.40
    place(buf, hiss(dur("b08") + 2.6, 0.10, 1100.0), g0, 1.0, pan=-0.2)
    place(buf, hiss(dur("b08") + 2.6, 0.16, 620.0), g0, 1.0, pan=0.30)   # the river under it
    for k in range(4):
        place(buf, bird(0.30, 2050.0 + 120.0 * k, 0.11), g0 + 0.9 + k * 1.7, 1.0, pan=0.5)
    place(buf, creak(1.3, 0.26), at("b08") + 0.35 * dur("b08"), 1.0)
    place(buf, pad(9.0, 87.3, 0.16), g0 + 0.5, 1.0)
    place(buf, piano(174.6, 3.0, 0.12), at("b08") + 1.20, 1.0)
    place(buf, piano(220.0, 3.2, 0.11), at("b08") + 2.60, 1.0)
    place(buf, thump(74.0, 0.35, 0.16), at("b08") + 0.60 * dur("b08"), 1.0)

    # 10. the director explains: warm, plain, and a little tired
    e0 = at("b09") - 0.20
    place(buf, swell(3.0, 0.22), e0, 1.0)
    place(buf, pad(dur("b09") + 1.4, 130.8, 0.18), e0, 1.0)
    place(buf, piano(261.6, 3.0, 0.13), at("b09") + 0.40, 1.0)
    place(buf, piano(196.0, 3.2, 0.11), at("b09") + 1.90, 1.0)
    place(buf, bell(1568.0, 1.6, 0.11), at("b09") + 0.55 * dur("b09"), 1.0, pan=0.2)

    # 11. the island sails: the crowd, the lights, and the theme at last in the clear
    f0 = at("b10") - 0.35
    place(buf, swell(5.0, 0.28), f0, 1.0)
    place(buf, room(dur("b10") + 3.6, 0.12), f0, 1.0)          # the bank, murmuring
    place(buf, pad(dur("b10") + 3.4, 98.0, 0.16), f0 + 0.2, 1.0)
    theme(at("b10") + 0.30, 0.15, spread=0.05)
    place(buf, piano(523.3, 3.4, 0.13), at("b10") + 2.9, 1.0)
    for i, f in enumerate((130.8, 261.6, 392.0)):
        place(buf, piano(f, 3.2, 0.12), at("b10") + 4.6 + i * 0.55, 1.0)
    place(buf, bell(1046.0, 2.4, 0.14), at("b10") + 0.62 * dur("b10"), 1.0, pan=-0.2)
    place(buf, bell(1568.0, 2.0, 0.09), at("b10") + 0.62 * dur("b10") + 0.28, 1.0, pan=0.25)

    # 12. the card, and the last note going out over the water
    tail = tl.get("card", at("b10") + dur("b10")) + 0.20
    place(buf, pad(min(8.0, max(2.0, total - tail)), 65.4, 0.20), tail, 1.0)
    place(buf, piano(261.6, 4.6, 0.13), tail + 0.25, 1.0)
    place(buf, bell(784.0, 3.0, 0.10), tail + 0.90, 1.0)

    # 13. the edges
    buf *= np.clip((np.arange(n) / SR) / 0.9, 0, 1)[:, None]
    buf *= np.clip((total - np.arange(n) / SR) / 1.2, 0, 1)[:, None]
    peak = np.abs(buf).max()
    if peak > 0:
        buf *= 0.55 / peak
    if verbose:
        print("   bed %.2f s  peak %.2f" % (len(buf) / SR, np.abs(buf).max()))
    return buf


FILTERS = {
    # the dispatcher: dry and open. No cabinet, no echo, nothing narrowing the consonants —
    # a voice you can hear every word of, not a voice with a mood on it.
    "rakib": "",
    # the supervisor: further off, and on the corridor's cheaper speaker
    "habib": ",lowpass=f=5600,equalizer=f=430:t=q:w=1.1:g=1.0,"
             "aecho=0.30:0.22:70:0.08",
    # Tisha, heard through a wall for seven years and now standing in front of him: the same
    # room, but brighter — a little lift up top, no cabinet, nothing between her and the lens
    "tisha": ",equalizer=f=320:t=q:w=1.1:g=-1.6,equalizer=f=3200:t=q:w=1.3:g=1.8,"
             "equalizer=f=7000:t=q:w=1.5:g=1.2",
}


def onset_of(x, thr_db=-32.0):
    win = int(0.02 * SR)
    n = len(x) // win
    if not n:
        return 0
    env = np.abs(x[:n * win]).reshape(n, win).max(axis=1)
    db = 20 * np.log10(np.maximum(env, BELOW))
    hit = np.nonzero(db > thr_db)[0]
    return int(hit[0]) * win if len(hit) else 0


def narration_track(tl):
    n = int(tl["total"] * SR)
    buf = np.zeros((n, 2), np.float32)
    tmp = os.path.join(BUILD, "line.wav")
    for item in tl["narration"]:
        if not item.get("path"):
            continue
        extra = FILTERS.get(item.get("who"), "")
        subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", item["path"],
                        "-filter:a", ("atempo=%0.3f,highpass=f=95,"
                                      "equalizer=f=300:t=q:w=1.2:g=-2.2,"
                                      "equalizer=f=900:t=q:w=1.4:g=-0.8,"
                                      "equalizer=f=2800:t=q:w=1.2:g=2.2,"
                                      "equalizer=f=5200:t=q:w=1.6:g=1.0,"
                                      "acompressor=threshold=0.18:ratio=2.0:attack=5:release=140,"
                                      "alimiter=limit=0.97" + extra) % item.get("speed", 1.0),
                        "-ar", str(SR), "-ac", "1", tmp], check=True)
        raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", tmp, "-f", "s16le", "-ac", "1",
                              "-ar", str(SR), "-"], capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
        # level on the speech itself, not on the loudest sample: two lines from the same throat
        # should sit at the same height, and a clip with one hard consonant should not get
        # pushed down for it
        a = np.abs(x)
        live = a[a > a.max() * 0.06]
        rms = math.sqrt(float(np.mean(live ** 2))) if live.size else 0.0
        gain = min(0.92 / max(BELOW, a.max()), 0.145 / max(1e-6, rms))
        x *= gain
        head = min(0.60, onset_of(x) / SR)
        place(buf, x, item["at"] - head, 1.0)
    return buf


def mux(video, audio, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", video, "-i", audio,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", out], check=True)


def duck(voice, depth=0.72, win=0.02):
    w = int(win * SR)
    n = len(voice) // w
    env = np.abs(voice[:n * w]).reshape(n, w, 2).max(axis=(1, 2))
    env = np.convolve(env, np.ones(9) / 9.0, mode="same")
    g = 1.0 - depth * np.clip(env / max(BELOW, env.max() * 0.30), 0.0, 1.0)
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
        write_wav(os.path.join(BUILD, "bed.wav"), bed)
        print("build/bed.wav  %.2f s  peak %.2f" % (len(bed) / SR, np.abs(bed).max()))
        raise SystemExit

    voice = narration_track(tl)
    mix = voice * 0.98 + bed * duck(voice, depth=0.80) * 0.26
    mix = np.tanh(mix * 1.03)
    peak = np.abs(mix).max()
    mix *= 0.93 / max(BELOW, peak)
    write_wav(os.path.join(BUILD, "mix.wav"), mix)
    print("build/mix.wav  %.2f s  voice peak %.2f  mix peak %.2f" %
          (len(mix) / SR, np.abs(voice).max(), np.abs(mix).max()))

    out = a.out or os.path.join(HERE, "rupmohel-01-1080x1920.mp4")
    mux(a.video, os.path.join(BUILD, "mix.wav"), out)
    print("wrote", out)
