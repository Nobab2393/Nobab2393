"""পাঁচ রকম শর্ট — একই গল্প, পাঁচটা ফরম্যাট.

Zinho Automates-এর «five proven styles» মই ধরে বানানো স্যাম্পল প্যাক। একই কাস্ট, একই প্লেট,
একই গ্রেড — শুধু ফরম্যাট বদলায়, তাই পার্থক্যটা চোখে পড়ে:

  ১ · এক্সপ্লেইনার   — প্রশ্ন, তারপর তিনটা দ্রুত শট, তারপর উত্তর। ক্যাপশন কার্ড, প্রগ্রেস বার।
  ২ · নাটক / সিরিজ   — সিনেমার গ্রেড, লেটারবক্স, «অংশ ১/২» ট্যাগ, সাবটাইটেল।
  ৩ · ফেসফেস চ্যানেল — যন্ত্রের গলা, সেপিয়া-ডুওটোন, ফ্লিকার, চ্যানেল ওয়ার্ডমার্ক, EP চিপ।
  ৪ · প্রেজেন্টার     — ক্যামেরায় মুখ, শব্দে-শব্দে ক্যাপশন, প্রোডাক্ট চিপ, শেষে CTA।
  ৫ · শূন্য থেকে      — স্ক্রিপ্ট → ক্যারেক্টার → স্টোরিবোর্ড (পেন্সিল) → অ্যানিমেশন → ক্যাপশন।

    python3 viral.py                     # পাঁচটা ক্লিপ -> build/style-*.mp4
    python3 viral.py --stills 1,3        # রিভিউ ফ্রেম

ভয়েস ফাইল সব পার্ট ২-এর `audio/trim/` থেকেই আসে, ফিল্টারও `score.FILTERS`-এরই — নতুন করে
কিছু রেকর্ড হয়নি, শুধু ফরম্যাট বদলেছে।
"""

import argparse
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

import cel_actors
import deva
import film
import plan
import score

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
W, H, FPS = film.W, film.H, film.FPS

TL = json.load(open(os.path.join(BUILD, "timeline.json")))
BY = {n["id"]: n for n in TL["narration"]}
text_of = {b["id"]: b["text"] for b in __import__("lines").BEATS}

WHITE = (240, 238, 232)
DIM = (150, 162, 160)
RED = (226, 62, 54)


def bn(n):
    return film.bn(n)


