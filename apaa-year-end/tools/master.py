#!/usr/bin/env python3
"""build/mix.raw (from src/audiomix.ts) -> assets/mix.wav, with a makeup + soft limiter.

web-audio-engine has no working DynamicsCompressor, so the browser master is replaced by a
tanh limiter here: the engine's internal balance (voice / music / sfx buses) is untouched.
"""
import json, wave
import numpy as np

d = json.load(open("build/mix.json"))
SR = d["sr"]
x = np.fromfile("build/mix.raw", dtype="<i2").reshape(-1, 2).astype(np.float32) / 32768
m = x.mean(axis=1)

drive = 4.0
y = np.tanh(m * drive) / np.tanh(drive)
y = y / (np.abs(y).max() + 1e-9) * 10 ** (-1.2 / 20)
with wave.open("assets/mix.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(np.stack([y, y], 1), -1, 1) * 32767).astype("<i2").tobytes())

print("wrote assets/mix.wav  %.2f s  peak %.2f dB  rms %.2f dB"
      % (len(y) / SR, 20 * np.log10(np.abs(y).max()), 20 * np.log10(np.sqrt(np.mean(y ** 2)))))
for a, b, lab in ((0, 1, "intro"), (1, 4, "a1"), (4, 8.6, "a2"), (8.6, 12, "b1"), (12, 16.5, "b2"),
                  (16.5, 20.5, "b3"), (20.8, 21.9, "twist"), (22, 23.3, "c1"), (23.4, 26.5, "c2"),
                  (26.5, 28.4, "c3"), (29.1, 29.7, "BEEP"), (32.7, 34.1, "d1"), (35, 39.7, "outro")):
    s = y[int(a * SR):int(b * SR)]
    print("  %-6s %5.1f-%5.1f  rms %6.2f dB" % (lab, a, b, 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)))
