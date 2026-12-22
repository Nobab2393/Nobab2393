#!/usr/bin/env python3
"""সিন-লেভেল VO (s2/s3/s4) — নীরবতা খুঁজে beat-এ ভাগ করে assets/vo/beats/*.wav।

কোনো টেম্পো/পিচ পরিবর্তন নেই, শুধু REAL VO-র নীরবতার জায়গায় কাটা হয়।
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
OUT = os.path.join(ROOT, "assets", "vo", "beats")
FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()

# source file -> (beat ids in order, expected split points)
SPLITS = {
    "s2.mp3": ["beat-buildup-1", "beat-buildup-2", "beat-buildup-3"],
    "s3.mp3": ["beat-open-1", "beat-open-2"],
    "s4.mp3": ["beat-reveal-1", "beat-reveal-2"],
}

# text দৈর্ঘ্য অনুযায়ী প্রত্যাশিত কাট-পয়েন্ট (অনুপাত) — নীরবতা তার কাছাকাছি বেছে নেওয়া হয়
CHARS = {
    "beat-buildup-1": 130, "beat-buildup-2": 118, "beat-buildup-3": 44,
    "beat-open-1": 125, "beat-open-2": 88,
    "beat-reveal-1": 123, "beat-reveal-2": 115,
}


def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def silences(x, thr=0.012, min_len=0.16):
    hop = int(0.01 * SR)
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    quiet = rms < thr
    runs, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * 0.01 >= min_len and i > 0 and j < n:
                runs.append(((i + j) / 2 * 0.01, (j - i) * 0.01))
            i = j
        else:
            i += 1
    return runs


def trim_edges(x, thr=0.01, pad_l=0.03, pad_r=0.09):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(pad_l * SR))
    b = min(len(x), idx[-1] + int(pad_r * SR))
    return x[a:b]


def save_wav(path, x):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def main():
    os.makedirs(OUT, exist_ok=True)
    report = {}
    for fn, beats in SPLITS.items():
        src = os.path.join(ROOT, "assets", "vo", fn)
        if not os.path.exists(src):
            print("!! missing", src)
            continue
        x = decode(src)
        runs = silences(x)
        total = len(x) / SR
        wsum = float(sum(CHARS.get(b, 100) for b in beats))
        cuts, acc = [], 0.0
        for b in beats[:-1]:
            acc += CHARS.get(b, 100)
            target = total * (acc / wsum)
            cand = [r for r in runs if r[0] > (cuts[-1] if cuts else 0.4) + 0.2]
            if not cand:
                continue
            best = min(cand, key=lambda r: abs(r[0] - target))
            cuts.append(best[0])
        print("%s  %.2fs  silences: %s" % (fn, total, ["%.2f" % r[0] for r in runs]))
        print("   cuts:", ["%.2f" % c for c in cuts])
        edges = [0.0] + cuts + [len(x) / SR]
        for k, bid in enumerate(beats):
            a, b = edges[k], edges[k + 1]
            seg = trim_edges(x[int(a * SR):int(b * SR)])
            path = os.path.join(OUT, bid + ".wav")
            save_wav(path, seg)
            report[bid] = round(len(seg) / SR, 3)
            print("   %-22s %6.2f → %6.2f  (%.2fs)" % (bid, a, b, len(seg) / SR))
    json.dump(report, open(os.path.join(ROOT, "build", "vo_splits.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
