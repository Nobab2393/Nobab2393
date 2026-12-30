#!/usr/bin/env python3
"""মর্গের লিফটে ৩ নম্বর যাত্রী — VO (১×, কোনো টেম্পো চেঞ্জ নেই) +
full sound design: লিফট-ড্রোন, রেড অ্যালার্ম, ওজন-বিপ, হার্টবিট, লোডশেডিং
সাইলেন্স, আয়নার ফিসফিসানি, রক্তের ফোঁটা, হ্যাচ-স্ক্রিম, শেষে ধাক্কা।
আউটপুট: build/ml-audio.wav (stereo) + src/lib/vo-env.json (24fps ঠোঁট)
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
TL = json.load(open(os.path.join(ROOT, "src", "lib", "timeline.json")))
FPS = int(TL.get("fps", 24))
DUR = float(TL["total"])
N = int(DUR * SR)
T = np.arange(N) / SR

FF = subprocess.run(
    [sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
    capture_output=True, text=True,
).stdout.strip()
rng = np.random.default_rng(7)

BEATS = {b["id"]: b for s in TL["scenes"] for b in s["beats"]}
SC = {s["code"]: s for s in TL["scenes"]}


# ───────── DSP ─────────
def norm(x):
    p = float(np.abs(x).max()) + 1e-9
    return (x / p * 0.9).astype(np.float32)


def noise(n):
    return rng.normal(0, 1, n).astype(np.float32)


def sine(f, n, ph=0.0):
    return np.sin(2 * np.pi * f * np.arange(n) / SR + ph).astype(np.float32)


def sweep(f0, f1, n):
    f = np.linspace(f0, f1, n)
    ph = np.cumsum(2 * np.pi * f / SR)
    return np.sin(ph).astype(np.float32)


def lp(x, cut, order=2):
    # FFT low-pass (fast, no python recursion)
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
    at = np.clip(t / max(a, 1e-4), 0, 1)
    return (at * np.exp(-t * d)).astype(np.float32)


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


def add_st(sig, at, g, pan=0.0):
    """pan -1..1 → L/R"""
    gl = g * np.sqrt((1 - pan) / 2) * 1.414
    gr = g * np.sqrt((1 + pan) / 2) * 1.414
    add(L, sig, at, gl)
    add(R, sig, at, gr)


# ───────── SFX ─────────
def sfx_cable_screech():
    n = int(2.6 * SR)
    x = sweep(300, 900, n) * 0.5
    x += bp(noise(n), 1200, 4200) * 0.5
    grain = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 17 * T[:n]))
    e = np.concatenate([np.linspace(0, 1, int(0.08 * SR)),
                        np.exp(-np.arange(n - int(0.08 * SR)) / SR * 0.8)])
    return norm((x * grain * e).astype(np.float32))


def sfx_alarm_beep(f=880.0, dur=0.16):
    n = int(dur * SR)
    x = sine(f, n) * 0.7 + sine(f * 2, n) * 0.3
    return norm((x * env(n, 0.004, 5)).astype(np.float32))


def sfx_groan():
    n = int(2.0 * SR)
    x = sweep(110, 62, n) * 0.8 + bp(noise(n), 120, 700) * 0.5
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 3.4 * T[:n])
    return norm((x * am * env(n, 0.25, 1.1)).astype(np.float32))


def sfx_weight_bing():
    n = int(0.5 * SR)
    x = sine(1320, n) * env(n, 0.002, 9) * 0.6 + sine(1980, n) * env(n, 0.002, 13) * 0.2
    return norm(x.astype(np.float32))


def sfx_heartbeat():
    n = int(1.1 * SR)
    s = np.zeros(n, np.float32)
    for off, g in ((0.0, 1.0), (0.26, 0.6)):
        m = int(0.3 * SR)
        x = sine(50, m) * env(m, 0.004, 12) + sine(74, m) * env(m, 0.003, 16) * 0.45
        add(s, x, off, g)
    return norm(s)


def sfx_knock():
    n = int(0.9 * SR)
    s = np.zeros(n, np.float32)
    for k, off in enumerate((0.0, 0.18, 0.34)):
        m = int(0.22 * SR)
        x = hp(noise(m), 700) * env(m, 0.001, 34) * 0.7
        x += sine(120, m) * env(m, 0.002, 26) * 0.8
        add(s, x, off, 0.9 - k * 0.12)
    return norm(s)


def sfx_power_cut():
    n = int(1.4 * SR)
    x = bp(noise(n), 200, 2200) * np.exp(-np.arange(n) / SR * 7)
    x += sine(120, n) * np.exp(-np.arange(n) / SR * 4) * 0.5
    return norm(x.astype(np.float32))


def sfx_hum(dur, f=100.0):
    n = int(dur * SR)
    x = sine(f, n) * 0.5 + sine(f * 2.02, n) * 0.22 + sine(f * 3.01, n) * 0.1
    x *= (1 + 0.1 * np.sin(2 * np.pi * 0.6 * T[:n]))
    return norm(x.astype(np.float32))


def sfx_flashlight_click():
    n = int(0.14 * SR)
    x = hp(noise(n), 2500) * env(n, 0.001, 90)
    x += sine(2400, n) * env(n, 0.001, 120) * 0.3
    return norm(x.astype(np.float32))


def sfx_scrape():
    n = int(1.8 * SR)
    x = bp(noise(n), 900, 5200) * (0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 2.2 * T[:n])))
    x *= np.exp(-np.arange(n) / SR * 1.4)
    return norm(x.astype(np.float32))


def sfx_drip():
    n = int(0.5 * SR)
    x = sweep(1500, 420, n) * env(n, 0.001, 22)
    x += hp(noise(n), 3000) * env(n, 0.001, 60) * 0.2
    return norm(x.astype(np.float32))


def sfx_creak():
    n = int(1.6 * SR)
    x = sine(80, n) * 0.4 + bp(noise(n), 300, 1400) * 0.4
    x *= (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 0.9 * T[:n])))
    x *= np.sin(np.linspace(0, np.pi, n)) ** 0.6
    return norm(x.astype(np.float32))


def sfx_riser(dur=2.6):
    n = int(dur * SR)
    x = sweep(180, 1500, n) * 0.5 + bp(noise(n), 300, 5000) * 0.5
    x *= np.linspace(0.05, 1.0, n) ** 1.8
    return norm(x.astype(np.float32))


def sfx_boom():
    n = int(2.4 * SR)
    x = sweep(130, 30, n) * np.exp(-np.arange(n) / SR * 1.5)
    x += lp(noise(n), 260) * np.exp(-np.arange(n) / SR * 2.0) * 0.8
    return norm(x.astype(np.float32))


def sfx_sting():
    n = int(1.6 * SR)
    x = sweep(2600, 900, n) * 0.4
    x += np.sign(sweep(1400, 600, n)) * 0.25
    x += bp(noise(n), 800, 6000) * 0.4
    x *= np.exp(-np.arange(n) / SR * 2.4)
    return norm(x.astype(np.float32))


def sfx_whisper(dur=2.6):
    n = int(dur * SR)
    x = bp(noise(n), 1400, 5000)
    am = 0.2 + 0.8 * np.abs(np.sin(2 * np.pi * 3.3 * T[:n]))
    x = x * am * np.exp(-np.arange(n) / SR * 0.4)
    return norm(x.astype(np.float32))


def sfx_snap():
    n = int(0.5 * SR)
    x = hp(noise(n), 2000) * env(n, 0.001, 45)
    x += sine(3000, n) * env(n, 0.001, 70) * 0.35
    return norm(x.astype(np.float32))


def drone(dur, root=42.0, bright=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    for k, (f, g) in enumerate(((1.0, 0.5), (1.5, 0.2), (2.0, 0.14), (3.0, 0.07))):
        x += np.sin(2 * np.pi * root * f * t + k).astype(np.float32) * g
    x *= (1 + 0.12 * np.sin(2 * np.pi * 0.11 * t)).astype(np.float32)
    if bright > 0:
        x += hp(noise(n), 2400) * bright * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 0.06 * t)))
    return norm(x)


# ───────── VO ─────────
def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                          "-f", "s16le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def tighten(x, thr=0.014, min_gap=0.16, keep=0.06):
    hop = int(0.02 * SR)
    n = len(x) // hop
    if n < 4:
        return x
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    sil = rms < thr
    out, i = [], 0
    gap_frames, keep_frames = int(min_gap / 0.02), max(1, int(keep / 0.02))
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            take = j - i if (j - i) <= gap_frames else keep_frames
            out.append(x[i * hop:(i + take) * hop] if take > 0 else x[i * hop:j * hop])
            i = j
        else:
            j = i
            while j < n and not sil[j]:
                j += 1
            out.append(x[i * hop:j * hop])
            i = j
    y = np.concatenate(out) if out else x
    idx = np.where(np.abs(y) > 0.01)[0]
    if len(idx):
        y = y[max(0, idx[0] - int(0.04 * SR)): min(len(y), idx[-1] + int(0.12 * SR))]
    return y


def room(x):
    y = x.copy()
    for d, g in ((0.031, 0.13), (0.053, 0.09), (0.089, 0.05)):
        k = int(d * SR)
        if k < len(x):
            y[k:] += x[:-k] * np.float32(g)
    return (y / np.float32(1.12)).astype(np.float32)


VO_L = np.zeros(N, np.float32)
VO_R = np.zeros(N, np.float32)
VO = np.zeros(N, np.float32)


def build_vo():
    """প্রতিটি beat-এর VO ঠিক তার voStart-এ, ১× গতিতে (কোনো atempo নেই)।"""
    for s in TL["scenes"]:
        for b in s["beats"]:
            if not b.get("vo"):
                continue
            path = os.path.join(ROOT, "assets", "vo", b["vo"])
            if not os.path.exists(path):
                print("!! missing", path)
                continue
            x = room(norm(np.tanh(tighten(decode(path)) * 1.05) * 0.95))
            at = float(b["voStart"])
            # ছোট fade-in/out, VO-তে কোনো স্ট্রেচ নয়
            f = int(0.012 * SR)
            if len(x) > 2 * f:
                x[:f] *= np.linspace(0, 1, f)
                x[-f:] *= np.linspace(1, 0, f)
            pan = 0.0 if b["id"] != "beat-ending-whisper" else 0.18
            add(VO, x, at, 1.0)
            add(VO_L, x, at, np.sqrt((1 - pan) / 2) * 1.414)
            add(VO_R, x, at, np.sqrt((1 + pan) / 2) * 1.414)
            print("  VO %-22s %7.2fs  len %.2fs (1×)" % (b["id"], at, len(x) / SR))


def write_env():
    """VO-র আসল এনভেলপ + স্পেকট্রাল ভিসিমে → 24fps jaw/viseme।

    খোলা-বন্ধ আসে RMS থেকে; মুখের *আকৃতি* (AA/EE/OO) আসে ওই ফ্রেমের
    স্পেকট্রাল সেন্টয়েড ও ব্যান্ড-এনার্জি থেকে — র‍্যান্ডম নয়।
    """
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
        cent = float((mag * fr).sum() / (mag.sum() + 1e-9))
        feats.append((lo / tot, mid / tot, hi / tot, cent))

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
            prev = 0.0                      # ঠোঁট সম্পূর্ণ বন্ধ
        jaw.append(round(min(1.0, prev), 3))

    # ভিসিমে: স্পেকট্রাল বৈশিষ্ট্য + ২-ফ্রেম হিস্টেরেসিস (ফ্লিকার বন্ধ)
    vis, held, hold_n = [], "CLOSED", 0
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
            hold_n = 0
        else:
            hold_n += 1
            if hold_n >= 2 or want == "CLOSED" or held == "CLOSED":
                held, hold_n = want, 0
        vis.append(held)

    json.dump({"fps": FPS, "jaw": jaw, "vis": vis},
              open(os.path.join(ROOT, "src", "lib", "vo-env.json"), "w"))
    from collections import Counter
    c = Counter(vis)
    print("vo-env %d frames @%dfps — open %d%%; %s" % (
        nf, FPS, int(100 * np.mean(np.array(jaw) > 0.10)),
        "  ".join("%s %d%%" % (k, int(100 * v / nf)) for k, v in c.most_common())))


# ───────── main ─────────
L = np.zeros(N, np.float32)
R = np.zeros(N, np.float32)


def main():
    global L, R
    build_vo()
    write_env()

    # ── বেড ড্রোন (সিন-ভিত্তিক) ──
    roots = {"HOOK": 44.0, "BUILDUP": 47.0, "OPEN_LOOP": 40.0, "REVEAL": 36.0, "VOICE_ENDING": 33.0}
    for s in TL["scenes"]:
        t0, t1 = s["new0"], s["new1"]
        seg = drone(t1 - t0 + 0.8, roots.get(s["code"], 42.0),
                    bright=0.06 if s["code"] in ("OPEN_LOOP", "REVEAL") else 0.02)
        f = int(0.7 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        g = 0.5 if s["code"] not in ("REVEAL", "VOICE_ENDING") else 0.62
        add(L, seg, t0, g)
        add(R, seg, t0, g)

    hook, bu, op, rv, en = (SC.get(k) for k in ("HOOK", "BUILDUP", "OPEN_LOOP", "REVEAL", "VOICE_ENDING"))

    # ── HOOK: কেবল স্ক্রিচ + রেড অ্যালার্ম ──
    add_st(sfx_cable_screech(), 0.15, 0.55, -0.15)
    tt = 0.6
    while tt < hook["new1"] - 0.3:
        add_st(sfx_alarm_beep(920), tt, 0.24, 0.1)
        tt += 1.5
    add_st(sfx_alarm_beep(660, 0.3), hook["new1"] - 0.9, 0.3, 0.1)

    # ── BUILDUP: অ্যালার্ম + গ্রোয়ান + ওজন-বিপ + হার্টবিট (বাড়তে থাকা) ──
    tt = bu["new0"] + 0.1
    while tt < bu["new1"] - 0.2:
        add_st(sfx_alarm_beep(780), tt, 0.2, 0.12)
        tt += 1.9
    add_st(sfx_groan(), bu["new0"] + 0.6, 0.5, 0.0)
    w1 = BEATS["beat-buildup-2"]["new0"]
    w2 = BEATS["beat-buildup-3"]["new0"]
    for k, at in enumerate((w1 + 0.4, (w1 + w2) / 2, w2 - 0.5)):
        add_st(sfx_weight_bing(), at, 0.32, -0.2 + 0.2 * k)
    # হার্টবিট ৬০ → ১১০ bpm
    tt, bpm = w1 - 1.2, 60.0
    while tt < bu["new1"] - 0.3:
        add_st(sfx_heartbeat(), tt, 0.5 + 0.35 * min(1, (tt - w1) / max(1, bu["new1"] - w1)), 0.0)
        tt += 60.0 / bpm
        bpm = min(112.0, bpm + 3.2)
    add_st(sfx_knock(), w2 + 0.15, 0.62, 0.18)

    # ── OPEN_LOOP: লোডশেডিং — হঠাৎ কাট, প্রায় নিস্তব্ধতা, ফ্ল্যাশ, আয়না ──
    cut = op["new0"]
    add_st(sfx_power_cut(), cut - 0.05, 0.72, 0.0)
    add_st(sfx_hum(op["new1"] - cut - 1.0, 100.0), cut + 0.5, 0.16, 0.0)
    add_st(sfx_flashlight_click(), cut + 1.05, 0.4, 0.0)
    o1, o2 = BEATS["beat-open-1"], BEATS["beat-open-2"]
    add_st(sfx_scrape(), o1["new0"] + max(1.4, (o1["new1"] - o1["new0"]) * 0.55), 0.5, -0.25)
    for k in range(3):
        add_st(sfx_drip(), o2["new0"] + 0.5 + k * 1.15, 0.5, 0.25 * (-1) ** k)
    add_st(sfx_riser(2.2), op["new1"] - 2.2, 0.35, 0.0)

    # ── REVEAL: ক্রিক + সাইলেন্স বিট + চোখ খোলার সNAP + বুম ──
    r1, rs, r2 = BEATS["beat-reveal-1"], BEATS["beat-reveal-silence"], BEATS["beat-reveal-2"]
    add_st(sfx_creak(), r1["new0"] + 0.4, 0.4, 0.2)
    add_st(sfx_riser(2.6), r1["new1"] - 2.6, 0.42, 0.0)
    # পিনপতন: বেড নিচে চলে যায় (নিচে সাইলেন্স-বিট সেকশন)
    add_st(sfx_drip(), rs["new1"] - 0.35, 0.34, 0.0)
    add_st(sfx_snap(), r2["new0"] + 0.05, 0.6, 0.0)
    add_st(sfx_boom(), r2["new0"] + 0.03, 0.8, 0.0)
    add_st(sfx_sting(), r2["new0"] + 0.1, 0.5, 0.0)
    tt, bpm = r2["new0"] + 1.0, 96.0
    while tt < rv["new1"] - 0.4:
        add_st(sfx_heartbeat(), tt, 0.55, 0.0)
        tt += 60.0 / bpm
        bpm = min(128.0, bpm + 2.6)

    # ── VOICE_ENDING: ছায়া, ফিসফিস (বাইনরাল), শেষ ধাক্কা ──
    add_st(sfx_hum(en["new1"] - en["new0"], 52.0), en["new0"], 0.30, 0.0)
    add_st(sfx_riser(2.0), en["new0"] + 0.2, 0.3, 0.0)
    wh = BEATS["beat-ending-whisper"]
    add_st(sfx_whisper(2.2), wh["new0"] - 0.5, 0.5, -0.75)
    add_st(sfx_whisper(2.0), wh["new1"] - 1.4, 0.45, 0.75)
    card = BEATS["beat-ending-card"]
    add_st(sfx_boom(), card["new0"] + 0.02, 0.85, 0.0)
    add_st(sfx_sting(), card["new0"] + 0.06, 0.5, 0.0)
    add_st(sfx_knock(), en["new1"] - 1.2, 0.7, 0.0)

    # ── সাইলেন্স-বিট: ঝট করে কাট, তারপর প্রায় শূন্য রুম-টোন ──
    def dip(a, b, floor=0.02, drop=0.05):
        i, j = int(a * SR), int(b * SR)
        n = j - i
        if n <= 0:
            return
        t = np.arange(n) / SR
        g = floor + (1 - floor) * np.exp(-t / drop)
        ramp = int(0.10 * SR)
        if n > ramp:
            g[-ramp:] = np.linspace(g[-ramp - 1], 1.0, ramp)
        L[i:j] *= g.astype(np.float32)
        R[i:j] *= g.astype(np.float32)

    dip(cut, cut + 1.86, floor=0.015)                  # লোডশেডিং
    dip(rs["new0"] + 0.04, rs["new1"] - 0.30, floor=0.012)  # পিনপতন

    # ── ডাকিং (VO চলাকালে বেড নিচে) ──
    blk = 480
    nb = len(VO) // blk
    e = np.abs(VO[: nb * blk]).reshape(nb, blk).max(axis=1)
    e = np.convolve(e, np.ones(7) / 7, mode="same")
    e = np.clip(e / (e.max() + 1e-9) * 2.2, 0, 1)
    duck = np.concatenate([np.repeat(1 - 0.5 * e, blk), np.ones(len(L) - nb * blk, np.float32)])
    L *= duck.astype(np.float32) * 0.62
    R *= duck.astype(np.float32) * 0.62

    outL = np.tanh((L + VO_L) * 1.1) * 0.95
    outR = np.tanh((R + VO_R) * 1.1) * 0.95
    # সফট-লিমিটার
    pk = max(float(np.abs(outL).max()), float(np.abs(outR).max()))
    if pk > 0.98:
        outL *= 0.98 / pk
        outR *= 0.98 / pk
    # ফেড ইন/আউট
    f = int(0.4 * SR)
    outL[:f] *= np.linspace(0, 1, f)
    outR[:f] *= np.linspace(0, 1, f)
    outL[-f:] *= np.linspace(1, 0, f)
    outR[-f:] *= np.linspace(1, 0, f)

    wav = os.path.join(ROOT, "build", "ml-audio.wav")
    st = np.stack([outL, outR], axis=1)
    with wave.open(wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())
    print("wav", wav, "%.2f MB  dur %.2fs  peak %.2f" %
          (os.path.getsize(wav) / 1e6, DUR, pk))


if __name__ == "__main__":
    main()
