#!/usr/bin/env python3
"""ডোরেমন বনাম বেন টেন — VO (১×) + কোডের SFX + মিউজিক লেয়ার → build/db-audio.wav (stereo)
এবং ঠোঁটের এনভেলপ src/vo-env.json (24 fps)।"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
A = TL["anchors"]
FPS = TL["fps"]
DUR = TL["duration"]
N = int(DUR * SR)
rng = np.random.default_rng(23)

FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()


# ── DSP ──
def norm(x):
    return (x / (np.abs(x).max() + 1e-9) * 0.9).astype(np.float32)


def noise(n):
    return rng.normal(0, 1, n).astype(np.float32)


def sine(f, n, ph=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + ph).astype(np.float32)


def sweep(f0, f1, n):
    f = np.linspace(f0, f1, n)
    return np.sin(np.cumsum(2 * np.pi * f / SR)).astype(np.float32)


def lp(x, cut, order=2):
    n = len(x)
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / (1 + (fr / cut) ** (2 * order))
    return np.fft.irfft(X, n).astype(np.float32)


def hp(x, cut, order=2):
    return (x - lp(x, cut, order)).astype(np.float32)


def bp(x, lo, hi):
    return hp(lp(x, hi), lo)


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    return (np.clip(t / max(a, 1e-4), 0, 1) * np.exp(-t * d)).astype(np.float32)


L = np.zeros(N, np.float32)
R = np.zeros(N, np.float32)
VO = np.zeros(N, np.float32)


def add(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i < 0:
        sig = sig[-i:]
        i = 0
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[: j - i] * np.float32(g)


def add_pan(sig, at, g, pan=0.0):
    add(L, sig, at, g * np.sqrt((1 - pan) / 2) * 1.414)
    add(R, sig, at, g * np.sqrt((1 + pan) / 2) * 1.414)


# ── SFX ──
def sfx_omnitrix_dial():
    n = int(0.85 * SR)
    s = np.zeros(n, np.float32)
    for i in range(4):
        m = int(0.07 * SR)
        x = (np.sign(sine(1320, m)) * 0.5) * env(m, 0.001, 30)
        add(s, x, i * 0.11, 0.28)
    m = int(0.4 * SR)
    add(s, sweep(880, 1760, m) * env(m, 0.01, 4), 0.45, 0.35)
    return norm(s)


def sfx_transform_boom():
    n = int(1.5 * SR)
    s = sweep(90, 28, n) * np.exp(-np.arange(n) / SR * 1.4)
    s += lp(noise(n), 900) * np.exp(-np.arange(n) / SR * 1.8) * 0.8
    s += sweep(220, 880, n) * np.exp(-np.arange(n) / SR * 2.6) * 0.35
    return norm(s.astype(np.float32))


def sfx_crystal_beam():
    n = int(1.6 * SR)
    s = sweep(1568, 2093, n) * 0.28
    s += sine(70, n) * np.exp(-np.arange(n) / SR * 1.2) * 0.7
    s += bp(noise(n), 2600, 6000) * 0.35
    s *= (0.7 + 0.3 * np.abs(np.sin(2 * np.pi * 9 * np.arange(n) / SR)))
    return norm(s.astype(np.float32))


def sfx_pocket_pop():
    n = int(0.35 * SR)
    s = sweep(520, 1040, n) * env(n, 0.004, 10)
    s += bp(noise(n), 1400, 2600) * env(n, 0.001, 22) * 0.4
    return norm(s.astype(np.float32))


def sfx_air_blast():
    n = int(0.9 * SR)
    s = lp(noise(n), 700) * env(n, 0.01, 4.5)
    s += sweep(140, 55, n) * env(n, 0.004, 6) * 0.7
    return norm(s.astype(np.float32))


def sfx_door_whoosh():
    n = int(1.1 * SR)
    s = bp(noise(n), 700, 1800) * np.sin(np.linspace(0, np.pi, n)) ** 1.4
    s += sine(660, n) * env(n, 0.02, 3.2) * 0.35
    s += sweep(990, 660, n) * env(n, 0.02, 3.0) * 0.2
    return norm(s.astype(np.float32))


def sfx_beam_reflect():
    n = int(1.2 * SR)
    s = sweep(2093, 1046, n) * 0.3
    s += bp(noise(n), 2200, 6000) * env(n, 0.004, 5) * 0.5
    s += sweep(80, 34, n) * env(n, 0.004, 4) * 0.8
    return norm(s.astype(np.float32))


def sfx_city_rumble():
    n = int(1.0 * SR)
    s = sine(48, n) * env(n, 0.02, 4) + lp(noise(n), 220) * env(n, 0.01, 5) * 0.7
    return norm(s.astype(np.float32))


def sfx_friend_chime():
    n = int(1.3 * SR)
    s = np.zeros(n, np.float32)
    for f, off in ((784, 0.0), (988, 0.16), (1175, 0.32)):
        m = int(0.9 * SR)
        add(s, sine(f, m) * env(m, 0.006, 4), off, 0.5)
    return norm(s)


def sfx_tick():
    n = int(0.12 * SR)
    s = hp(noise(n), 2500) * env(n, 0.001, 80)
    s += sine(1900, n) * env(n, 0.001, 100) * 0.3
    return norm(s.astype(np.float32))


def sfx_drop():
    n = int(0.5 * SR)
    return norm((sweep(900, 200, n) * env(n, 0.002, 20)).astype(np.float32))


def sfx_flat():
    n = int(0.7 * SR)
    return norm((sine(60, n) * env(n, 0.004, 9) + lp(noise(n), 400) * env(n, 0.004, 12) * 0.5).astype(np.float32))


SFX = {
    "omnitrixDial": sfx_omnitrix_dial, "transformBoom": sfx_transform_boom,
    "crystalBeam": sfx_crystal_beam, "pocketPop": sfx_pocket_pop,
    "airBlast": sfx_air_blast, "doorWhoosh": sfx_door_whoosh,
    "beamReflect": sfx_beam_reflect, "cityRumble": sfx_city_rumble,
    "friendChime": sfx_friend_chime, "tick": sfx_tick, "drop": sfx_drop, "flat": sfx_flat,
}

GAIN = {"omnitrixDial": 0.55, "transformBoom": 0.95, "crystalBeam": 0.7, "pocketPop": 0.5,
        "airBlast": 0.6, "doorWhoosh": 0.6, "beamReflect": 0.7, "cityRumble": 0.32,
        "friendChime": 0.5, "tick": 0.22, "drop": 0.45, "flat": 0.6}


# ── VO ──
def build_vo():
    for l in TL["lines"]:
        p = os.path.join(ROOT, "build", "vo", l["id"] + ".wav")
        raw = subprocess.run([FF, "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                             capture_output=True).stdout
        x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
        f = int(0.012 * SR)
        if len(x) > 2 * f:
            x[:f] *= np.linspace(0, 1, f)
            x[-f:] *= np.linspace(1, 0, f)
        add(VO, x, l["start"], 1.0)
        print("  VO %-3s %6.2f  %.2fs (1×)" % (l["id"], l["start"], len(x) / SR))


def write_env():
    hop = SR // FPS
    nf = int(np.ceil(DUR * FPS))
    e = np.zeros(nf, np.float32)
    feats = []
    win = np.hanning(hop).astype(np.float32)
    for k in range(nf):
        seg = VO[k * hop:(k + 1) * hop]
        if len(seg) < hop:
            seg = np.pad(seg, (0, hop - len(seg)))
        e[k] = np.sqrt(np.mean(seg ** 2))
        mag = np.abs(np.fft.rfft(seg * win))
        fr = np.fft.rfftfreq(hop, 1 / SR)
        lo = mag[(fr >= 150) & (fr < 700)].sum()
        mid = mag[(fr >= 700) & (fr < 1800)].sum()
        hi = mag[(fr >= 1800) & (fr < 4200)].sum()
        tot = lo + mid + hi + 1e-9
        feats.append((lo / tot, mid / tot, hi / tot,
                      float((mag * fr).sum() / (mag.sum() + 1e-9))))
    raw = e / max(float(np.percentile(e, 95)), 1e-6)
    w = 9
    pad = np.pad(raw, w // 2, mode="edge")
    base = np.array([pad[i:i + w].min() for i in range(len(raw))], dtype=np.float32)
    x = np.clip((raw - base * 1.02) / 0.45, 0, 1) ** 0.70
    jaw, prev = [], 0.0
    for v in x:
        cur = float(v)
        prev = cur if cur > prev else prev * 0.58 + cur * 0.42
        if prev < 0.10:
            prev = 0.0
        jaw.append(round(min(1.0, prev), 3))
    vis, held, holdn = [], "CLOSED", 0
    for k, jv in enumerate(jaw):
        if jv < 0.12:
            want = "CLOSED"
        else:
            lo, mid, hi, cent = feats[k]
            if lo > 0.66 and cent < 1500:
                want = "OO"
            elif hi > 0.52:
                want = "EE"
            elif jv > 0.42:
                want = "AA"
            else:
                want = "SMALL"
        if want == held:
            holdn = 0
        else:
            holdn += 1
            if holdn >= 2 or want == "CLOSED" or held == "CLOSED":
                held, holdn = want, 0
        vis.append(held)
    json.dump({"fps": FPS, "jaw": jaw, "vis": vis}, open(os.path.join(ROOT, "src", "vo-env.json"), "w"))
    from collections import Counter
    c = Counter(vis)
    print("vo-env %d frames @%dfps — open %d%%; %s" % (
        nf, FPS, int(100 * np.mean(np.array(jaw) > 0.10)),
        " ".join("%s %d%%" % (k, int(100 * v / nf)) for k, v in c.most_common())))


def music_bed():
    """মিউজিক লেয়ার: লড়াইয়ের ড্রোন/পালস, রিভিলে টেনশন, সাইলেন্সে শূন্য।"""
    n = N
    t = np.arange(n) / SR
    bed = np.zeros(n, np.float32)
    # ধীর ড্রোন + পালস
    root = 46.0
    bed += np.sin(2 * np.pi * root * t) * 0.30
    bed += np.sin(2 * np.pi * root * 1.5 * t + 1) * 0.14
    bed += np.sin(2 * np.pi * root * 2.0 * t + 2) * 0.10
    pulse = (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 1.9 * t))).astype(np.float32)
    # সিন-ভিত্তিক গেইন কার্ভ
    g = np.zeros(n, np.float32)
    marks = [(0.0, 0.55), (A["transformAt"], 0.95), (A["beamAt"], 0.85),
             (A["pocketAt"], 0.6), (A["reflectAt"], 0.95), (A["miniAt"], 0.5),
             (A["closeupAt"], 0.35), (A["silenceAt"], 0.0), (A["revealAt"], 1.0),
             (A["friendAt"], 0.7), (A["cardAt"], 0.5), (DUR, 0.25)]
    for i in range(len(marks) - 1):
        a, ga = marks[i]
        b, gb = marks[i + 1]
        i0, i1 = int(a * SR), int(b * SR)
        g[i0:i1] = np.linspace(ga, gb, max(1, i1 - i0))
    bed = bed * pulse * g
    bed = lp(bed, 2200)
    add(L, bed, 0, 0.55)
    add(R, bed * 0.97, 0, 0.55)
    # উঁচু টেনশন স্ট্রিং (রিভিলের আগে)
    riser = np.zeros(n, np.float32)
    a, b = A["closeupAt"] - 0.4, A["silenceAt"]
    m = int((b - a) * SR)
    if m > 100:
        r = sweep(180, 1400, m) * np.linspace(0.02, 0.5, m) ** 1.6
        add(riser, r, a, 0.5)
        add(L, r, a, 0.25)
        add(R, r, a, 0.25)


def main():
    global L, R
    build_vo()
    write_env()
    music_bed()

    # SFX
    for ev in TL["sfx"]:
        fn = SFX.get(ev["k"])
        if not fn:
            continue
        t = ev["t"]
        pan = 0.25 * (1 if ev["k"] in ("crystalBeam", "beamReflect") else -1 if ev["k"] == "doorWhoosh" else 0)
        add_pan(fn(), t, GAIN.get(ev["k"], 0.5), pan)

    # ১ সেকেন্ড dead silence — সব লেয়ার শূন্য
    s0, s1 = int(A["silenceAt"] * SR), int(A["revealAt"] * SR)
    L[s0:s1] *= 0.0
    R[s0:s1] *= 0.0

    # ডাকিং
    blk = 480
    nb = len(VO) // blk
    e = np.abs(VO[: nb * blk]).reshape(nb, blk).max(axis=1)
    e = np.convolve(e, np.ones(7) / 7, mode="same")
    e = np.clip(e / (e.max() + 1e-9) * 2.2, 0, 1)
    duck = np.concatenate([np.repeat(1 - 0.45 * e, blk), np.ones(len(L) - nb * blk, np.float32)])
    L *= duck.astype(np.float32) * 0.68
    R *= duck.astype(np.float32) * 0.68

    # VO ডান-বাঁয়ে হালকা
    add(L, VO, 0, 0.98)
    add(R, VO, 0, 0.96)

    outl = np.tanh(L * 1.1) * 0.95
    outr = np.tanh(R * 1.1) * 0.95
    pk = max(np.abs(outl).max(), np.abs(outr).max())
    if pk > 0.98:
        outl *= 0.98 / pk
        outr *= 0.98 / pk
    f = int(0.35 * SR)
    outl[:f] *= np.linspace(0, 1, f)
    outr[:f] *= np.linspace(0, 1, f)
    outl[-f:] *= np.linspace(1, 0, f)
    outr[-f:] *= np.linspace(1, 0, f)

    wav = os.path.join(ROOT, "build", "db-audio.wav")
    st = np.stack([outl, outr], axis=1)
    with wave.open(wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())
    print("wav %s  %.2f MB  dur %.2fs  peak %.2f" % (wav, os.path.getsize(wav) / 1e6, DUR, pk))


if __name__ == "__main__":
    main()
