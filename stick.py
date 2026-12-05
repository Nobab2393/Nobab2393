"""Cinematic stickman rig — style_ref/STYLE_STICKMAN.md.

A stick figure is not a small cartoon body. It is a skeleton drawn as strokes:
round head, one line of spine, four line segments per limb, small oval hands and
feet. The existing rig.py/char.py draws filled clothed torsos and cannot be
talked into being a stickman, so this is its own renderer.

The whole trick to "no frozen frames" is that the pose is a pure function of
time: every call recomputes breathing, sway, blink and mouth. Nothing is cached
as an image and translated.

    .venv/bin/python stick.py          -> build/_stick_sheet.png
"""
import math
import os
import sys
from dataclasses import dataclass, field

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
os.makedirs(BUILD, exist_ok=True)

TAU = math.tau

# ------------------------------------------------------------------ palette
INK = (18, 17, 22)
PAPER = (252, 250, 246)

# One identifier per character, never changed. High contrast against each other.
HERO = (58, 132, 255)      # electric blue
VILLAIN = (232, 48, 58)    # signal red
FRIEND = (46, 196, 116)    # mint green
NEUTRAL = (52, 50, 58)
FATHER = (46, 196, 116)    # the father, flashback only


def lerp(a, b, t):
    return a + (b - a) * t


def vlerp(p, q, t):
    return (lerp(p[0], q[0], t), lerp(p[1], q[1], t))


def clamp01(v):
    return 0.0 if v < 0 else (1.0 if v > 1 else v)


