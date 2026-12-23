"""vo — লাইন-ধরে কণ্ঠ, সময়-সূচি, ঠোঁটের খাম আর অডিও মিক্স।

প্রতিটা সংলাপ আলাদা mp3 (build/vo/*.mp3), তাই শটের দৈর্ঘ্য কণ্ঠ থেকেই আসে:
    dur = lead + Σ line + gaps + tail
সাবটাইটেল আর ঠোঁট — দুটোই ওই একই সময়সূচি থেকে।
"""

import os
import subprocess
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VO = os.path.join(HERE, "build", "vo")
GAP = 0.34
LEAD = 0.55
TAIL = 0.85

# শট → [(কে, লেখা, ফাইল)]
LINES = {
    "mirror": [("arif", "প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।", "mirror_0"),
               ("arif", "যে আমার বাবার পুরো জীবনটা কেড়ে নিয়েছে।", "mirror_1")],
    "tv": [("arif", "আমার বাবা ছিলেন সৎ হিসাবরক্ষক।", "tv_0"),
           ("arif", "একটা ভবন ধসে পড়ল, আর দোষ পড়ল বাবার সইয়ে।", "tv_1")],
    "jail": [("arif", "জেলের দরজা বন্ধ হওয়ার আগে বাবা শুধু বলেছিলেন,", "jail_0"),
             ("baba", "“আরিফ, ওই সই আমার ছিল না।”", "jail_1"),
             ("arif", "সেই দরজা আর কোনোদিন খোলেনি।", "jail_2")],
    "shave": [("arif", "আট বছর লেগেছে।", "shave_0"),
              ("arif", "নাম বদলেছি, চেহারা বদলেছি, এমনকি হাঁটার ধরনও।", "shave_1")],
    "office": [("sikdar", "“কবির, তুই খাঁটি লোক। তোকে ছাড়া আমার চলেই না।”", "office_0"),
               ("sikdar", "“এই সইটা করে দে।”", "office_1")],
    "dash": [("arif", "ও আমাকে ড্রাইভার ভাবে।", "dash_0"),
             ("arif", "জানে না, ওর প্রতিটা গোপন কথা আমার গাড়ির ড্যাশবোর্ডে জমা হচ্ছে।", "dash_1")],
    "file": [("arif", "সইটা নকল করা হয়েছিল। আমি জানতাম।", "file_0"),
             ("arif", "কিন্তু নিচের এই হাতের লেখাটা… আমি চিনি।", "file_1")],
    "note": [("arif", "কারণ এই হাতেই আমি বড় হয়েছি।", "note_0")],
    "back": [("sikdar", "“কবির না… আরিফ?”", "back_0"),
             ("sikdar", "“তোর বাবার মতোই, নিজের লোককেই চিনতে ভুল করিস।”", "back_1")],
    "reveal": [("arif", "আমি ভেবেছিলাম আমি ওকে ধরতে এসেছি।", "reveal_0"),
               ("arif", "আসলে ও-ই আট বছর ধরে আমার জন্য অপেক্ষা করছিল।", "reveal_1")],
}

SPEAKER = {
    "arif": dict(name="আরিফ", col=(198, 56, 46), voice="voice-66"),
    "sikdar": dict(name="শিকদার", col=(96, 156, 190), voice="voice-67"),
    "baba": dict(name="বাবা", col=(196, 158, 96), voice="voice-68"),
}

_DUR = {}
_PCM = {}


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def path(key):
    return os.path.join(VO, key + ".mp3")


def has(key):
    return os.path.exists(path(key))


def dur(key, fallback=3.0):
    if key in _DUR:
        return _DUR[key]
    p = path(key)
    if not os.path.exists(p):
        _DUR[key] = fallback
        return fallback
    r = subprocess.run([ffmpeg(), "-i", p, "-f", "null", "-"], capture_output=True, text=True)
    t = [ln for ln in r.stderr.splitlines() if "Duration" in ln]
    if not t:
        _DUR[key] = fallback
        return fallback
    hms = t[0].split("Duration:")[1].split(",")[0].strip().split(":")
    sec = float(hms[0]) * 3600 + float(hms[1]) * 60 + float(hms[2])
    _DUR[key] = sec
    return sec


