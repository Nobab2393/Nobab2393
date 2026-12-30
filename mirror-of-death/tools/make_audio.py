#!/usr/bin/env python3
"""দ্য মিরর অব ডেথ — বাংলা VO + হরর SFX + ড্রোন → 48k mono WAV → MP4-এ mux।"""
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
CUE = json.load(open(os.path.join(ROOT, "build", "sfx.json")))
DUR = float(TL["total"])
N = int(DUR * SR)
SCENES = {s["i"]: (s["new0"], s["new1"]) for s in TL["scenes"]}

FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()
rng = np.random.default_rng(11)
T = np.arange(N) / SR


# ───────── DSP ─────────
def norm(x):
    p = np.abs(x).max() + 1e-9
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
    a = np.exp(-2 * np.pi * cut / SR)
    y = x.astype(np.float32).copy()
    for _ in range(order):
        out = np.empty_like(y)
        acc = 0.0
        # vectorised one-pole via lfilter-style recursion (python loop on blocks)
        b = 1 - a
        prev = 0.0
        step = 4096
        for i in range(0, len(y), step):
            seg = y[i:i + step]
            res = np.empty_like(seg)
            for j in range(len(seg)):
                prev = a * prev + b * seg[j]
                res[j] = prev
            out[i:i + step] = res
        y = out
    return y


def hp(x, cut, order=2):
    return (x - lp(x, cut, order)).astype(np.float32)


def env(n, a=0.005, d=0.3):
    t = np.arange(n) / SR
    at = np.clip(t / max(a, 1e-4), 0, 1)
    return (at * np.exp(-t * d)).astype(np.float32)


def add(buf, sig, at, g=1.0):
    i = int(at * SR)
    if i < 0:
        sig = sig[-i:]
        i = 0
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[: j - i] * g


# ───────── SFX ─────────
def sfx_bone_crack():
    n = int(0.9 * SR)
    s = np.zeros(n, np.float32)
    for k, off in enumerate((0.0, 0.07, 0.15, 0.26)):
        m = int(0.18 * SR)
        x = noise(m) * env(m, 0.001, 26 + k * 5)
        x = hp(x, 900) * 0.8 + sine(70 - k * 6, m) * env(m, 0.002, 22) * 0.9
        add(s, x, off, 0.8 - k * 0.12)
    return norm(s)


def sfx_clock_tick():
    n = int(1.4 * SR)
    s = np.zeros(n, np.float32)
    for i, off in enumerate((0.0, 0.5, 1.0)):
        m = int(0.09 * SR)
        x = hp(noise(m), 2500) * env(m, 0.001, 90) * 0.9
        x += sine(2100, m) * env(m, 0.001, 110) * 0.35
        add(s, x, off, 0.75)
    return norm(s)


def sfx_flesh_sizzle():
    n = int(1.8 * SR)
    x = hp(noise(n), 1400) * np.linspace(0.2, 1.0, n) ** 0.6
    x *= (1 + 0.35 * np.sin(2 * np.pi * 7 * np.arange(n) / SR))
    x *= np.exp(-np.arange(n) / SR * 1.1)
    return norm(x.astype(np.float32))


def sfx_candle_snuff():
    n = int(0.7 * SR)
    x = lp(noise(n), 1800) * np.exp(-np.arange(n) / SR * 9)
    x += sine(120, n) * np.exp(-np.arange(n) / SR * 14) * 0.6
    return norm(x.astype(np.float32))


def sfx_violin_screech():
    n = int(2.2 * SR)
    vib = 1 + 0.03 * np.sin(2 * np.pi * 6.5 * np.arange(n) / SR)
    x = sweep(1200, 2600, n) * vib * 0.7
    x += sweep(2400, 5200, n) * vib * 0.3
    x = np.sign(x) * np.abs(x) ** 0.7
    e = np.concatenate([np.linspace(0, 1, int(0.06 * SR)),
                        np.exp(-np.arange(n - int(0.06 * SR)) / SR * 1.2)])
    return norm((x * e).astype(np.float32))


def sfx_whisper():
    n = int(2.4 * SR)
    x = hp(noise(n), 1800)
    am = 0.25 + 0.75 * np.abs(np.sin(2 * np.pi * 3.1 * np.arange(n) / SR))
    x = x * am * np.exp(-np.arange(n) / SR * 0.55)
    return norm(x.astype(np.float32))


def sfx_heartbeat():
    n = int(1.1 * SR)
    s = np.zeros(n, np.float32)
    for off, g in ((0.0, 1.0), (0.28, 0.62)):
        m = int(0.3 * SR)
        x = sine(52, m) * env(m, 0.004, 12) + sine(78, m) * env(m, 0.003, 16) * 0.5
        add(s, x, off, g)
    return norm(s)


