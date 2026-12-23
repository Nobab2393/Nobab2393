#!/usr/bin/env python3
"""ডোরেমন বনাম বেন টেন — ফ্রেম রেন্ডার → 24fps MP4 (+VO/SFX mux)।"""
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "src"))
import scene  # noqa: E402

TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
W, H = 1080, 1920
FPS = TL["fps"]
DUR = TL["duration"]


def main():
    fps = FPS
    out = os.path.join(ROOT, "build", "dora-ben.mp4")
    audio = None
    t_from, t_to = 0.0, DUR
    stills = None
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--out":
            out = args[i + 1]
        elif a == "--audio":
            audio = args[i + 1]
        elif a == "--from":
            t_from = float(args[i + 1])
        elif a == "--to":
            t_to = float(args[i + 1])
        elif a == "--stills":
            stills = args[i + 1]

    if stills:
        for ts in stills.split(","):
            t = float(ts)
            p = os.path.join(ROOT, "build", "stills", "s%06.2f.png" % t)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            scene.render(t).save(p)
            print("still", p)
        return

    ff = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                        capture_output=True, text=True).stdout.strip()
    n = int(round((t_to - t_from) * fps))
    print("frames", n, "fps", fps, "%.2fs" % (t_to - t_from), flush=True)
    enc = subprocess.Popen([ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", "%dx%d" % (W, H), "-r", str(fps), "-i", "-",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", os.environ.get("CRF", "23"),
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
                           stdin=subprocess.PIPE)
    t0 = time.time()
    for i in range(n):
        t = t_from + i / fps
        enc.stdin.write(scene.render(t).tobytes())
        if i % 120 == 0 and i > 0:
            el = max(time.time() - t0, 1e-6)
            print("  %d/%d  %.1f fps  eta %.1f min" % (i, n, i / el, (n - i) / (i / el) / 60), flush=True)
    enc.stdin.close()
    enc.wait()
    print("done", out, "%.2f MB" % (os.path.getsize(out) / 1e6), flush=True)

    if audio:
        # কোনো রি-এনকোড নয় (সাইজ ফুলে যায়): ভিডিও copy, শুধু অডিও mux + fade
        final = os.path.join(ROOT, "build", "dora-ben-final.mp4")
        af = "afade=t=in:st=0:d=0.3,afade=t=out:st=%.2f:d=0.6" % (DUR - 0.6)
        subprocess.run([ff, "-y", "-v", "error", "-i", out, "-i", audio,
                        "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                        "-af", af, "-c:a", "aac", "-b:a", "160k", "-ac", "2",
                        "-ar", "48000", "-shortest", "-movflags", "+faststart", final], check=True)
        print("final", final, "%.2f MB" % (os.path.getsize(final) / 1e6), flush=True)


if __name__ == "__main__":
    main()
