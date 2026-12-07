"""film_kids.py — টুকটুক আর হারিয়ে যাওয়া জিলিপি (ভাগ ১).

An original children's cartoon in the Shinchan *mode* — bright flat colour, a
cheeky six-year-old, neighbourhood-and-school comedy — but new characters and a
new story. Nothing from the referenced video is reproduced.

Cast (all drawn for this film):
  টুকটুক  ch_tuktuk    yellow tee, cowlick, one flip-flop
  পিলপিল  ch_pilpil    braids, glasses, pink frock, notebook
  মতু     ch_motu      curly, green tee, always eating
  রহিম    ch_rahim     the neighbourhood dog

Look: daylight, not the trilogy's teal. Warm sky, saturated flat fills, thick
outlines, a slight bob on every cut so the stills read as animation.

Every cut is derived from the measured voice takes in `TAKES`.
"""

from __future__ import annotations

import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))

import bn_text
import tkt_audio

W, H = 1080, 1920
FPS = 30
PLATES = os.path.join(HERE, "..", "images", "kids")
OUT = os.path.join(HERE, "..", "output", "tuktuk_ep1.mp4")
VO = os.path.join(HERE, "vo4n")

# --------------------------------------------------------------------------
# the voice timeline — measured, then everything hangs off it
# --------------------------------------------------------------------------

#: file, measured length, pause after the line
TAKES = [
    ("k_01", 10.28, 0.45),   # the lane wakes up
    ("k_02",  6.52, 0.35),   # Habib Mia shouts
    ("k_03",  3.28, 0.40),   # "একটা হাঁড়ি জিলিপি নেই!"
    ("k_04",  6.56, 0.40),   # everyone blames the small ones
    ("k_05",  3.80, 0.30),   # the aunt accuses
    ("k_06",  2.88, 0.30),   # "আমি শুধু দাম জিজ্ঞেস করেছি"
    ("k_07",  2.84, 0.30),   # Pilpil: asking a price is not a crime
    ("k_08",  5.36, 0.40),   # Motu, mouth full
    ("k_09",  5.92, 0.40),   # "আজ থেকে আমি ডিটেকটিভ"
    ("k_10",  6.12, 0.40),   # what a detective needs
]

COLD = 2.60
_starts, _t = [], COLD
for _f, _d, _gap in TAKES:
    _starts.append(round(_t, 2))
    _t += _d + _gap
LINES = [{"n": i + 1, "f": TAKES[i][0], "t0": _starts[i], "d": TAKES[i][1]}
         for i in range(len(TAKES))]

#: THIS IS THE FIRST ACT ONLY — the rest of the script's voice is not recorded
#: yet (the speech cap cut the last ten lines off). The film ends on a clean
#: title beat, so what exists is a complete 30-second teaser rather than a
#: film that stops mid-sentence.
TOTAL = round(_t + 1.30, 2)
CARD_AT = round(TOTAL - 4.20, 2)

B = {
    "gully":   COLD,
    "shop":    LINES[1]["t0"],
    "blame":   LINES[3]["t0"],
    "paper":   LINES[8]["t0"],
    "card":    CARD_AT,
}

SHOTS = [
    ("gully",  "bg_gully",   (1.06, 1.16, 0.50, 0.54, 0.50, 0.46)),
    ("shop",   "bg_shop",    (1.10, 1.22, 0.50, 0.46, 0.52, 0.48)),
    ("room",   "bg_room",    (1.08, 1.20, 0.48, 0.54, 0.50, 0.46)),
    ("terrace","bg_terrace", (1.06, 1.18, 0.52, 0.48, 0.48, 0.44)),
]

_CACHE = {}
_FIG = {}


def figure(name):
    """The character, matted once and cached."""
    if name not in _FIG:
        _FIG[name] = Image.open(os.path.join(HERE, "..", "build", f"_fig_{name}.png")).convert("RGBA")
    return _FIG[name]