def sfx_boom():
    n = int(2.2 * SR)
    x = sweep(120, 32, n) * np.exp(-np.arange(n) / SR * 1.6)
    x += lp(noise(n), 300) * np.exp(-np.arange(n) / SR * 2.2) * 0.7
    return norm(x.astype(np.float32))


def sfx_whoosh():
    n = int(1.0 * SR)
    x = lp(noise(n), 1200) * np.sin(np.linspace(0, np.pi, n)) ** 1.5
    return norm(x.astype(np.float32))


SFX = {
    "bone_crack": sfx_bone_crack, "clock_tick": sfx_clock_tick, "flesh_sizzle": sfx_flesh_sizzle,
    "candle_snuff": sfx_candle_snuff, "violin_screech": sfx_violin_screech,
}


# ───────── ড্রোন বেড ─────────
def drone(dur, root=44.0, bright=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n, np.float32)
    for k, (f, g) in enumerate(((1.0, 0.5), (1.5, 0.22), (2.0, 0.16), (3.0, 0.08))):
        x += np.sin(2 * np.pi * root * f * t + k) .astype(np.float32) * g
    x *= (1 + 0.12 * np.sin(2 * np.pi * 0.13 * t)).astype(np.float32)
    if bright > 0:
        x += hp(noise(n), 2600) * bright * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 0.07 * t)))
    return norm(x)


