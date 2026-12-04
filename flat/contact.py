"""কনট্যাক্ট শিট — ৭২০p ফিল্ম থেকে ১২টা ফ্রেম।

    python3 contact.py            # build থেকে salam-sir-flat-part1-720x1280.mp4
"""
import os
import subprocess
import sys

from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "salam-sir-01"))
import make as SM          # noqa: E402
import btext               # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
VID = os.path.join(HERE, "salam-sir-flat-part1-720x1280.mp4")
OUT = os.path.join(HERE, "salam-sir-flat-part1-contact.png")
TMP = os.path.join(HERE, "build")

TIMES = [2.0, 9.0, 16.5, 26.0, 34.0, 47.0, 58.0, 66.0, 78.0, 84.0, 92.0, 101.0]
COLS, TW = 4, 270
TH = int(TW * 1280 / 720)

os.makedirs(TMP, exist_ok=True)
tiles = []
for i, t in enumerate(TIMES):
    p = os.path.join(TMP, "cs%02d.png" % i)
    subprocess.run([SM.ffmpeg(), "-y", "-v", "error", "-ss", str(t), "-i", VID,
                    "-frames:v", "1", p], check=True)
    tiles.append(Image.open(p).convert("RGB").resize((TW, TH), Image.LANCZOS))

rows = (len(tiles) + COLS - 1) // COLS
pad, head = 8, 96
W = COLS * TW + pad * (COLS + 1)
H = head + rows * TH + pad * (rows + 1)
sheet = Image.new("RGBA", (W, H), (247, 241, 230, 255))
B = btext.B()
B.draw(sheet, (pad, 30), "সালাম, স্যার", 52, color=(54, 41, 33, 255), anchor="lt")
B.draw(sheet, (W - pad, 40), "পার্ট ১ · ফ্ল্যাট · ১২ ফ্রেম", 26,
       color=(150, 120, 96, 255), anchor="rt")
for i, t in enumerate(tiles):
    x = pad + (i % COLS) * (TW + pad)
    y = head + pad + (i // COLS) * (TH + pad)
    sheet.paste(t, (x, y))
sheet.convert("RGB").save(OUT)
print(OUT, sheet.size)
