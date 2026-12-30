#!/usr/bin/env python3
"""Assemble the episode audio for "গাধাদের ফাইনাল ম্যাচ!".

The upload shipped voice-data.json (word timings + loudness envelope of a prerecorded
/episode/audio.m4a) but not the audio file itself, so:
  * build/vo.wav  = the 21 TTS lines (already 1.25x, see tools/build_vo.py) placed on the
    engine's own schedule S[] from assets/meta.json,
  * build/bed.wav = audience (LAUGH / GASPS / APPLAUSE cues exported by world.ts), room tone
    and a sparse upright-bass comedy vamp,
  * build/mix.wav = bed ducked under the voice.
"""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
M = json.load(open(os.path.join(ROOT, "assets", "meta.json")))
DUR = float(M["dur"])
N = int(DUR * SR)
rng = np.random.default_rng(5)


def rd(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
        assert w.getframerate() == SR and w.getnchannels() == 1, path
    return x


def wr(path, x, ch=1):
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def add(bus, t, sig, gain=1.0):
    i0 = int(round(t * SR))
    if i0 >= len(bus) or i0 + len(sig) <= 0:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), len(bus) - i0)
    bus[i0:i0 + n] += (sig[:n] * gain).astype(np.float32)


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


# ------------------------------------------------------------------ voice
def build_voice():
    vo = np.zeros(N, dtype=np.float32)
    for lid, t0 in M["S"].items():
        p = os.path.join(ROOT, "build", "lines", lid + ".wav")
        x = rd(p)
        add(vo, float(t0), x)
    return vo


# ------------------------------------------------------------------ audience
def laugh(t0, dur, amp):
    n = int((dur + 0.5) * SR)
    tt = np.arange(n) / SR
    base = rng.uniform(-1, 1, n).astype(np.float32)
    base = svf(base, np.full(n, 650.0), 0.8, "bandpass") * 2.2
    am = 1.0 + 0.55 * np.sin(2 * np.pi * (4.2 + rng.uniform()) * tt + rng.uniform(0, 6.28))
    env = np.interp(tt, [0, 0.18, dur * 0.6, dur + 0.5], [0, 1, 0.75, 0])
    y = base * am * env
    # individual "ha" grains so it reads as several people
    for k in range(int(dur * 9)):
        g0 = rng.uniform(0.0, max(0.05, dur))
        m = int(0.16 * SR)
        gt = np.arange(m) / SR
        f = rng.uniform(115, 175) * (1 + 0.1 * np.sin(2 * np.pi * 3 * gt))
        src = 2 * ((np.cumsum(f) / SR) % 1.0) - 1
        src = svf(src.astype(np.float32), np.full(m, rng.uniform(620, 950)), 4.0, "bandpass")
        src = svf(src, np.full(m, 2200.0), 0.7, "lowpass")
        genv = np.interp(gt, [0, 0.03, 0.1, 0.16], [0, 1, 0.6, 0])
        add(y, g0, (src * genv * rng.uniform(0.25, 0.6)).astype(np.float32))
    return y * amp


def gasp(t0, amp=1.0):
    n = int(0.45 * SR)
    tt = np.arange(n) / SR
    x = rng.uniform(-1, 1, n).astype(np.float32)
    fc = 380 + (1900 - 380) * np.minimum(tt / 0.30, 1) ** 1.5
    y = svf(x, fc, 1.4, "bandpass") * 2.2
    env = np.interp(tt, [0, 0.10, 0.30, 0.45], [0, 1, 0.5, 0])
    return (y * env) * 0.55 * amp


def applause(t0, t1):
    n = int((t1 - t0) * SR)
    tt = np.arange(n) / SR
    y = np.zeros(n, dtype=np.float32)
    rate = 220.0
    k = 0
    while True:
        gt = k / rate + rng.uniform(0, 0.6) / rate
        if gt >= n / SR - 0.05:
            break
        m = int(0.035 * SR)
        c = svf(rng.uniform(-1, 1, m).astype(np.float32), np.full(m, rng.uniform(1400, 5200)), 1.1, "bandpass")
        c *= np.linspace(1, 0, m) ** 2
        pos = int(gt * SR)
        nn = min(m, n - pos)
        y[pos:pos + nn] += (c[:nn] * rng.uniform(0.25, 1.0)).astype(np.float32)
        k += 1
    env = np.interp(tt, [0, 0.35, (t1 - t0) * 0.7, (t1 - t0)], [0, 1, 0.9, 0])
    return y * env


