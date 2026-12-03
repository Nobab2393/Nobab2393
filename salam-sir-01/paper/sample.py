"""কাগজের পুতুল — নমুনা: মুখটা সত্যিই নড়ে।

পূর্ণ অ্যানিমেশনের প্রমাণ: পলক, চোখ সরানো, ভিসিম-ঠোঁট, শ্বাস — সবই কাগজের টুকরোয়।
শব্দটা ফিল्मের K1 ব্লকেরই (voice-63), তাই ঠোঁট আসল কথার সাথে মেলে।

    python3 sample.py --stills 0.4,1.6,2.4,3.9,5.6
    python3 sample.py --crf 20
"""

import argparse
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CEL = os.path.join(os.path.dirname(HERE), "cel")
BUILD = os.path.join(HERE, "build")
W, H, FPS = 1080, 1920, 30
STEP = 2.0                     # স্টপ-মোশন: দুটো ফ্রেমে একটা পোজ

sys.path.insert(0, HERE)
sys.path.insert(0, CEL)
sys.path.insert(0, os.path.dirname(HERE))
import rig as RIG          # noqa: E402
import make_cel as MC      # noqa: E402
import make as SM          # noqa: E402
import script as S         # noqa: E402
import make_paper as MP    # noqa: E402
import face as FA          # noqa: E402

TOTAL = 7.2
NAME = "arif"
FACE = FA.Face(NAME, over=FA.ARIF)
BL = [1.05, 2.55, 4.35, 5.95]                     # পলকের সময়
GAZE = [(0.0, (0, 0)), (1.85, (-2.0, 0.2)), (3.45, (1.9, 0.5)),
        (5.15, (0.0, 0.0)), (6.35, (-1.3, 1.1))]
HEAD = [(0.0, 0.6), (1.9, 2.2), (3.4, -1.0), (4.9, -4.6), (5.7, -3.2), (6.6, 0.8)]
CHIPS = [(0.15, 1.75, "পলক"), (1.95, 3.35, "চোখ সরানো"),
         (3.5, 5.15, "ঠোঁট — ভিসিম"), (5.35, 6.85, "শ্বাস")]

_FIG = {}


def step(vals, t):
    """কাগজের পুতুল হাত দিয়ে সরানো হয় — মসৃণ নয়, ঝাঁক।"""
    out = vals[0][1]
    for tt, v in vals:
        if t >= tt:
            out = v
    return out


def vis_at(t):
    k = int(t * FPS)
    if 0 <= k < len(VIS):
        v, amt = VIS[k]
        return int(v), float(amt)
    return 0, 0.0


def blink_at(t):
    for b in BL:
        d = t - b
        if 0 <= d < 1.0 / 15:
            return 1.0
        if -1.0 / 30 <= d < 0:
            return 0.45
    return 0.0


def _discs(r):
    """কাঁধের গোল কাগজের টুকরো — জয়েন্টের বলটা স্লিভের সমান বড়, রঙ হুবহু স্যুটের।"""
    if getattr(r, "_sample_discs", False):
        return r
    for k, mul in (("arm", 1 / 0.78), ("fore", 1 / 0.78)):
        c = r.col[k]
        r.col[k] = tuple(min(255, int(v * mul)) for v in c[:3]) + (255,)
    r._limb_r = lambda key: int(0.48 * r.parts[key]["img"].height)
    r._sample_discs = True
    return r


