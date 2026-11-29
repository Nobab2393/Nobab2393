"""রাত দুইটার ঘোষণা — পার্ট ২/৩ · «আর্কাইভের টেপ».

Same room, same grade, same red lamp. The people are the 2D cel drawings (`cel_actors.py`), and
the only things that move on a face are the eyes and the mouth — the mouth is driven by the level
of the line, the eyes blink on their own clock.

    python3 film.py                      # whole film -> build/video.mp4
    python3 film.py --stills 4,20,52     # review frames into build/still-*.png
"""

import argparse
import bisect
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import cel_actors
import deva
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
SC = os.path.join(HERE, "scene")
BUILD = os.path.join(HERE, "build")
W, H = 1080, 1920
FPS = 24
M = 1.40

BN = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(n))


_mono = {}


def mono(size):
    if size not in _mono:
        import glob
        cand = glob.glob("/usr/share/fonts/**/DejaVuSansMono.ttf", recursive=True) + \
               glob.glob(os.path.join(HERE, "fonts", "*Mono*.ttf"))
        _mono[size] = ImageFont.truetype(cand[0], size) if cand else ImageFont.load_default()
    return _mono[size]


_plates = {}


def background(name, flip=False):
    key = (name, flip)
    if key not in _plates:
        im = Image.open(os.path.join(SC, "bg-%s.png" % name)).convert("RGB")
        want = 9 / 16
        if im.width / im.height > want:
            nw = int(im.height * want)
            im = im.crop(((im.width - nw) // 2, 0, (im.width - nw) // 2 + nw, im.height))
        else:
            nh = int(im.width / want)
            im = im.crop((0, (im.height - nh) // 2, im.width, (im.height - nh) // 2 + nh))
        im = im.resize((int(W * M), int(H * M)), Image.LANCZOS)
        _plates[key] = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return _plates[key]


def camera(shot, u):
    c0, c1 = shot["cam"]
    k = u * u * (3 - 2 * u)
    return (c0[0] + (c1[0] - c0[0]) * k,
            c0[1] + (c1[1] - c0[1]) * k,
            c0[2] + (c1[2] - c0[2]) * k)


def view(shot, u):
    plate = background(shot["bg"], shot.get("flip", False))
    pw, ph = plate.size
    cx, cy, z = camera(shot, min(u, 1.0))
    z = max(1.0, z)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    im = plate.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    return im


# --------------------------------------------------------------------------- the cast
def A(who, x, head, h, seed=0.0, voice=None):
    """x, head and h are fractions of the frame — a drawing is placed, not posed.

    `voice` is the line this figure is mouthing when it is not their own — the tape is in
    Rahmat's voice, and the man standing there is RJ, so RJ's lips run b12 and b14.
    """
    return dict(who=who, x=x, head=head, h=h, seed=seed, voice=voice)


def blink_at(a, t):
    """One blink every three and a half seconds or so, four frames long."""
    seed = a.get("seed", 0.0)
    period = 3.3 + (seed * 7.0) % 0.9
    u = (t + seed * 5.0) % period
    if u < 0.17:
        return math.sin(u / 0.17 * math.pi) ** 0.65
    return 0.0


def mouth_at(beat, t):
    env = beat.get("env") or []
    if not env:
        return None
    i = int((t - beat["at"]) * FPS)
    if i < 0 or i >= len(env):
        return 0.0
    return env[i]


def foreground(im, plate, band, soft=110):
    """Put the plate's near edge back over the actor's legs — standing behind a desk, not on it."""
    if not band:
        return
    y0 = int(H * (1.0 - band))
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, y0 + soft, W, H], fill=255)
    for i in range(soft):
        d.line([(0, y0 + i), (W, y0 + i)], fill=int(255 * (i / float(soft))))
    lay = plate.convert("RGBA")
    lay.putalpha(m)
    im.alpha_composite(lay)


def draw_actors(im, shot, beat, t, u):
    """Place the cast, and give each of them only the movement this film allows.

    A drawing is a cutout, so the movement is a weight shift and a breath, not a pose change: the
    body rocks about its feet by a degree or less, lifts a pixel on the stressed syllables, and
    the face does the rest. Shots that need a gesture ask for one — `tilt`, `tremor`, `lean`.
    """
    for a in shot.get("actors", []):
        hh = a["h"] * H
        head = a["head"] * H
        seed = a.get("seed", 0.0)
        speaking = (a.get("voice") or a["who"]) == beat.get("who")
        mouth = mouth_at(beat, t) if speaking else 0.0
        mouth_val = mouth or 0.0

        tilt = 0.0
        if shot.get("tilt"):
            t0, t1 = shot["tilt"]
            tilt = t0 + (t1 - t0) * min(1.0, max(0.0, u))
        tilt += 0.30 * math.sin(t * 0.55 + seed * 6.0)          # the weight, breathing
        bob = -hh * 0.0022 * mouth_val                          # the head dipping on a syllable
        bob += hh * 0.0011 * math.sin(t * 1.9 + seed * 4.0)
        sway = hh * 0.0013 * math.sin(t * 0.62 + seed * 5.0)
        if shot.get("tremor"):
            sway += hh * 0.0014 * math.sin(t * 12.0 + seed)

        cel_actors.paste(im, a["who"], a["x"] * W + shot.get("lean", 0.0) * W * u, head + hh, hh,
                         blink=blink_at(a, t) if hh > 800 else 0.0, mouth=mouth,
                         tilt=tilt, bob=bob, sway=sway)


# --------------------------------------------------------------------------- the grade
def cine(im, t, strength=1.0):
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], dtype=np.float32)).sum(axis=2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.4, 0, 1)
    high = np.clip((lum - 0.45) * 2.0, 0, 1)
    a = a * (1.0 - 0.14) + 0.14 * np.array([0.06, 0.10, 0.12], dtype=np.float32)
    a[..., 2] += 0.050 * shadow[..., 0]
    a[..., 1] += 0.028 * shadow[..., 0]
    a[..., 0] += 0.035 * high[..., 0]
    a = (a - 0.5) * 1.06 + 0.5
    rng = np.random.default_rng(int(t * 24) + 3)
    a += rng.normal(0, 0.020 * strength, (H, W, 1))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    a *= (1.0 - 0.42 * np.clip(r - 0.40, 0, 2))[..., None]
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


