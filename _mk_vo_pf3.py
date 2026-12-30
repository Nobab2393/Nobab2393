"""Part 3 VO: mp3 -> trimmed mono wav (48k), atempo to hit target lengths."""
import os
import subprocess
import wave

import imageio_ffmpeg
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ROOT, "assets", "pf3")
OUT = os.path.join(A, "w")
os.makedirs(OUT, exist_ok=True)

TARGET = {"q1": 6.20, "q2": 11.80, "q3": 3.90, "q4": 10.20, "q5": 3.70}
SR = 48000


def decode(p):
    raw = subprocess.run([FF, "-v", "error", "-i", p, "-f", "s16le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def span(a, thr=0.02):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


def write(p, a):
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())


for k, tgt in TARGET.items():
    a = decode(os.path.join(A, k + ".mp3"))
    s0, s1 = span(a)
    a = a[int(max(0, s0 - 0.04) * SR):int((s1 + 0.06) * SR)]
    dur = len(a) / SR
    tempo = float(np.clip(dur / tgt, 0.92, 1.38))
    tmp = os.path.join(OUT, "_t.wav")
    write(tmp, a)
    out = os.path.join(OUT, k + ".wav")
    subprocess.run([FF, "-v", "error", "-y", "-i", tmp, "-filter:a",
                    "atempo=%.4f" % tempo, "-ac", "1", "-ar", str(SR), out], check=True)
    b = decode(out)
    s0, s1 = span(b)
    b = b[int(max(0, s0 - 0.03) * SR):int((s1 + 0.05) * SR)]
    b = np.concatenate([b, np.zeros(int(0.02 * SR), np.float32)])
    peak = float(np.abs(b).max()) or 1.0
    write(out, b / peak * 0.92)
    os.remove(tmp)
    print(k, "raw %.2f" % dur, "tempo %.3f" % tempo, "-> %.2f s" % (len(b) / SR))