def figure(angles, fstate):
    key = (tuple(round(float(angles.get(k, 0.0)), 1) for k in MC._KEYS),
           (int(fstate["v"]), round(float(fstate["amt"]), 2),
            round(float(fstate["blink"]), 2),
            round(float(fstate["gaze"][0]), 1), round(float(fstate["gaze"][1]), 1),
            round(float(fstate["squint"]), 1)))
    if key in _FIG:
        return _FIG[key]
    r = _discs(RIG.rig(NAME))
    ops, lean = r.ops(**angles)
    canvas = Image.new("RGBA", (r.W, r.H), (0, 0, 0, 0))
    ops = list(ops)
    head = FACE.render(v=fstate["v"], amt=fstate["amt"], blink=fstate["blink"],
                       gaze=fstate["gaze"], brow=fstate["squint"])
    # মাথার টুকরোর নিচের কিনারা সোজা কাটা — আলফা নরম করে দিলে কলারের উপর ছায়ার দাগ পড়ে না
    a = np.asarray(head).astype(np.float32)
    nh = a.shape[0]
    ramp = np.clip((np.arange(nh, dtype=np.float32) - (nh - 7)) / 7.0, 0, 1)
    a[..., 3] *= (1.0 - 0.92 * ramp)[:, None]
    head = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    rot, _c = RIG._rot(head, r.parts["head"]["pivot"], angles.get("head", 0.0))
    ops[-1] = (rot, ops[-1][1], ops[-1][2])
    for img, ox, oy in ops:
        canvas.alpha_composite(MP.drop_shadow(img, off=(5, 7), blur=7, alpha=125), (ox + 5, oy + 7))
        canvas.alpha_composite(img, (ox, oy))
    if abs(lean) > 0.05:
        canvas = canvas.rotate(lean, resample=Image.BICUBIC, center=(r.mid, r.crotch))
    if len(_FIG) >= 90:
        _FIG.pop(next(iter(_FIG)))
    _FIG[key] = canvas
    return canvas


def place(canvas, fig, h, x, feet, tint=(1.05, 1.0, 0.93)):
    hp = int(H * h)
    wp = max(1, int(fig.width * hp / fig.height))
    sp = fig.resize((wp, hp), Image.BILINEAR)
    a = np.asarray(sp).astype(np.float32)
    a[..., :3] *= np.array(tint, np.float32)
    sp = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    sh_w, sh_h = int(wp * 0.60), max(12, int(hp * 0.05))
    sh = Image.new("RGBA", (sh_w * 2, sh_h * 2), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse([sh_w * 0.5, sh_h * 0.5, sh_w * 1.5, sh_h * 1.5], fill=(12, 9, 6, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(sh_h * 0.5))
    canvas.alpha_composite(sh, (int(W * x - sh_w), int(H * feet - sh_h)))
    canvas.alpha_composite(sp, (int(W * x - wp / 2), int(H * feet - hp)))
    return canvas


def chip(text):
    f = MP.bfont(26)
    tw = int(f.getlength(text))
    body = Image.new("RGBA", (tw + 40, 54), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    d.rectangle([0, 0, tw + 39, 53], fill=(247, 240, 226, 236))
    d.rectangle([0, 0, 6, 53], fill=(176, 58, 48, 240))
    d.text((26, 27), text, font=f, fill=(26, 32, 46, 255), anchor="lm")
    body = MP.cut_edges(body)
    out = Image.new("RGBA", (body.width + 26, body.height + 26), (0, 0, 0, 0))
    out.alpha_composite(MP.drop_shadow(body, off=(6, 8), blur=7, alpha=110), (14, 16))
    out.alpha_composite(body, (10, 10))
    return out


def grade_soft(im, t, k=0.5):
    """একই কাগজের গ্রেড, কিন্তু দানা অর্ধেক — ক্লোজ-আপে পুরো দানা ময়লার মতো দেখায়।"""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    a *= 1.0 + (MP.grain_layer() - 1.0) * k
    rng = np.random.default_rng(int(t * FPS) + 3)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.004
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - W / 2) / (W * 0.82)) ** 2 + ((y - H * 0.47) / (H * 0.82)) ** 2)
    a *= np.clip(1.04 - 0.30 * np.clip(r - 0.40, 0, 2) ** 2, 0.45, 1.0)[..., None]
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8), "RGB")


