"""সালাম, স্যার · ফ্ল্যাট সেল সংস্করণ — রিগ করা কাট-আউট।

প্লেট, রিগ, টাইমলাইন আর শব্দ: চারটাই আলাদা, কিন্তু ফিল্ম একই — একই কণ্ঠ, একই ১০ ব্লক,
একই ২:০০। এখানে চরিত্রের হাত-পা-মাথা সত্যিই নড়ে, কারণ শরীর আট টুকরো করে কাটা।

    python3 make_cel.py --stills 6,20,50,80
    python3 make_cel.py --crf 20
"""

import argparse
import importlib.util
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
W, H, FPS, SR = 1080, 1920, 30, 48000

sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import rig as RIG                     # noqa: E402
import script as S                    # noqa: E402
import make as SM                     # noqa: E402  (টাইমলাইন, সাবটাইটেল, শব্দ — সেখান থেকেই)


def font(size, bold=True):
    p = os.path.join(HERE, "fonts", "NotoSansBengali.ttf")
    return Image.truetype(p, size) if hasattr(Image, "truetype") else None


from PIL import ImageFont  # noqa: E402


def bfont(size, bold=False):
    return ImageFont.truetype(os.path.join(HERE, "fonts", "NotoSansBengali.ttf"), size)


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * s + 0.5), int(im.height * s + 0.5)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((l, t, l + w, t + h))


_PLATE = {}


def plate_for(pid):
    if pid not in _PLATE:
        im = Image.open(os.path.join(HERE, "scene", pid + ".png")).convert("RGB")
        _PLATE[pid] = cover(im, int(W * 1.16), int(H * 1.16))
    return _PLATE[pid]


def cam_window(base, u, push=0.06, drift=4.0, seed=0.0):
    z = 1.0 + push * u
    ww, hh = base.width / z, base.height / z
    cx = base.width * 0.5 + np.sin(u * 2.7 + seed) * drift
    cy = base.height * 0.5 + np.cos(u * 2.1 + seed) * drift * 0.6
    cx = min(max(cx, ww / 2), base.width - ww / 2)
    cy = min(max(cy, hh / 2), base.height - hh / 2)
    return base.resize((W, H), Image.BILINEAR,
                       box=(cx - ww / 2, cy - hh / 2, cx + ww / 2, cy + hh / 2))


_POSE = {}
_KEYS = ("armL", "armR", "elbowL", "elbowR", "thighL", "thighR", "kneeL", "kneeR", "head", "lean")


def posed(name, angles):
    """পোজ ২°-এ গোল করা — হাঁটার চক্রে একই পোজ বারবার ফেরে, তাই ক্যাশ কাজে লাগে।"""
    key = (name,) + tuple(int(round(angles.get(k, 0.0) / 2.0)) for k in _KEYS)
    if key in _POSE:
        return _POSE[key]
    img = RIG.rig(name).pose(**angles)
    if len(_POSE) >= 90:
        _POSE.pop(next(iter(_POSE)))
    _POSE[key] = img
    return img


