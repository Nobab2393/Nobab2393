#!/usr/bin/env python3
"""build/mix.raw (from src/audiomix.ts) -> assets/mix.wav, with makeup + a real look-ahead limiter.

web-audio-engine has no working DynamicsCompressor, so the browser master is replaced here:
+5 dB of makeup, then a 5 ms look-ahead peak limiter to -1.2 dBFS. The engine's internal balance
(voice / music / sfx buses) is untouched — only the master stage differs.
"""
import json, wave
import numpy as np

PRE_GAIN_DB = 5.0
CEIL_DB = -1.2
SR = 48000

d = json.load(open("build/mix.json"))
SR = d["sr"]
x = np.fromfile("build/mix.raw", dtype="<i2").reshape(-1, 2).astype(np.float32) / 32768
m = x.mean(axis=1) * 10 ** (PRE_GAIN_DB / 20)

# --- look-ahead limiter ------------------------------------------------------
ceil = 10 ** (CEIL_DB / 20)
HOP = 64                                  # 1.3 ms control-rate frames
n = len(m)
pad = (-n) % HOP
a = np.abs(np.pad(m, (0, pad)))
frames = a.reshape(-1, HOP).max(axis=1)
look = 4                                  # 4 * 1.3 ms look-ahead
peak = np.array([frames[i:i + look].max() for i in range(len(frames))])
gain = np.minimum(1.0, ceil / np.maximum(peak, 1e-9))
# release: gain recovers towards 1 with a ~120 ms time constant, drops instantly (attack)
rel = 1 - np.exp(-HOP / (SR * 0.12))
out = np.empty_like(gain)
g = 1.0
for i, tgt in enumerate(gain):
    g = tgt if tgt < g else g + (tgt - g) * rel
    out[i] = g
gr = np.repeat(out, HOP)[:n]

y = m * gr
y = y / (np.abs(y).max() + 1e-9) * ceil
with wave.open("assets/mix.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(np.stack([y, y], 1), -1, 1) * 32767).astype("<i2").tobytes())

print("wrote assets/mix.wav  %.2f s  peak %.2f dB  rms %.2f dB  (max GR %.1f dB)"
      % (len(y) / SR, 20 * np.log10(np.abs(y).max()), 20 * np.log10(np.sqrt(np.mean(y ** 2))),
         20 * np.log10(gr.min())))
for a0, b0, lab in ((0.9, 4.3, "a1"), (4.6, 7.1, "a2"), (8.8, 12.9, "b1"), (13.3, 17.3, "b2"),
                    (17.7, 21.0, "b3"), (22.9, 23.9, "c1"), (24.1, 26.7, "c2"), (27.0, 29.6, "c3"),
                    (30.3, 30.9, "beep1"), (31.0, 31.9, "c5"), (34.4, 34.9, "beep2"),
                    (36.1, 38.8, "d3"), (39.0, 40.6, "outro")):
    s = y[int(a0 * SR):int(b0 * SR)]
    print("  %-6s %5.1f-%5.1f  rms %6.2f dB" % (lab, a0, b0, 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)))
