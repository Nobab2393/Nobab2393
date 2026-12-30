"""'সালাম, স্যার' — পার্ট ১ · পুতুল সংস্করণ (১০৮০×১৯২০, ২৪ fps, ২:০০)।

    python3 film.py                # পুরো ফিল্ম
    python3 film.py --sheet        # প্রতি দৃশ্যের একটা ফ্রেম → build/stills.png
    python3 film.py --preview 12   # প্রথম ১২ সেকেন্ড

ক্যামেরা ভেক্টর-স্কেলে (zoom/pan), চরিত্র `puppet/rig.py`-এর কাটআউট পুতুল,
লিপ-সিঙ্ক VO-র RMS এনভেলোপ থেকে, সাবটাইটেল btext (HarfBuzz) দিয়ে।
"""

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "puppet"))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-01"))

import stage as SG          # noqa: E402
import shots as SH          # noqa: E402
import make as SM           # noqa: E402
from btext import B         # noqa: E402

W, H, FPS = 1080, 1920, 24
AUD = os.path.join(HERE, "audio")
FLAT_AUD = os.path.join(HERE, "..", "flat", "audio")
BUILD = os.path.join(HERE, "build")
os.makedirs(BUILD, exist_ok=True)

# ---------------------------------------------------------------- VO (স্ক্রিপ্টের লাইন)
VO = {
    "v1_hook": ["প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।",
                "যে আমার বাবার পুরো জীবনটা কেড়ে নিয়েছে।"],
    "v2_baba": ["আমার বাবা ছিলেন সৎ হিসাবরক্ষক।",
                "একটা ভবন ধসে পড়ল, আর দোষ পড়ল বাবার সইয়ে।"],
    "v3_jail": ["জেলের দরজা বন্ধ হওয়ার আগে বাবা শুধু বলেছিলেন,",
                "“আরিফ, ওই সই আমার ছিল না।”",
                "সেই দরজা আর কোনোদিন খোলেনি।"],
    "v4_eight": ["আট বছর লেগেছে।", "নাম বদলেছি, চেহারা বদলেছি, এমনকি হাঁটার ধরনও।"],
    "v5_recorder": ["ও আমাকে ড্রাইভার ভাবে।",
                    "জানে না, ওর প্রতিটা গোপন কথা আমার গাড়ির ড্যাশবোর্ডে জমা হচ্ছে।"],
    "v7_note": ["সইটা নকল করা হয়েছিল। আমি জানতাম।",
                "কিন্তু নিচের এই হাতের লেখাটা… আমি চিনি।",
                "কারণ এই হাতেই আমি বড় হয়েছি।"],
    "v9_end": ["আমি ভেবেছিলাম আমি ওকে ধরতে এসেছি।",
               "আসলে ও-ই আট বছর ধরে আমার জন্য অপেক্ষা করছিল।"],
    "sik_a": ["“কবির, তুই খাঁটি লোক। তোকে ছাড়া আমার চলেই না।”"],
    "sik_b": ["“কবির না… আরিফ।",
              "তোর বাবার মতোই, নিজের লোককেই চিনতে ভুল করিস।”"],
}
FALLBACK = dict(v1_hook=5.75, v2_baba=6.71, v3_jail=7.67, v4_eight=5.75,
                v5_recorder=6.07, v7_note=8.31, v9_end=6.39, sik_a=4.1, sik_b=5.3)


def voice_path(k):
    for base in (AUD, FLAT_AUD):
        for ext in (".mp3", ".wav"):
            p = os.path.join(base, k + ext)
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
        _ENV[k] = dict(dur=FALLBACK.get(k, 4.0), env=None)
        return _ENV[k]["dur"]
    a, sr = pcm(p)
    dur = len(a) / sr
    hop = sr // FPS
    env = []
    for i in range(int(dur * FPS) + 1):
        seg = a[i * hop:(i + 1) * hop]
        r = float(np.sqrt((seg ** 2).mean())) if len(seg) else 0.0
        env.append(min(1.0, r / 0.075))
    _ENV[k] = dict(dur=dur, env=env)
    return dur


def mouth_at(k, t_local):
    if not k:
        return 0.0
    vo_len(k)
    e = _ENV.get(k, {})
    a = e.get("env")
    if not a:
        return 0.0
    i = int(round(t_local * FPS))
    if i < 0 or i >= len(a):
        return 0.0
    v = (a[max(0, i - 1)] + a[i] * 2 + a[min(len(a) - 1, i + 1)]) / 4.0
    return max(0.0, min(1.0, (v - 0.06) / 0.75))


