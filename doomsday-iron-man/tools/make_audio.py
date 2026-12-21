#!/usr/bin/env python3
"""EP04 অডিও: VO (pitch-shift) + SFX + mood music → 90s, 48k mono WAV, তারপর mux।"""
import json
import os
import re
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 48000
_TL = json.load(open(os.path.join(ROOT, "src", "lib", "timeline.json")))
DUR = float(_TL["total"])
N = int(DUR * SR)


def warp(t):
    a = _TL["anchors"]
    if t <= a[0][0]:
        return a[0][1]
    for i in range(1, len(a)):
        if t <= a[i][0]:
            o0, n0 = a[i - 1]
            o1, n1 = a[i]
            k = (t - o0) / max(o1 - o0, 1e-9)
            return n0 + (n1 - n0) * k
    return a[-1][1]

FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()

rng = np.random.default_rng(7)


def load_project():
    src = open(os.path.join(ROOT, "src", "lib", "projects.ts"), encoding="utf-8").read()
    i0 = src.index("const ironManLines")
    block = src[i0:src.index("const ticks", i0)]
    lines = []
    for m in re.finditer(r'\{ who: "(\w+)", t0: ([\d.]+), t1: ([\d.]+), text: "(.*?)" \}', block):
        txt = re.sub(r"\[\[|\]\]", "", m.group(4))
        lines.append({"who": m.group(1), "t0": float(m.group(2)), "t1": float(m.group(3)), "text": txt})
    # sfx list
    j0 = src.index("sfx: [")
    j1 = src.index("],", j0)
    sfx = [(float(a), b) for a, b in re.findall(r'\{ t: ([\d.]+), k: "(\w+)" \}', src[j0:j1])]
    ticks = [(float(a), b) for a, b in re.findall(r'\{ t: ([\d.]+), k: "(\w+)" \}', src[j0:j1])]
    # ticks block
    m = re.search(r"\.\.\.ticks", src[j0:j1])
    moods = [(float(a), b) for a, b in re.findall(r'\{ t: ([\d.]+), m: "(\w+)" \}',
                                                   src[src.index("moods: ["):src.index("overlays:")])]
    return lines, sfx, moods


LINES, SFX, MOODS = load_project()


# ───────── DSP হেল্পার ─────────
def t_axis(n):
    return np.arange(n) / SR


def env(n, a=0.01, d=0.3, curve=4.0):
    t = t_axis(n)
    atk = np.clip(t / max(a, 1e-4), 0, 1)
    dec = np.exp(-t / max(d, 1e-4) * curve / 4)
    return atk * dec


def lowpass(x, cutoff, order=2):
    # one-pole cascade
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = x.copy()
    for _ in range(order):
        out = np.empty_like(y)
        prev = 0.0
        for i in range(len(y)):
            prev = (1 - a) * y[i] + a * prev
            out[i] = prev
        y = out
    return y


