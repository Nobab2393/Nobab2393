#!/usr/bin/env python3
"""frame server (src/worker.mjs) -> raw RGBA -> x264. 1080x1920, 60 fps, 60 s CFR."""
import json, os, struct, subprocess, sys, time
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS, CRF = 1080, 1920, 60, "21"
TOTAL = float(json.load(open(os.path.join(ROOT, "build", "mix.json")))["dur"])

def read_exact(fh, n):
    b = b""
    while len(b) < n:
        c = fh.read(n - len(b))
        if not c: raise EOFError
        b += c
    return b

out, audio = os.path.join(ROOT, "build", "raw.mp4"), None
a = sys.argv[1:]
for i, k in enumerate(a):
    if k == "--out": out = a[i + 1]
    elif k == "--audio": audio = a[i + 1]

ff = imageio_ffmpeg.get_ffmpeg_exe()
node = subprocess.Popen(["node", os.path.join(ROOT, "src", "worker.mjs")],
                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0, cwd=ROOT)
cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
       "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-"]
if audio:
    cmd += ["-i", audio, "-c:a", "aac", "-b:a", "192k", "-shortest"]   # master is already -1.0 dBFS
else:
    cmd += ["-movflags", "+faststart"]
cmd += ["-vf", "format=rgb24", "-c:v", "libx264", "-preset", "medium", "-crf", CRF,
        "-bf", "2", "-pix_fmt", "yuv420p", out]
enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
n = int(round(TOTAL * FPS))
t0 = time.time()
try:
    for i in range(n):
        node.stdin.write(("%.4f\n" % (i / FPS)).encode()); node.stdin.flush()
        ln = struct.unpack(">I", read_exact(node.stdout, 4))[0]
        if ln == 0: raise RuntimeError("frame %d failed" % i)
        enc.stdin.write(read_exact(node.stdout, ln))
        if i % 240 == 0 and i:
            el = time.time() - t0
            print("  %d/%d %.2f fps eta %.1f min" % (i, n, i / el, (n - i) / (i / el) / 60), flush=True)
finally:
    node.stdin.close(); enc.stdin.close(); node.wait(); enc.wait()
print("done", out, "%.2f MB" % (os.path.getsize(out) / 1e6))