def figure(name, angles, h=0.70, x=0.5, feet=0.96, shadow=True, canvas=None):
    """রিগ করা চরিত্র — পোজ নিয়ে স্ক্রিনে বসানো, পায়ের নিচে ফ্ল্যাট ছায়া।"""
    posed_img = posed(name, angles)
    hp = int(H * h)
    wp = max(1, int(posed_img.width * hp / posed_img.height))
    sp = posed_img.resize((wp, hp), Image.BILINEAR)
    px = int(W * x - wp / 2)
    py = int(H * feet - hp)
    if canvas is None:
        canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if shadow:
        sh_w, sh_h = int(wp * 0.72), max(10, int(hp * 0.045))
        sh = Image.new("RGBA", (sh_w, sh_h), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse([0, 0, sh_w - 1, sh_h - 1], fill=(6, 8, 14, 130))
        sh = sh.filter(ImageFilter.GaussianBlur(sh_h * 0.35))
        canvas.alpha_composite(sh, (int(W * x - sh_w / 2), int(H * feet - sh_h * 0.5)))
    canvas.alpha_composite(sp, (px, py))
    return canvas, (px, py, wp, hp)


# ---------------------------------------------------------------- poses
# কোণগুলো ডিগ্রিতে: কাঁধ ০ = T-পোজ, ৭৫ = পাশে নিচে; কনুই ০ = সোজা
def idle(t, seed=0.0):
    b = np.sin(t * 1.6 + seed)
    return dict(armL=75 + 2 * b, armR=73 - 2 * b, elbowL=8 + 2 * b, elbowR=7 - b,
                thighL=2, thighR=-2, head=1.2 * b, lean=0.4 * b)


def sit(t, seed=0.0):
    b = np.sin(t * 1.2 + seed)
    return dict(armL=62 + 3 * b, armR=56 - 2 * b, elbowL=20 + 3 * b, elbowR=16 - 2 * b,
                thighL=34, kneeL=26, thighR=36, kneeR=28, head=2 * b, lean=-2)


def walk(t, speed=1.7, amp=1.0):
    """সামনের দিকের পাপেটে হাঁটা আসে থাই দোলা + Körper bob + কাঁধের পালা থেকে।"""
    p = (t * speed) % 1.0
    a = 2 * np.pi * p
    return dict(
        thighL=13 * amp * np.sin(a), kneeL=10 * amp * max(0.0, np.sin(a + 0.7)),
        thighR=13 * amp * np.sin(a + np.pi), kneeR=10 * amp * max(0.0, np.sin(a + np.pi + 0.7)),
        armL=74 - 13 * amp * np.sin(a), armR=74 + 13 * amp * np.sin(a),
        elbowL=12 + 6 * amp * max(0.0, np.sin(a)), elbowR=12 + 6 * amp * max(0.0, -np.sin(a)),
        head=1.2 * np.sin(a * 2), lean=2.0)


def talk(t, seed=0.0, base=(72, 72), elbow=(12, 12)):
    b = np.sin(t * 2.3 + seed)
    c = np.sin(t * 0.9 + seed * 2)
    return dict(armL=base[0] + 4 * b, armR=base[1] - 4 * c,
                elbowL=elbow[0] + 5 * b, elbowR=elbow[1] - 4 * c,
                thighL=2, thighR=-2, head=1.6 * b, lean=0.5 * c)


def reach(t, seed=0.0):
    """কাঁধে হাত রাখার ভঙ্গি — বাহু পাশে তুলে, কনুই ভাঁজ।"""
    b = np.sin(t * 1.7 + seed)
    return dict(armL=30 + 3 * b, elbowL=34 + 4 * b, armR=70 - 2 * b, elbowR=10,
                thighL=2, thighR=-2, head=-3, lean=1.2)


STAGE = {
    "K1": [("sikdar", lambda t, u: sit(t), dict(h=0.80, x=0.70, feet=1.10))],
    "K2": [],
    "K3": [("baba", lambda t, u: talk(t, 1.0, (64, 64), (22, 22)), dict(h=0.72, x=0.56, feet=0.98))],
    "K4": [("baba", lambda t, u: talk(t, 2.0, (56, 58), (26, 24)), dict(h=0.86, x=0.55, feet=1.05))],
    "K5": [("arif", lambda t, u: idle(t), dict(h=0.76, x=0.50, feet=1.00))],
    "K6": [("arif", lambda t, u: talk(t, 0.4, (70, 74), (14, 10)), dict(h=0.64, x=0.26, feet=1.00)),
           ("sikdar", lambda t, u: reach(t), dict(h=0.66, x=0.80, feet=1.02))],
    "K7": [("arif", lambda t, u: walk(t, 1.9, 1.0 if u < 0.72 else 0.25),
            dict(h=0.66, x=0.44, feet=0.99))],
    "K8": [],
    "K9": [("sikdar", lambda t, u: dict(armL=40 + 2 * np.sin(t * 1.6), elbowL=30, armR=70, elbowR=10,
                                        thighL=2, thighR=-2, head=-5, lean=2),
            dict(h=0.94, x=0.52, feet=1.06))],
    "K10": [("sikdar", lambda t, u: dict(armL=34 + 2 * np.sin(t * 1.6), elbowL=36, armR=72, elbowR=10,
                                         thighL=2, thighR=-2, head=-7, lean=2.5),
             dict(h=1.02, x=0.53, feet=1.10))],
}


# ---------------------------------------------------------------- overlays (flat)
def news_overlay(im, a):
    if a <= 0.01:
        return im
    w, h = int(W * 0.70), int(H * 0.10)
    x0, y0 = int(W * 0.05), int(H * 0.58)
    box = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rectangle([0, 0, w - 1, h - 1], fill=(14, 14, 18, int(225 * a)), outline=(236, 236, 240, 200), width=2)
    d.rectangle([0, 0, w - 1, int(h * 0.34)], fill=(178, 32, 32, int(240 * a)))
    d.text((16, int(h * 0.17)), "ব্রেকিং নিউজ", font=bfont(26, True), fill=(255, 236, 232, int(255 * a)), anchor="lm")
    d.text((16, int(h * 0.55)), "ভবন ধসে দুর্নীতি, হিসাবরক্ষক গ্রেপ্তার", font=bfont(28),
           fill=(238, 238, 242, int(245 * a)), anchor="lm")
    d.text((16, int(h * 0.83)), "ঢাকা · ২০১৬", font=bfont(20), fill=(150, 152, 160, int(230 * a)), anchor="lm")
    im.alpha_composite(box, (x0, y0))
    return im


def phone_overlay(im, a, pulse):
    if a <= 0.01:
        return im
    w, h = int(W * 0.32), int(H * 0.10)
    x0, y0 = int(W * 0.55), int(H * 0.42)
    box = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(box)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=20, fill=(12, 16, 22, int(235 * a)),
                        outline=(120, 220, 250, int(120 + 80 * pulse)), width=3)
    d.text((w // 2, int(h * 0.26)), "মামা ❤", font=bfont(30, True), fill=(232, 246, 252, int(255 * a)), anchor="ma")
    d.text((w // 2, int(h * 0.64)), "ইনকামিং কল…", font=bfont(22), fill=(130, 205, 230, int(235 * a)), anchor="ma")
    im.alpha_composite(box, (x0, y0))
    return im


def file_insert(im, u):
    """ফাইলটা হাতে — ফ্ল্যাট ছবি, কোডে আঁকা।"""
    fade = min(1.0, u * 3.2)
    z = 1.0 + 0.07 * u
    w, h = int(W * 1.02 * z), int(H * 1.02 * z)
    box = Image.new("RGBA", (w, h), (10, 12, 18, 255))
    d = ImageDraw.Draw(box)
    d.rectangle([0, 0, w, h], fill=(24, 26, 32, 255))
    # খোলা ফাইল
    fx, fy = int(w * 0.06), int(h * 0.13)
    fw, fh = int(w * 0.88), int(h * 0.56)
    d.polygon([(fx, fy + 18), (fx + fw // 2, fy), (fx + fw, fy + 22), (fx + fw, fy + fh),
               (fx + fw // 2, fy + fh - 20), (fx, fy + fh)], fill=(228, 214, 186, 255),
              outline=(30, 26, 22, 255))
    d.line([(fx + fw // 2, fy + 4), (fx + fw // 2, fy + fh - 8)], fill=(150, 130, 100, 255), width=3)
    # নকল সইয়ের সারি
    rng = np.random.default_rng(9)
    for k in range(6):
        yy = fy + int(fh * (0.20 + k * 0.12))
        for side in (0, 1):
            x0 = fx + (18 if side == 0 else fw // 2 + 24)
            pts = [(x0, yy)]
            for j in range(9):
                pts.append((x0 + int(j * fw * 0.032),
                            yy + int(rng.normal(0, 7) + 16 * np.sin(j * 1.7 + k * 2.1))))
            pts.append((x0 + int(fw * 0.30), yy - int(rng.uniform(6, 20))))
            d.line(pts, fill=(34, 42, 96, 255), width=3, joint="curve")
    # নিচের নোট
    ny = fy + fh + 10
    d.rectangle([fx + int(fw * 0.10), ny, fx + int(fw * 0.90), ny + int(h * 0.10)],
                fill=(236, 226, 202, 255), outline=(30, 26, 22, 255))
    d.text((fx + int(fw * 0.13), ny + int(h * 0.03)), "কাজ শেষ। টাকা পাঠিয়ে দিও।", font=bfont(30),
           fill=(34, 30, 26, 255), anchor="lm")
    d.text((fx + int(fw * 0.86), ny + int(h * 0.072)), "— মামা", font=bfont(26),
           fill=(34, 30, 26, 255), anchor="rm")
    a = np.asarray(box).astype(np.float32)
    a[..., 3] *= fade
    box = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    im.alpha_composite(box, ((W - w) // 2, int(H * 0.5 - h * 0.5)))
    return im


def mirror(im, b, u, t):
    close = b["id"] == "K2"
    ew, eh = int(W * (0.46 if close else 0.34)), int(W * (0.46 if close else 0.34) * 0.62)
    x0, y0 = int(W * (0.27 if close else 0.05)), int(H * (0.26 if close else 0.08))
    # আয়নার ভেতরে আরিফের মাথা — রিগ দিয়েই, তাই চোখ-মাথা নড়ে
    r = RIG.rig("arif")
    head_h = int(H * (0.92 if close else 0.66))
    pf = posed("arif", dict(armL=74, armR=74, elbowL=8, elbowR=8, head=2.0 * np.sin(t * 0.8)))
    ww = int(pf.width * head_h / pf.height)
    face = pf.resize((ww, head_h), Image.BILINEAR)
    face = face.crop((int(ww * 0.28), 0, int(ww * 0.72), int(head_h * 0.42)))
    face = cover(face.convert("RGB"), ew, eh).convert("RGBA")
    a = np.asarray(face).astype(np.float32) * 1.02
    face = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    frame = Image.new("RGBA", (ew, eh), (0, 0, 0, 0))
    frame.alpha_composite(face)
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle([0, 0, ew - 1, eh - 1], radius=int(eh * 0.10), outline=(16, 18, 24, 255),
                        width=max(4, int(eh * 0.05)))
    d.line([(int(ew * 0.5), 0), (int(ew * 0.5), eh)], fill=(16, 18, 24, 120), width=2)
    im.alpha_composite(frame, (x0, y0))
    if close:
        im.alpha_composite(Image.new("RGBA", (W, H), (6, 9, 16, 40)))
    return im


def hud(im, block):
    d = ImageDraw.Draw(im)
    d.text((W // 2, 58), "সালাম, স্যার", font=bfont(30, True), fill=(240, 240, 246), anchor="ma")
    d.text((W // 2, 96), "পর্ব ১ / ৩", font=bfont(22), fill=(150, 158, 172), anchor="ma")
    d.line([(W * 0.30, 128), (W * 0.70, 128)], fill=(200, 70, 60), width=2)
    if block:
        if block["b"]["plate"] == "P02":
            d.text((W - 44, 62), "২০১৬", font=bfont(26), fill=(150, 175, 200), anchor="ra")
        if block["b"]["plate"] == "P04":
            d.text((W - 44, 62), "রাত ২:০৪", font=bfont(24), fill=(150, 175, 200), anchor="ra")


def grade_cel(im, t):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    a = a * np.array([0.97, 0.99, 1.03], np.float32)
    a = (a - 0.5) * 1.06 + 0.5
    rng = np.random.default_rng(int(t * FPS) + 7)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.006
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - W / 2) / (W * 0.80)) ** 2 + ((y - H * 0.46) / (H * 0.80)) ** 2)
    a *= np.clip(1.05 - 0.35 * np.clip(r - 0.38, 0, 2) ** 2, 0.38, 1.0)[..., None]
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8), "RGB")


def frame_at(t, tl):
    bl = None
    for b in tl["blocks"]:
        if b["start"] - 0.001 <= t < b["end"] + S.GAP:
            bl = b
    if bl is None:
        im = Image.new("RGBA", (W, H), (7, 8, 12, 255))
        d = ImageDraw.Draw(im)
        if t < S.LEAD:
            a = min(1.0, max(0.0, (t - 0.1) / 0.7))
            d.text((W // 2, H * 0.45), "সালাম, স্যার", font=bfont(88, True),
                   fill=(238, 240, 246, int(255 * a)), anchor="mm")
            d.text((W // 2, H * 0.52), "একটি রিভেঞ্জ থ্রিলার", font=bfont(30),
                   fill=(150, 158, 172, int(255 * a)), anchor="mm")
            d.text((W // 2, H * 0.60), "অ্যানিমেটেড সংস্করণ", font=bfont(24),
                   fill=(190, 90, 80, int(255 * a)), anchor="mm")
        else:
            a = min(1.0, max(0.0, (t - tl["total"] + S.TAIL - 0.4) / 0.9))
            d.text((W // 2, H * 0.44), S.TEASER, font=bfont(64, True), fill=(226, 90, 78, int(255 * a)), anchor="mm")
            d.text((W // 2, H * 0.51), "ফলো করুন — পরের পর্ব মিস করবেন না", font=bfont(28),
                   fill=(168, 176, 190, int(255 * a)), anchor="mm")
        return im.convert("RGB")

    b, u = bl["b"], (t - bl["start"]) / max(1e-6, bl["dur"])
    push = dict(mirror=0.07, mirror_close=0.10, tv=0.05, push=0.11, two_shot=0.07,
                wide=0.05, insert=0.10, looming=0.08, close=0.09).get(b["camera"], 0.07)
    im = cam_window(plate_for(b["plate"]), u, push=push, drift=4.0,
                    seed=float(sum(ord(c) for c in b["plate"]) % 89)).convert("RGBA")

    for name, posefn, opts in STAGE.get(b["id"], []):
        fig, _ = figure(name, posefn(t, u), h=opts["h"], x=opts["x"], feet=opts["feet"], canvas=None)
        im.alpha_composite(fig)

    if b["id"] in ("K1", "K2"):
        im = mirror(im, b, u, t)
    if b["id"] == "K3":
        im = news_overlay(im, min(1.0, u * 2.2))
    if b["id"] == "K8":
        im = file_insert(im, u)
    if b["id"] == "K10":
        im = phone_overlay(im, 1.0, np.sin(t * 5.0) * 0.5 + 0.5)

    li = 0
    for i, st in enumerate(bl["line_at"]):
        if t >= st:
            li = i
    who, text = b["lines"][li]
    sub = SM.sub_image(who, text)
    im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.855) - sub.height))
    hud(im, bl)

    out = im.convert("RGB")
    fade = 1.0
    if t < bl["start"] + 0.22:
        fade = (t - bl["start"]) / 0.22
    if bl["end"] + S.GAP - t < 0.30:
        fade = max(0.0, (bl["end"] + S.GAP - t) / 0.30)
    if fade < 0.999:
        out = Image.blend(Image.new("RGB", (W, H), (7, 8, 12)), out, max(0.0, min(1.0, fade)))
    return grade_cel(out, t)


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
    out = os.path.join(HERE, "salam-sir-01-cel-1080x1920.mp4")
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
