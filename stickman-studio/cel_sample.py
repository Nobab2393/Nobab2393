"""cel_sample.py — Step 2: cel-shaded acting test (8.5 s).

idle breathing + blink → hears a shocking call → face+body reaction → one line with lip sync.

    python3 cel_sample.py            # ফ্রেম শিট
    python3 cel_sample.py render     # build/cel-acting-test.mp4
"""

import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw

import cel
import bntext as B
import sk

HERE = os.path.dirname(os.path.abspath(__file__))
AST = os.path.join(HERE, "..", "assets", "cel")
BUILD = os.path.join(HERE, "build")
SR = 48000
FPS = 24
DUR = 8.5
NFR = int(DUR * FPS)

BG = (246, 236, 222)
FLOOR = (228, 212, 192)
SKIRT = (198, 178, 156)
ACCENT = (236, 108, 92)
KEYW = (255, 216, 74)

L1_AT, L2_AT = 2.34, 6.28
L1 = "হ্যালো?"
L2 = "কী বললি?! মা... মা আর নেই?"


# ---------------------------------------------------------------- ব্যাকগ্রাউন্ড
def background(w=1080, h=1920):
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 1420, w, h], fill=FLOOR)
    d.rectangle([0, 1420, w, 1444], fill=SKIRT)
    # জানালা
    d.rectangle([110, 300, 470, 800], fill=(178, 214, 236), outline=(30, 26, 32), width=12)
    d.line([290, 300, 290, 800], fill=(30, 26, 32), width=12)
    d.line([110, 550, 470, 550], fill=(30, 26, 32), width=12)
    d.rectangle([150, 640, 250, 800], fill=(214, 232, 244))     # জানালার আলো
    # ছবি-ফ্রেম
    d.rectangle([700, 340, 960, 560], fill=(246, 226, 210), outline=(30, 26, 32), width=10)
    d.ellipse([780, 400, 880, 500], fill=ACCENT)
    # টেবিল + ফোন
    d.rectangle([700, 1130, 1010, 1180], fill=(196, 152, 114), outline=(30, 26, 32), width=10)
    d.rectangle([730, 1180, 758, 1420], fill=(176, 134, 98), outline=(30, 26, 32), width=8)
    d.rectangle([952, 1180, 980, 1420], fill=(176, 134, 98), outline=(30, 26, 32), width=8)
    return im


BASE = background().convert("RGBA")

# ---------------------------------------------------------------- VO
def read_wav(p):
    with wave.open(p) as w:
        n, ch, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate()
        raw = w.readframes(n)
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        a = a.reshape(-1, ch).mean(1)
    if sr != SR:
        t = np.arange(int(len(a) * SR / sr)) * (sr / SR)
        a = np.interp(t, np.arange(len(a)), a).astype(np.float32)
    return a


_VO = {}


def vo(key):
    if key not in _VO:
        p = os.path.join(AST, key + ".wav")
        _VO[key] = (read_wav(p), sk.envelope(p, fps=FPS))
    return _VO[key]


def mouth_at(t):
    for key, at in (("l1", L1_AT), ("l2", L2_AT)):
        a, e = vo(key)
        i = int((t - at) * FPS)
        if 0 <= i < len(e):
            return float(e[i]), key
    return 0.0, None


def mshape_for(amp, f):
    if amp < 0.12:
        return "closed", 0.0
    k = (f * 7 + int(amp * 100)) % 10
    if amp > 0.62:
        return ("AA", amp) if k < 6 else ("OO", amp * 0.9)
    if amp > 0.34:
        return ("EE", amp * 0.9) if k < 5 else ("OO", amp * 0.8)
    return ("EE" if k < 5 else "AA", amp * 0.75)


