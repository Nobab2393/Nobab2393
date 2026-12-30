"""'সালাম, স্যার' — পার্ট ১ : ফ্ল্যাট ভেক্টর অ্যানিমেশন ফিল্ম।

    python3 film.py                 # পুরো ফিল্ম রেন্ডার (১০৮০×১৯২০, ৩০ fps)
    python3 film.py --sheet         # প্রতি দৃশ্যের একটা করে ফ্রেম → build/film-sheet.png
    python3 film.py --preview 12    # প্রথম ১২ সেকেন্ড কম রেজোলিউশনে

ক্যামেরা: প্রতি দৃশ্যে zoom/pan ভেক্টর-স্কেলে, তাই কোনো ফ্রেমে ঝাপসা হয় না।
লিপ-সিঙ্ক: VO ক্লিপের RMS এনভেলোপ → মুখের খোলা-বন্ধ।
সাবটাইটেল: btext.py (HarfBuzz শেপিং) — বাংলা যুক্তাক্ষর ঠিক বসে।
"""

import json
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-01"))

import make as SM              # noqa: E402
import plates as PL            # noqa: E402
import style as ST             # noqa: E402
from btext import B            # noqa: E402

W, H, FPS = 1080, 1920, 30
AUD = os.path.join(HERE, "audio")
BUILD = os.path.join(HERE, "build")
GREY = (196, 192, 186)

# --------------------------------------------------------------- ভয়েস ওভার
VO = {
    "k1": ["প্রতিদিন সকাল আটটায় আমি আয়নার সামনে দাঁড়াই।",
           "আর প্রতিবার মনে হয় — এই মুখটা আমার নয়।"],
    "k2": ["আমার বাবা ছিলেন সৎ হিসাবরক্ষক।",
           "এক রাতে তাঁর টেবিলে একটা ফাইল রাখা হলো।",
           "সকালে তিনি পুলিশের হাতে।"],
    "k3": ["জেলের দরজা বন্ধ হওয়ার আগে তিনি শুধু বলেছিলেন,",
           "“ছেলে, সত্যিটা একদিন বের করে আনবি।”",
           "আট বছর হয়ে গেল, আমি আজও সেই দরজাটা দেখি।"],
    "k4": ["তাই আমি নতুন নাম নিলাম — কবির হোসেন।",
           "নতুন মুখ, নতুন কণ্ঠ, আর একটা ছোট্ট রেকর্ডার।"],
    "k5": ["ও আমাকে শুধু ড্রাইভার ভাবে।",
           "কিন্তু আমি ওর ফাইলে ঢুকেছি — একটা একটা করে।"],
    "k6": ["“কবির, তুই খাঁটি লোক। এই সইটা করে দে।”"],
    "k7": ["সেই রাতেই ফাইলটা খুললাম। সইটা নকল করা।",
           "আর নিচে একটা চিরকুট,",
           "“কাজ শেষ। টাকা পাঠিয়ে দিও। — মামা।”"],
    "k8": ["“কবির না… আরিফ?”"],
    "k9": ["আমি ভেবেছিলাম, আমি ওকে ধরতে এসেছি।",
           "কিন্তু ও আমার পেছনের সিটে বসে হাসছিল।"],
}
FALLBACK = dict(k1=7.3, k2=8.8, k3=12.5, k4=7.6, k5=5.5, k6=4.0, k7=9.1, k8=1.5, k9=5.8)


def voice_path(k):
    for ext in (".mp3", ".wav"):
        p = os.path.join(AUD, k + ext)
        if os.path.exists(p):
            return p
    return None