def reception(im, t, amt=1.0):
    """A tape that is not quite tracking: torn lines and snow, in bands."""
    a = np.asarray(im.convert("RGB")).astype(np.float32).copy()
    rng = np.random.default_rng(int(t * 1000) % 99991)
    for _ in range(int(7 * amt)):
        y = int(rng.integers(0, H - 40))
        hh = int(rng.integers(3, 26))
        dx = int(rng.integers(-40, 40) * amt)
        a[y:y + hh] = np.roll(a[y:y + hh], dx, axis=1)
    a += rng.normal(0, 0.05 * amt, (H, W, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def stamp_layer(onair, t_local):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    on = (int(t_local * 1.6) % 2 == 0)
    r = 15
    d.ellipse([54, 58, 54 + 2 * r, 58 + 2 * r],
              fill=(228, 46, 42, 255) if on else (120, 30, 28, 255))
    d.text((54 + 2 * r + 16, 48), "ON AIR", font=mono(38), fill=(238, 238, 232, 240))
    d.text((54, 108), "%s AM" % onair, font=mono(30), fill=(214, 208, 200, 220))
    d.text((54, H - 92), "103.3 FM", font=mono(26), fill=(186, 196, 194, 170))
    deva.draw_text(lay, (W - 54, H - 96), L.SHOW, 22, 500, (182, 192, 190), anchor="rm")
    return lay


def add_stamp(im, onair, t_local):
    out = im.convert("RGBA")
    out.alpha_composite(stamp_layer(onair, t_local))
    return out.convert("RGB")


def title_card(alpha):
    im = Image.new("RGB", (W, H), (5, 7, 9))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    deva.draw_text(lay, (W // 2, 820), " পার্ট ২ · আর্কাইভ", 30, 500, (150, 166, 168))
    deva.draw_text(lay, (W // 2, 900), L.TITLE, 62, 700, (226, 232, 230))
    deva.draw_text(lay, (W // 2, 986), L.SUBTITLE, 28, 400, (168, 96, 90))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    im = im.convert("RGBA")
    im.alpha_composite(lay)
    return im.convert("RGB")


def end_card():
    im = Image.new("RGBA", (W, H), (5, 7, 9, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([26, 26, W - 26, H - 26], outline=(70, 24, 24, 255), width=3)
    d.ellipse([64, 72, 94, 102], fill=(228, 46, 42, 255))
    d.text((106, 62), "ON AIR", font=mono(34), fill=(232, 66, 58))
    d.text((64, 116), "02:13 AM  ·  FM 103.3", font=mono(26), fill=(150, 76, 70))
    deva.draw_text(im, (W // 2, 600), L.END_CARD, 54, 700, (240, 78, 66))
    deva.draw_text(im, (W // 2, 706), L.END_CARD2, 34, 500, (196, 206, 204))
    deva.draw_text(im, (W // 2, 830), L.TITLE, 52, 700, (226, 234, 232))
    deva.draw_text(im, (W // 2, 896), L.SUBTITLE + " · ৩ পার্টে", 26, 400, (140, 158, 158))
    deva.draw_text(im, (W // 2, 1180), "টেপটা পুরো শুনুন…", 30, 500, (222, 92, 80))
    deva.draw_text(im, (W // 2, 1300), "যে রেডিওতে ব্যাটারি নেই,", 26, 400, (172, 184, 182))
    deva.draw_text(im, (W // 2, 1348), "সে রেডিও কার নাম মুছে ফেলে?", 26, 400, (172, 184, 182))
    deva.draw_text(im, (W // 2, 1580), "পরের পর্বের জন্য ফলো করুন", 24, 500, (200, 76, 66))
    return im


# --------------------------------------------------------------------------- the shots
SHOTS = {
    # 1 · the hook
    "s01": dict(bg="studio-wide", cam=((0.50, 0.54, 1.02), (0.52, 0.50, 1.16))),
    "s02": dict(bg="studio-wide", cam=((0.46, 0.46, 1.30), (0.46, 0.47, 1.40)), fg=0.42,
                actors=[A("rj", 0.48, 0.30, 0.52, seed=0.11)]),
    "s03": dict(bg="console", cam=((0.50, 0.52, 1.02), (0.52, 0.50, 1.18))),

    # 2 · the number that was cut off
    "s04": dict(bg="studio-wide", cam=((0.45, 0.42, 1.52), (0.44, 0.43, 1.62)), fg=0.42,
                actors=[A("rj", 0.47, 0.26, 0.60, seed=0.11)]),
    "s05": dict(bg="console", cam=((0.48, 0.50, 1.26), (0.46, 0.52, 1.42))),
    "s06": dict(bg="radio-dial", cam=((0.50, 0.50, 1.04), (0.53, 0.52, 1.20))),
    "s07": dict(bg="clock", cam=((0.50, 0.46, 1.10), (0.52, 0.48, 1.24))),
    "s08": dict(bg="studio-wide", cam=((0.46, 0.40, 1.58), (0.45, 0.41, 1.70)), fg=0.42,
                actors=[A("rj", 0.45, 0.22, 0.66, seed=0.11)]),
    "s09": dict(bg="console", cam=((0.52, 0.54, 1.16), (0.50, 0.52, 1.30))),

    # 3 · the corridor, and the peon
    "s10": dict(bg="corridor", cam=((0.50, 0.50, 1.02), (0.52, 0.52, 1.16))),
    "s11": dict(bg="corridor", cam=((0.48, 0.52, 1.12), (0.48, 0.50, 1.26)),
                actors=[A("jalil", 0.52, 0.46, 0.40, seed=0.27)]),
    "s12": dict(bg="corridor", cam=((0.46, 0.44, 1.44), (0.46, 0.45, 1.56)),
                actors=[A("jalil", 0.46, 0.24, 0.62, seed=0.27)]),
    "s13": dict(bg="corridor", cam=((0.54, 0.44, 1.30), (0.56, 0.46, 1.42))),

    # 4 · the archive
    "s14": dict(bg="archive", cam=((0.50, 0.52, 1.02), (0.50, 0.50, 1.14))),
    "s15": dict(bg="archive", cam=((0.44, 0.48, 1.18), (0.46, 0.50, 1.30)),
                actors=[A("rj", 0.40, 0.40, 0.42, seed=0.11)]),
    "s16": dict(bg="tape", cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.22))),

    # 5 · the tape plays
    "s17": dict(bg="tape", cam=((0.48, 0.46, 1.24), (0.50, 0.44, 1.38))),
    "s18": dict(bg="archive", cam=((0.50, 0.46, 1.26), (0.51, 0.48, 1.38)),
                actors=[A("rj", 0.52, 0.30, 0.55, seed=0.11)]),
    "s19": dict(bg="tape", cam=((0.46, 0.50, 1.34), (0.48, 0.48, 1.48)), rx=0.35),
    "s20": dict(bg="archive", cam=((0.54, 0.54, 1.10), (0.52, 0.52, 1.22))),

    # 6 · the same words
    "s21": dict(bg="archive", cam=((0.48, 0.44, 1.40), (0.48, 0.45, 1.52)),
                actors=[A("rj", 0.48, 0.14, 0.80, seed=0.11)]),
    "s22": dict(bg="tape", cam=((0.52, 0.54, 1.18), (0.50, 0.52, 1.30))),
    "s23": dict(bg="archive", cam=((0.50, 0.52, 1.06), (0.52, 0.50, 1.18))),

    # 7 · the confession on tape
    "s24": dict(bg="tape", cam=((0.50, 0.48, 1.28), (0.52, 0.46, 1.42)), rx=0.5),
    "s25": dict(bg="archive", cam=((0.50, 0.46, 1.32), (0.50, 0.47, 1.44)),
                actors=[A("rj", 0.50, 0.20, 0.70, seed=0.11, voice="rahmat")]),

    # 8 · what the peon carried out
    "s26": dict(bg="corridor", cam=((0.46, 0.46, 1.36), (0.46, 0.47, 1.50)),
                actors=[A("jalil", 0.46, 0.22, 0.65, seed=0.27)]),
    "s27": dict(bg="corridor", cam=((0.50, 0.42, 1.56), (0.50, 0.43, 1.68)),
                actors=[A("jalil", 0.50, 0.12, 0.78, seed=0.27)]),

    # 9 · the whisper at the end of the tape
    "s28": dict(bg="archive", cam=((0.48, 0.42, 1.52), (0.48, 0.43, 1.64)),
                actors=[A("rj", 0.48, 0.16, 0.74, seed=0.11, voice="rahmat")]),
    "s29": dict(bg="tape", cam=((0.48, 0.46, 1.20), (0.50, 0.44, 1.34)), rx=0.7),

    # 10 · the radio in the corner
    "s30": dict(bg="studio-corner", cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.24))),
    "s31": dict(bg="radio-dial", cam=((0.50, 0.50, 1.14), (0.52, 0.48, 1.34)), rx=0.9),
}


def beat_at(t, beats):
    cur = beats[0]
    for b in beats:
        if t >= b["at"] - 0.25:
            cur = b
    return cur


def clock_ramp(t, beats, total):
    """02:05 when he starts, 02:13 on the line that ends the part."""
    first, last = beats[0], beats[-1]
    f = min(1.0, max(0.0, (t - first["at"]) / max(1.0, last["at"] - first["at"])))
    mins = 125.0 + 8.0 * f          # 02:05 → 02:13, minutes after midnight
    return "%02d:%02d" % (int(mins // 60) % 24, int(mins % 60))


def frame_at(t, tl):
    beats, shots = tl["beats"], tl["shots"]
    card_at, black_at = tl["card_at"], tl["black_at"]

    if t >= card_at:
        im = end_card().copy()
        a = min(1.0, (t - card_at) / 0.9)
        return Image.fromarray((np.asarray(im.convert("RGB")).astype(np.float32) * a)
                               .astype(np.uint8))
    if t >= black_at:
        return Image.new("RGB", (W, H), (3, 4, 5))

    b = beat_at(t, beats)
    onair = clock_ramp(t, beats, tl["total"])

    if t < shots[0]["t0"]:
        im = title_card(min(1.0, max(0.0, (t - 0.20) / 0.8)))
        return add_stamp(cine(im, t), onair, t - b["at"])

    i = max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1)
    s = shots[i]
    shot = SHOTS[s["id"]]
    dur = max(0.2, s["t1"] - s["t0"])
    u = min(1.0, (t - s["t0"]) / dur)

    plate = view(shot, u)
    im = plate.convert("RGBA")
    draw_actors(im, shot, b, t, u)
    foreground(im, plate, shot.get("fg", 0.0), shot.get("fg_soft", 110))
    im = im.convert("RGB")
    im = cine(im, t)
    if shot.get("rx"):
        im = reception(im, t, shot["rx"])
    return add_stamp(im, onair, t - b["at"])


def render(tl, out_path, crf=22, stills=None):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = int(round(tl["total"] * FPS))
    if stills:
        os.makedirs(BUILD, exist_ok=True)
        for sec in stills:
            f = int(round(float(sec) * FPS))
            frame_at(f / FPS, tl).save(os.path.join(BUILD, "still-%05.1f.png" % float(sec)))
            print("still %.1f s" % float(sec))
        return
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(total):
        proc.stdin.write(frame_at(f / FPS, tl).tobytes())
        if f % 240 == 0:
            print("  %d / %d frames (%.1f s)" % (f, total, f / FPS), flush=True)
    proc.stdin.close()
    proc.wait()
    print("wrote %s  (%.2f s, %d frames)" % (out_path, total / FPS, total))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", default="")
    ap.add_argument("--crf", type=int, default=22)
    ap.add_argument("--out", default=os.path.join(BUILD, "video.mp4"))
    a = ap.parse_args()
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    stills = [x for x in a.stills.split(",") if x.strip()] if a.stills else None
    render(tl, a.out, a.crf, stills)
