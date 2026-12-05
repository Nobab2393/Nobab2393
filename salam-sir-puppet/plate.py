"""plate — পেইন্ট করা কীফ্রেম থেকে সিনেম্যাটিক শট + ঠোঁট।

    python3 plate.py --demo      # build/talk-demo.mp4 (৬.৬ সে, শিকদারের সংলাপ)

Shot: প্লেট, ঐচ্ছিক 'টক' প্লেট (মুখ খোলা), ক্যামেরা পথ, সাবটাইটেল, বৃষ্টি, অডিও।
ঠোঁট: দুটো প্লেটের পার্থক্য থেকেই মাস্ক তৈরি হয়, তাই বাইরের কিছু বদলায় না;
কণ্ঠের খাম (RMS) থেকে মুখ খোলা/বন্ধ হয় — সত্যিকারের সিলেবল-তালে।
"""

import math
import os
import random
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "flat"))
from btext import B  # noqa: E402

W, H = 1080, 1920
BUILD = os.path.join(HERE, "build")


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


# ---------------------------------------------------------------- প্লেট
def load(path, w=1080, crop_bottom=0.0):
    im = Image.open(path).convert("RGB")
    if crop_bottom > 0:
        im = im.crop((0, 0, im.width, int(im.height * (1 - crop_bottom))))
    k = w / im.width
    return im.resize((w, int(im.height * k)), Image.LANCZOS)


def crop_frame(src, zoom, fx, fy, out=(W, H)):
    ow, oh = out
    cw, ch = ow / zoom, oh / zoom
    cx, cy = fx * src.width, fy * src.height
    x0 = min(max(cx - cw / 2, 0), max(0, src.width - cw))
    y0 = min(max(cy - ch / 2, 0), max(0, src.height - ch))
    return src.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((ow, oh), Image.LANCZOS)


def mouth_mask(a, b, grow=9):
    """দুটো প্লেটের পার্থক্য → নরম মাস্ক (মুখের এলাকা)।"""
    da = np.abs(np.asarray(a, np.int16) - np.asarray(b, np.int16)).max(-1)
    m = (da > 18).astype(np.uint8) * 255
    im = Image.fromarray(m, "L")
    im = im.filter(ImageFilter.MaxFilter(grow | 1)).filter(ImageFilter.GaussianBlur(grow * 0.7))
    return im


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def handheld(t, amp=1.0):
    return (math.sin(t * 1.7) * 0.55 + math.sin(t * 0.63 + 1.1) * 0.45) * amp


def rain(size, t, seed=0, n=190, alpha=30):
    Wp, Hp = size
    lay = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rnd = random.Random(seed)
    k = Wp / 1080
    for i in range(n):
        x = rnd.uniform(0, Wp)
        sp = rnd.uniform(1500, 3400)
        y = (rnd.uniform(0, Hp) + t * sp) % (Hp + 200) - 100
        ln = rnd.uniform(26, 100) * k
        a = int(alpha * rnd.uniform(0.35, 1.0) * (0.65 + 0.35 * math.sin(t * 3 + i)))
        d.line([(x, y), (x - ln * 0.10, y + ln)], fill=(206, 226, 244, max(0, a)),
               width=max(1, int(1.2 * k)))
    return lay.filter(ImageFilter.GaussianBlur(0.6))


