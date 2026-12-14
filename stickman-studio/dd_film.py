"""dd_film.py — "What If: Doomsday-এর পর Avengers নিজেদের নাম ভুলে যেত?" (৪৫.০০ s)

    python3 dd_film.py            # ফ্রেম শিট (৮টি কী-মুহূর্ত)
    python3 dd_film.py render     # build/doomsday-if.mp4
    python3 dd_film.py render --fast   # ৫৪০×৯৬০ পাইপলাইন টেস্ট

টাইমলাইন অডিও থেকেই তৈরি: প্রতিটি ক্লিপের দৈর্ঘ্য মেপে শট বসে, শেষে পুরোটা
ঠিক DUR-এ স্কেল হয় (atempo একবার, গ্লোবাল)।
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import bntext as B
import cel
import dd_bg

HERE = os.path.dirname(os.path.abspath(__file__))
AST = os.path.join(HERE, "..", "assets", "doomsday")
BUILD = os.path.join(HERE, "build")
FPS = 24
SR = 48000
DUR = 45.00
NFR = int(round(DUR * FPS))

INK = (26, 22, 30)
NEON = (198, 120, 255)
GOLD = (255, 214, 92)

cel.CHAR.update({
    "tony": dict(skin=(236, 196, 164), hair=(44, 34, 38), shirt=(60, 64, 76),
                 pant=(50, 54, 64), shoe=(34, 32, 40), style="short",
                 beard=(44, 34, 38), core=(150, 220, 255)),
    "shuri": dict(skin=(198, 148, 116), hair=(38, 30, 36), shirt=(238, 236, 230),
                  pant=(48, 54, 68), shoe=(40, 38, 46), style="bun"),
    "rafiq": dict(skin=(194, 148, 114), hair=(96, 92, 88), shirt=(240, 234, 218),
                  pant=(88, 108, 92), shoe=(52, 44, 40), style="short",
                  beard=(96, 92, 88), scarf=(206, 92, 54)),
    "kid": dict(skin=(240, 206, 178), hair=(40, 32, 40), shirt=(224, 86, 72),
                pant=(62, 74, 100), shoe=(44, 40, 52), style="short"),
})

# ------------------------------------------------------------------ শট-প্ল্যান
# (ক্লিপ, লিড-ইন) — লিড হলো শব্দ শুরুর আগে নীরব অ্যাক্টিং
SHOTS = [
    dict(key="hook", vo=[("n1", 0.34)], tail=0.18),
    dict(key="street", vo=[("n2", 0.26)], tail=0.18),
    dict(key="room", vo=[("a1", 0.20), ("n3", 0.14)], tail=0.18),
    dict(key="ghat", vo=[("n4", 0.20), ("n5", 0.14), ("h1", 0.20)], tail=0.18),
    dict(key="lab", vo=[("n6", 0.20), ("n7", 0.14)], tail=0.18),
    dict(key="page", vo=[("n8", 0.20)], tail=0.16),
    dict(key="doors", vo=[], tail=1.55),
    dict(key="end", vo=[("n9", 0.26)], tail=0.18),
]


# ------------------------------------------------------------------ অডিও হেল্পার
def ff():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def wav_path(cid):
    return os.path.join(AST, "w", cid + ".wav")


def dur_of(path):
    with wave.open(path) as w:
        return w.getnframes() / w.getframerate()


def load(path, sr=SR):
    with wave.open(path) as w:
        n = w.getnframes()
        a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
        r = w.getframerate()
    if r != sr:
        m = int(len(a) * sr / r)
        a = np.interp(np.linspace(0, len(a) - 1, m), np.arange(len(a)), a).astype(np.float32)
    return a


def stretch(cid, tempo, out, src=None):
    """atempo দিয়ে দ্রুত/ধীর (পিচ বদলায় না)।"""
    src = src or wav_path(cid)
    if abs(tempo - 1.0) < 0.01:
        return src
    subprocess.run([ff(), "-y", "-v", "error", "-i", src, "-filter:a",
                    "atempo=%.4f" % tempo, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", out],
                   check=True)
    return out


def trim(a, sr=SR, thr=0.006, min_sil=0.11, keep=0.05):
    """ক্লিপের ভেতরের লম্বা নীরবতা ছোট করা (গতি না বাড়িয়ে সময় বাঁচে)।"""
    hop = int(0.01 * sr)
    n = len(a) // hop
    if n < 4:
        return a
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    on = rms > thr
    mask = np.ones(len(a), dtype=bool)
    i = 0
    while i < n:
        if not on[i]:
            j = i
            while j < n and not on[j]:
                j += 1
            if 0 < i and j < n and (j - i) * hop / sr > min_sil:
                cut = int((j - i) * hop - keep * sr)
                if cut > 0:
                    mask[i * hop:i * hop + cut] = False
            i = j
        else:
            i += 1
    return a[mask]


_TR = {}


def trimmed(cid):
    a = _TR.get(cid)
    if a is None:
        a = trim(load(wav_path(cid)))
        _TR[cid] = a
    return a


def segs(a, sr=SR):
    """সিলেবল/শব্দের সীমানা: RMS খুঁজে নীরব ফাঁক দিয়ে ভাগ।"""
    hop = int(0.010 * sr)
    n = len(a) // hop
    rms = np.array([np.sqrt(np.mean(a[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)],
                   dtype=np.float32)
    if rms.max() <= 0:
        return []
    thr = max(0.012, 0.10 * float(rms.max()))
    on = rms > thr
    out, i = [], 0
    while i < n:
        if on[i]:
            j = i
            gap = 0
            while j < n and (on[j] or gap < 4):      # ৪০ ms-এর কম ফাঁক জোড়া লাগে
                gap = 0 if on[j] else gap + 1
                j += 1
            s0, s1 = i * hop / sr, (j - gap) * hop / sr
            amp = float(rms[i:j].max())
            out.append((s0, s1, amp, float(np.mean(rms[i:j]))))
            i = j
        else:
            i += 1
    return out


# ------------------------------------------------------------------ টাইমলাইন
def build_timeline():
    nat, plan = 0.0, []
    for sh in SHOTS:
        t, evs = 0.0, []
        for cid, lead in sh["vo"]:
            t += lead
            evs.append((cid, t))
            t += len(trimmed(cid)) / SR
        d = t + sh["tail"]
        plan.append(dict(sh, start=nat, dur=d, events=evs))
        nat += d
    k = DUR / nat                                  # সব কিছু k-গুণ সময়ে
    for p in plan:
        p["v0"] = p["start"] * k
        p["vd"] = p["dur"] * k
        p["vev"] = [(cid, (p["start"] + at) * k) for cid, at in p["events"]]
    return plan, k


TIMELINE, K = build_timeline()
ATEMPO = 1.0 / K
for p in TIMELINE:
    p["v1"] = p["v0"] + p["vd"]


def shot_at(t):
    for p in TIMELINE:
        if p["v0"] <= t < p["v1"]:
            return p
    return TIMELINE[-1]


# লিপ-সিঙ্ক: প্রতি ক্লিপের স্ট্রেচড অডিও থেকে সিলেবল
MOUTH = {}


def prepare_audio():
    os.makedirs(os.path.join(BUILD, "tmp"), exist_ok=True)
    out = {}
    for p in TIMELINE:
        for cid, at in p["vev"]:
            if cid in out:
                continue
            a = trimmed(cid)
            if abs(ATEMPO - 1.0) < 0.01:
                b = a
            else:
                base = os.path.join(BUILD, "tmp", "t_" + cid + ".wav")
                with wave.open(base, "wb") as w:
                    w.setnchannels(1)
                    w.setsampwidth(2)
                    w.setframerate(SR)
                    w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
                sp = stretch(cid, ATEMPO, os.path.join(BUILD, "tmp", cid + ".wav"), src=base)
                b = load(sp)
            MOUTH[cid] = [(at + s0, at + s1, amp) for (s0, s1, amp, _m) in segs(b)]
            out[cid] = b
    return out


def mouth_at(cid, t):
    """(খোলা 0..1, শেপ) — ক্লিপের নির্দিষ্ট সময়ে।"""
    ss = MOUTH.get(cid) or []
    for i, (s0, s1, amp) in enumerate(ss):
        if s0 - 0.045 <= t <= s1 + 0.045:
            u = 0.0 if s1 <= s0 else (t - s0) / (s1 - s0)
            env = min(1.0, 0.35 + 1.9 * (u if u < 0.32 else (1.0 - u) / 0.68 * 0.32 / 0.68))
            op = min(1.0, 0.30 + 1.15 * amp) * (0.55 + 0.55 * min(1.0, env))
            shape = ("AA", "OO", "EE")[i % 3] if amp > 0.05 else "AA"
            return max(0.0, min(1.0, op)), shape
    return 0.0, "closed"


# ------------------------------------------------------------------ ছোট হেল্পার
def clamp(v, a=0.0, b=1.0):
    return a if v < a else (b if v > b else v)


def L2(t, t0, t1, a, b):
    if isinstance(a, (tuple, list)):
        return tuple(L2(t, t0, t1, a[i], b[i]) for i in range(len(a)))
    if t1 <= t0:
        return b if t >= t1 else a
    u = clamp((t - t0) / (t1 - t0))
    u = u * u * (3 - 2 * u)
    return a + (b - a) * u


def blink(t, seed=0, period=2.55, spread=0.55):
    """০..১ (১ = পুরো বন্ধ)।"""
    rng = np.random.default_rng(seed)
    tt = 0.0
    while tt < 60:
        tt += period + float(rng.uniform(-spread, spread))
        d = abs(t - tt)
        if d < 0.055:
            return 1.0
        if d < 0.13:
            return 1.0 - (d - 0.055) / 0.075
    return 0.0


def cam(im, zoom=1.0, cx=540, cy=960):
    if abs(zoom - 1.0) < 0.002:
        return im
    w, h = im.size
    nw, nh = int(w / zoom), int(h / zoom)
    box = (cx - nw // 2, cy - nh // 2, cx + nw // 2, cy + nh // 2)
    box = (max(0, box[0]), max(0, box[1]),
           min(w, box[0] + nw), min(h, box[1] + nh))
    return im.crop(box).resize((w, h), Image.LANCZOS)


def fade(im, a):
    if a <= 0.001:
        return im
    black = Image.new(im.mode, im.size, (0, 0, 0) if im.mode == "RGB" else (0, 0, 0, 255))
    return Image.blend(im, black, clamp(a))


_PC = {}


def plate(fn):
    nm = fn.__name__
    if nm not in _PC:
        _PC[nm] = fn().convert("RGBA")
    return _PC[nm].copy()


# ------------------------------------------------------------------ প্রপ
def notebook(im, pos, s=1.0, rot=0.0, open_=0.0, ink_dark=(58, 42, 32), lines=6):
    """হাতে ধরা খাতা (খোলা/বন্ধ)।"""
    x, y = pos
    w, h = 132 * s, 176 * s
    im2 = Image.new("RGBA", (int(w * 2.2), int(h * 1.5)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im2)
    if open_ > 0.35:
        # দুই পাতা
        d.polygon([(w * 0.06, h * 0.12), (w * 0.92, h * 0.02), (w * 0.92, h * 0.94),
                   (w * 0.06, h * 1.02)], fill=(246, 238, 214), outline=INK, width=6)
        d.polygon([(w * 1.02, h * 0.02), (w * 1.9, h * 0.12), (w * 1.9, h * 1.02),
                   (w * 1.02, h * 0.94)], fill=(238, 229, 204), outline=INK, width=6)
        for k in range(lines):
            yy = h * (0.20 + k * 0.115)
            d.line([(w * 0.16, yy), (w * 0.82, yy - 4 * s)], fill=(120, 112, 104), width=max(2, int(3 * s)))
            d.line([(w * 1.12, yy - 4 * s), (w * 1.80, yy)], fill=(120, 112, 104), width=max(2, int(3 * s)))
        d.line([(w, h * 0.02), (w, h * 0.96)], fill=(96, 84, 70), width=max(3, int(5 * s)))
    else:
        d.polygon([(w * 0.08, h * 0.06), (w * 1.84, h * 0.06), (w * 1.84, h * 1.02),
                   (w * 0.08, h * 1.02)], fill=(168, 112, 74), outline=INK, width=6)
        d.polygon([(w * 0.24, h * 0.06), (w * 1.84, h * 0.06), (w * 1.84, h * 1.02),
                   (w * 0.24, h * 1.02)], fill=(196, 140, 98), outline=INK, width=5)
        d.line([(w * 0.24, h * 0.06), (w * 0.24, h * 1.02)], fill=(120, 74, 48), width=max(3, int(6 * s)))
    if rot:
        im2 = im2.rotate(rot, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(im2, (int(x - im2.width / 2), int(y - im2.height / 2)))



def push(im, t, d, z1=1.06, cx=540, cy=1000):
    """শটজুড়ে খুব ধীরে push-in (ক্যামেরা-ব্লক ছাড়া)।"""
    z = 1.0 + (z1 - 1.0) * clamp(t / max(0.4, d))
    return cam(im, z, cx, cy)



# ------------------------------------------------------------------ অ্যাটমস্ফিয়ার
_VIG = [None]


def vignette(im, k=0.62):
    if _VIG[0] is None:
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).ellipse([-im.size[0] * 0.26, -im.size[1] * 0.16,
                                   im.size[0] * 1.26, im.size[1] * 1.16], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(140))
        _VIG[0] = m.point(lambda v: int((255 - v) * k))
    black = Image.new("RGB", im.size, (4, 3, 6))
    return Image.composite(black, im, _VIG[0])


_DUST = {}


def dust(im, t, n=46, seed=3, region=(0, 0, 1080, 1920), col=(255, 242, 214), alpha=90):
    rng = np.random.default_rng(seed)
    if seed not in _DUST:
        _DUST[seed] = [(float(rng.uniform(region[0], region[2])),
                        float(rng.uniform(region[1], region[3])),
                        float(rng.uniform(4, 26)), float(rng.uniform(0, 6.28)),
                        float(rng.uniform(2.0, 5.2)), float(rng.uniform(0.5, 1.0)))
                       for _ in range(n)]
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    h = region[3] - region[1]
    for (bx, by, sp, ph, sz, br) in _DUST[seed]:
        x = bx + math.sin(t * 0.42 + ph) * 26
        y = region[1] + ((by - region[1] - t * sp) % h)
        a = int(alpha * br * (0.45 + 0.55 * math.sin(t * 1.15 + ph) ** 2))
        d.ellipse([x - sz, y - sz, x + sz, y + sz], fill=col + (max(0, a),))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1.1)))
    return im


def ripples(im, t, y0=690, y1=1150, n=16):
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        y = y0 + (y1 - y0) * (i + 0.5) / n
        span = 150 + (i * 61) % 210
        x = ((t * (24 + i % 5 * 6) + i * 71) % (1140 + span)) - span
        a = 40 + 26 * (i % 3)
        d.line([(x, y), (x + span, y)], fill=(206, 232, 226, a), width=4)
        d.line([(x + span * 0.25, y + 5), (x + span * 0.7, y + 5)],
               fill=(232, 246, 240, a // 2), width=3)
    im.alpha_composite(layer)
    return im


def scan(im, t, box=(150, 330, 930, 870)):
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    x0, y0, x1, y1 = box
    yy = y0 + (t * 150) % (y1 - y0)
    d.rectangle([x0, yy - 26, x1, yy], fill=(120, 240, 250, 26))
    d.line([(x0, yy), (x1, yy)], fill=(150, 250, 255, 55), width=3)
    if math.sin(t * 3.4) > 0:
        d.rectangle([x1 - 60, y0 + 34, x1 - 30, y0 + 82], fill=(150, 250, 255, 180))
    im.alpha_composite(layer)
    return im


def clouds(im, t):
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, (y, w, hh, sp, a) in enumerate(((300, 620, 150, 9.0, 26), (170, 460, 110, 13.0, 20))):
        x = ((t * sp + i * 520) % (1080 + w)) - w
        d.ellipse([x, y, x + w, y + hh], fill=(255, 255, 255, a))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(26)))
    return im


# ------------------------------------------------------------------ শট ১: HOOK
def shot_hook(im, t, d):
    im = plate(dd_bg.bg_void)
    d2 = ImageDraw.Draw(im)
    # ০..০.৭s: কালো + নিয়ন টাইটেল
    if t < 0.85:
        a = clamp(t / 0.18) * clamp((0.85 - t) / 0.16)
        gl = B.render("WHAT IF...", 132, NEON, weight=800)
        halo = gl.filter(ImageFilter.GaussianBlur(26))
        im.alpha_composite(halo, (540 - halo.width // 2, 900 - halo.height // 2))
        im.alpha_composite(gl, (540 - gl.width // 2, 900 - gl.height // 2))
        if a < 1:
            im = fade(im.convert("RGB"), 1 - a).convert("RGBA")
        return im
    z = 1.34 + 0.26 * clamp((t - 0.7) / max(0.3, d - 0.7))
    im = cam(im, z, 540, 1600)
    dust(im, t, n=38, seed=1, region=(120, 900, 960, 1820), alpha=70)
    if t < 1.55:                                   # ব্যাজের ঝিলিক
        k = clamp((t - 1.05) / 0.5)
        if 0 < k < 1:
            d2 = ImageDraw.Draw(im)
            gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(gl).ellipse([330, 1400, 760, 1690], fill=(120, 126, 140, int(110 * math.sin(k * math.pi))))
            im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(30)))
    return im


def image_from(pil_rgb):
    return pil_rgb.convert("RGBA")


# ------------------------------------------------------------------ শট ২: STREET
def shot_street(im, t, d):
    im = plate(dd_bg.bg_street)
    kid = cel.CHAR["kid"]
    walk = clamp(t / 1.5)
    step_ph = math.sin(t * 7.2)
    cel.draw(im, kid, x=920, ground=1690, scale=0.70, head=1.26,
             sway=6 * math.sin(t * 1.6), tilt=0.10,
             eyes=1.15 * (1 - 0.9 * blink(t, 7, 2.2)), brow=-0.45,
             arm_l=(6, 10), arm_r=(24, -14), step=0.35 * step_ph)
    clouds(im, t)
    # টনি: হাঁটা → থামা → বুকে হাত
    walking = t < 1.7
    st = 0.55 * step_ph * (1 - clamp((t - 1.5) / 0.5)) if walking else 0.0
    head_up = L2(t, 1.9, 2.35, 0.0, 1.0) * (1 - L2(t, 3.6, 4.1, 0, 1))
    hold = L2(t, 2.2, 2.7, 0.0, 1.0)
    cel.draw(im, cel.CHAR["tony"], x=410, ground=1740, scale=1.16,
             sway=7 * math.sin(t * 1.35), tilt=-0.16 * head_up,
             eyes=0.92 - 0.25 * head_up + 0.0, brow=-0.15, head_drop=-3,
             arm_l=(6 + 4 * hold, 8), arm_r=tuple(L2(t, 2.1, 2.6, (8, 6), (134, -26))),
             step=st, turn=-0.25 * head_up, breath=0.5 + 0.5 * math.sin(t * 2.1))
    dust(im, t, n=22, seed=2, region=(60, 620, 1020, 1400), alpha=44)
    return push(im, t, d, 1.045, 540, 1080)


# ------------------------------------------------------------------ শট ৩: ROOM
def shot_room(im, t, d):
    im = plate(dd_bg.bg_room)
    up = L2(t, 0.35, 1.1, 0.0, 1.0)                 # আয়নার দিকে তাকানো
    hand = L2(t, 1.15, 1.75, 0.0, 1.0)
    m, shp = mouth_at("a1", t)
    m2, shp2 = mouth_at("n3", t)
    if m2 > m:
        m, shp = m2, shp2
    cel.draw(im, cel.CHAR["tony"], x=470, ground=1640, scale=1.34,
             sway=5 * math.sin(t * 1.2), tilt=0.10 * up, turn=0.55 * up,
             eyes=0.95 - 0.30 * up, brow=-0.30 + 0.45 * (1 - up),
             mouth=m, mshape=shp, head_drop=-4 * up,
             arm_l=(8, 10), arm_r=tuple(L2(t, 1.1, 1.8, (10, 8), (138, -18))) if hand < 1
             else (138 + 4 * math.sin(t * 1.8), -18),
             breath=0.5 + 0.5 * math.sin(t * 1.9))
    # আয়নায় প্রতিচ্ছবি আছে, কিন্তু মুখ নেই
    d2 = ImageDraw.Draw(im)
    if t > 0.6:
        a = clamp((t - 0.6) / 0.8)
        gref = Image.new("RGBA", im.size, (0, 0, 0, 0))
        rd = ImageDraw.Draw(gref)
        rd.ellipse([756, 470, 836, 560], fill=(120, 128, 136, int(210 * a)), outline=INK, width=5)
        rd.polygon([(742, 566), (850, 566), (866, 672), (726, 672)],
                   fill=(120, 128, 136, int(210 * a)), outline=INK, width=5)
        im.alpha_composite(gref)
    if t > 2.6:
        a = clamp((t - 2.6) / 0.5)
        gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(gl).rectangle([668, 328, 912, 672], fill=(255, 255, 255, int(70 * a)))
        im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(22)))
        d2 = ImageDraw.Draw(im)
        B.draw(im, (790, 706), "?", 92, (255, 255, 255), weight=800, anchor="ma")
    dust(im, t, n=30, seed=4, region=(140, 300, 620, 1350), alpha=54)
    return push(im, t, d, 1.05, 540, 950)


# ------------------------------------------------------------------ শট ৪: GHAT
def shot_ghat(im, t, d):
    im = plate(dd_bg.bg_ghat)
    ripples(im, t)
    d2 = ImageDraw.Draw(im)
    # স্মৃতির হিরো (স্বচ্ছ সাদা ফিগার) নৌকায়
    gm, gs = mouth_at("h1", t)
    if t > 4.6:
        a = clamp((t - 4.6) / 0.6) * (0.55 + 0.25 * math.sin(t * 2.4))
        ghost = Image.new("RGBA", im.size, (0, 0, 0, 0))
        cel.draw(ghost, dict(skin=(238, 244, 246), hair=(232, 238, 240), shirt=(226, 236, 240),
                             pant=(214, 226, 232), shoe=(206, 220, 226), style="short"),
                 x=232, ground=1516, scale=0.88, head=1.0, breath=0.5 + 0.5 * math.sin(t * 1.6),
                 eyes=1.0, mouth=gm, mshape=gs, arm_l=(18, 26), arm_r=(-14, 20))
        r, g, b, al = ghost.split()
        ghost.putalpha(al.point(lambda v: int(v * a * 0.52)))
        im.alpha_composite(ghost.filter(ImageFilter.GaussianBlur(7)))
        im.alpha_composite(ghost)
        d2 = ImageDraw.Draw(im)
    m, shp = mouth_at("n4", t)
    m5, shp5 = mouth_at("n5", t)
    if m5 > m:
        m, shp = m5, shp5
    look_up = L2(t, 4.4, 5.0, 0, 1)
    page = L2(t, 1.5, 2.2, 0, 1)
    cel.draw(im, cel.CHAR["rafiq"], x=740, ground=1700, scale=1.32,
             sway=6 * math.sin(t * 1.1), tilt=-0.12 * look_up, turn=-0.45 * look_up,
             eyes=0.95 - 0.15 * look_up, brow=0.25 - 0.35 * look_up,
             mouth=m, mshape=shp, breath=0.5 + 0.5 * math.sin(t * 1.7),
             arm_l=(26, 52), arm_r=(-18, 62))
    wl = cel.LAST.get("wr_l", (600, 1200))
    notebook(im, (wl[0] - 14, wl[1] + 20), s=0.62, rot=-12, open_=page)
    dust(im, t, n=26, seed=6, region=(80, 520, 1000, 1500), alpha=40)
    return push(im, t, d, 1.075, 520, 1020)


# ------------------------------------------------------------------ শট ৫: LAB
def shot_lab(im, t, d):
    im = plate(dd_bg.bg_lab)
    scan(im, t)
    m, shp = mouth_at("n6", t)
    m7, shp7 = mouth_at("n7", t)
    if m7 > m:
        m, shp = m7, shp7
    point = L2(t, 0.9, 1.5, 0, 1) * (1 - L2(t, 3.4, 3.9, 0, 1))
    turn = L2(t, 3.5, 4.0, 0, 1)                    # ক্যামেরার দিকে ঘোরা
    cel.draw(im, cel.CHAR["shuri"], x=430, ground=1740, scale=1.26,
             sway=5 * math.sin(t * 1.25), tilt=0.08 * turn, turn=0.55 * turn - 0.25 * point,
             eyes=1.0 - 0.1 * point, brow=0.15 + 0.35 * point,
             mouth=m, mshape=shp, breath=0.5 + 0.5 * math.sin(t * 1.9),
             arm_l=(12, 16), arm_r=tuple(L2(t, 0.8, 1.5, (10, 8), (146, -18))))
    dust(im, t, n=24, seed=8, region=(60, 500, 1020, 1500), alpha=34, col=(180, 240, 255))
    return push(im, t, d, 1.06, 520, 940)


# ------------------------------------------------------------------ শট ৬: PAGE
def shot_page(im, t, d):
    im = plate(dd_bg.bg_page)
    z = 1.0 + 0.10 * clamp(t / max(0.4, d))
    im = cam(im, z, 540, 1330)
    # শেষ লাইন — বাংলা কালিতে, দুই ধাপে
    a1 = clamp((t - 0.35) / 0.35)
    a2 = clamp((t - 1.15) / 0.35)
    if a1 > 0:
        # হাতের লেখার উপরে পরিষ্কার পাতার জায়গা
        d2 = ImageDraw.Draw(im)
        d2.rectangle([8, 1108, 1014, 1790], fill=(236, 228, 206), outline=None)
        txt = B.render("THOR, আমার নৌকায় তুমি আবার আসবে —", 50, (44, 38, 46), weight=800).copy()
        if a1 < 1:
            txt.putalpha(txt.split()[3].point(lambda v: int(v * a1)))
        im.alpha_composite(txt, (124, 1122))
    if a2 > 0:
        txt2 = B.render("এটা আমি বিশ্বাস করি।", 62, (152, 42, 40), weight=800).copy()
        if a2 < 1:
            txt2.putalpha(txt2.split()[3].point(lambda v: int(v * a2)))
        im.alpha_composite(txt2, (150, 1222))
        d2 = ImageDraw.Draw(im)
        d2.line([(150, 1330), (150 + int(min(1.0, a2) * 620), 1330)], fill=(152, 42, 40), width=9)
    return im


# ------------------------------------------------------------------ শট ৭: DOORS
def shot_doors(im, t, d):
    im = plate(dd_bg.bg_doors)
    open_ = clamp(t / max(0.6, d * 0.8))
    if open_ > 0:
        gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(gl).polygon([(330, 1480), (330, 560), (540, 380), (750, 560), (750, 1480)],
                                   fill=(255, 250, 226, int(60 + 150 * open_)))
        im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(40)))
        halo = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(halo).ellipse([120, 260, 960, 1600], fill=(240, 220, 180, int(46 * open_)))
        im.alpha_composite(halo.filter(ImageFilter.GaussianBlur(90)))
    dust(im, t, n=34, seed=9, region=(120, 400, 960, 1600), alpha=80, col=(255, 246, 220))
    z = 1.0 + 0.11 * open_
    return cam(im, z, 540, 1080)


# ------------------------------------------------------------------ শট ৮: END
def shot_end(im, t, d):
    im = dd_bg.end_card(["তুমি হলে কার নাম", "খাতায় লিখে রাখতে?"]).convert("RGBA")
    a = clamp(t / 0.35)
    if a < 1:
        im = fade(im, 1 - a)
    # হাতে লেখা একটা নাম জ্বলজ্বল করে (CN টিপ)
    return im


SHOT_FN = dict(hook=shot_hook, street=shot_street, room=shot_room, ghat=shot_ghat,
               lab=shot_lab, page=shot_page, doors=shot_doors, end=shot_end)


# ------------------------------------------------------------------ ফ্রেম
def frame(t):
    p = shot_at(t)
    tl = t - p["v0"]
    im = SHOT_FN[p["key"]](None, tl, p["vd"])
    a = 0.0
    if tl < 0.12 and p["key"] not in ("hook", "end"):
        a = 1 - tl / 0.12
    if p["key"] == "end" and t > DUR - 0.4:
        a = clamp((t - (DUR - 0.4)) / 0.4) * 0.55
    im = fade(im.convert("RGB"), a)
    # দরজা খোলার মুহূর্তে ৩ ফ্রেমের সাদা ঝলক
    if p["key"] == "doors" and 0.04 < tl < 0.04 + 3 / FPS:
        k = 1 - (tl - 0.04) / (3 / FPS)
        im = Image.blend(im, Image.new("RGB", im.size, (255, 248, 226)), 0.45 * k)
    return vignette(im)


# ------------------------------------------------------------------ অডিও

def reverb(a, sr=SR, wet=0.16, decay=0.55):
    """হালকা ঘর-রিভার্ব (FFT কনভোলিউশন, কৃত্রিম IR)।"""
    rng = np.random.default_rng(9)
    n_ir = int(decay * sr)
    ir = (rng.standard_normal(n_ir).astype(np.float32)
          * np.exp(-np.arange(n_ir) / (0.20 * sr)))
    ir[:int(0.012 * sr)] = 0.0
    ir /= (np.abs(ir).sum() or 1.0)
    N = 1 << (len(a) + n_ir - 1).bit_length()
    rev = np.fft.irfft(np.fft.rfft(a, N) * np.fft.rfft(ir, N), N)[:len(a)].astype(np.float32)
    pk = float(np.abs(rev).max()) or 1.0
    rev = rev / pk * (float(np.abs(a).max()) or 1.0)
    return a + rev * wet


def build_audio():
    n = int(DUR * SR)
    vo = np.zeros(n, dtype=np.float32)
    durs = prepare_audio()
    for p in TIMELINE:
        for cid, at in p["vev"]:
            a = durs[cid]
            i = int(at * SR)
            m = min(len(a), n - i)
            if m > 0:
                vo[i:i + m] += a[:m] * 0.95
    vo = reverb(vo)                                # ভয়েসে হালকা রুম
    t = np.arange(n) / SR

    # ---- BGM: নিচু ড্রোন + ধীর নোট (কণ্ঠের নিচে)
    drone = (0.055 * np.sin(2 * np.pi * 55 * t) + 0.045 * np.sin(2 * np.pi * 82.4 * t)
             + 0.03 * np.sin(2 * np.pi * 110.3 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t)))
    drone *= 0.55 + 0.45 * np.clip(np.sin(2 * np.pi * 0.05 * t), 0, 1)
    music = drone.astype(np.float32)
    rng = np.random.default_rng(11)
    scale = [261.6, 311.1, 349.2, 392.0, 466.2, 523.3]
    for at in [0.9, 3.4, 6.2, 9.4, 12.6, 15.2, 18.6, 21.8, 25.0, 28.4, 31.2, 34.0, 37.2, 40.4, 43.0]:
        f = float(rng.choice(scale))
        ln = int(2.2 * SR)
        xx = np.arange(ln) / SR
        note = (np.sin(2 * np.pi * f * xx) * np.exp(-xx * 1.6)
                + 0.4 * np.sin(2 * np.pi * f * 2 * xx) * np.exp(-xx * 2.6))
        note = (note * 0.045).astype(np.float32)
        i = int(at * SR)
        m = min(ln, n - i)
        music[i:i + m] += note[:m]

    # ---- SFX
    sfx = np.zeros(n, dtype=np.float32)

    def put(sig, at, gain=1.0):
        i = int(at * SR)
        m = min(len(sig), n - i)
        if m > 0:
            sfx[i:i + m] += sig[:m] * gain

    def noise(ln):
        return rng.standard_normal(ln).astype(np.float32)

    # ব্যাজের কাঁচ-ঠোকা
    ln = int(0.7 * SR)
    xx = np.arange(ln) / SR
    clink = (np.sin(2 * np.pi * 2100 * xx) * np.exp(-xx * 13)
             + 0.6 * np.sin(2 * np.pi * 3140 * xx) * np.exp(-xx * 18))
    put(clink.astype(np.float32), 1.05, 0.20)
    # জানালার/st শব্দ: রাস্তার অ্যাম্বিয়েন্স
    put(noise(int(7.0 * SR)) * 0.05, 4.6, 0.5)
    # পায়ের শব্দ
    for i in range(6):
        ln = int(0.16 * SR)
        xx = np.arange(ln) / SR
        thud = (np.sin(2 * np.pi * 92 * xx) * np.exp(-xx * 26) * 0.5
                + noise(ln) * np.exp(-xx * 40) * 0.18)
        put(thud.astype(np.float32), 5.0 + i * 0.42, 0.5)
    # ঘরের নীরবতা + ঘড়ির টিক
    for i in range(9):
        ln = int(0.05 * SR)
        xx = np.arange(ln) / SR
        put((noise(ln) * np.exp(-xx * 90) * 0.5).astype(np.float32), 12.4 + i * 0.62, 0.22)
    # নদীর জল
    ln = int(11.0 * SR)
    water = noise(ln)
    k = np.hanning(600)
    water = np.convolve(water, k / k.sum(), mode="same")
    put(water.astype(np.float32) * 0.6, 19.4, 0.28)
    put((np.sin(2 * np.pi * 180 * np.arange(int(0.9 * SR)) / SR)
         * np.exp(-np.arange(int(0.9 * SR)) / SR * 3) * 0.10).astype(np.float32), 22.9, 0.5)  # নৌকার ক্যাঁচ
    # ল্যাবের বিপ
    for i in range(5):
        ln = int(0.09 * SR)
        xx = np.arange(ln) / SR
        put((np.sin(2 * np.pi * (1200 + i * 90) * xx) * np.exp(-xx * 24) * 0.5).astype(np.float32),
            28.0 + i * 0.44, 0.30)
    # পাতা ওল্টানো
    ln = int(0.45 * SR)
    xx = np.arange(ln) / SR
    put((noise(ln) * np.exp(-xx * 7) * 0.35).astype(np.float32), 34.3, 0.8)
    # দরজার ক্যাঁচ + গভীর ধাক্কা
    ln = int(1.1 * SR)
    xx = np.arange(ln) / SR
    creak = np.sin(2 * np.pi * (210 - 120 * xx) * xx) * 0.18 * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * xx))
    put(creak.astype(np.float32), 37.8, 0.9)
    for at in (38.1, 43.6):
        ln = int(1.5 * SR)
        xx = np.arange(ln) / SR
        boom = (np.sin(2 * np.pi * 52 * xx) * np.exp(-xx * 2.6) * 0.55).astype(np.float32)
        put(boom, at, 1.0)

    # ---- রাইজার + সাব-ড্রপ (দরজা খোলার মুহূর্তে)
    door_v0 = [p["v0"] for p in TIMELINE if p["key"] == "doors"][0]
    ln = int(1.55 * SR)
    xx = np.arange(ln) / SR
    riser = (noise(ln) * (xx / 1.55) ** 2.4 * 0.30).astype(np.float32)
    put(riser, door_v0 - 1.45, 0.9)
    ln = int(2.2 * SR)
    xx = np.arange(ln) / SR
    drop = (np.sin(2 * np.pi * (74 * np.exp(-xx * 1.1)) * xx) * np.exp(-xx * 1.6) * 0.6)
    put(drop.astype(np.float32), door_v0, 1.0)

    mix = vo * 1.0 + music * 0.5 + sfx * 0.62
    # নরম কম্প্রেশন
    mix = np.tanh(mix * 1.15) * 0.92
    peak = float(np.abs(mix).max()) or 1.0
    mix = mix / peak * 0.92
    p = os.path.join(BUILD, "doomsday.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ------------------------------------------------------------------ রেন্ডার
def render(fast=False):
    os.makedirs(BUILD, exist_ok=True)
    w, h = (540, 960) if fast else (1080, 1920)
    wav = build_audio()
    vid = os.path.join(BUILD, "_dd-v.mp4")
    cmd = [ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
           "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "21" if fast else "19", "-pix_fmt", "yuv420p", "-g", "48", vid]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(NFR):
        im = frame(f / FPS)
        if (w, h) != (1080, 1920):
            im = im.resize((w, h), Image.LANCZOS)
        pr.stdin.write(im.tobytes())
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "dd-fast.mp4" if fast else "doomsday-if.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    info = subprocess.run([ff(), "-i", out], capture_output=True, text=True).stderr
    print("rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")
    print("\n".join(l.strip() for l in info.splitlines() if "Stream" in l or "Duration" in l))


def sheet():
    keys = ["hook", "street", "room", "ghat", "lab", "page", "doors", "end"]
    picks = []
    for p in TIMELINE:
        f = p["v0"] + p["vd"] * 0.55
        picks.append((p["key"], f))
    cols, tw, th = 4, 270, 480
    sh = Image.new("RGB", (cols * tw, 2 * th), (255, 255, 255))
    for i, (k, t) in enumerate(picks):
        sh.paste(frame(t).resize((tw, th), Image.LANCZOS), ((i % cols) * tw, (i // cols) * th))
    p = os.path.join(BUILD, "dd-sheet-frames.png")
    sh.save(p)
    print("sheet", p, "atempo=%.3f k=%.3f" % (ATEMPO, K))
    for pp in TIMELINE:
        print("  %-7s %6.2f → %6.2f  (%.2fs)" % (pp["key"], pp["v0"], pp["v1"], pp["vd"]))


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "render":
        render(fast="--fast" in sys.argv)
    else:
        sheet()
