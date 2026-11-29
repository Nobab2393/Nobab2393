"""The cast sheet — two designs on one page, so the figure cannot drift while the film renders.

    python3 cast_sheet.py            -> seven-minutes-later-cast.png
"""

import os

from PIL import Image, ImageDraw, ImageFilter, ImageOps

import deva
import film
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
W, H = 1080, 1560
BG = (9, 14, 12)
CREAM = (253, 244, 226)


def naeem_panel(w, h):
    src = Image.open(os.path.join(RAW, "naeem-01.png")).convert("RGB")
    return ImageOps.fit(src, (w, h), Image.LANCZOS, centering=(0.5, 0.18))


def figure_panel(w, h):
    """She is only ever seen in a room, so the sheet shows her the way the film does."""
    room = Image.open(os.path.join(film.SC, "bg-guard-room.png")).convert("RGB")
    room = ImageOps.fit(room, (w, h), Image.LANCZOS, centering=(0.62, 0.4)).filter(
        ImageFilter.GaussianBlur(1.1))
    base = Image.new("RGB", (w, h), (10, 14, 13))
    base.paste(room, (0, 0))
    fig = film.saree(int(h * 0.98), 0.0, 2.1)
    base.paste(fig, ((w - fig.width) // 2, int(h * 0.01)), fig)
    return base


def main():
    sheet = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(sheet)

    deva.draw_text(sheet, (W // 2, 96), L.TITLE, 74, 700, (234, 242, 232))
    deva.draw_text(sheet, (W // 2, 176), L.SUBTITLE + " · চরিত্র", 30, 500, (140, 168, 152))
    d.line([(90, 236), (W - 90, 236)], fill=(96, 176, 140), width=2)
    d.text((90, 40), "REC ●", font=film.mono(26), fill=(214, 74, 66))

    slot = W // 2
    pw, ph = slot - 60, 900
    panels = [("naeem", naeem_panel), ("figure", figure_panel)]
    for i, (cid, maker) in enumerate(panels):
        im = maker(pw, ph)
        x = i * slot + (slot - pw) // 2
        sheet.alpha_composite(im.convert("RGBA"), (x, 286))
        d.rectangle([x, 286, x + pw, 286 + ph], outline=(96, 110, 104), width=2)
        cy = 286 + ph + 44
        c = L.CAST[cid]
        deva.draw_text(sheet, (i * slot + slot // 2, cy), c["name"], 52, 700, (238, 244, 236))
        deva.draw_text(sheet, (i * slot + slot // 2, cy + 62), c["role"], 26, 400, (146, 168, 156))

    deva.draw_text(sheet, (W // 2, H - 138), "২ডি সেল-শেড · সিসিটিভি সবুজ · এক কণ্ঠ · চোখ পিটপিট করা ছাড়া কোনো নড়াচড়া নেই",
                   24, 500, (120, 146, 132))
    deva.draw_text(sheet, (W // 2, H - 84), "নীলাচল টাওয়ার · NVR-3 · CAM 01", 22, 400, (98, 120, 110))

    out = os.path.join(os.path.dirname(HERE), "seven-minutes-later-cast.png")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size)


if __name__ == "__main__":
    main()
