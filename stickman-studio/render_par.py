"""কনফেশন পার্ট ১ (v2) — দুই ভাগে সমান্তরাল রেন্ডার, তারপর concat + অডিও মাক্স।

মেশিনে ২ কোর, তাই দুই প্রসেস। প্রতিটি সেগমেন্ট ভিডিও-অনলি; অডিও শেষ ধাপে।
"""
import os
import subprocess
import sys

import imageio_ffmpeg

import confession_film as cf

BUILD = cf.BUILD
FPS = cf.FPS
SPLIT = float(os.environ.get("CONF_SPLIT", "86.5"))
TOTAL = cf.total_dur()
TAG = os.environ.get("CONF_TAG", "v2")
OUT = os.path.join(BUILD, os.environ.get("CONF_OUT", "confession-part1-v2.mp4"))
AUDIO = os.path.join(BUILD, os.environ.get("CONF_AUDIO", "conf-audio.wav"))


def segment(out, a, b):
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    n0, n1 = int(round(a * FPS)), int(round(b * FPS))
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{cf.W}x{cf.H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "23",
           "-maxrate", "10M", "-bufsize", "20M", "-pix_fmt", "yuv420p",
           "-g", "48", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n0, n1):
        p.stdin.write(cf.frame(i / FPS).tobytes())
        if i % 96 == 0:
            print(f"  {os.path.basename(out)} {i - n0}/{n1 - n0} ({i / FPS:.1f}s)", flush=True)
    p.stdin.close()
    p.wait()
    return p.returncode


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "seg":
        which = sys.argv[2]
        if which == "a":
            sys.exit(segment(os.path.join(BUILD, f"seg{TAG}-a.mp4"), 0.0, SPLIT))
        sys.exit(segment(os.path.join(BUILD, f"seg{TAG}-b.mp4"), SPLIT, TOTAL))

    here = os.path.abspath(__file__)
    procs = [subprocess.Popen([sys.executable, here, "seg", w]) for w in ("a", "b")]
    for p in procs:
        p.wait()
    if any(p.returncode for p in procs):
        print("segment failed", [p.returncode for p in procs], flush=True)
        sys.exit(1)

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    lst = os.path.join(BUILD, f"seg{TAG}-list.txt")
    with open(lst, "w") as fh:
        for w in ("a", "b"):
            fh.write(f"file '{os.path.join(BUILD, f'seg{TAG}-{w}.mp4')}'\n")
    out = OUT
    cmd = [ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
           "-i", AUDIO,
           "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest",
           "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    print("done", out, flush=True)


if __name__ == "__main__":
    main()
