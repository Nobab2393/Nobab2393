"""render.py — put act one of শেষ শ্রোতা together.

    python render.py --stills    # contact sheet, no encode
    python render.py --audio     # rebuild the mix
    python render.py --video     # encode (writes output/shesh_srota_ep1.mp4)

Sync strategy, stated once: the picture is a pure function of `t`. There is no timeline
object to drift and no clip start to round, so a frame rendered now and the same frame
rendered in a year are identical. The audio is laid out from the same LINES table.

What moves: camera, the ON AIR lamp, entrances, the red crosses, the waveform, grain,
breathing, and the two bound figures' heads. What does not move: any mouth. See film.py.
"""

from __future__ import annotations

import argparse
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import audio as A  # noqa: E402
import sfilm as F  # noqa: E402
import shots as S  # noqa: E402
from script_ep1 import (BEAT_AT, CARD, LINES, POSTER, SILENCES, STAMPS,  # noqa: E402
                        TOTAL)

W, H, FPS = F.W, F.H, F.FPS
VO = os.path.join(HERE, "vo")
OUT = os.path.join(os.path.dirname(HERE), "output")

# where the ON AIR lamp actually sits inside plate_studio.png (measured, not guessed)
LAMP_UV = (0.545, 0.317)


def lamp_xy():
    return W * LAMP_UV[0], H * LAMP_UV[1]


# ---------------------------------------------------------------------------

def seated_studio(t):
    """The studio plate with two of the three already in their chairs, in plate space.

    The chairs in the plate are empty; these figures sit *behind* them, heads low, so the
    chair backs do the hiding. Because they are composited into the plate before the
    camera, the push moves them with their chairs and they can never float.
    """
    plate = F.bg_plate("plate_studio.png").convert("RGBA")
    for name, ux, uy, hgt, ph in (("tanvir", 0.205, 0.760, 330, 0.0),
                                  ("sohel", 0.800, 0.755, 320, 1.9)):
        fig = F.cut_chroma(name)
        s = hgt / fig.height
        im = fig.resize((int(fig.width * s), hgt), Image.LANCZOS)
        im = ImageEnhance.Brightness(im).enhance(0.13)
        im = ImageEnhance.Color(im).enhance(0.30)
        a = im.split()[3].point(lambda v: int(v * 0.95))
        im.putalpha(a)
        breathe = -int(np.sign(math.sin(t * 4.2 + ph)))
        plate.alpha_composite(im, (int(plate.width * ux - im.width / 2),
                                   int(plate.height * uy) - hgt + breathe))
    return plate.convert("RGB")


def viral_wave(img, u):
    """The viral clip as a waveform that scrolls. Evidence, not decoration."""
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    y0, h, n = int(H * 0.26), 230, 130
    rng = np.random.default_rng(4)
    amps = np.abs(rng.normal(0, 1, n + 60)) ** 1.5
    shift = u * 60
    for i in range(n):
        a = amps[int(i + shift) % len(amps)]
        x = int(W * 0.08 + i * (W * 0.84 / n))
        hh = int(min(1.0, a / 2.0) * h * 0.5)
        d.line([(x, y0 - hh), (x, y0 + hh)], fill=(186, 28, 36, 200), width=3)
    d.line([(int(W * 0.08), y0), (int(W * 0.92), y0)], fill=(120, 24, 28, 90), width=1)
    canvas = img.convert("RGBA")
    canvas.alpha_composite(lay)
    return canvas.convert("RGB")


def caption_for(t):
    for lid, bb, t0, txt, take in LINES:
        if take is None:
            continue
        dur = F.SPEECH.get(lid, 4.0)
        if t0 - 0.20 <= t < t0 + dur + 0.55:
            return txt
    return ""


