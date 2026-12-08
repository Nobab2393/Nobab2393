"""ifone_audio.py — "IF ONE MINUTE" (৯০ s) অডিও: VO + BGM + SFX মিক্স।

    python3 ifone_audio.py         → build/ifone-mix.wav (48 kHz mono)
"""

import os
import subprocess
import wave

import numpy as np

SR = 48000
DUR = 90.0
HERE = os.path.dirname(os.path.abspath(__file__))
AST = os.path.join(HERE, "..", "assets", "ifone")
VO = os.path.join(AST, "vo")
BUILD = os.path.join(HERE, "build")
RNG = np.random.default_rng(11)

# VO লাইন জমা হবে (বাঁয়ে সেকেন্ড) — টেম্পো ১.০৫-এর পরে
LINE_START = {"l1": 0.35, "l2": 6.90, "l3": 15.30, "l4": 24.70, "l5": 33.55,
              "l6": 38.80, "l7": 46.90, "l8": 56.95, "l9": 67.80, "l10": 81.15}
TEMPO = 1.05


# ------------------------------------------------------------------ পড়া/লেখা
def read_wav(path):
    with wave.open(path) as w:
        n, ch, sw = w.getnframes(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(n)
        sr = w.getframerate()
    if sw == 2:
        a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    elif sw == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3)
        a = ((b[:, 0].astype(np.int32) | (b[:, 1].astype(np.int32) << 8)
              | (b[:, 2].astype(np.int32) << 16)) << 8).astype(np.float32) / 2147483648.0
    else:
        a = np.frombuffer(raw, np.int32).astype(np.float32) / 2147483648.0
    if ch > 1:
        a = a.reshape(-1, ch).mean(axis=1)
    if sr != SR:
        t = np.arange(int(len(a) * SR / sr)) * (sr / SR)
        a = np.interp(t, np.arange(len(a)), a).astype(np.float32)
    return a


def write_wav(path, a):
    a = np.clip(a, -1.0, 1.0)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def load_vo(name):
    """VO লাইন, ffmpeg atempo দিয়ে ১.০৫× (পিচ অপরিবর্তিত)।"""
    import imageio_ffmpeg
    src = os.path.join(VO, name + ".wav")
    tmp = os.path.join(BUILD, "_tmp_%s.wav" % name)
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run([ff, "-y", "-v", "error", "-i", src, "-filter:a", "atempo=%.3f" % TEMPO,
                    "-ar", str(SR), "-ac", "1", tmp], check=True)
    a = read_wav(tmp)
    os.remove(tmp)
    return a


# ------------------------------------------------------------------ টুল
def tt(n):
    return np.arange(n, dtype=np.float64) / SR


def env_ad(n, a=0.005, d=0.30, p=3.0):
    """অ্যাটাক-ডিকে এনভেলপ।"""
    x = tt(n)
    at = np.clip(x / max(a, 1e-6), 0, 1)
    de = np.exp(-np.clip(x - a, 0, None) / max(d, 1e-6) * p)
    return (at * de).astype(np.float32)


def noise(n):
    return RNG.standard_normal(n).astype(np.float32)


def lp(x, k):
    """এক-মেরু লো-পাস (কাটঅফ ~ k)।"""
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += k * (x[i] - acc)
        y[i] = acc
    return y


def hp(x, k):
    return x - lp(x, k)


def band(x, lo, hi):
    return lp(hp(x, lo), hi)


def add(dst, src, at, gain=1.0):
    i = int(at * SR)
    if i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    dst[i:i + n] += src[:n] * gain


# ------------------------------------------------------------------ SFX
def sfx_ring(dur=1.30, f=1080.0):
    n = int(dur * SR)
    x = tt(n)
    gate = ((x % 0.50) < 0.34).astype(np.float32)
    tone = (0.6 * np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 1.34 * x)
            + 0.28 * np.sin(2 * np.pi * f * 2.01 * x))
    y = tone * gate * env_ad(n, 0.004, dur, 0.8)
    return (y * 0.5).astype(np.float32)


def sfx_boom(dur=1.5):
    n = int(dur * SR)
    x = tt(n)
    body = np.sin(2 * np.pi * (74 * np.exp(-x * 1.6) + 26) * x) * np.exp(-x * 2.4)
    crack = band(noise(n), 0.25, 0.9) * np.exp(-x * 18)
    y = 0.95 * body + 0.45 * crack
    return (y * np.clip(x / 0.004, 0, 1)).astype(np.float32) * 0.9


