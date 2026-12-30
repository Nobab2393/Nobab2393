#!/usr/bin/env python3
"""মর্গের লিফটে ৩ নম্বর যাত্রী — Skia ক্যানভাস ফ্রেম → সিনেমাটিক পোস্ট → 24fps MP4 (+VO mux)।"""
import io
import json
import os
import struct
import subprocess
import sys
import time

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
W, H = 1080, 1920
TL = json.load(open(os.path.join(ROOT, "src", "lib", "timeline.json")))
TOTAL = float(TL["total"])

GRAIN = [np.random.default_rng(400 + k).normal(0.0, 4.5, (H, W, 1)).astype(np.int16) for k in range(4)]
_VIG = None


def vignette():
    global _VIG
    if _VIG is None:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt(((xx - W / 2) / (W * 0.80)) ** 2 + ((yy - H * 0.47) / (H * 0.78)) ** 2)
        a = np.clip((r - 0.50) / 0.95, 0, 1) ** 1.45 * 236
        _VIG = Image.fromarray(np.dstack([np.zeros_like(a), np.zeros_like(a),
                                          np.zeros_like(a), a]).astype(np.uint8), "RGBA")
    return _VIG


def post_fx(im: Image.Image, t: float) -> Image.Image:
    im.alpha_composite(vignette())
    arr = np.asarray(im.convert("RGB"), dtype=np.int16)
    arr = arr + GRAIN[int(t / 3.0) % 4]
    arr[..., 0] -= 4   # ঠান্ডা হরর গ্রেড
    arr[..., 2] += 4
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")


def main():
    fps = int(TL.get("fps", 24))
    out = os.path.join(ROOT, "build", "morgue-lift.mp4")
    stills = None
    t_from, t_to = 0.0, TOTAL
    audio = None
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--fps":
            fps = int(args[i + 1])
        elif a == "--out":
            out = args[i + 1]
        elif a == "--stills":
            stills = args[i + 1]
        elif a == "--from":
            t_from = float(args[i + 1])
        elif a == "--to":
            t_to = float(args[i + 1])
        elif a == "--audio":
            audio = args[i + 1]
    os.makedirs(os.path.dirname(out), exist_ok=True)

    if stills:
        os.makedirs(os.path.join(ROOT, "build", "stills"), exist_ok=True)
        for ts in stills.split(","):
            t = float(ts)
            png = subprocess.run(["node", os.path.join(HERE, "stills.cjs"), str(t)],
                                 capture_output=True, cwd=ROOT).stdout
            im = post_fx(Image.open(io.BytesIO(png)).convert("RGBA"), t)
            im.convert("RGB").save(os.path.join(ROOT, "build", "stills", "s%07.2f.png" % t))
            print("still", t)
        return

    n = int(round((t_to - t_from) * fps))
    print("frames", n, "fps", fps, "dur %.2f" % (t_to - t_from), flush=True)
    ff = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                        capture_output=True, text=True).stdout.strip()
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", "%dx%d" % (W, H), "-r", str(fps), "-i", "-",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
                           stdin=subprocess.PIPE)
    node = subprocess.Popen(["node", os.path.join(HERE, "frames.cjs"), "--fps", str(fps),
                             "--from", str(t_from), "--to", str(t_to)],
                            stdout=subprocess.PIPE, cwd=ROOT)
    t0 = time.time()
    for i in range(n):
        head = node.stdout.read(4)
        if len(head) < 4:
            raise SystemExit("frame stream ended at %d" % i)
        size = struct.unpack(">I", head)[0]
        rgb = node.stdout.read(size)
        im = Image.frombytes("RGB", (W, H), rgb)
        im = post_fx(im.convert("RGBA"), t_from + i / fps)
        enc.stdin.write(im.convert("RGB").tobytes())
        if i % 120 == 0 and i > 0:
            el = max(time.time() - t0, 1e-6)
            print("  %d/%d  %.1f fps  eta %.1f min" % (i, n, i / el, (n - i) / (i / el) / 60), flush=True)
    enc.stdin.close()
    enc.wait()
    try:
        node.wait(timeout=20)
    except subprocess.TimeoutExpired:
        node.kill()
    print("done", out, "%.2f MB" % (os.path.getsize(out) / 1e6), flush=True)

    if audio:
        final = os.path.join(ROOT, "build", "morgue-lift-final.mp4")
        fade = "fade=t=in:st=0:d=0.4,fade=t=out:st=%.2f:d=0.9" % (TOTAL - 0.9)
        subprocess.run([ff, "-y", "-v", "error", "-i", out, "-i", audio,
                        "-vf", fade, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ac", "2",
                        "-ar", "48000", "-shortest", "-movflags", "+faststart", final], check=True)
        print("final", final, "%.2f MB" % (os.path.getsize(final) / 1e6), flush=True)


if __name__ == "__main__":
    main()
