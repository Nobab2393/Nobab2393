# Part 2 — "ধাঁধার মারাত্মক ফাঁদ ধরে ফেলল রায়ান!" · ফুল প্রম্পট + ফুল কোড

> এই ডকটাই শেষ ভিডিওটার সম্পূর্ণ রেসিপি — উপরে **প্রম্পট** (কপি-পেস্ট করে যেকোনো AI/এজেন্টকে দিলে একই স্টাইলের পর্ব বানাবে), নিচে **পুরো কোড**।
>
> - ভিডিও: `build/puzzle2-story.mp4` (45.00 s · 1080×1920 · 24 fps · 9.5 MB)
> - থাম্ব: `build/puzzle2-thumb.png`
> - কোড: `pz2_film.py` (693 লাইন) · ডিপেন্ডেন্সি: `pd_film.py`, `cel.py`, `bk_film.py`, `bntext.py`, `dd_film.py`
> - কমিট: `248bd97` · raw: `https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/stickman-studio/build/puzzle2-story.mp4`

---

## ১) প্রম্পট (verbatim · কপি-পেস্ট রেডি)

```
MASTER PROMPT — "DEATH PUZZLE" BANGLA 2D CEL-SHADED SHORTS · PART 2 OF 3

ROLE
You are my animation studio AND my render engineer. You do not "describe" a video —
you write a deterministic Python renderer (Pillow + numpy + ffmpeg) that outputs the
final MP4. Every frame is code. No stock footage, no AI-video, no random output:
same code = same video, every time.

DELIVERABLE
- 1080x1920 vertical, 24 fps, exactly 45.0 s (1080 frames), h264 (yuv420p, crf 20)
  + AAC 48 kHz mono 192 kbps, faststart, under ~15 MB.
- Seamless loop: the LAST frame must be pixel-identical to the FIRST frame
  (frame(0) vs frame(DUR - 1/24) diff bbox must be None).
- One PNG thumbnail 1080x1920 with a 3-line Bangla hook + a red "PART 2" badge.
- Everything committed to the repo and presented to the user.

LANGUAGE
- Voice-over: Bangla, one fixed female narrator voice (voice-84), calm, breathy,
  documentary-suspense delivery. Screen text/UI: English technical labels only
  (TIME LEFT, CANCEL, SPIKES LOCKED, FINAL STAGE ACTIVATED, PUZZLE 02/03, PART 3).
- Bangla captions burned in, bottom of frame, gold highlight on the key word.

ART DIRECTION — 2D CEL-SHADED TRAP-ROOM
- Flat vector shapes, thick black outlines (8 px at 1080 width), hard-edged cel
  shadows, limited palette: charcoal blue-grey walls (#22-#2c), cold cyan rim light,
  warning red (#c8282 4) for danger, bronze/brass (#6a5540) for old machinery,
  acid cyan (#2ea0e4 → #6cd8fc) for the water-clock.
- Bunker set reused from Part 1: concrete panels, three glass boxes on the left,
  titanium collar with a red LED, iron chair. Camera is ALWAYS a slow push-in
  (1.02 → 1.10) with a subtle handheld shake; add vignette 0.42.
- One "hero" character only: RYAN — original design (never reuse old casts):
  round head, dark tousled hair, big expressive eyes, stubble, gaunt face, slate
  jacket with high collar. Blood streak on the left brow in every shot.
- The Game Master has NO face and NO body — only screen text + voice.

STORY ENGINE — 4 beats in 45 s (deduction = the viral part)
1) 0.0-7.6 s  HOOK     Spike already touching his forehead, a drop of blood, timer
                       00:06 → 00:05, hydraulic hiss, warning beeps. RECAP the trap.
2) 7.6-19.2 s DEDUCE   Time-freeze. Sound drops to a muffled tick, red eyes, one
                       riddle line glows gold, three step cards appear IN ORDER:
                       riddle line → "touch = death" → "answer: zero, touch nothing".
                       A giant "0" ring pulses behind him.
3) 19.2-26.7 s COUNTER He moves his hand away — two fingers press CANCEL on a metal
                       console under the glass boxes (FIRE / WATER / GAS + CANCEL slot).
                       *KLANK* — the spikes stop 1 cm higher. "SPIKES LOCKED".
4) 26.7-45.0 s CLIFF   Floor rumbles, the wall grinds open, a bronze acid water-clock
                       rises (bubbling cyan acid, brass rivets, drip spout).
                       "FINAL STAGE ACTIVATED" + a NEW riddle on screen in big type
                       with a red "PART 3" badge (the voice does NOT read the new
                       riddle), then a white flash and a hard cut back to frame 0.

RULES THAT MUST NOT BREAK
- The riddle text is ALWAYS word-for-word from the script (Bangla), never rewritten.
- Never reveal the real answer of the main riddle — the only allowed reveal is the
  user-approved step ("উত্তর: শূন্য") inside the deduction beat.
- No title cards, no "to be continued" card: every episode ends in a seamless loop.
- Motion in every single shot: breathing, blinking (every 2-4 s), sweat, sway,
  camera drift, flickering LEDs. No frozen frame longer than 1.5 s.
- Captions and HUD must never cover the face or the hands.

AUDIO (all synthesized with numpy, no external SFX)
- Bed: 48/72 Hz sub drone + low-passed noise.
- Hook: hydraulic motor (42/63 Hz, 5.5 Hz tremolo) + 1320 Hz warning beeps @ 0.34 s.
- Freeze: a single muffled 420 Hz tick per second, heartbeat from 0.72 s intervals
  accelerating to 0.36 s, whoosh on each step card.
- KLANK: 168/271/431 Hz inharmonic clang + noise burst, 6/s decay, plus a soft
  low major chord 0.55 s later (relief).
- Cliff: 6 s rumble, acid hiss, 26 bubble blips, 110/165 Hz reveal sting, and a
  110→1700 Hz riser in the last 2.3 s before the loop.
- Duck the bed by 55% under every VO line; VO gain 2.45, soft 14% convolution
  "room" on the voice; final tanh soft-clip, normalize to peak 0.88.

QA PROTOCOL (do this, do not skip)
1. Render a contact sheet of 16-18 frames (bash + ffmpeg select) and LOOK at it.
2. Never patch a layout without looking at the result after the patch.
3. Check: shot boundaries land on the VO lines, timer numbers are monotonic,
   no text collision, no character hidden behind props, loop diff = None,
   audio length = 45.00 s, peak <= 0.9.
4. Only then render the full film (~6-13 min) in a background process and poll.

TECH NOTES
- PIL: every dynamic colour/coordinate must be int() (floats raise TypeError).
- ffmpeg is not on PATH: use imageio_ffmpeg.get_ffmpeg_exe(); v9 has no -vsync,
  use -fps_mode passthrough.
- Bangla text: uharfbuzz + freetype (bntext.B.draw / B.width), anchor "ma"/"la".
- Pipe raw RGB24 frames into ffmpeg stdin; print progress every 120 frames.
```

