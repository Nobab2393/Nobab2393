"""rz2_film.py — "মৃত্যুর মুখে আরিয়ান! ধাঁধার আসল উত্তর কী? (Part 2)"
   ৪৫.০ s · 1080×1920 · 24 fps

    python3 rz2_film.py          # → build/riddle-part2.mp4
    python3 rz2_film.py qa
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
DUR = 45.0
NFR = int(DUR * FPS)
EN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
DRED = (255, 78, 62)
BLUE = (86, 176, 255)
ARYAN = cel.CHAR["aryan"]


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


VO = [("s1", 0.40), ("s2", 6.10), ("s3", 12.90), ("s4", 18.20), ("s5", 27.40), ("s6", 34.30)]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c, _ in VO}
SPAN = {c: span(a) for c, a in AUD.items()}
VEND = {c: at + SPAN[c][1] for c, at in VO}

SHOTS = [(0.00, "hook"), (6.20, "floor"), (13.00, "recap"), (18.00, "eureka"),
         (26.20, "open"), (33.60, "lever"), (40.00, "end")]
TIMER_START = 45.0


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


def tleft(t):
    v = TIMER_START - t if t < 40.0 else 8.0
    return max(0, int(round(v)))


def timer_text(t):
    s = tleft(t)
    return f"0:{s:02d}" if s < 60 else f"{s // 60}:{s % 60:02d}"


def en(im, xy, text, size, color, spacing=0.0, alpha=255):
    f = ImageFont.truetype(EN, size)
    d = ImageDraw.Draw(im)
    wid = sum(f.getlength(c) for c in text) + spacing * (len(text) - 1)
    x = xy[0] - wid / 2
    for c in text:
        d.text((x, xy[1]), c, font=f, fill=tuple(color) + (alpha,))
        x += f.getlength(c) + spacing
    return im


# ------------------------------------------------------------------ প্রপ
def skull(im, x, y, s=1.0, lit=0.5):
    """কোণে পড়ে থাকা খুলি।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x - 78 * s, y - 92 * s, x + 78 * s, y + 66 * s],
              fill=(214, 206, 186), outline=INK, width=max(4, int(8 * s)))
    d.polygon([(x - 46 * s, y + 40 * s), (x + 46 * s, y + 40 * s), (x + 34 * s, y + 108 * s),
               (x - 34 * s, y + 108 * s)], fill=(206, 198, 178), outline=INK, width=max(4, int(7 * s)))
    for sgn in (-1, 1):                        # চোখের কোটর
        d.ellipse([x + sgn * 34 * s - 30 * s, y - 26 * s - 28 * s,
                   x + sgn * 34 * s + 30 * s, y - 26 * s + 28 * s],
                  fill=(24, 20, 22), outline=INK, width=max(3, int(5 * s)))
        if lit > 0.05:
            d.ellipse([x + sgn * 34 * s - 11 * s, y - 30 * s - 10 * s,
                       x + sgn * 34 * s + 11 * s, y - 30 * s + 10 * s],
                      fill=(150, 255, 190, int(200 * lit)))
    d.polygon([(x - 12 * s, y + 6 * s), (x + 12 * s, y + 6 * s), (x, y + 30 * s)],
              fill=(60, 52, 52), outline=INK, width=max(2, int(4 * s)))
    for i in range(4):                          # দাঁত
        d.rectangle([x - 32 * s + i * 18 * s, y + 62 * s, x - 20 * s + i * 18 * s, y + 96 * s],
                    fill=(232, 226, 208), outline=INK, width=max(2, int(3 * s)))
    im.alpha_composite(lay)
    return im


