#!/usr/bin/env python3
"""লোহার কলার — SSR(SVG) → sharp রাস্টার → CSS-পোস্ট (grain/scan/vig/filter) → H.264."""
import json
import math
import os
import struct
import subprocess
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "src"))
W, H, FPS, DUR = 1080, 1920, 24, 45.0

# ---------- CSS পোস্ট ফ্যাক্স ----------
yy, xx = np.mgrid[0:H, 0:W]
_r = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.5) / (H * 0.62)) ** 2)
_v = np.clip((_r - 0.45) / 0.55, 0, 1) ** 1.2
VIG = (1 - 0.75 * _v)[..., None].astype(np.float32)

SCAN = np.ones((H, 1, 1), np.float32)
for y in range(H):
    if y % 3 == 2:
        SCAN[y] = 0.88

RNG = np.random.default_rng(7)
GRAIN = []
for k in range(5):
    n = RNG.random((H + 200, W + 200)).astype(np.float32)
    GRAIN.append(n)


def srgb_to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def post(arr, t, gas):
    """arr uint8 (H,W,3) → uint8, CSS grain→scan→vig→filter(contrast/saturate/hue-rotate)."""
    f = arr.astype(np.float32) / 255.0

    # grain: opacity .14, mix-blend-mode overlay, 0.35s steps(5) translate
    k = int(t / 0.35 * 5) % 5
    ox = int(40 + (k * 137) % 160)
    oy = int(30 + (k * 91) % 170)
    g = GRAIN[k][oy:oy + H, ox:ox + W][..., None]
    g = np.repeat(g, 3, axis=2)
    ov = np.where(f < 0.5, 2 * f * g, 1 - 2 * (1 - f) * (1 - g))
    f = f * 0.86 + ov * 0.14

    # scanlines (multiply)
    f = f * SCAN

    # vignette
    f = f * VIG

    # CSS filter chain
    freeze = 36 <= t < 37
    if freeze:
        lum = f[..., 0] * 0.2126 + f[..., 1] * 0.7152 + f[..., 2] * 0.0722
        f = np.repeat(lum[..., None], 3, axis=2)
        f = (f - 0.5) * 1.4 + 0.5
        f = f * 1.05
    else:
        f = (f - 0.5) * 1.08 + 0.5                      # contrast(1.08)
        lum = f[..., 0] * 0.2126 + f[..., 1] * 0.7152 + f[..., 2] * 0.0722
        f = lum[..., None] + (f - lum[..., None]) * 1.12  # saturate(1.12)
        if gas:                                          # hue-rotate(-6deg)
            a = math.radians(-6)
            c, s = math.cos(a), math.sin(a)
            m = np.array([[0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
                          [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283],
                          [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]],
                         dtype=np.float32)
            f = f @ m.T
    return (np.clip(f, 0, 1) * 255).astype(np.uint8)


def read_exact(fh, n):
    b = b""
    while len(b) < n:
        c = fh.read(n - len(b))
        if not c:
            raise EOFError
        b += c
    return b


def main():
    out = os.path.join(ROOT, "build", "lohar-collar.mp4")
    for i, a in enumerate(sys.argv[1:]):
        if a == "--out":
            out = sys.argv[i + 2]
    os.makedirs(os.path.dirname(out), exist_ok=True)
    ff = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                        capture_output=True, text=True).stdout.strip()
    node = subprocess.Popen(["node", os.path.join(ROOT, "src", "worker.mjs")],
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0, cwd=ROOT)
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
                           stdin=subprocess.PIPE)
    n = int(round(DUR * FPS))
    t0 = time.time()
    try:
        for i in range(n):
            t = i / FPS
            node.stdin.write(("%.4f\n" % t).encode())
            node.stdin.flush()
            ln, gas = struct.unpack(">II", read_exact(node.stdout, 8))
            buf = read_exact(node.stdout, ln)
            arr = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            enc.stdin.write(post(arr, t, bool(gas)).tobytes())
            if i % 120 == 0 and i:
                el = time.time() - t0
                print("  %d/%d %.2f fps eta %.1f min" % (i, n, i / el, (n - i) / (i / el) / 60), flush=True)
    finally:
        node.stdin.close()
        enc.stdin.close()
        node.wait()
        enc.wait()
    print("done", out, "%.2f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    main()
