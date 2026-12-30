#!/usr/bin/env python3
"""Narration (assets/vo/v01..v09.mp3) -> goat track: tempo-fit to each VO window,
duck the music bed under speech, soft-limit, write build/goat-mix.wav."""
import os
import subprocess
import sys
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
DUR = 120.0
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

VO_BASE_RATE = 1.25   # every line plays at exactly this speed; timeline.ts t0s follow it

# t0, t1, file, character pitch (asetrate factor; 1.0 = narrator voice as generated)
LINES = [
    (0.40, 7.38, "v01", 1.0),
    (7.48, 20.86, "v02", 1.0),
    (20.96, 23.65, "v03", 1.0),    # ইফাত — নিজের কণ্ঠ (voice-93), pitch হ্যাক নেই
    (23.75, 43.08, "v04", 1.0),
    (46.30, 52.28, "v05", 1.0),
    (52.60, 54.07, "v06", 1.0),    # মতিউর — নিজের কণ্ঠ (voice-94)
    (55.40, 68.23, "v07", 1.0),
    (72.30, 95.88, "v08", 1.0),
    (100.45, 119.84, "v09", 1.0),
]


def decode(path, asr=1.0):
    tmp = tempfile.mktemp(suffix=".wav")
    af = "asetrate=%d,aresample=%d" % (int(SR * asr), SR) if asr != 1.0 else "aresample=%d" % SR
    subprocess.run([FF, "-y", "-v", "error", "-i", path, "-af", af, "-ar", str(SR), "-ac", "1", tmp], check=True)
    with wave.open(tmp) as w:
        d = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    os.unlink(tmp)
    return d


def atempo(x, f):
    if abs(f - 1.0) < 1e-3:
        return x
    tmp = tempfile.mktemp(suffix=".wav")
    raw = tempfile.mktemp(suffix=".raw")
    (np.clip(x, -1, 1) * 32767).astype("<i2").tofile(raw)
    subprocess.run([FF, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", raw,
                    "-af", "atempo=%.4f" % f, "-ar", str(SR), "-ac", "1", tmp], check=True)
    with wave.open(tmp) as w:
        d = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    os.unlink(tmp)
    os.unlink(raw)
    return d


def main():
    vo = np.zeros(N, dtype=np.float32)
    print("%-4s %6s %6s %6s %6s %6s" % ("line", "t0", "len", "win", "avail", "atempo"))
    for k, (t0, t1, name, asr) in enumerate(LINES):
        x = decode(os.path.join(ROOT, "assets", "vo", name + ".mp3"), asr)
        x = x / (np.max(np.abs(x)) + 1e-9)                 # peak = 1
        x = 0.50 * np.tanh(x * 2.4) / np.tanh(2.4)         # gentle compression, then sit VO at -16 dB RMS
        win = t1 - t0
        d = len(x) / SR
        # narration never overlaps the next line: a line may run past its subtitle
        # window into the following silence, but only up to the next line's start.
        nxt = LINES[k + 1][0] if k + 1 < len(LINES) else DUR
        avail = max(0.5, nxt - t0)
        tempo = VO_BASE_RATE                       # every line exactly 1.25x
        x = atempo(x, tempo)
        if len(x) > int(avail * SR):                      # only if it would touch the next line
            x = x[: int(avail * SR)]
            x[-2000:] *= np.linspace(1, 0, 2000)
        i0 = int(t0 * SR)
        n = min(len(x), N - i0)
        fade = min(1200, n // 8)
        x = x[:n].copy()
        x[:fade] *= np.linspace(0, 1, fade)
        x[-fade:] *= np.linspace(1, 0, fade)
        vo[i0:i0 + n] += x
        print("%-4s %6.2f %6.2f %6.2f %6.2f %6.3f" % (name, t0, d, win, avail, tempo))

    with wave.open(os.path.join(ROOT, "build", "goat-bed.wav")) as w:
        bed = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    bed = bed.reshape(-1, 2).mean(axis=1)

    # duck the bed under speech (fast attack, slow release)
    env = np.abs(vo)
    k = int(0.06 * SR)
    kernel = np.ones(k) / k
    env = np.convolve(env, kernel, mode="same")
    env = np.convolve(env, np.ones(int(0.30 * SR)) / int(0.30 * SR), mode="same")
    env = np.clip(env / (env.max() + 1e-9) * 3.0, 0, 1)
    duck = 1.0 - 0.70 * env
    mix = bed * duck + vo
    mix *= min(1.0, 0.87 / (float(np.max(np.abs(mix))) + 1e-9))   # final lift to -1.2 dBFS
    mix = 0.89 * np.tanh(mix / 0.89)               # soft limit, never above -1 dB
    pk = float(np.max(np.abs(mix)))
    out = os.path.join(ROOT, "build", "goat-mix.wav")
    st = np.stack([mix, mix], axis=1)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype("<i2").tobytes())
    db = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-12)
    print("wrote %s  peak %.2f dB  rms %.2f dB" % (out, 20 * np.log10(pk), db(0, DUR)))
    sp = (vo != 0)
    print("  speech rms %.2f dB | speech-only rms %.2f dB" % (db(0, DUR), 20 * np.log10(np.sqrt(np.mean(vo[sp] ** 2)) + 1e-12) * 1.0))
    for a, b in ((0, 22), (22, 46), (46, 55), (55, 72), (72, 102), (102, 120)):
        print("  %5.1f-%5.1f s rms %6.2f dB" % (a, b, db(a, b)))


if __name__ == "__main__":
    main()
