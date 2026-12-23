"""Sound for নীরব কল · পার্ট ১/৩ — everything except the voice is synthesised here.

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
    """A dispatch floor with the phone off the hook: mains, a fan, the line's own hiss,
    a clock that misses every tenth tick, and a knock wherever one is heard."""
    total = tl["total"]
    n = int(total * SR)
    buf = np.zeros((n, 2), np.float32)
    b = {x["id"]: x for x in tl["beats"]}
    sh = {s["id"]: s for s in tl["shots"]}

    def at(key, frac=0.0):
        return b[key]["at"] + frac * b[key]["dur"]

    # 1. the room, for the whole film
    place(buf, mains(total, 0.18), 0.0, 1.0)
    place(buf, room(total, 0.05), 0.0, 1.0)
    place(buf, drone(total, 55.0, 0.10), 0.0, 1.0)
    place(buf, hiss(total, 0.05, 900.0), 0.0, 1.0)

    # 2. the call arriving: a beep, then the line opens and stays open
    place(buf, beep(0.14, 1180.0, 0.9), max(0.0, at("b01") - 1.05))
    place(buf, beep(0.14, 1480.0, 0.75), max(0.0, at("b01") - 0.78))
    line_on = max(0.0, at("b02") - 0.55)
    line_dur = at("b14") + b["b14"]["dur"] + 1.2 - line_on
    place(buf, hiss(line_dur, 0.19, 3400.0), line_on, 1.0)
    if verbose:
        print("   line opens %.2f s, %.1f s of hiss" % (line_on, line_dur))

    # 3. the clock with the missing tick — the series' secret, from the first mention on
    tick_start = at("b05") - 1.2
    place(buf, clock_ticks(total - tick_start, 0.92, 0.22), tick_start, 1.0)

    # 4. the knocks
    for sid, offs in KNOCKS.items():
        if sid not in sh:
            continue
        for k, o in enumerate(offs):
            place(buf, knock(0.62 if k else 0.72, 1.0 + 0.03 * k), sh[sid]["t0"] + o, 1.0)

    # 5. the lullaby under the line, only while he is hearing it
    lull = at("b05") + 0.55 * b["b05"]["dur"]
    place(buf, hum(min(11.0, at("b07") - lull + 1.2), 0.30), lull, 1.0)

    # 6. heartbeat from "তিশা?" to Habib's first line
    place(buf, heartbeat(max(2.0, at("b10") - at("b08") + 0.9), 76.0, 0.34), at("b08") - 0.15, 1.0)

    # 7. the trace: a small rising pad, and the pin dropping
    place(buf, pad(3.4, 98.0, 0.20), at("b06") - 0.4, 1.0)
    place(buf, thump(58.0, 0.30, 0.55), at("b06") + 0.62 * b["b06"]["dur"], 1.0)

    # 8. the morse: the riser, cut dead on "HABIB"
    r0 = at("b11") - 0.30
    r1 = at("b12") + 0.35 * b["b12"]["dur"]
    place(buf, riser(max(2.0, r1 - r0), 0.55), r0, 1.0)
    cut = at("b12") + 0.55 * b["b12"]["dur"]
    i0, i1 = int(cut * SR), int((cut + 0.9) * SR)
    buf[i0:i1] *= np.linspace(1.0, 0.0, i1 - i0)[:, None] ** 2      # everything drops away

    # 9. the bracelet: one low tone, and the last knock after the card
    place(buf, pad(4.2, 73.4, 0.34), at("b14"), 1.0)
    place(buf, beep(0.9, 220.0, 0.12), at("b14") + 0.2, 1.0)
    place(buf, knock(0.55, 0.94), tl["card_at"] + 1.6, 1.0)

    buf *= np.clip((np.arange(n) / SR) / 0.9, 0, 1)[:, None]
    buf *= np.clip((total - np.arange(n) / SR) / 1.4, 0, 1)[:, None]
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
    mix = voice * 0.98 + bed * duck(voice, depth=0.85) * 0.15
    mix = np.tanh(mix * 1.03)
    peak = np.abs(mix).max()
    mix *= 0.93 / max(BELOW, peak)
    write_wav(os.path.join(BUILD, "mix.wav"), mix)
    print("build/mix.wav  %.2f s  voice peak %.2f  mix peak %.2f" %
          (len(mix) / SR, np.abs(voice).max(), np.abs(mix).max()))

    out = a.out or os.path.join(HERE, "nirbot-call-01-1080x1920.mp4")
    mux(a.video, os.path.join(BUILD, "mix.wav"), out)
    print("wrote", out)
