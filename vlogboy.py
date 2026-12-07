"""The vlog boy — one puppet, every episode, never redesigned.

Built to style_ref/STYLE_VLOG.md. Big round head, red beanie, yellow hoodie,
small body, frontal. Every moving piece is separate so an episode can drive him
without redrawing: head, eyes, brows, mouth, arms and (for jumps) the whole rig.

Mouth is FOUR states, not a continuous value. A blended flat mouth chews; four
snapped states read as speech. This is not lip-sync and is not called lip-sync.

    .venv/bin/python vlogboy.py      -> build/_vlog_expressions.png
"""
import math
import os
import sys
from dataclasses import dataclass

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
os.makedirs(BUILD, exist_ok=True)
sys.path.insert(0, os.path.join(HERE, "ticket"))

# ------------------------------------------------------------------ palette
INK = (23, 20, 26)
WHITE = (255, 255, 255)
YELLOW = (255, 199, 44)
YELLOW_D = (228, 168, 24)
RED = (226, 62, 52)
RED_D = (186, 42, 36)
SKIN = (247, 200, 160)
SKIN_D = (222, 170, 130)
MOUTH = (108, 42, 52)
TONGUE = (214, 96, 104)
CHEEK = (247, 152, 146)
HOOD = (238, 178, 30)

# set — one room, used in every episode, deliberately quiet
WALL = (247, 236, 214)
WALL_D = (235, 221, 196)
FLOOR = (214, 176, 132)


class C:
    """Supersampled canvas. Draw at 3x, resolve once — keeps the outline weight
    identical on every part at any zoom, which is the style's whole look."""

    def __init__(self, w, h, ss=3):
        self.w, self.h, self.ss = w, h, ss
        self.img = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def _p(self, pts):
        return [(x * self.ss, y * self.ss) for x, y in pts]

    def poly(self, pts, fill, stroke=INK, width=8):
        p = self._p(pts)
        self.d.polygon(p, fill=tuple(fill) + (255,))
        if width:
            self.d.line(p + [p[0]], fill=tuple(stroke) + (255,),
                        width=max(1, int(width * self.ss)), joint="curve")

    def ell(self, cx, cy, rx, ry, fill, stroke=INK, width=8):
        s = self.ss
        b = [(cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s]
        self.d.ellipse(b, fill=tuple(fill) + (255,))
        if width:
            self.d.ellipse(b, outline=tuple(stroke) + (255,), width=max(1, int(width * s)))

    def rrect(self, x0, y0, x1, y1, r, fill, stroke=INK, width=8):
        s = self.ss
        b = [x0 * s, y0 * s, x1 * s, y1 * s]
        self.d.rounded_rectangle(b, radius=r * s, fill=tuple(fill) + (255,))
        if width:
            self.d.rounded_rectangle(b, radius=r * s, outline=tuple(stroke) + (255,),
                                     width=max(1, int(width * s)))

    def line(self, pts, colour=INK, width=6):
        self.d.line(self._p(pts), fill=tuple(colour) + (255,),
                    width=max(1, int(width * self.ss)), joint="curve")
        r = width * self.ss / 2
        for x, y in self._p(pts):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(colour) + (255,))

    def arc(self, cx, cy, r, a0, a1, colour=INK, width=6):
        s = self.ss
        self.d.arc([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], a0, a1,
                   fill=tuple(colour) + (255,), width=max(1, int(width * s)))

    def out(self, w, h):
        return self.img.resize((w, h), Image.LANCZOS)


# ------------------------------------------------------------------ the set
def build_room(w, h):
    """Four flat shapes. He must be the busiest thing in frame, not the room."""
    c = C(w, h)
    c.d.rectangle([0, 0, w * 3, h * 3], fill=WALL + (255,))
    # a warm disc behind his head — gives the head something to sit against
    c.ell(h * 0.34, h * 0.30, h * 0.30, h * 0.30, WALL_D, width=0)
    # window, top right: a rounded rectangle with two flat panes
    c.rrect(w * 0.62, h * 0.055, w * 0.93, h * 0.235, w * 0.03, (214, 233, 240), width=7)
    c.line([(w * 0.775, h * 0.06), (w * 0.775, h * 0.23)], INK, 7)
    c.line([(w * 0.63, h * 0.145), (w * 0.92, h * 0.145)], INK, 7)
    # shelf, left, with three books
    c.rrect(w * 0.04, h * 0.185, w * 0.34, h * 0.205, w * 0.006, (198, 164, 120), width=6)
    for i, col in enumerate([(226, 96, 88), (110, 160, 214), (222, 182, 84)]):
        c.rrect(w * (0.075 + i * 0.058), h * 0.135, w * (0.122 + i * 0.058), h * 0.19,
                w * 0.006, col, width=6)
    # floor
    c.d.rectangle([0, h * 0.965 * 3, w * 3, h * 3], fill=FLOOR + (255,))
    return c.out(w, h)


