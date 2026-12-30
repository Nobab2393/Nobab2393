#!/usr/bin/env python3
"""VO বসানো: প্রতি লাইন window-এ ফিট করার জন্য atempo (পিচ ঠিক থাকে), বেড ডাকিং, লিমিটার।"""
import os
import subprocess
import sys
import wave

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
DUR = 45.0
N = int(DUR * SR)
FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()

# (ফাইল, শুরুর সময়, টেম্পো) — টেম্পো এমন ভাবে বাছা যাতে কোনো লাইন পরেরটার গায়ে না পড়ে
PLAN = [
    ("v01", 0.22, 1.55),
    ("v02", 4.20, 1.00),
    ("v03", 8.60, 1.00),
    ("v04", 13.20, 1.60),
    ("v05", 16.55, 1.00),
    ("v06", 25.30, 1.15),
    ("v07", 37.25, 1.68),
    ("v08", 39.18, 1.68),
    ("v09", 41.12, 1.68),
    ("v10", 43.10, 1.80),
]


def load(path):
    w = wave.open(path)
    a = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64) / 32768
    if w.getnchannels() == 2:
        a = a.reshape(-1, 2).mean(axis=1)
    w.close()
    return a


def trim(a, thr=0.012, lead=0.05, tail=0.12):
    idx = np.where(np.abs(a) > thr)[0]
    s = max(0, idx[0] - int(lead * SR))
    e = min(len(a), idx[-1] + int(tail * SR))
    return a[s:e]


def atempo(a, k):
    if abs(k - 1.0) < 0.02:
        return a
    tmp_in, tmp_out = "/tmp/vo_in.wav", "/tmp/vo_out.wav"
    w = wave.open(tmp_in, "wb")
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes())
    w.close()
    subprocess.run([FF, "-y", "-v", "error", "-i", tmp_in, "-filter:a", "atempo=%.3f" % k, tmp_out], check=True)
    return load(tmp_out)


vo = np.zeros(N + SR)
for name, at, k in PLAN:
    a = trim(load(os.path.join(ROOT, "build", "vo", name + ".wav")))
    a = atempo(a, k)
    # ভয়েস ক্লিন: 85 Hz HP + হালকা প্রেজেন্স + সফট কম্প্রেশন
    a = signal.sosfilt(signal.butter(2, 85, "high", fs=SR, output="sos"), a)
    a = a / (np.abs(a).max() + 1e-9) * 0.92
    n = len(a)
    fade = int(0.012 * SR)
    a[:fade] *= np.linspace(0, 1, fade)
    a[-fade:] *= np.linspace(1, 0, fade)
    i = int(at * SR)
    if i + n > len(vo):
        n = len(vo) - i
        a = a[:n]
    vo[i:i + n] += a
    print("%s @%.2f x%.2f → ends %.2f" % (name, at, k, at + n / SR))

# VO লেভেল: স্পিচ RMS ≈ −15 dB
speech = vo[np.abs(vo) > 0.01]
rms = np.sqrt(np.mean(speech ** 2)) if len(speech) else 1
vo *= 10 ** ((-15 - 20 * np.log10(rms + 1e-9)) / 20)
print("vo rms", 20 * np.log10(np.sqrt(np.mean(vo[np.abs(vo) > 0.005] ** 2)) + 1e-9))

bed = load(os.path.join(ROOT, "build", "lc-audio.wav"))
if len(bed) < N:
    bed = np.pad(bed, (0, N - len(bed)))
bed = bed[:N]

# ডাকিং: VO চলার সময় বেড ~৫ dB নিচে, ২৫০ ms ramp
act = (np.abs(vo[:N]) > 0.006).astype(np.float64)
k = int(0.25 * SR)
env = np.convolve(act, np.ones(k) / k, mode="same")
duck = 1 - 0.44 * np.clip(env * 3, 0, 1)
mix = bed * duck + vo[:N] * 0.95

# লিমিটার + নরমালাইজ
mix = np.tanh(mix * 1.0) * 0.98
pk = np.abs(mix).max()
mix *= 0.89 / (pk + 1e-9)
mix[int(36.05 * SR):int(36.95 * SR)] = 0.0

w = wave.open(os.path.join(ROOT, "build", "lc-final.wav"), "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(SR)
w.writeframes((np.stack([mix, mix], 1) * 32767).astype("<i2").tobytes())
w.close()
print("mix → build/lc-final.wav  peak %.2f dB  rms %.1f dB" %
      (20 * np.log10(np.abs(mix).max()), 20 * np.log10(np.sqrt((mix ** 2).mean()))))