# ------------------------------------------------------------------ room tone + vamp
def room_tone(n):
    x = rng.uniform(-1, 1, n).astype(np.float32)
    y = svf(x, np.full(n, 260.0), 0.6, "lowpass") * 1.6
    tt = np.arange(n) / SR
    y += 0.012 * np.sin(2 * np.pi * 50 * tt) + 0.006 * np.sin(2 * np.pi * 100 * tt)
    return y


def bass_note(f, dur, amp):
    n = int((dur + 0.25) * SR)
    tt = np.arange(n) / SR
    env = np.interp(tt, [0, 0.012, dur, dur + 0.25], [0, 1, 0.55, 0])
    y = np.sin(2 * np.pi * f * tt) + 0.35 * (2 * ((f * tt) % 1.0) - 1)
    y = svf(y.astype(np.float32), np.full(n, 700.0), 0.7, "lowpass")
    return y * env * amp


def build_bed():
    bed = np.zeros(N, dtype=np.float32)
    bed += room_tone(N) * 0.5
    for t, d, a in M["laugh"]:
        add(bed, float(t), laugh(float(t), float(d), float(a)).astype(np.float32), 0.5)
    for g in M["gasps"]:
        add(bed, float(g), gasp(float(g)).astype(np.float32), 1.0)
    a0, a1 = M["applause"]
    add(bed, float(a0), applause(float(a0), float(a1)).astype(np.float32), 0.35)
    # sparse upright-bass vamp: an opening riff, one under the doctor's punchline, one under the outro
    for t0, notes in ((0.55, [98.0, 98.0, 131.0, 98.0]), (11.4, [87.3, 87.3, 116.5]),
                      (min(DUR - 3.0, float(a0) + 0.2), [98.0, 116.5, 131.0, 98.0])):
        for i, f in enumerate(notes):
            add(bed, t0 + i * 0.34, bass_note(f, 0.26, 0.22).astype(np.float32), 1.0)
    return bed


def main():
    os.makedirs(os.path.join(ROOT, "build"), exist_ok=True)
    vo = build_voice()
    wr(os.path.join(ROOT, "build", "vo.wav"), vo)
    bed = build_bed()
    # level the bed to -24 dB RMS and lift the voice to -17 dB RMS on speech
    sp = vo[np.abs(vo) > 1e-4]
    print("voice: %.2f s of speech, rms %.2f dB" % (len(sp) / SR, 20 * np.log10(np.sqrt(np.mean(sp ** 2)) + 1e-12)))
    bed_rms = 20 * np.log10(np.sqrt(np.mean(bed ** 2)) + 1e-12)
    bed = bed * 10 ** ((-24.0 - bed_rms) / 20)
    wr(os.path.join(ROOT, "build", "bed.wav"), bed)

    hop = int(0.02 * SR); nf = N // hop
    rms = np.sqrt(np.mean(vo[: nf * hop].reshape(nf, hop) ** 2, axis=1) + 1e-12)
    env = np.clip(rms / 0.06, 0, 1)
    env = np.convolve(env, np.hanning(9) / np.hanning(9).sum(), mode="same")
    env = np.interp(np.arange(N), np.arange(nf) * hop, env).astype(np.float32)
    duck = 1.0 - 0.72 * env
    mix = bed * 1.9 * duck + vo * 1.1
    mix = 0.9 * np.tanh(mix / 0.9)
    mix = mix / (np.abs(mix).max() + 1e-9) * 10 ** (-1.2 / 20)
    wr(os.path.join(ROOT, "build", "mix.wav"), np.stack([mix, mix], axis=1), ch=2)
    print("mix: %.2f s  peak %.2f dB  rms %.2f dB" % (len(mix) / SR, 20 * np.log10(np.abs(mix).max()),
          20 * np.log10(np.sqrt(np.mean(mix ** 2)) + 1e-12)))


if __name__ == "__main__":
    main()
