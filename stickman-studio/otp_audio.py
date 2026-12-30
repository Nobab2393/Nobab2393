"""শেষ ওটিপি — অডিও: ন্যারেশন + বৃষ্টি, হার্টবিট, সাইরেন, কাউন্টডাউন বিপ।"""
import math
import os
import subprocess
import wave

import numpy as np

import sk
import otp_film as F

SR = 44100
TOTAL = F.TOTAL
N = int(TOTAL * SR)
HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(HERE, "build", "otp")


def tarr():
    return np.arange(N, dtype=np.float32) / SR


def decode(path):
    ff = sk.__dict__.get("_ff") or None
    try:
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        exe = "ffmpeg"
    raw = subprocess.run([exe, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def env_ar(n, attack, decay):
    t = np.arange(n, dtype=np.float32) / SR
    a = np.clip(t / max(1e-4, attack), 0, 1)
    d = np.exp(-t / max(1e-4, decay))
    return (a * d).astype(np.float32)


def smooth(x, k):
    k = max(1, int(k))
    if k == 1:
        return x
    ker = np.ones(k, np.float32) / k
    return np.convolve(x, ker, mode="same").astype(np.float32)


def lowpass(x, cutoff):
    """সহজ এক-পোল আইআর লো-পাস।"""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = a * acc + (1 - a) * x[i]
        y[i] = acc
    return y


def rain_bed():
    rnd = np.random.default_rng(4)
    w = rnd.normal(0, 1, N).astype(np.float32)
    w = smooth(w, 3) * 0.55 + smooth(w, 26) * 1.0
    w = lowpass(w, 5200)
    # হুডের ভেতরে মাফল্ড — নিচু ফ্রিকোয়েন্সি কম
    w = w - smooth(w, 900) * 0.55
    g = np.interp(tarr(), [0, 1.2, 9, 15, 23, 30, 36, 43, 45],
                  [0.05, 0.42, 0.42, 0.22, 0.22, 0.16, 0.16, 0.34, 0.34])
    g = smooth(g, 2400)
    return w * g


def heartbeat(centers=(0.9, 1.75, 2.6, 27.4, 28.3, 29.2, 30.1, 31.0, 31.9)):
    out = np.zeros(N, np.float32)
    for c in centers:
        for k, (off, amp) in enumerate(((0.0, 1.0), (0.20, 0.62))):
            n = int(0.30 * SR)
            t = np.arange(n) / SR
            f = 58.0 * np.exp(-t * 7) + 34.0
            ph = 2 * np.pi * np.cumsum(f) / SR
            beat = np.sin(ph).astype(np.float32) * env_ar(n, 0.004, 0.085) * amp
            i = int((c + off) * SR)
            if 0 <= i < N:
                seg = min(n, N - i)
                out[i:i + seg] += beat[:seg]
    return out * 0.55


def drone():
    t = tarr()
    mod = np.interp(t, [0, 8, 15, 23, 30, 40, 45],
                    [0.04, 0.07, 0.10, 0.16, 0.22, 0.20, 0.05]).astype(np.float32)
    body = (np.sin(2 * np.pi * 55 * t) * 0.6 + np.sin(2 * np.pi * 82.5 * t + 1.1) * 0.3 +
            np.sin(2 * np.pi * 110.3 * t + 2.0) * 0.18)
    swell = 0.6 + 0.4 * np.sin(2 * np.pi * 0.12 * t)
    return (body.astype(np.float32) * mod * swell).astype(np.float32)


def riser(t0, t1, amp=0.35):
    n = int((t1 - t0) * SR)
    rnd = np.random.default_rng(8)
    w = smooth(rnd.normal(0, 1, n).astype(np.float32), 5)
    u = np.linspace(0, 1, n, dtype=np.float32)
    w = w * (u ** 2) * amp
    out = np.zeros(N, np.float32)
    i = int(t0 * SR)
    seg = min(n, N - i)
    out[i:i + seg] += w[:seg]
    return out


def siren(t0, t1, amp=0.10):
    n = int((t1 - t0) * SR)
    t = np.arange(n) / SR
    f = 640 + 300 * (0.5 - 0.5 * np.cos(2 * np.pi * 0.55 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.4 * np.sin(2 * ph)).astype(np.float32)
    fade = np.minimum(1, np.minimum(t / 0.8, (t[-1] - t) / 0.9)).astype(np.float32)
    out = np.zeros(N, np.float32)
    i = int(t0 * SR)
    seg = min(n, N - i)
    out[i:i + seg] += (tone * fade * amp)[:seg]
    return out


def beep(at, dur=0.20, f=1180.0, amp=0.34):
    n = int(dur * SR)
    t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * f * t) * 0.7 + np.sin(2 * np.pi * f * 2 * t) * 0.18)
    s = (tone * env_ar(n, 0.003, 0.10) * amp).astype(np.float32)
    out = np.zeros(N, np.float32)
    i = int(at * SR)
    seg = min(n, N - i)
    out[i:i + seg] += s[:seg]
    return out


def blip(at, f=(1568, 2093), amp=0.26, dur=0.13):
    out = np.zeros(N, np.float32)
    for k, ff in enumerate(f):
        n = int(dur * SR)
        t = np.arange(n) / SR
        s = (np.sin(2 * np.pi * ff * t) * env_ar(n, 0.002, 0.055) * amp).astype(np.float32)
        i = int((at + k * dur) * SR)
        seg = min(n, N - i)
        out[i:i + seg] += s[:seg]
    return out


def boom(at, amp=0.5):
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    f = 92 * np.exp(-t * 5) + 36
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) * np.exp(-t * 3.1) * amp).astype(np.float32)
    out = np.zeros(N, np.float32)
    i = int(at * SR)
    seg = min(n, N - i)
    out[i:i + seg] += s[:seg]
    return out


