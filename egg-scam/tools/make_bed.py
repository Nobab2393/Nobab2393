#!/usr/bin/env python3
"""Offline port of lib/ep/audio.ts (FilmAudio) for "ডিমের দাম" — every SFX, the 124 BPM
bounce/thug sequencer, the crickets/bell/cluck sprinkles, the footstep triggers derived from
buyerX(), the market ambience and the music ducking, all rendered into build/bed.wav.
The engine's synthesised "voices" (three formant saws) are skipped — real TTS takes cover
all 9 lines (tools/vo_track.py)."""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
M = json.load(open(os.path.join(ROOT, "assets", "meta.json")))
DUR = float(M["dur"])
N = int(DUR * SR) + SR // 2
rng = np.random.default_rng(31)

MASTER, SFX_BUS, MUSIC_BUS, AMB_BUS = 0.9, 0.85, 0.2, 0.05
sfx = np.zeros(N, dtype=np.float32)
music = np.zeros(N, dtype=np.float32)
EV = M["ev"]
LINES = M["lines"]


def svf(x, fc, q, mode):
    from scipy.signal import butter, lfilter
    if np.ptp(fc) < 0.5:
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
    out = np.empty_like(x); qq = 1.0 / max(q, 0.5)
    for i in range(len(x)):
        f = 2.0 * np.sin(np.pi * min(fc[i], SR / 6) / SR)
        low += f * band; high = x[i] - low - qq * band; band += f * high
        out[i] = low if mode == "lowpass" else high if mode == "highpass" else band
    return out


def add(bus, at, sig, gain=1.0):
    i0 = int(round(at * SR))
    if i0 >= len(bus):
        return
    if i0 < 0:
        sig = sig[-i0:]; i0 = 0
    n = min(len(sig), len(bus) - i0)
    if n <= 0:
        return
    bus[i0:i0 + n] += (sig[:n] * gain).astype(np.float32)


