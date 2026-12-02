"""Sheru Bhai · «Monday Ka Franchise» — the picture and the sound, assembled here.

Ten stills, twenty lines, one vertical film. The stills get a slow camera move and a grade; the
voice goes down on a beat; the subtitles are burned in, because most people watch reels on mute.

    python3 make.py                      # build/sheru.mp4 (1080x1920, with sound)
    python3 make.py --stills 3,20,55     # a few frames, for a look
    python3 make.py --silent             # picture only, no voice track
"""

import argparse
import json
import math
import os
import subprocess
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
SCENE = os.path.join(HERE, "scene")
AUDIO = os.path.join(HERE, "audio")
BUILD = os.path.join(HERE, "build")
FONT_B = os.path.join(HERE, "fonts", "DejaVuSans-Bold.ttf")
FONT_R = os.path.join(HERE, "fonts", "DejaVuSans.ttf")

W, H, FPS = 1080, 1920, 30
SR = 48000

LEAD_IN, TAIL, GAP = 0.40, 0.50, 0.22
SPEED = 1.05
TITLE_HOLD, END_HOLD = 1.6, 3.2
GOLD = (226, 178, 96)


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


# --------------------------------------------------------------------------- sound helpers
def pcm(path, sr=SR, speed=1.0):
    flt = [] if speed == 1.0 else ["-filter:a", "atempo=%.3f" % speed]
    raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", path] + flt +
                         ["-f", "s16le", "-ac", "2", "-ar", str(sr), "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32).reshape(-1, 2) / 32768.0


def trim(x, thr=0.012, head=0.07, tail=0.12):
    a = np.abs(x).max(1)
    on = np.nonzero(a > thr)[0]
    if not len(on):
        return x
    i0 = max(0, int(on[0] - head * SR))
    i1 = min(len(x), int(on[-1] + tail * SR))
    return x[i0:i1]


def env(n, a=0.004, d=0.18, s=0.0, r=0.06):
    out = np.zeros(n, np.float32)
    an, dn, rn = max(1, int(a * SR)), max(1, int(d * SR)), max(1, int(r * SR))
    an, dn = min(an, n), min(dn, n)
    out[:an] = np.linspace(0, 1, an)
    out[an:an + dn] = np.linspace(1, s, min(dn, n - an))
    if n > 1:
        out[-rn:] = np.minimum(out[-rn:], np.linspace(out[-rn], 0, rn))
    return out


def kick(level=1.0, f=118.0, dur=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sweep = f * np.exp(-t * 16.0) + 42.0
    x = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * np.exp(-t * 11.0)
    return (x * level).astype(np.float32)


def clap(level=1.0, dur=0.16):
    rng = np.random.default_rng(7)
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n).astype(np.float32) * np.exp(-t * 34.0)
    x = np.diff(np.concatenate([[0], x]))            # a bright edge
    return (x / (np.abs(x).max() + 1e-9) * level).astype(np.float32)


def hat(level=1.0, dur=0.05):
    rng = np.random.default_rng(3)
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n).astype(np.float32) * np.exp(-t * 90.0)
    x = np.diff(np.concatenate([[0], x]))
    return (x / (np.abs(x).max() + 1e-9) * level).astype(np.float32)


def bass(f=65.4, level=1.0, dur=0.42):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * t) * 0.8 + np.sin(2 * np.pi * f * 2 * t) * 0.2)
    return (x * env(n, a=0.006, d=0.30, s=0.25) * level).astype(np.float32)


