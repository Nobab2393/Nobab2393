"""film_template.py — "যেকোনো ভিডিও" বানানোর রিইউজেবল টেমপ্লেট (2D cel-shaded বাংলা শর্টস)।

এই একটাই ফাইল কপি করে নিচের STORY ডিক্টটা এডিট করলেই নতুন এপিসোড তৈরি —
সেট, ক্যারেক্টার, শট-লজিক, অডিও-মিক্স, ক্যাপশন, রেন্ডার সব রেডি।

    python3 film_template.py qa       # ১৮টি টেস্ট ফ্রেম
    python3 film_template.py preview  # প্রথম ১৮ সেকেন্ড
    python3 film_template.py render   # ফুল ভিডিও
    python3 film_template.py thumb    # থাম্বনেইল

STORY-তে যা যা বদলাবে:
    slug, dur, vo_dir, vo_keys      → ভয়েস ফাইল (wav) ও টাইমলাইন
    char, title, hud                → কে, কী লেখা, কোন কাউন্টডাউন
    beats = [(shot, vo_key, caption, highlights, card_lines), ...]
        shot       : "open" | "card" | "prop" | "loop"
        caption    : নিচের বাংলা ক্যাপশন
        highlights : ক্যাপশনে যে শব্দগুলো গোল্ড হবে
        card_lines : "card" শটে বড় করে দেখানো ১–৩ লাইন
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import bk_film as K
import bntext as B
import cel
import pd_film as P
from dd_film import clamp, ff, vignette

W, H = P.W, P.H
FPS, SR = P.FPS, P.SR
BUILD = P.BUILD
INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN

# =====================================================================
# 1. STORY — এখানেই সব কনটেন্ট
# =====================================================================
STORY = dict(
    slug="any",
    dur=45.0,
    vo_dir=os.path.join(os.path.dirname(P.ASSETS), "pd2", "w"),   # q1.wav, q2.wav ...
    vo_keys=["q1", "q2", "q3", "q4", "q5"],
    vo_len=[7.40, 11.44, 7.32, 8.30, 7.74],   # wav না থাকলে প্লেসহোল্ডার টাইমিং
    char="ryan",
    title=["আপনার টাইটেল এখানে", "সাব-টাইটেল এক লাইনে"],
    hud=("TIME LEFT", 6, 1),                 # (লেবেল, শুরু, শেষ) কাউন্টডাউন
    beats=[
        # shot,  vo,   caption,                                    highlights,   card_lines
        ("open", "q1", "প্রথম ক্যাপশন — মূল কথাটা এখানে",            ["মূল"], []),
        ("card", "q2", "দ্বিতীয় ক্যাপশন — ব্যাখ্যা",                  ["ব্যাখ্যা"],
         ["ধাপ ১ — পরিস্থিতি", "ধাপ ২ — কারণ", "ধাপ ৩ — সিদ্ধান্ত"]),
        ("prop", "q3", "তৃতীয় ক্যাপশন — প্রমাণ দেখাও",               ["প্রমাণ"],
         ["তিনটি অপশন — একটি বেছে নাও"]),
        ("card", "q4", "চতুর্থ ক্যাপশন — টুইস্ট",                     ["টুইস্ট"],
         ["কিন্তু আসল সত্য হলো —", "যা দেখা যায়, তা নয়"]),
        ("open", "q5", "নতুন প্রশ্ন — উত্তর কমেন্টে, সাবস্ক্রাইব",    ["কমেন্টে", "সাবস্ক্রাইব"], []),
        ("loop", None, "", [], []),
    ],
)
DUR = STORY["dur"]
NFR = int(DUR * FPS)
SUBJ = cel.CHAR[STORY["char"]]

# =====================================================================
# 2. VO → টাইমলাইন (অটো)
# =====================================================================
AUD, SPAN, VO, VEND = {}, {}, {}, {}
REAL_VO = {}
_prev = 0.0
for _i, key in enumerate(STORY["vo_keys"]):
    _p = os.path.join(STORY["vo_dir"], key + ".wav")
    if os.path.exists(_p):
        with wave.open(_p) as w:
            AUD[key] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
        win = int(0.02 * SR)
        e = np.abs(AUD[key][: len(AUD[key]) // win * win]).reshape(-1, win).max(1)
        idx = np.where(e > 0.045)[0]
        SPAN[key] = (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, AUD[key].size / SR)
        REAL_VO[key] = True
    else:
        # প্লেসহোল্ডার: আসল VO বসানোর আগে টাইমিং টেস্টের জন্য নিচু টোন
        _ln = int(STORY["vo_len"][_i] * SR)
        _x = np.arange(_ln) / SR
        _env = np.clip(_x / 0.25, 0, 1) * np.clip((_ln / SR - _x) / 0.25, 0, 1)
        _f = 150 + 20 * np.sin(2 * np.pi * 0.9 * _x)
        AUD[key] = ((0.20 * np.sin(2 * np.pi * _f * _x)) * _env).astype(np.float32)
        SPAN[key] = (0.0, _ln / SR)
        REAL_VO[key] = False
        print("  [placeholder VO]", key, round(_ln / SR, 2), "s — %s" % _p)
    VO[key] = round(0.20 if not VO else _prev + 0.12, 2)
    VEND[key] = VO[key] + (SPAN[key][1] - SPAN[key][0])
    _prev = VEND[key]

# শটের শুরু = সংশ্লিষ্ট VO লাইনের ০.১০s আগে
BEATS = []
for i, (shot, key, cap, hi, card) in enumerate(STORY["beats"]):
    if shot == "loop":
        st = DUR - 2.0
    else:
        st = 0.0 if i == 0 else round(VO[key] - 0.10, 2)
    BEATS.append((st, shot, key, cap, hi, card))
S0 = {b[1]: b[0] for b in BEATS}


def shot_at(t):
    cur = BEATS[0]
    for b in BEATS:
        if t >= b[0] - 1e-9:
            cur = b
    return cur


# =====================================================================
# 3. সাধারণ প্রপ ও টেক্সট হেল্পার
# =====================================================================
def countdown(t):
    lab, a, b = STORY["hud"]
    if t >= S0.get("loop", DUR):
        return b
    k = clamp(t / max(0.1, S0.get("loop", DUR)))
    return int(round(a + (b - a) * k))


def panel(im, lines, appear, y0=200, col=GOLD, t=None, bar=True):
    """বড় টেক্সট কার্ড (১–৩ লাইন) — স্ক্রিনের উপরে ভেসে ওঠে।"""
    a = clamp((t - appear) / 0.30) if t is not None else 1.0
    if a <= 0.001 or not lines:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    h = 92 + (len(lines) - 1) * 88
    if bar:
        d.rounded_rectangle([56, y0 - 24, W - 56, y0 + h], radius=20,
                            fill=(8, 8, 12, int(216 * a)), outline=col + (int(225 * a),), width=5)
    for i, ln in enumerate(lines):
        B.draw(lay, (W // 2, y0 + i * 88), ln, 50 if i == 0 else 42,
               col if i == 0 else (238, 244, 250), weight=800, anchor="ma")
    if a < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(lay)
    return im


def badge(im, txt, color=(196, 40, 36), y=214):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    wid = B.width(txt, 30) + 56
    d.rounded_rectangle([W - 84 - wid, y, W - 84, y + 60], radius=14, fill=color)
    im.alpha_composite(lay)
    K.enl(im, W - 84 - wid + 28, y + 14, txt, 30, (255, 246, 242), 2)
    return im


def hero(im, t, x=520, ground=1900, s=1.0, mood="tense", look=0.0):
    """মূল চরিত্র — মুড অনুযায়ী পোজ/এক্সপ্রেশন।"""
    if mood == "calm":
        eyes, brow, mouth, shape = 0.85 * K.blink(t, 0.4, 2.7), -0.25, 0.14, "OO"
    elif mood == "shock":
        eyes, brow, mouth, shape = 0.45 * K.blink(t, 0.2, 1.3), -0.95, 0.5, "AA"
    else:  # tense
        eyes, brow, mouth, shape = 0.75 * K.blink(t, 0.3, 2.1), -0.6, 0.24, "OO"
    im = K.actor(im, SUBJ, x=x, ground=ground, scale=s,
                 tint=(255, 158, 146), tint_k=0.20, hit_at=(x, 1120), cool=(92, 74, 112),
                 eyes=eyes, brow=brow, mouth=mouth, mshape=shape,
                 tilt=0.10, turn=look, head_drop=-6,
                 breath=1.1 + 0.4 * math.sin(t * 4.0), sweat=0.8, sweat_ph=t * 2.4,
                 sway=1.6 * math.sin(t * 2.2),
                 arm_l=(20, 28), arm_r=(-20, 28), fist_l=0.6, fist_r=0.6, shadow=0.0)
    im = P.collar(im, x, ground - 485 * s, 0.30 * s, t, hot=1.0)
    return im


def hud(im, t, label=None, cx=180, cy=1552, s=0.78, hot=1.0):
    lab = label or STORY["hud"][0]
    return P.hud_timer(im, countdown(t), t, cx=cx, cy=cy, s=s, hot=hot, label=lab)


# =====================================================================
# 4. শটগুলো (৪টি জেনেরিক শট — যেকোনো গল্পে যথেষ্ট)
# =====================================================================
def shot_open(t):
    beat = next(b for b in BEATS if b[1] == "open" and t >= b[0] - 1e-9)
    im = P.bunker(t, 0.50)
    im = P.chair(im, 520, 1990, 0.90)
    im = hero(im, t, x=520, ground=1900, s=1.0, mood="tense")
    im = hud(im, t)
    im = panel(im, STORY["title"], 0.25, y0=190, col=(255, 214, 96), t=t)
    dx, dy = P.shake(t, 2.0, seed=0.7)
    return P.cam(im, 1.04 + 0.05 * clamp(t / DUR), 520 + dx, 1060 + dy)


def shot_card(t):
    beat = next(b for b in BEATS if b[1] == "card" and t >= b[0] - 1e-9)
    tt = t - beat[0]
    im = P.bunker(t, 0.30)
    im = P.chair(im, 520, 1990, 0.86)
    im = hero(im, t, x=520, ground=1940, s=0.92, mood="shock")
    im = hud(im, t, cy=1560, s=0.70, hot=0.6)
    im = panel(im, beat[5], beat[0] + 0.35, y0=200, col=CYAN, t=t)
    im = P.red_grade(im, 0.10)
    return P.cam(im, 1.03 + 0.03 * K.ease(clamp(tt / 8.0)), 520, 1000)


def shot_prop(t):
    beat = next(b for b in BEATS if b[1] == "prop" and t >= b[0] - 1e-9)
    tt = t - beat[0]
    im = P.bunker(t, 0.80)
    for i, kind in enumerate(("fire", "water", "gas")):
        im = P.glass_box(im, 240 + i * 300, 742, 118, 126, kind, t, on=0.9, hot=0.25)
    im = P.chair(im, 520, 1990, 0.84)
    im = hero(im, t, x=520, ground=1850, s=0.85, mood="tense")
    im = hud(im, t, cy=1010, s=0.66)
    im = panel(im, beat[5], beat[0] + 0.35, y0=196, col=GOLD, t=t)
    dx, dy = P.shake(t, 1.6, seed=2.1)
    return P.cam(im, 1.02 + 0.04 * clamp(tt / 6.0), 540 + dx, 980 + dy)


def shot_loop(t):
    tt = t - (DUR - 2.0)
    if tt < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_open(0.0)


SHOT_FN = {"open": shot_open, "card": shot_card, "prop": shot_prop, "loop": shot_loop}

# =====================================================================
# 5. ক্যাপশন
# =====================================================================
CAPS = [(b[0], (BEATS[i + 1][0] if i + 1 < len(BEATS) else DUR - 2.1), b[3], b[4])
        for i, b in enumerate(BEATS) if b[3]]


def draw_caps(im, t):
    for a, b, txt, hi in CAPS:
        if not (a <= t <= b):
            continue
        al = min(1.0, (t - a) / 0.10, max(0.0, (b - t) / 0.12))
        if al <= 0.02:
            continue
        size = 46
        gap = B.width(" ", size)
        lines, cur = [], []
        for wd in txt.split():
            if B.width(" ".join(cur + [wd]), size) > W - 110 and cur:
                lines.append(cur)
                cur = [wd]
            else:
                cur.append(wd)
        if cur:
            lines.append(cur)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        y0 = 1656 - (len(lines) - 1) * 72
        for li, ln in enumerate(lines):
            wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
            x, y = W / 2 - wid / 2, y0 + li * 72
            d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18], radius=14,
                                fill=(8, 6, 9, int(150 * al)))
            xx = x
            for wd in ln:
                plain = wd.strip("—,.!?“”\"")
                col = GOLD if any(plain and plain in k for k in hi) else (252, 250, 248)
                B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                xx += B.width(wd, size) + gap
        im.alpha_composite(lay)
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)[1]](t)
    im = vignette(im.convert("RGB"), 0.42).convert("RGBA")
    return draw_caps(im, t).convert("RGB")


# =====================================================================
# 6. অডিও (ড্রোন + হুক-হিট + VO + ডাকিং + রাইজার)
# =====================================================================
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(7)
    mix = (0.060 * np.sin(2 * np.pi * 48 * t) + 0.036 * np.sin(2 * np.pi * 72 * t)
           + np.convolve(rng.standard_normal(n), np.ones(1400) / 1400, mode="same") * 0.085)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # প্রতিটি শটের শুরুতে নিচু থাম্প + কার্ডে হুশ
    for st, shot, key, cap, hi, card in BEATS:
        if shot == "loop":
            continue
        l0 = int(0.5 * SR)
        x0 = np.arange(l0) / SR
        add(np.sin(2 * np.pi * 62 * x0) * np.exp(-x0 * 9) * 0.22, st)
        if card:
            l1 = int(0.45 * SR)
            x1 = np.arange(l1) / SR
            add(np.sin(2 * np.pi * (320 + 800 * x1 / 0.45) * x1) * np.exp(-x1 * 6) * 0.09,
                st + 0.35)
    # মাফলড টিক + হার্টবিট
    bt = BEATS[0][0]
    while bt < DUR - 2.2:
        for off, g in ((0.0, 1.0), (0.17, 0.6)):
            lh = int(0.17 * SR)
            xh = np.arange(lh) / SR
            add(np.sin(2 * np.pi * 54 * xh) * np.exp(-xh * 26) * 0.42 * g, bt + off)
        bt += 0.70
    # লুপের আগে রাইজার
    lr = int(1.9 * SR)
    xr = np.arange(lr) / SR
    frq = 110 * (1700 / 110) ** (xr / 1.9)
    add(np.sin(2 * np.pi * np.cumsum(frq) / SR) * (xr / 1.9) ** 2.2 * 0.18, DUR - 2.3)
    # VO ডাকিং
    duck = np.ones(n, np.float32)
    for k in STORY["vo_keys"]:
        a0, a1 = VO[k] - 0.14, VEND[k] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.42, 1.0)
    for k in STORY["vo_keys"]:
        a = AUD[k]
        wet = np.convolve(a, np.ones(1400) / 1400, mode="same") * 0.4
        sig = (a + wet * 0.14).astype(np.float32)
        j = int((VO[k] - SPAN[k][0]) * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            continue
        m = max(0, min(len(sig), n - j))
        if m:
            mix[j:j + m] += sig[:m] * 2.45
    mix = np.tanh(mix * 1.1)
    mix[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    mix[-int(0.28 * SR):] *= np.linspace(1, 0, int(0.28 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "%s-mix.wav" % STORY["slug"])
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# =====================================================================
# 7. রেন্ডার
# =====================================================================
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_tpl.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", raw], stdin=subprocess.PIPE)
    nfr = NFR if secs is None else int(secs * FPS)
    for i in range(nfr):
        pr.stdin.write(frame(i / FPS).tobytes())
        if i % 120 == 0:
            print("  %d/%d" % (i, nfr), flush=True)
    pr.stdin.close()
    pr.wait()
    subprocess.run([ff(), "-y", "-v", "error", "-i", raw, "-i", audio, "-map", "0:v",
                    "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-ar", "48000", "-ac", "1", "-shortest", "-movflags", "+faststart",
                    out], check=True)
    os.remove(raw)
    print("done rc", pr.returncode, "%.2f MB" % (os.path.getsize(out) / 1e6))


def render():
    _encode(os.path.join(BUILD, "%s.mp4" % STORY["slug"]), None, build_audio())


def preview(sec=18.0):
    mix = build_audio()
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    wv = os.path.join(BUILD, "_tpl_preview.wav")
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "%s-preview.mp4" % STORY["slug"]), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/tplq", exist_ok=True)
    for i in range(18):
        frame(min(i * DUR / 18 + 0.2, DUR - 0.1)).save("/tmp/tplq/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = frame(DUR * 0.36).convert("RGBA")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(8):
        d.rectangle([0, 1290 + i * 20, W, 1310 + i * 20], fill=(6, 5, 9, 20 + 30 * i))
    d.rectangle([0, 1450, W, H], fill=(7, 6, 10, 250))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(6)))
    B.draw(im, (W // 2, 1478), STORY["title"][0], 84, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1606), STORY["title"][1], 58, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1700), "নতুন পর্ব — উত্তর কমেন্টে", 42, (140, 230, 255),
           weight=700, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "%s-thumb.png" % STORY["slug"]))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()},
          "| shots:", [(b[0], b[1]) for b in BEATS])
    {"qa": qa, "thumb": thumb, "preview": preview}.get(cmd, render)()