---

## ২) বাংলা স্ক্রিপ্ট ও বিট-শিট (রেকর্ড করা VO · `assets/pd2/q1..q5`)

| # | সময় | VO (বাংলা) | স্ক্রিনে |
|---|------|-----------|----------|
| q1 | 0.20–7.60 | *হুক* — কাঁটা কপাল ছুঁয়ে গেছে, পাঁচ সেকেন্ড, আর এক মিলিমিটার হলেই শেষ | `কাঁটা কপাল ছুঁয়ে গেছে` + TIME LEFT 00:06→00:05 |
| q2 | 7.72–19.16 | *ডিডাকশন* — ধাঁধার লাইনটাই চাবিকাঠি, ছোঁলেই মৃত্যু, তাই উত্তর শূন্য | ৩ ধাপের কার্ড + বড় `0` + `TIME — FREEZE` |
| q3 | 19.28–26.60 | *কাউন্টার* — হাত সরিয়ে CANCEL, কিছুই ছোঁব না | FIRE/WATER/GAS প্যানেল + `SPIKES LOCKED` |
| q4 | 26.72–35.02 | *ক্লিফ* — মেঝে কাঁপছে, দেওয়াল খুলছে, নতুন খেলা | অ্যাসিড-জলঘড়ি + `FINAL STAGE ACTIVATED` |
| q5 | 35.14–42.88 | *CTA* — নতুন ধাঁধার উত্তর কমেন্টে, শেষ পর্বে সাবস্ক্রাইব | নতুন ধাঁধা কার্ড + `PART 3` |

**ক্যাপশন (৫টি, গোল্ড হাইলাইট):**
1. `৫ সেকেন্ড — কাঁটা কপাল ছুঁয়ে গেছে` (হাইলাইট: ৫ সেকেন্ড)
2. `ধাঁধার লাইনটাই চাবিকাঠি — ছোঁলেই মৃত্যু` (ছোঁলেই)
3. `হাত সরিয়ে CANCEL — উত্তর: কিছুই ছোঁব না` (CANCEL)
4. `প্রথম ফাঁদ নিষ্ক্রিয় — কিন্তু কলার খোলেনি` (নিষ্ক্রিয়)
5. `নতুন ধাঁধা — উত্তর কমেন্টে, শেষ পর্বে সাবস্ক্রাইব` (কমেন্টে · সাবস্ক্রাইব লাল)

**নতুন ধাঁধা (স্ক্রিনে, VO পড়ে না):**
`আমার কোনো ভর নেই, কিন্তু আমাকে পাত্রে রাখলে পাত্র ফেটে যায়! আমি কে?`

**টাইমলাইন (কোড থেকে):**
```
DUR 45.0 · SHOTS: hook 0.0 · deduce 7.62 · counter 19.18 · clock 26.62
                newpuzzle 35.04 · loop 43.0
KLANK (= counter + 2.55) = 21.73   |   VO শেষ 42.88
```

---

## ৩) ফুল কোড — `pz2_film.py`

