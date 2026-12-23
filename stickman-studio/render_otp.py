"""শেষ ওটিপি — সমান্তরাল রেন্ডার + অডিও মাক্স।

    python3 render_otp.py            # দু'ভাগে রেন্ডার → build/last-otp.mp4
"""
import os
import subprocess
import sys

import imageio_ffmpeg

import otp_film as F

BUILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")
FPS = F.FPS
TOTAL = F.TOTAL
SPLIT = float(os.environ.get("OTP_SPLIT", 22.5))
OUT = os.path.join(BUILD, os.environ.get("OTP_OUT", "last-otp.mp4"))
AUDIO = os.path.join(BUILD, os.environ.get("OTP_AUDIO", "otp-mix.wav"))


def segment(out, a, b):
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    n0, n1 = int(round(a * FPS)), int(round(b * FPS))
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{F.W}x{F.H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "22",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
           "-g", "48", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n0, n1):
        p.stdin.write(F.caption(F.frame(i / FPS), i / FPS).tobytes())
        if i % 96 == 0:
            print(f"  {os.path.basename(out)} {i - n0}/{n1 - n0} ({i / FPS:.1f}s)", flush=True)
    p.stdin.close()
    p.wait()
    return p.returncode


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "seg":
        which = sys.argv[2]
        if which == "a":
            sys.exit(segment(os.path.join(BUILD, "seg-otp-a.mp4"), 0.0, SPLIT))
        sys.exit(segment(os.path.join(BUILD, "seg-otp-b.mp4"), SPLIT, TOTAL))

    here = os.path.abspath(__file__)
    procs = [subprocess.Popen([sys.executable, here, "seg", w]) for w in ("a", "b")]
    for p in procs:
        p.wait()
    if any(p.returncode for p in procs):
        print("segment failed", [p.returncode for p in procs], flush=True)
        sys.exit(1)

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    lst = os.path.join(BUILD, "otp-list.txt")
    with open(lst, "w") as f:
        for n in ("seg-otp-a.mp4", "seg-otp-b.mp4"):
            f.write(f"file '{os.path.join(BUILD, n)}'\n")
    cmd = [ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
           "-i", AUDIO, "-map", "0:v", "-map", "1:a",
           "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ac", "1",
           "-shortest", "-movflags", "+faststart", OUT]
    r = subprocess.run(cmd)
    print("mux rc", r.returncode, os.path.getsize(OUT) / 1e6, "MB", flush=True)
    for n in ("seg-otp-a.mp4", "seg-otp-b.mp4", lst):
        try:
            os.remove(os.path.join(BUILD, n))
        except OSError:
            pass


if __name__ == "__main__":
    main()