def bell(f=1568.0, level=1.0, dur=1.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = (np.sin(2 * np.pi * f * t) * 0.7 + np.sin(2 * np.pi * f * 2.76 * t) * 0.2
         + np.sin(2 * np.pi * f * 5.4 * t) * 0.08)
    return (x * np.exp(-t * 4.2) * level).astype(np.float32)


def place(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i < 0:
        sig, i = sig[-i:], 0
    j = min(len(buf), i + len(sig))
    if j > i:
        buf[i:j] += sig[:j - i] * gain


def build_bed(total, cues):
    """A cheap, punchy loop: kick, clap, hats, one bass note a bar — and a coin for the price."""
    n = int(total * SR)
    buf = np.zeros((n, 2), np.float32)
    bpm = 96.0
    beat = 60.0 / bpm
    bars = int(total / (beat * 4)) + 1
    roots = [65.41, 55.00, 43.65, 49.00]
    for b in range(bars):
        t0 = b * beat * 4
        for k in range(4):
            tb = t0 + k * beat
            if k in (0, 2):
                place(buf[:, 0], kick(0.30), tb)
                place(buf[:, 1], kick(0.30), tb)
            if k in (1, 3):
                c = clap(0.10)
                place(buf[:, 0], c, tb + beat * 0.5, 0.9)
                place(buf[:, 1], c, tb + beat * 0.5, 1.1)
            h = hat(0.05)
            place(buf[:, 0], h, tb + beat * 0.5, 0.8)
            place(buf[:, 1], h, tb + beat * 0.25, 0.7)
        root = roots[b % 4]
        for k in range(4):
            bl = bass(root * (1.5 if k == 3 else 1.0), 0.16, beat * 0.9)
            place(buf[:, 0], bl, t0 + k * beat + 0.01, 0.9)
            place(buf[:, 1], bl, t0 + k * beat + 0.01, 1.0)
    for t in cues:
        place(buf[:, 0], bell(1568.0, 0.14), t, 0.9)
        place(buf[:, 1], bell(2093.0, 0.12), t + 0.14, 1.1)
    return buf


# --------------------------------------------------------------------------- picture helpers
_fonts = {}


def font(size, bold=True):
    key = (size, bold)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(FONT_B if bold else FONT_R, size)
    return _fonts[key]


def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    return im.resize((max(w, int(im.width * s) + 1), max(h, int(im.height * s) + 1)),
                     Image.LANCZOS)


_VIG = None


def vig():
    global _VIG
    if _VIG is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        _VIG = (1.0 - 0.36 * np.clip(r - 0.40, 0, 2))[..., None]
    return _VIG


def grade(im, t=0.0):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], np.float32)).sum(2, keepdims=True)
    a = a * 0.96 + 0.04 * np.array([0.10, 0.075, 0.06], np.float32)
    a[..., 0] += 0.026 * np.clip(1.0 - lum * 2.0, 0, 1)[..., 0]
    a = (a - 0.5) * 1.09 + 0.5
    rng = np.random.default_rng(int(t * 30) + 5)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * 0.010
    a *= vig()
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


def wrap(text, fnt, maxw, maxlines=4):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if fnt.getlength(trial) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:maxlines]


_subs = {}


