"""Orko: one fixed bright-blue cinematic stick figure.

A single jointed rig is used for the sheet, approval test and final film.
Legs use the same planted-contact/velocity-matched swing model throughout;
only gestures, expressions and camera change.
"""
import math
from PIL import Image, ImageDraw

SS = 2
CANVAS_W, CANVAS_H = 560, 1000
GROUND = 950
STRIDE = 200
BLUE = (37, 145, 246, 255)
BLUE_DARK = (13, 70, 137, 255)
BLUE_LIGHT = (104, 197, 255, 255)
HAIR = (7, 19, 31, 255)
WHITE = (248, 252, 255, 255)
INK = (5, 22, 42, 255)


def clamp(x):
    return max(0.0, min(1.0, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def rot(p, pivot, deg):
    a = math.radians(deg)
    x, y = p[0] - pivot[0], p[1] - pivot[1]
    return (pivot[0] + x * math.cos(a) - y * math.sin(a),
            pivot[1] + x * math.sin(a) + y * math.cos(a))


def ik(a, b, l1, l2, bend=1):
    dx, dy = b[0] - a[0], b[1] - a[1]
    distance = max(1.0, math.hypot(dx, dy))
    dist = min(distance, l1 + l2 - .01)
    ux, uy = dx / distance, dy / distance
    along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - along * along))
    return (a[0] + ux * along - bend * uy * h,
            a[1] + uy * along + bend * ux * h)


def blink(t, phase=0):
    q = (t + phase) % 3.35
    if q < .045:
        return 1
    if q < .125:
        return 2
    if q < .175:
        return 1
    return 0


def walk_root(start, height, cycles, u):
    return start + STRIDE * (height / 1000.0) * cycles * clamp(u)


def foot_pose(phase, walking=True):
    if not walking:
        return 0.0, 0.0
    q = phase % 1.0
    if q < .62:
        return STRIDE * (.31 - q), 0.0
    u = (q - .62) / .38
    h00 = 2 * u**3 - 3 * u**2 + 1
    h10 = u**3 - 2 * u**2 + u
    h01 = -2 * u**3 + 3 * u**2
    h11 = u**3 - u**2
    x = (-.31 * h00 - .38 * h10 + .31 * h01 - .38 * h11) * STRIDE
    return x, 96 * math.sin(math.pi * u) ** 1.12


def expression(d, head, look, eyes, mood, P, W, rim):
    hx, hy = head
    for idx, ex in enumerate((hx - 31, hx + 31)):
        ey = hy - 6
        brow = 0
        if mood == 'focused':
            brow = 9 if idx == 0 else -5
        elif mood in ('shocked', 'scared'):
            brow = -8 if idx == 0 else 8
        elif mood == 'confident':
            brow = 5 if idx == 0 else -5
        d.line([P(ex - 19, ey - 37 + brow), P(ex + 18, ey - 39 - brow)],
               fill=BLUE_DARK, width=W(6), joint='curve')
        if eyes == 2:
            d.arc([P(ex - 22, ey - 15), P(ex + 22, ey + 18)], 15, 165,
                  fill=WHITE, width=W(5))
            continue
        openness = .38 if eyes == 1 else 1.0
        if mood in ('shocked', 'scared'):
            openness = 1.16
        elif mood == 'focused':
            openness = .70 if idx == 1 else .90
        ew, eh = 23, 29 * openness
        d.ellipse([P(ex - ew, ey - eh), P(ex + ew, ey + eh)], fill=WHITE)
        if eyes == 0:
            px = ex + look * 7
            py = ey + (4 if mood == 'scared' else 0)
            pr = 8 if mood not in ('shocked', 'scared') else 7
            d.ellipse([P(px - pr, py - pr), P(px + pr, py + pr)], fill=INK)
            d.ellipse([P(px - 2, py - 3), P(px + 2, py + 1)], fill=(222, 246, 255, 255))
        if eyes == 1:
            d.line([P(ex - 22, ey - 7), P(ex + 22, ey - 7)], fill=INK, width=W(6))
    my = hy + 44
    if mood in ('shocked', 'scared'):
        d.ellipse([P(hx - 20, my - 17), P(hx + 20, my + 27)], fill=INK)
        d.ellipse([P(hx - 11, my + 11), P(hx + 11, my + 22)], fill=(26, 94, 151, 255))
    elif mood == 'confident':
        d.arc([P(hx - 29, my - 20), P(hx + 29, my + 23)], 8, 170, fill=WHITE, width=W(5))
    elif mood == 'focused':
        d.line([P(hx - 18, my + 7), P(hx + 19, my + 3)], fill=INK, width=W(5))
    else:
        d.arc([P(hx - 21, my - 6), P(hx + 21, my + 16)], 10, 170, fill=INK, width=W(4))