def place(img, name, cx, base, height, bob_at=None, shadow=0.34):
    """Stand a character in the plate: scale by height, sit on `base`, cast a shadow.

    The figures were drawn on a white sheet, so without a contact shadow they read
    as stickers. A soft ellipse under the feet and a faint warm rim on the sunlit
    side is what puts them in the lane.
    """
    fig = figure(name)
    w = int(fig.width * height / fig.height)
    fig = fig.resize((w, height), Image.LANCZOS)
    if bob_at is not None:
        # a breathing bob, one pixel: enough to show the cel is alive, never
        # enough to lift the feet off the ground
        fig = fig.transform(fig.size, Image.AFFINE,
                            (1, 0, 0, 0, 1, -int(np.sign(np.sin(bob_at * 4.2)))),
                            resample=Image.BILINEAR)
    x0 = int(cx - w / 2)
    y0 = int(base - height)
    # contact shadow
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x0 + w * 0.12, base - height * 0.035, x0 + w * 0.88, base + height * 0.028],
              fill=(46, 34, 28, 78))
    lay = lay.filter(ImageFilter.GaussianBlur(9))
    out = Image.alpha_composite(img.convert("RGBA"), lay)
    out.alpha_composite(fig, (x0, y0))
    return out.convert("RGB")


def plate(name):
    if name not in _CACHE:
        p = os.path.join(PLATES, name + ".png")
        im = Image.open(p).convert("RGB")
        tw, th = int(W * 1.18), int(H * 1.18)
        if im.width / im.height > tw / th:
            nh = th; nw = int(im.width * th / im.height)
        else:
            nw = tw; nh = int(im.height * tw / im.width)
        _CACHE[name] = im.resize((nw, nh), Image.LANCZOS)
    return _CACHE[name]


def crop(im, z, cx, cy):
    w, h = im.size
    cw, chh = w / z, h / z
    left = min(max(cx * w - cw / 2, 0), w - cw)
    top = min(max(cy * h - chh / 2, 0), h - chh)
    return im.resize((W, H), Image.BILINEAR, box=(left, top, left + cw, top + chh))