def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def tighten(x, thr=0.015, min_gap=0.14, keep=0.06):
    hop = int(0.02 * SR)
    n = len(x) // hop
    if n < 4:
        return x
    rms = np.sqrt(np.mean(x[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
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
    for d, g in ((0.031, 0.14), (0.053, 0.10), (0.089, 0.06)):
        k = int(d * SR)
        if k < len(x):
            y[k:] += x[:-k] * np.float32(g)
    return (y / np.float32(1.14)).astype(np.float32)


def fit_vo(path, dur, max_speed=1.12):
    x = room(norm(np.tanh(tighten(decode(path)) * 1.05) * 0.95))
    cur = len(x) / SR
    speed = float(np.clip(cur / max(dur, 0.3), 0.94, max_speed))
    if abs(speed - 1) < 0.01:
        return x, speed, cur
    tmp = "/tmp/md_vo.wav"
    import wave as _w
    with _w.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    out = "/tmp/md_vo2.wav"
    subprocess.run([FF, "-v", "error", "-y", "-i", tmp, "-filter:a", "atempo=%.4f" % speed,
                    "-ac", "1", "-ar", str(SR), out], check=True, capture_output=True)
    return decode(out), speed, cur


def build_vo():
    """VO ট্র্যাক + আসল ঠোঁট-এনভেলপ (প্রতি ফ্রেমে, 60fps) এক্সপোর্ট।"""
    vo = np.zeros(N, np.float32)
    files = sorted(f for f in os.listdir(os.path.join(ROOT, "assets", "vo")) if f.endswith(".mp3"))
    for i, f in zip((1, 2, 3, 4), files):
        a, b = SCENES[i]
        dur = max(b - a - 0.16, 1.0)
        x, sp, cur = fit_vo(os.path.join(ROOT, "assets", "vo", f), dur)
        r = float(np.sqrt(np.mean(x ** 2)) + 1e-9)
        x = x * np.float32(min(0.115 / r, 3.0))
        x = np.tanh(x * 1.05) * np.float32(0.95)
        add(vo, x, a + 0.08, 1.0)
        print("  scene %d  %.2f→%.2fs  tempo ×%.2f  src %.2fs" % (i, a, dur, sp, cur))
    vo = hp(vo, 70)

    fps = 60
    hop = SR // fps
    nf = int(np.ceil(DUR * fps))
    env = np.zeros(nf, np.float32)
    for k in range(nf):
        seg = vo[k * hop:(k + 1) * hop]
        env[k] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0.0
    # ভিত্তি: প্রতি ~0.18s উইন্ডোর সর্বনিম্ন (সিলেবল-ফ্লোর) — এর নিচে গেলে মুখ বন্ধ
    raw = env / max(float(np.percentile(env, 95)), 1e-6)
    w = 11
    pad = np.pad(raw, w // 2, mode="edge")
    base = np.array([pad[i:i + w].min() for i in range(len(raw))], dtype=np.float32)
    x = np.clip((raw - base * 1.02) / 0.50, 0, 1) ** 0.75
    jaw, prev = [], 0.0
    for v in x:
        cur = float(v)
        prev = cur if cur > prev else prev * 0.62 + cur * 0.38
        if prev < 0.10:
            prev = 0.0
        jaw.append(round(min(1.0, prev), 3))
    vis = []
    for k, j in enumerate(jaw):
        if j < 0.07:
            vis.append("REST")
        elif j > 0.62:
            vis.append("AA")
        elif j > 0.38:
            vis.append("OO" if (k // 3) % 2 == 0 else "EE")
        else:
            vis.append("SMALL" if (k // 2) % 2 == 0 else "EE")
    with open(os.path.join(ROOT, "src", "lib", "vo-env.json"), "w") as fh:
        json.dump({"fps": fps, "jaw": jaw, "vis": vis}, fh)
    print("vo-env %d frames, speaking %d%%" % (nf, int(100 * np.mean(np.array(jaw) > 0.07))))
    return vo


def main():
    music = np.zeros(N, np.float32)
    # সিন-ভিত্তিক ড্রোন
    for i, (t0, t1) in SCENES.items():
        mood_root = {1: 42.0, 2: 46.0, 3: 40.0, 4: 36.0}[i]
        seg = drone(t1 - t0 + 1.0, mood_root, bright=0.05 if i >= 2 else 0.0)
        g = 0.52 if i < 4 else 0.62
        # ফেড-ইন/আউট
        f = int(0.6 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        add(music, seg, t0, g)
    # ৩০ সেকেন্ডের ঘড়ি (সিন ২) — প্রতি সেকেন্ডে টিক
    t0, t1 = SCENES[2]
    tick = sfx_clock_tick()
    tt = t0 + 1.0
    while tt < t1 - 1.0:
        add(music, tick, tt, 0.22)
        tt += 1.0
    # সিন ২-এর শেষে ও সিন ৩-এ হার্টবিট
    for tt in np.arange(t1 - 2.2, SCENES[3][0], 1.15):
        add(music, sfx_heartbeat(), tt, 0.5)

    sfxbus = np.zeros(N, np.float32)
    gains = {"bone_crack": 1.0, "clock_tick": 0.55, "flesh_sizzle": 0.8,
             "candle_snuff": 0.65, "violin_screech": 0.75}
    for c in CUE["cues"]:
        fn = SFX.get(c["k"])
        if fn:
            add(sfxbus, fn(), c["t"], gains.get(c["k"], 0.7))
    # সিন-কাটে হুশ + শেষে ফিসফিসানি
    for i in (2, 3, 4):
        add(sfxbus, sfx_whoosh(), SCENES[i][0] - 0.15, 0.45)
    add(sfxbus, sfx_whisper(), SCENES[4][0] + 1.1, 0.55)
    add(sfxbus, sfx_boom(), SCENES[4][0] + 0.05, 0.7)
    add(sfxbus, sfx_heartbeat(), SCENES[4][0] - 0.4, 0.8)

    mix = music * 0.5 + sfxbus * 0.9

    vo = build_vo()  # VO + ঠোঁটের এনভেলপ
    # ডাকিং
    blk = 480
    nb = len(vo) // blk
    e = np.abs(vo[:nb * blk]).reshape(nb, blk).max(axis=1)
    e = np.convolve(e, np.ones(5) / 5, mode="same")
    e = np.clip(e / (e.max() + 1e-9) * 2.0, 0, 1)
    duck = np.concatenate([np.repeat(1 - 0.45 * e, blk), np.ones(len(mix) - nb * blk, np.float32)])
    mix = mix * duck.astype(np.float32)

    out = mix * 0.62 + vo * 0.98
    out = np.tanh(out * 1.12) * 0.94
    p = np.abs(out).max()
    if p > 0.98:
        out *= 0.98 / p

    wav = os.path.join(ROOT, "build", "md-audio.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print("wav", wav, os.path.getsize(wav) / 1e6, "MB  peak %.2f" % np.abs(out).max())

    vid = os.path.join(ROOT, "build", "mirror-of-death.mp4")
    final = os.path.join(ROOT, "build", "mirror-of-death-final.mp4")
    fade = "fade=t=in:st=0:d=0.5,fade=t=out:st=%.2f:d=0.8" % (DUR - 0.8)
    subprocess.run([FF, "-y", "-v", "error", "-i", vid, "-i", wav,
                    "-vf", fade, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
                    "-shortest", "-movflags", "+faststart", final], check=True)
    print("final", final, os.path.getsize(final) / 1e6, "MB")


if __name__ == "__main__":
    main()
