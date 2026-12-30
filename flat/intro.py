"""ফ্ল্যাট ভেক্টর স্টাইল — চরিত্র-পরিচিতি (style test)।

পাঁচটা কার্ড, একটা একটা করে আসে: পপ-ইন, একবার পলক, শ্বাসের টলমল, তারপর সরে যায়।
কোনো ছায়া-গ্রেডিয়েন্ট নেই, কোনো টেক্সচার নেই — শুধু ফ্ল্যাট রঙ আর সমান মোটা রেখা।

    python3 intro.py --stills 0.6,2.4,5.0
    python3 intro.py --crf 20
"""

import argparse
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(HERE, "build")
W, H, FPS = 1080, 1920, 30
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "salam-sir-01"))
import style as ST          # noqa: E402
import make as SM           # noqa: E402

TITLE_T = 1.35
CARD_T = 1.55
NAMES = [("Dadu", "দাদু", "জ্ঞানী দাদু", "Dadu · wise grandfather"),
         ("Rahim", "রহিম", "গ্রামের কৃষক", "Rahim · village farmer"),
         ("Meena", "মীনা", "স্নেহময়ী মা", "Meena · caring mother"),
         ("Tuhin", "তুহিন", "কৌতূহলী ছাত্র", "Tuhin · curious student"),
         ("Mithu", "মিঠু", "হাসিখুশি ছুটির দিন", "Mithu · cheerful kid")]
TOTAL = TITLE_T + CARD_T * len(NAMES) + 0.9
CW = 700                       # কার্ডের প্রস্থ (পিক্সেল)

_FC = {}


def bfont(size, bold=False):
    p = os.path.join(ROOT, "salam-sir-01", "fonts", "NotoSansBengali.ttf")
    return ImageFont.truetype(p, size)


def latin(size, bold=True):
    for name in (("DejaVuSans-Bold.ttf",) if bold else ("DejaVuSans.ttf",)):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def card(name, w=CW, **act):
    key = (name, w, tuple(sorted((k, round(v, 2) if isinstance(v, float) else
                                  (round(v[0], 2), round(v[1], 2)))
                                 for k, v in act.items())))
    if key in _FC:
        return _FC[key]
    im = ST.card(name, w=w, S=2, **act)
    if len(_FC) > 90:
        _FC.pop(next(iter(_FC)))
    _FC[key] = im
    return im


def bg_layer():
    im = Image.new("RGB", (W, H), ST.CARD)
    d = ImageDraw.Draw(im)
    d.ellipse([-W * 0.4, H * 0.62, W * 0.9, H * 1.25], fill=(31, 31, 31))
    d.ellipse([W * 0.55, -H * 0.18, W * 1.5, H * 0.42], fill=(30, 30, 30))
    return im


BG = None


def place(canvas, im, cx, cy, scale=1.0, alpha=1.0):
    w = max(2, int(im.width * scale))
    h = max(2, int(im.height * scale))
    sp = im.resize((w, h), Image.LANCZOS)
    if alpha < 0.999:
        a = np.asarray(sp).astype(np.float32)
        a[..., 3] *= alpha
        sp = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    canvas.alpha_composite(sp, (int(cx - w / 2), int(cy - h / 2)))