def smoothstep(a, b, x):
    if b == a:
        return 0.0
    t = clamp01((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def ease(t):
    t = clamp01(t)
    return t * t * (3 - 2 * t)


def rot(p, ang):
    c, s = math.cos(ang), math.sin(ang)
    return (p[0] * c - p[1] * s, p[0] * s + p[1] * c)


def add(p, q, k=1.0):
    return (p[0] + q[0] * k, p[1] + q[1] * k)


# ------------------------------------------------------------------ the rig
@dataclass
class Figure:
    """Bone lengths as fractions of figure height. A stickman is ~4.5 heads."""
    key: str = "hero"
    colour: tuple = HERO
    height: float = 700.0
    # proportions (of height)
    head_r: float = 0.072          # -> 1/(2*0.072) = 6.9 heads; stickmen read
                                   #    better slim, so this is a tall figure
    neck: float = 0.045
    torso: float = 0.275
    upper_arm: float = 0.140
    fore_arm: float = 0.130
    thigh: float = 0.230
    shin: float = 0.215
    shoulder_w: float = 0.075      # half-width at the shoulder joints
    hip_w: float = 0.040
    stroke: float = 0.0125         # line weight as a fraction of height
    identifier: str = "cap"        # cap | band | none


@dataclass
class Pose:
    """Joint angles in radians, plus small offsets. Y grows DOWNWARD.

    Angles are measured from straight-down for the legs and from straight-down
    for the arms too, so 0 = limb hanging. Positive swings the limb forward
    (toward -x if the figure faces +x); we keep a `face` sign instead of
    mirroring geometry, so a figure can turn without being redrawn.
    """
    hip: tuple = (0.0, 0.0)        # root offset
    lean: float = 0.0              # torso lean, +forward
    head_turn: float = 0.0         # -1..1, turns the face
    head_tilt: float = 0.0
    # legs: (thigh, knee) angles, 0 = hanging
    # (thigh_angle, knee_bend). knee_bend is ADDED to the thigh: 0 = straight leg,
    # positive = shin swings forward. Never bake a constant in here — a non-zero
    # default silently folds every standing pose inward.
    leg_n: tuple = (0.16, 0.0)
    leg_f: tuple = (-0.16, 0.0)
    # arms: (upper, fore) angles, 0 = hanging
    arm_n: tuple = (-0.14, 0.18)   # never exactly 0: an arm on the spine vanishes
    arm_f: tuple = (0.14, 0.18)
    blink: float = 1.0             # 1 open, 0 closed
    mouth: float = 0.0             # 0..1 openness
    mouth_shape: str = "line"      # line | smile | frown | shock
    brow: float = 0.0              # -1 angry .. +1 raised
    face: int = 1                  # +1 faces right, -1 faces left
    squash: float = 1.0            # 1 normal; <1 landing squash
    foot_targets: tuple = None     # ((x,y),(x,y)) in screen px: near, far


def solve_leg(hip, foot, thigh, shin, bend=1.0):
    """IK: given a hip joint and a FOOT TARGET, return (knee, thigh_angle, shin_angle).

    Angles are 0 = straight down, positive = forward. This is the only correct way
    to build a walk: specify where the foot is on the ground, let the knee follow.
    Specifying joint angles instead lets the foot drift and the figure skates.
    """
    dx, dy = foot[0] - hip[0], foot[1] - hip[1]
    d = math.hypot(dx, dy)
    d = max(1e-3, min(d, (thigh + shin) * 0.995))
    a = (thigh * thigh - shin * shin + d * d) / (2 * d)
    h = math.sqrt(max(0.0, thigh * thigh - a * a))
    ux, uy = dx / max(1e-3, math.hypot(dx, dy)), dy / max(1e-3, math.hypot(dx, dy))
    mx, my = hip[0] + ux * a, hip[1] + uy * a
    px, py = -uy * bend, ux * bend          # knee bows forward (+y-down => -ux)
    knee = (mx + px * h, my + py * h)
    thigh_ang = math.atan2(knee[0] - hip[0], max(1e-6, knee[1] - hip[1]))
    shin_ang = math.atan2(foot[0] - knee[0], max(1e-6, foot[1] - knee[1]))
    return knee, thigh_ang, shin_ang


def ik_leg(hip, foot, l1, l2, bend=1.0):
    """Two-bone IK: returns the knee. bend +1 = knee forward."""
    dx, dy = foot[0] - hip[0], foot[1] - hip[1]
    d = min(math.hypot(dx, dy), (l1 + l2) * 0.995)
    if d < 1e-4:
        return (hip[0], hip[1] + l1)
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    mx, my = hip[0] + ux * a, hip[1] + uy * a
    px, py = -uy, ux
    return (mx + px * h * bend, my + py * h * bend)


# ------------------------------------------------------------------ walk
def walk_cycle(phase, stride=0.235, lift=0.070):
    """The four poses, as foot targets in figure-height units, y down.

    CONTACT  -> front foot lands, back foot toe-off
    DOWN     -> weight drops onto the front foot
    PASSING  -> swing leg passes under the hip
    UP       -> hip at its highest, pushing off

    Returns (foot_near, foot_far, hip_dy) where hip_dy is the vertical bob.
    """
    p = phase % 1.0

    def one(ph):
        """One foot's cycle; ph=0 at contact."""
        ph = ph % 1.0
        if ph < 0.5:                          # STANCE: planted, slides back relative to hip
            u = ph / 0.5
            x = lerp(stride * 0.5, -stride * 0.5, u)
            y = 0.0
            # heel-toe roll: the foot lifts its heel as it passes back
            if u > 0.62:
                y = -0.012 * smoothstep(0.62, 1.0, u)
        else:                                  # SWING: lift, travel forward, reach
            u = (ph - 0.5) / 0.5
            x = lerp(-stride * 0.5, stride * 0.5, ease(u))
            y = -lift * math.sin(u * math.pi)
        return (x, y)

    fn = one(p)
    ff = one(p + 0.5)
    # two bobs per cycle: lowest at contact, highest at passing
    hip_dy = -0.012 + 0.024 * abs(math.sin(p * TAU))
    return fn, ff, hip_dy


# ------------------------------------------------------------------ drawing
class Pen:
    """Draws at supersample then resolves. Stroke weights must survive the
    downscale identically on every part, or the figure looks assembled."""

    def __init__(self, w, h, ss=3):
        self.w, self.h, self.ss = w, h, ss
        self.img = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def line(self, pts, colour, width):
        s = self.ss
        p = [(x * s, y * s) for x, y in pts]
        w = max(1, int(width * s))
        self.d.line(p, fill=tuple(colour) + (255,), width=w, joint="curve")
        r = w / 2
        for x, y in p:                      # round caps, so joints do not notch
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=tuple(colour) + (255,))

    def blob(self, pts, colour):
        self.d.polygon([(x * self.ss, y * self.ss) for x, y in pts],
                       fill=tuple(colour) + (255,))

    def ell(self, cx, cy, rx, ry, colour, outline=None, width=0):
        s = self.ss
        b = [(cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s]
        self.d.ellipse(b, fill=tuple(colour) + (255,))
        if outline:
            self.d.ellipse(b, outline=tuple(outline) + (255,), width=max(1, int(width * s)))

    def arc(self, cx, cy, r, a0, a1, colour, width):
        s = self.ss
        self.d.arc([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s],
                   a0, a1, fill=tuple(colour) + (255,), width=max(1, int(width * s)))

    def out(self):
        return self.img.resize((self.w, self.h), Image.LANCZOS)


def draw_figure(W, H, fig: Figure, pose: Pose, origin=None, scale=1.0):
    """Draw one figure. `origin` is where the hip lands on screen.

    Returns (rgba_image, joint_dict) — the joints are returned so effects
    (impact sparks, rim light, dust) can be anchored to the real hand or foot
    instead of guessed coordinates.
    """
    P = fig.height * scale
    sw = fig.stroke * P
    ox, oy = origin if origin else (W * 0.5, H * 0.60)
    pen = Pen(W, H)

    # --- resolve the skeleton
    hip = (ox + pose.hip[0], oy + pose.hip[1])
    lean = pose.lean
    up = rot((0, -1), lean)                       # unit "up" along the spine
    neck = add(hip, up, fig.torso * P)
    head_c = add(neck, up, (fig.neck + fig.head_r) * P)

    def limb(root, angle, length, base_ang=0.0):
        a = base_ang + angle
        return add(root, rot((0, 1), a), length)

    # legs: when foot targets are supplied, solve IK so the feet land where the
    # gait function says. Otherwise fall back to explicit joint angles.
    feet = []
    knees = []
    targets = pose.foot_targets
    for side, ang, dx in ((1, pose.leg_n, fig.hip_w), (-1, pose.leg_f, -fig.hip_w)):
        hip_j = add(hip, rot((1, 0), lean), dx * P)
        if targets is not None:
            tgt = targets[0 if side == 1 else 1]
            knee, ta, sa = solve_leg(hip_j, tgt, fig.thigh * P, fig.shin * P,
                                     bend=1.0 if side == 1 else 1.0)
            knees.append(knee)
            feet.append(tgt)
        else:
            thigh_end = limb(hip_j, ang[0], fig.thigh * P, lean)
            foot = limb(thigh_end, ang[0] + ang[1], fig.shin * P, lean)
            knees.append(thigh_end)
            feet.append(foot)

    # arms
    shoulders = []
    elbows = []
    hands = []
    for side, ang, dx in ((1, pose.arm_n, fig.shoulder_w), (-1, pose.arm_f, -fig.shoulder_w)):
        sh = add(neck, rot((1, 0), lean), dx * P)
        sh = add(sh, up, -0.02 * P)
        elbow = limb(sh, ang[0], fig.upper_arm * P, lean)
        hand = limb(elbow, ang[0] + ang[1], fig.fore_arm * P, lean)
        shoulders.append(sh)
        elbows.append(elbow)
        hands.append(hand)

    # --- draw back-to-front: far limbs, torso, near limbs, head
    back = pen
    col_back = tuple(int(c * 0.72) for c in fig.colour)

    far = 1 if pose.face > 0 else 0
    near = 0 if pose.face > 0 else 1

    # far arm + far leg, dimmed to sit behind
    back.line([shoulders[far], elbows[far], hands[far]], col_back, sw)
    back.line([add(hip, rot((1, 0), lean), (-1 if far else 1) * fig.hip_w * P),
               knees[far], feet[far]], col_back, sw)
    back.ell(feet[far][0], feet[far][1], sw * 1.05, sw * 0.62, col_back)

    # torso: spine + shoulder bar + hip bar
    # the spine must run from the hip BAR to the neck, or a gap opens at the pelvis
    pen.line([hip, neck], fig.colour, sw)
    pen.line([(hip[0], hip[1] - sw * 0.2), (hip[0], hip[1] + sw * 0.1)], fig.colour, sw)
    pen.line([shoulders[0], shoulders[1]], fig.colour, sw * 0.92)
    pen.line([add(hip, rot((1, 0), lean), -fig.hip_w * P),
              add(hip, rot((1, 0), lean), fig.hip_w * P)], fig.colour, sw * 0.92)

    # near leg + near arm
    pen.line([add(hip, rot((1, 0), lean), (1 if near == 0 else -1) * fig.hip_w * P),
              knees[near], feet[near]], fig.colour, sw)
    pen.ell(feet[near][0], feet[near][1], sw * 1.15, sw * 0.70, fig.colour)
    pen.line([shoulders[near], elbows[near], hands[near]], fig.colour, sw)
    pen.ell(hands[near][0], hands[near][1], sw * 0.95, sw * 0.95, fig.colour)

    # identifier: a cap or band in the same colour, always on the head
    if fig.identifier == "cap":
        pen.ell(head_c[0], head_c[1] - fig.head_r * P * 0.55,
                fig.head_r * P * 1.02, fig.head_r * P * 0.58, fig.colour)
        pen.line([(head_c[0] - pose.face * fig.head_r * P * 0.9, head_c[1] - fig.head_r * P * 0.5),
                  (head_c[0] + pose.face * fig.head_r * P * 1.25, head_c[1] - fig.head_r * P * 0.52)],
                 fig.colour, sw * 1.3)
    elif fig.identifier == "band":
        pen.line([(head_c[0] - fig.head_r * P * 0.95, head_c[1] - fig.head_r * P * 0.35),
                  (head_c[0] + fig.head_r * P * 0.95, head_c[1] - fig.head_r * P * 0.35)],
                 fig.colour, sw * 1.5)

    # head: white disc with a rim in the identifier colour — the rim is the
    # "rim light" in its simplest form and is what keeps a stick head from
    # disappearing into a dark background
    hr = fig.head_r * P
    pen.ell(head_c[0], head_c[1], hr, hr, PAPER, outline=fig.colour, width=sw * 0.85)

    # face
    fx = head_c[0] + pose.face * hr * 0.30 + pose.head_turn * hr * 0.12
    fy = head_c[1] + hr * 0.05
    er = hr * 0.155
    if pose.blink > 0.5:
        pen.ell(fx - hr * 0.26, fy - hr * 0.05, er, er * 1.12, INK)
        pen.ell(fx + hr * 0.26, fy - hr * 0.05, er, er * 1.12, INK)
    else:
        pen.line([(fx - hr * 0.26 - er, fy - hr * 0.05), (fx - hr * 0.26 + er, fy - hr * 0.05)], INK, sw * 0.62)
        pen.line([(fx + hr * 0.26 - er, fy - hr * 0.05), (fx + hr * 0.26 + er, fy - hr * 0.05)], INK, sw * 0.62)

    # brows
    by = fy - hr * 0.30 - pose.brow * hr * 0.10
    for s in (-1, 1):
        pen.line([(fx + s * hr * 0.26 - hr * 0.16, by + s * pose.brow * hr * 0.03),
                  (fx + s * hr * 0.26 + hr * 0.16, by - s * pose.brow * hr * 0.03)],
                 INK, sw * 0.58)

    # mouth
    my = fy + hr * 0.42
    m = clamp01(pose.mouth)
    if pose.mouth_shape == "shock":
        pen.ell(fx, my + hr * 0.04, hr * 0.14, hr * (0.10 + 0.16 * m), INK)
    elif pose.mouth_shape == "smile":
        pen.arc(fx, my - hr * 0.10, hr * 0.22, 20, 160, INK, sw * 0.62)
        if m > 0.05:
            pen.ell(fx, my + hr * 0.05, hr * 0.15, hr * 0.10 * m, INK)
    elif pose.mouth_shape == "frown":
        pen.arc(fx, my + hr * 0.16, hr * 0.20, 200, 340, INK, sw * 0.62)
    else:
        if m < 0.08:
            pen.line([(fx - hr * 0.18, my), (fx + hr * 0.18, my)], INK, sw * 0.62)
        else:
            pen.ell(fx, my + hr * 0.02, hr * 0.17, hr * (0.06 + 0.16 * m), INK)

    joints = {"hip": hip, "neck": neck, "head": head_c,
              "knees": knees, "feet": feet, "elbows": elbows, "hands": hands,
              "shoulders": shoulders}
    return pen.out(), joints


# ------------------------------------------------------------------ character sheet
def sheet(path):
    """Step 1 of the workflow: show colours and face states before animating.

    Laid out as a grid — one row per character, one column per pose — because the
    first attempt stacked poses by y-offset and every figure overlapped the next.
    """
    W, H = 1800, 1240
    img = Image.new("RGB", (W, H), (30, 30, 34))
    d = ImageDraw.Draw(img)
    fh = 250.0

    cast = [("HERO · blue", HERO, "cap"), ("VILLAIN · red", VILLAIN, "band"),
            ("FRIEND · green", FRIEND, "none")]

    poses = [
        ("standing", Pose()),
        ("walk · contact", Pose(leg_n=(0.46, -0.38), leg_f=(-0.40, 0.08),
                                arm_n=(-0.44, 0.14), arm_f=(0.42, 0.12), lean=0.05)),
        ("walk · passing", Pose(leg_n=(0.04, -0.55), leg_f=(0.10, -0.62),
                                arm_n=(-0.12, 0.18), arm_f=(0.10, 0.16), lean=0.03)),
        ("run", Pose(leg_n=(0.78, -0.55), leg_f=(-0.62, 0.55),
                     arm_n=(-0.95, 0.45), arm_f=(0.85, 0.40), lean=0.34)),
        ("talk", Pose(arm_n=(-1.05, -1.15), arm_f=(0.22, -0.30), mouth=0.5,
                      mouth_shape="line", brow=0.25)),
        ("shock", Pose(arm_n=(-1.55, -0.70), arm_f=(-1.40, -0.80), mouth=1.0,
                       mouth_shape="shock", brow=1.0, leg_n=(0.14, -0.12))),
    ]
    col0, cw = 210, 250
    for ri, (nm, col, ident) in enumerate(cast):
        oy = 190 + ri * 350
        d.text((24, oy - 24), nm, fill=col)
        for ci, (pname, ps) in enumerate(poses):
            ox = col0 + ci * cw
            f = Figure(nm, col, fh, identifier=ident)
            p = Pose(**ps.__dict__)
            im, _ = draw_figure(W, H, f, p, origin=(ox, oy))
            img.paste(im, (0, 0), im)
            if ri == 0:
                d.text((ox - 46, 104), pname, fill=(185, 185, 195))

    # face states, in their own column
    fx0 = col0 + len(poses) * cw + 40
    d.text((fx0, 104), "face states", fill=(185, 185, 195))
    states = [("open", Pose(blink=1.0)), ("blink", Pose(blink=0.0)),
              ("raised", Pose(brow=1.0)), ("angry", Pose(brow=-1.0)),
              ("smile", Pose(mouth_shape="smile", mouth=0.30)),
              ("shock", Pose(mouth_shape="shock", mouth=1.0)),
              ("frown", Pose(mouth_shape="frown", brow=-0.6))]
    for i, (nm, ps) in enumerate(states):
        oy = 175 + i * 155
        f = Figure("hero", HERO, 150, identifier="cap")
        im, _ = draw_figure(W, H, f, ps, origin=(fx0 + 40, oy))
        img.paste(im, (0, 0), im)
        d.text((fx0 + 96, oy - 12), nm, fill=(205, 205, 215))
    img.save(path)
    return path


if __name__ == "__main__":
    print("sheet ->", sheet(os.path.join(BUILD, "_stick_sheet.png")))