def pcm(path, sr=16000):
    raw = subprocess.run([SM.ffmpeg(), "-v", "quiet", "-i", path, "-f", "s16le",
                          "-ac", "1", "-ar", str(sr), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0, sr


_ENV = {}


def vo_len(k):
    if k in _ENV:
        return _ENV[k]["dur"]
    p = voice_path(k)
    if not p:
        _ENV[k] = dict(dur=FALLBACK[k], env=None, speech=None)
        return FALLBACK[k]
    a, sr = pcm(p)
    dur = len(a) / sr
    truth = np.abs(a) > 0.012
    idx = np.nonzero(truth)[0]
    if len(idx):
        t0, t1 = idx[0] / sr, idx[-1] / sr
    else:
        t0, t1 = 0.0, dur
    hop = sr // FPS
    env, speech = [], []
    n = int(dur * FPS) + 1
    for i in range(n):
        seg = a[i * hop:(i + 1) * hop]
        r = float(np.sqrt((seg ** 2).mean())) if len(seg) else 0.0
        env.append(min(1.0, r / 0.075))
        speech.append(1.0 if (i / FPS) >= t0 + 0.02 else 0.0)
    _ENV[k] = dict(dur=dur, env=env, speech=speech, t0=t0, t1=t1)
    return dur


def mouth_at(k, t_local):
    """VO-র কোন মুহূর্তে মুখ কত খোলা (0..1)।"""
    if not k:
        return 0.0
    e = _ENV.get(k) or (vo_len(k) and _ENV[k])
    if not e or not e.get("env"):
        return 0.0
    i = int(round(t_local * FPS))
    if i < 0 or i >= len(e["env"]):
        return 0.0
    a = e["env"]
    v = (a[max(0, i - 1)] + a[i] * 2 + a[min(len(a) - 1, i + 1)]) / 4.0
    return max(0.0, min(1.0, (v - 0.06) / 0.75))


# ------------------------------------------------------------------ টাইমলাইন
class S:
    def __init__(self, name, dur, draw, cam, vo=None, vo_at=0.5, who=None,
                 xf=0.4, subs=None):
        self.name, self.dur, self.draw, self.cam = name, dur, draw, cam
        self.vo, self.vo_at, self.who, self.xf = vo, vo_at, who, xf
        self.subs = subs if subs is not None else (VO.get(vo) or [])


def cam_lerp(z0, z1, fx0, fx1, fy0, fy1, u):
    return (z0 + (z1 - z0) * u, fx0 + (fx1 - fx0) * u, fy0 + (fy1 - fy0) * u)


def blink_at(t, off=0.0, period=3.4):
    ph = (t + off) % period
    if ph < 0.10:
        return math.sin(math.pi * ph / 0.10)
    if ph > period - 0.14:
        return math.sin(math.pi * (period - ph) / 0.14) * 0.85
    return 0.0


def idle_look(t, off=0.0):
    return (0.18 * math.sin(t * 0.55 + off) + 0.10 * math.sin(t * 1.7 + off * 2),
            0.06 * math.sin(t * 0.9 + off))


# ---------------------------------------------------------------- দৃশ্য-আঁকা
def d_wind(c, u, st):
    return PL.sc_windshield(c, u, rain_seed=1)


def d_mirror(c, u, st):
    m = mouth_at("k1", u * st["dur"] - st["vo_at"])
    return PL.sc_mirror(c, u, mouth=m, blink=blink_at(st["t"], 0.7),
                        look=idle_look(st["t"], 1.3), smile=0.26,
                        nod=0.10 * math.sin(st["t"] * 1.4))


def d_boss(c, u, st):
    """সিকদার ফোনে হাসছে — সিনেমার প্রথম 'খল' বিট।"""
    laugh = 0.5 + 0.5 * math.sin(st["t"] * 9.0)
    return PL.sc_office(c, u, sikdar_mouth=0.35 + 0.45 * laugh,
                        blink_s=blink_at(st["t"], 0.2, 2.6), smile_s=0.85,
                        look_s=(0.3, 0.1), pat=0.0, blink_a=1.0,
                        arif_mouth=0.0, smile_a=0.0, look_a=(-0.2, 0.1))


def d_tv(c, u, st):
    m = mouth_at("k2", u * st["dur"] - st["vo_at"])
    return PL.sc_tv(c, u, static=0.5, mouth=0.55 + 0.3 * math.sin(st["t"] * 7),
                    blink=blink_at(st["t"], 2.1, 4.0))


def d_arrest(c, u, st):
    return PL.sc_news_arrest(c, u, mouth=0.15 * math.sin(st["t"] * 3),
                             blink=blink_at(st["t"], 1.1, 3.0))


def d_jail(c, u, st):
    m = mouth_at("k3", u * st["dur"] - st["vo_at"])
    return PL.sc_jail(c, u, mouth=m, blink=blink_at(st["t"], 0.4, 3.8),
                      look=(0.15, 0.05), smile=0.30)


def d_crowd(c, u, st):
    return PL.sc_crowd(c, u, blink=blink_at(st["t"], 1.9, 3.2),
                       look=(0.5, 0.15), mouth=0.0)


def d_shave(c, u, st):
    m = mouth_at("k4", u * st["dur"] - st["vo_at"])
    return PL.sc_shave(c, u, mouth=m, blink=blink_at(st["t"], 0.9),
                       look=(0.2, -0.1), smile=0.15,
                       nod=0.12 * math.sin(st["t"] * 1.2), foam=1.0)


def d_idcard(c, u, st):
    return PL.sc_idcard(c, u, photo_mouth=0.0, photo_blink=blink_at(st["t"], 2.6, 4.4))


def d_office(c, u, st):
    m = mouth_at("k5", u * st["dur"] - st["vo_at"])
    return PL.sc_office(c, u, arif_mouth=m, blink_a=blink_at(st["t"], 0.5),
                        blink_s=blink_at(st["t"], 2.4, 4.2), pat=0.0,
                        look_a=(-0.35, 0.15), look_s=(0.25, 0.0), smile_s=0.45,
                        smile_a=0.15)


def d_sikdar1(c, u, st):
    m = mouth_at("k6", u * st["dur"] - st["vo_at"])
    return PL.sc_office(c, u, sikdar_mouth=m, blink_s=blink_at(st["t"], 0.8),
                        smile_s=0.60, look_s=(-0.3, 0.1), pat=1.0,
                        arif_mouth=0.0, blink_a=blink_at(st["t"], 1.7, 4.0),
                        look_a=(-0.1, 0.2), smile_a=0.10)


def d_dash(c, u, st):
    led = 1.0 if (st["t"] % 1.1) < 0.55 else 0.0
    return PL.sc_dash_rec(c, u, led=led)


def d_file(c, u, st):
    return PL.sc_filedesk(c, u, show_note=min(1.0, max(0.0, u * 2.2 - 0.5)))


def d_note(c, u, st):
    return PL.sc_note_close(c, u)


def d_phone(c, u, st):
    return PL.sc_phone(c, u)


def d_back(c, u, st):
    m = mouth_at("k8", u * st["dur"] - st["vo_at"])
    return PL.sc_car_back(c, u, sikdar_mouth=m, blink=blink_at(st["t"], 0.3, 4.6),
                          smile=0.45, look=(0.0, 0.15),
                          arif_mouth=0.0, arif_blink=0.0, look_a=(-0.3, -0.5))


def d_silence(c, u, st):
    return PL.sc_mirror_reveal(c, u, mouth=0.0, blink=blink_at(st["t"], 3.0, 5.0),
                               smile=0.55, look=(0.0, 0.1))


def d_reveal(c, u, st):
    m = mouth_at("k9", u * st["dur"] - st["vo_at"])
    smile = 0.55 + 0.35 * min(1.0, u * 3)
    return PL.sc_mirror_reveal(c, u, mouth=m * 0.5, blink=blink_at(st["t"], 1.4, 4.0),
                               smile=smile, look=(0.05, 0.1))


def d_black(c, u, st):
    return PL.sc_black(c, u)


def d_title(c, u, st):
    return PL.sc_card(c, u, title="সালাম, স্যার", sub="পার্ট ১ / ৩", col=(247, 241, 230), sky=True)


def d_next(c, u, st):
    return PL.sc_card(c, u, title="পার্ট ২", sub="মামা কেন?", note="আগামীকাল",
                      col=(247, 241, 230), sky=True)


def d_end(c, u, st):
    return PL.sc_card(c, u, note=None, col=(8, 8, 10))


# নাম, দৈর্ঘ্য, আঁকা, ক্যামেরা (z0,z1,fx0,fx1,fy0,fy1), VO
def build_timeline():
    T = [
        S("wind", 3.2, d_wind, (1.04, 1.12, 0.5, 0.5, 0.98, 0.90), xf=0.0),
        S("mirror", 8.3, d_mirror, (1.22, 1.34, 0.5, 0.5, 0.82, 0.74), "k1", 0.55),
        S("boss", 3.2, d_boss, (1.12, 1.26, 0.34, 0.36, 0.86, 0.76), xf=0.3),
        S("tv", 9.8, d_tv, (1.20, 1.34, 0.44, 0.44, 0.78, 0.70), "k2", 0.55),
        S("arrest", 3.2, d_arrest, (1.16, 1.30, 0.5, 0.5, 0.96, 0.84)),
        S("jail", 13.6, d_jail, (1.00, 1.45, 0.5, 0.5, 0.98, 0.72), "k3", 0.55),
        S("crowd", 3.2, d_crowd, (1.02, 1.14, 0.5, 0.5, 0.98, 0.90)),
        S("shave", 8.6, d_shave, (1.06, 1.22, 0.5, 0.50, 0.80, 0.62), "k4", 0.55),
        S("idcard", 3.4, d_idcard, (1.28, 1.44, 0.5, 0.5, 1.00, 0.94)),
        S("office", 7.2, d_office, (1.04, 1.20, 0.5, 0.5, 0.98, 0.80), "k5", 0.55),
        S("sikdar1", 4.9, d_sikdar1, (1.12, 1.36, 0.5, 0.46, 0.90, 0.62), "k6", 0.45),
        S("dash", 3.2, d_dash, (1.18, 1.34, 0.5, 0.5, 1.18, 1.10)),
        S("file", 10.2, d_file, (1.00, 1.14, 0.5, 0.40, 0.98, 0.78), "k7", 0.55),
        S("note", 3.4, d_note, (1.24, 1.52, 0.5, 0.5, 0.74, 0.60)),
        S("phone", 3.4, d_phone, (1.10, 1.22, 0.5, 0.5, 0.80, 0.74)),
        S("back", 5.0, d_back, (1.06, 1.24, 0.5, 0.5, 0.98, 0.80), "k8", 1.1),
        S("silence", 2.5, d_silence, (1.06, 1.30, 0.5, 0.5, 0.92, 0.82), xf=0.25),
        S("reveal", 8.7, d_reveal, (1.16, 1.45, 0.5, 0.5, 0.86, 0.74), "k9", 0.7),
        S("black", 1.8, d_black, (1.0, 1.06, 0.5, 0.5, 0.98, 0.98), xf=0.5),
        S("title", 4.0, d_title, (1.0, 1.0, 0.5, 0.5, 0.98, 0.98), xf=0.6),
        S("next", 4.2, d_next, (1.0, 1.04, 0.5, 0.5, 0.98, 0.98), xf=0.4),
        S("end", 5.0, d_end, (1.0, 1.0, 0.5, 0.5, 0.98, 0.98), xf=0.8),
    ]
    return T


# -------------------------------------------------------------- সাবটাইটেল
_SUB_CACHE = {}


def sub_img(text, size=42, maxw=980):
    key = (text, size)
    if key in _SUB_CACHE:
        return _SUB_CACHE[key]
    words = text.split(" ")
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if B().width(t, size) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    ims = [B().image(l, size, (247, 245, 240, 255)) for l in lines]
    tw = max(i.width for i in ims)
    th = sum(i.height for i in ims) + 6 * (len(ims) - 1)
    out = Image.new("RGBA", (tw + 8, th + 4), (0, 0, 0, 0))
    y = 0
    for i in ims:
        out.alpha_composite(i, ((tw - i.width) // 2, y))
        y += i.height + 6
    _SUB_CACHE[key] = out
    return out


def sub_plan(scene):
    """VO-র ভেতরে চাংকগুলোর সময় — দৈর্ঘ্যের অনুপাতে।"""
    if not scene.vo or not scene.subs:
        return []
    dur = vo_len(scene.vo)
    total = sum(len(c) for c in scene.subs) or 1
    plan, t = [], scene.vo_at
    for c in scene.subs:
        d = max(0.85, dur * len(c) / total)
        plan.append((t, t + d, c))
        t += d
    return plan


def sub_times(scene, t_local):
    for a, b, c in sub_plan(scene):
        if a - 0.04 <= t_local < b + 0.10:
            return c
    return None


def draw_subs(im, scene, t_local, dy=0):
    txt = sub_times(scene, t_local)
    if not txt:
        return
    s = sub_img(txt)
    x = (W - s.width) // 2
    y = 1610 + dy - s.height
    band = Image.new("RGBA", (W, s.height + 40), (12, 12, 16, 180))
    im.alpha_composite(band, (0, y - 20))
    im.alpha_composite(s, (x, y))


# ------------------------------------------------------------------- রেন্ডার
def scene_at(T, t):
    acc = 0.0
    for i, s in enumerate(T):
        if t < acc + s.dur - 1e-9:
            return i, s, t - acc
        acc += s.dur
    return len(T) - 1, T[-1], T[-1].dur - 1e-6


def draw_scene(s, u, t_local):
    z, fx, fy = cam_lerp(*s.cam, u)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    c = PL.Ctx(im, zoom=z, fx=fx, fy=fy)
    st = dict(t=t_local, dur=s.dur, vo_at=s.vo_at, u=u)
    out = s.draw(c, u, st) or c.im
    return out


def frame(i, T, sub=True):
    t = i / FPS
    k, s, tl = scene_at(T, t)
    u = min(1.0, tl / s.dur)
    im = draw_scene(s, u, tl)
    # ক্রসফেড
    if k > 0 and s.xf > 0 and tl < s.xf:
        p = T[k - 1]
        prev = draw_scene(p, 1.0, p.dur - 1e-6)
        a = tl / s.xf
        im = Image.blend(prev, im, a)
    if sub:
        draw_subs(im, s, tl)
    # ফেড ইন/আউট (কালো)
    t_tot = sum(x.dur for x in T)
    fade = 1.0
    if t < 0.5:
        fade = t / 0.5
    if t > t_tot - 1.2:
        fade = max(0.0, (t_tot - t) / 1.2)
    if fade < 1.0:
        black = Image.new("RGBA", im.size, (0, 0, 0, 255))
        im = Image.blend(black, im, fade)
    return im.convert("RGB")


# -------------------------------------------------------------------- অডিও
def _silent_vo(T):
    """--novo রেন্ডারে VO বাদ।"""
    global voice_path
    voice_path = lambda k: None


def build_audio(T, path):
    import random
    total = sum(s.dur for s in T)
    sr = 44100
    n = int(round(total * sr))
    buf = np.zeros(n, np.float32)

    # ---- নিচের স্তর: ড্রোন + হৃদস্পন্দন + ঝড়
    tt = np.arange(n) / sr
    drone = (0.030 * np.sin(2 * np.pi * 55 * tt) + 0.020 * np.sin(2 * np.pi * 82.5 * tt)
             + 0.012 * np.sin(2 * np.pi * 110 * tt))
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * tt - 1.2)
    buf += (drone * lfo).astype(np.float32)

    beat = 0.0
    acc = 0.0
    for s in T:
        lvl = 0.080 if s.name in ("jail", "crowd", "arrest", "file", "back", "silence",
                                  "reveal", "shave", "office", "sikdar1") else 0.040
        if s.name in ("wind", "black", "end"):
            lvl = 0.030
        i0, i1 = int(acc * sr), int((acc + s.dur) * sr)
        t_seg = tt[i0:i1] - acc
        per = 1.05 if s.name not in ("reveal", "back") else 0.78
        pulse = np.exp(-((t_seg % per) ** 2) / 0.0035)
        buf[i0:i1] += (pulse * lvl * np.sin(2 * np.pi * 58 * t_seg)).astype(np.float32)
        acc += s.dur

    # ---- বৃষ্টি/হাওয়া (হোয়াইট নয়েজ, ধীরে বাড়ে)
    rnd = np.random.default_rng(5)
    noise = rnd.normal(0, 1, n).astype(np.float32)
    k = np.ones(1200, np.float32) / 1200
    noise = np.convolve(noise, k, mode="same")
    sw = 0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * tt)
    buf += (noise * sw * 0.35).astype(np.float32)

    # ---- ভয়েস আলাদা বাফারে, স্তর আলাদা — ভয়েস এলে স্তর নেমে যায়
    dry = buf.copy()
    vo = np.zeros(n, np.float32)
    acc = 0.0
    for sc in T:
        if sc.vo:
            pv_ = voice_path(sc.vo)
            if pv_:
                a, _vsr = pcm(pv_, sr)
                i0 = int((acc + sc.vo_at) * sr)
                seg = a[:max(0, n - i0)]
                vo[i0:i0 + len(seg)] += seg * 0.95
        acc += sc.dur

    env = np.abs(vo)
    kk = max(1, int(sr * 0.22))
    env = np.convolve(env, np.ones(kk, np.float32) / kk, mode="same")
    ref = float(np.percentile(env[env > 1e-4], 92)) if np.any(env > 1e-4) else 1.0
    duck = np.clip(env / max(ref, 1e-4), 0, 1)
    bed = np.tanh(dry * 2.2) * 1.05 * (1.0 - 0.55 * duck)

    # ---- রাইজার (শেষ লাইনের আগে) + বুম (কালোতে কাট ও টাইটেল)
    acc = 0.0
    starts = {}
    for sc in T:
        starts[sc.name] = acc
        acc += sc.dur
    def riser(t0, t1, amp=0.055):
        i0, i1 = int(t0 * sr), int(t1 * sr)
        seg_t = tt[i0:i1] - t0
        L = max(1, i1 - i0)
        f = 120 + 320 * np.clip(seg_t / max(seg_t[-1], 1e-6), 0, 1) ** 2
        ph = 2 * np.pi * np.cumsum(f) / sr
        sw = np.clip(seg_t / max(seg_t[-1], 1e-6), 0, 1) ** 2.2
        bed[i0:i1] += (amp * sw * (0.6 * np.sin(ph) + 0.4 * np.sin(ph * 1.5))).astype(np.float32)
    def boom(t0, amp=0.45, dur=1.6):
        i0 = int(t0 * sr)
        m = min(n - i0, int(dur * sr))
        if m <= 0:
            return
        seg_t = tt[i0:i0 + m] - t0
        bed[i0:i0 + m] += (amp * np.exp(-seg_t * 2.6) * np.sin(2 * np.pi * 46 * seg_t)).astype(np.float32)
    riser(starts.get("silence", 90.0) - 4.4, starts.get("silence", 90.0) + 1.6)
    boom(starts.get("black", 100.0), 0.40)
    boom(starts.get("title", 102.0), 0.26, 2.2)

    buf = vo + bed
    peak = float(np.max(np.abs(buf))) or 1.0
    if peak > 0.98:
        buf = buf * (0.96 / peak)
    buf = np.clip(buf, -1.0, 1.0)
    st = np.stack([buf, buf], axis=1)
    pcm16 = (st * 32767).astype(np.int16)
    with wave.open(path, "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(sr)
        f.writeframes(pcm16.tobytes())
    return path


# ---------------------------------------------------------------------- main
def main():
    os.makedirs(BUILD, exist_ok=True)
    T = build_timeline()
    total = sum(s.dur for s in T)
    print("মোট দৈর্ঘ্য", total, "সেকেন্ড,", int(total * FPS), "ফ্রেম")
    if "--sheet" in sys.argv:
        from PIL import ImageDraw
        cols, rows = 4, 6
        tw, th = 270, 480
        sheet = Image.new("RGB", (cols * (tw + 6), rows * (th + 6)), (18, 18, 18))
        for i, s in enumerate(T):
            im = draw_scene(s, 0.55, s.dur * 0.55)
            sheet.paste(im.convert("RGB").resize((tw, th)),
                        ((i % cols) * (tw + 6) + 3, (i // cols) * (th + 6) + 3))
        sheet.save(os.path.join(BUILD, "film-sheet.png"))
        print("build/film-sheet.png")
        return

    prev = None
    if "--preview" in sys.argv:
        secs = float(sys.argv[sys.argv.index("--preview") + 1])
        seek = float(sys.argv[sys.argv.index("--seek") + 1]) if "--seek" in sys.argv else 0.0
        i0 = int(seek * FPS)
        nfr = int(secs * FPS)
        prev = os.path.join(BUILD, "preview-1080x1920.mp4")
        cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
               "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
               "-pix_fmt", "yuv420p", prev]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(i0, i0 + nfr):
            proc.stdin.write(frame(i, T).tobytes())
            if i % 60 == 0:
                print("  ", i, "/", nfr, flush=True)
        proc.stdin.close()
        proc.wait()
        aud = build_audio(T, os.path.join(BUILD, "mix_preview.wav"))
        pv2 = prev.replace(".mp4", "-snd.mp4")
        subprocess.run([SM.ffmpeg(), "-y", "-v", "error",
                        "-i", prev,
                        "-ss", str(seek), "-t", str(secs), "-i", aud,
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
                        "-movflags", "+faststart", pv2], check=True)
        print("→", pv2)
        return

    no_vo = "--novo" in sys.argv
    vid = os.path.join(BUILD, "video.mp4")
    cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
           "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", vid]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    nfr = int(total * FPS)
    for i in range(nfr):
        proc.stdin.write(frame(i, T, sub=not no_vo).tobytes())
        if i % 150 == 0:
            print("  ", i, "/", nfr, flush=True)
    proc.stdin.close()
    proc.wait()

    if no_vo:
        _silent_vo(T)
    aud = build_audio(T, os.path.join(BUILD, "mix.wav"))
    out = os.path.join(HERE, "salam-sir-flat-part1-1080x1920.mp4" if not no_vo
                       else "salam-sir-flat-part1-visualcut-1080x1920.mp4")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", vid, "-i", aud,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    print("→", out, os.path.getsize(out) // 1024, "KB")
    small = os.path.join(HERE, "salam-sir-flat-part1-720x1280.mp4" if not no_vo
                         else "salam-sir-flat-part1-visualcut-720x1280.mp4")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", out, "-vf",
                    "scale=720:1280", "-c:v", "libx264", "-preset", "slow",
                    "-crf", "25", "-maxrate", "3.2M", "-bufsize", "6M",
                    "-c:a", "aac", "-b:a", "160k", small], check=True)
    print("→", small, os.path.getsize(small) // 1024, "KB")


if __name__ == "__main__":
    main()
