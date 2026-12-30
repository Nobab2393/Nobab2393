# ANY-VIDEO STYLE KIT — 2D cel-shaded বাংলা শর্টস (প্রম্পট + ফুল কোড)

> **কী:** এই একটাই ডক দিয়ে **যেকোনো গল্প/বিষয়** থেকে একই স্টাইলের 45-সেকেন্ডের ভিডিও বানানো যায় — ১০৮০×১৯২০, 24 fps, বাংলা ভয়েস-ওভার, ইংরেজি টেকনিক্যাল UI, সিমলেস লুপ।
> **কীভাবে:** ① নিচের MASter PROMPT এজেন্টকে দাও (বা নিজে প্রম্পট হিসেবে ব্যবহার করো) → ② `film_template.py`-এর `STORY` ডিক্ট পূরণ করো → ③ `python3 film_template.py render`।
> **ভিত্তি:** এই স্টাইলেই বানানো শেষ দুটি ভিডিও — `build/puzzle-story.mp4` (Part 1) ও `build/puzzle2-story.mp4` (Part 2)।

**ফাইল ম্যাপ**

| ফাইল | কাজ |
|---|---|
| `film_template.py` | ⭐ জেনেরিক টেমপ্লেট — শুধু `STORY` এডিট করলেই নতুন ভিডিও |
| `pz2_film.py` | রেফারেন্স ফিল্ম (Part 2) — জটিল শট/প্রপ/ক্যামেরার উদাহরণ |
| `pd_film.py` | সেট+প্রপ লাইব্রেরি (বাঙ্কার, স্পাইক, চেয়ার, কাঁচের বাক্স, কলার, HUD, ক্যাম, শেক, গ্রেড) |
| `cel.py` | ক্যারেক্টার ডিজাইন (cel-shaded faces/bodies) |
| `bk_film.py` | অ্যাক্টর রিগ (পোজ/এক্সপ্রেশন/লাইট), গ্লো, ইংরেজি টেক্সট |
| `bntext.py` | বাংলা টেক্সট রেন্ডার (uharfbuzz + freetype) |
| `dd_film.py` | হেল্পার (clamp, ease, vignette, ff) |

---

## ১) MASTER PROMPT (verbatim · যেকোনো ভিডিওর জন্য)

```
MASTER PROMPT — "CEL-SHADED EXPLAINER SHORTS" · ANY STORY → 45s FILM, PURE PYTHON

ROLE
You are my animation studio AND my render engineer. You never "describe" a video and
you never generate footage with a model — you write a deterministic Python renderer
(Pillow + numpy + ffmpeg) that draws every single frame. Same code = same MP4, always.
I give you a story, a fact, a product, a riddle, a news item — you turn it into a
45-second vertical film in this exact style.

DELIVERABLE (never change)
- 1080x1920, 24 fps, exactly 45.0 s (1080 frames), H.264 yuv420p crf 20,
  AAC 48 kHz mono 192 kbps, +faststart, under ~15 MB.
- Seamless loop: the LAST frame must be pixel-identical to the FIRST frame
  (assert frame(0) ~ frame(DUR - 1/24), diff bbox is None).
- One 1080x1920 thumbnail: 3 Bangla lines + a red badge (PART N / EP N).
- Bangla captions burned in at the bottom, ONE word highlighted gold per caption.
- Everything written into the repo, rendered, verified, committed, presented.

LANGUAGE
- Narration: Bangla, one fixed voice per series, calm suspenseful delivery, 5 lines max.
- On-screen UI/HUD: English only (TIME LEFT, CANCEL, SPIKES LOCKED, FINAL STAGE...).
- Body text on screen: Bangla, word-for-word from the script — never paraphrase.

VISUAL BIBLE (the look — locked)
- 2D cel-shaded flat vector: thick black outlines (8 px @1080), hard-edged cel
  shadows, zero gradients except glows, limited palette:
  charcoal blue-grey set (#232b33), cold cyan rim (#7ce6ff), warning red (#c82834),
  bronze/brass machinery (#6a5540), gold for emphasis (#ffc864).
- Depth = layers: back wall panels → props → character → foreground vignette + dust.
- Lighting: one cold key from above-left, a cyan rim on the subject, red accent light
  where the danger is. Add bloom (K._glow_add) on screens, acid, LEDs.
- Camera is NEVER static: slow push-in (1.02 → 1.10), tiny handheld shake
  (P.shake), occasional whip on an impact. Vignette 0.42 on every frame.

CHARACTER SYSTEM
- ONE hero per episode, original design (cel.CHAR["<id>"]): round head, big readable
  eyes, simple mouth shapes (AA/OO), hair and a single colour identifier.
- Always alive: blink every 2–4 s, breathing, sweat drops, 2–4 px sway, head turns
  to whatever he looks at. No frozen frame longer than 1.5 s.
- Emotion is set by params (eyes, brow, mouth, mshape, tilt, turn, head_drop) — reuse
  the same rig, never redraw the face freehand.
- A "Game Master"/narrator has NO body and NO face: only on-screen text + voice.

45-SECOND FORMULA (works for any topic)
  0.0-7.5   HOOK      the single most shocking frame of the whole video + a countdown
  7.5-19    PROOF     the evidence/explanation in 3 on-screen steps, time-freeze,
                      muffled audio, giant symbol of the conclusion
  19-27     TURN      the counter-move / twist / decision — one loud SFX hit
  27-43     ESCALATE  new stake, new question, rising rumble, red grade
  43-45     LOOP      white flash → hard cut to frame 0 (no "to be continued" card)

CONTENT RULES
- Text on screen: max 6 lines, max ~26 Bangla characters per line, 46-50 px, 800 weight.
- Every caption must add information, not repeat the VO.
- Never reveal the answer of a puzzle unless the user approved that step.
- Every episode ends on an open question (comment bait) — the CTA lives in the
  caption/text, never in a separate card.

AUDIO (all synthesized with numpy — no external SFX library)
- Bed: 48/72 Hz sub drone + low-passed noise, ducked 55% under the voice.
- Beat hits: 62 Hz thump at each shot start; whoosh on each text card.
- Tension: heartbeat (0.72 s → 0.36 s) + a 110→1700 Hz riser into the loop.
- Voice chain: VO ×2.45, 14% convolution room, tanh soft-clip, normalize peak 0.88.
- 48000 Hz mono, fade in 0.25 s, fade out 0.28 s.

QA PROTOCOL (mandatory)
1. Render 18 frames → contact sheet → LOOK at it before and after every patch.
2. Check: shot boundaries on VO lines, countdown monotonic, no text collision, no
   character hidden behind props, loop diff None, audio 45.00 s, peak <= 0.9.
3. Full render only after the sheet is clean; run it as a background process (~6-13 min).
4. Report: duration, size, codec, loop check, commit hash, raw link.

TECH NOTES
- PIL needs int() for every dynamic colour/coordinate.
- ffmpeg is not on PATH → imageio_ffmpeg.get_ffmpeg_exe(); no -vsync in v9, use
  -fps_mode passthrough.
- Bangla shaping: uharfbuzz + freetype-py (bntext.B.draw / B.width, anchor ma/la).
- Pipe raw RGB24 into ffmpeg stdin, progress log every 120 frames.

IF I GIVE YOU A TOPIC (not a script)
Write the 5 Bangla VO lines first (hook / proof / turn / escalate / question),
then the 5 captions, then the beat table with timestamps, then the code.
Ask me only about: the subject's name/design, the voice, and the final question.
```

---

## ২) যেকোনো ভিডিও বানানোর ৬ ধাপ

1. **গল্প ঠিক করো** — ৫টি বাংলা লাইন: হুক, প্রমাণ, টুইস্ট, এস্কালেশন, প্রশ্ন। (প্রতি লাইন ৩–৫ সেকেন্ড।)
2. **ভয়েস বসাও** — `assets/<slug>/w/q1..q5.wav` (48 kHz mono)। ভয়েস না থাকলেও চলবে: টেমপ্লেট `vo_len` দিয়ে প্লেসহোল্ডার টোন বাজায়, তাই লেআউট আগে ঠিক করে পরে VO বসানো যায়।
3. **`STORY` পূরণ করো** (`film_template.py`):
   ```python
   STORY = dict(
       slug="my-story", dur=45.0,
       vo_dir="assets/my-story/w", vo_keys=["q1","q2","q3","q4","q5"],
       vo_len=[7.4, 11.4, 7.3, 8.3, 7.7],
       char="ryan", title=["বড় টাইটেল", "সাব-টাইটেল"],
       hud=("TIME LEFT", 6, 1),
       beats=[("open","q1","ক্যাপশন",["হাইলাইট"],[],), ...])
   ```
4. **শট বাছো** — `open` (হিরো + টাইটেল), `card` (৩ ধাপের টেক্সট), `prop` (প্রপ/প্রমাণ), `loop` (লুপ-আউট)। জটিল কিছু লাগলে `pz2_film.py` থেকে শট ফাংশন কপি করে বদলাও।
5. **যাচাই করো** — `qa` → `/tmp/tplq` শিট দেখো → লেআউট ঠিক করে আবার।
6. **রেন্ডার** — `python3 film_template.py render` + `thumb`.

**চালানো:**
```bash
pip install --break-system-packages numpy pillow imageio-ffmpeg uharfbuzz freetype-py
cd stickman-studio
python3 film_template.py qa        # ১৮ ফ্রেম
python3 film_template.py preview   # প্রথম ১৮ সেকেন্ড
python3 film_template.py render    # ফুল ৪৫ সেকেন্ড → build/<slug>.mp4
python3 film_template.py thumb     # build/<slug>-thumb.png
```

---

## ৩) ফুল কোড — `film_template.py` (জেনেরিক টেমপ্লেট)

```python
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
```

---

## ৪) ফুল কোড — `pz2_film.py` (রেফারেন্স ফিল্ম · Part 2)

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

## ৫) ফুল কোড — `pd_film.py` (সেট ও প্রপ লাইব্রেরি)