def frame_at(t):
    tw = round(t * FPS / STEP) * STEP / FPS
    rng = np.random.default_rng(int(tw * FPS) + 11)

    im = MP.paper_plate("P01", min(1.0, tw / TOTAL), push=0.11, seed=5)

    ang = dict(armL=74, armR=77, elbowL=13, elbowR=10, head=step(HEAD, tw),
               lean=0.6 * np.sin(tw * 1.1))
    br = np.sin(tw * 1.9)                                 # শ্বাস
    fs = dict(v=vis_at(tw)[0], amt=vis_at(tw)[1], blink=blink_at(tw),
              gaze=step(GAZE, tw), squint=-0.25 + 0.6 * max(0.0, np.sin((tw - 4.4) * 2.4)))
    fig = figure(ang, fs)
    place(im, fig, h=1.86 + 0.006 * br, x=0.50 + 0.003 * np.sin(tw * 0.8),
          feet=2.02 + 0.002 * br, tint=(1.09, 1.02, 0.95))
    # হাতে বসানো পুতুলের টলমল — এক-দুই পিক্সেল
    if rng.random() < 0.5:
        pass

    # সাবটাইটেল
    li = 0 if tw < 3.745 else 1
    sub = MP.paper_sub("narr", LINES[li])
    im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.875) - sub.height))

    d = ImageDraw.Draw(im)
    d.text((W // 2, 58), "সালাম, স্যার", font=MP.bfont(30), fill=MP.PAPER + (240,), anchor="ma")
    d.text((W // 2, 96), "কাগজের পুতুল · নমুনা", font=MP.bfont(22),
           fill=(178, 174, 168, 235), anchor="ma")

    for t0, t1, text in CHIPS:
        if t0 - 0.2 <= tw <= t1 + 0.2:
            a = min(1.0, (tw - t0 + 0.2) / 0.2, (t1 + 0.2 - tw) / 0.2)
            c = chip(text)
            c = c.copy()
            al = np.asarray(c).astype(np.float32)
            al[..., 3] *= max(0.0, min(1.0, a))
            c = Image.fromarray(np.clip(al, 0, 255).astype(np.uint8), "RGBA")
            im.alpha_composite(c, (44, 150))

    out = im.convert("RGB")
    if t < 0.36:
        out = Image.blend(Image.new("RGB", (W, H), (18, 20, 27)), out, t / 0.36)
    if TOTAL - t < 0.22:
        out = Image.blend(Image.new("RGB", (W, H), (18, 20, 27)), out,
                          max(0.0, (TOTAL - t) / 0.22))
    return grade_soft(out, t)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=20)
    ap.add_argument("--stills", default="")
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    if a.stills:
        for s in a.stills.split(","):
            t = float(s)
            p = os.path.join(BUILD, "sstill-%04.2f.png" % t)
            frame_at(t).save(p)
            print("  still", t, "->", p)
        return
    out = os.path.join(HERE, "salam-sir-01-paper-sample-1080x1920.mp4")
    vid = os.path.join(BUILD, "sample.mp4")
    cmd = [SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf),
           "-pix_fmt", "yuv420p", vid]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    frames = int(round(TOTAL * FPS))
    for i in range(frames):
        proc.stdin.write(frame_at(i / FPS).tobytes())
        if i % 30 == 0:
            print("      %3d / %d" % (i, frames), flush=True)
    proc.stdin.close()
    proc.wait()
    print("video", vid)

    wav = os.path.join(BUILD, "sample.wav")
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i",
                    os.path.join(os.path.dirname(HERE), "audio", "K1.mp3"),
                    "-af", "apad=pad_dur=0.5", "-ar", "48000", "-ac", "2", wav], check=True)
    SM.mux(vid, wav, out)
    print("wrote", out, "%.1f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    tl = SM.timeline()
    VIS = tl["blocks"][0]["vis"]
    LINES = [l[1] for l in tl["blocks"][0]["lines"]]
    main()
