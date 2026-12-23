"""Sound for রাত দুইটার ঘোষণা · পার্ট ২ — everything except the voice is synthesised here.

Part 2 is tape: a reel turning, a head bumping the spool, and a set that will not stay tuned. The
signature (tuning sweep + ding-dong) is back at the open and at the very end, where the radio in
the corner switches itself on.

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
    """Sound for রাত দুইটার ঘোষণা · পার্ট ১ — the studio, the line, and the radio.

    Everything except the voices is synthesised here. Three signature sounds: a tuning sweep, a
    two-note ding-dong, and the hum of an ON AIR light. All three come back at every turn.
    """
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
            out[i:i + block] = onepole(x[i:i + block], 500 + 2600 * (i / k))
        envl = np.linspace(0.15, 1.0, k) * np.linspace(1.0, 0.2, k)
        return out * envl / max(1e-6, np.abs(out * envl).max()) * level

    def dingdong(level=1.0):
        a = beep(0.55, 1046.5, 0.9) * 0.55 + beep(0.55, 2093.0, 0.4) * 0.25
        c = beep(0.85, 784.0, 0.7) * 0.55 + beep(0.85, 1568.0, 0.3) * 0.22
        pad = np.zeros(int(0.22 * SR), np.float32)
        out = np.concatenate([a, pad, c])
        return out * level

    def reel(dur, level=1.0, rate=1.0):
        """A spool turning: one soft knock per revolution, hiss between them."""
        k = int(dur * SR)
        out = np.zeros(k, np.float32)
        period = max(0.05, 0.40 / max(0.2, rate))
        step = int(period * SR)
        for start in range(0, k, step):
            c = thump(140.0, 0.045, 0.5)
            seg = min(len(c), k - start)
            out[start:start + seg] += c[:seg]
        out += noise(k, "pink") * 0.22
        return out / max(1e-6, np.abs(out).max()) * level

    # ---- the station's own body
    place(buf, room(tl["black_at"]), 0.0, 0.78)
    place(buf, drone(tl["black_at"], 49.0, 1.0), 0.0, 0.15)
    place(buf, noise(int(tl["black_at"] * SR), "pink") * 0.045, 0.0, 0.42, pan=0.1)

    # ---- the open: tuning, the two-tone signature, the relay
    place(buf, sweep(1.9, 0.9), 0.15, 0.32, pan=-0.2)
    place(buf, dingdong(0.55), at("b01", 0.02), 0.24, pan=0.1)
    place(buf, beep(0.09, 1500, 0.6), at("b01", 0.05), 0.18)
    place(buf, heartbeat(b["b01"]["dur"], 58.0, 0.9), at("b01", 0.30), 0.26)
    place(buf, drone(b["b01"]["dur"] + 0.8, 43.6, 0.8), at("b01", 0.10), 0.20)

    # b02 · he opens the call log and dials the number
    place(buf, beep(0.10, 1200, 0.6), at("b02", 0.20), 0.16)
    place(buf, beep(0.10, 1200, 0.6), at("b02", 0.30), 0.16)
    place(buf, ring(0.9, 0.5, 1.30), at("b02", 0.62), 0.26, pan=-0.2)

    # b03 · the operator's recording, then the tones of a dead number
    place(buf, static_bed(b["b03"]["dur"] + 0.3, 0.5), at("b03", 0.00), 0.16, pan=0.1)
    place(buf, beep(0.16, 1600, 0.5), at("b03", 0.03), 0.20)
    for k in range(3):
        place(buf, beep(0.16, 420, 0.7), at("b03", 0.80) + k * 0.24, 0.22)

    # b04 · ten years, and the tone still hanging in the room
    place(buf, thump(46, 1.4, 1.0), at("b04", 0.26), 0.34)
    place(buf, drone(b["b04"]["dur"] + 0.6, 31.2, 0.9), at("b04", 0.10), 0.22)
    place(buf, heartbeat(b["b04"]["dur"], 88.0, 0.8), at("b04", 0.34), 0.20)

    # b05 · the corridor: a tube light buzzing, and the peon's footsteps
    place(buf, drone(b["b05"]["dur"] + 1.0, 100.0, 0.9), at("b05", 0.00), 0.14, pan=0.3)
    place(buf, creak(0.8, 0.7), at("b05", 0.06), 0.20, pan=-0.25)
    for k in range(3):
        place(buf, gravel(0.5, 0.6), at("b05", 0.22) + k * 0.46, 0.18, pan=0.25)

    # b06 · the whisper: close, and the lantern hisses
    place(buf, noise(int(b["b06"]["dur"] * SR), "pink") * 0.035, at("b06", 0.05), 0.30, pan=0.15)
    place(buf, thump(38, 1.6, 1.0), at("b06", 0.58), 0.40)
    place(buf, heartbeat(b["b06"]["dur"] + 0.5, 104.0, 0.9), at("b06", 0.20), 0.18)

    # b07 · the archive: the almirah, the dust, the reel starting
    place(buf, creak(1.5, 1.0), at("b07", 0.14), 0.30, pan=-0.2)
    place(buf, paper(b["b07"]["dur"] * 0.6, 0.6), at("b07", 0.36), 0.16, pan=0.2)
    place(buf, reel(b["b07"]["dur"] * 0.45, 0.7), at("b07", 0.62), 0.22, pan=0.1)
    place(buf, static_bed(b["b07"]["dur"] * 0.4, 0.6), at("b07", 0.68), 0.14)
    place(buf, drone(b["b07"]["dur"] + 0.7, 28.8, 0.9), at("b07", 0.30), 0.20)

    # b08 · *my own throat* — and then the two seconds the script asks for
    place(buf, reel(b["b08"]["dur"] + 0.6, 0.9), at("b08", 0.02), 0.26, pan=0.15)
    place(buf, static_bed(b["b08"]["dur"], 0.9), at("b08", 0.10), 0.22)
    place(buf, thump(40, 2.0, 1.0), at("b08", 0.55), 0.44)
    place(buf, heartbeat(b["b08"]["dur"], 112.0, 0.9), at("b08", 0.35), 0.24)

    # b09 · the tape talks back in his own voice
    place(buf, reel(b["b09"]["dur"] + 0.8, 0.85, 0.92), at("b09", 0.02), 0.24, pan=0.12)
    place(buf, drone(b["b09"]["dur"] + 0.6, 41.0, 0.9), at("b09", 0.08), 0.22)
    place(buf, swell(2.2, 0.9), at("b09", 0.62), 0.26)

    # b10 · the same words as tonight
    place(buf, heartbeat(b["b10"]["dur"] + 0.6, 96.0, 1.0), at("b10", 0.08), 0.26)
    place(buf, static_bed(b["b10"]["dur"], 0.7), at("b10", 0.40), 0.16, pan=-0.1)
    place(buf, thump(36, 1.6, 1.0), at("b10", 0.62), 0.36)

    # b11 · Mitu, on a tape recorded before she was old enough to make this call
    place(buf, reel(b["b11"]["dur"] + 1.4, 0.6), at("b11", 0.00), 0.18, pan=0.2)
    place(buf, static_bed(b["b11"]["dur"] + 0.8, 0.8), at("b11", 0.05), 0.22)
    place(buf, drone(b["b11"]["dur"] + 1.2, 26.4, 1.0), at("b11", 0.20), 0.24)

    # b12 · *I built that radio* — the floor goes out from under the scene
    place(buf, thump(30, 2.4, 1.0), at("b12", 0.30), 0.46)
    place(buf, drone(b["b12"]["dur"] + 1.2, 22.6, 1.0), at("b12", 0.06), 0.28)
    place(buf, swell(2.6, 0.9), at("b12", 0.52), 0.32)
    place(buf, heartbeat(b["b12"]["dur"] * 0.7, 118.0, 1.0), at("b12", 0.40), 0.24)

    # b13 · what the peon carried out
    place(buf, creak(1.1, 0.8), at("b13", 0.06), 0.24, pan=0.2)
    place(buf, heartbeat(b["b13"]["dur"] + 0.4, 110.0, 0.9), at("b13", 0.20), 0.22)
    place(buf, thump(34, 2.0, 1.0), at("b13", 0.62), 0.42)
    place(buf, paper(0.6, 0.7), at("b13", 0.48), 0.14, pan=-0.15)

    # b14 · the whisper: nothing under it but the reel running down
    place(buf, reel(b["b14"]["dur"], 0.55, 0.80), at("b14", 0.00), 0.16, pan=0.1)
    place(buf, drone(b["b14"]["dur"] + 0.6, 17.8, 1.0), at("b14", 0.10), 0.24)
    place(buf, swell(3.0, 1.0), at("b14", 0.55), 0.28)

    # b15 · the radio in the corner switches itself on
    place(buf, beep(0.10, 900, 0.9), at("b15", 0.02), 0.28)              # the click
    place(buf, static_bed(b["b15"]["dur"], 1.0), at("b15", 0.04), 0.28, pan=0.2)
    place(buf, dingdong(0.40), at("b15", 0.08), 0.16, pan=0.2)
    place(buf, drone(b["b15"]["dur"] + 0.4, 18.4, 1.0), at("b15", 0.06), 0.28)
    place(buf, thump(30, 2.4, 1.0), at("b15", 0.70), 0.48)

    # the script's three seconds before the last line: the room holds its breath
    q0 = int((b["b14"]["at"] + b["b14"]["dur"] + 0.20) * SR)
    q1 = int((b["b15"]["at"] - 0.12) * SR)
    if q1 > q0:
        buf[q0:q1] *= 0.18

    # the cut: the line drops, then true silence, then the card
    place(buf, beep(0.12, 1100, 1.0), tl["black_at"] - 0.42, 0.55)
    i = int((tl["black_at"] - 0.06) * SR)
    buf[i:i + int(0.95 * SR)] *= 0.0
    place(buf, thump(40, 2.0, 1.0), tl["black_at"] + 0.04, 0.80)
    place(buf, swell(2.0, 0.9), tl["card_at"], 0.85)
    place(buf, static_bed(max(1.0, tl["total"] - tl["card_at"] - 0.2), 0.5),
          tl["card_at"] + 0.2, 0.14)
    place(buf, drone(tl["total"] - tl["card_at"], 46.0, 0.8), tl["card_at"] + 0.3, 0.26)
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
    # the recorded operator: flat, band-limited, no room at all
    "ivr": ",highpass=f=420,lowpass=f=3200,"
           "acompressor=threshold=0.10:ratio=4.0:attack=2:release=60,volume=1.05",
    # 2010 on a 1978 tape: pitched down a little, band-limited hard, with the tape's own slap
    "rahmat": ",asetrate=%d,aresample=%d,atempo=1.0638,highpass=f=300,lowpass=f=3100,"
              "aecho=0.6:0.4:90|190:0.24|0.10,volume=1.10" % (int(SR * 0.94), SR),
    # the peon: older, closer, half a whisper, a corridor behind him
    "jalil": ",asetrate=%d,aresample=%d,atempo=1.1111,highpass=f=150,lowpass=f=4200,"
             "aecho=0.4:0.3:70:0.12,volume=1.04" % (int(SR * 0.90), SR),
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
        # the line starts where the plan says it starts: swallow the clip's own head air
        head = min(0.60, onset_of(x) / SR)
        place(buf, x, item["at"] - head, 1.0)
    return buf


def mux(video, audio, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", video, "-i", audio,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", out], check=True)


def duck(voice, depth=0.68, win=0.02):
    """Pull the bed down under every syllable, so the words always win."""
    w = int(win * SR)
    n = len(voice) // w
    env = np.abs(voice[:n * w]).reshape(n, w, 2).max(axis=(1, 2))
    env = np.convolve(env, np.ones(9) / 9.0, mode="same")
    g = 1.0 - depth * np.clip(env / max(1e-6, env.max() * 0.30), 0.0, 1.0)
    out = np.repeat(g, w)
    if len(out) < len(voice):                      # the last partial window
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
    mix = voice * 0.96 + bed * duck(voice) * 0.34
    mix = np.tanh(mix * 1.03)
    peak = np.abs(mix).max()
    mix *= 0.93 / max(1e-6, peak)
    write_wav(os.path.join(BUILD, "mix.wav"), mix)
    print("build/mix.wav  %.2f s  voice peak %.2f  mix peak %.2f" %
          (len(mix) / SR, np.abs(voice).max(), np.abs(mix).max()))

    out = a.out or os.path.join(HERE, "raat-dutar-ghoshona-p2-1080x1920.mp4")
    mux(a.video, os.path.join(BUILD, "mix.wav"), out)
    print("wrote", out)