```python
"""pd_film.py — "এই ধাঁধার উত্তর ভুল হলেই মৃত্যু! (Part 1)" — 45s, 1080x1920.

বাঙ্কার, ধাতব চেয়ারে বাঁধা রায়ান, গলায় টাইটানিয়াম কলার + টাইমার,
সামনে ডিসপ্লে বোর্ডে ধাঁধা, তিনটি কাঁচের বাক্স (আগুন/পানি/বিষাক্ত গ্যাস),
ভুল উত্তরে লাল অ্যালার্ম, শেষে স্পাইক-সিলিং নেমে আসা — তারপর সিমলেস লুপ।

    python3 pd_film.py qa|preview|render|thumb
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import bk_film as K
import bntext as B
import cel
from dd_film import clamp, ff, vignette

W, H = 1080, 1920
FPS, SR = 24, 48000
DUR = 45.0
NFR = int(DUR * FPS)
BUILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")
ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "pd")

INK = (14, 12, 18)
RED = (255, 62, 52)
GOLD = (255, 206, 64)
CYAN = (120, 216, 255)

# ---------------------------------------------------------------- কাস্ট
cel.CHAR["ryan"] = dict(
    skin=(226, 176, 138), hair=(26, 24, 30), shirt=(62, 92, 104),
    pant=(44, 48, 58), shoe=(30, 30, 36), style="short",
    beard=(58, 44, 40),
)

# ---------------------------------------------------------------- VO
ORDER = ["p1", "p2", "p3", "p4", "p5"]
AUD = {}
for c in ORDER:
    p = os.path.join(ASSETS, "w", c + ".wav")
    with wave.open(p) as w:
        n = w.getnframes()
        AUD[c] = np.frombuffer(w.readframes(n), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.045):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


SPAN = {c: _span(AUD[c]) for c in ORDER}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER}

VO = {}
_prev = 0.0
for c in ORDER:
    st = max(0.20 if not VO else _prev + 0.14, _prev + 0.14)
    VO[c] = round(st, 2)
    _prev = VO[c] + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}
DUR_REAL = max(DUR, _prev + 0.35)

# ---------------------------------------------------------------- শট
SHOTS = [(0.0, "hook"), (VO["p2"] - 0.10, "setup"), (VO["p3"] - 0.10, "puzzle"),
         (VO["p3"] + 5.9, "think"), (VO["p3"] + 11.0, "boxes"),
         (VO["p4"] - 0.10, "wrong"), (VO["p5"] - 0.10, "cliff"), (DUR - 2.0, "loop")]
S0 = {k: v for v, k in SHOTS}


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


# ---------------------------------------------------------------- হেল্পার
def timer_val(t):
    """কলারের টাইমার — শট অনুযায়ী নামে।"""
    if t < S0["setup"]:
        return 45 - int(t * 1.02)
    if t < S0["puzzle"]:
        return int(39 - (t - S0["setup"]) * 1.05)
    if t < S0["wrong"]:
        return int(33 - (t - S0["puzzle"]) * 0.95)
    if t < S0["cliff"]:
        return int(18 - (t - S0["wrong"]) * 0.54)
    k = clamp((t - S0["cliff"]) / max(0.1, DUR - 2.0 - S0["cliff"]))
    return max(0, int(round(10 * (1 - k))))


def mmss(v):
    v = max(0, int(v))
    return "%02d:%02d" % (v // 60, v % 60)


def shake(t, amp, seed=0.0):
    return (amp * math.sin(t * 37.0 + seed) + amp * 0.6 * math.sin(t * 91.0 + seed * 2),
            amp * math.cos(t * 43.0 + seed) + amp * 0.5 * math.cos(t * 113.0 + seed))


def bunker(t, glow_k=1.0):
    """অন্ধকার কনক্রিট বাঙ্কার — উপরে ঝোলা ল্যাম্প, পাইপ, কেবল।"""
    im = Image.new("RGBA", (W, H), (16, 18, 26, 255))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    # দেয়ালের স্ল্যাব
    for i in range(0, W + 300, 270):
        d.rectangle([i - 40, 0, i + 230, H], fill=(22, 25, 34, 255))
        d.line([(i + 230, 0), (i + 230, H)], fill=(13, 15, 22, 255), width=6)
    for j in range(0, H, 300):
        d.line([(0, j), (W, j)], fill=(13, 15, 22, 255), width=5)
    # পাইপ
    d.rectangle([70, 120, 96, H], fill=(38, 42, 52), outline=(12, 14, 20), width=4)
    d.rectangle([980, 60, 1008, H], fill=(38, 42, 52), outline=(12, 14, 20), width=4)
    d.rectangle([0, 210, W, 250], fill=(34, 38, 48), outline=(12, 14, 20), width=4)
    # ঝোলা কেবল
    for k in range(5):
        x0 = 150 + k * 190
        d.arc([x0, 40, x0 + 300, 320], 200, 340, fill=(30, 33, 42), width=7)
    im.alpha_composite(lay)
    # ল্যাম্পের আলো
    im = K._glow_add(im.convert("RGB"), 540, 210, 760, (120, 156, 210), 0.30 * glow_k).convert("RGBA")
    im = K.dust(im, t, 0.45, (190, 210, 240))
    return im


def hud_timer(im, val, t, cx=214, cy=1700, s=1.0, hot=1.0, label="TIME LEFT"):
    """স্ক্রিনে বড় টাইমার (HUD)।"""
    w2, h2 = 330 * s, 190 * s
    col = (255, 64, 48) if val > 10 else (255, 150, 40)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([cx - w2 / 2, cy - h2 / 2, cx + w2 / 2, cy + h2 / 2],
                        radius=int(20 * s), fill=(8, 8, 12, 235), outline=(74, 74, 88),
                        width=max(3, int(5 * s)))
    K.enl(lay, int(cx - w2 / 2 + 26 * s), int(cy - h2 / 2 + 16 * s), label,
          int(24 * s), (150, 154, 170), 1)
    K.en(lay, (cx, cy - 12 * s), mmss(val), int(96 * s), col, 2)
    im.alpha_composite(lay)
    if hot > 0.05:
        im = K._glow_add(im.convert("RGB"), cx, cy, 300 * s, col, 0.26 * hot).convert("RGBA")
    return im


def collar(im, x, y, s, t, hot=1.0):
    """গলার টাইটানিয়াম কলার (টাইমার আলাদা HUD-তে)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x - 132 * s, y - 54 * s, x + 132 * s, y + 54 * s],
              fill=(52, 54, 64), outline=INK, width=max(4, int(8 * s)))
    d.ellipse([x - 116 * s, y - 40 * s, x + 116 * s, y + 40 * s],
              fill=(22, 22, 28), outline=(84, 86, 98), width=max(3, int(5 * s)))
    for sg in (-1, 1):
        d.ellipse([x + sg * 116 * s - 13 * s, y - 36 * s, x + sg * 116 * s + 13 * s, y + 36 * s],
                  fill=(104, 106, 118), outline=INK, width=max(2, int(4 * s)))
    led = (255, 70, 56) if hot > 0.5 else (255, 170, 80)
    r = 9 * s + 1.5 * math.sin(t * 10.0) * s
    d.ellipse([x - r, y + 46 * s - r, x + r, y + 46 * s + r], fill=led)
    im.alpha_composite(lay)
    return K._glow_add(im.convert("RGB"), x, y + 46 * s, 120 * s, led, 0.35).convert("RGBA")


def laser(im, t, target, on=1.0):
    """লেজার বিম + কপালে লাল বিন্দু।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    al = int(255 * clamp(on))
    x1, y1 = target
    d.line([(-60, target[1] - 520), (x1, y1)], fill=(255, 40, 44, int(120 * on)), width=4)
    d.line([(W + 60, target[1] - 300), (x1, y1)], fill=(255, 40, 44, int(90 * on)), width=3)
    im.alpha_composite(lay)
    r = 26 + 5 * math.sin(t * 9.0)
    gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([x1 - r * 3, y1 - r * 3, x1 + r * 3, y1 + r * 3],
                               fill=(255, 40, 40, int(90 * on)))
    im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(26)))
    d = ImageDraw.Draw(im)
    d.ellipse([x1 - r * 0.42, y1 - r * 0.42, x1 + r * 0.42, y1 + r * 0.42],
              fill=(255, 90, 80, al))
    d.ellipse([x1 - r * 0.16, y1 - r * 0.16, x1 + r * 0.16, y1 + r * 0.16],
              fill=(255, 245, 240, al))
    return im


def board(im, t, alpha=1.0, mode="riddle", glitch=0.0, start=None):
    """বড় ডিসপ্লে বোর্ড — রিডল / ভুল উত্তর।"""
    x0, y0, x1, y1 = 60, 120, W - 60, 812
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0 - 16, y0 - 16, x1 + 16, y1 + 16], radius=28,
                        fill=(12, 14, 18, 255), outline=(58, 62, 74), width=6)
    if mode == "error":
        bg = (52, 10, 10)
        edge = (255, 60, 50)
    else:
        bg = (10, 20, 26)
        edge = (86, 200, 220)
    d.rounded_rectangle([x0, y0, x1, y1], radius=20, fill=bg + (250,), outline=edge, width=5)
    # স্ক্যানলাইন
    for yy in range(y0 + 6, y1, 8):
        d.line([(x0 + 6, yy), (x1 - 6, yy)], fill=(255, 255, 255, 10), width=2)
    # সাইকো চোখ (লোগো)
    ex, ey = 132, y0 + 96
    d.ellipse([ex - 56, ey - 38, ex + 56, ey + 38], fill=(16, 18, 22), outline=edge, width=4)
    d.ellipse([ex - 20, ey - 20, ex + 20, ey + 20], fill=(235, 60, 48))
    d.ellipse([ex - 7, ey - 7, ex + 7, ey + 7], fill=(10, 8, 10))
    K.enl(lay, ex + 84, ey - 26, "GAME MASTER", 30, edge, 1)
    K.enl(lay, ex + 84, ey + 12, "PUZZLE 01 / 03", 24, (150, 172, 186), 1)
    # রিডল লেখা
    if mode == "error":
        lines = ["ভুল উত্তর!", "শাস্তি কার্যকর হচ্ছে"]
        cols = [(255, 76, 64), (255, 190, 120)]
        sizes = [66, 54]
        yy = y0 + 240
        for ln, cl, sz in zip(lines, cols, sizes):
            B.draw(lay, (W // 2, yy), ln, sz, cl, weight=800, anchor="ma")
            yy += sz + 46
        K.enl(lay, W // 2 - 150, y1 - 96, "SYSTEM ERROR", 40, (255, 80, 70), 6)
    else:
        lines = ["আমি গতকালের আগে আসি,", "কিন্তু আগামীর পরে যাই।",
                 "আমি সবসময় সত্য বলি, কিন্তু", "মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে।",
                 "তিনটি রূপে একটি বেছে নাও —", "যা চোখে দেখছ, তা সত্য নয়!"]
        yy = y0 + 196
        for li, ln in enumerate(lines):
            t0 = S0["puzzle"] + 0.7 if start is None else start
            a2 = clamp((t - (t0 + li * 0.55)) / 0.35)
            if a2 <= 0:
                continue
            cl = (240, 248, 250) if li < 4 else (255, 208, 96)
            B.draw(lay, (W // 2, yy), ln, 38, cl, weight=800, anchor="ma")
            yy += 76
            if li == 3:
                yy += 10
    sy = y0 + ((t * 190) % (y1 - y0))
    d.line([(x0 + 6, sy), (x1 - 6, sy)], fill=(150, 240, 255, 90), width=4)
    if alpha < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
    im.alpha_composite(lay)
    if glitch > 0.02:
        dx = int(14 * glitch * math.sin(t * 60))
        band = im.crop((0, y0, W, y1)).convert("RGB")
        im.paste(ImageChops.offset(band, dx, 0), (0, y0))
    return im


def mini_riddle(im, t, x0=566, y0=520, x1=1050, y1=1010):
    """ছোট রিডল-প্যানেল — ধাঁধা স্ক্রিনে ধরে রাখে (রিটেনশন)।"""
    lines = ["আমি গতকালের আগে আসি,", "কিন্তু আগামীর পরে যাই।",
             "আমি সবসময় সত্য বলি, কিন্তু", "মানুষ আমাকে ছুঁলেই মৃত্যু ঘটে।",
             "তিনটি রূপে একটি বেছে নাও —", "যা চোখে দেখছ, তা সত্য নয়!"]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0, y0, x1, y1], radius=16, fill=(8, 16, 20, 232),
                        outline=(86, 200, 220), width=4)
    d.ellipse([x0 + 18, y0 + 20, x0 + 46, y0 + 48], fill=(235, 60, 48))
    K.enl(lay, x0 + 58, y0 + 22, "PUZZLE 01 / 03", 20, (120, 216, 236), 1)
    beat = int(t * 1.6) % 6
    for li, ln in enumerate(lines):
        col = (255, 208, 96) if li == beat else (232, 240, 246)
        if li >= 4 and li != beat:
            col = (240, 210, 150)
        B.draw(lay, ((x0 + x1) // 2, y0 + 96 + li * 66), ln, 26, col, weight=700, anchor="ma")
    im.alpha_composite(lay)
    return im


def glass_box(im, cx, cy, w2, h2, kind, t, on=0.0, hot=0.0):
    """কাঁচের বাক্স — আগুন / পানি / গ্যাস।"""
    col = {"fire": (255, 132, 40), "water": (70, 170, 255), "gas": (120, 240, 110)}[kind]
    # চেইন
    d = ImageDraw.Draw(im)
    for sg in (-1, 1):
        for k in range(int(h2 / 26)):
            yy = cy - h2 - k * 26
            if yy < 120:
                break
            d.ellipse([cx + sg * w2 * 0.66 - 7, yy - 9, cx + sg * w2 * 0.66 + 7, yy + 9],
                      outline=(120, 124, 136), width=3)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dd = ImageDraw.Draw(lay)
    inner = [cx - w2, cy - h2, cx + w2, cy + h2]
    dd.rounded_rectangle(inner, radius=16, fill=col + (34,), outline=(196, 210, 220), width=5)
    dd.line([(cx - w2 + 10, cy - h2 + 12), (cx - w2 + 40, cy + h2 - 10)],
            fill=(255, 255, 255, 40), width=8)
    # ভেতরের পদার্থ
    a = clamp(on)
    if kind == "water":
        top = cy + h2 - (2 * h2) * a
        dd.rectangle([cx - w2 + 6, top, cx + w2 - 6, cy + h2 - 6], fill=(46, 120, 210, 235))
        for k in range(3):
            yy2 = top + 20 + k * 34 + 5 * math.sin(t * 2 + k)
            dd.arc([cx - w2 + 30, yy2, cx + w2 - 30, yy2 + 26], 200, 340,
                   fill=(170, 220, 255, 200), width=5)
    elif kind == "fire":
        for k in range(7):
            fx = cx - w2 + 26 + k * (2 * w2 - 52) / 6
            fh = (h2 * 0.7) * a * (0.55 + 0.45 * math.sin(t * 9 + k * 1.7))
            dd.polygon([(fx - 22, cy + h2 - 10), (fx, cy + h2 - 10 - fh), (fx + 22, cy + h2 - 10)],
                       fill=(255, int(140 + 40 * math.sin(t * 7 + k)), 40, 235))
        dd.rectangle([cx - w2 + 6, cy + h2 - 30, cx + w2 - 6, cy + h2 - 6], fill=(120, 40, 20, 220))
    else:
        dd.rectangle([cx - w2 + 6, cy - h2 + 6, cx + w2 - 6, cy + h2 - 6], fill=(70, 190, 90, 90))
        for k in range(9):
            px = cx - w2 + 24 + (k * 97) % (2 * w2 - 48)
            py = cy - h2 + 30 + ((k * 137 + int(t * 40)) % (2 * h2 - 60))
            dd.ellipse([px - 13, py - 13, px + 13, py + 13], fill=(150, 250, 130, 160))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), cx, cy, 300, col, 0.28 + 0.5 * hot).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([cx - w2, cy - h2, cx + w2, cy + h2], radius=16,
                        outline=(210, 226, 234) + (255,), width=5)
    # লেবেল
    lab = {"fire": "আগুন", "water": "পানি", "gas": "বিষাক্ত গ্যাস"}[kind]
    B.draw(im, (cx, cy + h2 + 26), lab, 40, (238, 244, 250), weight=800, anchor="ma")
    return im


def chair(im, x, ground, s=1.0):
    """ধাতব চেয়ার।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    metal = (58, 62, 72)
    d.rectangle([x - 150 * s, ground - 430 * s, x + 150 * s, ground - 360 * s],
                fill=metal, outline=INK, width=6)
    d.rectangle([x - 150 * s, ground - 900 * s, x + 150 * s, ground - 820 * s],
                fill=metal, outline=INK, width=6)
    for sg in (-1, 1):
        d.rectangle([x + sg * 140 * s - 12 * s, ground - 900 * s,
                     x + sg * 140 * s + 12 * s, ground], fill=(44, 48, 58), outline=INK, width=5)
    d.rectangle([x - 160 * s, ground - 60 * s, x + 160 * s, ground - 34 * s],
                fill=(40, 44, 52), outline=INK, width=5)
    im.alpha_composite(lay)
    return im


def spikes(im, t, prog):
    """সিলিং থেকে নামা স্পাইক-প্লেট।"""
    yb = -380 + prog * 1560
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([40, yb - 300, W - 40, yb], fill=(40, 44, 54), outline=INK, width=8)
    for k in range(9):
        xx = 96 + k * 112
        d.polygon([(xx - 44, yb), (xx, yb + 150), (xx + 44, yb)], fill=(150, 156, 170),
                  outline=INK, width=5)
        d.polygon([(xx - 16, yb), (xx, yb + 120), (xx + 8, yb)], fill=(214, 220, 232))
    for sg in (-1, 1):
        d.rectangle([150 + (0 if sg < 0 else W - 330), yb - 300, 180 + (0 if sg < 0 else W - 330), yb],
                    fill=(70, 74, 86), outline=INK, width=5)
    im.alpha_composite(lay)
    return im


def red_grade(im, k):
    if k <= 0.01:
        return im
    rgb = im.convert("RGB")
    r, g, b = rgb.split()
    r = r.point(lambda v: min(255, int(v * (1 + 0.55 * k))))
    g = g.point(lambda v: int(v * (1 - 0.45 * k)))
    b = b.point(lambda v: int(v * (1 - 0.35 * k)))
    out = Image.merge("RGB", (r, g, b))
    ov = Image.new("RGB", out.size, (150, 12, 8))
    return Image.blend(out, ov, 0.22 * k).convert("RGBA")


# ---------------------------------------------------------------- শট ফাংশন
def shot_hook(t):
    tt = t
    im = Image.new("RGBA", (W, H), (7, 7, 10, 255))
    im = K._glow_add(im.convert("RGB"), 540, 640, 780, (40, 28, 34), 0.40).convert("RGBA")
    z = 1.0 + 0.04 * K.ease(clamp(tt / 5.0))
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=1884, scale=2.20,
                 tint=(255, 186, 168), tint_k=0.18, hit_at=(540, 300), cool=(88, 88, 118),
                 eyes=0.75 * K.blink(t, 0.3, 2.2), brow=-0.55, mouth=0.20, mshape="OO",
                 tilt=0.02, turn=0.0, head_drop=4, breath=0.6 + 0.4 * math.sin(t * 3.4),
                 sweat=0.5, sweat_ph=t * 1.4, sway=1.0 * math.sin(t * 1.2),
                 arm_l=(6, 10), arm_r=(-6, 10), fist_l=0.25, fist_r=0.25, shadow=0.0)
    im = collar(im, 540, 1884 - 485 * 2.20, 0.66, t, hot=1.0)
    im = laser(im, t, (540, 438), on=clamp((t - 0.20) / 0.35))
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    B.draw(im, (W // 2, 118), "শুরু হচ্ছে", 44, (255, 96, 84), weight=800, anchor="ma")
    dx, dy = shake(t, 3.2 if t < 6.0 else 1.2)
    return cam(im, 1.0, 540 + dx, 900 + dy)


def shot_setup(t):
    tt = t - S0["setup"]
    im = bunker(t)
    im = board(im, t, alpha=clamp((tt - 0.35) / 0.5), mode="riddle", start=S0["setup"] + 0.70)
    im = glass_box(im, 236, 986, 128, 140, "fire", t, on=1.0)
    im = glass_box(im, 540, 986, 128, 140, "water", t, on=0.72)
    im = glass_box(im, 844, 986, 128, 140, "gas", t, on=1.0)
    im = chair(im, 540, 1930, 0.94)
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=1900, scale=0.92,
                 tint=(190, 214, 255), tint_k=0.14, hit_at=(540, 200), cool=(86, 96, 130),
                 eyes=0.9 * K.blink(t, 0.6, 3.0), brow=-0.35, mouth=0.12, mshape="OO",
                 tilt=0.05, turn=0.0, head_drop=10, breath=0.6 + 0.4 * math.sin(t * 2.6),
                 sweat=0.45, sweat_ph=t, sway=1.4 * math.sin(t * 0.9),
                 arm_l=(16, 22), arm_r=(-16, 22), fist_l=0.5, fist_r=0.5, shadow=0.0)
    im = collar(im, 540, 1900 - 485 * 0.92, 0.276, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    return cam(im, 1.02 + 0.05 * K.ease(tt / 5.0), 540, 1040)


def shot_puzzle(t):
    tt = t - S0["puzzle"]
    im = bunker(t, 0.7)
    im = board(im, t, alpha=1.0, mode="riddle", glitch=0.25 if tt < 0.5 else 0.06)
    # বোর্ডের নিচে রায়ানের মাথা
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=2010, scale=0.90,
                 tint=(150, 200, 240), tint_k=0.16, hit_at=(540, 900), cool=(70, 84, 120),
                 eyes=0.85 * K.blink(t, 0.4, 2.6), brow=-0.5, mouth=0.1, mshape="OO",
                 tilt=0.04, turn=0.0, head_drop=4, breath=0.5 + 0.5 * math.sin(t * 2.2),
                 sweat=0.55, sweat_ph=t * 1.2, sway=1.0 * math.sin(t * 1.1),
                 arm_l=(8, 12), arm_r=(-8, 12), fist_l=0.3, fist_r=0.3, shadow=0.0)
    im = collar(im, 540, 2010 - 485 * 0.90, 0.270, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    return cam(im, 1.02 + 0.06 * K.ease(tt / 6.0), 540, 950)


def shot_think(t):
    tt = t - S0["think"]
    im = bunker(t, 0.55)
    im = K._glow_add(im.convert("RGB"), 800, 700, 520, (70, 130, 210), 0.22).convert("RGBA")
    im = K.actor(im, cel.CHAR["ryan"], x=470, ground=2000, scale=1.52,
                 tint=(160, 206, 255), tint_k=0.16, hit_at=(760, 720), cool=(78, 92, 132),
                 eyes=0.55 * K.blink(t, 0.2, 1.6), brow=-0.6, mouth=0.06, mshape="OO",
                 tilt=0.10 + 0.02 * math.sin(t * 4.0), turn=0.18, head_drop=6,
                 breath=0.7 + 0.3 * math.sin(t * 3.0), sweat=0.75, sweat_ph=t * 1.6,
                 sway=1.8 * math.sin(t * 1.5),
                 arm_l=(26, 44), arm_r=(-40, 66), fist_l=0.55, fist_r=0.7, shadow=0.5)
    im = collar(im, 494, 2000 - 485 * 1.52, 0.456, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    im = mini_riddle(im, t)
    dx, dy = shake(t, 1.6)
    return cam(im, 1.03 + 0.05 * K.ease(tt / 5.0), 560 + dx, 1120 + dy)


def shot_boxes(t):
    tt = t - S0["boxes"]
    im = bunker(t, 0.6)
    im = glass_box(im, 240, 780, 150, 190, "fire", t, on=1.0, hot=0.15)
    im = glass_box(im, 540, 780, 150, 190, "water", t, on=0.86, hot=0.55 + 0.25 * math.sin(t * 3))
    im = glass_box(im, 840, 780, 150, 190, "gas", t, on=1.0, hot=0.1)
    im = K.actor(im, cel.CHAR["ryan"], x=540, ground=2010, scale=0.95,
                 tint=(150, 196, 240), tint_k=0.16, hit_at=(540, 780), cool=(74, 88, 124),
                 eyes=0.95 * K.blink(t, 0.5, 2.0), brow=-0.2, mouth=0.14, mshape="OO",
                 tilt=0.06, turn=0.0, head_drop=-2, breath=0.5 + 0.5 * math.sin(t * 2.4),
                 sweat=0.5, sweat_ph=t, sway=0.9 * math.sin(t * 1.0),
                 arm_l=(10, 16), arm_r=(-10, 16), fist_l=0.35, fist_r=0.35, shadow=0.0)
    im = collar(im, 540, 2010 - 485 * 0.95, 0.285, t)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    # পানির দিকে লেজার-লক্ষ্য
    a = clamp((tt - 2.2) / 0.5)
    if a > 0:
        im = laser(im, t, (540, 780), on=0.85 * a)
        B.draw(im, (W // 2, 300), "পানির অপর নাম জীবন…", 44, (200, 236, 255),
               weight=800, anchor="ma")
    return cam(im, 1.02 + 0.05 * K.ease(tt / 3.0), 540, 1020)


def shot_wrong(t):
    tt = t - S0["wrong"]
    reach = clamp(tt / 1.05)
    press = clamp((tt - 0.80) / 0.22)
    im = bunker(t, 1.0)
    im = board(im, t, alpha=1.0, mode="error" if press > 0.55 else "riddle",
               glitch=0.7 * press, start=S0["setup"] + 0.70)
    im = glass_box(im, 236, 1020, 122, 132, "fire", t, on=1.0, hot=0.1 * press)
    im = glass_box(im, 540, 1020, 122, 132, "water", t, on=0.9, hot=0.5 + 0.5 * press)
    im = glass_box(im, 844, 1020, 122, 132, "gas", t, on=1.0, hot=0.1 * press)
    # পানির বাক্সে ধাক্কা / ফাটল
    if press > 0:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for k, rr in enumerate((46, 92, 150)):
            a2 = press * (1.0 - k * 0.3)
            d.ellipse([540 - rr * 1.9, 1020 - rr * 1.6, 540 + rr * 1.9, 1020 + rr * 1.6],
                      outline=(255, 86, 66, int(215 * a2)), width=7)
        for k in range(5):
            ang = -0.9 + k * 0.45
            d.line([(540, 1020), (540 + math.cos(ang) * 118, 1020 + math.sin(ang) * 128)],
                   fill=(255, 180, 170, int(210 * press)), width=4)
        im.alpha_composite(lay)
    im = chair(im, 540, 1960, 0.9)
    # হাত বাড়ানো → ধাক্কা → ছিটকে পড়া
    ax = -34 - 10 * press
    ay = 62 + 14 * press
    im = K.actor(im, cel.CHAR["ryan"], x=470 - 18 * press, ground=1900, scale=0.95,
                 tint=(255, 168, 158) if press > 0.5 else (180, 208, 255), tint_k=0.18,
                 hit_at=(540, 200), cool=(84, 76, 110),
                 eyes=1.0 * K.blink(t, 0.7, 2.0), brow=0.15 - 0.95 * press,
                 mouth=0.30 + 0.20 * press, mshape="OO",
                 tilt=0.10 - 0.26 * press, turn=-0.08 - 0.12 * press,
                 head_drop=-4 - 6 * press,
                 breath=0.8 + 0.2 * math.sin(t * 3.4) + 0.5 * press * math.sin(t * 9),
                 sweat=0.85, sweat_ph=t * 2.0, sway=1.6 * math.sin(t * 1.8),
                 arm_l=(34 + 8 * press, 46 + 12 * press), arm_r=(ax, ay),
                 fist_l=0.55 + 0.3 * press, fist_r=0.9, shadow=0.0)
    im = collar(im, 470 - 18 * press, 1900 - 485 * 0.95, 0.285, t)
    if press > 0:
        im = red_grade(im, press * (0.38 + 0.14 * math.sin(t * 11.0)))
        # সাইরেন বার
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        al2 = int(46 * press * (0.6 + 0.4 * math.sin(t * 12.0)))
        d.rectangle([0, 0, W, H], fill=(255, 30, 20, max(0, al2)))
        im.alpha_composite(lay)
    im = hud_timer(im, timer_val(t), t, cx=180, cy=1552, s=0.74, hot=1.0)
    dx, dy = shake(t, 2.0 + 10.0 * press)
    push = 0.03 * clamp((tt - 1.3) / 4.0)
    return cam(im, 1.03 + 0.09 * press + push, 540 + dx, 1080 + dy)


def shot_cliff(t):
    tt = t - S0["cliff"]
    prog = K.ease(clamp(tt / max(0.2, (DUR - 2.0 - S0["cliff"]))))
    im = bunker(t, 0.45)
    im = spikes(im, t, prog)
    im = chair(im, 540, 1930, 0.94)
    im = K.actor(im, cel.CHAR["ryan"], x=520, ground=1900, scale=1.02,
                 tint=(255, 150, 140), tint_k=0.22, hit_at=(520, 1210), cool=(96, 66, 96),
                 eyes=1.0 * K.blink(t, 0.1, 0.9), brow=-0.85, mouth=0.44, mshape="AA",
                 tilt=0.16, turn=0.05, head_drop=-8,
                 breath=1.0 + 0.6 * math.sin(t * 7.0), sweat=1.0, sweat_ph=t * 3.0,
                 sway=2.6 * math.sin(t * 3.2),
                 arm_l=(34, 40), arm_r=(-34, 40), fist_l=0.85, fist_r=0.85, shadow=0.0)
    im = collar(im, 520, 1900 - 485 * 1.02, 0.306, t, hot=1.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for k in range(26):
        px = (k * 173 + int(t * 60)) % W
        py = int((k * 311 + t * (150 + (k % 5) * 60)) % 1700)
        d.rectangle([px, py, px + 6, py + 12], fill=(190, 170, 160, 90))
    im.alpha_composite(lay)
    im = red_grade(im, 0.22 + 0.18 * prog)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([150, 190, 930, 310], radius=18, fill=(10, 8, 10, 190))
    B.draw(lay, (W // 2, 214), "শেষ ১০ সেকেন্ড", 56, (255, 96, 82), weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = hud_timer(im, timer_val(t), t, cx=846, cy=436, s=0.88, hot=1.0)
    dx, dy = shake(t, 4.0 + 9.0 * prog, seed=1.3)
    return cam(im, 1.02 + 0.10 * prog, 520 + dx, 1020 + dy)


def shot_loop(t):
    tt = t - (DUR - 2.0)
    if tt < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_hook(0.0)


def cam(im, zoom, cx, cy):
    if abs(zoom - 1.0) < 1e-6 and abs(cx - W / 2) < 1e-6 and abs(cy - H / 2) < 1e-6:
        return im
    cw, chh = W / zoom, H / zoom
    x0 = min(max(cx - cw / 2, 0), W - cw)
    y0 = min(max(cy - chh / 2, 0), H - chh)
    return im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + chh))).resize((W, H), Image.LANCZOS)


SHOT_FN = {"hook": shot_hook, "setup": shot_setup, "puzzle": shot_puzzle,
           "think": shot_think, "boxes": shot_boxes, "wrong": shot_wrong,
           "cliff": shot_cliff, "loop": shot_loop}

# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, VO["p2"] - 0.15, "৪৫ সেকেন্ডে উত্তর না দিলে মাথা ধড় থেকে আলাদা", ["৪৫"], []),
    (S0["setup"], S0["puzzle"], "রায়ান — দেশের এক নম্বর কোড-ব্রেকার", ["কোড-ব্রেকার"], []),
    (S0["puzzle"], S0["think"], "গেম-মাস্টারের ধাঁধা: তিনটি রূপ, একটি বেছে নাও", ["ধাঁধা"], []),
    (S0["think"], S0["boxes"], "গতকালের আগে… কিন্তু আগামীর পরে?", ["গতকালের"], []),
    (S0["boxes"], S0["wrong"], "আগুন · পানি · বিষাক্ত গ্যাস", ["পানি"], []),
    (S0["wrong"] + 0.55, S0["cliff"], "ভুল উত্তর — শাস্তি কার্যকর হচ্ছে", ["ভুল"], ["শাস্তি"]),
    (S0["cliff"], DUR - 2.1, "শেষ ১০ সেকেন্ড — আসল উত্তরটা কী?", ["১০"], []),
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


# ---------------------------------------------------------------- ফ্রেম
def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.42).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(11)
    mix = np.zeros(n, np.float32)
    # টেনশন ড্রোন
    mix += (0.070 * np.sin(2 * np.pi * 55 * t) + 0.045 * np.sin(2 * np.pi * 82.5 * t)
            + 0.028 * np.sin(2 * np.pi * 110 * t * 1.003)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(1200) / 1200, mode="same") * 0.10).astype(np.float32)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # লেজার অন (হুক)
    ln = int(0.9 * SR)
    x = np.arange(ln) / SR
    buzz = (np.sin(2 * np.pi * 2400 * x) * 0.10 + np.sin(2 * np.pi * 3400 * x) * 0.05) * np.exp(-x * 7)
    add(buzz, 0.25, 1.0)
    # কলারের বিপ বিপ (হুক)
    for k in range(6):
        at = 0.6 + k * 0.5
        ln2 = int(0.12 * SR)
        x2 = np.arange(ln2) / SR
        beep = np.sin(2 * np.pi * 1180 * x2) * np.exp(-x2 * 16) * 0.16
        add(beep, at)
    # বোর্ড অন (সেটআপ)
    ln3 = int(1.2 * SR)
    x3 = np.arange(ln3) / SR
    sweep = (np.sin(2 * np.pi * np.cumsum(120 * (4.0 ** (x3 / 1.2))) / SR)
             * np.exp(-x3 * 1.6) * 0.14)
    add(sweep, S0["setup"] + 0.45)
    # ঘড়ির টিক (পুরো ধাঁধা)
    bt = S0["puzzle"]
    while bt < S0["wrong"]:
        ln4 = int(0.05 * SR)
        x4 = np.arange(ln4) / SR
        tk = np.sin(2 * np.pi * 2600 * x4) * np.exp(-x4 * 90) * 0.13
        add(tk, bt)
        bt += 0.5
    # পানির হুইসেল (বাক্স শট)
    ln5 = int(0.7 * SR)
    x5 = np.arange(ln5) / SR
    drop = np.sin(2 * np.pi * (900 + 700 * np.exp(-x5 * 6)) * x5) * np.exp(-x5 * 4) * 0.10
    add(drop, S0["boxes"] + 2.3)
    # বাটন ক্লিক + বাজার
    ln6 = int(0.10 * SR)
    x6 = np.arange(ln6) / SR
    add(np.sin(2 * np.pi * 720 * x6) * np.exp(-x6 * 60) * 0.30, S0["wrong"] + 0.85)
    ln7 = int(1.5 * SR)
    x7 = np.arange(ln7) / SR
    buzz2 = (np.sign(np.sin(2 * np.pi * 148 * x7)) * 0.16 * np.exp(-x7 * 1.4)
             + np.sin(2 * np.pi * 92 * x7) * 0.12 * np.exp(-x7 * 1.0))
    add(buzz2, S0["wrong"] + 0.92)
    # ধাতব ঘর্ষণ (স্পাইক)
    ln8 = int((DUR - 2.0 - S0["cliff"]) * SR)
    x8 = np.arange(ln8) / SR
    grind = (np.convolve(rng.standard_normal(ln8), np.ones(160) / 160, mode="same")
             * (0.22 + 0.28 * (x8 / max(0.1, ln8 / SR))))
    grind += np.sin(2 * np.pi * 38 * x8) * 0.10 * (x8 / max(0.1, ln8 / SR))
    add(grind, S0["cliff"])
    # হার্টবিট (শেষ ২০ সেকেন্ড জুড়ে দ্রুত)
    bt = S0["boxes"]
    rate = 0.78
    while bt < DUR - 2.2:
        for off, g2 in ((0.0, 1.0), (0.18, 0.6)):
            ln9 = int(0.17 * SR)
            x9 = np.arange(ln9) / SR
            hb = np.sin(2 * np.pi * 56 * x9) * np.exp(-x9 * 26) * 0.55 * g2
            add(hb, bt + off)
        rate = max(0.34, rate - 0.012)
        bt += rate
    # রাইজার → লুপ
    ln10 = int(1.9 * SR)
    x10 = np.arange(ln10) / SR
    fr = 110 * (1700 / 110) ** (x10 / 1.9)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x10 / 1.9) ** 2.2 * 0.20
    add(rs, DUR - 2.3)
    # ডাকিং + VO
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
    p = os.path.join(BUILD, "pd-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pd.mp4")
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
    _encode(os.path.join(BUILD, "puzzle-story.mp4"), None, mix)


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pd_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "puzzle-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pdq", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pdq/f%02d.png" % i)
    print("qa ok")


def thumb():
    base = shot_hook(1.15).convert("RGB")
    crop = base.crop((236, 56, 844, 1136)).resize((W, H), Image.LANCZOS)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(7):
        a2 = i / 7.0
        d.rectangle([0, 1380 + i * 80, W, 1460 + i * 80], fill=(6, 4, 8, int(38 + 30 * a2)))
    lay = lay.filter(ImageFilter.GaussianBlur(6))
    crop = Image.alpha_composite(crop.convert("RGBA"), lay)
    B.draw(crop, (W // 2, 1480), "উত্তর ভুল = মৃত্যু", 96, (255, 74, 60), weight=800, anchor="ma")
    B.draw(crop, (W // 2, 1610), "৪৫ সেকেন্ড! (Part 1)", 66, (255, 250, 246), weight=800, anchor="ma")
    B.draw(crop, (W // 2, 1712), "কমেন্টে লেখো — আসল উত্তর কী?", 44, (255, 208, 96),
           weight=700, anchor="ma")
    crop.convert("RGB").save(os.path.join(BUILD, "puzzle-thumb.png"))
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

## ৬) ফুল কোড — `cel.py` (ক্যারেক্টার ডিজাইন)

```python
"""cel.py — 2D cel-shaded character rig (flat fills, bold outline, ONE hard shadow).

    import cel
    ch = cel.CHAR["sam"]
    pose = cel.pose(breath=0.5, blink=0.0, mouth=("AA", 0.8), arm_r=(60, -30))
    cel.draw(img, ch, x=540, ground=1500, scale=1.0, pose=pose)
"""

