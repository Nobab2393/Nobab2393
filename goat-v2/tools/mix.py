#!/usr/bin/env python3
"""VO (build/vo.wav) over the music/SFX/ambience bed (build/bed.wav): duck the bed under
speech, lift, soft-limit -> build/mix.wav"""
import json
import os
import wave

import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TOTAL = json.load(open(os.path.join(ROOT, "assets", "cues.json")))["total"]
N = int(TOTAL * SR)


def rd(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0


def main():
    vo = rd(os.path.join(ROOT, "build", "vo.wav"))[:N]
    bed = rd(os.path.join(ROOT, "build", "bed.wav"))[:N]
    env = np.abs(vo)
    k = int(0.06 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")
    env = np.convolve(env, np.ones(int(0.3 * SR)) / int(0.3 * SR), mode="same")
    env = np.clip(env / (env.max() + 1e-9) * 3.0, 0, 1)
    duck = 1.0 - 0.75 * env
    mix = bed * duck * 1.9 + vo * 1.25            # bed sits ~-8 dB under speech
    mix *= min(1.0, 0.87 / (np.abs(mix).max() + 1e-9))
    mix = 0.9 * np.tanh(mix / 0.9)
    out = os.path.join(ROOT, "build", "mix.wav")
    st = np.stack([mix, mix], axis=1)
    with wave.open(out, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
    db = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-12)
    print("wrote", out, "peak %.2f dB rms %.2f dB" % (20 * np.log10(np.abs(mix).max()), db(0, TOTAL)))
    for s in json.load(open(os.path.join(ROOT, "assets", "cues.json")))["scenes"]:
        print("  %-8s %5.1f-%5.1f  %6.2f dB" % (s["id"], s["start"], s["start"] + s["dur"], db(s["start"], s["start"] + s["dur"])))


if __name__ == "__main__":
    main()
