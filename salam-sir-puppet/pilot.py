"""পাইলট — তিনটে হিরো শট, পুরো পোস্ট (হ্যালেশন · গ্রেড · গ্রেইন · সাবটাইটেল)।

    python3 pilot.py            # → build/pilot-*.png + build/pilot-sheet.png
    python3 pilot.py --clip 6   # → build/pilot-clip.mp4 (৬ সেকেন্ডের মোশন টেস্ট)
"""

import os
import subprocess
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "salam-sir-01"))

import make as SM              # noqa: E402
import shots2 as SH            # noqa: E402
import stage2 as S             # noqa: E402
from btext import B            # noqa: E402

W, H = 1080, 1920
BUILD = os.path.join(HERE, "build")
CARDS = [
    ("mirror", SH.d_mirror, (1.02, 1.14, 0.5, 0.5, 0.26, 0.24),
     "প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।", 9.0),
    ("jail", SH.d_jail, (1.00, 1.12, 0.5, 0.5, 0.50, 0.46),
     "“আরিফ, ওই সই আমার ছিল না।”", 9.5),
    ("reveal", SH.d_reveal, (1.06, 1.20, 0.52, 0.50, 0.50, 0.46),
     "“কবির না… আরিফ।”", 9.0),
]


def subs(im, text, label="সালাম, স্যার"):
    """নিচের তীরে ডিজাইন করা সাবটাইটেল — স্ক্রিম + সরু রেখা + ছায়া।"""
    size = 46
    s = B().image(text, size, (250, 246, 236, 255))
    x = (W - s.width) // 2
    y = 1626
    # স্ক্রিম (উপরে থেকে নিচে ঘন)
    scrim = Image.new("RGBA", (W, 330), (0, 0, 0, 0))
    for i in range(330):
        a = int(150 * (i / 330) ** 1.5)
        ImageDraw.Draw(scrim).line([(0, i), (W, i)], fill=(4, 5, 8, a))
    im.alpha_composite(scrim, (0, H - 330))
    # বাঁয়ের অ্যাকসেন্ট টিক
    ImageDraw.Draw(im).rectangle([x - 26, y + 6, x - 22, y + s.height - 6],
                                 fill=(196, 58, 48, 255))
    sh = B().image(text, size, (0, 0, 0, 150))
    im.alpha_composite(sh, (x + 2, y + 3))
    im.alpha_composite(s, (x, y))
    B().draw(im, (x - 34, y - 34), label, 22, color=(186, 176, 164, 255), anchor="lt")


def render_shot(name, fn, cam, sub, dur, u):
    t = u * dur
    z0, z1, fx0, fx1, fy0, fy1 = cam
    k = u * u * (3 - 2 * u)
    c = S.Ctx(Image.new("RGBA", (W, H), (0, 0, 0, 255)),
              zoom=z0 + (z1 - z0) * k,
              fx=fx0 + (fx1 - fx0) * k,
              fy=fy0 + (fy1 - fy0) * k)
    fn(c, u, dict(t=t, dur=dur, u=u, sik_mouth=0.0 if name != "reveal" else 0.6))
    im = c.im
    im = S.halation(im, thresh=0.66, radius=26, amount=0.5)
    im = S.grade(im, lift=(0.006, 0.016, 0.034), gain=(1.08, 1.0, 0.93),
                 gamma=1.03, sat=0.90, contrast=1.12)
    im = S.vignette(im, strength=0.52, soft=1.5)
    im = S.grain(im, seed=int(t * 24) + hash(name) % 97, amount=8)
    subs(im, sub)
    return im.convert("RGB")


def main():
    if "--clip" in sys.argv:
        secs = float(sys.argv[sys.argv.index("--clip") + 1])
        fps = 24
        vid = os.path.join(BUILD, "pilot-raw.mp4")
        p = subprocess.Popen([SM.ffmpeg(), "-y", "-v", "error", "-f", "rawvideo",
                              "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(fps),
                              "-i", "-", "-c:v", "libx264", "-preset", "medium",
                              "-crf", "20", "-pix_fmt", "yuv420p", vid],
                             stdin=subprocess.PIPE)
        n = int(secs * fps)
        for i in range(n):
            name, fn, cam, sub, dur = CARDS[i * len(CARDS) // n if n else 0]
            u = (i * len(CARDS) / n) % 1.0
            p.stdin.write(render_shot(name, fn, cam, sub, dur, u).resize((720, 1280)).tobytes())
            if i % 24 == 0:
                print("  ", i, "/", n, flush=True)
        p.stdin.close()
        p.wait()
        out = os.path.join(BUILD, "pilot-clip.mp4")
        subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-i", vid, "-c:v", "copy",
                        "-movflags", "+faststart", out], check=True)
        print("→", out, os.path.getsize(out) // 1024, "KB")
        return

    tiles = []
    for name, fn, cam, sub, dur in CARDS:
        im = render_shot(name, fn, cam, sub, dur, 0.55)
        im.save(os.path.join(BUILD, f"pilot-{name}.png"))
        tiles.append(im.resize((352, 626), Image.LANCZOS))
    sheet = Image.new("RGB", (len(tiles) * 360 + 12, 650), (14, 14, 16))
    for i, t in enumerate(tiles):
        sheet.paste(t, (12 + i * 360, 12))
    sheet.save(os.path.join(BUILD, "pilot-sheet.png"))
    print("→ build/pilot-sheet.png", sheet.size)


if __name__ == "__main__":
    main()