import math

from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
OUT = (26, 22, 30)          # আউটলাইন
LIGHT = (-1.0, -1.25)       # শ্যাডোর দিক (উপর-বাঁ দিক থেকে আলো)


def _darker(c, k=0.74):
    return tuple(int(v * k) for v in c[:3])


def _shade(d, pts, fill, ow=8, shift=(7, 9)):
    """একটা হালকা-শ্যাডো পলিগন: ফুল শ্যাডো রঙে, তারপর আলোর দিকে সরানো বেস রঙ।"""
    d.polygon(pts, fill=fill, outline=OUT, width=ow)
    d.polygon([(x - shift[0], y - shift[1]) for x, y in pts], fill=fill)


def poly_shaded(d, pts, base, ow=8, shift=(7, 9), shadow=True):
    if shadow:
        _shade(d, pts, _darker(base), ow, shift)
    d.polygon(pts, fill=base, outline=OUT, width=ow)


def ellipse_shaded(d, box, base, ow=8, shift=(7, 9), shadow=True):
    if shadow:
        d.ellipse(box, fill=_darker(base), outline=OUT, width=ow)
        d.ellipse([box[0] - shift[0], box[1] - shift[1],
                   box[2] - shift[0], box[3] - shift[1]], fill=base)
    d.ellipse(box, fill=base, outline=OUT, width=ow)


def capsule(d, p0, p1, w, base, ow=8, shadow=True, shift=(6, 8)):
    """গোল প্রান্তের মোটা ডোরা — জয়েন্টে রিং পড়ে না।"""
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    r = w / 2.0
    pts = [(x0 + nx * r, y0 + ny * r), (x1 + nx * r, y1 + ny * r),
           (x1 - nx * r, y1 - ny * r), (x0 - nx * r, y0 - ny * r)]
    caps = [((x0, y0), r), ((x1, y1), r)]
    if shadow:
        d.polygon(pts, fill=_darker(base))
        for (c, rr) in caps:
            d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=_darker(base))
        pts2 = [(x - shift[0], y - shift[1]) for x, y in pts]
        d.polygon(pts2, fill=base)
        for (c, rr) in caps:
            d.ellipse([c[0] - rr - shift[0], c[1] - rr - shift[1],
                       c[0] + rr - shift[0], c[1] + rr - shift[1]], fill=base)
    d.polygon(pts, fill=base, outline=OUT, width=ow)
    for (c, rr) in caps:
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=base)



