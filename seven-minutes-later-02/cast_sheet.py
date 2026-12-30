"""The cast sheet for part 2 — three designs, one page, so the witness cannot drift.

    python3 cast_sheet.py            -> seven-minutes-later-p2-cast.png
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


def crop(name, w, h, centering=(0.5, 0.4), blur=0.0):
    src = Image.open(os.path.join(RAW, name)).convert("RGB")
    im = ImageOps.fit(src, (w, h), Image.LANCZOS, centering=centering)
    return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im


def naeem(w, h):
    return crop("naeem-01.png", w, h, (0.5, 0.18))


def shefali(w, h):
    room = crop("bg-lobby-body.png", w, h, (0.5, 0.5), blur=1.2)
    base = Image.new("RGB", (w, h), (10, 14, 13))
    base.paste(room, (0, 0))
    fig = film.saree(int(h * 0.97), 0.0, 2.1)
    base.paste(fig, ((w - fig.width) // 2, int(h * 0.02)), fig)
    return base


def rahim(w, h):
    return crop("bg-notebook.png", w, h, (0.5, 0.45), blur=0.6)


def main():
    sheet = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(sheet)

    d.text((90, 40), "REC ●", font=film.mono(26), fill=(214, 74, 66))
    deva.draw_text(sheet, (W // 2, 96), L.TITLE, 74, 700, (234, 242, 232))
    deva.draw_text(sheet, (W // 2, 176), "%s · চরিত্র" % L.SUBTITLE, 30, 500, (140, 168, 152))
    d.line([(90, 236), (W - 90, 236)], fill=(96, 176, 140), width=2)

    order = [("naeem", naeem), ("figure", shefali), ("rahim", rahim)]
    slot = W // 3
    pw, ph = slot - 46, 900
    for i, (cid, maker) in enumerate(order):
        im = maker(pw, ph)
        x = i * slot + (slot - pw) // 2
        sheet.alpha_composite(im.convert("RGBA"), (x, 286))
        d.rectangle([x, 286, x + pw, 286 + ph], outline=(96, 110, 104), width=2)
        cy = 286 + ph + 40
        c = L.CAST[cid]
        deva.draw_text(sheet, (i * slot + slot // 2, cy), c["name"], 50, 700, (238, 244, 236))
        deva.draw_text(sheet, (i * slot + slot // 2, cy + 58), c["role"], 24, 400, (146, 168, 156))

    deva.draw_text(sheet, (W // 2, H - 176), "২ডি সেল-শেড · সিসিটিভি সবুজ · এক কণ্ঠ · লাল কাউন্টডাউন",
                   24, 500, (120, 146, 132))
    deva.draw_text(sheet, (W // 2, H - 124), "চোখ পিটপিট করা ছাড়া কোনো নড়াচড়া নেই · শেফালীর মুখ কখনো দেখা যায় না",
                   23, 400, (104, 128, 116))
    deva.draw_text(sheet, (W // 2, H - 70), "নীলাচল টাওয়ার · NVR-3 · ১৩ তলা সিল", 22, 400, (98, 120, 110))

    out = os.path.join(HERE, "seven-minutes-later-p2-cast.png")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size)


if __name__ == "__main__":
    main()
