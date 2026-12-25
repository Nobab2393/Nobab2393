#!/usr/bin/env python3
"""১৫ লাখ টাকার ছাগল কাণ্ড — canvas ফ্রেম (node) → H.264 1080×1920 @24fps."""
import os
import struct
import subprocess
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
W, H, DUR = 1080, 1920, 120.0
FPS = 24
CRF = "20"


def read_exact(fh, n):
    b = b""
    while len(b) < n:
        c = fh.read(n - len(b))
        if not c:
            raise EOFError
        b += c
    return b


def main():
    global FPS, CRF
    out = os.path.join(ROOT, "build", "goat-raw.mp4")
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--out":
            out = args[i + 1]
        elif a == "--fps":
            FPS = int(args[i + 1])
        elif a == "--crf":
            CRF = str(args[i + 1])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    ff = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                        capture_output=True, text=True).stdout.strip()
    node = subprocess.Popen(["node", os.path.join(ROOT, "src", "worker.mjs")],
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0, cwd=ROOT)
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
                            "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                            "-vf", "format=rgb24",
                            "-c:v", "libx264", "-preset", "medium", "-crf", CRF,
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
                           stdin=subprocess.PIPE)
    n = int(round(DUR * FPS))
    t0 = time.time()
    try:
        for i in range(n):
            t = i / FPS
            node.stdin.write(("%.4f\n" % t).encode())
            node.stdin.flush()
            ln = struct.unpack(">I", read_exact(node.stdout, 4))[0]
            if ln == 0:
                raise RuntimeError("frame %d failed" % i)
            buf = read_exact(node.stdout, ln)
            enc.stdin.write(buf)
            if i % 240 == 0 and i:
                el = time.time() - t0
                print("  %d/%d %.1f fps eta %.1f min" % (i, n, i / el, (n - i) / (i / el) / 60), flush=True)
    finally:
        node.stdin.close()
        enc.stdin.close()
        node.wait()
        enc.wait()
    print("done", out, "%d fps" % FPS, "%.2f MB" % (os.path.getsize(out) / 1e6))


if __name__ == "__main__":
    main()