BANDS = [(80, 300), (300, 1000), (1000, 2000), (2000, 4000), (4000, 8000),
         (8000, 12000)]
TARGET = [0.18, 0.26, 0.22, 0.18, 0.12, 0.04]


def eq_fft(x, sr=SR, presence=None):
    """ভয়েস পরিষ্কার: ব্যান্ড-ম্যাচিং টিল্ট — নিচু গুঞ্জন কমে, ব্যঞ্জন স্পষ্ট।"""
    n = len(x)
    X = np.fft.rfft(x)
    fr = np.fft.rfftfreq(n, 1.0 / sr)
    base = 1.0 / (1.0 + (92.0 / np.maximum(fr, 1e-3)) ** 4)
    gain = base.copy()
    mask = [(fr >= lo) & (fr < hi) for lo, hi in BANDS]
    for _ in range(7):
        y = np.fft.irfft(X * gain, n)
        Y = np.abs(np.fft.rfft(y)) ** 2
        tot = float(Y.sum()) or 1.0
        cur = [float(Y[m].sum()) / tot for m in mask]
        for i in range(len(BANDS)):
            r = (TARGET[i] + 1e-6) / (cur[i] + 1e-6)
            gain[mask[i]] *= r ** 0.55
        gain = np.clip(gain, base * 0.25, base * 9.0)
    ker = np.ones(801, np.float32) / 801.0
    gain = np.clip(np.convolve(gain, ker, mode="same"), 0.05, 10.0)
    return np.fft.irfft(X * gain, n).astype(np.float32)


def compress(x, sr=SR, th=0.085, ratio=3.2, atk=0.006, rel=0.20):
    """ফিড-ফরওয়ার্ড কম্প্রেসর — প্রতিটি শব্দ সমান শোনায়।"""
    x = x / (float(np.percentile(np.abs(x), 99.5)) or 1.0)
    a = np.abs(x).astype(np.float32)
    ca = 1.0 - math.exp(-1.0 / max(1, int(atk * sr)))
    cr = 1.0 - math.exp(-1.0 / max(1, int(rel * sr)))
    env = np.empty_like(a)
    e = 0.0
    blk = 256
    for i in range(0, len(a), blk):
        seg = a[i:i + blk]
        m = float(seg.max()) if len(seg) else 0.0
        e = e + (m - e) * (ca if m > e else cr)
        env[i:i + len(seg)] = e
    gain = np.where(env > th, (th / np.maximum(env, 1e-6)) ** (1 - 1.0 / ratio), 1.0)
    return (x * gain).astype(np.float32)