def hand(d, wr, ang_deg, s, skin, ow, fist=0.0, spread=1.0):
    """তালু + ৪ আঙুল + বুড়ো আঙুল (fist=0 খোলা, 1 মুঠি)।"""
    r = 19 * s
    ellipse_shaded(d, [wr[0] - r, wr[1] - r, wr[0] + r, wr[1] + r], skin,
                   ow=ow, shift=(3 * s, 4 * s))
    base = math.radians(ang_deg)
    root = (wr[0] + math.cos(base) * r * 0.55, wr[1] + math.sin(base) * r * 0.55)
    for off in (-26, -9, 8, 24):
        a = base + math.radians(off * spread * (1.0 - 0.30 * fist))
        L = (23 - 7 * fist) * s
        tip = (root[0] + math.cos(a) * L, root[1] + math.sin(a) * L)
        capsule(d, root, tip, max(6, (13 - 2.6 * fist) * s), skin,
                ow=max(2, int(3.4 * s)), shadow=False)
    ta = base + math.radians(-72 + 26 * fist)
    tb = (wr[0] + math.cos(base - math.radians(46)) * r * 0.72,
          wr[1] + math.sin(base - math.radians(46)) * r * 0.72)
    capsule(d, tb, (tb[0] + math.cos(ta) * (26 - 6 * fist) * s,
                    tb[1] + math.sin(ta) * (26 - 6 * fist) * s),
            max(7, 14 * s), skin, ow=max(2, int(3.6 * s)), shadow=False)


# ------------------------------------------------------------------ চরিত্র
CHAR = {
    "sam": dict(skin=(236, 198, 168), hair=(38, 34, 46), shirt=(236, 108, 92),
                pant=(58, 74, 108), shoe=(44, 40, 52), style="short"),
    "nila": dict(skin=(240, 206, 178), hair=(58, 40, 52), shirt=(96, 168, 216),
                 pant=(70, 62, 88), shoe=(46, 42, 54), style="long"),
}


def pose(**kw):
    p = dict(x=540, ground=1500, scale=1.0, breath=0.0, sway=0.0, tilt=0.0, turn=0.0,
             eyes=1.0, brow=0.0, mouth=0.0, mshape="closed", lean=0.0,
             arm_l=(10, 8), arm_r=(-10, 8), step=0.0, head_drop=0.0, jaw=0.0, head=1.0,
             fist_l=0.0, fist_r=0.0, ankle_l=0.0, ankle_r=0.0, rot=0.0,
             crouch=0.0, sweat=0.0, sweat_ph=0.0, blood=0.0)
    p.update(kw)
    return p


LAST = {}


def _ik(hip, tgt, l1, l2, sign=1.0):
    """দুই-হাড়ের IK: নিতম্ব ও গোড়ালি থেকে হাঁটুর অবস্থান।"""
    dx, dy = tgt[0] - hip[0], tgt[1] - hip[1]
    dist = math.hypot(dx, dy)
    dist = max(abs(l1 - l2) + 1e-3, min(l1 + l2 - 1e-3, dist))
    a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    ux, uy = dx / (dist or 1), dy / (dist or 1)
    mx, my = hip[0] + ux * a, hip[1] + uy * a
    return (mx - uy * h * sign, my + ux * h * sign)


def draw(im, ch, **kw):
    p = pose(**kw)
    s = p["scale"]
    x = p["x"] + p["sway"] * s
    g = p["ground"]
    # মাপ
    hr = 104 * s * p["head"]            # মাথার ব্যাসার্ধ
    neck = 20 * s
    torso_h = 250 * s
    hip_w = 96 * s
    sh_y = g - (torso_h + neck + 2 * hr)          # কাঁধের উচ্চতা
    br = p["breath"] * 7 * s                       # শ্বাসে কাঁধ ওঠে
    sh_y -= br
    hip_y = sh_y + torso_h
    drop = p["crouch"] * 150 * s              # কুঁকড়ে বসা
    if drop:
        sh_y += drop
        hip_y += drop
    head_y = sh_y - neck - hr + p["head_drop"] * s

    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)

    # ---------------- কেপ
    if ch.get("cape"):
        cc = ch["cape"]
        fl = p["sway"] * 0.6
        cape_pts = [(x - hip_w * 0.86, sh_y + 10 * s), (x - hip_w * 1.05, hip_y + 120 * s),
                    (x - hip_w * 0.9 + fl, g - 30 * s), (x + hip_w * 1.0 + fl, g - 26 * s),
                    (x + hip_w * 1.08, hip_y + 110 * s), (x + hip_w * 0.86, sh_y + 10 * s)]
        poly_shaded(d, cape_pts, cc, ow=max(5, int(8 * s)), shift=(10 * s, 12 * s))

    # ---------------- পা
    for sgn, ang, knee in ((-1, 6 + p["step"] * 12, 4), (1, -6 - p["step"] * 12, -4)):
        hx = x + sgn * hip_w * 0.32
        if p["crouch"] > 0.02:
            an = (hx + sgn * (34 + 46 * p["crouch"]) * s, g - 6 * s)
            kn = _ik((hx, hip_y), an, 118 * s, 112 * s, sign=sgn * -1.0)
        else:
            kn = (hx + math.sin(math.radians(ang)) * 118 * s, hip_y + math.cos(math.radians(ang)) * 118 * s)
            an = (kn[0] + math.sin(math.radians(knee)) * 112 * s, kn[1] + math.cos(math.radians(knee)) * 112 * s)
        capsule(d, (hx, hip_y), kn, 56 * s, ch["pant"], ow=max(4, int(7 * s)), shadow=False)
        capsule(d, kn, an, 46 * s, ch["pant"], ow=max(4, int(7 * s)), shift=(3 * s, 5 * s))
        sx = 26 * s
        ank = p["ankle_l"] if sgn < 0 else p["ankle_r"]
        pts = [(an[0] - sx * 0.8, an[1] - 8 * s), (an[0] + sx, an[1] - 4 * s),
               (an[0] + sx * 1.05, an[1] + 22 * s), (an[0] - sx * 0.9, an[1] + 22 * s)]
        if abs(ank) > 0.01:
            ca, sa = math.cos(math.radians(ank)), math.sin(math.radians(ank))
            pts = [(an[0] + (x - an[0]) * ca - (y - an[1]) * sa,
                    an[1] + (x - an[0]) * sa + (y - an[1]) * ca) for x, y in pts]
        poly_shaded(d, pts, ch["shoe"], ow=max(4, int(7 * s)), shift=(5 * s, 6 * s))

    # ---------------- গলা
    capsule(d, (x + p["turn"] * 8 * s, sh_y - 14 * s), (x + p["turn"] * 10 * s, head_y + hr * 0.6),
            34 * s, ch["skin"], ow=max(3, int(6 * s)), shadow=False)
    # ---------------- হাত
    for side, (ua, fa), sgn in (("l", p["arm_l"], -1), ("r", p["arm_r"], 1)):
        shx = x + sgn * hip_w * 0.78
        shy = sh_y + 40 * s
        # সাইড-মিরর: 양 ধনাত্মক কোণ = শরীর থেকে বাইরে
        el = (shx + sgn * math.sin(math.radians(ua)) * 96 * s,
              shy + math.cos(math.radians(ua)) * 96 * s)
        wr = (el[0] + sgn * math.sin(math.radians(ua + fa)) * 86 * s,
              el[1] + math.cos(math.radians(ua + fa)) * 86 * s)
        capsule(d, (shx, shy), el, 44 * s, ch["shirt"], ow=max(4, int(7 * s)), shadow=False)
        capsule(d, el, wr, 38 * s, ch["shirt"], ow=max(4, int(7 * s)), shadow=False)
        ang = math.degrees(math.atan2(wr[1] - el[1], wr[0] - el[0]))
        hand(d, wr, ang, s, ch["skin"], ow=max(3, int(6 * s)),
             fist=p["fist_l"] if side == "l" else p["fist_r"])
        LAST["wr_" + side] = wr

    # ---------------- পোশাক (টরসো)
    lean = p["lean"]
    top_l = (x - hip_w * 0.74 + math.sin(math.radians(lean)) * 8 * s, sh_y)
    top_r = (x + hip_w * 0.74 + math.sin(math.radians(lean)) * 8 * s, sh_y)
    bot_l = (x - hip_w * 0.62, hip_y + 8 * s)
    bot_r = (x + hip_w * 0.62, hip_y + 8 * s)
    poly_shaded(d, [top_l, top_r, bot_r, bot_l], ch["shirt"], ow=max(5, int(8 * s)),
                shift=(8 * s, 10 * s))
    # কলার + বোতাম (লাইন, সেল-শেড ডিটেইল)
    d.polygon([(x - 20 * s, sh_y + 6 * s), (x, sh_y + 40 * s), (x + 20 * s, sh_y + 6 * s)],
              fill=ch["skin"], outline=OUT, width=max(3, int(5 * s)))
    for i in range(2):
        cy = sh_y + (128 + i * 60) * s
        d.ellipse([x - 6 * s, cy - 6 * s, x + 6 * s, cy + 6 * s], fill=_darker(ch["shirt"], 0.6),
                  outline=OUT, width=max(2, int(3 * s)))
    # ---------------- গামছা / ওড়না (কাঁধের উপর তির্যক ব্যান্ড)
    if ch.get("scarf"):
        sw = 22 * s
        p0 = (x - hip_w * 0.86, sh_y + 26 * s)
        p1 = (x + hip_w * 0.30, hip_y + 10 * s)
        capsule(d, p0, p1, sw, ch["scarf"], ow=max(4, int(6 * s)), shadow=False)
        capsule(d, (p0[0] + 6 * s, p0[1] - 10 * s), (p0[0] + 34 * s, sh_y + 130 * s), sw * 0.8,
                ch["scarf"], ow=max(4, int(6 * s)), shadow=False)

    # ---------------- বুকে গ্লো-কোর
    if ch.get("core"):
        cr = 26 * s
        cx, cy = x, sh_y + 150 * s
        for rr, al in ((cr * 2.05, 55), (cr * 1.55, 95)):
            gl = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(gl).ellipse([cx - rr, cy - rr, cx + rr, cy + rr],
                                       fill=ch["core"] + (al,))
            lay.alpha_composite(gl.filter(ImageFilter.GaussianBlur(18 * s)))
        d = ImageDraw.Draw(lay)
        d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=ch["core"],
                  outline=OUT, width=max(4, int(6 * s)))
        d.ellipse([cx - cr * 0.55, cy - cr * 0.55, cx + cr * 0.55, cy + cr * 0.55],
                  fill=(255, 255, 255))

    # ---------------- মাথা
    hx = x + p["turn"] * 24 * s
    if ch.get("hood"):
        poly_shaded(d, [(hx - hr * 1.06, head_y + hr * 1.05), (hx - hr * 1.22, head_y - hr * 0.10),
                        (hx - hr * 0.96, head_y - hr * 0.95), (hx - hr * 0.34, head_y - hr * 1.26),
                        (hx + hr * 0.34, head_y - hr * 1.26), (hx + hr * 0.96, head_y - hr * 0.95),
                        (hx + hr * 1.22, head_y - hr * 0.10), (hx + hr * 1.06, head_y + hr * 1.05)],
                   ch["hood"], ow=max(5, int(8 * s)), shift=(10 * s, 12 * s))
    if ch["style"] == "long":
        poly_shaded(d, [(hx - hr * 0.90, head_y - hr * 0.24), (hx - hr * 0.86, head_y + hr * 1.02),
                        (hx - hr * 0.58, head_y + hr * 1.42), (hx - hr * 0.30, head_y + hr * 1.06),
                        (hx - hr * 0.16, head_y + hr * 0.72), (hx + hr * 0.16, head_y + hr * 0.72),
                        (hx + hr * 0.30, head_y + hr * 1.06), (hx + hr * 0.58, head_y + hr * 1.42),
                        (hx + hr * 0.86, head_y + hr * 1.02), (hx + hr * 0.90, head_y - hr * 0.24)],
                   ch["hair"], ow=max(5, int(8 * s)), shift=(9 * s, 11 * s))
    ellipse_shaded(d, [hx - hr, head_y - hr, hx + hr, head_y + hr], ch["skin"],
                   ow=max(5, int(9 * s)), shift=(9 * s, 11 * s))
    # চুল (ফ্ল্যাট ক্যাপ + এক শ্যাডো)
    if ch["style"] == "long":
        hair_pts = [(hx - hr * 1.05, head_y - hr * 0.06), (hx - hr * 1.0, head_y - hr * 0.62),
                    (hx - hr * 0.62, head_y - hr * 1.06), (hx, head_y - hr * 1.15),
                    (hx + hr * 0.62, head_y - hr * 1.06), (hx + hr * 1.0, head_y - hr * 0.62),
                    (hx + hr * 1.05, head_y - hr * 0.06), (hx + hr * 0.78, head_y - hr * 0.30),
                    (hx + hr * 0.30, head_y - hr * 0.46), (hx - hr * 0.34, head_y - hr * 0.44),
                    (hx - hr * 0.80, head_y - hr * 0.26)]
    else:
        hair_pts = [(hx - hr * 1.05, head_y - hr * 0.06), (hx - hr * 1.0, head_y - hr * 0.62),
                    (hx - hr * 0.62, head_y - hr * 1.06), (hx, head_y - hr * 1.15),
                    (hx + hr * 0.62, head_y - hr * 1.06), (hx + hr * 1.0, head_y - hr * 0.62),
                    (hx + hr * 1.05, head_y - hr * 0.06), (hx + hr * 0.78, head_y - hr * 0.30),
                    (hx + hr * 0.30, head_y - hr * 0.46), (hx - hr * 0.34, head_y - hr * 0.44),
                    (hx - hr * 0.80, head_y - hr * 0.26)]
    if ch.get("style") == "bun":
        bun = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(bun).ellipse([hx + hr * 0.44, head_y - hr * 1.10,
                                     hx + hr * 1.24, head_y - hr * 0.30],
                                    fill=ch["hair"] + (255,), outline=OUT, width=max(4, int(7 * s)))
        lay.alpha_composite(bun)
        d = ImageDraw.Draw(lay)
    if ch.get("hood"):
        hair_pts = [(hx - hr * 1.16, head_y - hr * 0.14), (hx - hr * 1.00, head_y - hr * 0.86),
                    (hx - hr * 0.40, head_y - hr * 1.28), (hx + hr * 0.40, head_y - hr * 1.28),
                    (hx + hr * 1.00, head_y - hr * 0.86), (hx + hr * 1.16, head_y - hr * 0.14),
                    (hx + hr * 0.80, head_y - hr * 0.26), (hx + hr * 0.46, head_y - hr * 0.74),
                    (hx + hr * 0.12, head_y - hr * 0.50), (hx - hr * 0.12, head_y - hr * 0.50),
                    (hx - hr * 0.46, head_y - hr * 0.74), (hx - hr * 0.80, head_y - hr * 0.26)]
        poly_shaded(d, hair_pts, ch["hood"], ow=max(5, int(8 * s)), shift=(8 * s, 10 * s))
        # হুডির ফিতা
        for sgn2 in (-1, 1):
            d.line([(x + sgn2 * 16 * s, sh_y + 26 * s), (x + sgn2 * 22 * s, sh_y + 130 * s)],
                   fill=_darker(ch["shirt"], 0.55), width=max(3, int(5 * s)))
    else:
        poly_shaded(d, hair_pts, ch["hair"], ow=max(5, int(8 * s)), shift=(8 * s, 10 * s))

    # ---------------- মুখ
    face(d, hx, head_y, hr, s, ch, p)
    if ch.get("beard"):
        bc = ch["beard"]
        # চিবুক ও চোয়াল (মুখের নিচে)
        d.polygon([(hx - hr * 0.80, head_y + hr * 0.62), (hx - hr * 0.58, head_y + hr * 1.02),
                   (hx - hr * 0.22, head_y + hr * 1.18), (hx + hr * 0.22, head_y + hr * 1.18),
                   (hx + hr * 0.58, head_y + hr * 1.02), (hx + hr * 0.80, head_y + hr * 0.62),
                   (hx + hr * 0.60, head_y + hr * 0.74), (hx, head_y + hr * 0.86),
                   (hx - hr * 0.60, head_y + hr * 0.74)],
                  fill=bc, outline=OUT, width=max(4, int(6 * s)))
        # গোঁফ (মুখের উপরে, ঠোঁট ঢাকে না)
        for sg in (-1, 1):
            d.polygon([(hx + sg * hr * 0.10, head_y + hr * 0.40),
                       (hx + sg * hr * 0.58, head_y + hr * 0.33),
                       (hx + sg * hr * 0.60, head_y + hr * 0.40),
                       (hx + sg * hr * 0.12, head_y + hr * 0.46)],
                      fill=bc, outline=OUT, width=max(3, int(5 * s)))

    # ---------------- গ্রাউন্ড শ্যাডো
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([x - 150 * s, g - 16 * s, x + 150 * s, g + 18 * s],
                               fill=(0, 0, 0, 70))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    if p["blood"] > 0.02:                       # রক্তের সরু ধারা
        bh = p["blood"]
        bx = hx + hr * 0.52
        d.line([(bx, head_y - hr * 0.62), (bx + 6 * s, head_y - hr * 0.10),
                (bx + 2 * s, head_y + hr * 0.34)],
               fill=(186, 26, 30), width=max(3, int((5 + 4 * bh) * s)))
        d.line([(hx + hr * 0.52, head_y + hr * 0.30), (hx + hr * 0.60, head_y + hr * 0.52)],
               fill=(206, 40, 40), width=max(3, int(5 * s)))
        if bh > 0.45:                            # নাক-ঠোঁটে রক্ত
            d.line([(hx + hr * 0.10, head_y + hr * 0.42), (hx + hr * 0.02, head_y + hr * 0.66)],
                   fill=(178, 24, 28), width=max(3, int(5 * s)))
            d.ellipse([hx + hr * 0.18 - 5 * s, head_y + hr * 0.66 - 4 * s,
                       hx + hr * 0.18 + 5 * s, head_y + hr * 0.66 + 5 * s], fill=(178, 24, 28))

    if p["sweat"] > 0.02:                       # ঘামের ফোঁটা
        n = int(2 + 3 * p["sweat"])
        for i in range(n):
            ph = p["sweat_ph"] + i * 1.7
            px = hx + math.sin(ph) * hr * 0.86
            py = head_y - hr * 0.42 + ((ph * 26) % (hr * 1.15))
            r = (5 + 3 * p["sweat"]) * s
            d.ellipse([px - r, py - r * 1.25, px + r, py + r * 1.25],
                      fill=(214, 238, 246), outline=OUT, width=max(2, int(2.6 * s)))
            d.polygon([(px - r * 0.7, py - r), (px, py - r * 2.1), (px + r * 0.7, py - r)],
                      fill=(214, 238, 246), outline=OUT, width=max(2, int(2.4 * s)))

    if abs(p["rot"]) > 0.01:
        lay = lay.rotate(p["rot"], center=(x, g), resample=Image.BICUBIC)
    im.alpha_composite(lay)
    return im


