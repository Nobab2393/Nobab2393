#!/usr/bin/env python3
"""ডোরেমন বনাম বেন টেন — VO-টাইমড টাইমলাইন (২৪ fps)।

কোডের buildDoraBen() লজিক এখানে পোর্ট করা: line start/dur আসে আসল VO থেকে,
beat anchor-গুলো (dial/transform/beam/pocket/door/reflect/mini/silence/reveal/card)
আসে word-time থেকে — শুধু word-time এখানে proportional (char-fraction)।
"""
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VO = os.path.join(ROOT, "assets", "vo")
SR = 48000

FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()

# কোড থেকে হুবহু (id, speaker, gap, text, keys, say)
DEFS = [
    ("a1", "narrator", 0.20, "ডোরেমন বনাম বেন টেন!", ["ডোরেমন", "বেন টেন"], None),
    ("a2", "narrator", 0.10, "একদিকে ভবিষ্যতের পকেট, অন্যদিকে দশটা এলিয়েনের ঘড়ি!",
     ["ভবিষ্যতের পকেট", "এলিয়েনের ঘড়ি"], "একদিকে ভবিষ্যতের পকেট, অন্যদিকে দশটা এলিয়েনের ঘড়ি!"),
    ("b1", "narrator", 0.90, "বেন ঘড়ি ঘোরাতেই সবুজ আলোয় শরীর বদলে গেল ক্রিস্টাল দানবে!",
     ["সবুজ আলোয়", "ক্রিস্টাল দানবে"], None),
    ("b2", "narrator", 0.15, "বুক থেকে বেরোলো গোলাপি রশ্মি, পুরো ছাদ কেঁপে উঠল!",
     ["গোলাপি রশ্মি", "কেঁপে উঠল"], None),
    ("c1", "narrator", 1.00, "কিন্তু ডোরেমন পকেট থেকে বের করল যেকোনো জায়গার দরজা!",
     ["পকেট", "দরজা"], None),
    ("c2", "narrator", 0.15, "রশ্মিটা দরজা দিয়ে ঢুকে বেনের পেছন দিয়েই ফিরে এলো!",
     ["ফিরে এলো"], None),
    ("c3", "narrator", 0.15, "কিন্তু পকেটে আরও একটা জিনিস ছিল...", ["আরও একটা"], None),
    ("d1", "narrator", 1.20, "ডোরেমন ধীরে ধীরে বের করল একটা ছোট্ট সবুজ ঘড়ি...",
     ["ছোট্ট সবুজ ঘড়ি"], None),
    ("d2", "narrator", 0.15, "বেনের ঘড়িটা আসলে ডোরেমনই বানিয়ে দিয়েছিল ভবিষ্যৎ থেকে!",
     ["ডোরেমনই বানিয়ে", "ভবিষ্যৎ"], None),
    ("e1", "narrator", 0.80, "তাহলে জিতল কে? Comment-এ এক শব্দে লেখো — ডোরেমন, নাকি বেন!",
     ["জিতল কে", "এক শব্দে"], "তাহলে জিতল কে? কমেন্টে এক শব্দে লেখো, ডোরেমন নাকি বেন!"),
    ("e2", "narrator", 0.10, "এমন লড়াই আরও দেখতে follow করে রাখো!", ["follow"], None),
]

# এক ফাইলে দুটো লাইন (a1+a2) — নীরবতা খুঁজে ভাগ করা হয়
SPLIT = {"hook.mp3": ["a1", "a2"]}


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


def trim(x, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.03 * SR)): min(len(x), idx[-1] + int(0.09 * SR))]