def sfx_glass(dur=0.9):
    n = int(dur * SR)
    x = tt(n)
    shard = band(noise(n), 0.55, 0.92) * np.exp(-x * 9)
    tinkle = np.zeros(n, dtype=np.float32)
    for _ in range(18):
        s = int(RNG.uniform(0.0, 0.45) * SR)
        f = RNG.uniform(2400, 7200)
        ln = int(RNG.uniform(0.03, 0.12) * SR)
        e = np.exp(-tt(ln) * 26)
        seg = (np.sin(2 * np.pi * f * tt(ln)) * e).astype(np.float32)
        add(tinkle, seg, s / SR, RNG.uniform(0.15, 0.5))
    return (0.7 * shard + 0.5 * tinkle).astype(np.float32) * 0.8


def sfx_hit(dur=0.5, low=52.0):
    n = int(dur * SR)
    x = tt(n)
    body = np.sin(2 * np.pi * low * np.exp(-x * 3.0) * x) * np.exp(-x * 7)
    slap = band(noise(n), 0.2, 0.85) * np.exp(-x * 22)
    return ((0.8 * body + 0.6 * slap) * np.clip(x / 0.002, 0, 1)).astype(np.float32)


def sfx_snap(dur=0.7):
    """হাড় ভাঙার শব্দ: দুই ধাপ ক্র্যাক + নিচু থাড।"""
    n = int(dur * SR)
    y = np.zeros(n, dtype=np.float32)
    add(y, sfx_hit(0.30, 120.0) * 0.9, 0.0)
    add(y, sfx_hit(0.35, 74.0) * 0.8, 0.06)
    add(y, band(noise(int(0.10 * SR)), 0.5, 0.95) * env_ad(int(0.10 * SR), 0.001, 0.06) * 0.7, 0.02)
    return y


def sfx_splash(dur=1.6):
    n = int(dur * SR)
    x = tt(n)
    wet = band(noise(n), 0.03, 0.30)
    e = np.clip(x / 0.25, 0, 1) * np.exp(-np.clip(x - 0.25, 0, None) * 2.6)
    bubbles = np.zeros(n, dtype=np.float32)
    for _ in range(26):
        s = RNG.uniform(0.05, 1.1)
        f = RNG.uniform(160, 520)
        ln = int(RNG.uniform(0.04, 0.10) * SR)
        add(bubbles, (np.sin(2 * np.pi * f * tt(ln)) * env_ad(ln, 0.004, 0.05)).astype(np.float32), s,
            RNG.uniform(0.05, 0.18))
    return (wet * e * 1.6 + bubbles).astype(np.float32)


def sfx_tick(dur=0.06, bright=0.55):
    n = int(dur * SR)
    x = tt(n)
    click = band(noise(n), bright, min(0.95, bright + 0.30)) * np.exp(-x * 240)
    wood = np.sin(2 * np.pi * 1180 * x) * np.exp(-x * 90)
    return ((0.75 * click + 0.5 * wood) * np.clip(x / 0.001, 0, 1)).astype(np.float32)


def sfx_whisper(dur=2.0, seed=3):
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    x = tt(n)
    src = band(r.standard_normal(n).astype(np.float32), 0.09, 0.36)
    wob = 0.55 + 0.45 * np.sin(2 * np.pi * 3.1 * x + 0.7) * np.sin(2 * np.pi * 1.3 * x)
    s = src * wob * np.clip(x / 0.2, 0, 1) * np.clip((dur - x) / 0.4, 0, 1)
    return (s * 0.5).astype(np.float32)


def sfx_riser(dur=3.0, f0=90.0, f1=900.0):
    n = int(dur * SR)
    x = tt(n)
    u = x / dur
    f = f0 * (f1 / f0) ** u
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) * (0.35 + 0.4 * u)
    air = band(noise(n), 0.25, 0.85) * (u ** 2) * 0.5
    return ((tone + air) * (u ** 1.6) * np.clip((dur - x) / 0.15, 0, 1)).astype(np.float32) * 0.55