def icon_eye(im, cx, cy, s=1.0, opened=0.0, col=(240, 238, 244)):
    d = ImageDraw.Draw(im)
    w, h = 130 * s, 74 * s
    d.arc([cx - w, cy - h, cx + w, cy + h], 200, 340, fill=col, width=max(4, int(9 * s)))
    d.arc([cx - w, cy - h, cx + w, cy + h], 200, 340, fill=col, width=max(4, int(9 * s)))
    if opened > 0.25:
        d.ellipse([cx - 26 * s, cy - 18 * s, cx + 26 * s, cy + 18 * s], fill=col)
    else:
        d.line([(cx - 60 * s, cy + 6 * s), (cx, cy - 4 * s), (cx + 60 * s, cy + 6 * s)],
               fill=col, width=max(4, int(9 * s)))
    for i in range(4):                          # বন্ধ পাপড়ির রেখা
        d.line([(cx - 74 * s, cy + 18 * s + i * 4 * s), (cx - 58 * s, cy + 40 * s + i * 6 * s)],
               fill=col, width=max(3, int(6 * s)))
    return im


def icon_maze(im, cx, cy, s=1.0, col=(240, 238, 244)):
    d = ImageDraw.Draw(im)
    r = 66 * s
    for i, rr in enumerate((r, r * 0.72, r * 0.46)):
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], 20 + i * 60, 330 + i * 40,
              fill=col, width=max(4, int(9 * s)))
    d.line([(cx, cy - 12 * s), (cx, cy + 30 * s)], fill=col, width=max(4, int(9 * s)))
    return im


def icon_coffin(im, cx, cy, s=1.0, col=(240, 238, 244)):
    d = ImageDraw.Draw(im)
    pts = [(cx - 34 * s, cy - 62 * s), (cx + 34 * s, cy - 62 * s), (cx + 52 * s, cy + 10 * s),
           (cx + 30 * s, cy + 70 * s), (cx - 30 * s, cy + 70 * s), (cx - 52 * s, cy + 10 * s)]
    d.polygon(pts, outline=col, width=max(4, int(9 * s)))
    d.line([(cx, cy - 40 * s), (cx, cy + 44 * s)], fill=col, width=max(4, int(8 * s)))
    d.line([(cx - 24 * s, cy - 6 * s), (cx + 24 * s, cy - 6 * s)], fill=col, width=max(4, int(8 * s)))
    return im


def vault_open(im, cx, cy, s=1.0, open_=0.0, beam=0.0, tremble=0.0, led=1.0):
    """ঢাকনা খোলা ভল্ট + ভেতরের আলো (পরিষ্কার সাইড-ভিউ)।"""
    d = ImageDraw.Draw(im)
    w, h = 470 * s, 400 * s
    x0, y0 = cx - w / 2, cy - h * 0.5
    # ভেতরের অন্ধকার (ওপরের অংশ)
    d.rectangle([x0 + 14 * s, y0 - 6 * s, x0 + w - 14 * s, y0 + h * 0.34],
                fill=(12, 10, 14), outline=INK, width=max(4, int(8 * s)))
    if beam > 0.02:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        ld.polygon([(x0 + 26 * s, y0 + h * 0.30), (x0 + w - 26 * s, y0 + h * 0.30),
                    (x0 + w * 0.86, y0 - h * 1.35), (x0 + w * 0.14, y0 - h * 1.35)],
                   fill=(255, 238, 196, int(80 * beam)))
        ld.ellipse([x0 + 40 * s, y0, x0 + w - 40 * s, y0 + h * 0.44],
                   fill=(255, 226, 160, int(170 * beam)))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(30)))
        d = ImageDraw.Draw(im)
    # বাক্সের দেহ
    d.rectangle([x0, y0 + h * 0.34, x0 + w, y0 + h], fill=(88, 92, 100), outline=INK,
                width=max(5, int(10 * s)))
    d.rectangle([x0 + 10 * s, y0 + h * 0.34, x0 + w - 10 * s, y0 + h * 0.44],
                fill=(66, 70, 78), outline=INK, width=max(3, int(5 * s)))
    for rx in range(int(x0 + 28 * s), int(x0 + w - 20 * s), int(74 * s)):
        for ry in (y0 + h * 0.56, y0 + h * 0.86):
            d.ellipse([rx - 7 * s, ry - 7 * s, rx + 7 * s, ry + 7 * s],
                      fill=(124, 128, 136), outline=INK, width=3)
    jx = math.sin(tremble * 31) * 4 * s if tremble else 0
    d.rectangle([x0 + 120 * s + jx, y0 + h - 44 * s, x0 + w - 120 * s + jx, y0 + h - 26 * s],
                fill=(int(30 + 190 * led), 26, 24), outline=INK, width=3)
    # ঢাকনা: বাক্সের ওপরের কিনারা থেকে পেছনে হেলে ওঠে
    o = open_
    lid = [(x0 + 8 * s, y0 + 12 * s), (x0 + w - 8 * s, y0 + 12 * s),
           (x0 + w - 46 * s - 26 * s * o, y0 - 26 * s - 128 * s * o),
           (x0 + 46 * s + 26 * s * o, y0 - 26 * s - 128 * s * o)]
    d = ImageDraw.Draw(im)
    d.polygon(lid, fill=(92, 96, 104), outline=INK, width=max(4, int(8 * s)))
    for k in range(3):
        fy = 0.22 + k * 0.26
        d.line([(lid[0][0] + (lid[3][0] - lid[0][0]) * fy, lid[0][1] + (lid[3][1] - lid[0][1]) * fy),
                (lid[1][0] + (lid[2][0] - lid[1][0]) * fy, lid[1][1] + (lid[2][1] - lid[1][1]) * fy)],
               fill=(70, 74, 82), width=max(3, int(5 * s)))
    return im


