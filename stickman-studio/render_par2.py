"""কনফেশন পার্ট ২ — দুই ভাগে সমান্তরাল রেন্ডার, তারপর concat + অডিও।

    python3 render_par2.py                      # R কাট → build/confession-part2.mp4
    CONF_FB=1 CONF_OUT=confession-part2-fb.mp4 \\
        CONF_AUDIO=conf-audio2-fb.wav python3 render_par2.py

স্প্লিট-পয়েন্ট বড় ওয়াইড শটের ভিতরে রাখা ভালো (সেলাই দেখা যায় না)।
"""
import os
import subprocess
import sys

import imageio_ffmpeg

import confession_film2 as cf

BUILD = cf.BUILD
FPS = cf.FPS
FB = os.environ.get("CONF_FB") == "1"
TOTAL = cf.total_dur()
SPLIT = float(os.environ.get("CONF_SPLIT", round(TOTAL / 2, 2)))
TAG = os.environ.get("CONF_TAG", "fb" if FB else "p2")
OUT = os.path.join(BUILD, os.environ.get("CONF_OUT",
                                         "confession-part2-fb.mp4" if FB else "confession-part2.mp4"))
AUDIO = os.path.join(BUILD, os.environ.get("CONF_AUDIO",
                                           "conf-audio2-fb.wav" if FB else "conf-audio2.wav"))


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
            sys.exit(segment(os.path.join(BUILD, f"seg2{TAG}-a.mp4"), 0.0, SPLIT))
        sys.exit(segment(os.path.join(BUILD, f"seg2{TAG}-b.mp4"), SPLIT, TOTAL))

    here = os.path.abspath(__file__)
    procs = [subprocess.Popen([sys.executable, here, "seg", w]) for w in ("a", "b")]
    for p in procs:
        p.wait()
    if any(p.returncode for p in procs):
        print("segment failed", [p.returncode for p in procs], flush=True)
        sys.exit(1)

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    lst = os.path.join(BUILD, f"seg2{TAG}-list.txt")
    with open(lst, "w") as fh:
        for w in ("a", "b"):
            fh.write(f"file '{os.path.join(BUILD, f'seg2{TAG}-{w}.mp4')}'\n")
    cmd = [ff, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
           "-i", AUDIO,
           "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest",
           "-movflags", "+faststart", OUT]
    subprocess.run(cmd, check=True)
    print("done", OUT, flush=True)


if __name__ == "__main__":
    main()