# --------------------------------------------------------------------------- text helpers
@__import__("functools").lru_cache(maxsize=512)
def wrap(text, size, weight, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if deva.layout(t, size, weight)[1] <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def block(base, xy, text, size, weight=600, width=880, color=WHITE, lh=1.55,
          halo=(0, 0, 0), anchor="mm"):
    lines = wrap(text, size, weight, width)
    total = len(lines) * size * lh
    y = xy[1] - total / 2 + size * lh / 2
    for line in lines:
        deva.draw_text(base, (xy[0], y), line, size, weight, color, anchor=anchor,
                       shadow=halo, shadow_blur=max(4, size // 6))
        y += size * lh
    return total


def chip(im, xy, text, size=26, weight=600, fg=WHITE, bg=(10, 12, 14), alpha=228,
         pad=(16, 9), anchor="lm", border=None):
    w = deva.layout(text, size, weight)[1]
    w, h = int(w + pad[0] * 2), int(size * 1.45 + pad[1])
    x, y = xy
    if anchor == "lm":
        box = [x, y - h / 2, x + w, y + h / 2]
    elif anchor == "rm":
        box = [x - w, y - h / 2, x, y + h / 2]
    else:
        box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle(box, radius=6, fill=tuple(bg) + (alpha,),
                        outline=(tuple(border) + (255,)) if border else None, width=2)
    im.alpha_composite(lay)
    deva.draw_text(im, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), text, size, weight, fg)
    return box


def bar(im, frac, y=H - 16, height=8, color=RED):
    d = ImageDraw.Draw(im)
    d.rectangle([0, y, W, y + height], fill=(28, 28, 30, 255))
    d.rectangle([0, y, int(W * min(1.0, max(0.0, frac))), y + height], fill=tuple(color) + (255,))


def fade(im, a):
    im = im.convert("RGB")
    if a >= 1.0:
        return im
    arr = (np.asarray(im.convert("RGB")).astype(np.float32) * max(0.0, a)).astype(np.uint8)
    return Image.fromarray(arr, "RGB")


# --------------------------------------------------------------------------- looks
def pencil(im):
    """Storyboard: graphite on warm paper — edges only, then a little bleed."""
    g = im.convert("L").filter(ImageFilter.GaussianBlur(1.1))
    e = np.asarray(g.filter(ImageFilter.FIND_EDGES)).astype(np.float32)
    e = e / max(1.0, e.max())
    lines = np.clip(1.0 - e * 2.6, 0.0, 1.0) ** 0.7      # 1 = paper, 0 = graphite
    paper = np.array([234, 226, 205], np.float32)
    out = paper[None, None, :] * (0.12 + 0.88 * lines[..., None])
    rng = np.random.default_rng(7)
    out += rng.normal(0, 3.5, (H, W, 1))
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")
    return img.filter(ImageFilter.GaussianBlur(0.5))


def duotone(im, t):
    """Faceless channel: sepia plates, gate weave and a lamp that is not steady."""
    a = np.asarray(im.convert("L")).astype(np.float32) / 255.0
    dark = np.array([16, 21, 22], np.float32)
    light = np.array([214, 202, 178], np.float32)
    out = dark[None, None, :] + (light - dark)[None, None, :] * np.clip(a * 1.08, 0, 1)[..., None]
    out *= 0.92 + 0.08 * math.sin(t * 27.0) + 0.04 * math.sin(t * 3.1)
    out += np.random.default_rng(int(t * 300) % 9973).normal(0, 6.0, out.shape)
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")
    dy = int(round(math.sin(t * 2.0) * 1.6))
    if dy:
        img = Image.fromarray(np.roll(np.asarray(img), dy, axis=0))
    # a hairline scratch, the way a print gets one
    d = ImageDraw.Draw(img)
    x = int(W * (0.15 + 0.7 * ((t * 0.11) % 1.0)))
    d.line([(x, 0), (x + 6, H)], fill=(120, 116, 104), width=1)
    return img


# --------------------------------------------------------------------------- the styles
def shots_for(style, t):
    for s in style["shots"]:
        if s["t0"] <= t < s["t1"]:
            return s
    return style["shots"][-1]


def beat_for(style, t):
    cur = style["beats"][0]
    for b in style["beats"]:
        if t >= b["at"] - 0.20:
            cur = b
    return cur


def render_frame(style, t):
    s = shots_for(style, t)
    u = (t - s["t0"]) / max(0.2, s["t1"] - s["t0"])
    if s.get("sheet"):
        im = sheet(style)
    elif s.get("bg"):
        plate = film.view(dict(bg=s["bg"], cam=s["cam"], flip=s.get("flip", False)), u)
        im = plate.convert("RGBA")
        if s.get("actors"):
            film.draw_actors(im, dict(actors=s["actors"], **{k: v for k, v in s.items()
                                                            if k in ("tilt", "tremor", "lean")}),
                             beat_for(style, t), t, u)
        film.foreground(im, plate, s.get("fg", 0.0))
        im = im.convert("RGB")
    else:
        im = Image.new("RGB", (W, H), s.get("ink", (6, 8, 10)))
    im = film.cine(im, t, s.get("grain", 1.0))
    if s.get("rx"):
        im = film.reception(im, t, s["rx"])
    if s.get("look") == "pencil":
        im = pencil(im)
    if s.get("look") == "duotone":
        im = duotone(im, t)
    return im


# ---- ১ · explainer
def ov_explainer(im, t, style):
    out = im.convert("RGBA")
    dur = style["dur"]
    for (a, b, text) in style["caption"]:
        if a <= t < b:
            k = min(1.0, (t - a) / 0.18)
            y = H - 420
            lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            d.rectangle([0, y - 96, W, y + 96], fill=(8, 10, 12, int(190 * k)))
            out.alpha_composite(lay)
            block(out, (W // 2, y), text, 46, 600, 900, WHITE, 1.5)
    if t < 1.15:                                   # the question card holds the first beat
        a = min(1.0, t / 0.25)
        lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rectangle([0, 0, W, H], fill=(6, 8, 10, int(255 * a)))
        d.rectangle([70, H // 2 - 250, W - 70, H // 2 - 246], fill=tuple(RED) + (255,))
        out.alpha_composite(lay)
        block(out, (W // 2, H // 2 - 120), "২০১০ সালের পর", 66, 700, 940, WHITE, 1.3)
        block(out, (W // 2, H // 2 - 10), "এই নম্বরটা কেন বন্ধ?", 66, 700, 940, RED, 1.3)
        block(out, (W // 2, H // 2 + 150), "উত্তরটা রেকর্ডিংয়ের ভেতরেই আছে।", 34, 500, 860, DIM, 1.5)
    else:
        chip(out, (54, 96), "এক্সপ্লেইনার · ৩০ সেকেন্ডে", 26, 600, WHITE, (12, 14, 16), 220)
    bar(out, t / dur)
    return out.convert("RGB")


# ---- ২ · drama
def ov_drama(im, t, style):
    out = im.convert("RGBA")
    d = ImageDraw.Draw(out)
    d.rectangle([0, 0, W, 118], fill=(4, 5, 6, 255))
    d.rectangle([0, H - 118, W, H], fill=(4, 5, 6, 255))
    chip(out, (W - 54, H - 170), "অংশ ১ / ২", 26, 600, (236, 226, 220), (14, 12, 12), 0,
         anchor="rm", border=(120, 40, 36))
    for (a, b, text) in style["caption"]:
        if a <= t < b:
            block(out, (W // 2, H - 210), text, 40, 600, 900, (238, 232, 224), 1.5)
    if t < 1.0:
        a = min(1.0, t / 0.3)
        lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([0, 0, W, H], fill=(4, 5, 6, int(255 * a)))
        out.alpha_composite(lay)
        block(out, (W // 2, H // 2 - 40), "আর্কাইভের টেপ", 58, 700, 900, (232, 228, 220), 1.3)
        block(out, (W // 2, H // 2 + 60), "অংশ ১", 40, 600, 900, RED, 1.3)
    return out.convert("RGB")


# ---- ৩ · faceless channel
def ov_faceless(im, t, style):
    out = im.convert("RGBA")
    dur = style["dur"]
    deva.draw_text(out, (54, 74), "ভূত এফএম", 30, 700, (226, 216, 196), anchor="lm",
                   shadow=(0, 0, 0), shadow_blur=8)
    deva.draw_text(out, (54, 112), "আর্কাইভ · সত্য ঘটনা", 20, 500, (168, 158, 140), anchor="lm")
    chip(out, (W - 54, 92), "EP %s" % bn(12), 24, 600, (232, 222, 200), (26, 24, 20), 0,
         anchor="rm", border=(120, 104, 76))
    for (a, b, text) in style["caption"]:
        if a <= t < b:
            y = H - 300
            lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
            ImageDraw.Draw(lay).rectangle([0, y - 78, W, y + 78], fill=(10, 10, 10, 170))
            out.alpha_composite(lay)
            block(out, (W // 2, y), text, 40, 600, 900, (240, 234, 220), 1.45)
    if t < 1.6:
        a = min(1.0, t / 0.3)
        lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([0, 0, W, H], fill=(8, 8, 8, int(255 * a)))
        out.alpha_composite(lay)
        block(out, (W // 2, H // 2 - 60), "যে ঘোষক মারা গেছেন", 54, 700, 900, (236, 228, 208), 1.35)
        block(out, (W // 2, H // 2 + 40), "কিন্তু তাঁর গলা আজও বাজছে", 30, 500, 900, (170, 160, 140), 1.5)
    bar(out, t / dur, color=(150, 122, 62))
    return out.convert("RGB")


# ---- ৪ · presenter
def ov_presenter(im, t, style):
    out = im.convert("RGBA")
    d = ImageDraw.Draw(out)
    # the caption sits where the presenter is not
    for (a, b, text) in style["caption"]:
        if a <= t < b:
            k = min(1.0, (t - a) / 0.12)
            size = int(56 * (0.94 + 0.06 * k))
            block(out, (W // 2, H - 470), text, size, 700, 960, (255, 250, 240), 1.35,
                  halo=(0, 0, 0))
    if 2.2 <= t < 5.0:                              # the "product" beat
        a = min(1.0, (t - 2.2) / 0.25)
        x0 = int(W - 54 - 360 * a)
        lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
        dd = ImageDraw.Draw(lay)
        dd.rounded_rectangle([x0, H - 760, W - 54, H - 640], radius=10,
                             fill=(226, 62, 54, int(235 * a)))
        out.alpha_composite(lay)
        if a > 0.55:
            deva.draw_text(out, ((x0 + W - 54) / 2, H - 700), "FM 103.3", 34, 700, (250, 246, 238))
    if t > style["dur"] - 2.2:                      # CTA
        a = min(1.0, (t - (style["dur"] - 2.2)) / 0.3)
        lay = Image.new("RGBA", out.size, (0, 0, 0, 0))
        dd = ImageDraw.Draw(lay)
        dd.rectangle([0, H - 250, W, H - 150], fill=(20, 22, 24, int(225 * a)))
        dd.rectangle([0, H - 250, W, H - 246], fill=tuple(RED) + (255,))
        out.alpha_composite(lay)
        deva.draw_text(out, (W // 2, H - 200), "রাত ২টার পর শুনুন · ফলো করুন", 32, 600, (240, 236, 228))
    chip(out, (54, 96), "প্রেজেন্টার · টকিং হেড", 24, 600, WHITE, (12, 14, 16), 210)
    return out.convert("RGB")


# ---- ৫ · from scratch
STEPS = ["১ · স্ক্রিপ্ট", "২ · ক্যারেক্টার", "৩ · স্টোরিবোর্ড", "৪ · অ্যানিমেশন", "৫ · ক্যাপশন"]


def ov_scratch(im, t, style):
    out = im.convert("RGBA")
    dur = style["dur"]
    cuts = style["step_at"]                              # five [a,b) windows
    idx = 0
    for i, (a, b) in enumerate(cuts):
        if a <= t < b:
            idx = i
    chip(out, (54, 96), "শূন্য থেকে · ধাপ %s/৫" % bn(idx + 1), 24, 600, WHITE, (12, 14, 16), 215)
    deva.draw_text(out, (W - 54, 96), STEPS[idx], 26, 600, (236, 232, 222), anchor="rm",
                   shadow=(0, 0, 0), shadow_blur=8)
    # five dots along the bottom, the one we are on is lit
    d = ImageDraw.Draw(out)
    for i in range(5):
        cx = W // 2 + (i - 2) * 74
        r = 9
        on = i <= idx
        d.ellipse([cx - r, H - 74 - r, cx + r, H - 74 + r],
                  fill=(tuple(RED) + (255,)) if on else (70, 74, 74, 255))
    if idx == 0:
        block(out, (W // 2, 380), "«রেডিওর ঘোষণা কখনো পড়িস না»", 40, 600, 920, (232, 226, 214), 1.45)
        block(out, (W // 2, 470), "— ১১ শব্দ, ৯.৭ সেকেন্ড", 26, 500, 900, DIM, 1.5)
    if idx == 1:
        block(out, (W // 2, 300), "চারটা টেক, একটাই বেছে নেওয়া", 34, 600, 920, (232, 226, 214), 1.4)
    if idx == 4:
        block(out, (W // 2, H - 300), style["caption"][0][2], 40, 600, 900, (240, 236, 228), 1.45)
    bar(out, t / dur, color=(96, 168, 132))
    return out.convert("RGB")


OVERLAY = {
    "explainer": ov_explainer,
    "drama": ov_drama,
    "faceless": ov_faceless,
    "presenter": ov_presenter,
    "scratch": ov_scratch,
}


# --------------------------------------------------------------------------- the sheet
_SHEET = {}


def sheet(style):
    """Step 2 shows four takes: the four cel faces, side by side, on paper."""
    if "sheet" in _SHEET:
        return _SHEET["sheet"]
    im = Image.new("RGBA", (W, H), (24, 22, 20, 255))
    d = ImageDraw.Draw(im)
    deva.draw_text(im, (W // 2, 210), "ক্যারেক্টার টেক", 44, 700, (232, 226, 210))
    deva.draw_text(im, (W // 2, 268), "একই ব্রিফ, চারটা মুখ — একটা লক হবে", 24, 500, (150, 144, 128))
    for i, cid in enumerate(("rj", "mitu", "jalil", "rahmat")):
        fig = cel_actors.figure(cid, 620)
        cx = W // 2 + (i % 2) * 470 - 235
        cy = 560 + (i // 2) * 700
        im.paste(fig, (int(cx - fig.width / 2), int(cy - fig.height / 2)), fig)
        d.rectangle([cx - 210, cy - 330, cx + 210, cy + 330], outline=(72, 66, 58), width=2)
        deva.draw_text(im, (cx, cy + 360), cid.upper(), 20, 600, (150, 144, 128))
    im = im.convert("RGB")
    _SHEET["sheet"] = im
    return im


# --------------------------------------------------------------------------- audio
def line_wav(bid, path):
    """One line, with the same speaker filter the film uses."""
    who = BY[bid]["who"]
    sp = BY[bid].get("speed", 1.07)
    extra = score.FILTERS.get(who, "")
    tmp = os.path.join(BUILD, "v-%s.wav" % bid)
    subprocess.run([score.ffmpeg(), "-y", "-v", "error", "-i", path,
                    "-filter:a", ("atempo=%0.3f,highpass=f=85,"
                                  "equalizer=f=300:t=q:w=1.0:g=-1.5,"
                                  "equalizer=f=2800:t=q:w=1.2:g=2.4,"
                                  "acompressor=threshold=0.20:ratio=2.2:attack=6:release=140,"
                                  "alimiter=limit=0.95" + extra) % sp,
                    "-ar", str(score.SR), "-ac", "1", tmp], check=True)
    return tmp


def write_sample_audio(style, out_wav):
    import wave
    n = int(style["dur"] * score.SR)
    buf = np.zeros((n, 2), np.float32)
    for b in style["beats"]:
        wav = line_wav(b["id"], BY[b["id"]]["path"])
        raw = subprocess.run([score.ffmpeg(), "-v", "quiet", "-i", wav, "-f", "s16le", "-ac", "1",
                              "-ar", str(score.SR), "-"], capture_output=True).stdout
        x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
        x /= max(1e-6, np.abs(x).max()) / 0.92
        head = min(0.60, score.onset_of(x) / score.SR)
        score.place(buf, x, b["at"] - head, 1.0)
    # the same bed the film uses, quiet, and ducked under the words
    with wave.open(os.path.join(BUILD, "bed.wav"), "rb") as f:
        ch = f.getnchannels()
        raw = f.readframes(f.getnframes())
    bed = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    bed = bed.reshape(-1, ch)[:, :2] if ch >= 2 else np.repeat(bed.reshape(-1, 1), 2, axis=1)
    seg = bed[int(4.0 * score.SR):int(4.0 * score.SR) + n]
    if len(seg) < n:
        seg = np.pad(seg, ((0, n - len(seg)), (0, 0)))
    voice = buf.copy()
    buf = buf + seg * 0.42 * score.duck(voice, 0.55)
    peak = float(np.abs(buf).max())
    if peak > 0.95:
        buf *= 0.95 / peak
    import wave as w2
    with w2.open(out_wav, "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(score.SR)
        f.writeframes((np.clip(buf, -1, 1) * 32767).astype(np.int16).tobytes())


# --------------------------------------------------------------------------- the five sheets
def build_styles():
    styles = []

    # ১ · explainer — question, three fast cuts, the answer from the recording
    s = dict(key="explainer", ov=ov_explainer,
             beats=[dict(id="b03", at=1.45), dict(id="b04", at=5.55)],
             caption=[(1.45, 3.3, "নম্বরটা বন্ধ — ২০১০ সাল থেকে"),
                      (3.35, 5.4, "অথচ মিতুর ফোন গিয়েছিল দশ মিনিট আগে"),
                      (5.6, 7.6, "তাহলে ওই রেকর্ডিং কে চালাল?"),
                      (7.7, 9.4, "উত্তরটা টেপের ভেতরে")],
             shots=[dict(t0=0.0, t1=1.3, bg=None),
                    dict(t0=1.3, t1=3.2, bg="radio-dial", cam=((0.50, 0.50, 1.00), (0.52, 0.52, 1.18))),
                    dict(t0=3.2, t1=5.4, bg="console", cam=((0.48, 0.52, 1.06), (0.46, 0.50, 1.22))),
                    dict(t0=5.4, t1=7.6, bg="clock", cam=((0.50, 0.46, 1.02), (0.52, 0.48, 1.24))),
                    dict(t0=7.6, t1=9.5, bg="studio-wide", cam=((0.50, 0.54, 1.06), (0.52, 0.50, 1.24))),
                    dict(t0=9.5, t1=11.0, bg="studio-corner", cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.16)))])
    s["dur"] = 11.0
    styles.append(s)

    # ২ · drama — cinematic, letterboxed, part 1 of 2
    s = dict(key="drama", ov=ov_drama,
             beats=[dict(id="b14", at=1.15)],
             caption=[(1.15, 4.2, "«রেডিওর ঘোষণা কখনো পড়িস না»"),
                      (4.3, 7.0, "«ওটা মৃতদের কথা বলে না»"),
                      (7.1, 9.6, "«জীবিতদের নাম মুছে ফেলে»"),
                      (9.7, 11.0, "…টেপটা এখনো ঘুরছে")],
             shots=[dict(t0=0.0, t1=1.15, bg=None),
                    dict(t0=1.15, t1=4.3, bg="archive", cam=((0.48, 0.42, 1.50), (0.48, 0.43, 1.62)),
                         actors=[film.A("rj", 0.48, 0.16, 0.74, seed=0.11, voice="rahmat")], tilt=(-0.6, 0.4)),
                    dict(t0=4.3, t1=6.6, bg="tape", cam=((0.46, 0.50, 1.30), (0.48, 0.48, 1.46)), rx=0.45),
                    dict(t0=6.6, t1=9.0, bg="archive", cam=((0.50, 0.40, 1.56), (0.50, 0.41, 1.70)),
                         actors=[film.A("rj", 0.50, 0.12, 0.82, seed=0.11, voice="rahmat")], tilt=(0.5, -0.4)),
                    dict(t0=9.0, t1=11.2, bg="tape", cam=((0.50, 0.46, 1.24), (0.52, 0.44, 1.38)), rx=0.6)])
    s["dur"] = 11.2
    styles.append(s)

    # ৩ · faceless channel — sepia, narration, EP card
    s = dict(key="faceless", ov=ov_faceless,
             beats=[dict(id="b06", at=1.85)],
             caption=[(1.85, 4.4, "১৯৯৪ · পুরোনো ঘোষক রহমত আলী"),
                      (4.5, 6.6, "রেডিও চালু করে মারা যান"),
                      (6.7, 9.2, "স্টুডিওটা আজও বন্ধ হয়নি")],
             shots=[dict(t0=0.0, t1=1.6, bg=None, look="duotone"),
                    dict(t0=1.6, t1=3.8, bg="clock", look="duotone",
                         cam=((0.50, 0.46, 1.02), (0.52, 0.48, 1.18))),
                    dict(t0=3.8, t1=6.0, bg="corridor", look="duotone",
                         cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.18))),
                    dict(t0=6.0, t1=8.0, bg="radio-dial", look="duotone",
                         cam=((0.50, 0.50, 1.06), (0.52, 0.48, 1.22))),
                    dict(t0=8.0, t1=9.6, bg="studio-corner", look="duotone",
                         cam=((0.50, 0.52, 1.04), (0.50, 0.50, 1.16)))])
    s["dur"] = 9.6
    styles.append(s)

    # ৪ · presenter — head and shoulders, word-by-word captions, CTA
    s = dict(key="presenter", ov=ov_presenter,
             beats=[dict(id="b08", at=1.05)],
             caption=[(1.05, 2.6, "স্ট্যাটিকের ভেতর থেকে"),
                      (2.6, 3.9, "একটা কণ্ঠ ভেসে এল"),
                      (3.9, 5.2, "গভীর, মসৃণ, মখমলে"),
                      (5.25, 6.4, "আর সেটা… আমার গলা"),
                      (6.5, 8.4, "১০৩.৩ — রাত ২টা")],
             shots=[dict(t0=0.0, t1=1.05, bg=None, ink=(8, 10, 12)),
                    dict(t0=1.05, t1=4.5, bg="studio-wide",
                         cam=((0.49, 0.42, 1.34), (0.49, 0.43, 1.44)),
                         actors=[film.A("rj", 0.49, 0.30, 0.46, seed=0.11)], fg=0.55),
                    dict(t0=4.5, t1=7.2, bg="corridor",
                         cam=((0.50, 0.40, 1.50), (0.50, 0.41, 1.62)),
                         actors=[film.A("rj", 0.50, 0.20, 0.66, seed=0.11)]),
                    dict(t0=7.2, t1=9.8, bg="studio-mic",
                         cam=((0.50, 0.54, 1.06), (0.52, 0.52, 1.20)))])
    s["dur"] = 9.8
    styles.append(s)

    # ৫ · from scratch — five steps, sketch to final
    s = dict(key="scratch", ov=ov_scratch,
             beats=[dict(id="b12", at=1.35)],
             caption=[(9.4, 11.2, "«ওটা জীবিতদের নাম মুছে ফেলে»")],
             step_at=[(0.0, 1.35), (1.35, 3.3), (3.3, 5.3), (5.3, 7.4), (7.4, 11.2)],
             shots=[dict(t0=0.0, t1=1.35, bg=None, ink=(10, 12, 14)),
                    dict(t0=1.35, t1=3.3, sheet=True),
                    dict(t0=3.3, t1=5.3, bg="archive", look="pencil",
                         cam=((0.48, 0.40, 1.44), (0.48, 0.41, 1.56)),
                         actors=[film.A("rj", 0.48, 0.14, 0.76, seed=0.11, voice="rahmat")], grain=0.2),
                    dict(t0=5.3, t1=7.4, bg="archive",
                         cam=((0.48, 0.40, 1.44), (0.48, 0.41, 1.58)),
                         actors=[film.A("rj", 0.48, 0.14, 0.76, seed=0.11, voice="rahmat")],
                         tilt=(-0.4, 0.5)),
                    dict(t0=7.4, t1=11.2, bg="archive",
                         cam=((0.48, 0.40, 1.50), (0.48, 0.41, 1.64)),
                         actors=[film.A("rj", 0.48, 0.14, 0.78, seed=0.11, voice="rahmat")],
                         tilt=(0.5, -0.5))])
    s["dur"] = 11.2
    styles.append(s)

    for st in styles:
        st["beat_map"] = []
        for b in st["beats"]:
            item = BY[b["id"]]
            st["beat_map"].append(dict(id=b["id"], who=item["who"], at=b["at"], env=item["env"]))
        st["beats"] = st["beat_map"]          # draw_actors wants who/at/env
    return styles


def frame_at_style(style, t):
    im = render_frame(style, t)
    im = OVERLAY[style["key"]](im, t, style)
    if style["key"] == "presenter" and t < 1.05:
        im = im.convert("RGBA")
        a = min(1.0, t / 0.3)
        deva.draw_text(im, (W // 2, H // 2), "প্রেজেন্টার · ১০৩.৩",
                       52, 700, (int(240 * a), int(236 * a), int(228 * a)))
    # every frame that goes down the pipe has to be RGB — one RGBA frame and the whole
    # stream is misaligned by a quarter of a frame (the double-exposed frame we just had)
    im = im.convert("RGB")
    return fade(im, 1.0 if t < style["dur"] - 0.35 else max(0.0, (style["dur"] - t) / 0.35))


def render_style(style, out_path, crf=24):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = int(round(style["dur"] * FPS))
    sil = os.path.join(BUILD, "silent-%s.mp4" % style["key"])
    if not (os.path.exists(sil) and os.environ.get("REUSE")):
        cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
               "-an", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
               "-pix_fmt", "yuv420p", "-movflags", "+faststart", sil]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(total):
            proc.stdin.write(frame_at_style(style, f / FPS).tobytes())
            if f % 120 == 0:
                print("  %-9s %4d / %d" % (style["key"], f, total), flush=True)
        proc.stdin.close()
        proc.wait()
    wav = os.path.join(BUILD, "audio-%s.wav" % style["key"])
    write_sample_audio(style, wav)
    subprocess.run([ff, "-y", "-v", "error", "-i", sil, "-i", wav, "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
                    out_path], check=True)
    os.remove(sil)
    print("wrote %s  (%.1f s)" % (out_path, style["dur"]), flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--stills", default="")
    a = ap.parse_args()
    styles = build_styles()
    only = [x for x in a.only.split(",") if x]
    for st in styles:
        if only and st["key"] not in only:
            continue
        if a.stills:
            for sec in [float(x) for x in a.stills.split(",") if x]:
                frame_at_style(st, sec).save(os.path.join(BUILD, "vstill-%s-%04.1f.png"
                                                          % (st["key"], sec)))
                print("still", st["key"], sec)
            continue
        out = os.path.join(HERE, "style-%s.mp4" % st["key"])
        render_style(st, out)


if __name__ == "__main__":
    main()