def frame(t):
    fr = int(round(t * FPS))
    cap = caption_for(t)
    lamp = 0.0

    if t < BEAT_AT["b2"]:
        # the plate itself carries the two bound heads from 9.6 s, then is camerad once
        plate = seated_studio(t) if t >= 9.6 else F.bg_plate("plate_studio.png")
        img = S.b1_hook(t, fr, plate=plate)
        # the lamp stirs once at 8.8 s — the only flicker before the ending
        if 8.75 < t < 10.2:
            lamp = 0.55 * math.exp(-max(0.0, t - 8.75) * 3.4)

    elif t < BEAT_AT["b3"]:
        lt = t - BEAT_AT["b2"]
        img = S.b2_night(lt, fr)
        if 9.0 <= lt < 13.2:
            img = viral_wave(img, (lt - 9.0) / 4.2)

    elif t < BEAT_AT["b4"]:
        img = S.b3_hospital(t - BEAT_AT["b3"], fr)

    elif t < BEAT_AT["b5"]:
        img = S.b4_hold(t, fr)
        # the two seconds of nothing: the room dims out from under the line
        if t > 45.2:
            k = 1.0 - min(1.0, (t - 45.2) / 2.4)
            img = ImageEnhance.Brightness(img).enhance(0.35 + 0.65 * k)
        if t >= 47.0:
            img = S.b3_hospital(t - 47.0, fr)
            img = ImageEnhance.Color(img).enhance(0.5)

    elif t < BEAT_AT["card"]:
        # the three faces, each sliding up, each stamped
        idx, local, plate = None, 0.0, None
        for ts, i, nm, role in STAMPS:
            if t >= ts:
                idx, local, plate = i, t - ts, (nm, role)
        if idx is None:
            img = S.b2_night(t, fr)
            img = ImageEnhance.Brightness(img).enhance(0.6)
        else:
            name = ("tanvir", "sohel", "nusrat")[idx]
            img = S.stage_frame(name, local, fr)
            cross = max(0.0, min(1.0, (local - 0.55) / 0.18))
            img = S.name_plate(img.convert("RGBA"), int(W * 0.5), int(H * 0.775),
                               plate[0], plate[1], cross).convert("RGB")
    else:
        show = min(1.0, (t - BEAT_AT["card"]) / 0.45)
        img = F.title_card(CARD, POSTER, t - BEAT_AT["card"])
        img = ImageEnhance.Brightness(img).enhance(show)
        return F.grain(F.vignette(img, 0.4), fr)

    if lamp > 0:
        lx, ly = lamp_xy()
        img = S.lamp_burst(img, lx, ly, lamp)

    img = F.draw_caption(img, cap)

    if t < 1.15:
        img = img.convert("RGBA")
        img = F.stamp(img, "শেষ শ্রোতা", 76, 250, (238, 232, 224))
        img = F.stamp(img, "পর্ব ১", 38, 320, (176, 26, 34))
        img = img.convert("RGB")

    return F.grain(F.vignette(img, 0.52), fr)


# ---------------------------------------------------------------------------

def build_audio():
    plan = [(t0, os.path.join(VO, take)) for lid, bb, t0, txt, take in LINES if take]
    fx, beats = [], []
    for k in range(16):                      # monitor beeps, one a second while we are there
        tt = 34.4 + k * 1.12
        if 34.4 <= tt < 51.2:
            fx.append((tt, "beep"))
    # three slow claps under the three stamps — the room reacting before he does
    for ts, *_ in STAMPS:
        fx.append((ts + 0.06, "boom"))      # the stamp lands on a sub, not a tick
        fx.append((ts + 0.55, "clap"))
        fx.append((ts + 0.92, "clap"))
    fx.append((BEAT_AT["card"], "boom"))
    fx.append((BEAT_AT["card"] - 0.55, "riser"))
    fx.append((1.0, "fb"))
    fx.append((9.0, "fb"))
    # a heartbeat under Mim, and again under the two silent seconds
    beats = [35.4, 36.6, 37.8, 39.4, 40.6, 41.8, 43.0, 45.4, 46.2]
    p = os.path.join(HERE, "shesh_ep1_mix.mp3")
    A.build(p, TOTAL, plan, silences=SILENCES, voice_gain=1.05, mix_gain=0.72,
            beats=beats, fx=fx, fade_out=1.0)
    print("audio ->", p)
    return p


def render_video(audio_path):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(OUT, exist_ok=True)
    dest = os.path.join(OUT, "shesh_srota_ep1.mp4")
    n = int(TOTAL * FPS)
    cmd = [ff, "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", audio_path,
           "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", dest]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        proc.stdin.write(np.asarray(frame(i / FPS), dtype=np.uint8).tobytes())
        if i % 400 == 0:
            print(f"  {i}/{n}", flush=True)
    proc.stdin.close()
    proc.wait()
    print("done ->", dest)
    return dest


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", action="store_true")
    ap.add_argument("--audio", action="store_true")
    ap.add_argument("--video", action="store_true")
    a = ap.parse_args()
    if a.stills:
        ts = [0.5, 5, 8.85, 9.9, 20, 24, 30, 36, 40, 44, 48, 52,
              57.3, 58.2, 60.1, 61.0, 62.9, 65.0, 67.0, 68.4]
        tiles = [frame(t).resize((190, 338)) for t in ts]
        cols = 7
        rows = (len(tiles) + cols - 1) // cols
        sh = Image.new("RGB", (cols * 190, rows * 338), (10, 10, 10))
        for i, im in enumerate(tiles):
            sh.paste(im, ((i % cols) * 190, (i // cols) * 338))
        p = os.path.join(os.path.dirname(HERE), "build", "_shesh_sheet.png")
        sh.save(p)
        print("sheet ->", p)
        return
    p = build_audio() if (a.audio or a.video) else None
    if a.video:
        render_video(p)


if __name__ == "__main__":
    main()
