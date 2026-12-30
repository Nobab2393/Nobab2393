"""dd_sheet.py — Step 1: চরিত্র + দৃশ্যের চেহারা লক করার শিট।"""
import cel
import dd_bg
from PIL import Image, ImageDraw
import bntext as B

cel.CHAR.update({
    "tony": dict(skin=(236, 196, 164), hair=(44, 34, 38), shirt=(60, 64, 76),
                 pant=(50, 54, 64), shoe=(34, 32, 40), style="short",
                 beard=(44, 34, 38), core=(150, 220, 255)),
    "shuri": dict(skin=(198, 148, 116), hair=(38, 30, 36), shirt=(238, 236, 230),
                  pant=(48, 54, 68), shoe=(40, 38, 46), style="bun"),
    "rafiq": dict(skin=(194, 148, 114), hair=(96, 92, 88), shirt=(240, 234, 218),
                  pant=(88, 108, 92), shoe=(52, 44, 40), style="short",
                  beard=(96, 92, 88), scarf=(206, 92, 54)),
    "kid": dict(skin=(240, 206, 178), hair=(40, 32, 40), shirt=(224, 86, 72),
                pant=(62, 74, 100), shoe=(44, 40, 52), style="short"),
})

SW, SH = 1440, 2110
im = Image.new("RGBA", (SW, SH), (238, 234, 226, 255))
d = ImageDraw.Draw(im)
d.rectangle([0, 0, SW, 925], fill=(246, 243, 236))
d.line([(0, 925), (SW, 925)], fill=(30, 26, 32), width=8)

CAST = [("tony", "টনি (homage)", dict(ground=800, x=200, scale=0.56, arm_r=(52, -96),
                                      tilt=-0.35, head_drop=-4, eyes=0.62, brow=-0.35)),
        ("shuri", "শুরি (homage)", dict(ground=800, x=560, scale=0.56, arm_l=(16, 118),
                                        arm_r=(-16, 118), tilt=0.12, eyes=1.0, brow=0.15)),
        ("rafiq", "রফিক, মাঝি", dict(ground=800, x=920, scale=0.56, arm_l=(30, 60),
                                     arm_r=(-24, 86), tilt=-0.18, eyes=0.85, brow=0.3)),
        ("kid", "শিশু", dict(ground=800, x=1260, scale=0.44, head=1.30, arm_r=(96, -20),
                             tilt=0.1, eyes=1.15, brow=-0.2, mshape="OO", mouth=0.5))]

for name, label, kw in CAST:
    cel.draw(im, cel.CHAR[name], **kw)
    B.draw(im, (kw["x"], 872), label, 36, (32, 28, 34), weight=700, anchor="ma")

# ------ দৃশ্যের প্লেট
plates = [("1 HOOK — ভাঙা ব্যাজ", dd_bg.bg_void()), ("2 STREET — NY", dd_bg.bg_street()),
          ("3 ROOM — আয়না", dd_bg.bg_room()), ("4 GHAT — সিলেট", dd_bg.bg_ghat()),
          ("5 LAB — MEMORY LOST", dd_bg.bg_lab()), ("6 PAGE — খাতা", dd_bg.bg_page()),
          ("7 DOORS — ফাটা দরজা", dd_bg.bg_doors())]
tw, th = 340, 604
gap = 12
for i, (label, pl) in enumerate(plates):
    col, row = i % 4, i // 4
    x = 12 + col * (tw + gap)
    y = 960 + row * (th + 70)
    im.paste(pl.resize((tw, th), Image.LANCZOS), (x, y))
    d.rectangle([x, y, x + tw, y + th], outline=(30, 26, 32), width=6)
    B.draw(im, (x + tw // 2, y + th + 8), label, 26, (32, 28, 34), weight=700, anchor="ma")

B.draw(im, (SW // 2, 30), "Doomsday-এর পরে — চরিত্র ও দৃশ্যের লুক", 52, (30, 26, 32),
       weight=800, anchor="ma")
B.draw(im, (SW // 2, 96), "cel-shaded · ফ্ল্যাট ফিল · বোল্ড আউটলাইন · এক হার্ড শ্যাডো · কোনো লোগো নেই",
       34, (86, 78, 84), weight=700, anchor="ma")

im.convert("RGB").save("build/dd-sheet.png")
print("ok", im.size)