```python
"""pz2_film.py — "ধাঁধার মারাত্মক ফাঁদ ধরে ফেলল রায়ান! (Part 2)" — 45s, 1080x1920.

Part 1-এর সেট/কাস্ট রিইউজ: বাঙ্কার, তিন কাঁচের বাক্স, টাইটানিয়াম কলার।
নতুন: স্পাইক কপাল ছোঁয়ানো, টাইম-ফ্রিজ + ৩ ধাপের ডিডাকশন, ধাতব CANCEL প্যানেল,
KLANK-এ কাঁটা আটকে যাওয়া, দেওয়াল খুলে অ্যাসিড-জলঘড়ি, নতুন ধাঁধা + PART 3 ব্যাজ।

    python3 pz2_film.py qa|preview|render|thumb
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
DUR = 45.0
NFR = int(DUR * FPS)
BUILD = P.BUILD
ASSETS = os.path.join(os.path.dirname(P.ASSETS), "pd2")

INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN
RYAN = cel.CHAR["ryan"]

# ---------------------------------------------------------------- VO
ORDER = ["q1", "q2", "q3", "q4", "q5"]
AUD = {}
for c in ORDER:
    with wave.open(os.path.join(ASSETS, "w", c + ".wav")) as w:
        AUD[c] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.045):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


SPAN = {c: _span(AUD[c]) for c in ORDER}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER}
VO, _prev = {}, 0.0
for c in ORDER:
    st = 0.20 if not VO else _prev + 0.12
    VO[c] = round(st, 2)
    _prev = VO[c] + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}

# ---------------------------------------------------------------- শট
SHOTS = [(0.0, "hook"), (VO["q2"] - 0.10, "deduce"), (VO["q3"] - 0.10, "counter"),
         (VO["q4"] - 0.10, "clock"), (VO["q5"] - 0.10, "newpuzzle"), (DUR - 2.0, "loop")]
S0 = {k: v for v, k in SHOTS}
KLANK = S0["counter"] + 2.55


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


def timer2(t):
    if t < S0["deduce"]:
        return 6 - int(t * 0.42)
    if t < S0["counter"]:
        return 3
    if t < KLANK:
        return 3 - int((t - S0["counter"]) * 0.75)
    return max(1, 3 - int((KLANK - S0["counter"]) * 0.75))


def spike_prog(t):
    """কাঁটার উচ্চতা: নামছে → ফ্রিজ → KLANK-এ একটু উপরে লাফিয়ে থেমে যায়।"""
    a = S0["hook"]
    if t < S0["deduce"]:
        return 0.55 + 0.33 * clamp((t - a) / max(0.1, S0["deduce"] - a))
    if t < S0["counter"]:
        return 0.88 + 0.02 * math.sin(t * 2.0)          # প্রায় কপালে
    if t < KLANK:
        return 0.88 + 0.03 * clamp((t - S0["counter"]) / max(0.1, KLANK - S0["counter"]))
    k = clamp((t - KLANK) / 0.35)
    return 0.91 - 0.05 * k                              # KLANK-এ সামান্য উপরে, তারপর স্থির


# ---------------------------------------------------------------- নতুন প্রপ
def control_panel(im, t, reveal=0.0, pressed=0.0, y=1330):
    """বাক্সের নিচের ধাতব কনসোল: FIRE / WATER / GAS + CANCEL খাঁজ।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([70, y, W - 70, y + 200], radius=18, fill=(38, 42, 52, 255),
                        outline=INK, width=8)
    d.rounded_rectangle([86, y + 16, W - 86, y + 184], radius=12, fill=(26, 29, 38, 255),
                        outline=(74, 78, 90), width=4)
    for i, (lab, col) in enumerate((("FIRE", (255, 140, 50)), ("WATER", (80, 180, 255)),
                                    ("GAS", (120, 240, 110)))):
        x = 200 + i * 260
        d.ellipse([x - 56, y + 40, x + 56, y + 152], fill=(16, 18, 24), outline=col, width=5)
        d.ellipse([x - 34, y + 62, x + 34, y + 130], fill=col + (70,))
        K.enl(lay, x - 44, y + 160, lab, 22, col, 1)
    # CANCEL খাঁজ (শুরুতে প্রায় অদৃশ্য, রিভিলে জ্বলে ওঠে)
    a = clamp(reveal)
    cx0, cy0 = 800, y + 62
    d.rounded_rectangle([cx0, cy0, cx0 + 190, cy0 + 76], radius=12,
                        fill=(18, 20, 26, 255), outline=(70 + int(150 * a), 72, 80), width=4)
    K.enl(lay, cx0 + 96, cy0 + 18, "CANCEL", 28,
          (int(120 + 130 * a), int(124 + 60 * a), int(132 + 20 * a)), 2)
    if pressed > 0.02:
        d.rounded_rectangle([cx0 - 6, cy0 - 6, cx0 + 196, cy0 + 82], radius=14,
                            outline=(120, 240, 255, int(220 * pressed)), width=6)
    im.alpha_composite(lay)
    if a > 0.05:
        im = K._glow_add(im.convert("RGB"), 895, cy0 + 38, 260, (90, 210, 255), 0.30 * a).convert("RGBA")
    return im


def blood_forehead(im, x, y, s=1.0, k=1.0):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.line([(x, y), (x + 6 * s, y + 60 * s), (x + 2 * s, y + 130 * s)],
           fill=(176, 20, 24, 255), width=max(3, int(9 * s)))
    d.ellipse([x - 12 * s, y + 108 * s, x + 16 * s, y + 152 * s], fill=(150, 16, 20, 255))
    d.line([(x - 30 * s, y - 6 * s), (x + 44 * s, y + 4 * s)], fill=(140, 14, 18, 255),
           width=max(3, int(7 * s)))
    im.alpha_composite(lay)
    return im


def acid_clock(im, t, prog=1.0, cx=540, cy=1150):
    """প্রাচীন ব্রোঞ্জ জলঘড়ি — নীল অ্যাসিড টগবগ।"""
    a = clamp(prog)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    bw, bh = 300, 400
    d.rounded_rectangle([cx - bw, cy - bh, cx + bw, cy + bh], radius=26,
                        fill=(96, 78, 54, 255), outline=INK, width=9)
    d.rounded_rectangle([cx - bw + 14, cy - bh + 14, cx + bw - 14, cy + bh - 14], radius=20,
                        fill=(56, 48, 38, 255), outline=(140, 118, 84), width=5)
    for rx, ry in ((cx - bw + 34, cy - bh + 34), (cx + bw - 34, cy - bh + 34),
                   (cx - bw + 34, cy + bh - 34), (cx + bw - 34, cy + bh - 34)):
        d.ellipse([rx - 11, ry - 11, rx + 11, ry + 11], fill=(168, 140, 96), outline=INK, width=3)
    for k in range(3):
        yy = cy - bh + 40 + k * 120
        d.line([(cx - bw + 24, yy), (cx + bw - 24, yy)], fill=(70, 66, 58), width=5)
    d.ellipse([cx - 210, cy - 150, cx + 210, cy + 250], fill=(16, 26, 36), outline=(128, 116, 92), width=6)
    # অ্যাসিড
    top = min(cy + 238, cy + 250 - 400 * a)
    d.rounded_rectangle([cx - 172, top, cx + 172, max(top + 8, cy + 246)], radius=16,
                        fill=(46, 160, 228, 236))
    d.ellipse([cx - 172, top - 26, cx + 172, top + 26], fill=(108, 216, 252, 240))
    for k in range(14):
        px = cx - 148 + (k * 71) % 296
        py = top + 20 + ((k * 53 + int(t * 80)) % 200)
        if py < cy + 240:
            r = 6 + 8 * abs(math.sin(t * 3 + k))
            d.ellipse([px - r, py - r, px + r, py + r], fill=(190, 240, 255, 190))
    # স্পাউট + অ্যাসিডের ধারা
    for sg in (-1, 1):
        for k in range(6):
            yy = cy - bh + 60 + k * 56
            d.line([(cx + sg * (bw - 46), yy), (cx + sg * (bw - 18), yy)], fill=(176, 148, 100), width=5)
    d.rounded_rectangle([cx - 40, cy - bh + 10, cx + 40, cy - bh + 70], radius=10,
                        fill=(120, 98, 66), outline=INK, width=5)
    d.line([(cx, cy - bh + 70), (cx, cy - bh + 190)], fill=(150, 226, 255, 220), width=10)
    d.line([(cx - bw + 12, cy - bh + 14), (cx - bw + 12, cy + bh - 14)], fill=(60, 52, 40), width=7)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), cx, top + 60, 460, (60, 180, 250), 0.42).convert("RGBA")
    return im


def wall_open(im, t, k):
    """মাঝের দেওয়াল দুই ভাগে সরে যায়।"""
    if k <= 0.001:
        return im
    dx = int(430 * K.ease(clamp(k)))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([470 - dx, 700, 610 - dx, 1700], fill=(34, 36, 44, 255), outline=INK, width=7)
    d.rectangle([470 + dx, 700, 610 + dx, 1700], fill=(34, 36, 44, 255), outline=INK, width=7)
    im.alpha_composite(lay)
    return im


def step_card(im, t, appear, lines, y0=196, col=GOLD, sub=None):
    a = clamp((t - appear) / 0.30)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    h = 96 + (len(lines) - 1) * 70
    d.rounded_rectangle([60, y0 - 26, W - 60, y0 + h], radius=18, fill=(8, 8, 12, int(212 * a)),
                        outline=col + (int(220 * a),), width=5)
    for i, ln in enumerate(lines):
        B.draw(lay, (W // 2, y0 + i * 70), ln, 46 if i == 0 else 40,
               col if i == 0 else (238, 244, 250), weight=800, anchor="ma")
    if sub:
        B.draw(lay, (W // 2, y0 + h + 16), sub, 30, (150, 220, 255), weight=700, anchor="ma")
    if a < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(lay)
    return im


def big_zero(im, t, appear, cx=540, cy=980):
    a = clamp((t - appear) / 0.35)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    r = 150 * (0.85 + 0.15 * a)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(120, 230, 255, int(230 * a)), width=12)
    K.en(lay, (cx, cy - 96), "0", 250, (235, 250, 255), 2, alpha=int(240 * a))
    im.alpha_composite(lay)
    return K._glow_add(im.convert("RGB"), cx, cy, 340, (110, 220, 255), 0.55 * a).convert("RGBA")


# ---------------------------------------------------------------- শট
def shot_hook(t):
    tt = t
    im = P.bunker(t, 0.45)
    im = P.spikes(im, t, spike_prog(t))
    im = P.chair(im, 520, 1960, 0.92)
    im = K.actor(im, RYAN, x=520, ground=1900, scale=1.05,
                 tint=(255, 150, 140), tint_k=0.22, hit_at=(520, 1200), cool=(96, 66, 96),
                 eyes=1.0 * K.blink(t, 0.12, 0.7), brow=-0.9, mouth=0.45, mshape="AA",
                 tilt=0.18, turn=0.04, head_drop=-10,
                 breath=1.2 + 0.6 * math.sin(t * 8.0), sweat=1.0, sweat_ph=t * 3.2,
                 sway=2.8 * math.sin(t * 3.4),
                 arm_l=(36, 42), arm_r=(-36, 42), fist_l=0.9, fist_r=0.9, shadow=0.0)
    im = P.collar(im, 520, 1900 - 485 * 1.05, 0.30, t, hot=1.0)
    im = blood_forehead(im, 520 - 6, 1198, 1.0)
    im = P.hud_timer(im, timer2(t), t, cx=180, cy=1552, s=0.80, hot=1.0)
    B.draw(im, (W // 2, 210), "কাঁটা কপাল ছুঁয়ে গেছে", 48, (255, 96, 80), weight=800, anchor="ma")
    dx, dy = P.shake(t, 5.0, seed=0.7)
    return P.cam(im, 1.05 + 0.05 * clamp(tt / 7.0), 520 + dx, 1080 + dy)


def shot_deduce(t):
    tt = t - S0["deduce"]
    slow = t * 0.32
    im = P.bunker(t, 0.28)
    im = P.spikes(im, t, spike_prog(t))
    # ভাসমান ধাঁধার লাইন
    lines = ["আমি গতকালের আগে আসি,", "কিন্তু আগামীর পরে যাই।",
             "আমি সবসময় সত্য বলি, কিন্তু", "মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে।",
             "তিনটি রূপে একটি বেছে নাও —", "যা চোখে দেখছ, তা সত্য নয়!"]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i, ln in enumerate(lines):
        hot = (i == 3 and tt > 0.9)
        col = (255, 214, 110) if hot else (120, 170, 200)
        sz = 40 if not hot else 48
        B.draw(lay, (W // 2, 520 + i * 74), ln, sz, col, weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = K.actor(im, RYAN, x=520, ground=1960, scale=1.02,
                 tint=(255, 120, 120), tint_k=0.26, hit_at=(520, 1200), cool=(100, 60, 90),
                 eyes=0.30, brow=-0.85, mouth=0.10, mshape="OO",
                 tilt=0.12, turn=0.04, head_drop=-6,
                 breath=1.2, sweat=1.0, sweat_ph=slow * 2.0, sway=0.4 * math.sin(slow),
                 arm_l=(34, 40), arm_r=(-34, 40), fist_l=0.9, fist_r=0.9, shadow=0.0)
    im = blood_forehead(im, 520 - 6, 1270, 1.0, 1.0)
    im = P.collar(im, 520, 1960 - 485 * 1.02, 0.30, t, hot=1.0)
    im = P.hud_timer(im, timer2(t), t, cx=180, cy=1552, s=0.78, hot=0.5, label="TIME — FREEZE")
    # ৩ ধাপ
    im = step_card(im, t, S0["deduce"] + 1.0,
                   ["“মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে!”"], y0=196, col=(255, 210, 96))
    im = step_card(im, t, S0["deduce"] + 4.2,
                   ["স্পর্শ = মৃত্যু", "তাই কোনো বাক্স ছোঁয়া যাবে না"], y0=170, col=(255, 120, 96))
    if t > S0["deduce"] + 7.4:
        im = big_zero(im, t, S0["deduce"] + 7.4, 540, 1200)
        im = step_card(im, t, S0["deduce"] + 7.6,
                       ["উত্তর: শূন্য — কিছুই ছোঁব না"], y0=196, col=(120, 230, 255))
    # ধীরগতির আবহ: নিচে অন্ধকার ভিনিয়েট
    im = P.red_grade(im, 0.16)
    return P.cam(im, 1.04 + 0.03 * K.ease(tt / 11.0), 520, 1000)


def shot_counter(t):
    tt = t - S0["counter"]
    press = clamp((t - (KLANK - 0.22)) / 0.22)
    im = P.bunker(t, 0.85)
    im = P.spikes(im, t, spike_prog(t))
    im = P.glass_box(im, 240, 742, 118, 126, "fire", t, on=1.0)
    im = P.glass_box(im, 540, 742, 118, 126, "water", t, on=0.9, hot=0.3)
    im = P.glass_box(im, 840, 742, 118, 126, "gas", t, on=1.0)
    im = control_panel(im, t, reveal=clamp((tt - 1.1) / 0.6), pressed=press, y=1400)
    im = P.chair(im, 520, 1990, 0.84)
    im = K.actor(im, RYAN, x=520, ground=1850, scale=0.85,
                 tint=(200, 226, 255), tint_k=0.14, hit_at=(520, 1100), cool=(86, 96, 130),
                 eyes=0.8 * K.blink(t, 0.5, 2.4), brow=-0.3 + 0.2 * press,
                 mouth=0.20, mshape="OO", tilt=0.06, turn=-0.06, head_drop=2,
                 breath=0.9 + 0.3 * math.sin(t * 3.0), sweat=0.85, sweat_ph=t * 2.2,
                 sway=1.2 * math.sin(t * 1.6),
                 arm_l=(14, 20), arm_r=(-74 + 30 * press, 52 - 6 * press),
                 fist_l=0.4, fist_r=0.85, shadow=0.0)
    im = P.collar(im, 520, 1850 - 485 * 0.85, 0.255, t)
    im = blood_forehead(im, 514, 1274, 0.85)
    # CANCEL-এ রাখা হাত
    ha = clamp((tt - 0.9) / 0.5)
    if ha > 0.01:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        hx0 = 760 + 130 * (1 - ha) if press < 0.5 else 862
        d.ellipse([hx0 - 46, 1432, hx0 + 46, 1540], fill=(226, 176, 138), outline=INK, width=6)
        for k in range(3):
            d.rounded_rectangle([hx0 - 34 + k * 26, 1404, hx0 - 14 + k * 26, 1464], radius=10,
                                fill=(232, 182, 144), outline=INK, width=4)
        im.alpha_composite(lay)
    if press > 0:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for k, rr in enumerate((40, 86, 150)):
            d.ellipse([895 - rr * 1.7, 1490 - rr * 0.9, 895 + rr * 1.7, 1490 + rr * 0.9],
                      outline=(140, 240, 255, int(200 * press * (1 - k * 0.3))), width=6)
        im.alpha_composite(lay)
    im = P.hud_timer(im, timer2(t), t, cx=176, cy=1010, s=0.66, hot=0.8)
    if t > KLANK + 0.1:
        a2 = clamp((t - KLANK - 0.1) / 0.4)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([210, 250, 870, 350], radius=16, fill=(8, 10, 14, int(215 * a2)),
                            outline=(120, 240, 255, int(230 * a2)), width=5)
        K.enl(lay, 540 - 168, 278, "SPIKES LOCKED", 46, (150, 245, 255), 2, alpha=int(240 * a2))
        im.alpha_composite(lay)
    dx, dy = P.shake(t, 1.2 + 7.0 * press, seed=2.1)
    return P.cam(im, 1.02 + 0.04 * press, 540 + dx, 980 + dy)


def shot_clock(t):
    tt = t - S0["clock"]
    open_k = clamp((tt - 0.9) / 2.2)
    im = P.bunker(t, 0.55)
    if open_k > 0.02:
        im = acid_clock(im, t, clamp((open_k - 0.15) / 0.85), cx=540, cy=1120)
    im = wall_open(im, t, open_k)
    im = P.chair(im, 380, 2010, 0.80)
    im = K.actor(im, RYAN, x=330, ground=1900, scale=0.82,
                 tint=(180, 220, 255), tint_k=0.16, hit_at=(540, 900), cool=(80, 92, 126),
                 eyes=0.9 * K.blink(t, 0.4, 2.6), brow=-0.35, mouth=0.24, mshape="OO",
                 tilt=-0.06, turn=0.24, head_drop=-4,
                 breath=0.9 + 0.3 * math.sin(t * 3.2), sweat=0.9, sweat_ph=t * 2.4,
                 sway=1.0 * math.sin(t * 1.4),
                 arm_l=(16, 22), arm_r=(-16, 22), fist_l=0.6, fist_r=0.6, shadow=0.0)
    im = P.collar(im, 330, 1900 - 485 * 0.82, 0.246, t)
    im = P.hud_timer(im, timer2(t), t, cx=168, cy=1216, s=0.62, hot=0.4, label="COLLAR — LOCKED")
    if tt > 2.1:
        a2 = clamp((tt - 2.1) / 0.5)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([150, 250, 930, 352], radius=16, fill=(10, 6, 14, int(220 * a2)),
                            outline=(120, 240, 255, int(210 * a2)), width=4)
        K.enl(lay, 540 - 292, 278, "FINAL STAGE ACTIVATED", 40, (140, 240, 255), 2, alpha=int(240 * a2))
        im.alpha_composite(lay)
    dx, dy = P.shake(t, 2.0 + 4.0 * open_k, seed=3.4)
    return P.cam(im, 1.02 + 0.07 * K.ease(tt / 8.0), 540 + dx, 1020 + dy)


def shot_newpuzzle(t):
    tt = t - S0["newpuzzle"]
    rise = clamp(tt / 7.0)
    im = P.bunker(t, 0.45)
    im = acid_clock(im, t, 0.40 + 0.34 * rise, cx=790, cy=980)
    im = P.chair(im, 340, 2010, 0.82)
    im = K.actor(im, RYAN, x=300, ground=1900, scale=0.84,
                 tint=(255, 140, 130), tint_k=0.22, hit_at=(540, 900), cool=(98, 70, 96),
                 eyes=1.0 * K.blink(t, 0.2, 1.2), brow=-0.9, mouth=0.46, mshape="AA",
                 tilt=0.14, turn=0.18, head_drop=-8,
                 breath=1.2 + 0.5 * math.sin(t * 6.5), sweat=1.0, sweat_ph=t * 3.0,
                 sway=2.2 * math.sin(t * 2.8),
                 arm_l=(34, 42), arm_r=(-34, 42), fist_l=0.9, fist_r=0.9, shadow=0.0)
    im = P.collar(im, 300, 1900 - 485 * 0.84, 0.252, t, hot=1.0)
    # নতুন ধাঁধা (বড়)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = clamp((tt - 0.5) / 0.5)
    d.rounded_rectangle([56, 196, W - 56, 632], radius=22, fill=(8, 16, 22, int(238 * a)),
                        outline=(86, 210, 230), width=5)
    d.ellipse([80, 220, 112, 252], fill=(235, 60, 48))
    K.enl(lay, 126, 220, "PUZZLE 02 / 03", 26, (120, 216, 236), 1)
    d.rounded_rectangle([W - 268, 216, W - 84, 276], radius=14, fill=(196, 40, 36))
    K.enl(lay, W - 244, 228, "PART 3", 30, (255, 245, 240), 2)
    for i, ln in enumerate(("আমার কোনো ভর নেই,", "কিন্তু আমাকে পাত্রে রাখলে", "পাত্র ফেটে যায়! আমি কে?")):
        B.draw(lay, (W // 2, 320 + i * 94), ln, 50, (240, 248, 252) if i < 2 else (255, 210, 96),
               weight=800, anchor="ma")
    im.alpha_composite(lay)
    # অ্যাসিড নিচে উঠছে
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    top = 1920 - 300 * rise
    d.rectangle([0, top, W, H], fill=(40, 190, 250, 92))
    for k in range(14):
        px = (k * 149 + int(t * 70)) % W
        d.ellipse([px - 9, top + 8 + (k * 41) % 120, px + 9, top + 26 + (k * 41) % 120],
                  fill=(190, 240, 255, 120))
    im.alpha_composite(lay)
    im = P.red_grade(im, 0.08 + 0.10 * rise)
    return P.cam(im, 1.03 + 0.05 * K.ease(tt / 7.0), 520, 1000)


def shot_loop(t):
    tt = t - (DUR - 2.0)
    if tt < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_hook(0.0)


SHOT_FN = {"hook": shot_hook, "deduce": shot_deduce, "counter": shot_counter,
           "clock": shot_clock, "newpuzzle": shot_newpuzzle, "loop": shot_loop}

# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, S0["deduce"] - 0.15, "৫ সেকেন্ড — কাঁটা কপাল ছুঁয়ে গেছে", ["৫ সেকেন্ড"], []),
    (S0["deduce"], S0["counter"], "ধাঁধার লাইনটাই চাবিকাঠি — ছোঁলেই মৃত্যু", ["ছোঁলেই"], []),
    (S0["counter"], S0["clock"], "হাত সরিয়ে CANCEL — উত্তর: কিছুই ছোঁব না",
     ["CANCEL"], []),
    (S0["clock"], S0["newpuzzle"], "প্রথম ফাঁদ নিষ্ক্রিয় — কিন্তু কলার খোলেনি", ["নিষ্ক্রিয়"], []),
    (S0["newpuzzle"], DUR - 2.1, "নতুন ধাঁধা — উত্তর কমেন্টে, শেষ পর্বে সাবস্ক্রাইব",
     ["কমেন্টে"], ["সাবস্ক্রাইব"]),
]


def draw_caps(im, t):
    if t > DUR - 2.1:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.10:
                al = (t - a) / 0.10
            if t > b - 0.12:
                al = max(0.0, (b - t) / 0.12)
            size = 46
            words = txt.split()
            lines, cur = [], []
            for wd in words:
                test = " ".join(cur + [wd])
                if B.width(test, size) > W - 110 and cur:
                    lines.append(cur)
                    cur = [wd]
                else:
                    cur.append(wd)
            if cur:
                lines.append(cur)
            gap = B.width(" ", size)
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            y0 = 1656 - (len(lines) - 1) * 72
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 72
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(150 * al)))
                xx = x
                for wd in ln:
                    plain = wd.strip("—,.!?“”")
                    col = GOLD if any(plain and plain in k for k in yk) else (252, 250, 248)
                    if any(plain and plain in k for k in rk):
                        col = (255, 120, 96)
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.42).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(23)
    mix = np.zeros(n, np.float32)
    mix += (0.066 * np.sin(2 * np.pi * 48 * t) + 0.040 * np.sin(2 * np.pi * 72 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(1400) / 1400, mode="same") * 0.09).astype(np.float32)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # হাইড্রোলিক মোটর (হুক)
    ln = int((S0["deduce"] + 1.2) * SR)
    x = np.arange(ln) / SR
    hyd = ((np.sin(2 * np.pi * 42 * x) * 0.5 + np.sin(2 * np.pi * 63 * x) * 0.3)
           * (0.55 + 0.45 * np.sin(2 * np.pi * 5.5 * x)))
    hyd = hyd * 0.16 + np.convolve(rng.standard_normal(ln), np.ones(90) / 90, mode="same") * 0.10
    add(hyd, 0.0)
    # বিপ-বিপ
    bt = 0.0
    while bt < S0["deduce"]:
        l2 = int(0.10 * SR)
        x2 = np.arange(l2) / SR
        add(np.sin(2 * np.pi * 1320 * x2) * np.exp(-x2 * 18) * 0.15, bt)
        bt += 0.34
    # মাফলড টিক (টাইম-ফ্রিজ)
    bt = S0["deduce"]
    while bt < S0["counter"]:
        l3 = int(0.09 * SR)
        x3 = np.arange(l3) / SR
        tk = np.sin(2 * np.pi * 420 * x3) * np.exp(-x3 * 34) * 0.18
        add(tk, bt)
        add(tk, bt + 0.28, 0.7)
        bt += 1.0
    # ধাপ কার্ডের হুশ
    for at in (S0["deduce"] + 1.0, S0["deduce"] + 4.2, S0["deduce"] + 7.4):
        l4 = int(0.5 * SR)
        x4 = np.arange(l4) / SR
        sw = np.sin(2 * np.pi * (300 + 900 * x4 / 0.5) * x4) * np.exp(-x4 * 5) * 0.10
        add(sw, at)
    # KLANK
    kl = int(1.1 * SR)
    xk = np.arange(kl) / SR
    clang = (np.sin(2 * np.pi * 168 * xk) * 0.30 + np.sin(2 * np.pi * 271 * xk) * 0.20
             + np.sin(2 * np.pi * 431 * xk) * 0.14) * np.exp(-xk * 6.0)
    clang += np.convolve(rng.standard_normal(kl), np.ones(60) / 60, mode="same") * np.exp(-xk * 22) * 0.7
    add(clang, KLANK)
    # স্বস্তির নিচু কর্ড
    l5 = int(2.2 * SR)
    x5 = np.arange(l5) / SR
    chord = (np.sin(2 * np.pi * 196 * x5) * 0.5 + np.sin(2 * np.pi * 294 * x5) * 0.3
             + np.sin(2 * np.pi * 392 * x5) * 0.2) * np.clip(x5 / 0.4, 0, 1) * np.exp(-x5 * 1.1) * 0.12
    add(chord, KLANK + 0.55)
    # দেওয়াল খোলার রাম্বল
    l6 = int(6.0 * SR)
    x6 = np.arange(l6) / SR
    rum = (np.convolve(rng.standard_normal(l6), np.ones(500) / 500, mode="same") * 0.30
           + np.sin(2 * np.pi * 31 * x6) * 0.10) * np.clip(x6 / 0.6, 0, 1) * np.exp(-x6 * 0.35)
    add(rum, S0["clock"] + 0.9)
    # অ্যাসিড ফুটার হিস
    l7 = int((DUR - S0["clock"]) * SR)
    x7 = np.arange(l7) / SR
    hiss = np.convolve(rng.standard_normal(l7), np.ones(24) / 24, mode="same") * 0.10
    hiss += np.sin(2 * np.pi * 1900 * x7) * 0.02
    add(hiss * np.clip(x7 / 0.8, 0, 1), S0["clock"] + 1.2)
    for k in range(26):                                  # বুদবুদ
        at = S0["clock"] + 1.4 + k * 0.42
        l8 = int(0.12 * SR)
        x8 = np.arange(l8) / SR
        fr = 320 + 240 * ((k * 7) % 5)
        add(np.sin(2 * np.pi * fr * x8) * np.exp(-x8 * 40) * 0.10, at)
    # নতুন ধাঁধা — রিভিল স্টিং
    l9 = int(1.4 * SR)
    x9 = np.arange(l9) / SR
    sting = (np.sin(2 * np.pi * 110 * x9) * 0.5 + np.sin(2 * np.pi * 165 * x9) * 0.3) * np.exp(-x9 * 2.2) * 0.16
    add(sting, S0["newpuzzle"] + 0.45)
    # হার্টবিট
    bt = S0["deduce"]
    rate = 0.72
    while bt < DUR - 2.2:
        for off, g2 in ((0.0, 1.0), (0.17, 0.6)):
            l10 = int(0.17 * SR)
            x10 = np.arange(l10) / SR
            hb = np.sin(2 * np.pi * 54 * x10) * np.exp(-x10 * 26) * 0.50 * g2
            add(hb, bt + off)
        rate = max(0.36, rate - 0.010)
        bt += rate
    # রাইজার
    l11 = int(1.9 * SR)
    x11 = np.arange(l11) / SR
    frq = 110 * (1700 / 110) ** (x11 / 1.9)
    add(np.sin(2 * np.pi * np.cumsum(frq) / SR) * (x11 / 1.9) ** 2.2 * 0.20, DUR - 2.3)
    # VO ডাকিং
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.42, 1.0)
    for c in ORDER:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1400) / 1400, mode="same") * 0.4
        sig = (a + wet * 0.14).astype(np.float32)
        j = int((VO[c] - SPAN[c][0]) * SR)
        if j < 0:
            sig = sig[-j:]
            j = 0
        if j >= n:
            continue
        m = max(0, min(len(sig), n - j))
        if m:
            mix[j:j + m] += sig[:m] * 2.45
    mix = np.tanh(mix * 1.1)
    mix[0:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    mix[-int(0.28 * SR):] *= np.linspace(1, 0, int(0.28 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "pz2-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pz2.mp4")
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
    subprocess.run([ff(), "-y", "-v", "error", "-i", raw, "-i", audio, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    os.remove(raw)
    print("done rc", pr.returncode, "%.2f MB" % (os.path.getsize(out) / 1e6))


def render():
    mix = build_audio()
    _encode(os.path.join(BUILD, "puzzle2-story.mp4"), None, mix)


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pz2_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "puzzle2-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pz2q", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pz2q/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = shot_deduce(16.4).convert("RGBA")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(8):
        d.rectangle([0, 1290 + i * 20, W, 1310 + i * 20], fill=(6, 5, 9, 20 + 30 * i))
    d.rectangle([0, 1450, W, H], fill=(7, 6, 10, 250))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(6)))
    B.draw(im, (W // 2, 1478), "ফাঁদটা ধরে ফেলল রায়ান!", 84, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1606), "উত্তর: কিছুই ছোঁব না", 60, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1700), "নতুন ধাঁধা — উত্তর কমেন্টে", 42, (140, 230, 255), weight=700, anchor="ma")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([W // 2 - 126, 1774, W // 2 + 126, 1850], radius=16, fill=(198, 40, 36))
    im = Image.alpha_composite(im, lay)
    K.enl(im, W // 2 - 92, 1794, "PART 2", 36, (255, 246, 242), 2)
    im.convert("RGB").save(os.path.join(BUILD, "puzzle2-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    if cmd == "qa":
        qa()
    elif cmd == "thumb":
        thumb()
    elif cmd == "preview":
        preview()
    else:
        render()
```

---

## ৪) চালানোর নিয়ম

```bash
pip install --break-system-packages numpy pillow imageio-ffmpeg uharfbuzz freetype-py
cd stickman-studio

python3 pz2_film.py qa        # ১৮টি ফ্রেম /tmp/pz2q/ — কনট্যাক্ট শিট দেখে লেআউট যাচাই
python3 pz2_film.py preview   # প্রথম ১৮ সেকেন্ড দ্রুত প্রিভিউ
python3 pz2_film.py render    # ফুল ৪৫ সেকেন্ড → build/puzzle2-story.mp4  (~৬-১৩ মিন)
python3 pz2_film.py thumb     # build/puzzle2-thumb.png
```

**নির্ভরতা:** `pd_film.py` (বাঙ্কার/স্পাইক/চেয়ার/কলার/HUD/cam/shake/red_grade),
`cel.py` (`cel.CHAR["ryan"]`), `bk_film.py` (actor rig, glow, enl/enr, ease, blink),
`bntext.py` (বাংলা টেক্সট), `dd_film.py` (clamp, ff, vignette)।
