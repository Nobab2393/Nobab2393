"""The cast sheet for রাত দুইটার ঘোষণা — three designs, one page, so nobody drifts.

    python3 cast_sheet.py            -> raat-dutar-ghoshona-p1-cast.png
"""

import os

from PIL import Image, ImageDraw, ImageFilter, ImageOps

import deva
import film
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
W, H = 1080, 1560
BG = (9, 13, 16)


SC = os.path.join(HERE, "scene")


def crop(name, w, h, centering=(0.5, 0.4), blur=0.0):
    for d in (RAW, SC):
        if os.path.exists(os.path.join(d, name)):
            src = Image.open(os.path.join(d, name)).convert("RGB")
            break
    else:
        raise FileNotFoundError(name)
    im = ImageOps.fit(src, (w, h), Image.LANCZOS, centering=centering)
    return im.filter(ImageFilter.GaussianBlur(blur)) if blur else im


def _rig(who, w, h, bg=None, blur=1.4, props=None):
    """Drawn by the rig, not a plate, so the sheet matches what the film actually renders."""
    base = crop(bg, w, h, (0.5, 0.46), blur=blur) if bg else Image.new("RGB", (w, h), (14, 16, 18))
    fh = h * 0.92
    feet = h * 0.98
    spec = dict(who=who, view="front", flip=False, seed=0.31, walk=None, noblink=False,
                x=w / 2.0, feet=feet, h=fh, still=True,
                keys=[(0.0, dict(film.ARMS, head=-2, eye=1.05, brow=0.35, mouth=0.0))])
    canvas = base.convert("RGBA")
    film.rig.draw(canvas, spec, 0.0, ink_width=1.0)
    if props == "headphones":
        film.headphones(canvas, w / 2.0, feet - 0.866 * fh, 0.090 * fh)
    return canvas.convert("RGB")


def rj(w, h):
    return _rig("rj", w, h, "bg-studio-wide.png", props="headphones")


def mitu(w, h):
    return _rig("mitu", w, h, "bg-village-room.png")


def nana(w, h):
    return _rig("nana", w, h, "bg-nana-bed.png")


def main():
    sheet = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(sheet)

    d.text((90, 40), "ON AIR ●", font=film.mono(26), fill=(214, 74, 66))
    deva.draw_text(sheet, (W // 2, 96), L.TITLE, 74, 700, (234, 242, 232))
    deva.draw_text(sheet, (W // 2, 176), "%s · চরিত্র" % L.SUBTITLE, 30, 500, (140, 168, 152))
    d.line([(90, 236), (W - 90, 236)], fill=(196, 74, 64), width=2)

    order = [("rj", rj), ("mitu", mitu), ("nana", nana)]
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

    deva.draw_text(sheet, (W // 2, H - 176), "২ডি সেল-শেড · টিল ছায়া, লাল ON AIR · এক শো, তিন কণ্ঠ",
                   24, 500, (120, 146, 132))
    deva.draw_text(sheet, (W // 2, H - 124), "শুধু পলক, ভুরু আর ঠোঁট · রেডিওর কণ্ঠ আরজেরই, ফিল্টার করা",
                   23, 400, (104, 128, 116))
    deva.draw_text(sheet, (W // 2, H - 70), "রাতের আড্ডা এফএম ১০৩.৩ · পার্ট ১", 22, 400, (98, 120, 110))

    out = os.path.join(HERE, "raat-dutar-ghoshona-p1-cast.png")
    sheet.convert("RGB").save(out)
    print("wrote", out, sheet.size)


if __name__ == "__main__":
    main()