def face(d, hx, hy, hr, s, ch, p):
    mode = ch.get("face_mode")
    if mode == "web":                       # জাল-মুখোশ: সাদা লেন্স
        for i in range(5):
            yy = hy - hr * 0.7 + i * hr * 0.34
            d.line([(hx - hr * 0.95, yy), (hx, yy + hr * 0.12), (hx + hr * 0.95, yy)],
                   fill=(30, 26, 34), width=max(2, int(3 * s)))
        for i in range(-2, 3):
            d.line([(hx + i * hr * 0.42, hy - hr * 0.9), (hx + i * hr * 0.30, hy + hr * 0.9)],
                   fill=(30, 26, 34), width=max(2, int(3 * s)))
        for sgn in (-1, 1):
            cx = hx + sgn * hr * 0.36 + p["turn"] * 10 * s
            ey = hy + hr * 0.02
            ew = 31 * s
            eh = 23 * s * max(0.22, min(1.2, p["eyes"]))
            pts = [(cx - ew, ey + eh * 0.2), (cx - ew * 0.7, ey - eh),
                   (cx + ew * 0.7, ey - eh * 0.55), (cx + ew, ey + eh * 0.5),
                   (cx + ew * 0.2, ey + eh * 0.95)]
            d.polygon(pts, fill=(250, 248, 246), outline=OUT, width=max(3, int(5 * s)))
        return
    if mode == "metal":                     # ধাতব মুখোশ: ফসফর-সবুজ চোখ
        d.polygon([(hx - hr * 1.0, hy - hr * 0.25), (hx - hr * 0.86, hy + hr * 0.55),
                   (hx - hr * 0.42, hy + hr * 1.02), (hx, hy + hr * 1.12),
                   (hx + hr * 0.42, hy + hr * 1.02), (hx + hr * 0.86, hy + hr * 0.55),
                   (hx + hr * 1.0, hy - hr * 0.25), (hx + hr * 0.6, hy + hr * 0.1),
                   (hx - hr * 0.6, hy + hr * 0.1)],
                  fill=(146, 152, 158), outline=OUT, width=max(4, int(7 * s)))
        d.line([(hx, hy - hr * 0.1), (hx, hy + hr * 1.05)], fill=(96, 102, 108),
               width=max(3, int(5 * s)))
        eo = max(0.25, min(1.25, p["eyes"]))
        for sgn in (-1, 1):                 # চোখের ফাটল (eyes-এর সাথে বদলায়)
            ex0 = hx + sgn * hr * 0.18
            ex1 = hx + sgn * hr * 0.72
            th = hr * 0.12 * eo
            d.polygon([(ex0, hy - th * 0.2), (ex1, hy - th * 1.7),
                       (ex1, hy + th), (ex0, hy + th * 1.8)],
                      fill=(18, 16, 20), outline=OUT, width=max(2, int(4 * s)))
            gl = (140, 255, 170)
            d.line([(ex0 + sgn * 6 * s, hy + hr * 0.10), (ex1 - sgn * 10 * s, hy - hr * 0.06)],
                   fill=gl, width=max(3, int(6 * s)))
        for i in range(4):                  # গ্রিল
            yy = hy + hr * (0.62 + i * 0.11)
            d.line([(hx - hr * 0.34, yy), (hx + hr * 0.34, yy)], fill=(96, 102, 108),
                   width=max(3, int(4 * s)))
        return
    ey = hy + hr * 0.10
    ex = hr * 0.36
    eyes = max(0.08, min(1.25, p["eyes"]))
    for sgn in (-1, 1):
        cx = hx + sgn * ex + p["turn"] * 10 * s
        ew, eh = 32 * s, 26 * s * eyes
        # সাদা চোখ
        d.ellipse([cx - ew, ey - eh, cx + ew, ey + eh], fill=(252, 250, 248),
                  outline=OUT, width=max(3, int(5 * s)))
        if eyes > 0.2:
            pr = 11 * s * min(1.0, 0.5 + eyes * 0.5)
            px = cx + p["turn"] * 12 * s
            d.ellipse([px - pr, ey - pr, px + pr, ey + pr], fill=(32, 28, 40))
        # উপরের পাপড়ি (ব্লিংকে নেমে আসে)
        lid = eh * (1.0 - min(1.0, eyes))
        if lid > 1:
            d.rectangle([cx - ew - 2, ey - eh - 2, cx + ew + 2, ey - eh + lid],
                        fill=ch["skin"])
        # ভুরু
        b = max(-1.0, min(1.0, p["brow"]))
        by = ey - eh - 24 * s - b * 8 * s
        d.line([(cx - 30 * s, by + 6 * s * b * sgn), (cx + 30 * s, by - 6 * s * b * sgn)],
               fill=ch["hair"], width=max(5, int(9 * s)))

    # মুখ
    my = hy + hr * 0.58
    m = p["mouth"]                      # ০..১
    shape = p["mshape"]
    mw = 30 * s
    if m < 0.06 and shape == "closed":
        d.line([(hx - mw, my - 4 * s), (hx + mw, my - 4 * s)], fill=OUT,
               width=max(4, int(7 * s)))
    else:
        w = mw * (1.35 if shape == "EE" else (0.8 if shape == "OO" else 1.0))
        h = (14 + 34 * m) * s
        if shape == "OO":
            w *= 0.75
            h *= 1.15
        d.ellipse([hx - w, my - h * 0.45, hx + w, my + h], fill=(58, 26, 34),
                  outline=OUT, width=max(3, int(6 * s)))
        if m > 0.35:                     # জিভ
            d.ellipse([hx - w * 0.45, my + h * 0.30, hx + w * 0.45, my + h * 0.95],
                      fill=(206, 96, 104))
