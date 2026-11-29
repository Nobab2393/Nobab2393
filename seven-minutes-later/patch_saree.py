import io
import os

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "film.py")
s = io.open(P, encoding="utf-8").read()

start = s.index("def saree(h, t=0.0, seed=0.0):")
end = s.index("def ghost(im, xf, yf, hf")
new = '''def saree(h, t=0.0, seed=0.0):
    """The woman in white, drawn — not cut out of a plate.

    Narrow head, a long fall of black hair from the crown to the chest, and no face under it: the
    hair is the face. Thin arms hang inside the drape, and the pallu is the brightest thing in frame.
    """
    w = int(round(h * 0.36))
    im = Image.new("RGBA", (w, int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    sc = h / 1000.0
    cx = w / 2.0
    sway = 2.2 * math.sin(2 * math.pi * 0.17 * (t + seed))

    WHITE = (203, 208, 201)
    PALE = (224, 228, 222)
    SHADE = (152, 160, 156)
    INK = (24, 26, 28)
    HAIR = (15, 15, 19)

    def P(dx, dy):
        return (cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc)

    ol = max(2, int(2.8 * sc))

    # arms first, inside the drape
    for side in (-1, 1):
        d.line([P(side * 80, 244), P(side * 84, 700)], fill=SHADE,
               width=max(3, int(34 * sc)))
        d.ellipse([P(side * 84 - 17, 700)[0], 683 * sc, P(side * 84 + 17, 700)[0], 717 * sc],
                  fill=WHITE)

    # the saree: shoulders, waist, the fall of the pleats
    body = [P(-94, 216), P(-66, 486), P(-100, 996), P(100, 996), P(66, 486), P(94, 216)]
    d.polygon(body, fill=WHITE)
    d.line(body + [body[0]], fill=INK, width=ol, joint="curve")
    d.polygon([P(-100, 996), P(-66, 486), P(-40, 486), P(-66, 996)], fill=SHADE)
    for dx in (-30, 20, 58):
        d.line([P(dx, 520), P(dx * 1.18, 990)], fill=SHADE, width=max(2, int(2.4 * sc)))

    # the pallu, over the right shoulder, falling to the hem
    pallu = [P(92, 218), P(126, 292), P(58, 900), P(26, 892), P(40, 470)]
    d.polygon(pallu, fill=PALE)
    d.line(pallu + [pallu[0]], fill=INK, width=ol, joint="curve")

    # the throat, so the head sits on something
    d.polygon([P(-22, 172), P(22, 172), P(20, 224), P(-20, 224)], fill=SHADE)

    # the head: a dark mass, no face at all
    d.ellipse([cx - 54 * sc + sway * sc, 62 * sc, cx + 54 * sc + sway * sc, 192 * sc], fill=HAIR)
    # hair: crown, then a fall over the face and down the chest, with a ragged hem
    hp = [(-54, 118), (-58, 300), (-50, 372), (-58, 430), (-34, 400), (-22, 444), (-6, 402),
          (6, 402), (22, 444), (34, 400), (58, 430), (50, 372), (58, 300), (54, 118),
          (38, 74), (0, 58), (-38, 74)]
    pts = [(cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc) for dx, dy in hp]
    d.polygon(pts, fill=HAIR)
    d.line(pts + [pts[0]], fill=(2, 2, 3), width=ol, joint="curve")
    for dx in (-36, -18, 0, 18, 36):
        d.line([(cx + (dx + sway) * sc, 104 * sc), (cx + (dx * 1.1 + sway) * sc, 392 * sc)],
               fill=(44, 44, 50), width=max(2, int(1.6 * sc)))

    return im


'''
s = s[:start] + new + s[end:]
io.open(P, "w", encoding="utf-8").write(s)
print("saree v3")
