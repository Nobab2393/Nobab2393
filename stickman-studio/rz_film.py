"""rz_film.py — "এই ধাঁধাটির উত্তর ভুল হলেই মৃত্যু! (Part 1)" · ৬০.০ s · 1080×1920 · 24 fps

    python3 rz_film.py          # ফুল রেন্ডার → build/riddle-part1.mp4
    python3 rz_film.py qa       # /tmp/rzq/*.png
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import bntext as B
import cel
import rz
from dd_film import BUILD, clamp, ff, vignette
from rz import bg_cell, gas, plate, red_wash, timer_img, vault, W, H, INK, RED, GOLD, MONO, WAV

FPS, SR = 24, 48000
DUR = 60.0
NFR = int(DUR * FPS)
EN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
DRED = (255, 78, 62)
ARYAN = cel.CHAR["aryan"]


# ------------------------------------------------------------------ অডিও
def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def speech_span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


VO = [("r1", 0.60), ("r2", 10.80), ("r3", 17.20), ("r4", 25.40),
      ("r5", 31.70), ("r6", 38.80), ("r7", 43.80)]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c, _ in VO}
SPAN = {c: speech_span(a) for c, a in AUD.items()}
VEND = {c: at + SPAN[c][1] for c, at in VO}

TIMER0 = 3600
CLICK = 31.40
GAS = 38.60
ENDCARD = 51.60

SHOTS = [(0.00, "hook"), (10.40, "setup"), (17.00, "riddle"), (25.20, "calc"),
         (CLICK, "click"), (GAS, "gas"), (43.60, "panic"), (ENDCARD, "end")]


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


def secs_left(t):
    if t < CLICK:
        return max(0, int(round(TIMER0 - (t - 0.8))))
    return max(0, int(round(59 - (t - CLICK))))


def timer_text(t):
    s = secs_left(t)
    return f"{s // 60:02d}:{s % 60:02d}"


# ------------------------------------------------------------------ টেক্সট
def en(im, xy, text, size, color, spacing=0.0, alpha=255):
    f = ImageFont.truetype(EN, size)
    d = ImageDraw.Draw(im)
    wid = sum(f.getlength(c) for c in text) + spacing * (len(text) - 1)
    x = xy[0] - wid / 2
    for c in text:
        d.text((x, xy[1]), c, font=f, fill=tuple(color) + (alpha,))
        x += f.getlength(c) + spacing
    return im


def riddle_card(im, t, t0=17.6):
    """দেয়ালে/স্ক্রিনে ধাঁধার লাইন — টাইপ-রাইট রিভিল।"""
    lines = [("শুরুতে থাকলে তুমি ", "অন্ধ", "।"),
             ("মাঝখানে থাকলে তুমি ", "বিভ্রান্ত", "।"),
             ("আর শেষে পেলে... তুমি ", "মৃত", "!")]
    total = sum(len(a + b + c) for a, b, c in lines)
    t1 = t0 + 4.6
    if t < t0:
        return im
    prog = clamp((t - t0) / (t1 - t0))
    n_chars = int(prog * total * 1.05)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([56, 540, W - 56, 1200], radius=26, fill=(6, 5, 8, 205),
                        outline=(150, 30, 26, 190), width=4)
    y = 596
    used = 0
    for (pre, kw, tail) in lines:
        if n_chars <= used:
            break
        size = 74
        x = 116
        for txt, col in ((pre, (246, 244, 248)), (kw, DRED), (tail, (246, 244, 248))):
            take = txt[:max(0, min(len(txt), n_chars - used))]
            if take:
                B.draw(lay, (x, y), take, size, col, weight=800, anchor="la")
                x += B.width(take, size)
            used += len(txt)
        y += 176
    im.alpha_composite(lay)
    return im


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (0.60, 5.10, "১০ কোটি টাকা! শর্ত একটাই—", ["১০ কোটি"], []),
    (5.10, 10.10, "এই ঘরের ধাঁধাটা সমাধান করতেই হবে, নয়তো দরজা বন্ধ!", ["ধাঁধাটা"], ["বন্ধ!"]),
    (10.80, 13.90, "বিশ্বের বাঘা বাঘা ৩ জিনিয়াস এখানে নিখোঁজ।", ["৩ জিনিয়াস"], []),
    (13.90, 16.70, "আজ এসেছে আরিয়ান।", ["আরিয়ান"], []),
    (17.20, 20.60, "বাক্সের গায়ে প্রাচীন ভাষায় লেখা—", [], []),
    (20.60, 24.40, "শুরুতে অন্ধ, মাঝে বিভ্রান্ত, শেষে মৃত!", ["শুরুতে", "মাঝে"], ["মৃত"]),
    (25.40, 28.10, "আরিয়ান ভেবেছিল উত্তর পেয়ে গেছে।", ["উত্তর"], []),
    (28.10, 30.30, "প্রথম ডায়াল ঘুরিয়ে বসালো— শূন্য।", ["শূন্য"], []),
    (31.70, 35.00, "একটা ক্লিক!", [], ["ক্লিক"]),
    (35.00, 38.10, "গোটা ঘর লাল। দেয়াল চিরে বিষাক্ত সবুজ ধোঁয়া!", ["সবুজ ধোঁয়া"], ["বিষাক্ত"]),
    (38.80, 42.30, "ভুল উত্তর! সময় এখন মাত্র ৬০ সেকেন্ড!", [], ["ভুল উত্তর", "৬০ সেকেন্ড"]),
    (43.80, 47.60, "এই একটা ভুল কি ওর জীবন নেবে?", [], ["জীবন"]),
    (47.60, 51.30, "আসল উত্তর কী? কমেন্টে জানাও — পর্ব ২ আসছে!", ["কমেন্টে"], ["পর্ব ২"]),
]


def draw_caps(im, t):
    if t > ENDCARD + 0.2:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.10:
                al = (t - a) / 0.10
            if t > b - 0.12:
                al = max(0.0, (b - t) / 0.12)
            size = 56
            words = txt.split()
            # লাইন ভাঙা
            lines, cur = [], []
            wid_max = W - 120
            for wd in words:
                test = " ".join(cur + [wd])
                if B.width(test, size) > wid_max and cur:
                    lines.append(cur)
                    cur = [wd]
                else:
                    cur.append(wd)
            if cur:
                lines.append(cur)
            gap = B.width(" ", size)
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            y0 = 1600 - (len(lines) - 1) * 74
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 74
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(150 * al)))
                for wd in ln:
                    clean = wd.strip("।,!—…")
                    col = (250, 248, 246)
                    if any(k in clean for k in rk) or any(clean in k for k in rk):
                        col = DRED
                    elif any(k in clean for k in yk) or any(clean in k for k in yk):
                        col = GOLD
                    B.draw(lay, (x + 3, y + 3), wd, size, (0, 0, 0), weight=800, anchor="la")
                    B.draw(lay, (x, y), wd, size, col, weight=800, anchor="la")
                    x += B.width(wd, size) + gap
            if al < 0.999:
                lay.putalpha(lay.getchannel("A").point(lambda v: int(v * al)))
            im.alpha_composite(lay)
            break
    return im


# ------------------------------------------------------------------ শট
def cam(im, z, cx, cy):
    if abs(z - 1.0) < 0.004:
        return im
    cw, chh = int(W / z), int(H / z)
    cx = min(max(cx, cw // 2), W - cw // 2)
    cy = min(max(cy, chh // 2), H - chh // 2)
    return im.crop((cx - cw // 2, cy - chh // 2, cx + cw // 2, cy + chh // 2)).resize(
        (W, H), Image.LANCZOS)


def aryan(im, t, x, ground, scale, **kw):
    base = dict(sway=2.5 * math.sin(t * 0.8), breath=0.5 + 0.5 * math.sin(t * 1.9),
                sweat_ph=t * 1.2, brow=0.3)
    base.update(kw)
    return cel.draw(im, ARYAN, x=x, ground=ground, scale=scale, **base)


def shot_hook(t):
    im = plate(bg_cell)
    if t < 3.4:
        tim = timer_img(timer_text(t), 150, (255, 116, 74),
                        alpha=255 if (t % 1.0) > 0.10 else 120)
        im.alpha_composite(tim, (W // 2 - tim.size[0] // 2, 520))
        im = vault(im, 690, 1300, s=1.12, dial=(2, 1, 3, 0), led=0.4 + 0.6 * (0.5 + 0.5 * math.sin(t * 6)))
        im = aryan(im, t, 250, 1760, 0.92, crouch=0.95, tilt=0.12, eyes=0.9,
                   arm_l=(34, 52), arm_r=(-30, 46))
        return cam(im, 1.02 + 0.10 * (t / 3.4), 600, 1240)
    if t < 6.6:
        im = plate(bg_cell)
        im = red_wash(im, 0.18)
        im = cam(im, 1.25, 560, 980)
        tim = timer_img(timer_text(t), 232, (255, 96, 60),
                        alpha=255 if (t % 1.0) > 0.10 else 110)
        jx = int(4 * math.sin(t * 9))
        im.alpha_composite(tim, (W // 2 - tim.size[0] // 2 + jx, 700))
        return im
    im = plate(bg_cell)
    im = vault(im, 640, 1320, s=1.30, dial=(2, 1, 3, 0), glow=0.06,
               led=0.5 + 0.5 * (0.5 + 0.5 * math.sin(t * 3.4)))
    im = aryan(im, t, 230, 1800, 0.86, crouch=1.0, tilt=0.16, turn=0.3,
               eyes=0.85, brow=0.5, arm_l=(40, 54), arm_r=(-34, 40), fist_r=0.6)
    return cam(im, 1.10 + 0.05 * ((t - 6.6) / 3.8), 560, 1300)


def shot_setup(t):
    im = plate(bg_cell)
    tt = t - 10.4
    im = vault(im, 690, 1310, s=1.16, dial=(2, 1, 3, 0), led=0.35 + 0.5 * (0.5 + 0.5 * math.sin(t * 2.2)))
    tim = timer_img(timer_text(t), 110, (255, 116, 74),
                    alpha=255 if (t % 1.0) > 0.12 else 120)
    im.alpha_composite(tim, (W - tim.size[0] - 60, 300))
    lean = 0.5 + 0.5 * math.sin(tt * 0.9)
    im = aryan(im, t, 300, 1760, 0.98, crouch=0.92 - 0.10 * lean,
               tilt=0.16 + 0.10 * lean, turn=0.30, eyes=0.9, brow=0.45,
               mouth=0.10 if lean > 0.6 else 0.0, mshape="OO",
               arm_l=(40 + 10 * lean, 56), arm_r=(-40 - 8 * lean, 30), fist_r=0.75)
    return cam(im, 1.04 + 0.10 * (tt / 6.6), 540, 1300)


def shot_riddle(t):
    im = plate(bg_cell)
    im = red_wash(im, 0.08)
    im = aryan(im, t, 300, 1800, 0.80, crouch=1.0, tilt=0.20, turn=0.10,
               eyes=1.02, brow=-0.2, sweat=0.4, arm_l=(36, 60), arm_r=(-30, 50))
    im = cam(im, 1.06, 520, 1240)
    im = riddle_card(im, t)
    return im


def shot_calc(t):
    tt = t - 25.2
    im = plate(bg_cell)
    # ডায়াল ঘোরানো: ৩.৩ s-এ প্রথম ডায়াল ০-তে
    tr = clamp((tt - 2.2) / 1.3)
    im = vault(im, 660, 1250, s=1.42, dial=(2, 1, 3, 0), turn=tr, led=0.5,
               tremble=0.0)
    tim = timer_img(timer_text(t), 110, (255, 116, 74),
                    alpha=255 if (t % 1.0) > 0.12 else 120)
    im.alpha_composite(tim, (W - tim.size[0] - 60, 280))
    im = aryan(im, t, 250, 1780, 0.84, crouch=0.75, tilt=0.26, turn=0.34,
               eyes=0.86, brow=0.7, sweat=0.45,
               arm_r=(-64 - 14 * tr, 10), fist_r=0.95,
               arm_l=(30, 50))
    im = cam(im, 1.10 + 0.14 * clamp(tt / 6.2), 600, 1230)
    return im


def shot_click(t):
    tt = t - CLICK
    im = plate(bg_cell)
    im = vault(im, 660, 1260, s=1.30, dial=(0, 1, 3, 0), glow=0.0,
               led=0.35 + 0.65 * (0.5 + 0.5 * math.sin(t * 14)))
    im = red_wash(im, clamp(tt / 0.25) * (0.72 + 0.28 * math.sin(t * 11)))
    jerk = clamp((tt - 0.10) / 0.45)
    im = aryan(im, t, 280 - 34 * jerk, 1770, 0.94, crouch=0.80 - 0.30 * jerk,
               tilt=0.24 - 0.40 * jerk, turn=0.30 - 0.20 * jerk,
               eyes=1.0 + 0.40 * jerk, brow=0.6 - 1.5 * jerk,
               mouth=0.10 + 0.85 * jerk, mshape="OO",
               sweat=0.4 + 0.6 * jerk, arm_l=(26 + 40 * jerk, 50 + 26 * jerk),
               arm_r=(-20 + 44 * jerk, 40 + 20 * jerk), fist_r=0.9 - 0.6 * jerk)
    tim = timer_img(timer_text(t), 120, RED, alpha=255 if (t % 0.5) > 0.08 else 90)
    im.alpha_composite(tim, (W - tim.size[0] - 54, 270))
    return cam(im, 1.08 + 0.08 * clamp(tt / 7.2), 560, 1260)


def shot_gas(t):
    tt = t - GAS
    im = plate(bg_cell)
    im = vault(im, 660, 1280, s=1.24, dial=(0, 1, 3, 0), led=0.9)
    im = red_wash(im, 0.55 + 0.2 * math.sin(t * 9))
    im = gas(im, t, 0.35 + 0.55 * clamp(tt / 1.6))
    im = aryan(im, t, 280, 1770, 0.94, crouch=0.62, tilt=-0.06, turn=0.16,
               eyes=1.35, brow=-0.9, mouth=0.8, mshape="OO",
               sweat=1.0, arm_l=(56, 40), arm_r=(48, 36))
    # টাইমার জাম্প 60:00 → 00:59 (গ্লিচ)
    s = 59 if tt > 0.5 else 3600
    txt = f"{s // 60:02d}:{s % 60:02d}" if tt < 0.5 else f"00:{59 - int(max(0, tt - 0.5)):02d}"
    tim = timer_img(txt, 190, (255, 70, 56),
                    alpha=110 if (tt < 0.55 and (t * 20) % 1 < 0.4) else 255)
    im.alpha_composite(tim, (W // 2 - tim.size[0] // 2, 470))
    return cam(im, 1.04 + 0.10 * clamp(tt / 5.0), 560, 1220)


def shot_panic(t):
    tt = t - 43.6
    im = plate(bg_cell)
    im = red_wash(im, 0.6 + 0.15 * math.sin(t * 7))
    im = gas(im, t, 0.95)
    im = aryan(im, t, 520, 2160, 1.62, crouch=0.15, tilt=-0.04, turn=-0.06,
               eyes=1.42, brow=-1.0, mouth=0.35 + 0.25 * math.sin(t * 6.0),
               mshape="OO", sweat=1.0, head_drop=-4,
               arm_l=(22, 46), arm_r=(-18, 44))
    tim = timer_img(timer_text(t), 120, (255, 74, 58),
                    alpha=255 if (t % 1.0) > 0.08 else 110)
    im.alpha_composite(tim, (W - tim.size[0] - 54, 300))
    return cam(im, 1.02 + 0.06 * clamp(tt / 8.0), 540, 1150)


def shot_end(t):
    tt = t - ENDCARD
    im = Image.new("RGBA", (W, H), (5, 5, 7, 255))
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(3)
    for _ in range(90):                      # সূক্ষ্ম ধুলো
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.uniform(0.6, 1.8)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(90, 70, 70))
    a1 = clamp(tt / 0.8)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    en(lay, (W // 2, 620), "PART 2", 150, (246, 244, 248), 8, int(255 * a1))
    en(lay, (W // 2, 820), "IS COMING", 96, RED, 12, int(255 * clamp((tt - 0.5) / 0.7)))
    d2 = ImageDraw.Draw(lay)
    d2.line([(180, 960), (900, 960)], fill=GOLD + (int(200 * clamp((tt - 0.8) / 0.6)),), width=5)
    if tt > 1.0:
        B.draw(lay, (W // 2, 1030), "আপনার মতে উত্তর কী?", 62, (240, 238, 244),
               weight=800, anchor="ma")
        B.draw(lay, (W // 2, 1140), "অন্ধকার   ·   সময়   ·   অন্য কিছু", 50, GOLD,
               weight=800, anchor="ma")
    if tt > 3.2:
        B.draw(lay, (W // 2, 1290), "ইঙ্গিত: তিন জায়গাতেই একই জিনিস লুকিয়ে আছে…", 40,
               (196, 190, 196), weight=700, anchor="ma")
    if tt > 4.4:
        B.draw(lay, (W // 2, 1460), "কমেন্টে জানান · ফলো করুন", 46, (246, 244, 248),
               weight=800, anchor="ma")
    im.alpha_composite(lay)
    return vignette(im.convert("RGB"), 0.8).convert("RGBA")


SHOT_FN = {"hook": shot_hook, "setup": shot_setup, "riddle": shot_riddle, "calc": shot_calc,
           "click": shot_click, "gas": shot_gas, "panic": shot_panic, "end": shot_end}


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.68).convert("RGBA")
    im = draw_caps(im, t)
    a = 0.0
    if t < 0.5:
        a = 1 - t / 0.5
    if t > DUR - 1.2:
        a = max(a, (t - (DUR - 1.2)) / 1.2)
    im = im.convert("RGB")
    if a > 0.001:
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


# ------------------------------------------------------------------ অডিও বিল্ড
def robotize(a):
    """voice-84 → মেশিন-কণ্ঠ (রিং-মড + বিটক্রাশ + ইকো)।"""
    n = len(a)
    t = np.arange(n) / SR
    ring = (0.62 + 0.38 * np.sin(2 * np.pi * 42 * t)).astype(np.float32)
    s = a * ring
    # বিটক্রাশ
    q = 16
    s = np.round(s * q) / q
    # হাইপাস-ভাঁজ
    s = s - np.convolve(s, np.ones(24) / 24, mode="same")
    s = np.tanh(s * 1.6)
    # ইকো
    ech = np.zeros_like(s)
    d = int(0.11 * SR)
    ech[d:] = s[:-d] * 0.35
    return (s + ech).astype(np.float32)


def boom(dur=2.4, amp=1.0, f=44):
    ln = int(dur * SR)
    x = np.arange(ln) / SR
    rng = np.random.default_rng(5)
    b = (np.sin(2 * np.pi * f * np.exp(-x * 1.3) * x) * np.exp(-x * 2.1) * 0.85
         + rng.standard_normal(ln) * np.exp(-x * 7) * 0.2)
    return (b * amp).astype(np.float32), ln


def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(17)
    mix = np.zeros(n, np.float32)
    # ---------- টিক (প্রতি সেকেন্ড, ক্লিকের পরে দ্রুত)
    tt = 0.8
    while tt < DUR - 1.0:
        ln = int(0.05 * SR)
        x = np.arange(ln) / SR
        fast = 2.0 if tt > CLICK else 1.0
        tick = np.sin(2 * np.pi * 2500 * x) * np.exp(-x * 110) * (0.30 / fast)
        j = int(tt * SR)
        if j + ln < n:
            mix[j:j + ln] += tick.astype(np.float32)
        tt += 1.0
    # ---------- ড্রোন
    mix += (0.11 * np.sin(2 * np.pi * 48 * t) + 0.055 * np.sin(2 * np.pi * 72 * t)
            + 0.03 * np.sin(2 * np.pi * 108 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(700) / 700, mode="same") * 0.22).astype(np.float32)
    # ---------- হার্টবিট (ধাঁধা + শেষাংশ)
    for seg in ((17.4, 24.4), (43.6, 51.6)):
        bt = seg[0]
        while bt < seg[1]:
            for off, g in ((0.0, 0.55), (0.23, 0.34)):
                ln = int(0.18 * SR)
                x = np.arange(ln) / SR
                hb = np.sin(2 * np.pi * 60 * x) * np.exp(-x * 26) * g
                j = int((bt + off) * SR)
                if j + ln < n:
                    mix[j:j + ln] += hb.astype(np.float32)
            bt += 0.86
    # ---------- ক্লিক
    ln = int(0.32 * SR)
    x = np.arange(ln) / SR
    cl = (np.sin(2 * np.pi * 1450 * x) * np.exp(-x * 50) * 0.75
          + rng.standard_normal(ln) * np.exp(-x * 130) * 0.35)
    j = int(CLICK * SR)
    mix[j:j + ln] += cl.astype(np.float32)
    # ---------- অ্যালার্ম
    j = int((CLICK + 0.12) * SR)
    tt2 = t[j:] - (CLICK + 0.12)
    al = (0.14 * np.sin(2 * np.pi * (720 + 220 * np.sin(2 * np.pi * 1.7 * tt2)) * tt2)
          * np.clip(tt2 * 5, 0, 1) * np.exp(-tt2 * 0.35))
    mix[j:] += al.astype(np.float32)
    # ---------- গ্যাসের হিস
    j = int(GAS * SR)
    hiss = (np.convolve(rng.standard_normal(n), np.ones(30) / 30, mode="same")
            * np.clip((t - GAS) / 1.2, 0, 1) * 0.16)
    mix += hiss.astype(np.float32)
    # ---------- রাইজার (গ্যাসের আগে)
    ln = int(2.6 * SR)
    x = np.arange(ln) / SR
    fr = 80 * (1000 / 80) ** (x / 2.6)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x / 2.6) ** 2.4 * 0.2
    j = int((GAS - 2.6) * SR)
    mix[j:j + ln] += rs.astype(np.float32)
    # ---------- বুম
    for at, amp, f in ((0.15, 0.7, 42), (CLICK, 0.85, 40), (GAS, 0.9, 36),
                       (ENDCARD, 0.75, 38), (57.9, 0.6, 30)):
        b, ln = boom(2.8, amp, f)
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += b[:m]
    # ---------- VO + ডাকিং
    duck = np.ones(n, np.float32)
    for c, at in VO:
        a0, a1 = at - 0.15, VEND[c] + 0.2
        duck -= 0.62 * (np.clip((t - a0) / 0.14, 0, 1) * np.clip((a1 - t) / 0.14, 0, 1))
    mix *= np.clip(duck, 0.38, 1.0)
    for c, at in VO:
        a = AUD[c]
        if c == "r6":
            a = robotize(a)
            a = a / (float(np.abs(a).max()) or 1.0) * 0.9
        wet = np.convolve(a, np.ones(1100) / 1100, mode="same") * 0.5
        sig = (a + wet * 0.22).astype(np.float32)
        j = int(at * SR)
        m = min(len(sig), n - j)
        mix[j:j + m] += sig[:m] * (2.6 if c != "r6" else 2.9)
    mix = np.tanh(mix * 1.15)
    mix[0:int(0.35 * SR)] *= np.linspace(0, 1, int(0.35 * SR))
    tail = int(0.9 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.93
    p = os.path.join(BUILD, "rz-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ------------------------------------------------------------------ রেন্ডার
def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_rzf.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).tobytes())
        if f % 240 == 0:
            print(f"  {f}/{NFR}", flush=True)
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "riddle-part1.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/rzq", exist_ok=True)
    for t in (1.2, 4.6, 8.0, 13.0, 18.6, 21.8, 27.0, 30.6, 31.9, 33.5, 39.4, 45.0, 49.0, 53.0, 56.5):
        frame(t).save(f"/tmp/rzq/f{t:05.1f}.png")
    print("qa ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    else:
        render()