def subtitle(who, text):
    key = (who, text)
    if key in _subs:
        return _subs[key]
    # never drop a word of the punchline: shrink the type until the whole line fits
    for size in (46, 42, 38, 34, 30):
        f = font(size)
        lines = wrap(text, f, 880, maxlines=99)
        if len(lines) <= 4 and all(f.getlength(s) <= 880 for s in lines):
            if len(lines) * size * 1.28 < 300:
                break
    lh = int(size * 1.30)
    name = L.CAST.get(who, {}).get("name", "")
    col = L.CAST.get(who, {}).get("colour", (255, 255, 255))
    bw = max(int(f.getlength(s)) for s in lines) + 56
    bh = lh * len(lines) + 30 + (32 if name else 0)
    img = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, bw - 1, bh - 1], radius=20, fill=(6, 8, 12, 158))
    y = 14
    if name:
        nf = font(24)
        d.text((bw // 2, y), name, font=nf, fill=col + (235,), anchor="ma")
        y += 32
    for s in lines:
        d.text((bw // 2, y), s, font=f, fill=(255, 255, 255, 255), anchor="ma")
        y += lh
    _subs[key] = img
    return img


_hud = None


def hud():
    global _hud
    if _hud is None:
        img = Image.new("RGBA", (520, 90), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.text((260, 18), "S H E R U   B H A I", font=font(30), fill=GOLD + (215,), anchor="ma")
        d.line([(150, 66), (370, 66)], fill=GOLD + (120,), width=2)
        _hud = img
    return _hud


def card(title, sub, note=None):
    img = Image.new("RGB", (W, H), (12, 9, 8))
    d = ImageDraw.Draw(img)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H * 0.42) / H) ** 2)
    glow = np.clip(1.0 - r * 2.2, 0, 1)[..., None]
    base = np.asarray(img).astype(np.float32) / 255.0
    base = base + glow * np.array([0.30, 0.19, 0.07], np.float32)
    img = Image.fromarray(np.clip(base * 255, 0, 255).astype(np.uint8), "RGB")
    d = ImageDraw.Draw(img)
    d.text((W // 2, int(H * 0.42)), title, font=font(104), fill=(255, 226, 170), anchor="mm")
    d.line([(W // 2 - 150, int(H * 0.42) + 92), (W // 2 + 150, int(H * 0.42) + 92)],
           fill=GOLD, width=3)
    d.text((W // 2, int(H * 0.42) + 152), sub, font=font(38), fill=(240, 214, 168), anchor="ma")
    if note:
        d.text((W // 2, int(H * 0.86)), note, font=font(30), fill=(214, 190, 150), anchor="mm")
    img = grade(img)
    img = img.convert("RGBA")
    img.alpha_composite(hud(), ((W - hud().width) // 2, 60))
    return img


# --------------------------------------------------------------------------- the timeline
def timeline():
    scenes, t = [], TITLE_HOLD
    lines_out, cues = [], []
    for s in L.SCENES:
        start = t
        t += LEAD_IN
        items = []
        for k, (who, text) in enumerate(s["lines"]):
            path = os.path.join(AUDIO, "%s_%s.mp3" % (s["id"], "abcdefg"[k]))
            if os.path.exists(path):
                sig = trim(pcm(path, speed=SPEED))
                dur = len(sig) / SR
            else:
                sig, dur = None, 2.6
            items.append(dict(who=who, text=text, path=path, dur=dur, at=t, sig=sig))
            t += dur + GAP
        t += TAIL - GAP
        scenes.append(dict(id=s["id"], start=start, end=t, cam=s["cam"], items=items))
        lines_out += items
    total = t + END_HOLD
    for it in lines_out:
        if "lomdi" in it["text"].lower() and "trillion" in it["text"].lower():
            cues.append(it["at"] + max(0.2, it["dur"] * 0.62))
    return dict(total=total, scenes=scenes, lines=lines_out, cues=cues)


def cam_window(base, u, cam):
    kind, z = cam
    e = 0.5 - 0.5 * math.cos(math.pi * min(1.0, max(0.0, u)))     # ease in and out
    if kind == "in":
        zz = 1.0 + (z - 1.0) * e
        cx, cy = 0.5, 0.50
    elif kind == "out":
        zz = z - (z - 1.0) * e
        cx, cy = 0.5, 0.50
    else:                                                          # a slow rise
        zz = 1.0 + (z - 1.0) * e
        cy = 0.56 - 0.06 * e
        cx = 0.5
    ww, hh = base.width / zz, base.height / zz
    cx_px = min(max(base.width * cx, ww / 2), base.width - ww / 2)
    cy_px = min(max(base.height * cy, hh / 2), base.height - hh / 2)
    box = (cx_px - ww / 2, cy_px - hh / 2, cx_px + ww / 2, cy_px + hh / 2)
    return base.resize((W, H), Image.LANCZOS, box=box)


def frame_at(t, tl, cards):
    if t < TITLE_HOLD:
        return cards["title"]
    if t >= tl["total"] - END_HOLD:
        return cards["end"]
    sc = next((s for s in tl["scenes"] if s["start"] <= t < s["end"]), None)
    if sc is None:
        return cards["end"]
    base = sc["base"]
    u = (t - sc["start"]) / max(0.001, sc["end"] - sc["start"])
    im = grade(cam_window(base, u, sc["cam"]), t).convert("RGBA")
    for it in sc["items"]:
        if it["at"] - 0.10 <= t < it["at"] + it["dur"] + 0.10:
            sub = subtitle(it["who"], it["text"])
            im.alpha_composite(sub, ((W - sub.width) // 2, int(H * 0.875) - sub.height))
    im.alpha_composite(hud(), ((W - hud().width) // 2, 52))
    return im.convert("RGB")


def render(tl, out, crf=20, stills=None):
    cards = dict(title=card(L.TITLE if L.TITLE.isascii() else "SHERU BHAI",
                            L.SUBTITLE, "A SHERU BHAI STORY"),
                 end=card("SHERU BHAI", L.SUBTITLE, L.END_SUB))
    for sc in tl["scenes"]:
        sc["base"] = cover(Image.open(os.path.join(SCENE, sc["id"] + ".png")).convert("RGB"),
                           int(W * 1.12), int(H * 1.12))
    if stills:
        for t in stills:
            frame_at(t, tl, cards).save(os.path.join(BUILD, "still-%05.1f.png" % t))
            print("  still", t)
        return
    frames = int(round(tl["total"] * FPS))
    cmd = [ffmpeg(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(frames):
        proc.stdin.write(frame_at(i / FPS, tl, cards).tobytes())
        if i % 150 == 0:
            print("  %5d / %d frames (%.1f s)" % (i, frames, i / FPS), flush=True)
    proc.stdin.close()
    proc.wait()
    print("wrote", out, "%.2f s, %d frames" % (tl["total"], frames))


def mix(tl, out):
    n = int(tl["total"] * SR)
    voice = np.zeros((n, 2), np.float32)
    for it in tl["lines"]:
        if it.get("sig") is not None:
            place(voice, it["sig"], it["at"], 1.0)
    a = np.abs(voice).max(1)
    voice *= (0.86 / max(1e-6, a.max()))
    bed = build_bed(tl["total"], tl["cues"])
    bed *= 0.9 / max(1e-6, np.abs(bed).max())
    # duck the bed under the voice
    win = int(0.02 * SR)
    k = len(voice) // win
    e = np.abs(voice[:k * win]).reshape(k, win, 2).max(axis=(1, 2))
    e = np.convolve(e, np.ones(9) / 9.0, mode="same")
    g = 1.0 - 0.55 * np.clip(e / max(1e-6, e.max() * 0.25), 0, 1)
    g = np.repeat(g, win)
    g = np.concatenate([g, np.full(len(voice) - len(g), g[-1])])[:len(voice)][:, None]
    out_buf = voice + bed * g * 0.30
    out_buf = np.tanh(out_buf * 1.05)
    out_buf *= 0.93 / max(1e-6, np.abs(out_buf).max())
    pcm16 = (np.clip(out_buf, -1, 1) * 32767).astype(np.int16)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm16.tobytes())
    print("wrote", out)


def mux(video, audio, out):
    subprocess.run([ffmpeg(), "-y", "-v", "error", "-i", video, "-i", audio, "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out],
                   check=True)
    print("wrote", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", default="")
    ap.add_argument("--silent", action="store_true")
    ap.add_argument("--remix", action="store_true", help="keep build/video.mp4, redo sound only")
    ap.add_argument("--crf", type=int, default=20)
    a = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    tl = timeline()
    print("total %.2f s · %d scenes · %d lines" %
          (tl["total"], len(tl["scenes"]), len(tl["lines"])))
    if a.stills:
        render(tl, None, stills=[float(x) for x in a.stills.split(",")])
    else:
        vid = os.path.join(BUILD, "video.mp4")
        if not a.remix:
            render(tl, vid, crf=a.crf)
        if a.silent:
            raise SystemExit
        wav = os.path.join(BUILD, "mix.wav")
        mix(tl, wav)
        mux(vid, wav, os.path.join(HERE, "sheru-bhai-01-1080x1920.mp4"))
