"""ifone_render.py — পুরো ৯০ s রেন্ডার: ২ ওয়ার্কার → seg → concat → mux।

    python3 ifone_render.py
"""

import os
import subprocess
import sys
import time

import imageio_ffmpeg

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ifone as F  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
OUTDIR = os.path.join(BUILD, "ifone")
FF = imageio_ffmpeg.get_ffmpeg_exe()


def bounds():
    """শটের ফ্রেম-বাউন্ডারি (একটানা, ফাঁক নেই)।"""
    edges = [int(round(s[1] * F.FPS)) for s in F.SHOTS] + [F.NFR]
    edges[0] = 0
    out = []
    for i, (name, a, b) in enumerate(F.SHOTS):
        out.append((i, name, edges[i], edges[i + 1]))
    return out


def render(idx_name_f0_f1):
    i, name, f0, f1 = idx_name_f0_f1
    out = os.path.join(OUTDIR, "seg-%02d-%s.mp4" % (i, name))
    cmd = [FF, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (F.W, F.H), "-r", str(F.FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p", "-g", "48", out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        pr.stdin.write(F.frame(f / float(F.FPS), f).tobytes())
    pr.stdin.close()
    pr.wait()
    return name, f1 - f0


def main():
    os.makedirs(OUTDIR, exist_ok=True)
    segs = bounds()
    t0 = time.time()
    if len(sys.argv) > 1 and sys.argv[1] == "one":
        i = int(sys.argv[2])
        print(render(segs[i]))
        return
    # দুই ওয়ার্কার: জোড়-বিজোড় শট
    procs = []
    for par in (0, 1):
        code = ("import sys; sys.path.insert(0, %r); import ifone_render as R;"
                "segs=[s for s in R.bounds() if s[0] %% 2 == %d];"
                "[print(R.render(s), flush=True) for s in segs]" % (HERE, par))
        procs.append(subprocess.Popen([sys.executable, "-c", code]))
    for p in procs:
        p.wait()
    print("segments done in", round(time.time() - t0, 1), "s")

    lst = os.path.join(OUTDIR, "list.txt")
    with open(lst, "w") as fh:
        for i, name, _, _ in segs:
            fh.write("file '%s'\n" % os.path.join(OUTDIR, "seg-%02d-%s.mp4" % (i, name)))
    v = os.path.join(BUILD, "_ifone-video.mp4")
    subprocess.run([FF, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-c", "copy", v], check=True)
    out = os.path.join(BUILD, "if-one-minute.mp4")
    subprocess.run([FF, "-y", "-v", "error", "-i", v, "-i", os.path.join(BUILD, "ifone-mix.wav"),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    print("muxed", round(os.path.getsize(out) / 1e6, 2), "MB")
    print(subprocess.run([FF, "-i", out], capture_output=True, text=True).stderr[-800:])


if __name__ == "__main__":
    main()
