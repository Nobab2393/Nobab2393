"""পার্ট ২-এর এফবি কাট — গালির জায়গায় ১ kHz বিপ, ঠিক শব্দটার উপর।

প্রতিটা গালিওয়ালা লাইন ভেঙে একই ভয়েসে নতুন করে বলা হয়েছে (build/conf2-এর
`*_a/_b/...` ক্লিপ), তারপর মাঝখানে বিপ বসিয়ে জোড়া হয় — তাই বিপ আন্দাজে নয়,
হুবহু গালির স্লটে পড়ে আর লয় একই থাকে।

    python3 fb_censor2.py          # build/conf2/<key>_fb.wav
"""
import os
import subprocess
import wave

import numpy as np
import imageio_ffmpeg

HERE = os.path.dirname(os.path.abspath(__file__))
CONF = os.path.join(HERE, "build", "conf2")
SR = 44100
FF = imageio_ffmpeg.get_ffmpeg_exe()


def pcm(name):
    path = os.path.join(CONF, name + ".mp3")
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def trim(a, th=0.006, pad=0.025):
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
            out.append(trim(pcm(p)))
        else:
            out.append(beep(p))
    a = np.concatenate(out)
    a = a / max(0.9, float(np.abs(a).max()))
    a = np.concatenate([np.zeros(int(0.05 * SR), np.float32), a,
                        np.zeros(int(0.10 * SR), np.float32)])
    path = os.path.join(CONF, key + "_fb.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    return path, len(a) / SR


# key → [ক্লিপ, বিপ-দৈর্ঘ্য, ক্লিপ, ...]
JOBS = {
    "n_hook2":    ["n_hook2_a", 0.62, "n_hook2_b"],
    "t_line1_2":  ["t_line1_2_a", 0.46, "t_line1_2_b"],
    "r_line1_2":  ["r_line1_2_a", 0.50, "r_line1_2_b"],
    "r_line2_2":  [0.58, "r_line2_2_b", 0.44],
}

if __name__ == "__main__":
    for k, parts in JOBS.items():
        missing = [p for p in parts if isinstance(p, str) and
                   not os.path.exists(os.path.join(CONF, p + ".mp3"))]
        if missing:
            print(f"{k:11s} SKIP — নেই: {', '.join(missing)}")
            continue
        path, dur = build(k, parts)
        print(f"{k:11s} {dur:6.2f}s  {os.path.basename(path)}")