# ---------------------------------------------------------------- অ্যাক্টিং
def acting(t):
    """সময় → পোজ। বিট: idle → হ্যালো (ফোন কানে) → শোনা → শক → ফোন নামা → কথা → settle।"""
    def s(a, b):
        return max(0.0, min(1.0, (t - a) / max(1e-6, b - a)))

    e = sk.ease
    breath = 0.5 + 0.5 * math.sin(2 * math.pi * t / 3.2 - 1.2)
    sway = 3.0 * math.sin(2 * math.pi * t / 4.7)
    step = 0.30 * math.sin(2 * math.pi * t / 6.3)
    tilt = 2.0 * math.sin(2 * math.pi * t / 5.1 + 0.6)
    lean, brow, eyes, turn, head_drop = 0.0, 0.0, 1.0, 0.0, 0.0
    arm_l, arm_r = (10, 10), (10, 10)
    x, scale = 470, 1.30

    def L2(a0, b0, u):
        return (a0[0] + (b0[0] - a0[0]) * u, a0[1] + (b0[1] - a0[1]) * u)

    # ---- ফোন কানে (২.২৮ থেকে): কনুই বাইরে, হাত কানের কাছে
    up = e(s(2.28, 2.62))
    down = e(s(5.55, 6.05))
    call = up * (1.0 - down)
    arm_r = L2((10, 10), (70, 112), call)
    # ---- শোনা: ভুরু কুঁচকায়, মাথা কাত, ছোট নod
    lis = e(s(3.15, 3.95)) * (1.0 - e(s(4.75, 5.0)))
    lean += 5 * lis
    tilt += 6 * lis
    brow += 0.45 * lis
    turn += 0.22 * lis
    head_drop += 2.4 * lis * math.sin(2 * math.pi * t / 1.7)

    # ---- শক (৪.৮): চোখ বড়, ভুরু ওপর, মাথা পিছনে, বাঁ হাত থমকে ওপরে
    shock = max(e(s(4.80, 5.04)), 1.0 if 5.04 <= t < 5.60 else 0.0)
    relax = e(s(5.60, 6.10))
    k = shock * (1.0 - relax)
    eyes = 1.0 + 0.30 * k - 0.12 * relax
    brow = brow - 1.0 * k + 0.35 * relax
    lean -= 14 * k
    head_drop -= 11 * k
    tilt -= 7 * k
    arm_l = L2((10, 10), (62, -34), k)                                # বাঁ হাত ফ্রিজ
    x += 12 * relax                                                   # এক ধাপ পিছিয়ে
    scale -= 0.02 * relax

    # ---- কথা: কাঁপা, বাঁ হাত বুকের দিকে
    speak = e(s(6.15, 6.55))
    trem = 1.8 * math.sin(t * 44) * speak
    arm_l = L2(arm_l, (26, -86), speak)
    arm_r = L2(arm_r, (40, 26), speak)
    arm_l = (arm_l[0] + trem, arm_l[1])
    lean += 5 * speak
    head_drop += 5 * speak
    brow += 0.55 * speak

    # ---- শেষে শিথিল
    u4 = e(s(7.70, 8.30))
    lean *= (1 - u4)
    brow *= (1 - 0.7 * u4)
    arm_l = L2(arm_l, (10, 10), u4)
    arm_r = L2(arm_r, (10, 10), u4)

    # ---- ঠোঁট (ভয়েস এনভেলপ, নরম করা)
    amp = 0.0
    for key, at in (("l1", L1_AT), ("l2", L2_AT)):
        _, ee = vo(key)
        i = int((t - at) * FPS)
        if 0 <= i < len(ee):
            win = ee[max(0, i - 1): i + 2]
            amp = max(amp, float(max(win)))
    amp = min(1.0, amp * 1.35)
    shape, mval = mshape_for(amp, int(t * FPS))

    # ---- পলক: শকের হোল্ডে বন্ধ থাকবে না
    blink = sk.blink_at(t, seed=3.1, lo=2.2, hi=3.6)
    if 4.85 <= t < 5.62:
        blink = 0.0
    for bt in (4.68, 5.66, 7.74):
        if 0 <= t - bt < 0.14:
            blink = max(blink, math.sin(math.pi * (t - bt) / 0.14))

    return dict(x=x, ground=1560, scale=scale, breath=breath, sway=sway + trem * 0.5,
                tilt=tilt, turn=turn, eyes=max(0.06, eyes * (1 - 0.94 * blink)),
                brow=max(-1.0, min(1.0, brow)), mouth=mval, mshape=shape,
                lean=lean, arm_l=arm_l, arm_r=arm_r, step=step, head_drop=head_drop)


# ---------------------------------------------------------------- ফ্রেম
def frame(t, f=None):
    f = int(round(t * FPS)) if f is None else f
    im = BASE.copy()
    p = acting(t)
    # ক্যামেরা: সামান্য ধীর পুশ-ইন শকের দিকে
    zoom = 1.0 + 0.06 * max(0.0, min(1.0, (t - 3.0) / 4.5))
    im = cel.draw(im, cel.CHAR["sam"], **p)
    # ফোন হাতে (২.৩ s থেকে, শেষে নামিয়ে)
    if 2.25 < t < 6.05:
        hold = 1.0
        im = phone_in_hand(im, p, hold)
    # সাবটাইটেল
    sub(im, t)
    out = im.convert("RGB")
    if zoom > 1.001:
        w, h = int(1080 / zoom), int(1920 / zoom)
        x0 = (1080 - w) // 2
        y0 = int((1920 - h) * 0.55)
        out = out.crop((x0, y0, x0 + w, y0 + h)).resize((1080, 1920), Image.LANCZOS)
    return out