# ---------------------------------------------------------------- টাইমলাইন
class S:
    def __init__(self, name, dur, draw, cam, vo=None, vo_at=0.6, xf=0.45, subs=None):
        self.name, self.dur, self.draw, self.cam = name, dur, draw, cam
        self.vo, self.vo_at, self.xf = vo, vo_at, xf
        self.subs = subs if subs is not None else (VO.get(vo) or [])


def cam_lerp(z0, z1, fx0, fx1, fy0, fy1, u):
    k = u * u * (3 - 2 * u)          # ease-in-out
    return (z0 + (z1 - z0) * k, fx0 + (fx1 - fx0) * k, fy0 + (fy1 - fy0) * k)


def build_timeline():
    return [
        S("wind", 3.0, SH.d_wind, (1.06, 1.16, 0.5, 0.5, 0.52, 0.46), xf=0.0),
        S("mirror", 8.2, SH.d_mirror, (1.10, 1.42, 0.5, 0.5, 0.26, 0.22), "v1_hook", 0.75),
        S("title", 2.4, SH.d_title, (1.0, 1.02, 0.5, 0.5, 0.9, 0.9), xf=0.5),
        S("tv", 8.2, SH.d_tv, (1.06, 1.26, 0.52, 0.5, 0.52, 0.44), "v2_baba", 0.55),
        S("arrest", 6.4, SH.d_arrest, (1.10, 1.30, 0.46, 0.5, 0.58, 0.52)),
        S("jail", 9.6, SH.d_jail, (1.00, 1.30, 0.5, 0.5, 0.62, 0.50), "v3_jail", 0.65),
        S("shave", 7.6, SH.d_shave, (1.04, 1.20, 0.5, 0.5, 0.5, 0.44), "v4_eight", 0.65),
        S("idcard", 4.0, SH.d_idcard, (1.05, 1.14, 0.5, 0.5, 0.48, 0.48)),
        S("office", 8.0, SH.d_office, (1.04, 1.20, 0.5, 0.46, 0.52, 0.46), "sik_a", 1.0),
        S("dash", 7.4, SH.d_dash, (1.14, 1.34, 0.5, 0.5, 0.60, 0.56), "v5_recorder", 0.60),
        S("file", 10.0, SH.d_file, (1.02, 1.18, 0.5, 0.46, 0.58, 0.52), "v7_note", 0.75),
        S("note", 5.2, SH.d_note, (1.22, 1.52, 0.5, 0.5, 0.52, 0.46)),
        S("phone", 5.6, SH.d_phone, (1.10, 1.24, 0.5, 0.5, 0.48, 0.44)),
        S("back", 8.0, SH.d_back, (1.06, 1.26, 0.5, 0.5, 0.56, 0.50), "sik_b", 1.1),
        S("silence", 3.0, SH.d_silence, (1.04, 1.22, 0.5, 0.5, 0.44, 0.40), xf=0.3),
        S("reveal", 9.0, SH.d_reveal, (1.14, 1.46, 0.5, 0.5, 0.5, 0.44), "v9_end", 0.75),
        S("black", 1.6, SH.d_black, (1.0, 1.04, 0.5, 0.5, 0.5, 0.5), xf=0.35),
        S("next", 5.0, SH.d_next, (1.0, 1.05, 0.5, 0.5, 0.5, 0.5), xf=0.4),
        S("end", 5.4, SH.d_end, (1.0, 1.02, 0.5, 0.5, 0.5, 0.5), xf=0.5),
    ]


# ---------------------------------------------------------------- সাবটাইটেল
_CACHE_SUB = {}