def frame_at(t):
    global BG
    if BG is None:
        BG = bg_layer()
    im = BG.convert("RGBA")

    if t < TITLE_T:
        a = min(1.0, t / 0.35, max(0.0, (TITLE_T - t) / 0.30))
        d = ImageDraw.Draw(im)
        rise = (1 - min(1.0, t / 0.45)) * 24
        d.text((W // 2, int(H * 0.44 + rise)), "পাঁচ চরিত্র", font=bfont(96),
               fill=(247, 245, 240, int(255 * a)), anchor="mm")
        d.text((W // 2, int(H * 0.53 + rise)), "ফ্ল্যাট ভেক্টর · অ্যানিমেশন স্টাইল টেস্ট",
               font=bfont(38), fill=(168, 168, 170, int(255 * a)), anchor="mm")
        return im.convert("RGB")

    u = (t - TITLE_T) / CARD_T
    idx = min(len(NAMES) - 1, int(u))
    lt = (t - TITLE_T) - idx * CARD_T
    name, bn, role, en = NAMES[idx]

    in_a = min(1.0, lt / 0.28)
    out_a = max(0.0, min(1.0, (CARD_T - lt) / 0.28))
    a = min(in_a, out_a)
    slide = (1 - in_a) * 70 - (1 - out_a) * 70
    pop = 0.90 + 0.10 * min(1.0, in_a * 1.6) + 0.012 * max(0.0, 0.35 - lt)

    blink = 0.0
    dl = lt - 0.62
    if 0 <= dl < 1 / 15:
        blink = 1.0
    elif -1 / 30 <= dl < 0:
        blink = 0.45

    c = card(name, w=CW, t=lt * 1.1, blink=blink, smile=0.35,
             look=(0.35 * np.sin(lt * 1.3), 0.0), nod=0.6 * np.sin(lt * 2.2))
    ch = int(c.height * pop)
    cy = int(H * 0.44)
    cx = W // 2 + slide

    # ফ্ল্যাট অফসেট-ছায়া (কোনো ব্লার নেই)
    sh = Image.new("RGBA", c.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 120), (0, 0), c.split()[3])
    place(im, sh, cx + 14, cy + 18, pop * (ch / c.height), a * 0.85)
    place(im, c, cx, cy, pop, a)

    d = ImageDraw.Draw(im)
    d.text((W // 2, int(H * 0.44) + ch // 2 + 78), bn, font=bfont(64),
           fill=(247, 245, 240, int(255 * a)), anchor="mm")
    d.text((W // 2, int(H * 0.44) + ch // 2 + 142), role, font=bfont(32),
           fill=(160, 160, 162, int(255 * a)), anchor="mm")

    # নিচে পাঁচটা ডট — কে কোথায়
    for i in range(len(NAMES)):
        on = i == idx
        r = 9 if on else 6
        x = W // 2 + (i - 2) * 42
        d.ellipse([x - r, H - 128 - r, x + r, H - 128 + r],
                  fill=(247, 245, 240) if on else (70, 70, 72))

    if TOTAL - t < 0.5:
        f = max(0.0, (TOTAL - t) / 0.5)
        im = Image.blend(Image.new("RGBA", (W, H), ST.CARD + (255,)), im, f)
    return im.convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=20)
    ap.add_argument("--stills", default="")
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    if a.stills:
        for s in a.stills.split(","):
            t = float(s)
            p = os.path.join(BUILD, "istill-%04.2f.png" % t)
            frame_at(t).save(p)
            print("  still", t, "->", p)
        return
    out = os.path.join(HERE, "flat-style-intro-1080x1920.mp4")
    vid = os.path.join(BUILD, "intro.mp4")
    proc = subprocess.Popen([SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo",
                             "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H),
                             "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                             "-preset", "slow", "-crf", str(a.crf),
                             "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    frames = int(round(TOTAL * FPS))
    for i in range(frames):
        proc.stdin.write(frame_at(i / FPS).tobytes())
        if i % 30 == 0:
            print("      %3d / %d" % (i, frames), flush=True)
    proc.stdin.close()
    proc.wait()
    wav = os.path.join(BUILD, "intro.wav")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i",
                    os.path.join(ROOT, "salam-sir-01", "audio", "B1.mp3"),
                    "-t", "%.2f" % TOTAL, "-af",
                    "volume=0.5,afade=t=in:st=0:d=0.5,afade=t=out:st=%.2f:d=0.8" % (TOTAL - 0.9),
                    "-ar", "48000", "-ac", "2", wav], check=True)
    SM.mux(vid, wav, out)
    print("wrote", out, "%.1f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    main()