def main():
    # ── hook.mp3 → a1 + a2 ──
    durs, clips = {}, {}
    hook_path = os.path.join(VO, "hook.mp3")
    if os.path.exists(hook_path):
        x = decode(hook_path)
        runs = silences(x)
        cand = [r for r in runs if 0.8 < r[0] < 5.0]
        cut = (max(cand, key=lambda r: r[1])[0] if cand else 3.0)
        parts = [trim(x[: int(cut * SR)]), trim(x[int(cut * SR):])]
        for i, (bid, seg) in enumerate(zip(SPLIT["hook.mp3"], parts)):
            durs[bid] = len(seg) / SR
            clips[bid] = seg
        print("hook split at %.2fs → a1 %.2fs / a2 %.2fs" % (cut, durs["a1"], durs["a2"]))
    for bid, _spk, _gap, _t, _k, _say in DEFS:
        if bid in durs:
            continue
        p = os.path.join(VO, bid + ".mp3")
        if not os.path.exists(p):
            raise SystemExit("missing VO for " + bid)
        x = trim(decode(p))
        durs[bid] = len(x) / SR
        clips[bid] = x

    # ── layoutLines: start = prev_end + gap ──
    lines, cursor = [], 0.0
    for bid, spk, gap, text, keys, say in DEFS:
        start = cursor + gap
        lines.append({"id": bid, "speaker": spk, "text": text, "keys": keys,
                      "say": say or text, "gap": gap,
                      "start": round(start, 3), "dur": round(durs[bid], 3),
                      "end": round(start + durs[bid], 3)})
        cursor = start + durs[bid]

    L = {l["id"]: l for l in lines}

    def W(bid, word):
        """proportional word-time: লাইনের ভেতরে শব্দের চার-ভগ্নাংশ অনুযায়ী"""
        l = L[bid]
        t = l["say"]
        i = t.find(word)
        if i < 0:
            i = l["text"].find(word)
        if i < 0:
            return l["start"] + l["dur"] * 0.5
        centre = i + len(word) / 2
        return l["start"] + max(0.0, min(1.0, centre / max(1, len(t)))) * l["dur"]

    end = lambda l: l["start"] + l["dur"]

    dialAt = 0.15
    hookTextAt = 0.30
    transformAt = W("b1", "ঘড়ি") + 0.30
    chromaAt = transformAt + 0.90
    beamAt = W("b2", "রশ্মি") - 0.40
    pocketAt = W("c1", "পকেট") - 0.30
    doorAt = W("c1", "দরজা") - 0.20
    reflectAt = W("c2", "ফিরে") - 0.60
    loopTextAt = L["c3"]["start"] - 0.20
    miniAt = W("d1", "সবুজ ঘড়ি") - 0.50
    closeupAt = W("d1", "ধীরে")
    silenceAt = closeupAt + 1.60
    revealAt = silenceAt + 1.00
    friendAt = end(L["d2"]) + 0.30
    cardAt = max(end(L["e2"]) + 0.20, friendAt + 2.20)
    duration = cardAt + 2.00

    anchors = dict(dialAt=dialAt, hookTextAt=hookTextAt, transformAt=transformAt, chromaAt=chromaAt,
                   beamAt=beamAt, pocketAt=pocketAt, doorAt=doorAt, reflectAt=reflectAt,
                   loopTextAt=loopTextAt, miniAt=miniAt, closeupAt=closeupAt, silenceAt=silenceAt,
                   revealAt=revealAt, friendAt=friendAt, cardAt=cardAt)

    # ── sfx grid (কোডের মতো) ──
    sfx = [
        (dialAt, "omnitrixDial"), (transformAt, "transformBoom"), (chromaAt, "cityRumble"),
        (beamAt, "crystalBeam"), (pocketAt, "pocketPop"), (doorAt, "doorWhoosh"),
        (reflectAt, "beamReflect"), (miniAt, "pocketPop"),
        (revealAt, "omnitrixDial"), (revealAt + 0.15, "drop"),
        (friendAt, "friendChime"), (cardAt, "flat"),
    ]
    t = beamAt + 0.3
    while t < pocketAt:
        sfx.append((t, "cityRumble"))
        t += 0.5
    t = dialAt + 0.4
    while t < transformAt:
        sfx.append((t, "tick"))
        t += 0.4
    sfx.sort()

    tl = {"fps": 24, "duration": round(duration, 3), "lines": lines,
          "anchors": {k: round(v, 3) for k, v in anchors.items()},
          "sfx": [{"t": round(a, 3), "k": k} for a, k in sfx],
          "silence": [silenceAt, revealAt]}
    out = os.path.join(ROOT, "src", "timeline.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(tl, open(out, "w"), indent=1)

    # VO-কে WAV-এ রাখি (কাটা/ট্রিম করা), যাতে audio ও lipsync একই সোর্স ব্যবহার করে
    import wave
    vdir = os.path.join(ROOT, "build", "vo")
    os.makedirs(vdir, exist_ok=True)
    for bid, seg in clips.items():
        with wave.open(os.path.join(vdir, bid + ".wav"), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(seg, -1, 1) * 32767).astype(np.int16).tobytes())

    for l in lines:
        print("  %-3s %6.2f → %6.2f  (%4.2fs)  %s" % (l["id"], l["start"], l["end"], l["dur"], l["text"][:46]))
    for k, v in anchors.items():
        print("  %-12s %6.2f" % (k, v))
    print("DURATION %.2fs @24fps = %d frames" % (duration, int(round(duration * 24))))


if __name__ == "__main__":
    main()
