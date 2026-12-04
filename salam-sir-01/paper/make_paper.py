"""সালাম, স্যার — পেপার-কাট পাপেট।

একই রিগ, একই ১০ টুকরো, একই কণ্ঠ — কিন্তু এখন প্রতিটা টুকরো মনে হয় কাগজ থেকে কাটা:
প্রতিটির নিচে আলাদা ছায়া, কাটা কিনারায় ক্রিম রিম, আর পুরো ফ্রেমে কাগজের দানা।

    python3 make_paper.py --stills 6,30,66
    python3 make_paper.py --crf 20
"""

import argparse
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CEL = os.path.join(os.path.dirname(HERE), "cel")
BUILD = os.path.join(HERE, "build")
W, H, FPS, SR = 1080, 1920, 30, 48000

sys.path.insert(0, CEL)
sys.path.insert(0, os.path.dirname(HERE))
import rig as RIG          # noqa: E402
import make_cel as MC      # noqa: E402  (পোজ, স্টেজিং, সাবটাইটেল-হেল্পার)
import script as S         # noqa: E402
import make as SM          # noqa: E402  (টাইমলাইন ও শব্দ)

PAPER = (247, 240, 226)
INK = (26, 32, 46)
ACCENT = (176, 58, 48)


def bfont(size, bold=False):
    p = os.path.join(HERE, "fonts", "NotoSansBengali.ttf")
    return ImageFont.truetype(p, size)


# ------------------------------------------------------------------ paper
_GRAIN = None