def tone(freq, dur, wtype, gain, at, slide_to=None, bus=None, attack=0.005):
    bus = sfx if bus is None else bus
    n = int((dur + 0.1) * SR)
    tt = np.arange(n) / SR
    f = np.full(n, float(freq)) if not slide_to else freq * (max(20.0, slide_to) / freq) ** np.minimum(tt / dur, 1.0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    fr = (ph / (2 * np.pi)) % 1.0
    w = {"sine": np.sin(ph), "sawtooth": 2 * fr - 1, "square": np.sign(np.sin(ph)),
         "triangle": 2 * np.abs(2 * fr - 1) - 1}[wtype]
    env = np.zeros(n, dtype=np.float32)
    ia, i1 = max(1, int(attack * SR)), min(n, int(dur * SR))
    env[:ia] = np.linspace(0.0001, gain, ia)
    if i1 > ia:
        env[ia:i1] = gain * np.geomspace(1.0, 1e-4 / max(gain, 1e-9), i1 - ia)
    add(bus, at, w * env)


def noise_burst(dur, ftype, f, gain, at, q=1.0, sweep_to=None, bus=None):
    bus = sfx if bus is None else bus
    n = int((dur + 0.05) * SR)
    x = rng.uniform(-1, 1, n).astype(np.float32)
    tt = np.arange(n) / SR
    fc = np.full(n, float(f)) if not sweep_to else f * (sweep_to / f) ** np.minimum(tt / dur, 1.0)
    y = svf(x, fc, q, ftype)
    env = gain * np.geomspace(1.0, 1e-4 / max(gain, 1e-9), n).astype(np.float32)
    add(bus, at, y * env)


# ---------------------------------------------------------------- sfx functions
def vine_boom(at):
    tone(120, 1.1, "sine", 1.0, at, 38); tone(60, 1.3, "sine", 0.9, at, 30)
    tone(240, 0.5, "sawtooth", 0.25, at, 70); noise_burst(0.35, "lowpass", 900, 0.7, at, 0.7)


def suspense_drone(at):
    n = int(5.5 * SR)
    tt = np.arange(n) / SR
    y = osc_sum([(55, 1.0), (58.3, 1.0)], n)
    fc = np.interp(tt, [0, 5.2], [160, 520])
    y = svf(y, fc, 0.7, "lowpass")
    env = np.interp(tt, [0, 1.2, 5.2, 5.45], [0.0001, 0.16, 0.16, 0.0001])
    add(sfx, at, y * env)


def osc_sum(spec, n):
    tt = np.arange(n) / SR
    y = np.zeros(n, dtype=np.float32)
    for f, g in spec:
        fr = (f * tt) % 1.0
        y += (2 * fr - 1) * g
    return y


def cha(at):
    noise_burst(0.07, "highpass", 5000, 0.3, at)
    tone(1568, 0.9, "sine", 0.4, at + 0.03); tone(2093, 1.1, "sine", 0.4, at + 0.13)
    tone(3136, 0.7, "triangle", 0.12, at + 0.13); tone(2637, 0.5, "sine", 0.18, at + 0.2)


def whoosh(at, dur=0.35, up=True):
    noise_burst(dur, "bandpass", 300 if up else 3000, 0.5, at, 1.2, 3200 if up else 300)


def footstep(at, vol=0.5):
    noise_burst(0.07, "lowpass", 700 + rng.uniform() * 300, vol * 0.6, at, 0.8)
    tone(110, 0.08, "sine", vol * 0.5, at, 60)


def crickets(at, dur):
    for k in range(4):
        base = at + k * (dur / 4)
        for i in range(4):
            tone(4300 + k * 80, 0.045, "sine", 0.1, base + i * 0.06, None, sfx, 0.004)
            tone(4350 + k * 80, 0.045, "sine", 0.06, base + i * 0.06 + 0.02, None, sfx, 0.004)


def drum_roll(at, dur):
    nod = 30
    for i in range(nod):
        u = i / nod
        tt = at + (u ** 0.8) * dur
        noise_burst(0.05, "bandpass", 1800, 0.15 + u * 0.4, tt, 0.8)
        tone(190, 0.05, "triangle", 0.1 + u * 0.2, tt, 140)
    noise_burst(0.5, "bandpass", 3000, 0.45, at + dur, 0.8)
    tone(70, 0.5, "sine", 0.7, at + dur, 40)


def slam(at):
    tone(150, 0.25, "sine", 0.95, at, 48)
    noise_burst(0.18, "lowpass", 2400, 0.9, at, 0.7)
    noise_burst(0.12, "highpass", 3000, 0.35, at + 0.01)
    for i in range(6):
        noise_burst(0.03, "bandpass", 3500 + i * 300, 0.18 * (1 - i / 7), at + 0.05 + i * 0.045, 3)


def caw(at, pitch=1.0):
    for i in range(2):
        t0 = at + i * 0.24
        n = int(0.26 * SR)
        f = np.where(np.arange(n) / SR < 0.2, 620 * pitch * (380 / 620) ** np.minimum((np.arange(n) / SR) / 0.2, 1), 380 * pitch)
        y = osc_sum([(1.0, 1.0)], n) * 0 + (2 * ((np.cumsum(f) / SR) % 1.0) - 1)
        y = svf(y.astype(np.float32), np.full(n, 1100.0), 1.5, "bandpass")
        env = np.interp(np.arange(n) / SR, [0, 0.03, 0.22, 0.26], [0.0001, 0.28, 0.0001, 0.0001])
        add(sfx, t0, y * env)


def cluck(at, n=3, vol=0.25):
    for i in range(n):
        t0 = at + i * (0.09 + rng.uniform() * 0.05)
        tone(520 + rng.uniform() * 160, 0.07, "square", vol * 0.5, t0, 300)
        noise_burst(0.05, "bandpass", 1800, vol * 0.4, t0, 3)


def bell(at):
    tone(2400, 0.5, "sine", 0.22, at); tone(2410, 0.5, "sine", 0.22, at + 0.1)
    tone(3600, 0.3, "sine", 0.08, at)


def gasp(at, vol=0.4):
    noise_burst(0.5, "bandpass", 500, vol, at, 0.9, 1800)


def gulp(at):
    tone(160, 0.12, "sine", 0.5, at, 90); noise_burst(0.1, "bandpass", 500, 0.2, at, 2)


def scratch(at):
    noise_burst(0.32, "bandpass", 3400, 0.7, at, 4, 900)
    tone(900, 0.3, "sawtooth", 0.16, at, 200)


def damage(at):
    tone(330, 1.1, "sawtooth", 0.5, at, 55); tone(333, 1.1, "square", 0.25, at, 56)
    tone(82, 1.6, "sine", 0.9, at, 34); noise_burst(0.6, "lowpass", 3000, 0.7, at, 0.6, 200)
    tone(2800, 0.5, "triangle", 0.12, at + 0.02, 1400); tone(880, 0.9, "sine", 0.14, at + 0.25, 600)


# ---------------------------------------------------------------- music
def note_hz(semi):
    return 440 * 2 ** ((semi - 9) / 12)


def music_step(at, step, mode):
    if mode == "bounce":
        bass = [0, 0, 7, 7, 9, 9, 5, 7]
        mel = [12, 16, 19, 16, 14, 17, 21, 17, 12, 16, 19, 24, 21, 19, 17, 14]
        if step % 2 == 0:
            tone(note_hz(bass[(step >> 1) % 8] - 24), 0.2, "triangle", 0.55, at, None, music)
        if step % 4 == 0:
            tone(70, 0.12, "sine", 0.7, at, 40, music)
        if step % 4 == 2:
            noise_burst(0.08, "highpass", 5500, 0.18, at, 1, None, music)
        if step % 2 == 1:
            noise_burst(0.03, "highpass", 8000, 0.1, at, 1, None, music)
        if step % 16 not in (7, 15):
            tone(note_hz(mel[step % 16]), 0.16, "square", 0.12, at, None, music)
    else:
        seq = [-24, -24, -21, -26]
        if step % 8 == 0:
            f = note_hz(seq[(step >> 3) % 4])
            tone(f, 0.9, "sine", 0.95, at, f * 0.6, music)
        if step % 4 == 2:
            noise_burst(0.06, "highpass", 7000, 0.2, at, 1, None, music)
        if step % 8 == 4:
            noise_burst(0.14, "bandpass", 1800, 0.35, at, 1, None, music)


# ---------------------------------------------------------------- schedule
def js_hash(n):
    x = np.sin(n * 127.1 + 311.7) * 43758.5453
    return float(x - np.floor(x))


def schedule():
    vine_boom(0.02); suspense_drone(0.02)
    whoosh(5.45, 0.45, True)
    cha(EV["cha"])
    bell(8.7)
    whoosh(14.25, 0.3, True)
    bell(15.2)
    whoosh(17.45, 0.3, False)
    crickets(19.7, 1.6)
    drum_roll(20.6, 0.95)
    slam(EV["slam1"]); caw(EV["slam1"] + 0.03, 1.0); caw(EV["slam1"] + 0.12, 1.15); cluck(EV["slam1"] + 0.1, 5, 0.3)
    gasp(EV["gasp"], 0.45)
    slam(EV["slam2"]); cluck(EV["slam2"] + 0.06, 4, 0.25)
    scratch(EV["musicOff"])
    gulp(27.65)
    p = EV["punch"] - 0.02
    damage(p); gasp(p + 0.1, 0.5); cluck(p + 0.3, 8, 0.32); caw(p + 0.5, 0.9)
    tone(2600, 0.25, "triangle", 0.18, 36.35, 3400); noise_burst(0.12, "highpass", 5000, 0.25, 36.35)
    tone(180, 0.18, "square", 0.3, 36.62, 90)

    # footsteps: same trigger as update() — phase from buyerX(), one step per half cycle
    xs = np.array(M["buyerX"]); step_t = 0.005
    walk, strut = M["walk"], M["strut"]
    prev_ph = None
    last_step_floor = None
    for i in range(1, len(xs)):
        t = i * step_t
        g = walk if t < 10 else strut
        ref = 290 if t < 10 else 700
        ph = ((xs[i] - ref) * g["duty"]) / (2 * g["S"])
        sp = abs(xs[i] - xs[i - 1]) / step_t
        fl = np.floor(ph * 2)
        if sp > 60 and last_step_floor is not None and fl != last_step_floor:
            footstep(t, 0.55)
        last_step_floor = fl
    # market sprinkles (deterministic hash, skipping the silent stand-off)
    for sec in range(1, int(DUR / 0.5) + 1):
        t = sec * 0.5
        if 27.3 < t < 35:
            continue
        if js_hash(sec * 1.7) > 0.86:
            cluck(t, 2, 0.1)
        if js_hash(sec * 3.1 + 5) > 0.93:
            bell(t)


def duck_envelope():
    """music bus gain: 0.2 * duck, duck -> 0.45 while a spoken (non-thought) line is active"""
    hop = 200  # 200 Hz control rate
    t = np.arange(int(DUR * hop) + 2) / hop
    target = np.ones_like(t)
    for l in LINES:
        if not l["thought"]:
            target[(t >= l["t0"]) & (t < l["t1"])] = 0.45
    d = np.empty_like(target)
    v = 1.0
    for i, tg in enumerate(target):
        v += (tg - v) * 0.15           # same one-pole as update()
        d[i] = v
    return np.interp(np.arange(N) / SR, t, d).astype(np.float32)


def ambience():
    x = rng.uniform(-1, 1, N).astype(np.float32)
    bed = svf(x, np.full(N, 420.0), 0.5, "bandpass") * 2.2
    t = np.arange(N) / SR
    silent = (t > EV["musicOff"]) & (t < EV["punch"])
    gain = np.where(silent, 0.012, 0.05)
    # one-pole smoothing (tc 0.1 s)
    a = 1 - np.exp(-1 / (0.1 * SR))
    g = np.empty(N, dtype=np.float32)
    v = 0.05
    for i in range(0, N):
        v += (gain[i] - v) * a
        g[i] = v
    return bed * g


def main():
    schedule()
    beat = 60 / 124 / 2
    nsteps = int(DUR / beat) + 2
    for k in range(nsteps):
        bt = k * beat
        if 5.45 <= bt < EV["musicOff"]:
            music_step(bt, k, "bounce")
        elif 36.4 <= bt < 39.4:
            music_step(bt, k, "thug")
    duck = duck_envelope()
    amb = ambience()
    bed = sfx * SFX_BUS + music * MUSIC_BUS * duck + amb
    bed = bed[: int(DUR * SR)]
    print("music steps", nsteps, " duck min %.2f" % duck.min())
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