def sub_img(text, size=40, maxw=940):
    key = (text, size)
    if key in _CACHE_SUB:
        return _CACHE_SUB[key]
    words, lines, cur = text.split(" "), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if B().width(t, size) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    ims = [B().image(l, size, (246, 243, 236, 255)) for l in lines]
    tw = max(i.width for i in ims)
    th = sum(i.height for i in ims) + 8 * (len(ims) - 1)
    out = Image.new("RGBA", (tw + 6, th + 4), (0, 0, 0, 0))
    y = 0
    for i in ims:
        out.alpha_composite(i, ((tw - i.width) // 2, y))
        y += i.height + 8
    _CACHE_SUB[key] = out
    return out


def sub_plan(scene):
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


def draw_subs(im, scene, t_local):
    txt = None
    for a, b, c in sub_plan(scene):
        if a - 0.04 <= t_local < b + 0.12:
            txt = c
            break
    if not txt:
        return
    s = sub_img(txt)
    x = (W - s.width) // 2
    y = 1600 - s.height
    band = Image.new("RGBA", (W, s.height + 54), (8, 9, 13, 175))
    im.alpha_composite(band, (0, y - 27))
    im.alpha_composite(s, (x, y))


# ---------------------------------------------------------------- রেন্ডার
_VIG = {}


def _vig(size):
    if size not in _VIG:
        lay = Image.new("RGBA", size, (0, 0, 0, 0))
        _VIG[size] = SG.vignette(lay, strength=62)
    return _VIG[size]


def scene_at(T, t):
    acc = 0.0
    for i, s in enumerate(T):
        if t < acc + s.dur - 1e-9:
            return i, s, t - acc
        acc += s.dur
    return len(T) - 1, T[-1], T[-1].dur - 1e-6


def draw_scene(s, u, t_local):
    z, fx, fy = cam_lerp(*s.cam, u)
    im = Image.new("RGBA", (W, H), (6, 6, 9, 255))
    c = SG.Ctx(im, zoom=z, fx=fx, fy=fy)
    st = dict(t=t_local, dur=s.dur, u=u)
    if s.vo:
        st["sik_mouth"] = mouth_at(s.vo, t_local - s.vo_at) if s.vo.startswith("sik") else 0.0
    out = s.draw(c, u, st) or c.im
    if out is not c.im:
        out = Image.new("RGBA", (W, H)) if out is None else out
    im = out if isinstance(out, Image.Image) else c.im
    im.alpha_composite(_vig((W, H)))
    return im


def frame(i, T, sub=True):
    t = i / FPS
    k, s, tl = scene_at(T, t)
    u = min(1.0, tl / s.dur)
    im = draw_scene(s, u, tl)
    if k > 0 and s.xf > 0 and tl < s.xf:
        p = T[k - 1]
        prev = draw_scene(p, 1.0, p.dur - 1e-6)
        im = Image.blend(prev, im, tl / s.xf)
    if sub:
        draw_subs(im, s, tl)
    t_tot = sum(x.dur for x in T)
    fade = 1.0
    if t < 0.6:
        fade = t / 0.6
    if t > t_tot - 1.4:
        fade = max(0.0, (t_tot - t) / 1.4)
    if fade < 1.0:
        im = Image.blend(Image.new("RGBA", im.size, (0, 0, 0, 255)), im, fade)
    out = im.convert("RGB")
    return SG.grain(out.convert("RGBA"), seed=i, amount=7).convert("RGB")


# -------------------------------------------------------------------- অডিও
def build_audio(T, path):
    sr = 44100
    total = sum(s.dur for s in T)
    n = int(round(total * sr))
    buf = np.zeros(n, np.float32)
    tt = np.arange(n) / sr

    # ---- নিচের স্তর: ড্রোন
    drone = (0.032 * np.sin(2 * np.pi * 46 * tt) + 0.020 * np.sin(2 * np.pi * 69 * tt)
             + 0.010 * np.sin(2 * np.pi * 92 * tt))
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.06 * tt - 1.2)
    buf += (drone * lfo).astype(np.float32)

    starts, acc = {}, 0.0
    for sc in T:
        starts[sc.name] = acc
        acc += sc.dur

    # ---- হৃদস্পন্দন (দৃশ্য-ভেদে গতি)
    for sc in T:
        per = {"reveal": 0.72, "back": 0.76, "silence": 0.62}.get(sc.name, 1.02)
        lvl = {"wind": 0.030, "end": 0.024, "next": 0.024}.get(sc.name, 0.056)
        i0, i1 = int(starts[sc.name] * sr), int((starts[sc.name] + sc.dur) * sr)
        seg_t = tt[i0:i1] - starts[sc.name]
        pulse = np.exp(-((seg_t % per) ** 2) / 0.0030)
        buf[i0:i1] += (pulse * lvl * np.sin(2 * np.pi * 54 * seg_t)).astype(np.float32)

    # ---- গাড়ির ইঞ্জিন (হুক)
    for nm in ("wind", "mirror", "dash", "file", "back"):
        i0 = int(starts[nm] * sr)
        i1 = int((starts[nm] + (T[0].dur if nm == "wind" else 8.0)) * sr)
        i1 = min(i1, n)
        seg_t = tt[i0:i1]
        eng = 0.020 * np.sin(2 * np.pi * 42 * seg_t) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * seg_t))
        buf[i0:i1] += eng.astype(np.float32)

    # ---- বৃষ্টি/হাওয়া
    rnd = np.random.default_rng(7)
    noise = rnd.normal(0, 1, n).astype(np.float32)
    kk = 900                                  # box filter — cumsum দিয়ে O(n)
    cs = np.cumsum(np.concatenate([np.zeros(kk, np.float32), noise]))
    noise = ((cs[kk:] - cs[:-kk]) / kk).astype(np.float32)[:n]
    buf += (noise * (0.34 + 0.18 * np.sin(2 * np.pi * 0.04 * tt))).astype(np.float32)

    # ---- ওয়ান-শট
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
        env = np.exp(-np.linspace(0, 5, L)).astype(np.float32)
        buf[a0:a1] += seg * env * amp

    if "arrest" in starts:                       # ক্যামেরার ফ্ল্যাশ
        t0 = starts["arrest"]
        for i in range(5):
            burst(t0 + 0.35 + i * 1.15, 0.09, 0.085, 1600, 6000)
    if "file" in starts:                         # ব্যাগের জিপ
        burst(starts["file"] + 0.45, 0.30, 0.075, 900, 4200)
    if "office" in starts:                       # ঘড়ির টিক
        t0 = starts["office"]
        for i in range(int(7.6)):
            burst(t0 + 0.25 + i * 1.0, 0.035, 0.05, 2200, 7000)
    if "phone" in starts:                        # রিংটোন
        t0, dur = starts["phone"], 5.4
        seg_t = np.arange(int(dur * sr)) / sr
        ring = (np.sin(2 * np.pi * 660 * seg_t) + 0.6 * np.sin(2 * np.pi * 990 * seg_t))
        gate = (np.sin(2 * np.pi * 1.1 * seg_t) > 0.2).astype(np.float32)
        i0 = int(t0 * sr)
        i1 = min(n, i0 + len(seg_t))
        buf[i0:i1] += (ring * gate * 0.045).astype(np.float32)[:i1 - i0]

    # ---- ভয়েস আলাদা বাফারে (ডাকিং)
    dry = buf.copy()
    vo = np.zeros(n, np.float32)
    for sc in T:
        if sc.vo:
            p = voice_path(sc.vo)
            if p:
                a, _ = pcm(p, sr)
                i0 = int((starts[sc.name] + sc.vo_at) * sr)
                seg = a[:max(0, n - i0)]
                vo[i0:i0 + len(seg)] += seg * 1.0
    env = np.abs(vo)
    kk2 = max(1, int(sr * 0.20))
    cs2 = np.cumsum(np.concatenate([np.zeros(kk2, np.float32), env]))
    env = ((cs2[kk2:] - cs2[:-kk2]) / kk2).astype(np.float32)[:n]
    ref = float(np.percentile(env[env > 1e-4], 92)) if np.any(env > 1e-4) else 1.0
    duck = np.clip(env / max(ref, 1e-4), 0, 1)
    bed = np.tanh(dry * 2.1) * 1.05 * (1.0 - 0.60 * duck)

    # ---- রাইজার + বুম
    def riser(t0, t1, amp=0.06):
        i0, i1 = int(t0 * sr), int(t1 * sr)
        if i1 <= i0:
            return
        seg_t = tt[i0:i1] - t0
        L = max(seg_t[-1], 1e-6)
        f = 110 + 340 * np.clip(seg_t / L, 0, 1) ** 2
        ph = 2 * np.pi * np.cumsum(f) / sr
        buf2 = (np.sin(ph) * np.clip(seg_t / L, 0, 1) ** 2.4 * amp).astype(np.float32)
        bed[i0:i1] += buf2

    def boom(t0, amp=0.28):
        i0 = int(t0 * sr)
        L = int(1.1 * sr)
        i1 = min(n, i0 + L)
        if i1 <= i0:
            return
        seg_t = np.arange(i1 - i0) / sr
        bed[i0:i1] += (np.sin(2 * np.pi * 48 * seg_t) * np.exp(-seg_t * 4.2) * amp).astype(np.float32)

    if "silence" in starts:
        riser(starts["silence"], starts["reveal"], 0.055)
    if "reveal" in starts:
        riser(starts["reveal"], starts["black"], 0.075)
    for nm in ("title", "black", "next"):
        if nm in starts:
            boom(starts[nm], 0.26 if nm == "black" else 0.20)

    mix = bed + vo
    mix = np.tanh(mix * 1.15) * 0.92
    pcm16 = (mix.clip(-1, 1) * 32767).astype(np.int16)
    import wave
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())
    return path