def bgm():
    """স্পষ্ট মিউজিক বেড: ৮৮ BPM পালস + মাইনর প্যাড + টেনশন ক্লাস্টার।"""
    t = tarr()
    out = np.zeros(N, np.float32)
    # --- কিক পালস (প্রতি বীটে)
    bpm = 88.0
    step = 60.0 / bpm
    k = 0
    while True:
        at = 0.35 + k * step
        if at >= TOTAL - 0.2:
            break
        n = int(0.26 * SR)
        tt = np.arange(n) / SR
        f = 74.0 * np.exp(-tt * 22) + 36.0
        ph = 2 * np.pi * np.cumsum(f) / SR
        amp = 0.50 if k % 2 == 0 else 0.28
        s = (np.sin(ph) * np.exp(-tt * 13.0) * amp).astype(np.float32)
        i = int(at * SR)
        seg = min(n, N - i)
        out[i:i + seg] += s[:seg]
        # অফ-বীট টিক
        n2 = int(0.08 * SR)
        rnd = np.random.default_rng(k)
        tk = rnd.normal(0, 1, n2).astype(np.float32) * np.exp(-np.arange(n2) / SR * 70) * 0.10
        j = int((at + step / 2) * SR)
        seg2 = min(n2, N - j)
        if j < N:
            out[j:j + seg2] += tk[:seg2]
        k += 1
    # --- প্যাড (A minor)
    for f0, a0 in ((110.0, 0.20), (130.81, 0.13), (164.81, 0.11), (220.0, 0.07)):
        ph = 2 * np.pi * f0 * t + 0.7 * np.sin(2 * np.pi * 0.08 * t)
        out += (np.sin(ph) * a0).astype(np.float32)
    # --- টেনশন ক্লাস্টার (৩০ s থেকে)
    ten = np.clip((t - 29.5) / 3.0, 0, 1) * np.clip((43.4 - t) / 1.2, 0, 1)
    out += (np.sin(2 * np.pi * 116.5 * t) * 0.16 * ten).astype(np.float32)
    out += (np.sin(2 * np.pi * 123.5 * t) * 0.12 * ten).astype(np.float32)
    # --- লেভেল অটোমেশন
    lev = np.interp(t, [0, 1.0, 8.8, 15.0, 23.0, 30.0, 36.0, 42.8, 45.0],
                    [0.55, 0.85, 0.85, 1.0, 1.0, 1.15, 1.15, 1.0, 0.5])
    lev = smooth(lev.astype(np.float32), int(0.25 * SR))
    return (out * lev).astype(np.float32)


def build(clear=True):
    mix = np.zeros(N, np.float32)
    mix += bgm() * 0.33
    mix += rain_bed() * 0.55
    mix += heartbeat() * 0.9
    mix += drone() * 0.9
    mix += riser(11.6, 15.2, 0.28)
    mix += riser(26.4, 30.2, 0.34)
    mix += siren(27.2, 36.0, 0.10)
    for at in (38.62, 39.62, 40.62):
        mix += beep(at, 0.18, 1180.0, 0.30)
    mix += beep(42.55, 0.30, 780.0, 0.34)
    mix += blip(1.32)
    mix += blip(43.02, (1960, 1568), 0.22)
    mix += boom(42.92, 0.45)

    # ন্যারেশন — ৪৮ kHz PCM, আলাদা ট্র্যাকে পরিষ্কার করে, বেড ডাক করে
    voice = np.zeros(N, np.float32)
    for key in ("l1", "l2", "l3", "l4", "l5"):
        p = None
        for ext in (".wav", ".mp3"):
            cand = os.path.join(AUD, key + ext)
            if os.path.exists(cand):
                p = cand
                break
        if not p:
            continue
        a = decode(p)
        if clear:
            a = eq_fft(a)
            a = compress(a)
            pk = float(np.percentile(np.abs(a), 99.5)) or 1.0
            a = a * (0.62 / pk)
        i = int(F.LINE_START[key] * SR)
        seg = min(len(a), N - i)
        voice[i:i + seg] += a[:seg]
    venv = smooth(np.abs(voice), int(0.05 * SR))
    venv = np.clip(venv / (venv.max() or 1.0) * 6.0, 0, 1)
    mix = mix * (0.62 if clear else 1.0) * (1.0 - 0.55 * venv)
    mix = mix + voice * 1.55
    # মৃদু কম্প্রেশন
    mix = np.tanh(mix * 1.15) * 0.92
    peak = float(np.max(np.abs(mix))) or 1.0
    mix = (mix / peak * 0.89).astype(np.float32)
    out = os.path.join(HERE, "build", "otp-mix.wav")
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    return out


if __name__ == "__main__":
    p = build()
    print(p, round(os.path.getsize(p) / 1e6, 1), "MB")