def phone_in_hand(im, p, alpha):
    """হাতের মুঠোয় ফোন — হাতের প্রকৃত অবস্থান থেকে আঁকা।"""
    wr = cel.LAST.get("wr_r")
    if not wr:
        return im
    s = p["scale"]
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    w, h = 24 * s, 46 * s
    x0, y0 = wr[0] - w / 2, wr[1] - h * 0.72
    d.rounded_rectangle([x0 - 5 * s, y0 - 5 * s, x0 + w + 5 * s, y0 + h + 5 * s],
                        radius=9 * s, fill=(38, 34, 42), outline=cel.OUT, width=max(3, int(5 * s)))
    d.rectangle([x0 + 3 * s, y0 + 3 * s, x0 + w - 3 * s, y0 + h - 8 * s], fill=(104, 176, 220))
    if alpha < 0.99:
        lay.putalpha(lay.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(lay)
    return im


CUES = [(L1_AT - 0.10, L1_AT + 0.95, [(L1, False)]),
        (L2_AT - 0.10, L2_AT + 3.05, [("কী বললি?! ", True), ("মা... মা আর নেই?", True)])]


def sub(im, t):
    for a, b, parts in CUES:
        if a <= t < b:
            fade = min(1.0, (t - a) / 0.10, (b - t) / 0.10)
            draw_words(im, "".join(w for w, _ in parts), 1730, 60, fade)
            return


def draw_words(im, text, y, size, alpha):
    """সাবটাইটেল: সাদা বোল্ড + কালো আউটলাইন; কী-ওয়ার্ড হলুদ।"""
    tmp = Image.new("RGBA", (1080, 300), (0, 0, 0, 0))
    B.draw(tmp, (540, 120), text, size, (255, 255, 255), 700, anchor="ma")
    bb = tmp.getbbox()
    if not bb:
        return
    tmp = tmp.crop(bb)
    y0 = int(y - tmp.height / 2)
    x0 = int(540 - tmp.width / 2)
    m = tmp.split()[-1]
    halo = Image.new("RGBA", tmp.size, (0, 0, 0, 0))
    halo.putalpha(m.filter(__import__("PIL.ImageFilter", fromlist=["ImageFilter"]).MaxFilter(11))
                  .point(lambda v: int(v * 0.95 * alpha)))
    im.alpha_composite(halo, (x0, y0))
    tmp = tmp.copy()
    tmp.putalpha(m.point(lambda v: int(v * alpha)))
    im.alpha_composite(tmp, (x0, y0))


# ---------------------------------------------------------------- অডিও
def audio():
    n = int(DUR * SR)
    mix = np.zeros(n, dtype=np.float32)
    for key, at in (("l1", L1_AT), ("l2", L2_AT)):
        a, _ = vo(key)
        i = int(at * SR)
        m = min(len(a), n - i)
        mix[i:i + m] += a[i * 0:m] if False else a[:m]
    t = np.arange(n) / SR
    # হালকা মিউজিক: ধীর প্যাড + বিরল প্লাক
    pad = (0.05 * np.sin(2 * np.pi * 220 * t) + 0.04 * np.sin(2 * np.pi * 329.6 * t)
           + 0.03 * np.sin(2 * np.pi * 440 * t))
    pad *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.16 * t))
    mix += pad.astype(np.float32)
    rng = np.random.default_rng(4)
    for at in (0.9, 2.9, 3.7, 5.3, 7.1):
        ln = int(0.5 * SR)
        xx = np.arange(ln) / SR
        f = [523.3, 587.3, 659.3, 784.0][int(rng.integers(0, 4))]
        note = (np.sin(2 * np.pi * f * xx) * np.exp(-xx * 6) * 0.09).astype(np.float32)
        i = int(at * SR)
        mix[i:i + ln] += note[: max(0, min(ln, n - i))]
    # SFX: ফোন তোলা, শকের নিচু ধাক্কা, শেষে শ্বাস
    click = (rng.standard_normal(1600).astype(np.float32) * np.exp(-np.arange(1600) / 200) * 0.35)
    i = int(2.24 * SR)
    mix[i:i + 1600] += click
    ln = int(1.1 * SR)
    xx = np.arange(ln) / SR
    boom = (np.sin(2 * np.pi * 58 * np.exp(-xx * 2.0) * xx) * np.exp(-xx * 4.2) * 0.5).astype(np.float32)
    i = int(4.82 * SR)
    mix[i:i + ln] += boom
    peak = float(np.abs(mix).max()) or 1.0
    mix = mix / peak * 0.90
    p = os.path.join(BUILD, "cel-test.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def render(out=None):
    import imageio_ffmpeg
    FF = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(BUILD, exist_ok=True)
    wav = audio()
    vid = os.path.join(BUILD, "_cel-test-v.mp4")
    cmd = [FF, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920",
           "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
           "-pix_fmt", "yuv420p", "-g", "48", vid]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS, f).tobytes())
    pr.stdin.close()
    pr.wait()
    out = out or os.path.join(BUILD, "cel-acting-test.mp4")
    r = subprocess.run([FF, "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")
    print("\n".join(l.strip() for l in subprocess.run([FF, "-i", out], capture_output=True,
                                                     text=True).stderr.splitlines()
                    if "Stream" in l or "Duration" in l))


def sheet():
    ts = [0.8, 2.7, 3.6, 4.9, 5.2, 5.9, 6.9, 7.4]
    cols, th, chh = 4, 270, 480
    sheetim = Image.new("RGB", (cols * th, 2 * chh), (255, 255, 255))
    for i, t in enumerate(ts):
        sheetim.paste(frame(t).resize((th, chh)), ((i % cols) * th, (i // cols) * chh))
    p = os.path.join(BUILD, "cel-test-sheet.png")
    sheetim.save(p)
    print("sheet", p)


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "render":
        render()
    else:
        sheet()