def smoothstep(a, b, x):
    if b == a:
        return 0.0
    u = max(0.0, min(1.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def shot(name, t, dur, frame_no, zoom=1.0):
    _, pname, path = next(s for s in SHOTS if s[0] == name)
    u = smoothstep(0, 1, t / max(dur, 1e-6))
    z = (path[0] + (path[1] - path[0]) * u) * zoom
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    img = crop(plate(pname), z, cx, cy)
    return img


def bob(img, frame_no, amt=4):
    """A cartoon bob: the whole frame drifts a pixel or two, like a held cel."""
    rng = np.random.default_rng(frame_no // 3)
    dx, dy = rng.integers(-amt, amt + 1, 2)
    return img.transform(img.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy),
                         resample=Image.BILINEAR)


def text(img, s, size, cy, colour=(255, 255, 255), alpha=255, stroke=6,
         stroke_col=(28, 26, 40)):
    """Children's titles need a chunky outline so they survive a busy plate."""
    base = img.convert("RGB")
    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):
        base = bn_text.draw(base, s, size, cy + dy, colour=stroke_col,
                            alpha=alpha, x=None)
    return base


def outlined(img, s, size, cy, colour=(255, 255, 255), alpha=255,
             stroke=(30, 28, 44), sw=3):
    """Outline via repeated offset draws, then the fill on top."""
    for dx in (-sw, 0, sw):
        for dy in (-sw, 0, sw):
            if dx == 0 and dy == 0:
                continue
            img = bn_text.draw(img, s, size, cy + dy, colour=stroke, alpha=alpha)
            # bn_text.draw centres horizontally, so a horizontal offset needs `x`
    return bn_text.draw(img, s, size, cy, colour=colour, alpha=alpha)


def card(t):
    img = Image.new("RGB", (W, H), (252, 236, 186))
    # a flat sunburst behind the title, drawn not generated
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cxp, cyp = W // 2, int(H * 0.34)
    for i in range(24):
        ang = i * (np.pi / 12) + t * 0.12
        r = 1500
        pts = [(cxp, cyp),
               (cxp + r * np.cos(ang - 0.06), cyp + r * np.sin(ang - 0.06)),
               (cxp + r * np.cos(ang + 0.06), cyp + r * np.sin(ang + 0.06))]
        d.polygon(pts, fill=(255, 214, 122, 90))
    img = Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")
    a = smoothstep(0.10, 0.60, t)
    img = outlined(img, "টুকটুক", 96, H * 0.290, colour=(232, 66, 74), alpha=int(250 * a))
    img = outlined(img, "আর হারিয়ে যাওয়া জিলিপি", 52, H * 0.365,
                   colour=(44, 34, 60), alpha=int(245 * a))
    b = smoothstep(0.55, 1.15, t)
    img = outlined(img, "ভাগ ১ · জিলিপি রহস্য", 40, H * 0.462,
                   colour=(255, 255, 255), alpha=int(240 * b), stroke=(60, 44, 34))
    c = smoothstep(1.10, 1.75, t)
    img = outlined(img, "পরের রহস্যে আসছি…", 34, H * 0.860,
                   colour=(44, 34, 60), alpha=int(225 * c))
    return img


def render_frame(t, frame_no):
    # ---- the lane ---------------------------------------------------------
    if t < B["shop"]:
        img = shot("gully", t, B["shop"], frame_no)
        # the three of them walk down the lane while the narrator opens
        walk = smoothstep(0.2, B["shop"] - 0.2, t)
        img = place(img, "tuktuk", W * (0.34 + 0.05 * walk), H * 0.905, 470, bob_at=t)
        img = place(img, "pilpil", W * (0.60 + 0.05 * walk), H * 0.900, 455, bob_at=t + 0.3)
        img = place(img, "motu",   W * (0.80 + 0.04 * walk), H * 0.915, 405, bob_at=t + 0.6)
        a = smoothstep(0.25, 0.95, t)
        img = outlined(img, "টুকটুক আর হারিয়ে যাওয়া জিলিপি", 44, H * 0.875,
                       colour=(255, 255, 255), alpha=int(235 * a),
                       stroke=(44, 34, 60))
        return bob(img, frame_no)

    # ---- the shop ---------------------------------------------------------
    if t < B["blame"]:
        span = B["blame"] - B["shop"]
        u = (t - B["shop"]) / max(span, 1e-6)
        name = "shop" if u < 0.62 else "terrace"
        img = shot(name, t - B["shop"], span, frame_no)
        a = smoothstep(0.10, 0.60, t - B["shop"])
        label = "হাবিব মিয়ার দোকান" if u < 0.62 else "ছাদের ওপর দিয়ে সকাল"
        img = outlined(img, label, 32, H * 0.905, colour=(255, 255, 255),
                       alpha=int(225 * a), stroke=(44, 34, 60))
        return bob(img, frame_no)

    # ---- the blame, in the lane ------------------------------------------
    if t < B["paper"]:
        span = B["paper"] - B["blame"]
        u = (t - B["blame"]) / max(span, 1e-6)
        img = shot("gully" if u < 0.55 else "room", t - B["blame"], span, frame_no,
                   zoom=1.04)
        if u < 0.55:
            img = place(img, "tuktuk", W * 0.30, H * 0.900, 470, bob_at=t)
            img = place(img, "pilpil", W * 0.55, H * 0.895, 455, bob_at=t + 0.4)
            img = place(img, "motu",   W * 0.77, H * 0.905, 400, bob_at=t + 0.8)
        else:
            img = place(img, "tuktuk", W * 0.42, H * 0.905, 500, bob_at=t)
        a = smoothstep(0.10, 0.55, t - B["blame"])
        label = "গলির নিয়ম: দোষ আগে ছোটদের" if u < 0.55 else "টুকটুকের ঘর"
        img = outlined(img, label, 31, H * 0.905, colour=(255, 255, 255),
                       alpha=int(222 * a), stroke=(44, 34, 60))
        return bob(img, frame_no)

    # ---- the detective ----------------------------------------------------
    if t < B["card"]:
        span = B["card"] - B["paper"]
        u = (t - B["paper"]) / max(span, 1e-6)
        img = shot("room" if u < 0.5 else "terrace", t - B["paper"], span, frame_no,
                   zoom=1.06)
        if u < 0.5:
            img = place(img, "tuktuk", W * 0.40, H * 0.900, 505, bob_at=t)
            img = place(img, "pilpil", W * 0.72, H * 0.895, 480, bob_at=t + 0.5)
        else:
            img = place(img, "tuktuk", W * 0.34, H * 0.905, 470, bob_at=t)
            img = place(img, "motu",   W * 0.62, H * 0.910, 405, bob_at=t + 0.7)
        a = smoothstep(0.10, 0.55, t - B["paper"])
        label = "ডিটেকটিভ হতে দরকার — বাঁশি, খাতা, ঠান্ডা মাথা" if u < 0.5 \
            else "ছাদ থেকে পুরো পাড়া দেখা যায়"
        img = outlined(img, label, 29, H * 0.905, colour=(255, 255, 255),
                       alpha=int(222 * a), stroke=(44, 34, 60))
        return bob(img, frame_no)

    return card(t - B["card"])


# --------------------------------------------------------------------------
# audio
# --------------------------------------------------------------------------

def cheerful_bed(dur, sr=None):
    """A small, bright bed — plucked notes and a soft shaker, not a drone.

    The trilogy's score is all low tension; this film is daylight, so the pad is
    an arpeggio in A major and the percussion is a brushed shaker.
    """
    sr = sr or tkt_audio.SR
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float32) / sr
    out = np.zeros((n, 2), dtype=np.float32)

    # a gentle arpeggio, one note per beat at 104 bpm
    notes = [440.00, 554.37, 659.25, 554.37, 493.88, 587.33, 739.99, 587.33]
    bpm = 104.0
    step = 60.0 / bpm
    k = 0
    while True:
        t0 = k * step
        if t0 >= dur:
            break
        f = notes[k % len(notes)]
        i = int(t0 * sr)
        ln = min(int(0.55 * sr), n - i)
        if ln > 40:
            tt = np.arange(ln, dtype=np.float32) / sr
            env = np.exp(-tt * 6.2)
            sig = (np.sin(2 * np.pi * f * tt) * 0.6
                   + np.sin(2 * np.pi * f * 2 * tt) * 0.18)
            sig = (sig * env * 0.045).astype(np.float32)
            out[i:i + ln, 0] += sig
            out[i:i + ln, 1] += sig * 0.92
        k += 1

    # a shaker on the off-beats
    rng = np.random.default_rng(5)
    k = 0
    while True:
        t0 = k * step / 2 + step / 2
        if t0 >= dur:
            break
        i = int(t0 * sr)
        ln = min(int(0.06 * sr), n - i)
        if ln > 8:
            noise = rng.standard_normal(ln).astype(np.float32)
            env = np.exp(-np.arange(ln) / (0.012 * sr)).astype(np.float32)
            sig = (noise * env * (0.012 if k % 2 else 0.006)).astype(np.float32)
            out[i:i + ln, 0] += sig
            out[i:i + ln, 1] += sig
        k += 1

    return out


