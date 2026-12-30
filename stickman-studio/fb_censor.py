"""FB/বিপ ভার্সন — গালির জায়গায় ১ kHz বিপ বসিয়ে ক্লিপ বানানো।

মূল লাইন কয়েক ভাগে ভেঙে একই ভয়েসে নতুন করে বলা হয়েছে, মাঝে বিপ — তাই
বিপটা ঠিক গালির জায়গাতেই পড়ে (আন্দাজে নয়)।
"""
import os
import subprocess
import wave

import numpy as np
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(HERE, "build", "conf")
SR = 44100
FF = imageio_ffmpeg.get_ffmpeg_exe()


def pcm(name):
    path = os.path.join(CONF, name)
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def trim(a, th=0.006, pad=0.02):
    idx = np.where(np.abs(a) > th)[0]
    if not len(idx):
        return a
    i0 = max(0, idx[0] - int(pad * SR))
    i1 = min(len(a), idx[-1] + int(pad * SR))
    return a[i0:i1]


def beep(dur=0.45, freq=1000.0, amp=0.30, fade=0.008):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t).astype(np.float32) * amp
    s += (0.28 * np.sin(2 * np.pi * freq * 2 * t)).astype(np.float32) * amp
    f = int(fade * SR)
    env = np.ones(n, np.float32)
    env[:f] = np.linspace(0, 1, f)
    env[-f:] = np.linspace(1, 0, f)
    return s * env


def build(key, parts):
    out = []
    for p in parts:
        if isinstance(p, str):
            out.append(trim(pcm(p + ".mp3")))
        else:
            out.append(beep(p))
    a = np.concatenate(out)
    a = np.concatenate([np.zeros(int(0.04 * SR), np.float32), a,
                        np.zeros(int(0.08 * SR), np.float32)])
    peak = float(np.abs(a).max()) or 1.0
    path = os.path.join(CONF, key + "_fb.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    return path, len(a) / SR, peak


JOBS = {
    "t_line1": ["fb_t1_a", 0.46, "fb_t1_b", 0.42, "fb_t1_c"],
    "r_line1": ["fb_r1_a", 0.52, "fb_r1_b"],
    "n_clue3": ["fb_c3_a", 0.46, "fb_c3_b"],
}

if __name__ == "__main__":
    for k, parts in JOBS.items():
        path, dur, peak = build(k, parts)
        print(f"{k:9s} {dur:6.2f}s peak {peak:.2f}  {os.path.basename(path)}")