def grain_layer():
    """কাগজের দানা — একবার বানিয়ে রাখা।"""
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(12)
        n = rng.standard_normal((H // 2, W // 2)).astype(np.float32)
        img = Image.fromarray(((np.clip(n * 0.5 + 0.5, 0, 1)) * 255).astype(np.uint8), "L")
        img = img.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
        # আঁশ: দুটো আলাদা স্কেলে মিশিয়ে
        big = img.resize((W // 6, H // 6), Image.BILINEAR).resize((W, H), Image.BICUBIC)
        a = np.asarray(img).astype(np.float32) / 255.0
        b = np.asarray(big).astype(np.float32) / 255.0
        tex = 0.72 + 0.20 * (a - 0.5) + 0.16 * (b - 0.5)
        _GRAIN = np.clip(tex, 0.55, 1.10)[..., None].astype(np.float32)
    return _GRAIN


def cut_edges(img):
    """কাটা কিনারায় হালকা ক্রিম — কাগজের পুরুত্ব।"""
    a = img.split()[3]
    ring = ImageChops.subtract(a, a.filter(ImageFilter.MinFilter(3)))
    rim = Image.new("RGBA", img.size, (250, 236, 210, 0))
    rim.putalpha(ring.point(lambda v: int(v * 0.26)))
    return Image.alpha_composite(img, rim)


def drop_shadow(img, off=(8, 11), blur=9, alpha=135):
    a = img.split()[3].point(lambda v: int(v * alpha / 255.0))
    sh = Image.new("RGBA", img.size, (14, 11, 8, 0))
    sh.putalpha(a)
    return sh.filter(ImageFilter.GaussianBlur(blur))


_PFIG = {}


def paper_figure(name, angles):
    """দশ টুকরো কাগজ — নিচে ছায়া, কিনারায় রিম, তারপর একসঙ্গে ঝোঁক।"""
    key = (name,) + tuple(int(round(angles.get(k, 0.0) / 2.0)) for k in MC._KEYS)
    if key in _PFIG:
        return _PFIG[key]
    r = RIG.rig(name)
    ops, lean = r.ops(**angles)
    canvas = Image.new("RGBA", (r.W, r.H), (0, 0, 0, 0))
    for img, ox, oy in ops:
        # ছায়াটাই কাগজের পুরুত্ব বলে; ভেতরের কাটা কিনারায় রিম দিলে সেলাই ফুটে ওঠে
        canvas.alpha_composite(drop_shadow(img), (ox + 8, oy + 11))
        canvas.alpha_composite(img, (ox, oy))
    if abs(lean) > 0.05:
        canvas = canvas.rotate(lean, resample=Image.BICUBIC, center=(r.mid, r.crotch))
    if len(_PFIG) >= 70:
        _PFIG.pop(next(iter(_PFIG)))
    _PFIG[key] = canvas
    return canvas


def place_figure(canvas, name, angles, h=0.70, x=0.5, feet=0.96, tint=(1.05, 1.0, 0.93)):
    fig = paper_figure(name, angles)
    hp = int(H * h)
    wp = max(1, int(fig.width * hp / fig.height))
    sp = fig.resize((wp, hp), Image.BILINEAR)
    if tint:
        a = np.asarray(sp).astype(np.float32)
        a[..., :3] *= np.array(tint, np.float32)
        sp = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    # মাটিতে কাগজের ছায়া
    sh_w, sh_h = int(wp * 0.66), max(12, int(hp * 0.05))
    sh = Image.new("RGBA", (sh_w * 2, sh_h * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([sh_w * 0.5, sh_h * 0.5, sh_w * 1.5, sh_h * 1.5], fill=(12, 9, 6, 130))
    sh = sh.filter(ImageFilter.GaussianBlur(sh_h * 0.5))
    canvas.alpha_composite(sh, (int(W * x - sh_w), int(H * feet - sh_h)))
    canvas.alpha_composite(sp, (int(W * x - wp / 2), int(H * feet - hp)))
    return canvas


def paper_sub(who, text):
    """সাবটাইটেল একটা কাগজের টুকরোয়।"""
    f = bfont(46)
    for size in (46, 42, 38, 34, 30):
        f = bfont(size)
        lines = SM.wrap(text, f, 860, 4)
        if len(lines) <= 4:
            break
    lh = int(size * 1.36)
    name = S.CAST.get(who, {}).get("name", "")
    bw = max(int(f.getlength(l)) for l in lines) + 72
    bh = lh * len(lines) + 44 + (36 if name else 0)
    sheet = Image.new("RGBA", (bw + 40, bh + 40), (0, 0, 0, 0))
    body = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    d.rectangle([0, 0, bw - 1, bh - 1], fill=PAPER + (248,))
    # ছেঁড়া কিনারা: ধারে কয়েকটা কামড়
    rng = np.random.default_rng(abs(hash(text)) % 9999)
    for k in range(int(bw / 26)):
        x = rng.uniform(0, bw)
        r = rng.uniform(2.5, 6.5)
        d.ellipse([x - r, -r, x + r, r], fill=(0, 0, 0, 0))
        d.ellipse([x - r, bh - r, x + r, bh + r], fill=(0, 0, 0, 0))
    body = cut_edges(body)
    y = 20
    d2 = ImageDraw.Draw(body)
    if name:
        d2.text((bw // 2, y), name, font=bfont(26), fill=ACCENT + (235,), anchor="ma")
        y += 36
    for l in lines:
        d2.text((bw // 2, y), l, font=f, fill=INK + (255,), anchor="ma")
        y += lh
    sh = drop_shadow(body, blur=9, alpha=120)
    sheet.alpha_composite(sh, (24, 26))
    sheet.alpha_composite(body, (20, 20))
    return sheet


def paper_card(title, sub=None, note=None, alpha=1.0):
    sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bw, bh = int(W * 0.72), int(H * 0.30)
    body = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    d.rectangle([0, 0, bw - 1, bh - 1], fill=PAPER + (250,))
    d.rectangle([0, bh * 0.42, bw, bh * 0.42 + 6], fill=ACCENT + (240,))
    d.text((bw // 2, bh * 0.26), title, font=bfont(84), fill=INK + (255,), anchor="mm")
    if sub:
        d.text((bw // 2, bh * 0.58), sub, font=bfont(30), fill=(70, 74, 86, 255), anchor="mm")
    if note:
        d.text((bw // 2, bh * 0.74), note, font=bfont(26), fill=ACCENT + (240,), anchor="mm")
    body = cut_edges(body)
    sh = drop_shadow(body, off=(10, 14), blur=14, alpha=110)
    sheet.alpha_composite(sh, ((W - bw) // 2 + 10, (H - bh) // 2 + 14))
    sheet.alpha_composite(body, ((W - bw) // 2, (H - bh) // 2))
    if alpha < 0.999:
        a = np.asarray(sheet).astype(np.float32)
        a[..., 3] *= alpha
        sheet = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    return sheet


def paper_plate(pid, u, push=0.07, seed=0.0):
    base = MC.plate_for(pid) if pid in MC._PLATE else None
    if base is None:
        im = Image.open(os.path.join(HERE, "scene", pid + ".png")).convert("RGB")
        base = MC.cover(im, int(W * 1.16), int(H * 1.16))
        MC._PLATE[pid] = base
    win = MC.cam_window(base, u, push=push, drift=4.0, seed=seed)
    a = np.asarray(win).astype(np.float32) / 255.0
    a = a * np.array([1.02, 0.995, 0.955], np.float32)     # কাগজের উষ্ণ আভা
    lum = (a * np.array([0.299, 0.587, 0.114], np.float32)).sum(2, keepdims=True)
    a = 0.5 + (a - 0.5) * 1.06
    a = a * (0.88 + 0.24 * lum)
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8), "RGB").convert("RGBA")


def grade_paper(im, t):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    a *= grain_layer()                                          # কাগজের দানা
    rng = np.random.default_rng(int(t * FPS) + 3)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.005
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - W / 2) / (W * 0.82)) ** 2 + ((y - H * 0.47) / (H * 0.82)) ** 2)
    a *= np.clip(1.04 - 0.30 * np.clip(r - 0.40, 0, 2) ** 2, 0.45, 1.0)[..., None]
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8), "RGB")


def frame_at(t, tl):
    bl = None
    for b in tl["blocks"]:
        if b["start"] - 0.001 <= t < b["end"] + S.GAP:
            bl = b
    # কাগজের গালিচা: সবসময় একটু ক্রিম পটভূমি
    bg = Image.new("RGBA", (W, H), (18, 20, 27, 255))
    d = ImageDraw.Draw(bg)
    for k in range(26):
        y0 = int(H * k / 26)
        d.rectangle([0, y0, W, y0 + H // 26], fill=(20 + (k % 3), 22 + (k % 2), 30))
    im = bg

    if bl is None:
        if t < S.LEAD:
            a = min(1.0, max(0.0, (t - 0.1) / 0.8))
            im.alpha_composite(paper_card("সালাম, স্যার", "একটি রিভেঞ্জ থ্রিলার", "কাগজের পুতুল", a))
        else:
            a = min(1.0, max(0.0, (t - tl["total"] + S.TAIL - 0.4) / 0.9))
            im.alpha_composite(paper_card(S.TEASER, "ফলো করুন — পরের পর্ব মিস করবেন না",
                                          None, a))
        return grade_paper(im.convert("RGB"), t)

    b, u = bl["b"], (t - bl["start"]) / max(1e-6, bl["dur"])
    push = dict(mirror=0.07, mirror_close=0.10, tv=0.05, push=0.11, two_shot=0.07,
                wide=0.05, insert=0.10, looming=0.08, close=0.09).get(b["camera"], 0.07)
    im = paper_plate(b["plate"], u, push=push, seed=float(sum(ord(c) for c in b["plate"]) % 89))

    for name, posefn, opts in MC.STAGE.get(b["id"], []):
        place_figure(im, name, posefn(t, u), h=opts["h"], x=opts["x"], feet=opts["feet"])

    if b["id"] in ("K1", "K2"):
        im = MC.mirror(im, b, u, t)
    if b["id"] == "K3":
        im = MC.news_overlay(im, min(1.0, u * 2.2))
    if b["id"] == "K8":
        im = MC.file_insert(im, u)
    if b["id"] == "K10":
        im = MC.phone_overlay(im, 1.0, np.sin(t * 5.0) * 0.5 + 0.5)

    li = 0
    for i, st in enumerate(bl["line_at"]):
        if t >= st:
            li = i
    who, text = b["lines"][li]
    sub = paper_sub(who, text)
    im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.875) - sub.height))

    d = ImageDraw.Draw(im)
    d.text((W // 2, 58), "সালাম, স্যার", font=bfont(30), fill=PAPER + (240,), anchor="ma")
    d.text((W // 2, 96), "পর্ব ১ / ৩", font=bfont(22), fill=(176, 172, 166, 235), anchor="ma")
    if b["plate"] == "P02":
        d.text((W - 44, 62), "২০১৬", font=bfont(26), fill=PAPER + (200,), anchor="ra")
    if b["plate"] == "P04":
        d.text((W - 44, 62), "রাত ২:০৪", font=bfont(24), fill=PAPER + (200,), anchor="ra")

    out = im.convert("RGB")
    fade = 1.0
    if t < bl["start"] + 0.22:
        fade = (t - bl["start"]) / 0.22
    if bl["end"] + S.GAP - t < 0.30:
        fade = max(0.0, (bl["end"] + S.GAP - t) / 0.30)
    if fade < 0.999:
        out = Image.blend(Image.new("RGB", (W, H), (18, 20, 27)), out, max(0.0, min(1.0, fade)))
    return grade_paper(out, t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=20)
    ap.add_argument("--stills", default="")
    ap.add_argument("--remix", action="store_true")
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    tl = SM.timeline()
    print("total %.2f s · %d blocks" % (tl["total"], len(tl["blocks"])))
    if a.stills:
        for s in a.stills.split(","):
            t = float(s)
            p = os.path.join(BUILD, "still-%05.1f.png" % t)
            frame_at(t, tl).save(p)
            print("  still", t, "->", p)
        return
    out = os.path.join(HERE, "salam-sir-01-paper-1080x1920.mp4")
    vid = os.path.join(BUILD, "video.mp4")
    if not a.remix:
        cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
               "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf),
               "-pix_fmt", "yuv420p", vid]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        frames = int(round(tl["total"] * FPS))
        for i in range(frames):
            proc.stdin.write(frame_at(i / FPS, tl).tobytes())
            if i % 150 == 0:
                print("      %5d / %d frames" % (i, frames), flush=True)
        proc.stdin.close()
        proc.wait()
        print("wrote", vid)
    wav = os.path.join(BUILD, "mix.wav")
    SM.write_wav(SM.build_sound(tl), wav)
    SM.mux(vid, wav, out)


if __name__ == "__main__":
    main()