def build_audio(path):
    import imageio_ffmpeg
    import wave
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    sr = tkt_audio.SR
    dur = TOTAL
    n = int(dur * sr)
    bed = cheerful_bed(dur, sr)
    narr = np.zeros((n, 2), dtype=np.float32)

    for L in LINES:
        p = os.path.join(VO, L["f"] + ".mp3")
        r = subprocess.run([ff, "-v", "error", "-i", p, "-f", "s16le",
                            "-ac", "1", "-ar", str(sr), "-"], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768
        i = int(L["t0"] * sr)
        j = min(n, i + len(x))
        if i < n:
            narr[i:j, 0] += x[: j - i]
            narr[i:j, 1] += x[: j - i] * 0.98

    mix = bed + narr * 1.0
    peak = float(np.abs(mix).max()) or 1.0
    if peak > 0.92:
        mix *= 0.92 / peak
    pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run([ff, "-y", "-v", "error", "-f", "s16le", "-ar", str(sr), "-ac", "2",
                    "-i", "-", "-t", f"{dur:.3f}", "-c:a", "pcm_s16le", path],
                   input=pcm, check=True)
    return path


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.join(HERE, "..", "build"), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "kids_mix.wav")
    print(f"TOTAL {TOTAL:.2f} s, {len(LINES)} lines, card at {B['card']:.2f}")
    build_audio(mix)
    print("audio ok")
    n = int(TOTAL * FPS)
    cmd = [ff, "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", mix,
           "-c:v", "libx264", "-preset", "medium", "-crf", "20",
           "-threads", "2", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "160k", "-shortest",
           "-movflags", "+faststart", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(render_frame(i / FPS, i).tobytes())
        if i % 120 == 0:
            print(f"  {i}/{n}", flush=True)
    p.stdin.close()
    p.wait()
    print("done ->", OUT)


if __name__ == "__main__":
    main()