def pcm(key, sr=44100):
    if (key, sr) in _PCM:
        return _PCM[(key, sr)]
    p = path(key)
    if not os.path.exists(p):
        _PCM[(key, sr)] = np.zeros(1, np.float32)
        return _PCM[(key, sr)]
    raw = subprocess.run([ffmpeg(), "-v", "error", "-i", p, "-ac", "1", "-ar", str(sr),
                          "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    _PCM[(key, sr)] = a
    return a


def plan(shot, lead=LEAD, gap=GAP, tail=TAIL):
    """[(start, dur, text, speaker, key)] — শট-শুরুর সাপেক্ষে।"""
    out, t = [], lead
    for who, text, key in LINES.get(shot, []):
        d = dur(key)
        out.append((t, d, text, who, key))
        t += d + gap
    return out


def need(shot, lead=LEAD, gap=GAP, tail=TAIL):
    """শটটির ন্যূনতম দৈর্ঘ্য।"""
    p = plan(shot, lead, gap, 0.0)
    if not p:
        return 0.0
    last = p[-1]
    return last[0] + last[1] + tail


def env(shot, dur, fps=24, sr=16000):
    """প্রতি ফ্রেমে মুখ-খোলার মাত্রা (০..১) — লাইন ধরে, ফাঁকা জায়গায় শূন্য।"""
    n = int(round(dur * fps)) + 2
    out = np.zeros(n, np.float32)
    step = sr / fps
    for start, d, _text, _who, key in plan(shot):
        a = pcm(key, sr)
        if len(a) < 8:
            continue
        ln = int(d * fps) + 1
        e = np.zeros(ln, np.float32)
        for i in range(ln):
            seg = a[int(i * step):int((i + 1) * step)]
            e[i] = float(np.sqrt((seg ** 2).mean())) if len(seg) else 0.0
        pk = float(np.percentile(e[e > 1e-4], 92)) if np.any(e > 1e-4) else 1.0
        e = np.clip(e / (pk * 1.15), 0, 1) ** 0.72
        # অ্যাটাক দ্রুত, রিলিজ ধীর
        sm = np.empty_like(e)
        prev = 0.0
        for i, v in enumerate(e):
            k = 0.55 if v > prev else 0.26
            prev = prev + (v - prev) * k
            sm[i] = prev
        i0 = int(start * fps)
        i1 = min(n, i0 + ln)
        out[i0:i1] = np.maximum(out[i0:i1], sm[:i1 - i0])
    return out


# ---------------------------------------------------------------- মিক্স
def mix(scenes, out_path, sr=44100):
    """scenes: [(name, dur, vo_len_placeholder)] — বেড + কণ্ঠ + এক-শট।"""
    total = sum(s[1] for s in scenes)
    n = int(round(total * sr))
    buf = np.zeros(n, np.float32)
    tt = np.arange(n) / sr

    # ড্রোন
    drone = (0.030 * np.sin(2 * np.pi * 46 * tt) + 0.019 * np.sin(2 * np.pi * 69 * tt)
             + 0.009 * np.sin(2 * np.pi * 92 * tt))
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.06 * tt - 1.2)
    buf += (drone * lfo).astype(np.float32)

    starts, acc = {}, 0.0
    for name, d, *_ in scenes:
        starts[name] = acc
        acc += d

    # হৃদস্পন্দন
    for name, d, *_ in scenes:
        per = {"reveal": 0.72, "back": 0.76, "silence": 0.62}.get(name, 1.02)
        lvl = {"wind": 0.030, "end": 0.024, "next": 0.024}.get(name, 0.052)
        i0, i1 = int(starts[name] * sr), int((starts[name] + d) * sr)
        seg_t = tt[i0:i1] - starts[name]
        pulse = np.exp(-((seg_t % per) ** 2) / 0.0030)
        buf[i0:i1] += (pulse * lvl * np.sin(2 * np.pi * 54 * seg_t)).astype(np.float32)

    # ইঞ্জিন
    for name in ("wind", "mirror", "dash", "file", "back", "phone"):
        if name not in starts:
            continue
        i0 = int(starts[name] * sr)
        i1 = min(n, int((starts[name] + 8.0) * sr))
        seg_t = tt[i0:i1]
        eng = 0.019 * np.sin(2 * np.pi * 42 * seg_t) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * seg_t))
        buf[i0:i1] += eng.astype(np.float32)

    # বৃষ্টি
    rnd = np.random.default_rng(7)
    noise = rnd.normal(0, 1, n).astype(np.float32)
    kk = 900
    cs = np.cumsum(np.concatenate([np.zeros(kk, np.float32), noise]))
    noise = ((cs[kk:] - cs[:-kk]) / kk).astype(np.float32)[:n]
    buf += (noise * (0.30 + 0.16 * np.sin(2 * np.pi * 0.04 * tt))).astype(np.float32)

    def burst(t0, dur=0.10, amp=0.10, lo=1200, hi=5200):
        a0, a1 = int(t0 * sr), int((t0 + dur) * sr)
        L = a1 - a0
        if L <= 0:
            return
        seg = rnd.normal(0, 1, L).astype(np.float32)
        sp = np.fft.rfft(seg)
        f = np.fft.rfftfreq(L, 1 / sr)
        sp[(f < lo) | (f > hi)] *= 0.05
        seg = np.fft.irfft(sp, n=L).astype(np.float32)
        envl = np.exp(-np.linspace(0, 5, L)).astype(np.float32)
        buf[a0:a1] += seg * envl * amp

    if "arrest" in starts:
        for i in range(5):
            burst(starts["arrest"] + 0.35 + i * 1.15, 0.09, 0.085, 1600, 6000)

    # কণ্ঠ
    dry = buf.copy()
    vo = np.zeros(n, np.float32)
    for name, d, *_ in scenes:
        for start, ld, _text, _who, key in plan(name):
            a = pcm(key, sr)
            i0 = int((starts[name] + start) * sr)
            if i0 >= n:
                continue
            seg = a[:max(0, n - i0)]
            vo[i0:i0 + len(seg)] += seg

    envl = np.abs(vo)
    kk2 = max(1, int(sr * 0.20))
    cs2 = np.cumsum(np.concatenate([np.zeros(kk2, np.float32), envl]))
    envl = ((cs2[kk2:] - cs2[:-kk2]) / kk2).astype(np.float32)[:n]
    ref = float(np.percentile(envl[envl > 1e-4], 92)) if np.any(envl > 1e-4) else 1.0
    duck = np.clip(envl / max(ref, 1e-4), 0, 1)
    bed = np.tanh(dry * 2.1) * 1.02 * (1.0 - 0.62 * duck)

    def riser(t0, t1, amp=0.06):
        i0, i1 = int(t0 * sr), int(t1 * sr)
        if i1 <= i0:
            return
        seg_t = tt[i0:i1] - t0
        L = max(seg_t[-1], 1e-6)
        f = 110 + 340 * np.clip(seg_t / L, 0, 1) ** 2
        ph = 2 * np.pi * np.cumsum(f) / sr
        bed[i0:i1] += (np.sin(ph) * np.clip(seg_t / L, 0, 1) ** 2.4 * amp).astype(np.float32)

    def boom(t0, amp=0.22):
        i0 = int(t0 * sr)
        L = int(1.1 * sr)
        i1 = min(n, i0 + L)
        if i1 <= i0:
            return
        seg_t = np.arange(i1 - i0) / sr
        bed[i0:i1] += (np.sin(2 * np.pi * 48 * seg_t) * np.exp(-seg_t * 4.2) * amp).astype(np.float32)

    if "silence" in starts and "reveal" in starts:
        riser(starts["silence"], starts["reveal"], 0.055)
    for nm in ("title", "black", "next"):
        if nm in starts:
            boom(starts[nm], 0.24 if nm == "black" else 0.18)

    mixd = bed + vo
    mixd = np.tanh(mixd * 1.12) * 0.94
    pcm16 = (np.clip(mixd, -1, 1) * 32767).astype(np.int16)
    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return out_path
