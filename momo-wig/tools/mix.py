#!/usr/bin/env python3
"""build/vo.wav + build/bed.wav -> build/mix.wav (stereo 48 k), with voice-over ducking."""
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def rd(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
        return x, w.getnchannels(), w.getframerate()


vo, _, _ = rd(os.path.join(ROOT, "build", "vo.wav"))
bed, _, _ = rd(os.path.join(ROOT, "build", "bed.wav"))
n = min(len(vo), len(bed))
import json as _j
DUR = float(_j.load(open(os.path.join(ROOT, "assets", "meta.json")))["dur"])
n = int(DUR * SR)
vo = np.pad(vo, (0, max(0, n - len(vo))))[:n]
bed = np.pad(bed, (0, max(0, n - len(bed))))[:n]

# voice envelope (20 ms rms, 80 ms attack / 400 ms release smoothing)
hop = int(0.02 * SR)
nf = n // hop
rms = np.sqrt(np.mean(vo[: nf * hop].reshape(nf, hop) ** 2, axis=1) + 1e-12)
env = np.clip((rms / 0.06), 0, 1)
env = np.convolve(env, np.hanning(9) / np.hanning(9).sum(), mode="same")
env = np.interp(np.arange(n), np.arange(nf) * hop, env).astype(np.float32)
duck = 1.0 - 0.72 * env

mix = bed * 1.85 * duck + vo * 1.15
mix = 0.9 * np.tanh(mix / 0.9)
mix = mix / (np.abs(mix).max() + 1e-9) * 10 ** (-1.2 / 20)
st = np.stack([mix, mix], axis=1)
out = os.path.join(ROOT, "build", "mix.wav")
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
print("wrote %s  %.2f s  peak %.2f dB  rms %.2f dB" % (out, len(mix) / SR,
      20 * np.log10(np.abs(mix).max()), 20 * np.log10(np.sqrt(np.mean(mix ** 2)))))
# per-section levels
for a, b, lab in ((0, 5, "intro"), (5, 12, "bite"), (12, 18, "shout"), (18, 23, "beating"),
                  (23, 30, "insult"), (30, 36, "chase"), (36, 43, "wigshop"), (43, 50, "hair"),
                  (50, 56, "punchline")):
    seg = mix[int(a * SR):int(b * SR)]
    print("  %-7s %5.1f-%5.1f  rms %6.2f dB" % (lab, a, b, 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-12)))