def grade(im, lift=(0.012, 0.020, 0.036), gain=(1.06, 1.0, 0.95),
          gamma=1.07, sat=0.93, contrast=1.06):
    a = np.asarray(im).astype(np.float32) / 255.0
    a = a ** (1.0 / gamma)
    lum = a[..., 0] * 0.30 + a[..., 1] * 0.59 + a[..., 2] * 0.11
    a = lum[..., None] + (a - lum[..., None]) * sat
    a = (a - 0.5) * contrast + 0.5
    a = a * np.array(gain, np.float32) + np.array(lift, np.float32)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def grain(im, seed=1, amount=7):
    rnd = np.random.default_rng(seed)
    a = np.asarray(im).astype(np.int16)
    n = rnd.normal(0, amount, (im.height, im.width, 1)).astype(np.int16)
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def vignette(im, strength=0.42, soft=1.6):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx / w - 0.5) * 2) ** 2 + ((yy / h - 0.5) * 2) ** 2) / 1.414
    v = np.clip(1.0 - strength * np.clip(d, 0, 1) ** soft, 0, 1)
    a = np.asarray(im).astype(np.float32) * v[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------- অডিও
def env_from_audio(path, dur, fps=24, sr=24000):
    """কণ্ঠের খাম — প্রতি ফ্রেমে ০..১।"""
    ff = ffmpeg()
    raw = subprocess.run([ff, "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr),
                          "-f", "s16le", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
    n = int(dur * fps)
    out = np.zeros(n, np.float32)
    step = sr / fps
    for i in range(n):
        seg = a[int(i * step):int((i + 1) * step)]
        out[i] = float(np.sqrt((seg ** 2).mean())) if len(seg) else 0.0
    # স্বাভাবিক + হালকা স্মুথ
    pk = out.max() or 1.0
    out = np.clip(out / (pk * 0.65), 0, 1)
    k = np.array([0.25, 0.5, 0.25])
    out = np.convolve(out, k, mode="same")
    return out


# ---------------------------------------------------------------- লেখা
def subs(im, text, label="সালাম, স্যার", y=1620, size=46, alpha=1.0):
    if alpha <= 0.02:
        return
    s = B().image(text, size, (250, 246, 236, 255))
    x = (W - s.width) // 2
    scrim = Image.new("RGBA", (W, 340), (0, 0, 0, 0))
    dd = ImageDraw.Draw(scrim)
    for i in range(340):
        dd.line([(0, i), (W, i)], fill=(3, 4, 7, int(165 * alpha * (i / 340) ** 1.6)))
    im.alpha_composite(scrim, (0, H - 340))
    sh = B().image(text, size, (0, 0, 0, int(160 * alpha)))
    im.alpha_composite(sh, (x + 2, y + 3))
    if alpha < 1:
        s.putalpha(s.split()[-1].point(lambda v: int(v * alpha)))
    im.alpha_composite(s, (x, y))
    ImageDraw.Draw(im).rectangle([x - 26, y + 8, x - 22, y + s.height - 8],
                                 fill=(198, 56, 46, int(255 * alpha)))
    if label:
        lab = B().image(label, 22, (188, 178, 166, int(255 * alpha)))
        im.alpha_composite(lab, (x - 34, y - 36))


# ---------------------------------------------------------------- শট
class Shot:
    def __init__(self, plate, dur, cam=(1.0, 1.12, 0.5, 0.5, 0.30, 0.32), sub=None,
                 talk=None, audio=None, rain_amt=30, rain_seed=3, shake=0.10,
                 fade_in=0.0, fade_out=0.0, label="সালাম, স্যার"):
        self.plate, self.talk = plate, talk
        self.dur, self.cam, self.sub, self.audio = dur, cam, sub, audio or []
        self.rain_amt, self.rain_seed, self.shake = rain_amt, rain_seed, shake
        self.env = None
        self.fade_in, self.fade_out, self.label = fade_in, fade_out, label


def render_shot(shot, t_local, fps=24, out=(W, H), plates=None):
    u = t_local / shot.dur
    z0, z1, fx0, fx1, fy0, fy1 = shot.cam
    k = ease(u)
    zoom, fx, fy = z0 + (z1 - z0) * k, fx0 + (fx1 - fx0) * k, fy0 + (fy1 - fy0) * k
    zoom *= 1.0 + handheld(t_local, 0.0016 * shot.shake)
    im = crop_frame(plates[0], zoom, fx, fy, out)
    if shot.talk is not None and plates[1] is not None and shot.env is not None:
        f = int(t_local * fps)
        if f < len(shot.env) and shot.env[f] >= 0.22:
            talk_im = crop_frame(plates[1], zoom, fx, fy, out)
            m = crop_frame(plates[2].convert("RGB"), zoom, fx, fy, out).convert("L")
            m = m.point(lambda v: 255 if v > 96 else 0).filter(ImageFilter.GaussianBlur(2.0))
            im = Image.composite(talk_im, im, m)
    return im


def render(shots, path, fps=24, out_w=720, audio_track=None, music=None):
    ff = ffmpeg()
    out_h = int(out_w * H / W)
    vid = os.path.join(BUILD, "_raw.mp4")
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{out_w}x{out_h}", "-r", str(fps), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                            "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    total = int(sum(s.dur for s in shots) * fps)
    i = 0
    t_global = 0.0
    for shot in shots:
        src = load(shot.plate)
        plates = [src, None, None]
        if shot.talk:
            tk = load(shot.talk)
            # মাস্ক পূর্ণ ফ্রেমের স্কেলে বানানো
            m = mouth_mask(src, tk)
            plates = [src, tk, m]
        if shot.audio:
            env = np.zeros(int(shot.dur * fps) + 2, np.float32)
            for seg in shot.audio:
                e = env_from_audio(os.path.join(HERE, seg["file"]), shot.dur, fps)
                seg["_env"] = e
                env[:len(e)] = np.maximum(env[:len(e)], e[:len(env)])
            shot.env = env
        for f in range(int(shot.dur * fps)):
            tl = f / fps
            im = render_shot(shot, tl, fps, (W, H), (plates[0], plates[1],
                                                     plates[2] if plates[2] else None))
            im = im.convert("RGBA")
            if shot.rain_amt > 0:
                im.alpha_composite(rain((W, H), t_global, seed=shot.rain_seed,
                                        alpha=shot.rain_amt))
            if shot.sub:
                a0 = min(1.0, max(0.0, (tl - 0.30) / 0.45))
                a1 = min(1.0, max(0.0, (shot.dur - tl) / 0.35))
                subs(im, shot.sub, shot.label, alpha=min(a0, a1))
            im = im.convert("RGB")
            im = grade(im)
            im = vignette(im)
            im = grain(im, seed=i)
            if shot.fade_in > 0:
                k = min(1.0, tl / shot.fade_in)
                im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im, k)
            if shot.fade_out > 0:
                k = min(1.0, max(0.0, (shot.dur - tl) / shot.fade_out))
                im = Image.blend(Image.new("RGB", im.size, (0, 0, 0)), im, k)
            enc.stdin.write(im.resize((out_w, out_h), Image.LANCZOS).tobytes())
            i += 1
            t_global += 1.0 / fps
            if i % 24 == 0:
                print("  ", i, "/", total, flush=True)
    enc.stdin.close()
    enc.wait()
    out = path
    if audio_track:
        subprocess.run([ff, "-y", "-v", "error", "-i", vid, "-i", audio_track,
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
                        "-shortest", "-movflags", "+faststart", out], check=True)
    else:
        subprocess.run([ff, "-y", "-v", "error", "-i", vid, "-c", "copy",
                        "-movflags", "+faststart", out], check=True)
    print("→", out, os.path.getsize(out) // 1024, "KB")


# ---------------------------------------------------------------- ডেমো
def demo():
    """৬.৬ সে — শিকদারের সংলাপ, ঠোঁট নড়ছে।"""
    shot = Shot("build/probe-reveal.png", 6.6,
                cam=(1.06, 1.22, 0.55, 0.57, 0.30, 0.325),
                sub="“এই সইটা কবির হোসেনের নামে, কিন্তু হাতটা আমার।”",
                talk="build/probe-reveal-talk.png",
                audio=[dict(file="audio/sik_b.mp3")],
                rain_amt=26, rain_seed=11)
    render([shot], os.path.join(BUILD, "talk-demo.mp4"),
           audio_track=os.path.join(HERE, "audio", "sik_b.mp3"))


if __name__ == "__main__":
    if "--demo" in sys.argv:
        demo()