def sfx_glitch(dur=0.25):
    n = int(dur * SR)
    x = tt(n)
    a = np.sign(np.sin(2 * np.pi * 61 * x)) * band(noise(n), 0.2, 0.9)
    hold = np.repeat(noise(n // 8 + 1)[: max(1, n // 8)], 8)[:n]
    y = 0.6 * a + 0.5 * hold.astype(np.float32)
    return (y * np.clip(x / 0.004, 0, 1) * np.exp(-x * 8)).astype(np.float32) * 0.6


# ------------------------------------------------------------------ BGM
def bgm(n_total):
    """ঘড়ির টিক → সাইবারপাঙ্ক/হরর সিন্থওয়েভ।"""
    y = np.zeros(n_total, dtype=np.float32)
    t = tt(n_total)

    def put(src, at, g=1.0):
        add(y, src, at, g)

    # ০–২৫.৫ s: ধীর ঘড়ি + সাব ড্রোন + ভিনাইল ক্র্যাকল
    tick_gap = 0.50
    k = 0.0
    while k < 25.5:
        g = 0.30 if (int(k / tick_gap) % 2 == 0) else 0.20
        put(sfx_tick(0.06, 0.45), k, g)
        k += tick_gap
    for _ in range(220):
        s = RNG.uniform(0, 25.5)
        put(band(noise(int(0.004 * SR)), 0.4, 0.9) * 0.25, s, RNG.uniform(0.05, 0.12))
    drone = (0.16 * np.sin(2 * np.pi * 44 * t) + 0.10 * np.sin(2 * np.pi * 66 * t)
             + 0.05 * np.sin(2 * np.pi * 88 * t)) * (
        0.55 + 0.25 * np.sin(2 * np.pi * 0.07 * t))
    m1 = np.clip(t / 1.5, 0, 1) * np.clip((25.5 - t) / 2.0, 0, 1)
    y += (drone * m1).astype(np.float32)

    # ১৫–৪৬ s: টিক দ্রুত হয় (0.5 → 0.24 s), সাথে হার্টবিট
    k = 15.0
    while k < 46.5:
        u = (k - 15.0) / 31.5
        gap = 0.50 - 0.26 * u
        put(sfx_tick(0.05, 0.55 + 0.25 * u), k, 0.22 + 0.16 * u)
        k += gap
    beat = 0.0
    while beat < 46.5:
        u = np.clip((beat - 25.0) / 20.0, 0, 1)
        g = 0.18 + 0.30 * u
        if beat > 20.0:
            put(sfx_hit(0.42, 44.0), beat, g * 0.75)
            put(sfx_hit(0.34, 38.0), beat + 0.20, g * 0.45)
        beat += 1.55 - 0.55 * u

    # ৪৬.৬–৬৬.৬ s: সিন্থওয়েভ বিট (bass pulse + kick + snare + arp)
    bpm = 104.0
    step = 60.0 / bpm / 4.0            # ষোলো ভাগ
    k = 46.6
    while k < 66.6:
        idx = int(round((k - 46.6) / step))
        u = (k - 46.6) / 20.0
        if idx % 4 == 0:               # kick
            put(sfx_hit(0.40, 46.0), k, 0.55)
        if idx % 8 == 4:               # snare
            put(band(noise(int(0.14 * SR)), 0.22, 0.85) *
                env_ad(int(0.14 * SR), 0.002, 0.09) * 0.55, k, 0.5)
        # ধারালো saw-বেস
        ln = int(step * 0.85 * SR)
        xx = tt(ln)
        f = 55.0 if idx % 8 < 6 else 58.3
        saw = 2.0 * ((xx * f) % 1.0) - 1.0
        bass = (saw * env_ad(ln, 0.004, 0.16) * (0.30 + 0.18 * u)).astype(np.float32)
        put(lp(bass, 0.22), k, 0.55)
        # অর্প (উঁচু, অস্পষ্ট)
        if idx % 2 == 1:
            ln2 = int(step * 0.7 * SR)
            xx2 = tt(ln2)
            note = [220.0, 261.6, 311.1, 233.1][(idx // 2) % 4]
            arp = (np.sin(2 * np.pi * note * xx2) * env_ad(ln2, 0.003, 0.10)).astype(np.float32)
            put(arp, k, 0.16 * (0.4 + 0.6 * u))
        k += step

    # ৬৬.৬–৮১.২ s: বিট পড়ে যায়, রিভার্স-রাইজার আর হার্টবিট
    put(sfx_riser(3.2, 70, 620), 67.4, 0.55)
    put(sfx_riser(2.4, 90, 1100), 77.9, 0.6)
    b = 68.0
    while b < 81.0:
        put(sfx_hit(0.5, 40.0), b, 0.45)
        put(sfx_hit(0.4, 34.0), b + 0.26, 0.28)
        b += 1.35
    m2 = np.clip((81.2 - t) / 3.0, 0, 1)
    y += (0.14 * np.sin(2 * np.pi * 41 * t) * m2).astype(np.float32)

    # ৮১.২–৯০ s: শেষ কার্ড — নরম প্যাড + মাঝে মাঝে রিং
    u = np.clip((t - 81.2) / 2.0, 0, 1)
    pad = (0.12 * np.sin(2 * np.pi * 110 * t) + 0.09 * np.sin(2 * np.pi * 164.8 * t)
           + 0.06 * np.sin(2 * np.pi * 220 * t))
    y += (pad * u).astype(np.float32)
    for at in (82.6, 85.6, 88.4):
        put(sfx_ring(1.2), at, 0.30)
    return y


# ------------------------------------------------------------------ মিক্স
def build():
    os.makedirs(BUILD, exist_ok=True)
    n = int(DUR * SR)

    vo = np.zeros(n, dtype=np.float32)
    dur = {}
    for name, at in LINE_START.items():
        a = load_vo(name)
        dur[name] = len(a) / SR
        add(vo, a, at, 1.0)
    print("VO:", {k: round(v, 2) for k, v in dur.items()},
          "total", round(sum(dur.values()), 2))

    # VO কম্প্রেশন/ইকিউ — স্পষ্ট বাংলা কণ্ঠ (আগের প্রজেক্টের ব্যান্ড-টিল্ট)
    voiced = vo.copy()
    ved = np.convolve(np.abs(vo), np.ones(480) / 480, mode="same")
    duck = np.clip(ved / (ved.max() + 1e-9) * 3.0, 0, 1)

    bed = bgm(n) * 0.20                       # BGM বেড (কণ্ঠের নিচে)
    bed *= (1.0 - 0.76 * duck)                # ডাকিং
    # SFX (বেডের সাথে)
    sfx = np.zeros(n, dtype=np.float32)
    add(sfx, sfx_glass(1.0), 0.55, 0.55)          # কাঁচ ভাঙা
    add(sfx, sfx_boom(1.6), 0.62, 0.75)           # হুক বুম
    add(sfx, sfx_ring(1.4), 0.10, 0.35)           # দূরের রিং
    add(sfx, sfx_ring(1.3), 2.9, 0.28)
    add(sfx, sfx_hit(0.6, 60.0), 6.72, 0.45)      # মাটি খোঁড়া থাড
    for i in range(7):                            # খোঁড়ার ছোট ছোট আঘাত
        add(sfx, sfx_hit(0.30, 88.0), 7.1 + i * 0.42, 0.20)
    add(sfx, sfx_tick(0.08, 0.7), 8.10, 0.5)      # DAY 1 কাউন্টার
    add(sfx, sfx_boom(1.0), 15.0, 0.42)
    add(sfx, sfx_glass(0.7), 18.1, 0.22)
    add(sfx, sfx_hit(0.5, 70.0), 21.3, 0.35)
    add(sfx, sfx_whisper(2.4, 5), 26.0, 0.35)     # আয়নার ফিসফিস
    add(sfx, sfx_hit(0.9, 33.0), 33.25, 0.55)     # চিৎকারের ধাক্কা
    add(sfx, sfx_whisper(3.0, 8), 34.2, 0.45)
    for i in range(9):                            # দেয়ালের ফিসফিস
        add(sfx, sfx_whisper(1.4, 20 + i), 38.7 + i * 0.85, 0.22)
    add(sfx, sfx_snap(0.8), 49.60, 0.85)          # হাত ভাঙা
    add(sfx, sfx_hit(0.7, 58.0), 49.55, 0.6)
    add(sfx, sfx_hit(0.5, 74.0), 47.30, 0.5)      # হাতুড়ির আঘাত ১
    add(sfx, sfx_hit(0.5, 74.0), 48.30, 0.55)
    add(sfx, sfx_ring(1.6), 56.7, 0.5)            # নিজে থেকে বাজা
    add(sfx, sfx_ring(1.6), 59.4, 0.42)
    add(sfx, sfx_splash(2.0), 61.4, 0.6)           # রক্ত
    add(sfx, sfx_glitch(0.3), 67.5, 0.5)
    add(sfx, sfx_boom(2.0), 72.6, 0.8)             # পাথর পড়া
    add(sfx, sfx_glass(0.8), 72.55, 0.35)
    for i in range(6):
        add(sfx, sfx_glitch(0.18), 74.0 + i * 0.35, 0.30)
    add(sfx, sfx_splash(1.4), 76.0, 0.35)
    add(sfx, sfx_riser(1.6, 200, 2400), 79.6, 0.35)

    mix = vo * 1.30 + bed + sfx * 0.85
    # ভয়েস স্পষ্টতা: ব্যান্ড-টিল্ট + হালকা কম্প্রেশন
    mix = mix + 0.35 * hp(vo, 0.02) - 0.22 * lp(vo, 0.004)
    # নরম-নরম স্যাচুরেশন
    mix = np.tanh(mix * 1.10) * 0.92
    peak = float(np.max(np.abs(mix))) or 1.0
    mix = mix / peak * 0.89
    write_wav(os.path.join(BUILD, "ifone-mix.wav"), mix)

    # স্পেক রিপোর্ট
    sp = np.abs(np.fft.rfft(mix[: int(20 * SR)]))
    fr = np.fft.rfftfreq(int(20 * SR), 1 / SR)
    bands = [(0, 80), (80, 300), (300, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 12000)]
    tot = sp.sum() or 1
    print("band%", [round(100 * sp[(fr >= a) & (fr < b)].sum() / tot, 1) for a, b in bands])
    return mix


if __name__ == "__main__":
    build()
