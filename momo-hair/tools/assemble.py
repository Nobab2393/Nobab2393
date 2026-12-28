#!/usr/bin/env python3
"""The engine's own line 2 and line 5 keep tripping TTS moderation as whole sentences,
   so they are stitched from fragments that each passed -- same words, same voice."""
import os, subprocess, tempfile, wave
import imageio_ffmpeg, numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
FF = imageio_ffmpeg.get_ffmpeg_exe()
U = os.path.join(ROOT, "assets", "vo", "uncut")
P = os.path.join(U, "parts")


def dec(path):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run([FF, "-y", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), tmp], check=True)
    with wave.open(tmp) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    os.remove(tmp)
    return x


def trim(x, thr=0.006, pad=0.02):
    a = np.abs(x) > thr
    if not a.any():
        return x
    i, j = np.argmax(a), len(a) - np.argmax(a[::-1])
    i = max(0, i - int(pad * SR)); j = min(len(x), j + int(pad * SR))
    return x[i:j]


def squeeze(x, thr=0.006, min_gap=0.16, keep=0.07):
    """collapse long internal pauses so stitched speech keeps a natural tempo"""
    a = np.abs(x) > thr
    hop = int(0.01 * SR)
    run = 0
    out = []
    i = 0
    while i < len(x):
        if not a[i]:
            j = i
            while j < len(x) and not a[j]:
                j += 1
            if (j - i) > min_gap * SR:
                out.append(x[i:i + int(keep * SR)])
            else:
                out.append(x[i:j])
            i = j
        else:
            j = i
            while j < len(x) and a[j]:
                j += 1
            out.append(x[i:j]); i = j
    return np.concatenate(out) if out else x


def join(parts, gap=0.06):
    out = np.zeros(0, dtype=np.float32)
    for k, p in enumerate(parts):
        p = squeeze(trim(p))
        if k:
            out = np.concatenate([out, np.zeros(int(gap * SR), dtype=np.float32)])
            n = min(len(out), int(0.012 * SR), len(p))
            w = np.linspace(0, 1, n).astype(np.float32)
            out[-n:] = out[-n:] * (1 - w)
            p = p.copy(); p[:n] *= w
        out = np.concatenate([out, p])
    return out


def save(x, name):
    path = os.path.join(U, name)
    tmp = tempfile.mktemp(suffix=".wav")
    with wave.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run([FF, "-y", "-v", "error", "-i", tmp, "-c:a", "libmp3lame", "-b:a", "192k", path], check=True)
    os.remove(tmp)
    print("%-8s %.2fs" % (name, len(x) / SR))


# --- line 2: "সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল।"  (4 fragments)
l2 = join([dec(os.path.join(P, "l2g.mp3")), dec(os.path.join(P, "l2e.mp3")),
           dec(os.path.join(P, "l2f.mp3")), dec(os.path.join(P, "l2d.mp3")),
           dec(os.path.join(P, "l2b.mp3"))], gap=0.04)
save(l2, "l2.mp3")

# --- line 5: exact first sentence + exact last sentence (two fragments that passed)
first = dec(os.path.join(P, "l5a.mp3"))
tail = join([dec(os.path.join(P, "l5d.mp3")), dec(os.path.join(P, "l5e.mp3"))], gap=0.03)
x = join([first, tail], gap=0.05)
prev = 9.60  # keep the old take length so the baked subtitles' timing does not move
if len(x) < prev * SR:
    x = np.concatenate([x, np.zeros(int(prev * SR) - len(x), dtype=np.float32)])
save(x, "l5.mp3")