def device(im, cx, cy, s=1.0, red_pull=0.0, blue_pull=0.0, glow=0.0, jitter=0.0):
    """প্রাচীন যন্ত্র: লোহার প্লেটে দুটি লিভার — লাল ও নীল।"""
    d = ImageDraw.Draw(im)
    jx = math.sin(jitter * 40) * 3 * s
    w, h = 380 * s, 210 * s
    d.polygon([(cx - w / 2 + jx, cy - h / 2), (cx + w / 2 + jx, cy - h / 2),
               (cx + w / 2 - 26 * s + jx, cy + h / 2), (cx - w / 2 + 26 * s + jx, cy + h / 2)],
              fill=(70, 74, 82), outline=INK, width=max(5, int(9 * s)))
    for i in range(7):                       # প্রাচীন খোদাই
        d.line([(cx - w * 0.34 + i * w * 0.11 + jx, cy - h * 0.36),
                (cx - w * 0.30 + i * w * 0.11 + jx, cy - h * 0.18)],
               fill=(40, 38, 42), width=max(2, int(4 * s)))
    for sgn, colr, pull in ((-1, (206, 52, 46), red_pull), (1, (54, 128, 220), blue_pull)):
        bx = cx + sgn * w * 0.22 + jx
        by = cy + h * 0.10
        d.ellipse([bx - 30 * s, by - 30 * s, bx + 30 * s, by + 30 * s],
                  fill=(52, 56, 62), outline=INK, width=max(4, int(7 * s)))
        ang = math.radians(-90 - 42 * pull)
        ex, ey = bx + math.cos(ang) * 128 * s, by + math.sin(ang) * 128 * s
        d.line([(bx, by), (ex, ey)], fill=(150, 154, 160), width=max(8, int(15 * s)))
        d.ellipse([ex - 26 * s, ey - 26 * s, ex + 26 * s, ey + 26 * s],
                  fill=colr, outline=INK, width=max(4, int(7 * s)))
        if glow > 0.02:
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
            ImageDraw.Draw(lay).ellipse([ex - 70 * s, ey - 70 * s, ex + 70 * s, ey + 70 * s],
                                        fill=colr + (int(120 * glow),))
            im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(38)))
            d = ImageDraw.Draw(im)
    return im


