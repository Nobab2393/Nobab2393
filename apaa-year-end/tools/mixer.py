#!/usr/bin/env python3
"""build/{voice,music}.f32 (from src/audiomix.ts, STEM=voice|music) -> assets/mix.wav

Two stems, so the dialogue can be placed on top of the bed instead of hoping the engine's
browser mix survives a compressor that web-audio-engine does not implement:

  * voice  : normalised so dialogue sits at VOICE_RMS dBFS
  * music  : bed + rain + all SFX, set BED_OFFSET dB under the voice, and ducked a further
             DUCK dB whenever the voice is speaking (10 ms attack / 300 ms release)
  * master : look-ahead peak limiter to CEIL_DB
"""
import json, sys, wave
import numpy as np

VOICE_RMS = -16.0     # dBFS, dialogue slots
BED_OFFSET = -14.0    # bed relative to the voice, before ducking
DUCK = -6.0           # extra bed reduction while speaking
CEIL_DB = -1.0
SR = 48000

meta = json.load(open("build/mix.json"))
SR = meta["sr"]
v = np.fromfile("build/voice.f32", dtype="<f4").reshape(-1, 2)
m = np.fromfile("build/music.f32", dtype="<f4").reshape(-1, 2)
n = min(len(v), len(m))
v, m = v[:n], m[:n]

vm = v.mean(axis=1)
mm = m.mean(axis=1)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


# --- voice level: measure only where it is actually speaking -----------------
HOP = 480                          # 10 ms
frames = len(vm) // HOP
env = np.sqrt(np.mean(vm[: frames * HOP].reshape(frames, HOP) ** 2, axis=1))
speaking = env > (env.max() * 10 ** (-30 / 20))
voice_rms = 20 * np.log10(np.sqrt(np.mean(env[speaking] ** 2)) + 1e-12)
gv = 10 ** ((VOICE_RMS - voice_rms) / 20)

# --- bed level: relative to the voice, measured over the same speech frames --
bed_rms = 20 * np.log10(np.sqrt(np.mean(
    np.sqrt(np.mean(mm[: frames * HOP].reshape(frames, HOP) ** 2, axis=1))[speaking] ** 2)) + 1e-12)
gm = 10 ** (((VOICE_RMS + BED_OFFSET) - bed_rms) / 20)

# --- ducking envelope -------------------------------------------------------
act = np.clip((env - env.max() * 10 ** (-34 / 20)) / (env.max() * 10 ** (-16 / 20)), 0, 1)
a_att, a_rel = 1 - np.exp(-HOP / (SR * 0.010)), 1 - np.exp(-HOP / (SR * 0.300))
duck = np.empty_like(act)
d = 0.0
for i, tgt in enumerate(act):
    d = d + (tgt - d) * (a_att if tgt > d else a_rel)
    duck[i] = d
duck = np.repeat(duck, HOP)
duck = np.pad(duck, (0, len(vm) - len(duck)))
duck_gain = 10 ** ((DUCK / 20) * duck)

mix = vm * gv + mm * gm * duck_gain

# --- look-ahead limiter -----------------------------------------------------
ceil = 10 ** (CEIL_DB / 20)
pad = (-len(mix)) % 64
a = np.abs(np.pad(mix, (0, pad)))
fr = a.reshape(-1, 64).max(axis=1)
pk = np.array([fr[i:i + 4].max() for i in range(len(fr))])
tgt = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
rel = 1 - np.exp(-64 / (SR * 0.12))
gr = np.empty_like(tgt)
g = 1.0
for i, t in enumerate(tgt):
    g = t if t < g else g + (t - g) * rel
    gr[i] = g
y = mix * np.repeat(gr, 64)[: len(mix)]
y = y / (np.abs(y).max() + 1e-9) * ceil

with wave.open("assets/mix.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(np.stack([y, y], 1), -1, 1) * 32767).astype("<i2").tobytes())

print("voice %+.1f dB -> %+.1f   bed %+.1f dB -> %+.1f (duck %.0f dB)"
      % (voice_rms, VOICE_RMS, bed_rms, bed_rms + 20 * np.log10(gm), DUCK))
print("wrote assets/mix.wav  %.2f s  peak %.2f dB  rms %.2f dB"
      % (len(y) / SR, 20 * np.log10(np.abs(y).max()), rms_db(y)))
for a0, b0, lab in ((0.9, 4.3, "a1"), (4.6, 7.1, "a2"), (8.8, 12.9, "b1"), (13.3, 17.3, "b2"),
                    (17.7, 21.0, "b3"), (22.9, 23.9, "c1"), (24.1, 26.7, "c2"), (27.0, 29.6, "c3"),
                    (30.3, 30.9, "beep1"), (31.0, 31.9, "c5"), (34.4, 34.9, "beep2"),
                    (36.1, 38.8, "d3"), (39.0, 40.6, "outro")):
    s = y[int(a0 * SR):int(b0 * SR)]
    print("  %-6s %5.1f-%5.1f  rms %6.2f dB" % (lab, a0, b0, rms_db(s)))