# ------------------------------------------------------------------ the boy
@dataclass
class Face:
    mood: str = "happy"       # happy | excited | sad | proud | pleading | wow
    mouth: int = 0            # 0 shut | 1 half | 2 wide | 3 sad-open
    blink: float = 1.0        # 1 open, 0 shut
    brow: float = 0.0         # -1 down/worried .. +1 up/delighted
    look: float = 0.0         # -1 left .. +1 right (pupils only)


def draw_boy(W, H, face: Face, bob=0.0, arm_l=0.0, arm_r=0.0, ss=3):
    """One frame of the boy. Coordinates are fractions of the frame.

    `bob` lifts the whole rig (for excited jumps), `arm_*` are 0..1 raise.
    """
    c = C(W, H, ss)
    lw = max(5, int(round(W * 0.0075)))       # bold, uniform
    cx = W * 0.5
    bobp = bob * H * 0.045

    # ---- body proportions: head is ~40% of his height, that is the cuteness
    head_cy = H * 0.385 + bobp
    head_r = W * 0.255
    body_top = head_cy + head_r * 0.80
    body_w = head_r * 1.22
    body_bot = H * 1.02

    # ---- hoodie body (small, rounded)
    c.poly([(cx - body_w, body_bot), (cx - body_w * 0.96, body_top + head_r * 0.10),
            (cx - body_w * 0.52, body_top - head_r * 0.10),
            (cx + body_w * 0.52, body_top - head_r * 0.10),
            (cx + body_w * 0.96, body_top + head_r * 0.10), (cx + body_w, body_bot)],
           YELLOW, width=lw)
    # hood bunched behind the neck
    c.ell(cx, body_top + head_r * 0.02, body_w * 0.52, head_r * 0.20, HOOD, width=lw)
    # kangaroo pocket
    c.poly([(cx - body_w * 0.44, H * 0.78 + bobp), (cx + body_w * 0.44, H * 0.78 + bobp),
            (cx + body_w * 0.34, H * 0.90 + bobp), (cx - body_w * 0.34, H * 0.90 + bobp)],
           YELLOW_D, width=lw)

    # ---- arms: two rounded tubes, sockets at the shoulders
    for side in (-1, 1):                      # shoulder caps, drawn under the sleeves
        sx0 = cx + side * body_w * 1.00
        sy0 = body_top + head_r * 0.14
        c.ell(sx0, sy0, W * 0.058, H * 0.040, YELLOW, width=lw)
    for side, lift in ((-1, arm_l), (1, arm_r)):
        # socket sits AT the body edge, not inside it, or a raised arm leaves a
        # notch where the sleeve no longer covers the shoulder
        sx = cx + side * body_w * 1.00
        sy = body_top + head_r * 0.14
        ex = sx + side * (body_w * 0.16 + body_w * 0.26 * lift)
        ey = sy + H * 0.115 - H * 0.115 * lift
        hx = ex + side * (body_w * 0.10 + body_w * 0.42 * lift)
        hy = ey + H * 0.115 - H * 0.175 * lift
        c.poly([(sx - W * 0.052, sy - H * 0.014), (ex - W * 0.045, ey - H * 0.014),
                (ex + W * 0.048, ey + H * 0.012), (sx + W * 0.050, sy + H * 0.026)],
               YELLOW, width=lw)
        c.poly([(ex - W * 0.045, ey - H * 0.014), (hx - W * 0.040, hy - H * 0.012),
                (hx + W * 0.040, hy + H * 0.014), (ex + W * 0.048, ey + H * 0.014)],
               YELLOW, width=lw)
        c.ell(hx, hy + H * 0.012, W * 0.048, H * 0.034, SKIN, width=lw)

    # ---- head
    c.ell(cx, head_cy, head_r, head_r * 1.02, SKIN, width=lw)
    # ears
    for side in (-1, 1):
        c.ell(cx + side * head_r * 0.99, head_cy + head_r * 0.10,
              head_r * 0.13, head_r * 0.16, SKIN, width=lw)

    # ---- beanie: a dome with a rolled brim, sitting low over the forehead
    dome = []
    for i in range(40):
        a = math.pi + math.pi * i / 39
        dome.append((cx + math.cos(a) * head_r * 1.01,
                     head_cy - head_r * 0.10 + math.sin(a) * head_r * 0.98))
    c.poly(dome, RED, width=lw)
    c.rrect(cx - head_r * 1.03, head_cy - head_r * 0.30, cx + head_r * 1.03,
            head_cy + head_r * 0.02, head_r * 0.14, RED_D, width=lw)
    # the pom
    c.ell(cx, head_cy - head_r * 1.14, head_r * 0.17, head_r * 0.17, RED_D, width=lw)
    # knit lines on the brim
    for i in range(-3, 4):
        c.line([(cx + i * head_r * 0.28, head_cy - head_r * 0.28),
                (cx + i * head_r * 0.28, head_cy - head_r * 0.005)], (150, 30, 26), 5)

    # ---- eyes: big, round, high contrast. blink slides a skin lid down.
    eye_dx = head_r * 0.40
    eye_cy = head_cy + head_r * 0.16
    eye_r = head_r * 0.245
    if face.blink > 0.5:
        for side in (-1, 1):
            c.ell(cx + side * eye_dx, eye_cy, eye_r, eye_r * 1.06, WHITE, width=lw)
            pr = eye_r * (0.52 if face.mood in ("wow", "excited") else 0.46)
            c.ell(cx + side * eye_dx + face.look * eye_r * 0.28,
                  eye_cy + eye_r * 0.04, pr, pr * 1.06, INK, width=0)
            # one specular dot: the only highlight in the whole style
            c.ell(cx + side * eye_dx + face.look * eye_r * 0.28 - pr * 0.34,
                  eye_cy - pr * 0.36, pr * 0.30, pr * 0.30, WHITE, width=0)
    else:
        for side in (-1, 1):
            c.arc(cx + side * eye_dx, eye_cy, eye_r * 0.9, 200, 340, INK, lw)

    # ---- brows: float above the eye, never touching
    brow_y = eye_cy - eye_r * 1.55 - face.brow * head_r * 0.10
    for side in (-1, 1):
        tilt = 0.0
        if face.mood in ("sad", "pleading"):
            tilt = side * head_r * 0.055          # inner ends up = worried
        if face.mood in ("excited", "wow"):
            tilt = -side * head_r * 0.030         # outer ends up = delighted
        c.line([(cx + side * eye_dx - head_r * 0.16, brow_y + tilt),
                (cx + side * eye_dx + head_r * 0.16, brow_y - tilt)], INK, int(lw * 0.85))

    # ---- nose: a tick, never modelled
    c.arc(cx + face.look * 6, head_cy + head_r * 0.43, head_r * 0.07, 20, 150, INK, int(lw * 0.7))

    # ---- mouth: four discrete flaps
    my = head_cy + head_r * 0.63
    if face.mouth == 0:
        c.arc(cx, my - head_r * 0.06, head_r * 0.20, 20, 160, INK, int(lw * 0.9))
    elif face.mouth == 1:
        c.poly([(cx - head_r * 0.15, my - head_r * 0.05), (cx + head_r * 0.15, my - head_r * 0.05),
                (cx + head_r * 0.09, my + head_r * 0.10), (cx - head_r * 0.09, my + head_r * 0.10)],
               MOUTH, width=int(lw * 0.8))
    elif face.mouth == 2:
        c.poly([(cx - head_r * 0.19, my - head_r * 0.08), (cx + head_r * 0.19, my - head_r * 0.08),
                (cx + head_r * 0.12, my + head_r * 0.20), (cx - head_r * 0.12, my + head_r * 0.20)],
               MOUTH, width=int(lw * 0.8))
        c.ell(cx, my + head_r * 0.13, head_r * 0.10, head_r * 0.055, TONGUE, width=0)
    else:  # sad / open
        c.poly([(cx - head_r * 0.13, my - head_r * 0.02), (cx + head_r * 0.13, my - head_r * 0.02),
                (cx + head_r * 0.08, my + head_r * 0.13), (cx - head_r * 0.08, my + head_r * 0.13)],
               MOUTH, width=int(lw * 0.8))

    # ---- cheeks, only when delighted
    if face.mood in ("excited", "wow", "proud"):
        for side in (-1, 1):
            c.ell(cx + side * head_r * 0.68, head_cy + head_r * 0.40,
                  head_r * 0.16, head_r * 0.10, CHEEK, width=0)

    return c.out(W, H)


if __name__ == "__main__":
    W, H = 540, 960
    room = build_room(W, H)
    tiles = []
    combos = [
        ("happy 0", Face("happy", 0, 1.0, 0.0)),
        ("talk 1", Face("happy", 1, 1.0, 0.2)),
        ("talk 2", Face("excited", 2, 1.0, 0.6)),
        ("blink", Face("happy", 0, 0.0, 0.0)),
        ("sad", Face("sad", 3, 1.0, -0.8)),
        ("wow", Face("wow", 2, 1.0, 1.0)),
    ]
    for i, (nm, f) in enumerate(combos):
        frame = room.copy()
        boy = draw_boy(W, H, f, bob=0.35 if i == 5 else 0.0,
                       arm_l=0.9 if i in (2, 5) else 0.0, arm_r=0.0)
        frame.alpha_composite(boy)
        d = ImageDraw.Draw(frame)
        d.text((14, 14), nm, fill=(0, 0, 0))
        tiles.append(frame.convert("RGB"))
    sheet = Image.new("RGB", (W * 3, H * 2))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 3) * W, (i // 3) * H))
    sheet.save(os.path.join(BUILD, "_vlog_expressions.png"))
    print("->build/_vlog_expressions.png")