def lp_fast(x, cutoff, order=2):
    """FFT low-pass (fast, static cutoff)।"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 / (1.0 + (f / cutoff) ** (2 * order))
    return np.fft.irfft(X * H, len(x))


def hp_fast(x, cutoff, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 / (1.0 + (cutoff / np.maximum(f, 1e-3)) ** (2 * order))
    return np.fft.irfft(X * H, len(x))


def bp_fast(x, lo, hi):
    return lp_fast(hp_fast(x, lo), hi)


def noise(n):
    return rng.standard_normal(n).astype(np.float32)


def saw(f, n, phase=0.0):
    t = t_axis(n)
    return ((t * f + phase) % 1.0 * 2 - 1).astype(np.float32)


def sine(f, n, phase=0.0):
    return np.sin(2 * np.pi * f * t_axis(n) + phase).astype(np.float32)


def sweep(f0, f1, n, kind="sine"):
    t = t_axis(n)
    k = (f1 / max(f0, 1e-3)) ** (1 / max(t[-1], 1e-4))
    ph = 2 * np.pi * f0 * (k ** t - 1) / np.log(k)
    if kind == "sine":
        return np.sin(ph).astype(np.float32)
    return (2 * ((ph / (2 * np.pi)) % 1.0) - 1).astype(np.float32)


def add(buf, sig, t0, gain=1.0):
    i = int(t0 * SR)
    if i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    if n <= 0:
        return
    buf[i:i + n] += sig[:n] * gain


# ───────── SFX ─────────
def sfx(name):
    if name == "braam":
        n = int(2.4 * SR)
        s = (saw(58, n) * 0.5 + saw(87, n) * 0.35 + sine(29, n) * 0.7)
        s = lp_fast(s, 320)
        return s * env(n, 0.02, 1.6)
    if name == "boom":
        n = int(1.1 * SR)
        s = sweep(120, 34, n) * 0.8 + lp_fast(noise(n), 420) * 0.6
        return s * env(n, 0.005, 0.55)
    if name == "siren":
        n = int(2.9 * SR)
        t = t_axis(n)
        mod = 0.5 + 0.5 * np.sin(2 * np.pi * 0.55 * t)
        s = lp_fast(saw(420 + 320 * mod, n), 1500)
        e = np.clip(t / 0.25, 0, 1) * np.clip((n / SR - t) / 0.5, 0, 1)
        return s * e * 0.5
    if name == "glass":
        n = int(0.7 * SR)
        s = hp_fast(noise(n), 3000) * 0.5 + sine(2600, n) * 0.3 + sine(3900, n) * 0.2
        return s * env(n, 0.002, 0.22, 6)
    if name == "heartbeat":
        n = int(0.9 * SR)
        s = sweep(70, 42, n) * env(n, 0.004, 0.18, 5)
        return s
    if name == "tick":
        n = int(0.06 * SR)
        s = hp_fast(noise(n), 2600) * 0.7 + sine(1800, n) * 0.3
        return s * env(n, 0.001, 0.012, 8)
    if name == "whisper":
        n = int(1.6 * SR)
        s = bp_fast(noise(n), 700, 2400)
        e = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6
        return s * e * 0.5
    if name == "zap":
        n = int(0.28 * SR)
        s = sweep(1500, 130, n, "saw") * 0.6 + hp_fast(noise(n), 2400) * 0.4
        return s * env(n, 0.002, 0.1)
    if name == "whoosh":
        n = int(0.9 * SR)
        s = bp_fast(noise(n), 400, 3800)
        e = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.2
        return s * e * 0.55
    if name == "clank":
        n = int(0.45 * SR)
        s = (2 * ((t_axis(n) * 320) % 1) - 1) * 0.5 + sine(517, n) * 0.35 + hp_fast(noise(n), 2200) * 0.3
        return s * env(n, 0.001, 0.16, 6)
    if name == "crunch":
        n = int(0.5 * SR)
        s = lp_fast(noise(n), 1100) * 0.8 + sweep(130, 50, n) * 0.5
        return s * env(n, 0.002, 0.2, 6)
    return np.zeros(0, np.float32)


# ───────── মিউজিক ─────────
def bed(mood, dur):
    n = int(dur * SR)
    t = t_axis(n)
    if mood == "dark":
        s = saw(55, n) * 0.5 + sine(82.5, n) * 0.35 + sine(110, n) * 0.15
        s = lp_fast(s, 380)
        amp = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t))
    elif mood == "tragic":
        s = (sine(146.83, n) * 0.4 + sine(174.61, n) * 0.3 + sine(220, n) * 0.25 + saw(73.4, n) * 0.2)
        s = lp_fast(s, 1400)
        amp = 0.6 + 0.4 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 1.2))
    elif mood == "cyber":
        s = saw(65.4, n) * 0.4 + sine(130.8, n) * 0.2
        s = lp_fast(s, 700)
        pulse = (np.sin(2 * np.pi * 2.0 * t) > 0.2).astype(np.float32)
        amp = 0.55 + 0.45 * pulse
        # ৮ম নোটের প্লাক
        step = int(0.25 * SR)
        for i in range(0, n - step, step):
            if (i // step) % 2 == 0:
                p = sine(523.25 if (i // step) % 8 == 0 else 392, step) * env(step, 0.002, 0.05, 6)
                s[i:i + step] += p * 0.18
    elif mood == "tense":
        s = saw(49, n) * 0.6 + sine(73.4, n) * 0.3
        s = lp_fast(s, 340)
        amp = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t))
    else:
        return np.zeros(n, np.float32)
    fade = np.clip(t / 1.2, 0, 1) * np.clip((dur - t) / 1.2, 0, 1)
    return (s * amp * fade).astype(np.float32)


def decode(path, target_sr=SR):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1",
                          "-ar", str(target_sr), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768 * 1.6


def tighten(x, thr=0.015, min_gap=0.14, keep=0.06):
    """ভেতরের লম্বা নীরবতা চেপে ছোট করা (কথার ছন্দ রেখে)।"""
    hop = int(0.02 * SR)
    n = len(x) // hop
    if n < 4:
        return x
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    sil = rms < thr
    out = []
    i = 0
    gap_frames = int(min_gap / 0.02)
    keep_frames = max(1, int(keep / 0.02))
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            run = j - i
            take = run if run <= gap_frames else keep_frames
            out.append(x[(i - take if False else i) * hop:(i + take) * hop] if run > gap_frames else x[i * hop:j * hop])
            i = j
        else:
            j = i
            while j < n and not sil[j]:
                j += 1
            out.append(x[i * hop:j * hop])
            i = j
    y = np.concatenate(out) if out else x
    # শুরু-শেষের নীরবতা
    thr2 = 0.01
    idx = np.where(np.abs(y) > thr2)[0]
    if len(idx):
        y = y[max(0, idx[0] - int(0.05 * SR)): min(len(y), idx[-1] + int(0.12 * SR))]
    return y


def room(x):
    """খুব হালকা রুম-আর্লি-রিফ্লেকশন — TTS-এর শুষ্কতা কাটাতে।"""
    y = x.copy()
    for d, g in ((0.029, 0.15), (0.047, 0.11), (0.071, 0.07), (0.109, 0.04)):
        k = int(d * SR)
        if k < len(x):
            y[k:] += x[:-k] * np.float32(g)
    return (y / np.float32(1.16)).astype(np.float32)


def fit_vo(path, dur, pitch=1.0, max_speed=1.9, eq=""):
    """VO ফাইল → dur সেকেন্ডে ফিট (atempo), pitch-shift সহ।"""
    tmp = "/tmp/vo_fit.wav"
    # ১) পিচ-শিফট (ফর্ম্যান্টসহ) → ২) নীরবতা চেপে ছোট → ৩) atempo দিয়ে উইন্ডোতে ফিট
    cmd0 = [FF, "-v", "error", "-i", path]
    if abs(pitch - 1.0) > 0.01:
        cmd0 += ["-filter:a", f"asetrate={int(SR * pitch)},aresample={SR}"]
    cmd0 += ["-ac", "1", "-ar", str(SR), "-f", "s16le", "-"]
    raw = subprocess.run(cmd0, capture_output=True).stdout
    x0 = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    x0 = tighten(x0)
    cur = len(x0) / SR
    speed = float(np.clip(cur / max(dur, 0.3), 0.90, max_speed))
    # tightened সিগন্যালটা wav-এ লিখে atempo
    import wave as _w
    with _w.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x0, -1, 1) * 32767).astype(np.int16).tobytes())
    tmp2 = "/tmp/vo_fit2.wav"
    filt = []
    if eq:
        filt.append(eq)
    if abs(speed - 1.0) > 0.01:
        filt += ["atempo=%.4f" % min(speed, 2.0)]
        if speed > 2.0:
            filt += ["atempo=%.4f" % (speed / 2.0)]
    cmd = [FF, "-v", "error", "-y", "-i", tmp]
    if filt:
        cmd += ["-filter:a", ",".join(filt)]
    cmd += ["-ac", "1", "-ar", str(SR), tmp2]
    subprocess.run(cmd, check=True, capture_output=True)
    x = decode(tmp2)
    # ফেড
    f = int(0.04 * SR)
    if len(x) > 2 * f:
        x[:f] *= np.linspace(0, 1, f)
        x[-f:] *= np.linspace(1, 0, f)
    return x, speed, cur


def main():
    vo_dir = os.path.join(ROOT, "assets", "vo")
    files = sorted([f for f in os.listdir(vo_dir) if f.endswith(".mp3")]) if os.path.isdir(vo_dir) else []
    print("VO files:", len(files))

    music = np.zeros(N, np.float32)
    # mood beds
    bounds = [(m[0], MOODS[i + 1][0] if i + 1 < len(MOODS) else 90.0) for i, m in enumerate(MOODS)]
    for (t0o, t1o), (_, mood) in zip(bounds, MOODS):
        if mood == "none":
            continue
        t0, t1 = warp(t0o), warp(t1o)
        seg = bed(mood, t1 - t0 + 1.2)
        add(music, seg, t0, 0.5)

    sfxbus = np.zeros(N, np.float32)
    for t0, k in SFX:
        s = sfx(k)
        if len(s):
            g = {"tick": 0.10, "boom": 0.8, "braam": 0.75, "siren": 0.4, "heartbeat": 0.9,
                 "glass": 0.5, "zap": 0.45, "whoosh": 0.5, "whisper": 0.5, "clank": 0.6,
                 "crunch": 0.55}.get(k, 0.5)
            add(sfxbus, s, warp(t0), g)

    # ভ্যাকুয়াম সাইলেন্স 25.95–27.45
    gate = np.ones(N, np.float32)
    a, b = int(warp(25.9) * SR), int(warp(27.5) * SR)
    g0, g1 = int(0.05 * SR), int(0.35 * SR)
    gate[a:min(a + g0, N)] = np.linspace(1, 0.02, min(g0, N - a))
    gate[min(a + g0, N):b] = 0.02
    gate[b:min(b + g1, N)] = np.linspace(0.02, 1, min(g1, N - b))

    mix = (music * 0.55 + sfxbus * 0.85) * gate

    # হার্টবিট গেটের বাইরে
    add(mix, sfx("heartbeat"), warp(26.45), 0.95)
    add(mix, sfx("heartbeat"), warp(86.4), 0.7)
    add(mix, sfx("whoosh"), warp(88.2), 0.6)

    # VO
    vo = np.zeros(N, np.float32)
    # কণ্ঠের চরিত্র: প্রায়-প্রাকৃতিক পিচ, আলাদা করা হয় ইকিউ + টেম্পো দিয়ে (ফরম্যান্ট বিকৃতি ছাড়া)
    pitch_map = {"narrator": 1.0, "doom": 0.90, "peter": 1.10, "strange": 1.02, "tony": 0.97}
    eq_map = {
        "doom": "bass=g=3.0:f=170,treble=g=-1.5:f=3200",
        "peter": "treble=g=2.0:f=2800,bass=g=-1.0:f=150",
        "strange": "bass=g=1.5:f=200,treble=g=1.0:f=3000",
        "tony": "bass=g=1.0:f=180",
        "narrator": "bass=g=0.8:f=160",
    }
    for i, (l, f) in enumerate(zip(LINES, files)):
        t0, t1 = warp(l["t0"]), warp(l["t1"])
        dur = max(t1 - t0 - 0.14, 1.0)
        x, sp, cur = fit_vo(os.path.join(vo_dir, f), dur, pitch_map.get(l["who"], 1.0),
                            max_speed=1.12, eq=eq_map.get(l["who"], ""))
        # প্রতি ক্লিপের লাউডনেস সমান করা (RMS) — সব লাইন সমান শোনাবে
        r = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
        x = x * np.float32(min(0.115 / r, 3.2))
        x = np.tanh(x * 1.06) * np.float32(0.94)
        x = room(x)
        add(vo, x, t0 + 0.07, 1.0)
        print("  %-8s %6.2f→%6.2fs  tempo ×%.2f  src %.1fs" % (l["who"], t0, dur, sp, cur))

    vo = lp_fast(vo, 9000)
    peak = np.abs(vo).max() + 1e-9
    vo = vo / peak * 0.92

    # ── সাইডচেইন ডাকিং: VO চলাকালীন মিউজিক/এসএফএক্স নেমে আসে
    blk = 480
    nb = len(vo) // blk
    envb = np.abs(vo[:nb * blk]).reshape(nb, blk).max(axis=1)
    envb = np.convolve(envb, np.ones(5) / 5.0, mode="same")
    envb = np.clip(envb / (envb.max() + 1e-9) * 2.0, 0.0, 1.0)
    duck = np.repeat(1.0 - 0.42 * envb, blk)
    duck = np.concatenate([duck, np.ones(len(mix) - len(duck), np.float32)])
    mix = mix * duck.astype(np.float32)

    out = mix * 0.62 + vo * 0.95
    # soft clip
    out = np.tanh(out * 1.15) * 0.92
    peak = np.abs(out).max()
    if peak > 0.98:
        out *= 0.98 / peak
    wav_path = os.path.join(ROOT, "build", "ep04-audio.wav")
    os.makedirs(os.path.dirname(wav_path), exist_ok=True)
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print("wav", wav_path, os.path.getsize(wav_path) / 1e6, "MB")

    vid = os.path.join(ROOT, "build", "iron-man-ep04.mp4")
    final = os.path.join(ROOT, "build", "iron-man-ep04-final.mp4")
    # ভিডিওতে ফেড-ইন/আউট বেক করা হয় — লুপের সিম seams মসৃণ করতে
    fade = "fade=t=in:st=0:d=0.30,fade=t=out:st=%.2f:d=0.48" % (DUR - 0.48)
    subprocess.run([FF, "-y", "-v", "error", "-i", vid, "-i", wav_path,
                    "-vf", fade, "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
                    "-shortest", "-movflags", "+faststart", final], check=True)
    print("final", final, os.path.getsize(final) / 1e6, "MB")


if __name__ == "__main__":
    main()