# --------------------------------------------------------------------- মূল
def main():
    T = build_timeline()
    total = sum(s.dur for s in T)
    print("মোট দৈর্ঘ্য %.2f সেকেন্ড, %d ফ্রেম" % (total, int(total * FPS)))

    if "--still" in sys.argv:
        nm = sys.argv[sys.argv.index("--still") + 1]
        sc = [x for x in T if x.name == nm][0]
        for k in (0.25, 0.6, 0.9):
            im = draw_scene(sc, k, sc.dur * k).convert("RGB")
            im.resize((540, 960), Image.LANCZOS).save(os.path.join(BUILD, f"still-{nm}-{int(k*100)}.png"))
        print("→ build/still-%s-*.png" % nm)
        return

    if "--sheet" in sys.argv:
        tiles = []
        acc = 0.0
        for s in T:
            mid = acc + s.dur * 0.55
            tiles.append(frame(int(mid * FPS), T, sub=False))
            acc += s.dur
        cols = 4
        tw = 300
        th = int(tw * H / W)
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * tw + 8 * (cols + 1), rows * th + 8 * (rows + 1)),
                          (16, 16, 18))
        for i, im in enumerate(tiles):
            sheet.paste(im.resize((tw, th), Image.LANCZOS),
                        (8 + (i % cols) * (tw + 8), 8 + (i // cols) * (th + 8)))
        sheet.save(os.path.join(BUILD, "stills.png"))
        print("→ build/stills.png", sheet.size)
        return

    if "--preview" in sys.argv:
        secs = float(sys.argv[sys.argv.index("--preview") + 1])
        nfr = int(secs * FPS)
        vid = os.path.join(BUILD, "preview.mp4")
        cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
               "-preset", "veryfast", "-crf", "25", "-pix_fmt", "yuv420p", vid]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(nfr):
            proc.stdin.write(frame(i, T).tobytes())
        proc.stdin.close()
        proc.wait()
        aud = build_audio(T[:max(3, len([s for s in T if s.dur < secs]))],
                          os.path.join(BUILD, "preview.wav")) if False else None
        out = os.path.join(BUILD, "preview-%dx%d.mp4" % (W, H))
        subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", vid, "-c:v", "copy",
                        "-movflags", "+faststart", out], check=True)
        print("→", out, os.path.getsize(out) // 1024, "KB")
        return

    vid = os.path.join(BUILD, "video.mp4")
    if "--mux" in sys.argv:
        aud = build_audio(T, os.path.join(BUILD, "mix.wav"))
        out = os.path.join(HERE, "salam-sir-puppet-p1-1080x1920.mp4")
        subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", vid, "-i", aud,
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                        "-movflags", "+faststart", out], check=True)
        print("→", out, os.path.getsize(out) // 1024, "KB")
        small = os.path.join(HERE, "salam-sir-puppet-p1-720x1280.mp4")
        subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", out, "-vf",
                        "scale=720:1280", "-c:v", "libx264", "-preset", "slow",
                        "-crf", "25", "-maxrate", "3.0M", "-bufsize", "6M",
                        "-c:a", "aac", "-b:a", "160k", small], check=True)
        print("→", small, os.path.getsize(small) // 1024, "KB")
        return
    cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
           "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", vid]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    nfr = int(total * FPS)
    for i in range(nfr):
        proc.stdin.write(frame(i, T).tobytes())
        if i % 96 == 0:
            print("  ", i, "/", nfr, flush=True)
    proc.stdin.close()
    proc.wait()

    aud = build_audio(T, os.path.join(BUILD, "mix.wav"))
    try:
        os.remove(vid)                      # ডিস্ক বাঁচাতে ইন্টারমিডিয়েট মুছে ফেলি
    except OSError:
        pass
    out = os.path.join(HERE, "salam-sir-puppet-p1-1080x1920.mp4")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", vid, "-i", aud,
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                    "-movflags", "+faststart", out], check=True)
    print("→", out, os.path.getsize(out) // 1024, "KB")
    small = os.path.join(HERE, "salam-sir-puppet-p1-720x1280.mp4")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", out, "-vf", "scale=720:1280",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-maxrate", "3.0M",
                    "-bufsize", "6M", "-c:a", "aac", "-b:a", "160k", small], check=True)
    print("→", small, os.path.getsize(small) // 1024, "KB")


if __name__ == "__main__":
    main()