```

---

## ৭) ফুল কোড — `bk_film.py` (অ্যাক্টর রিগ ও লাইট)

```python
"""bk_film.py — "চয়েস স্টোরি: মরা বাবার বিকাশ" · ৪৫.০ s · 1080×1920

    python3 bk_film.py          # → build/bkash-story.mp4
    python3 bk_film.py qa
    python3 bk_film.py thumb    # → build/bkash-thumb.png (প্রথম ফ্রেম)
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

import bntext as B
import cel
from dd_film import BUILD, clamp, ff, vignette
from rz2_film import EN, cam, en

FPS, SR = 24, 48000
W, H = 1080, 1920
DUR = 45.0
NFR = int(DUR * FPS)
INK = (20, 18, 22)
PINK = (226, 19, 110)
GREEN = (34, 160, 96)
GOLD = (255, 206, 64)
DRED = (255, 78, 62)
WAV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "doomsday", "w")

cel.CHAR.update({
    "nisha": dict(skin=(224, 176, 142), hair=(38, 30, 34), shirt=(46, 96, 92),
                  pant=(58, 56, 66), shoe=(44, 40, 46), style="long", scarf=(198, 84, 96)),
    "ma": dict(skin=(208, 164, 132), hair=(74, 66, 62), shirt=(186, 120, 88),
               pant=(150, 100, 78), shoe=(70, 60, 56), style="bun", scarf=(206, 104, 96)),
})


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


VO = [("b1", 0.30), ("b2", 9.00), ("b3", 15.40), ("b4", 25.00), ("b5", 34.00)]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c, _ in VO}
VEND = {c: at + span(AUD[c])[1] for c, at in VO}

SHOTS = [(0.00, "sms"), (6.50, "ma"), (11.50, "unlock"), (17.00, "notif"),
         (24.50, "diary"), (31.00, "photo"), (37.50, "choice"), (42.50, "loop")]
LOOP = 42.50


ENV = {c: np.convolve(np.abs(AUD[c]), np.ones(480) / 480, mode="same") for c, _ in VO}
VMAP = dict(VO)


def env(t, c, gain=13.0):
    """নির্দিষ্ট VO-র ওই মুহূর্তের জোর (০..১) — ঠোঁট সিঙ্কের জন্য।"""
    i = int((t - VMAP[c]) * SR)
    if 0 <= i < len(ENV[c]):
        return float(min(1.0, ENV[c][i] * gain))
    return 0.0


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


# ------------------------------------------------------------------ ঘর
_PL = {}


def plate(fn):
    if fn.__name__ not in _PL:
        _PL[fn.__name__] = fn().convert("RGB")
    return _PL[fn.__name__].copy().convert("RGBA")


FLOOR_Y = 1560


def _glow_add(im, cx, cy, r, col, a, squash=1.0):
    """নরম আলোর পুল যোগ করে (screen blend)।"""
    g = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r * squash, cx + r, cy + r * squash], fill=col)
    g = g.filter(ImageFilter.GaussianBlur(max(6, r * 0.42)))
    g = Image.eval(g, lambda v: int(v * a))
    return ImageChops.screen(im.convert("RGB"), g)


def bg_room():
    """মিরপুরের বাসা, রাত — জানালা, খাট, টেবিল, প্রদীপ, মেঝের পার্সপেক্টিভ।"""
    im = Image.new("RGB", (W, H), (13, 12, 16))
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(11)
    # ---- দেয়াল
    for y in range(0, FLOOR_Y, 6):
        k = y / FLOOR_Y
        d.rectangle([0, y, W, y + 6], fill=(int(17 + 7 * k), int(16 + 6 * k), int(21 + 8 * k)))
    for _ in range(120):                      # প্লাস্টারের হালকা দাগ
        x, y = rng.uniform(0, W), rng.uniform(90, FLOOR_Y - 80)
        w2, h2 = rng.uniform(24, 120), rng.uniform(5, 16)
        c = rng.uniform(-5, 7)
        d.rectangle([x, y, x + w2, y + h2], fill=(int(19 + c), int(18 + c), int(23 + c)))
    d.rectangle([0, FLOOR_Y - 30, W, FLOOR_Y], fill=(32, 28, 30), outline=INK, width=5)
    # ---- মেঝে (পার্সপেক্টিভ)
    d.rectangle([0, FLOOR_Y, W, H], fill=(27, 23, 26))
    for k in range(-8, 9):
        xb = 540 + k * 138
        d.line([(xb, H), (540 + (xb - 540) * 0.26, FLOOR_Y)], fill=(21, 18, 21), width=3)
    yy, stepy = FLOOR_Y + 18, 22.0
    while yy < H:
        d.line([(0, yy), (W, yy)], fill=(21, 18, 21), width=2)
        yy += stepy
        stepy *= 1.34
    # ---- জানালা (ডান-উপর)
    wx0, wy0, wx1, wy1 = 604, 268, 1012, 858
    d.rectangle([wx0 - 18, wy0 - 18, wx1 + 18, wy1 + 18], fill=(36, 31, 33), outline=INK, width=8)
    d.rectangle([wx0, wy0, wx1, wy1], fill=(24, 34, 52))
    for _ in range(30):                       # পাশের বাড়ির জানালা
        x, y = rng.uniform(wx0 + 8, wx1 - 34), rng.uniform(wy0 + 8, wy1 - 40)
        w2, h2 = rng.uniform(11, 26), rng.uniform(13, 28)
        c = rng.choice([(210, 172, 96), (236, 196, 118), (128, 120, 104)])
        d.rectangle([x, y, x + w2, y + h2], fill=tuple(int(v) for v in c))
    d.rectangle([wx0, wy0, wx1, wy1 + 6], outline=INK, width=8)
    d.line([(wx0 + 136, wy0), (wx0 + 136, wy1)], fill=INK, width=7)   # গ্রিল
    d.line([(wx0 + 272, wy0), (wx0 + 272, wy1)], fill=INK, width=7)
    d.line([(wx0, wy0 + 300), (wx1, wy0 + 300)], fill=INK, width=7)
    d.line([(wx0 + 20, wy0 + 8), (wx0 + 90, wy1 - 10)], fill=(60, 78, 104), width=3)  # কাচের ঝিলিক
    # ---- পর্দা
    d.polygon([(1030, 250), (1080, 262), (1080, 900), (1030, 880)], fill=(58, 34, 38), outline=INK)
    d.line([(1052, 262), (1052, 888)], fill=(44, 26, 30), width=6)
    # ---- খাট (বাঁয়ে)
    d.rounded_rectangle([8, 1176, 486, 1560], radius=16, fill=(62, 50, 46), outline=INK, width=9)
    d.rounded_rectangle([8, 1200, 486, 1330], radius=14, fill=(78, 62, 54), outline=INK, width=7)
    d.rounded_rectangle([34, 1222, 236, 1318], radius=18, fill=(126, 112, 96), outline=INK, width=6)
    d.line([(60, 1250), (206, 1240)], fill=(150, 136, 118), width=5)
    d.rounded_rectangle([8, 1330, 486, 1470], radius=10, fill=(96, 52, 58), outline=INK, width=7)
    for k in range(4):                        # কম্বলের ভাঁজ
        d.line([(24, 1352 + k * 30), (470, 1344 + k * 30)], fill=(112, 62, 68), width=6)
    # ---- টেবিল + প্রদীপ (ডানে)
    d.rectangle([604, 1268, 1016, 1308], fill=(74, 54, 42), outline=INK, width=8)
    d.rectangle([632, 1308, 664, 1560], fill=(58, 42, 34), outline=INK, width=6)
    d.rectangle([956, 1308, 988, 1560], fill=(58, 42, 34), outline=INK, width=6)
    d.rectangle([790, 1150, 836, 1270], fill=(122, 92, 58), outline=INK, width=6)  # ল্যাম্প বেস
    d.ellipse([780, 1268, 846, 1300], fill=(96, 70, 46), outline=INK, width=5)
    d.ellipse([792, 1106, 834, 1156], fill=(255, 224, 146), outline=INK, width=5)  # শিখা
    im = _glow_add(im, 813, 1150, 400, (255, 168, 88), 0.34)
    im = _glow_add(im, 813, 1300, 260, (255, 178, 100), 0.18)
    # ---- জানালার ঠান্ডা আলো মেঝেতে
    im = _glow_add(im, 840, 1700, 420, (104, 140, 208), 0.26, squash=0.38)
    im = _glow_add(im, 806, 640, 470, (104, 140, 208), 0.13)
    # ---- কর্নার ভিনিয়েট
    im = im.convert("RGB")
    vg = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vg).ellipse([-120, -90, W + 120, H + 110], fill=255)
    im = Image.composite(im, Image.new("RGB", (W, H), (7, 6, 9)), vg.filter(ImageFilter.GaussianBlur(180)))
    return im


def enl(im, x, y, txt, size, color, sp=0.0, alpha=255):
    """বাঁ-প্রান্ত থেকে en() (en কেন্দ্র-অ্যাঙ্করড)।"""
    f = ImageFont.truetype(EN, size)
    wid = sum(f.getlength(c) for c in txt) + sp * (len(txt) - 1)
    return en(im, (x + wid / 2, y), txt, size, color, sp, alpha)


def enr(im, x, y, txt, size, color, sp=0.0, alpha=255):
    """ডান-প্রান্ত থেকে en()।"""
    f = ImageFont.truetype(EN, size)
    wid = sum(f.getlength(c) for c in txt) + sp * (len(txt) - 1)
    return en(im, (x - wid / 2, y), txt, size, color, sp, alpha)


def enw(txt, size, sp=0):
    """en() যা আঁকে ঠিক তারই প্রস্থ মাপে।"""
    tmp = Image.new("RGBA", (1600, int(size * 2.4) + 20), (0, 0, 0, 0))
    en(tmp, (4, 6), txt, size, (255, 255, 255), sp)
    bb = tmp.split()[3].getbbox()
    return (bb[2] - bb[0]) if bb else 0


def phone(im, x, y, s=1.0, screen=None, glow=0.9, angle=0.0, rim=0.0):
    """ফোনের বডি + স্ক্রিন (screen: RGBA)"""
    w, h = 620 * s, 1240 * s
    lay = Image.new("RGBA", (int(w + 80 * s), int(h + 80 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([40 * s, 40 * s, 40 * s + w, 40 * s + h], radius=int(56 * s),
                        fill=(16, 16, 20), outline=(60, 60, 70), width=max(4, int(8 * s)))
    sw, sh = w - 44 * s, h - 44 * s
    if screen is not None:
        scr = screen.resize((int(sw), int(sh)), Image.LANCZOS)
        mask = Image.new("L", scr.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, scr.size[0], scr.size[1]],
                                               radius=int(48 * s), fill=255)
        lay.paste(scr, (int(62 * s), int(62 * s)), mask)
        d = ImageDraw.Draw(lay)
    if rim > 0.02:
        d.rounded_rectangle([40 * s, 40 * s, 40 * s + w, 40 * s + h], radius=int(56 * s),
                            outline=(150, 192, 236, int(200 * rim)), width=max(3, int(6 * s)))
    # নচ
    d.rounded_rectangle([40 * s + w / 2 - 70 * s, 66 * s, 40 * s + w / 2 + 70 * s, 100 * s],
                        radius=int(18 * s), fill=(10, 10, 12))
    if angle:
        lay = lay.rotate(angle, expand=True, resample=Image.BICUBIC)
    if glow > 0.02:
        g = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([x - 380 * s, y - 300 * s, x + 380 * s, y + 520 * s],
                                  fill=(180, 220, 255, int(60 * glow)))
        im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
    im.alpha_composite(lay, (int(x - lay.size[0] / 2), int(y - lay.size[1] / 2)))
    return im


def screen_sms(t, big=True):
    """বিকাশের ট্রানজেকশন সফল স্ক্রিন।"""
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (247, 246, 244, 255))
    d = ImageDraw.Draw(scr)
    # স্টেটাস বার
    d.rectangle([0, 0, sw, 64], fill=(255, 255, 255, 255))
    enl(scr, 44, 18, "9:47", 30, (40, 40, 46), 0)
    enr(scr, sw - 34, 18, "4G  ▮", 26, (40, 40, 46), 0)
    # হেডার
    d.rectangle([0, 64, sw, 226], fill=PINK + (255,))
    en(scr, (sw / 2, 96), "bKash", 54, (255, 255, 255), 2)
    B.draw(scr, (sw / 2, 162), "ট্রানজেকশন সফল", 32, (255, 240, 246), weight=700, anchor="ma")
    # টিক
    d.ellipse([sw / 2 - 74, 300, sw / 2 + 74, 448], fill=GREEN + (255,))
    d.line([(sw / 2 - 32, 376), (sw / 2 - 6, 404), (sw / 2 + 36, 348)],
           fill=(255, 255, 255), width=14)
    # অ্যামাউন্ট
    en(scr, (sw / 2, 500), "BDT 10,000", 62, (28, 26, 32), 0)
    B.draw(scr, (sw / 2, 574), "সফলভাবে পাঠানো হয়েছে", 34, (90, 86, 92), weight=700, anchor="ma")
    # বিস্তারিত
    rows = [("To", "Payel"), ("Reference", "Payel"), ("Date", "Yesterday, 9:47 PM"),
            ("From", "01XXX-XXXXXX")]
    y = 680
    for k, v in rows:
        d.line([(54, y - 18), (sw - 54, y - 18)], fill=(228, 224, 220), width=3)
        enl(scr, 54, y, k, 30, (120, 116, 122), 0)
        vs = 32
        while vs > 20 and 54 + enw(k, 30) + 26 + enw(v, vs) > sw - 54:
            vs -= 2
        enr(scr, sw - 54, y, v, vs, (34, 32, 38), 0)
        y += 108
    d.rounded_rectangle([54, y + 20, sw - 54, y + 130], radius=20, fill=(240, 238, 236),
                        outline=(220, 216, 212), width=3)
    B.draw(scr, (sw / 2, y + 58), "ফেরত পাঠানোর প্রয়োজন নেই", 28, (140, 136, 142),
           weight=700, anchor="ma")
    return scr


def screen_notif(t, show_banner=1.0):
    """লক-স্ক্রিনে নোটিফিকেশন।"""
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (10, 12, 18, 255))
    d = ImageDraw.Draw(scr)
    # ঘড়ি
    en(scr, (sw / 2, 92), "9:48", 104, (236, 234, 240), 0)
    B.draw(scr, (sw / 2, 250), "মঙ্গলবার, ১২ রমজান", 28, (170, 168, 180), weight=700, anchor="ma")
    if show_banner > 0.02:
        ap = min(1.0, show_banner)
        bl = Image.new("RGBA", scr.size, (0, 0, 0, 0))
        bd = ImageDraw.Draw(bl)
        bd.rounded_rectangle([24, 340, sw - 24, 560], radius=26, fill=(252, 250, 250, 255))
        bd.rounded_rectangle([24, 340, 34, 560], radius=5, fill=PINK + (255,))
        B.draw(bl, (58, 372), "bKash", 32, PINK, weight=800, anchor="la")
        B.draw(bl, (58, 418), "১০,০০০ টাকা পাঠানো হয়েছে", 32, (26, 24, 30), weight=800, anchor="la")
        B.draw(bl, (58, 470), "রেফারেন্স: পায়েল · এখনই", 28, (112, 108, 114), weight=700, anchor="la")
        if ap < 0.999:
            bl.putalpha(bl.getchannel("A").point(lambda v: int(v * ap)))
        scr.alpha_composite(bl)
    # ওয়াই-ফাই বন্ধ / সিম
    d.rectangle([0, 1010, sw, 1080], fill=(24, 26, 34, 255))
    B.draw(scr, (sw / 2, 1028), "ইন্টারনেট নেই · শুধু সিম", 28, (220, 160, 120), weight=700, anchor="ma")
    return scr


def diary_page(im, cx, cy, s=1.0, reveal=1.0):
    """খোলা ডায়েরি: হলদে পাতা, নীল কালির হাতের লেখা।"""
    sh = Image.new("RGBA", (int(900 * s), int(1150 * s)), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([10 * s, 10 * s, 890 * s, 1140 * s], radius=int(16 * s),
                                         fill=(0, 0, 0, 165))
    sh = sh.filter(ImageFilter.GaussianBlur(20 * s))
    im.alpha_composite(sh, (int(cx - sh.size[0] / 2 + 18 * s), int(cy - sh.size[1] / 2 + 24 * s)))
    lay = Image.new("RGBA", (int(900 * s), int(1150 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([10 * s, 10 * s, 890 * s, 1140 * s], radius=int(16 * s),
                        fill=(232, 220, 190), outline=(150, 132, 98), width=max(4, int(7 * s)))
    for i in range(19):                       # লাইন
        y = 90 * s + i * 52 * s
        d.line([(60 * s, y), (840 * s, y)], fill=(206, 192, 162), width=max(2, int(3 * s)))
    d.line([(450 * s, 20 * s), (450 * s, 1130 * s)], fill=(176, 158, 124), width=max(3, int(6 * s)))
    # বাঁ-পাতার পুরনো লেখা
    for i in range(7):
        d.line([(80 * s, (110 + i * 52) * s), (400 * s, (110 + i * 52) * s)],
               fill=(120, 118, 140, 150), width=max(3, int(5 * s)))
    # ডান পাতায় শেষ লেখা
    n = int(reveal * 5)
    lines = ["ভাইয়া, আমার", "মৃত্যু গোপন", "থাকুক। তবে", "পায়েলের টাকা", "থামিও না।"]
    for i in range(min(n, len(lines))):
        B.draw(lay, (490 * s, (108 + i * 92) * s), lines[i], int(46 * s), (44, 46, 92),
               weight=600, anchor="la")
    d.line([(500 * s, 900 * s), (700 * s, 900 * s)], fill=(44, 46, 92), width=max(3, int(5 * s)))
    # আলোর গ্রেড (ডান দিক উষ্ণ) + ভাঁজের ছায়া
    gr = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    dg = ImageDraw.Draw(gr)
    for i in range(int(900 * s)):
        a = int(70 * (i / (900 * s)) ** 1.6)
        dg.line([(i, 0), (i, lay.size[1])], fill=(255, 214, 156, a))
    gr.putalpha(ImageChops.multiply(gr.getchannel("A"),
                                    Image.new("L", lay.size, 255)))
    lay.alpha_composite(gr)
    fm = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(fm).rectangle([430 * s, 20 * s, 470 * s, 1130 * s], fill=(60, 46, 30, 46))
    lay.alpha_composite(fm)
    im.alpha_composite(lay, (int(cx - lay.size[0] / 2), int(cy - lay.size[1] / 2)))
    return im


def photo_frame(im, cx, cy, s=1.0, blur=0.0):
    """বাবার ছবি: পায়েল কোলে নিয়ে বাবার ছেলে — সেপিয়া, ফ্রেমে।"""
    w, h = 620 * s, 720 * s
    lay = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 0, w, h], fill=(104, 76, 48), outline=(54, 38, 24), width=max(6, int(12 * s)))
    d.rectangle([int(10 * s), int(10 * s), w - int(10 * s), h - int(10 * s)],
                outline=(140, 108, 68), width=max(3, int(5 * s)))
    inner = Image.new("RGB", (int(w - 56 * s), int(h - 56 * s)), (196, 172, 138))
    di = ImageDraw.Draw(inner)
    iw, ih = inner.size
    ink, skin, hair = (74, 52, 38), (220, 186, 148), (52, 38, 32)
    # দেয়াল ও মেঝে
    for i in range(int(ih * 0.70)):
        k = i / max(1.0, ih * 0.70)
        di.line([(0, i), (iw, i)], fill=(int(198 - 26 * k), int(176 - 26 * k), int(146 - 24 * k)))
    di.rectangle([0, ih * 0.70, iw, ih], fill=(150, 126, 98))
    di.line([(0, ih * 0.70), (iw, ih * 0.70)], fill=(118, 94, 70), width=4)
    # ---- পায়েল (বাঁয়ে, কোলে বাচ্চা)
    fx, fy, fr = iw * 0.40, ih * 0.350, iw * 0.118
    di.ellipse([fx - 1.20 * fr, fy - 1.32 * fr, fx + 1.20 * fr, fy + 2.55 * fr], fill=hair)
    di.ellipse([fx - 2.20 * fr, fy + 1.45 * fr, fx + 2.20 * fr, ih * 1.30], fill=(150, 84, 92))
    di.polygon([(fx - 1.55 * fr, fy + 2.30 * fr), (fx - 1.05 * fr, ih * 1.02),
                (fx + 1.05 * fr, ih * 1.02), (fx + 1.55 * fr, fy + 2.30 * fr)], fill=(176, 106, 110))
    di.line([(fx - 1.75 * fr, fy + 2.20 * fr), (fx - 0.55 * fr, fy + 2.55 * fr),
             (fx + 0.75 * fr, fy + 2.75 * fr)], fill=(176, 106, 110), width=int(0.42 * fr) + 4,
            joint="curve")
    di.ellipse([fx + 0.55 * fr, fy + 2.45 * fr, fx + 1.25 * fr, fy + 3.15 * fr],
               fill=skin, outline=ink, width=5)
    di.rectangle([fx - 0.42 * fr, fy + 0.72 * fr, fx + 0.42 * fr, fy + 1.55 * fr], fill=(196, 158, 122))
    di.ellipse([fx - fr, fy - 1.16 * fr, fx + fr, fy + 1.16 * fr], fill=skin, outline=ink, width=6)
    di.ellipse([fx - 1.06 * fr, fy - 0.98 * fr, fx - 0.92 * fr, fy + 0.10 * fr], fill=skin, outline=ink, width=4)
    di.ellipse([fx + 0.92 * fr, fy - 0.98 * fr, fx + 1.06 * fr, fy + 0.10 * fr], fill=skin, outline=ink, width=4)
    di.pieslice([fx - 1.10 * fr, fy - 1.30 * fr, fx + 1.10 * fr, fy + 0.42 * fr], 180, 360, fill=hair)
    di.line([(fx - 1.02 * fr, fy - 0.02 * fr), (fx - 0.55 * fr, fy - 0.22 * fr),
             (fx, fy - 0.10 * fr)], fill=hair, width=int(0.16 * fr) + 3, joint="curve")
    di.line([(fx + 1.02 * fr, fy - 0.02 * fr), (fx + 0.55 * fr, fy - 0.22 * fr),
             (fx, fy - 0.10 * fr)], fill=hair, width=int(0.16 * fr) + 3, joint="curve")
    for sx in (-1, 1):
        ex = fx + sx * 0.44 * fr
        di.ellipse([ex - 0.26 * fr, fy + 0.02 * fr, ex + 0.26 * fr, fy + 0.30 * fr], fill=(250, 246, 240))
        di.ellipse([ex - 0.13 * fr + sx * 0.02 * fr, fy + 0.09 * fr,
                    ex + 0.13 * fr + sx * 0.02 * fr, fy + 0.24 * fr], fill=(46, 34, 28))
        di.line([(ex - 0.28 * fr, fy - 0.02 * fr), (ex + 0.28 * fr, fy - 0.06 * fr)],
                fill=ink, width=5)
        di.line([(ex - 0.30 * fr, fy - 0.20 * fr), (ex + 0.30 * fr, fy - 0.26 * fr)],
                fill=hair, width=8)
    di.line([(fx + 0.02 * fr, fy + 0.34 * fr), (fx + 0.10 * fr, fy + 0.52 * fr),
             (fx - 0.06 * fr, fy + 0.56 * fr)], fill=(178, 132, 100), width=5)
    di.ellipse([fx - 0.30 * fr, fy + 0.70 * fr, fx + 0.30 * fr, fy + 0.86 * fr], fill=(178, 88, 84))
    di.arc([fx - 0.16 * fr, fy + 0.66 * fr, fx + 0.16 * fr, fy + 0.86 * fr], 20, 160,
           fill=(250, 240, 236), width=4)
    # ---- বাচ্চা (ডানে, কোলে)
    bx, by, br = iw * 0.695, ih * 0.545, iw * 0.098
    di.ellipse([bx - 2.05 * br, by + 0.55 * br, bx + 2.05 * br, ih * 0.99],
               fill=(122, 132, 96), outline=ink, width=6)
    di.ellipse([bx - br, by - 1.05 * br, bx + br, by + 1.05 * br], fill=(232, 198, 160),
               outline=ink, width=6)
    di.pieslice([bx - 1.02 * br, by - 1.14 * br, bx + 1.02 * br, by + 0.30 * br], 180, 360,
                fill=(58, 42, 34))
    di.ellipse([bx - 0.34 * br, by - 1.30 * br, bx + 0.34 * br, by - 0.80 * br], fill=(58, 42, 34))
    for sx in (-1, 1):
        ex = bx + sx * 0.38 * br
        di.ellipse([ex - 0.21 * br, by + 0.12 * br, ex + 0.21 * br, by + 0.50 * br], fill=(252, 248, 242))
        di.ellipse([ex - 0.11 * br, by + 0.22 * br, ex + 0.11 * br, by + 0.43 * br], fill=(44, 32, 26))
        di.ellipse([ex - 0.22 * br, by + 0.44 * br, ex + 0.22 * br, by + 0.66 * br], fill=(238, 178, 168))
    di.arc([bx - 0.20 * br, by + 0.52 * br, bx + 0.20 * br, by + 0.76 * br], 15, 165,
           fill=(150, 74, 66), width=4)
    di.ellipse([bx - 1.55 * br, by + 0.98 * br, bx - 1.05 * br, by + 1.55 * br], fill=(232, 198, 160),
               outline=ink, width=4)
    # ---- সেপিয়া টোন + ভিগনেট
    inner = Image.blend(inner, Image.new("RGB", inner.size, (198, 170, 132)), 0.16)
    vg = Image.new("L", inner.size, 0)
    dv = ImageDraw.Draw(vg)
    dv.ellipse([-iw * 0.14, -ih * 0.10, iw * 1.14, ih * 1.06], fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(70))
    dark = Image.new("RGB", inner.size, (86, 64, 44))
    inner = Image.composite(inner, dark, vg)
    if blur > 0.02:
        inner = inner.filter(ImageFilter.GaussianBlur(blur))
    lay.paste(inner, (int(28 * s), int(28 * s)))
    # গ্লাসের প্রতিচ্ছবি
    gl = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    ImageDraw.Draw(gl).polygon([(0, 0), (int(w * 0.42), 0), (0, int(h * 0.55))],
                               fill=(255, 250, 240, 26))
    lay.alpha_composite(gl)
    im.alpha_composite(lay, (int(cx - w / 2), int(cy - h / 2)))
    return im


def candle_glow(im, cx, cy, r=520, k=1.0):
    g = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 198, 120, int(70 * k)))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(110)))
    return im


def face_glow(im, cx, cy, r=520, col=(180, 210, 255), k=0.8):
    g = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r, cx + r, cy + r], fill=col + (int(80 * k),))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(100)))
    return im


# ------------------------------------------------------------------ শট
# ------------------------------------------------------------------ আলো ও অ্যানিমেশন
_RNG = np.random.default_rng(23)
RDROPS = [(_RNG.uniform(0, 1), _RNG.uniform(0, 1), _RNG.uniform(300, 620), _RNG.uniform(24, 58))
          for _ in range(70)]
DUST = [(_RNG.uniform(0, 1), _RNG.uniform(0, 1), _RNG.uniform(4, 16), _RNG.uniform(2, 5.5),
         _RNG.uniform(0, 6.28)) for _ in range(46)]


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def flick(t, base=1.0, amp=0.10, sp=7.3):
    return base + amp * (0.62 * math.sin(t * sp) + 0.38 * math.sin(t * sp * 2.7 + 1.3))


def blink(t, phase=0.0, period=3.4, low=0.06):
    ph = (t + phase) % period
    if ph < 0.09:
        return low
    if ph < 0.16:
        return 0.5
    if ph < 0.23:
        return 0.9
    return 1.0


def contact_shadow(im, x, ground, wid, k=0.55, dx=0.0):
    h2 = wid * 0.20
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([x + dx - wid / 2, ground - h2 / 2, x + dx + wid / 2,
                                ground + h2 / 2], fill=(0, 0, 0, int(255 * clamp(k))))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(max(4.0, wid * 0.14))))
    return im


def _shade(lay, cool=(150, 152, 180), amt=0.45, flip=False):
    """এক দিকের ঠান্ডা ছায়া — সিলুয়েটের ভেতরেই।"""
    g = Image.new("RGB", (256, 1))
    px = g.load()
    for i in range(256):
        t = i / 255.0
        if flip:
            t = 1.0 - t
        px[i, 0] = tuple(int(255 * (1.0 - (1.0 - c / 255.0) * amt * (1.0 - t))) for c in cool)
    g = g.resize(lay.size).filter(ImageFilter.GaussianBlur(10))
    out = ImageChops.multiply(lay.convert("RGB"), g)
    out.putalpha(lay.getchannel("A"))
    return out


def _hit(lay, at, col, k, r=470):
    """দিকনির্দেশক উষ্ণ আলো — চরিত্রের শরীরে, আলোর দিক থেকে।"""
    if k <= 0.01:
        return lay
    m = Image.new("L", lay.size, 0)
    ImageDraw.Draw(m).ellipse([at[0] - r, at[1] - r, at[0] + r, at[1] + r],
                              fill=int(255 * clamp(k)))
    m = m.filter(ImageFilter.GaussianBlur(r * 0.45))
    g = Image.new("RGBA", lay.size, col + (255,))
    g.putalpha(ImageChops.multiply(m, lay.getchannel("A")))
    return Image.alpha_composite(lay, g)


def _rim(lay, dx, dy, col, k, blur=4):
    a = lay.getchannel("A")
    sh = ImageChops.offset(a, int(dx), int(dy))
    edge = ImageChops.subtract(sh, a).filter(ImageFilter.GaussianBlur(blur))
    rl = Image.new("RGBA", lay.size, col + (0,))
    rl.putalpha(edge.point(lambda v: int(v * k)))
    return rl


def actor(im, ch, rim=None, tint=None, tint_k=0.0, hit_at=(813, 1150), cool=(150, 152, 180),
          shade=0.55, shadow=0.55, shadow_w=330, back_shadow=0.0, back_dir=(-112, 34), **kw):
    """চরিত্র + পড়ে থাকা ছায়া + দিকের আলো/ছায়া — ঘরের আলোর সাথে মিলিয়ে।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    cel.draw(lay, ch, **kw)
    sc = kw.get("scale", 1.0)
    if shadow > 0.01:
        x = kw.get("x", 540) + kw.get("sway", 0.0) * sc
        contact_shadow(im, x, kw.get("ground", 1600), shadow_w * sc, shadow)
    if back_shadow > 0.01:
        bs = Image.new("RGBA", im.size, (0, 0, 0, 0))
        bs.paste((0, 0, 0, int(255 * back_shadow)), (0, 0), lay.getchannel("A"))
        bs = ImageChops.offset(bs, int(back_dir[0]), int(back_dir[1])).filter(
            ImageFilter.GaussianBlur(34))
        im.alpha_composite(bs)
    if shade > 0.01:
        lut = [min(255, int(v * 1.08)) for v in range(256)]
        rgb = ImageChops.multiply(lay.convert("RGB"), Image.new("RGB", lay.size, (255, 255, 255)))
        rgb = rgb.point(lut * 3)
        rgb.putalpha(lay.getchannel("A"))
        lay = rgb
        flip = hit_at[0] < kw.get("x", 540)
        lay = _shade(lay, cool, shade, flip=flip)
    if tint and tint_k > 0.01:
        lay = _hit(lay, hit_at, tint, tint_k)
    if rim:
        col, k, dx, dy = rim
        if k > 0.01:
            im.alpha_composite(_rim(lay, dx, dy, col, k))
    im.alpha_composite(lay)
    return im