def draw_orko(im, x, ground, height, t, mood='normal', eyes=None, gesture='rest',
              look=0, walking=False, phase=0, walk_blend=1.0, facing=1,
              rim=(119, 204, 241, 255), tremble=0, prev_gesture=None, gesture_mix=1.0):
    scale = height / 1000.0
    s = SS
    layer = Image.new('RGBA', (CANVAS_W * s, CANVAS_H * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def P(px, py):
        return ((px + CANVAS_W / 2) * s, py * s)

    def W(v):
        return max(1, round(v * s))

    def line(points, core=BLUE, width=18, rim_color=None):
        pts = [P(px, py) for px, py in points]
        d.line(pts, fill=rim_color or rim, width=W(width + 9), joint='curve')
        d.line(pts, fill=BLUE_DARK, width=W(width + 4), joint='curve')
        d.line(pts, fill=core, width=W(width), joint='curve')

    def joint(p, radius, core=BLUE, rim_color=None):
        px, py = P(*p)
        rr = radius * s
        d.ellipse((px - rr - W(4), py - rr - W(4), px + rr + W(4), py + rr + W(4)),
                  fill=rim_color or rim)
        d.ellipse((px - rr, py - rr, px + rr, py + rr), fill=core)

    phase = (phase or 0) % 1.0
    walk = clamp(walk_blend) if walking else 0.0
    bob = 8 * math.cos(4 * math.pi * (phase - .1)) * walk + (1 + 2.1 * math.sin(t * 1.7)) * (1 - walk)
    hip = (10 * math.sin(2 * math.pi * phase) * walk, 600 + bob)
    lean = 5 * walk * facing
    if gesture in ('shock', 'freeze'):
        lean = -8
    shoulder = (-8 * math.sin(2 * math.pi * phase) * walk + lean, 350 + bob * .72)
    neck = (shoulder[0] * .65, 315 + bob * .72)
    head = (neck[0] + look * 10, neck[1] - 91 + 2 * math.sin(t * .91))
    if tremble:
        head = (head[0] + math.sin(t * 41) * tremble, head[1] + math.cos(t * 37) * tremble * .6)

    legs = []
    rear_rim = tuple(round(c * .68) if i < 3 else c for i, c in enumerate(rim))
    for idx in (1, 0):
        offset = (0.0, .5)[idx]
        walk_fx, lift = foot_pose(phase + offset, walking)
        idle_fx = -28 if idx == 0 else 28
        fx = (walk_fx * walk + idle_fx * (1 - walk)) * facing
        lift *= walk
        foot = (fx, GROUND - lift)
        hip_joint = (hip[0] + (-17 if idx == 0 else 17), hip[1])
        knee_bend = -facing if walk > .05 else (1 if idx == 0 else -1)
        knee = ik(hip_joint, foot, 190, 190, knee_bend)
        leg_rim = rear_rim if idx == 1 else rim
        line([hip_joint, knee], width=20, rim_color=leg_rim)
        line([knee, foot], width=17, rim_color=leg_rim)
        joint(knee, 9, rim_color=leg_rim)
        q = (phase + offset) % 1.0
        heel_lift = toe_lift = 0.0
        if walking:
            if q < .62:
                if q < .12:
                    toe_lift = 12 * (1 - q / .12)
                elif q > .45:
                    heel_lift = 18 * smooth((q - .45) / .17)
            else:
                u = (q - .62) / .38
                toe_lift = (8 + 5 * u) * math.sin(math.pi * u)
                heel_lift = 4 * math.sin(math.pi * u)
        heel_lift *= walk; toe_lift *= walk
        toe = (foot[0] + 32 * facing, foot[1] - toe_lift)
        heel = (foot[0] - 23 * facing, foot[1] - heel_lift)
        line([heel, toe], width=14, rim_color=leg_rim)
        joint(toe, 7, rim_color=leg_rim)
        legs.append((knee, foot))

    line([hip, shoulder], width=27)
    line([shoulder, neck], width=17)

    swing = math.sin(2 * math.pi * phase) * 46 * walk
    arm_data = []

    def targets_for(g):
        if g == 'freeze':
            return {0: (-138, 476), 1: (138, 476)}
        if g == 'shock':
            return {0: (-155, 390), 1: (155, 390)}
        if g == 'inspect':
            return {1: (100 * facing, 388)}
        if g == 'dial':
            return {1: (142 * facing, 433)}
        if g == 'reach':
            return {0: (95 * facing, 455), 1: (138 * facing, 415)}
        if g == 'look_back':
            return {0: (-92, 560), 1: (115, 470)}
        return {}

    targets = targets_for(gesture)
    previous = targets_for(prev_gesture) if prev_gesture else targets
    mix = max(-.08, min(1.08, gesture_mix))
    for idx, side in enumerate((-1, 1)):
        sh = (shoulder[0] + side * 13, shoulder[1] + 8)
        arm_swing = (-swing if idx == 0 else swing)
        default_elbow = (sh[0] + side * 66 + arm_swing * .35, sh[1] + 79)
        default_hand = (sh[0] + side * 78 + arm_swing, sh[1] + 161 - abs(arm_swing) * .12)
        target = targets.get(idx)
        old = previous.get(idx)
        if mix < 1:
            current_hand = target if target is not None else default_hand
            previous_hand = old if old is not None else default_hand
            target = (previous_hand[0] + (current_hand[0] - previous_hand[0]) * mix,
                      previous_hand[1] + (current_hand[1] - previous_hand[1]) * mix)
        if target is not None:
            target = (target[0], target[1] + bob * .2)
            elbow = ik(sh, target, 126, 116, -side)
            hand = target
        else:
            elbow, hand = default_elbow, default_hand
        if tremble:
            hand = (hand[0] + math.sin(t * 43 + idx) * tremble,
                    hand[1] + math.cos(t * 39 + idx) * tremble)
            elbow = ik(sh, hand, 126, 116, -side)
        line([sh, elbow], width=18)
        line([elbow, hand], width=15)
        joint(elbow, 8)
        joint(hand, 10)
        arm_data.append((elbow, hand))

    # Fixed short swept hair, behind the bright-blue facial disc.
    hx, hy = head
    hair_back = [(hx - 80, hy - 46), (hx - 69, hy - 94), (hx - 27, hy - 117),
                 (hx + 36, hy - 113), (hx + 77, hy - 79), (hx + 88, hy - 29),
                 (hx + 72, hy + 18), (hx + 43, hy - 37), (hx - 52, hy - 31),
                 (hx - 78, hy + 7)]
    hp = [P(a, b) for a, b in hair_back]
    d.polygon(hp, fill=HAIR)
    d.line(hp + [hp[0]], fill=rim, width=W(4), joint='curve')
    joint(head, 82, BLUE)
    d.ellipse([P(hx - 82, hy - 82), P(hx + 82, hy + 82)], fill=BLUE, outline=rim, width=W(5))
    d.chord([P(hx - 84, hy - 106), P(hx + 84, hy + 22)], 180, 360, fill=HAIR)
    d.polygon([P(hx - 76, hy - 52), P(hx - 51, hy - 90), P(hx + 8, hy - 105),
               P(hx + 62, hy - 80), P(hx + 79, hy - 49), P(hx + 28, hy - 66),
               P(hx + 4, hy - 42), P(hx - 34, hy - 68)], fill=HAIR)
    d.arc([P(hx - 64, hy - 96), P(hx + 61, hy - 20)], 205, 328, fill=(36, 69, 91, 255), width=W(7))

    if eyes is None:
        eyes = blink(t, .6)
    expression(d, head, look, eyes, mood, P, W, rim)

    final_w, final_h = round(CANVAS_W * scale), round(CANVAS_H * scale)
    sprite = layer.resize((final_w, final_h), Image.Resampling.LANCZOS)
    left = round(x - CANVAS_W * scale / 2)
    top = round(ground - GROUND * scale)
    im.alpha_composite(sprite, (left, top))
    return {
        'head': (x + head[0] * scale, top + head[1] * scale),
        'hip': (x + hip[0] * scale, top + hip[1] * scale),
        'knees': [(x + k[0] * scale, top + k[1] * scale) for k, _ in legs],
        'feet': [(x + f[0] * scale, top + f[1] * scale) for _, f in legs],
        'hands': [(x + h[0] * scale, top + h[1] * scale) for _, h in arm_data],
        'scale': scale,
    }


def magnifier(im, hand, scale, angle=0, rim=(161, 224, 246, 255)):
    """Fixed brass/silver magnifying prop attached to Orko's right hand."""
    x, y = hand
    r = round(54 * scale)
    handle = round(86 * scale)
    a = math.radians(angle)
    end = (x + math.cos(a) * handle, y + math.sin(a) * handle)
    d = ImageDraw.Draw(im, 'RGBA')
    d.line((x, y, end[0], end[1]), fill=(24, 30, 34, 255), width=round(15 * scale))
    d.line((x, y, end[0], end[1]), fill=(146, 131, 85, 255), width=round(8 * scale))
    d.ellipse((x - r, y - r, x + r, y + r), fill=(80, 185, 208, 55),
              outline=(187, 211, 207, 255), width=max(3, round(6 * scale)))
    d.arc((x - r * .72, y - r * .72, x + r * .72, y + r * .72), 195, 325,
          fill=(224, 251, 255, 210), width=max(2, round(4 * scale)))


if __name__ == '__main__':
    im = Image.new('RGBA', (540, 960), (18, 25, 32, 255))
    draw_orko(im, 270, 900, 880, 1.0, mood='focused', gesture='inspect', look=1)
    im.convert('RGB').save('orko-rig-smoke.png')