def cam(im, z, cx, cy):
    if abs(z - 1.0) < 0.004:
        return im
    cw, chh = int(W / z), int(H / z)
    cx = min(max(cx, cw // 2), W - cw // 2)
    cy = min(max(cy, chh // 2), H - chh // 2)
    return im.crop((cx - cw // 2, cy - chh // 2, cx + cw // 2, cy + chh // 2)).resize(
        (W, H), Image.LANCZOS)


def aryan(im, t, x, ground, scale, **kw):
    base = dict(sway=3.0 * math.sin(t * 0.9), breath=0.5 + 0.5 * math.sin(t * 2.2),
                sweat_ph=t * 1.4, brow=0.35)
    base.update(kw)
    return cel.draw(im, ARYAN, x=x, ground=ground, scale=scale, **base)


def timer_pin(im, t, col=(255, 74, 58), size=110, align="right", margin=54, y=268):
    tim = timer_img(timer_text(t), size, col, alpha=255 if (t % 0.5) > 0.06 else 110)
    x = (W - tim.size[0] - margin) if align == "right" else margin
    im.alpha_composite(tim, (int(x), int(y)))
    return im


# ------------------------------------------------------------------ শট
def shot_hook(t):
    im = plate(bg_cell)
    im = red_wash(im, 0.52 + 0.16 * math.sin(t * 8))
    im = gas(im, t, 1.0)
    im = skull(im, 900, 1650, 0.74, lit=0.45 + 0.5 * math.sin(t * 5))
    # আরিয়ান কাশতে কাশতে মেঝেতে
    fall = clamp((t - 1.4) / 3.4)
    im = aryan(im, t, 380 + 30 * fall, 1780 + 30 * fall, 0.98, crouch=0.35 + 0.6 * fall,
               tilt=0.10 + 0.42 * fall, turn=-0.18, eyes=0.55 - 0.4 * fall,
               brow=-0.55, mouth=0.35 + 0.4 * abs(math.sin(t * 5.5)), mshape="OO",
               sweat=1.0, arm_l=(30 + 26 * fall, 46 + 30 * fall),
               arm_r=(-26 + 22 * fall, 40 + 26 * fall))
    im = timer_pin(im, t, size=120, align="left", margin=54, y=240)
    return cam(im, 1.02 + 0.10 * (t / 6.2), 560, 1300)


def shot_floor(t):
    tt = t - 6.2
    im = plate(bg_cell)
    im = red_wash(im, 0.42)
    im = gas(im, t, 0.92)
    im = skull(im, 890, 1640, 0.72, lit=0.3)
    # মেঝের কাচ: উল্টো প্রতিফলন
    refl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rv = vault(refl, 560, 420, s=1.05, dial=(2, 1, 3, 0), led=0.6)
    refl = rv.transpose(Image.FLIP_TOP_BOTTOM)
    line = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
    B.draw(line, (W // 2, 40), "শুরুতে থাকলে তুমি অন্ধ", 54, (255, 240, 226), weight=800, anchor="ma")
    B.draw(line, (W // 2, 130), "মাঝে বিভ্রান্ত — শেষে মৃত", 54, (255, 120, 96), weight=800, anchor="ma")
    line = line.transpose(Image.FLIP_TOP_BOTTOM)
    refl.alpha_composite(line, (0, 1180))
    refl.putalpha(refl.getchannel("A").point(lambda v: int(v * 0.42)))
    im.alpha_composite(refl.filter(ImageFilter.GaussianBlur(2)))
    # আরিয়ান মেঝেতে, হাত মেঝেতে
    im = aryan(im, t, 300, 1700, 1.02, crouch=0.92, tilt=0.52, turn=-0.12,
               eyes=0.35 + 0.5 * clamp((tt - 3.4) / 1.6), brow=-0.4,
               mouth=0.22, mshape="OO", sweat=1.0,
               arm_l=(46, 62), arm_r=(-40, 20), fist_r=0.5)
    im = timer_pin(im, t, size=120, align="left", margin=54, y=240)
    return cam(im, 1.04 + 0.10 * clamp(tt / 6.8), 540, 1360)


def shot_recap(t):
    im = plate(bg_cell)
    im = red_wash(im, 0.30)
    im = aryan(im, t, 540, 1900, 0.72, crouch=1.0, tilt=0.35, eyes=0.5, sweat=0.8,
               brow=-0.3, arm_l=(40, 58), arm_r=(-34, 46))
    im = cam(im, 1.06, 540, 1300)
    tt = t - 13.0
    lines = [("শুরুতে", "অন্ধ", (247, 244, 248)),
             ("মাঝে", "বিভ্রান্ত", GOLD),
             ("শেষে", "মৃত", DRED)]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    y = 640
    for i, (a, b, col) in enumerate(lines):
        if tt < 0.35 + i * 0.62:
            break
        tmp = Image.new("RGBA", (W, 160), (0, 0, 0, 0))
        size_l = 68
        total = B.width(a + " ", size_l) + B.width(b, size_l)
        x0 = W / 2 - total / 2
        B.draw(tmp, (x0, 22), a + " ", size_l, (236, 232, 238), weight=800, anchor="la")
        B.draw(tmp, (x0 + B.width(a + " ", size_l), 22), b, size_l, col, weight=800, anchor="la")
        flip = clamp((tt - (0.35 + i * 0.62) - 0.55) / 0.28)
        if flip < 0.5:
            tmp = tmp.transpose(Image.FLIP_LEFT_RIGHT)
        lay.alpha_composite(tmp, (0, y))
        y += 190
    im.alpha_composite(lay)
    return im


def shot_eureka(t):
    tt = t - 18.0
    im = plate(bg_cell)
    im = red_wash(im, 0.34 + 0.1 * math.sin(t * 6))
    im = gas(im, t, 0.55)
    im = aryan(im, t, 540, 2280, 1.72, crouch=0.28, tilt=-0.10, turn=0.05,
               eyes=0.9 + 0.55 * clamp((tt - 0.3) / 0.6), brow=-0.15,
               mouth=0.15 + 0.5 * clamp((tt - 4.4) / 0.5), mshape="AA",
               sweat=1.0, head_drop=-6, arm_l=(26, 40), arm_r=(-22, 38))
    im = cam(im, 1.02 + 0.06 * clamp(tt / 8.2), 540, 1100)
    # তিন প্রতীক
    icons = [(icon_eye, 640, 0.0), (icon_maze, 660, 0.9), (icon_coffin, 680, 1.8)]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i, (fn, yy, t0) in enumerate(icons):
        if tt < t0:
            continue
        pop = clamp((tt - t0) / 0.30)
        col = (240, 238, 244) if i < 2 else DRED
        if i == 0:
            fn(lay, 300 + i * 240, yy, 0.82 + 0.18 * pop, opened=1.0, col=col)
        else:
            fn(lay, 300 + i * 240, yy, 0.82 + 0.18 * pop, col=col)
    im.alpha_composite(lay)
    # “ঘুম” স্ল্যাম
    t_word = 4.4
    if tt >= t_word:
        a = clamp((tt - t_word) / 0.22)
        size = int(150 + 34 * (1 - a))
        lay2 = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d2 = ImageDraw.Draw(lay2)
        d2.rounded_rectangle([120, 1290, W - 120, 1520], radius=24, fill=(8, 6, 10, int(190 * a)),
                             outline=GOLD + (int(230 * a),), width=5)
        B.draw(lay2, (W // 2 + 4, 1322 + 4), "ঘুম", size, (0, 0, 0), weight=800, anchor="ma")
        B.draw(lay2, (W // 2, 1322), "ঘুম", size, GOLD, weight=800, anchor="ma")
        im.alpha_composite(lay2)
        if tt < t_word + 0.2:                     # ঝলক
            im = Image.blend(im.convert("RGBA"),
                             Image.new("RGBA", im.size, (255, 250, 240, 255)),
                             0.45 * (1 - (tt - t_word) / 0.2)).convert("RGBA")
    im = timer_pin(im, t, size=104, y=210)
    return im


def shot_open(t):
    tt = t - 26.2
    im = plate(bg_cell)
    im = red_wash(im, 0.30)
    im = gas(im, t, 0.42)
    op = clamp((tt - 0.5) / 2.2)
    im = vault_open(im, 560, 1280, s=1.22, open_=op, beam=op, tremble=0.0, led=0.8)
    if op > 0.35:                                   # যন্ত্র উঠে আসে
        rise = clamp((tt - 2.2) / 2.0)
        im = device(im, 560, 1100 - 190 * rise, s=0.92 + 0.12 * rise,
                    red_pull=0.0, blue_pull=0.0, glow=0.5 * rise, jitter=0.4 if rise > 0.9 else 0)
    im = aryan(im, t, 250, 1760, 0.92, crouch=0.55, tilt=0.30, turn=0.30,
               eyes=1.25, brow=-0.7, mouth=0.45, mshape="OO", sweat=0.9,
               arm_l=(48, 40), arm_r=(-34, 30))
    im = timer_pin(im, t, size=122, y=220)
    return cam(im, 1.04 + 0.10 * clamp(tt / 7.4), 560, 1240)


def shot_lever(t):
    tt = t - 33.6
    im = plate(bg_cell)
    im = red_wash(im, 0.26)
    im = gas(im, t, 0.30)
    wig = 0.0 if tt < 2.2 else 0.5
    im = device(im, 540, 1160, s=1.42, red_pull=0.0, blue_pull=0.0,
                glow=0.55 + 0.45 * abs(math.sin(t * 3.2)), jitter=wig)
    im = timer_pin(im, t, size=150, align="left", margin=90, y=300)
    im = cam(im, 1.06 + 0.10 * clamp(tt / 6.4), 540, 1180)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    a1 = clamp((tt - 0.8) / 0.5)
    if a1 > 0.02:
        en(lay, (W // 2, 500), "RED", 112, (255, 92, 74), 6, int(255 * a1))
        en(lay, (W // 2, 636), "or", 58, (226, 222, 228), 4, int(255 * a1))
        en(lay, (W // 2, 716), "BLUE", 112, (110, 186, 255), 6, int(255 * a1))
    a2 = clamp((tt - 1.8) / 0.5)
    if a2 > 0.02:
        B.draw(lay, (W // 2, 880), "লাল না নীল?", 66, GOLD, weight=800, anchor="ma")
    # রোবোটিক কাউন্টডাউন
    if tt > 3.0:
        n = 10 - int((tt - 3.0) / 0.7)
        n = max(1, min(10, n))
        words = {10: "TEN", 9: "NINE", 8: "EIGHT", 7: "SEVEN", 6: "SIX", 5: "FIVE",
                 4: "FOUR", 3: "THREE", 2: "TWO", 1: "ONE"}
        ca = 0.5 + 0.5 * math.sin((tt - 3.0) * 18)
        en(lay, (W // 2, 1430), words[n], 96, (255, 74, 58), 8, int(120 + 135 * ca))
    im.alpha_composite(lay)
    return im


def shot_end(t):
    tt = t - 40.0
    im = Image.new("RGBA", (W, H), (5, 5, 8, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    a1 = clamp(tt / 0.5)
    en(lay, (W // 2, 560), "PART 3", 140, (246, 244, 248), 8, int(255 * a1))
    en(lay, (W // 2, 740), "THE FINAL CHOICE", 66, RED, 8, int(255 * clamp((tt - 0.35) / 0.5)))
    if tt > 0.9:
        B.draw(lay, (W // 2, 900), "চূড়ান্ত পছন্দ", 60, GOLD, weight=800, anchor="ma")
    if tt > 1.6:
        B.draw(lay, (W // 2, 1080), "আপনি হলে কোনটা টানতেন?", 58, (240, 238, 244),
               weight=800, anchor="ma")
        en(lay, (W // 2, 1200), "RED  ·  BLUE", 66, (255, 150, 130), 10, 255)
    if tt > 2.6:
        B.draw(lay, (W // 2, 1420), "কমেন্টে জানান · সাবস্ক্রাইব করুন", 46, (226, 222, 228),
               weight=800, anchor="ma")
    im.alpha_composite(lay)
    return vignette(im.convert("RGB"), 0.8).convert("RGBA")


SHOT_FN = {"hook": shot_hook, "floor": shot_floor, "recap": shot_recap, "eureka": shot_eureka,
           "open": shot_open, "lever": shot_lever, "end": shot_end}


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (0.40, 5.10, "সময় বাকি মাত্র ৪৫ সেকেন্ড!", [], ["৪৫ সেকেন্ড"]),
    (5.10, 6.10, "ফুসফুসে ঢুকছে বিষাক্ত গ্যাস!", ["গ্যাস"], ["বিষাক্ত"]),
    (6.10, 9.30, "কোণে পড়ে আছে আগের বিজ্ঞানীর খুলি।", ["খুলি"], []),
    (9.30, 12.60, "আরিয়ান বুঝল — এটা গণিতের ধাঁধা ছিল না।", ["গণিতের"], []),
    (12.90, 15.20, "শুরুতে অন্ধ…", ["শুরুতে"], []),
    (15.20, 17.90, "মাঝে বিভ্রান্ত… শেষে মৃত!", ["মাঝে"], ["মৃত"]),
    (18.20, 22.60, "উত্তর হলো — ঘুম!", ["ঘুম"], []),
    (22.60, 27.10, "জন্মে অন্ধ, মাঝে মোহ, শেষে চিরনিদ্রা।", ["অন্ধ", "চিরনিদ্রা"], ["মৃত্যু"]),
    (27.40, 31.00, "কোড মিলল! বাক্স খুলল!", ["কোড"], []),
    (31.00, 34.10, "ভেতরে টাকা নয় — দুই লিভারের যন্ত্র!", ["লিভারের"], []),
    (34.30, 37.20, "লাল না নীল? একটি দরজা খুলবে…", ["লাল", "নীল"], []),
    (37.20, 39.70, "…অন্যটি সব উড়িয়ে দেবে!", [], ["উড়িয়ে"]),
]


def draw_caps(im, t):
    if t > 39.9:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.08:
                al = (t - a) / 0.08
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            size = 56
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
            y0 = 1610 - (len(lines) - 1) * 76
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 76
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(155 * al)))
                for wd in ln:
                    clean = wd.strip("।,!—…")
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
    im = vignette(im.convert("RGB"), 0.7).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    a = 0.0
    if t < 0.4:
        a = 1 - t / 0.4
    if t > DUR - 0.9:
        a = max(a, (t - (DUR - 0.9)) / 0.9)
    if a > 0.001:
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


# ------------------------------------------------------------------ অডিও
def boom(dur=2.0, amp=1.0, f=44):
    ln = int(dur * SR)
    x = np.arange(ln) / SR
    rng = np.random.default_rng(9)
    b = (np.sin(2 * np.pi * f * np.exp(-x * 1.4) * x) * np.exp(-x * 2.4) * 0.85
         + rng.standard_normal(ln) * np.exp(-x * 8) * 0.2)
    return (b * amp).astype(np.float32), ln


def clank(at, n, mix, amp=0.5, seed=2):
    rng = np.random.default_rng(seed)
    ln = int(0.22 * SR)
    x = np.arange(ln) / SR
    c = (np.sin(2 * np.pi * 320 * x) * np.exp(-x * 26) * 0.6
         + rng.standard_normal(ln) * np.exp(-x * 60) * 0.4)
    j = int(at * SR)
    if j + ln < len(mix):
        mix[j:j + ln] += (c * amp).astype(np.float32)


def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(23)
    mix = np.zeros(n, np.float32)
    # গ্যাসের হিস + ড্রোন
    mix += (np.convolve(rng.standard_normal(n), np.ones(28) / 28, mode="same") * 0.16).astype(np.float32)
    mix += (0.12 * np.sin(2 * np.pi * 46 * t) + 0.06 * np.sin(2 * np.pi * 69 * t)).astype(np.float32)
    # কাশি (নয়েজ বার্স্ট)
    for at in (1.5, 2.3, 3.2, 4.1, 5.0):
        ln = int(0.30 * SR)
        x = np.arange(ln) / SR
        k = (np.convolve(rng.standard_normal(ln), np.ones(6) / 6, mode="same")
             * np.exp(-x * 9) * 0.5)
        j = int(at * SR)
        mix[j:j + ln] += k.astype(np.float32)
    # দ্রুত হার্টবিট (পুরো দৈর্ঘ্য, ক্রমে দ্রুততর)
    bt = 0.4
    while bt < DUR - 0.8:
        gap = 0.62 - 0.30 * clamp(bt / DUR)
        for off, g in ((0.0, 0.6), (0.20, 0.38)):
            ln = int(0.16 * SR)
            x = np.arange(ln) / SR
            hb = np.sin(2 * np.pi * 64 * x) * np.exp(-x * 28) * g
            j = int((bt + off) * SR)
            if j + ln < n:
                mix[j:j + ln] += hb.astype(np.float32)
        bt += gap
    # টিনিটাস (কাচের প্রতিফলন মুহূর্ত)
    ln = int(5.0 * SR)
    x = np.arange(ln) / SR
    tin = (np.sin(2 * np.pi * 3150 * x) * 0.055
           * np.clip(x / 0.8, 0, 1) * np.clip((5.0 - x) / 1.4, 0, 1))
    j = int(7.6 * SR)
    mix[j:j + ln] += tin.astype(np.float32)
    # গিয়ার CLANK
    for i, at in enumerate((24.2, 24.6, 25.0, 26.0, 26.4)):
        clank(at, i, mix, 0.55 if i < 3 else 0.7, seed=i + 3)
    # আনলক বুম + ঝলক
    for at, amp, f in ((0.1, 0.7, 42), (26.2, 0.9, 36), (33.6, 0.65, 40), (40.0, 0.8, 34)):
        b, ln = boom(2.4, amp, f)
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += b[:m]
    # রাইজার ৩৩.০ → ৪০
    ln = int(6.8 * SR)
    x = np.arange(ln) / SR
    fr = 70 * (1300 / 70) ** (x / 6.8)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x / 6.8) ** 2.2 * 0.16
    j = int(33.2 * SR)
    mix[j:j + ln] += rs.astype(np.float32)
    # রোবোটিক কাউন্টডাউন বিপ
    for i in range(4):
        at = 36.6 + i * 0.7
        ln = int(0.12 * SR)
        x = np.arange(ln) / SR
        bp = np.sin(2 * np.pi * 880 * x) * np.exp(-x * 20) * 0.35
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += bp.astype(np.float32)
    # VO + ডাক
    duck = np.ones(n, np.float32)
    for c, at in VO:
        a0, a1 = at - 0.14, VEND[c] + 0.18
        duck -= 0.62 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.38, 1.0)
    for c, at in VO:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1200) / 1200, mode="same") * 0.5
        sig = (a + wet * 0.20).astype(np.float32)
        j = int(at * SR)
        m = min(len(sig), n - j)
        gain = 2.7 if c != "s4" else 3.0        # “ঘুম” চিৎকারটা একটু জোরে
        mix[j:j + m] += sig[:m] * gain
    mix = np.tanh(mix * 1.18)
    mix[0:int(0.30 * SR)] *= np.linspace(0, 1, int(0.30 * SR))
    tail = int(0.7 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.93
    p = os.path.join(BUILD, "rz2-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_rz2.mp4")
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
    out = os.path.join(BUILD, "riddle-part2.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/rz2q", exist_ok=True)
    for t in (1.0, 3.0, 5.5, 8.5, 11.0, 14.5, 16.5, 19.0, 22.0, 24.5, 28.0, 31.0, 34.5, 37.0, 42.0):
        frame(t).save(f"/tmp/rz2q/f{t:05.1f}.png")
    print("qa ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    else:
        render()