def rain(im, t, k=1.0):
    x0, y0, x1, y1 = 612, 276, 1004, 850
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for (u, v, sp, ln) in RDROPS:
        x = x0 + u * (x1 - x0)
        y = y0 + ((v * (y1 - y0) + t * sp) % (y1 - y0))
        d.line([(x, y), (x - 5, y + ln)], fill=(158, 188, 228, int(54 * k)), width=2)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rectangle([x0, y0, x1, y1], fill=255)
    lay.putalpha(ImageChops.multiply(lay.getchannel("A"), m))
    im.alpha_composite(lay)
    return im


def dust(im, t, k=1.0, col=(255, 218, 176)):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for (u, v, sp, sz, ph) in DUST:
        y = (v * H - t * sp) % H
        x = u * W + math.sin(t * 0.55 + ph) * 12
        a = int((20 + 22 * math.sin(t * 1.1 + ph)) * k)
        if a > 4:
            d.ellipse([x - sz / 2, y - sz / 2, x + sz / 2, y + sz / 2],
                      fill=col + (min(255, a),))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.3)))
    return im


def lamp(im, t, x=813, y=1140, k=1.0):
    f = flick(t, 1.0, 0.09, 8.1)
    return _glow_add(im.convert("RGB"), x, y, int(380 * f), (255, 172, 92), 0.26 * k * f).convert("RGBA")


def room(t, dark=0.0, lamp_k=1.0, rain_k=1.0, dust_k=0.8):
    im = plate(bg_room)
    if dark > 0.01:
        im = Image.blend(im.convert("RGB"), Image.new("RGB", (W, H), (6, 6, 9)),
                         clamp(dark)).convert("RGBA")
    im = rain(im, t, rain_k)
    if lamp_k > 0.02:
        im = lamp(im, t, k=lamp_k)
    return dust(im, t, dust_k)


def shot_sms(t):
    tt = t
    im = room(t, dark=0.52, lamp_k=0.0, rain_k=0.45, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 540, 1080, 620, (150, 190, 240), 0.16).convert("RGBA")
    im = photo_frame(im, 300, 470, s=1.05, blur=7)
    im = phone(im, 540, 1122, s=1.0, screen=screen_sms(t), glow=0.95, rim=0.55)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sub = "বাবা মারা গেছেন ৭ মাস আগে।"
    sw = B.width(sub, 44)
    ImageDraw.Draw(lay).rounded_rectangle([W / 2 - sw / 2 - 26, 128, W / 2 + sw / 2 + 26, 208],
                                          radius=16, fill=(10, 8, 11, 205))
    B.draw(lay, (W // 2, 144), sub, 44, (242, 234, 230), weight=800, anchor="ma")
    im.alpha_composite(lay)
    return cam(im, 1.045 + 0.05 * ease(tt / 6.5), 540, 1000)


def shot_ma(t):
    tt = t - 6.5
    im = room(t, dark=0.24, lamp_k=0.80, dust_k=1.1)
    f = flick(t, 1.0, 0.07, 6.4)
    # মা — কথা বলছেন, হাত নাড়ছেন
    g = (math.exp(-((t - 9.45) / 0.42) ** 2) + 0.9 * math.exp(-((t - 10.55) / 0.40) ** 2)
         + 0.6 * math.exp(-((t - 11.05) / 0.34) ** 2))
    env_m = env(t, "b2", 13.0) if t >= 9.0 else 0.0
    im = actor(im, cel.CHAR["ma"], x=300, ground=1742, scale=1.24, back_shadow=0.17,
               tint=(255, 198, 152), tint_k=0.15, 
               eyes=0.92 * blink(t, 0.4), brow=-0.30, mouth=0.06 + 0.42 * env_m,
               mshape="AA" if env_m > 0.35 else ("OO" if env_m > 0.10 else "closed"),
               tilt=0.10 + 0.03 * math.sin(t * 2.1),
               turn=-0.22 + 0.16 * ease((t - 9.9) / 0.8) - 0.05 * g,
               ankle_l=1.6 * math.sin(t * 0.7), ankle_r=-1.4 * math.sin(t * 0.7),
               head_drop=3 * math.sin(t * 2.6), sway=3.5 * math.sin(t * 0.75),
               breath=0.45 + 0.45 * math.sin(t * 1.9),
               arm_l=(9 + 9 * g, 14 + 7 * g), arm_r=(-11 - 40 * g, 20 + 26 * g),
               fist_l=0.30, fist_r=0.30, shadow=0.52, shadow_w=340)
    # নিশা — শুনছে, মাথা নাড়ছে
    env_n = env(t, "b2", 13.0) * 0.0
    im = actor(im, cel.CHAR["nisha"], x=812, ground=1766, scale=1.20, back_shadow=0.15,
               tint=(255, 198, 152), tint_k=0.15, 
               eyes=0.95 * blink(t, 1.9, 3.1), brow=0.22, mouth=0.0, mshape="closed",
               tilt=0.05 + 0.025 * math.sin(t * 2.4 + 1.0),
               turn=0.20 - 0.30 * ease((t - 10.2) / 0.7),
               ankle_l=-1.2 * math.sin(t * 0.62 + 2.1), ankle_r=1.1 * math.sin(t * 0.62 + 2.1),
               head_drop=5 * math.sin(t * 2.9 + 0.6), sway=2.6 * math.sin(t * 0.62 + 2.1),
               breath=0.5 + 0.5 * math.sin(t * 1.7 + 0.8),
               arm_l=(10 + 4 * math.sin(t * 1.6), 16), arm_r=(-9, 18), fist_l=0.35, fist_r=0.35,
               shadow=0.48, shadow_w=330)
    return cam(im, 1.07 + 0.05 * ease(tt / 5.0), 540, 1006)


def shot_unlock(t):
    tt = t - 11.5
    im = room(t, dark=0.60, lamp_k=0.0, rain_k=1.0, dust_k=0.7)
    im = _glow_add(im.convert("RGB"), 700, 1000, 700, (120, 168, 236), 0.20).convert("RGBA")
    scr = screen_notif(t, show_banner=0.0)
    im = phone(im, 806, 1006, s=0.70, screen=scr, glow=0.95, angle=-3.0, rim=1.0)
    im = actor(im, cel.CHAR["nisha"], x=268, ground=1838, scale=1.34, hit_at=(742, 1010), cool=(116, 136, 190), back_shadow=0.18,
               tint=(140, 176, 232), tint_k=0.055, 
               eyes=0.95 * blink(t, 0.9, 3.7), brow=0.10, mouth=0.0, mshape="closed",
               tilt=0.10, turn=0.16, head_drop=2 * math.sin(t * 2.2),
               sway=2.4 * math.sin(t * 0.7),
               breath=0.45 + 0.45 * math.sin(t * 1.8),
               arm_l=(12, 18), arm_r=(-13, 52), fist_l=0.3, fist_r=0.55, shadow=0.55, shadow_w=330)
    im = face_glow(im, 300, 950, 620, (150, 190, 240), 0.75)
    return cam(im, 1.02 + 0.06 * ease(tt / 5.5), 540, 1180)


def shot_notif(t):
    tt = t - 17.0
    im = room(t, dark=0.62, lamp_k=0.0, rain_k=0.8, dust_k=0.7)
    im = _glow_add(im.convert("RGB"), 700, 1100, 760, (120, 168, 236), 0.22).convert("RGBA")
    im = actor(im, cel.CHAR["nisha"], x=186, ground=1962, scale=1.52, hit_at=(760, 1180), cool=(116, 136, 190),
               tint=(140, 176, 232), tint_k=0.065, 
               eyes=1.0 * blink(t, 2.4, 2.9), brow=-0.45, mouth=0.22, mshape="OO",
               tilt=0.12, turn=0.18, head_drop=-3,
               sway=2.2 * math.sin(t * 0.8),
               breath=0.5 + 0.5 * math.sin(t * 2.0),
               arm_l=(11, 17), arm_r=(-16, 44), fist_l=0.3, fist_r=0.45, sweat=0.22, sweat_ph=t,
               shadow=0.55, shadow_w=340)
    im = phone(im, 744, 1170, s=0.92, screen=screen_notif(t, show_banner=clamp((tt - 0.6) / 0.3)),
               glow=1.0, angle=-2.0, rim=0.95)
    im = face_glow(im, 250, 1080, 520, (160, 200, 250), 0.7)
    return cam(im, 1.03 + 0.05 * ease(tt / 7.5), 540, 1150)


def shot_diary(t):
    tt = t - 24.5
    im = room(t, dark=0.50, lamp_k=0.0, rain_k=0.3, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 560, 980, 560, (255, 186, 110), 0.20).convert("RGBA")
    im = diary_page(im, 596, 950, s=0.64, reveal=clamp((tt - 0.8) / 3.2))
    im = actor(im, cel.CHAR["nisha"], x=196, ground=1876, scale=1.30, hit_at=(610, 950),
               tint=(255, 200, 154), tint_k=0.16, 
               eyes=0.9 * blink(t, 1.2, 3.3), brow=0.45, mouth=0.0, mshape="closed",
               tilt=0.26, turn=0.34, head_drop=6 + 2 * math.sin(t * 1.8),
               sway=2.0 * math.sin(t * 0.6),
               breath=0.45 + 0.45 * math.sin(t * 1.7),
               arm_l=(16, 22), arm_r=(12, 30), fist_l=0.3, fist_r=0.3, shadow=0.5, shadow_w=300)
    return cam(im, 1.03 + 0.07 * ease(tt / 6.5), 540, 1120)


def shot_photo(t):
    tt = t - 31.0
    im = room(t, dark=0.44, lamp_k=0.0, rain_k=0.25, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 596, 706, 540, (255, 196, 132), 0.26).convert("RGBA")
    im = photo_frame(im, 596, 706, s=0.86, blur=0.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    B.draw(lay, (600, 1040), "পায়েলের ছেলে · দুই বছরের", 40, (250, 240, 226),
           weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = actor(im, cel.CHAR["nisha"], x=286, ground=2062, scale=1.30, hit_at=(596, 780),
               tint=(255, 200, 154), tint_k=0.16, 
               eyes=1.0 * blink(t, 0.5, 3.5), brow=-0.28, mouth=0.10, mshape="OO",
               tilt=0.10, turn=0.20, head_drop=-9,
               sway=2.0 * math.sin(t * 0.7),
               breath=0.5 + 0.5 * math.sin(t * 1.9),
               sweat=0.24, sweat_ph=t, arm_l=(12, 20), arm_r=(-12, 26), fist_l=0.3, fist_r=0.3,
               shadow=0.5, shadow_w=320)
    return cam(im, 1.04 + 0.09 * ease(tt / 6.5), 540, 1160)


def shot_choice(t):
    tt = t - 37.5
    im = Image.new("RGBA", (W, H), (8, 7, 10, 255))
    d = ImageDraw.Draw(im)
    # পেছনে হালকা আলোর নিঃশ্বাস
    im = _glow_add(im.convert("RGB"), 540, 900, 620, (32, 30, 44), 0.55).convert("RGBA")
    B.draw(im, (W // 2, 210), "তুমি হলে কী করতে?", 62, (246, 244, 248), weight=800, anchor="ma")
    cards = [("A", "মাকে সব দেখাবে", ["স্মৃতি ভাঙবে,", "বাচ্চার ভাত বন্ধ"], (176, 52, 48)),
             ("B", "চুপ থাকবে", ["মা সত্যি জানবে না,", "তোমার টাকা যাবে"], (54, 92, 150))]
    for i, (tag, head, sub, col) in enumerate(cards):
        y0 = 390 + i * 430
        ap = clamp((tt - (0.5 + i * 0.45)) / 0.45)
        if ap <= 0:
            continue
        x0, x1 = 80, W - 80
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        off = int(26 * (1 - ease(ap)))
        dl.rounded_rectangle([x0, y0 + off, x1, y0 + 270 + off], radius=28, fill=(18, 17, 22, 246),
                             outline=col + (245,), width=6)
        dl.rounded_rectangle([x0 + 30, y0 + 30 + off, x0 + 130, y0 + 130 + off], radius=18,
                             fill=col + (255,))
        en(lay, (x0 + 80, y0 + 54 + off), tag, 56, (255, 250, 250), 0, 255)
        B.draw(lay, (x0 + 168, y0 + 44 + off), head, 54, (246, 244, 248), weight=800, anchor="la")
        for li, ln in enumerate(sub):
            B.draw(lay, (x0 + 170, y0 + 146 + li * 56 + off), ln, 36, (202, 196, 204),
                   weight=700, anchor="la")
        if ap < 0.999:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * ap)))
        im.alpha_composite(lay)
    if tt > 1.9:
        a2 = clamp((tt - 1.9) / 0.4)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        B.draw(lay, (W // 2, 1330), "কমেন্টে লেখো — A নাকি B", 56, GOLD, weight=800, anchor="ma")
        if a2 < 0.999:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a2)))
        im.alpha_composite(lay)
    return vignette(im.convert("RGB"), 0.38).convert("RGBA")


def shot_loop(t):
    tt = t - LOOP
    im = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    if tt < 0.20:
        return im
    im = room(t, dark=0.58, lamp_k=0.0, rain_k=0.7, dust_k=0.8)
    im = _glow_add(im.convert("RGB"), 540, 1080, 700, (120, 168, 236), 0.20).convert("RGBA")
    scr = screen_notif(t, show_banner=clamp((tt - 0.18) / 0.35))
    im = phone(im, 540, 1080, s=1.02, screen=scr,
               glow=0.9 + 0.5 * (1 - clamp(tt / 0.6)), rim=0.85)
    if tt >= 1.20:
        return shot_sms(tt - 1.20)
    return cam(im, 1.045 + 0.012 * math.sin(t * 2.2), 540, 1000)


SHOT_FN = {"sms": shot_sms, "ma": shot_ma, "unlock": shot_unlock, "notif": shot_notif,
           "diary": shot_diary, "photo": shot_photo, "choice": shot_choice, "loop": shot_loop}


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (0.30, 4.40, "মৃত বাবার বিকাশ নম্বর থেকে প্রতি মাসে ১০ হাজার টাকা!", ["বিকাশ নম্বর", "১০ হাজার"], []),
    (4.40, 8.50, "রেফারেন্সে লেখা: পায়েল।", ["পায়েল"], []),
    (9.00, 11.60, "বাবা মারা গেছেন সাত মাস আগে।", [], ["সাত মাস"]),
    (11.60, 14.90, "মা বলেছিলেন সিমটা ফেলে দিতে। নিশা ফেলেনি।", ["সিমটা"], []),
    (15.40, 19.60, "লোডশেডিংয়ের রাতে ফোন আনলক করল…", ["লোডশেডিংয়ের"], []),
    (19.60, 24.30, "টাকা গেছে — আজ। মরা মানুষের নম্বর থেকে।", [], ["মরা মানুষের"]),
    (25.00, 28.40, "বাবার ডায়েরির শেষ পাতা…", ["ডায়েরির"], []),
    (28.40, 33.10, "“আমার মৃত্যু গোপন থাকুক, পায়েলের টাকা থামিও না।”", ["পায়েলের"], []),
    (34.00, 37.40, "টাকা পাঠাচ্ছেন চাচা — বাবার শেষ কথা মেনে।", ["চাচা"], []),
    (37.40, 42.40, "এখন তুমি কী করবে?", [], ["কী করবে"]),
]


def draw_caps(im, t):
    if t > LOOP - 0.2:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.08:
                al = (t - a) / 0.08
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            size = 54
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
            y0 = 1660 - (len(lines) - 1) * 74
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 74
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(158 * al)))
                for wd in ln:
                    clean = wd.strip("।,!—“”…")
                    col = (250, 248, 246)
                    if any(k in clean for k in rk):
                        col = DRED
                    elif any(k in clean for k in yk):
                        col = GOLD
                    B.draw(lay, (x + 3, y + 3), wd, size, (0, 0, 0), weight=800, anchor="la")
                    B.draw(lay, (x, y), wd, size, col, weight=800, anchor="la")
                    x += B.width(wd, size) + gap
            if al < 0.999:
                lay.putalpha(lay.getchannel("A").point(lambda v: int(v * al)))
            im.alpha_composite(lay)
            break
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.38).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    a = 0.0
    if t > DUR - 0.50:
        a = max(a, (t - (DUR - 0.50)) / 0.50 * 0.0)   # লুপে ফেড নেই
    if a > 0.001:
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


# ------------------------------------------------------------------ অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(41)
    mix = np.zeros(n, np.float32)
    # নিচু ড্রোন (উদাস)
    mix += (0.085 * np.sin(2 * np.pi * 98 * t) + 0.05 * np.sin(2 * np.pi * 147 * t)
            + 0.03 * np.sin(2 * np.pi * 196 * t)).astype(np.float32)
    # রুম টোন
    mix += (np.convolve(rng.standard_normal(n), np.ones(900) / 900, mode="same") * 0.16).astype(np.float32)
    # নোটিফিকেশন "টুং" ×২
    for at in (0.9, 19.9, 42.9):
        ln = int(0.9 * SR)
        x = np.arange(ln) / SR
        tn = (np.sin(2 * np.pi * 880 * x) * np.exp(-x * 4) * 0.30
              + np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 6) * 0.18)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += tn.astype(np.float32)
    # লোডশেডিং: হঠাৎ নীরবতা (15.4 s) — ড্রোন নেমে যায়
    duck_env = np.clip((t - 15.3) / 0.4, 0, 1) * np.clip((19.4 - t) / 0.6, 0, 1)
    mix *= (1.0 - 0.55 * duck_env)
    # কাগজের শব্দ (ডায়েরি)
    for at in (25.6, 26.4, 27.3):
        ln = int(0.35 * SR)
        x = np.arange(ln) / SR
        pp = (np.convolve(rng.standard_normal(ln), np.ones(12) / 12, mode="same")
              * np.exp(-x * 10) * 0.28)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += pp.astype(np.float32)
    # হৃদস্পন্দন (ফটো ও চয়েসে)
    bt = 31.0
    while bt < 42.4:
        for off, g in ((0.0, 0.5), (0.22, 0.32)):
            ln = int(0.18 * SR)
            x = np.arange(ln) / SR
            hb = np.sin(2 * np.pi * 62 * x) * np.exp(-x * 26) * g
            j = int((bt + off) * SR)
            if j + ln < n:
                mix[j:j + ln] += hb.astype(np.float32)
        bt += 0.92
    # রাইজার (লুপের আগে)
    ln = int(2.4 * SR)
    x = np.arange(ln) / SR
    fr = 90 * (1500 / 90) ** (x / 2.4)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x / 2.4) ** 2.4 * 0.20
    j = int((LOOP - 2.4) * SR)
    mix[j:j + ln] += rs.astype(np.float32)
    # সাব-হিট
    for at, amp, f in ((0.15, 0.5, 40), (42.5, 0.7, 36)):
        ln = int(2.2 * SR)
        x = np.arange(ln) / SR
        b = (np.sin(2 * np.pi * f * np.exp(-x * 1.4) * x) * np.exp(-x * 2.2) * 0.8
             + rng.standard_normal(ln) * np.exp(-x * 9) * 0.16) * amp
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += b.astype(np.float32)[:m]
    # VO + ডাক
    duck = np.ones(n, np.float32)
    for c, at in VO:
        a0, a1 = at - 0.14, VEND[c] + 0.18
        duck -= 0.6 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.4, 1.0)
    for c, at in VO:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1300) / 1300, mode="same") * 0.45
        sig = (a + wet * 0.18).astype(np.float32)
        j = int(at * SR)
        m = min(len(sig), n - j)
        mix[j:j + m] += sig[:m] * 2.55
    mix = np.tanh(mix * 1.12)
    mix[0:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    mix[-int(0.25 * SR):] *= np.linspace(1, 0.9, int(0.25 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "bk-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_bk.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).convert("RGB").tobytes())
        if f % 240 == 0:
            print(f"  {f}/{NFR}", flush=True)
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "bkash-story.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/bkq", exist_ok=True)
    for t in (1.0, 4.0, 8.0, 10.5, 13.0, 16.5, 20.5, 23.0, 26.5, 29.5, 32.5, 35.0, 39.0, 41.0, 43.4, 44.6):
        frame(t).save(f"/tmp/bkq/f{t:05.1f}.png")
    print("qa ok")


def thumb():
    im = shot_sms(0.0).convert("RGBA")
    scr = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ds = ImageDraw.Draw(scr)
    for yy in range(1440, H):
        ds.line([(0, yy), (W, yy)], fill=(6, 5, 8, int(238 * min(1.0, (yy - 1440) / 260.0))))
    im.alpha_composite(scr)
    B.draw(im, (W // 2, 1560), "মৃত বাবার নম্বর থেকে", 78, (255, 255, 255), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1656), "প্রতি মাসে ১০,০০০ টাকা!", 80, GOLD, weight=800, anchor="ma")
    B.draw(im, (W // 2, 1790), "রেফারেন্স: পায়েল", 50, (234, 228, 226), weight=800, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "bkash-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    elif cmd == "thumb":
        thumb()
    else:
        render()
```

---

## ৮) ফুল কোড — `bntext.py` (বাংলা টেক্সট)

```python
"""Bangla text rendering: HarfBuzz shaping + FreeType rasterising.

PIL (this build) has no Raqm, so complex-script shaping is done here by hand:
shape the string with uharfbuzz to get glyph ids + positions, then blit each
glyph through FreeType.  Result is an RGBA image with correct conjuncts,
matras and the taka sign (৳).
"""
import os
import threading

import freetype
import uharfbuzz as hb
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FONT_PATH = os.path.join(HERE, "fonts", "NotoSansBengali-VF.ttf")
_FB = os.path.join(HERE, "fonts", "NotoSansBengali-Bold.ttf")

_lock = threading.Lock()
_cache = {}
_faces = {}


def _font_bytes():
    return open(FONT_PATH, "rb").read()


_BLOB = None


def _hb_font(size, weight=700):
    global _BLOB
    if _BLOB is None:
        _BLOB = _font_bytes()
    face = hb.Face(_BLOB)
    font = hb.Font(face)
    font.scale = (int(size * 64), int(size * 64))
    if weight is not None:
        try:
            font.set_variations({"wght": float(weight), "wdth": 100.0})
        except Exception:
            pass
    return font


def _ft_face(size, weight=700):
    key = (int(size), int(weight or 400))
    f = _faces.get(key)
    if f is None:
        f = freetype.Face(FONT_PATH)
        try:
            f.set_var_design_coords([float(weight or 400), 100.0])
        except Exception:
            pass
        f.set_char_size(int(round(size * 64)))
        _faces[key] = f
    return f


def _runs(text):
    """ল্যাটিন/বাংলা আলাদা script-run-এ ভাগ (Common চিহ্ন আগের রানে যোগ)।"""
    runs, cur = [], None
    for ch in text:
        o = ord(ch)
        if 0x980 <= o <= 0x9FF:
            s = "Beng"
        elif o < 128 and (ch.isalnum() or ch in "-'’"):
            s = "Latn"
        else:
            s = None
        if s is None:
            if cur is None:
                cur = ["Latn", ""]
            cur[1] += ch
        elif cur is None:
            cur = [s, ch]
        elif cur[0] == s:
            cur[1] += ch
        else:
            runs.append(tuple(cur))
            cur = [s, ch]
    if cur:
        runs.append(tuple(cur))
    return runs


def _layout(text, size, weight, tracking=0.0):
    """প্রতি রান আলাদা script দিয়ে shape → (gid, x_off, y_off, x_adv) + মোট প্রস্থ।"""
    font = _hb_font(size, weight)
    out, pen = [], 0.0
    for script, run in _runs(text):
        buf = hb.Buffer()
        buf.add_str(run)
        buf.direction = "ltr"
        buf.script = "beng" if script == "Beng" else "latn"
        buf.language = "bn" if script == "Beng" else "en"
        hb.shape(font, buf, {"kern": True, "liga": True, "ccmp": True, "locl": True})
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append((info.codepoint, pen + pos.x_offset / 64.0, pos.y_offset / 64.0,
                        pos.x_advance / 64.0))
            pen += pos.x_advance / 64.0 + tracking
    return out, pen


def measure(text, size, weight=700, tracking=0.0):
    """(width, height, ascent, descent) of one line in pixels."""
    glyphs, w = _layout(text, size, weight, tracking)
    return (max(1.0, w), size * 1.32, size * 0.95, size * 0.37)


def render(text, size, color=(255, 255, 255), weight=700, tracking=0.0,
           pad=0):
    """Render one line of Bangla text to an RGBA image."""
    size = int(round(size))
    key = (text, size, tuple(color), weight, round(tracking, 2), pad)
    img = _cache.get(key)
    if img is not None:
        return img

    glyphs, w = _layout(text, size, weight, tracking)
    asc, desc = size * 0.95, size * 0.37
    W = int(w + 2 * pad + 4)
    H = int(asc + desc + 2 * pad + 4)
    img = Image.new("RGBA", (max(1, W), max(1, H)), (0, 0, 0, 0))

    ft = _ft_face(size, weight)
    pen_x = pad + 2.0
    base_y = pad + 2 + asc
    with _lock:
        for gid, xo, yo, xa in glyphs:
            gx = pen_x + xo
            gy = base_y - yo
            try:
                ft.load_glyph(gid, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_NO_HINTING)
                bmp = ft.glyph.bitmap
                if bmp.width and bmp.rows:
                    mode = "L" if bmp.pixel_mode == freetype.FT_PIXEL_MODE_GRAY else "1"
                    glyph = Image.frombytes(mode, (bmp.width, bmp.rows), bytes(bmp.buffer))
                    if glyph.mode != "L":
                        glyph = glyph.convert("L")
                    mask = Image.new("L", img.size, 0)
                    mask.paste(glyph, (int(round(gx + ft.glyph.bitmap_left)),
                                       int(round(gy - ft.glyph.bitmap_top))))
                    img.paste(Image.new("RGBA", img.size, tuple(color) + (255,)), (0, 0), mask)
            except Exception:
                pass
    _cache[key] = img
    return img


def draw(canvas, xy, text, size, color=(255, 255, 255), weight=700,
         tracking=0.0, anchor="ls"):
    """Blit a line onto an RGBA/L canvas.  anchor: ls (left-baseline),
    ls -> left/top by default ('la'), 'mm' centre, 'rm' right."""
    img = render(text, size, color, weight, tracking)
    x, y = xy
    if anchor in ("mm", "mc"):
        x -= img.width / 2
        y -= img.height / 2
    elif anchor in ("rm", "rc"):
        x -= img.width
        y -= img.height / 2
    elif anchor in ("ma", "mt"):
        x -= img.width / 2
    elif anchor == "ra":
        x -= img.width
    elif anchor == "lm":
        y -= img.height / 2
    elif anchor in ("ls", "la", "lt"):
        pass
    if canvas.mode == "RGBA":
        canvas.alpha_composite(img, (int(round(x)), int(round(y))))
    else:
        canvas.paste(img, (int(round(x)), int(round(y))), img)
    return img


def width(text, size, weight=700, tracking=0.0):
    return render(text, size, (255, 255, 255), weight, tracking).width


def wrap(text, size, maxw, weight=700, tracking=0.0):
    """Greedy word wrap by measured width."""
    words, lines, cur = text.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if measure(t, size, weight, tracking)[0] <= maxw or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines
```

---

## ৯) ফুল কোড — `dd_film.py` (হেল্পার)

```python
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
```

---

## ১০) চেকলিস্ট (রেন্ডারের আগে)

- [ ] VO ৫ লাইন, মোট ≤ ৪৩ সেকেন্ড, শেষ লাইন ৪২.৯-এর আগে
- [ ] প্রতি শটে নড়াচড়া (শ্বাস/পলক/ক্যামেরা) — কোনো ১.৫ সেকেন্ডের বেশি স্থির ফ্রেম নেই
- [ ] ক্যাপশন মুখ/হাত ঢাকছে না, লাইন-ব্রেক ঠিক
- [ ] টাইমার একমুখী (monotonic)
- [ ] `frame(0)` == `frame(DUR-1/24)` (লুপ)
- [ ] অডিও 45.00 s, peak ≤ 0.9, VO ডাকিং ঠিক
- [ ] থাম্বে ৩ লাইন + ব্যাজ, টেক্সট ফ্রেমের বাইরে যায়নি
- [ ] commit + push + raw লিংক রিপোর্টে
