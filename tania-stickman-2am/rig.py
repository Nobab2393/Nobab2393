"""Fully jointed black cinematic stick figures with fixed identity accents.

The same procedural rig is used in the sheet, motion test and every film shot.
No character artwork is swapped between poses or scenes.
"""
import math
from PIL import Image, ImageDraw

SS = 2
CANVAS_W, CANVAS_H = 560, 1000
GROUND = 950
STRIDE = 200
BLACK = (7, 9, 13, 255)
DARK = (19, 23, 29, 255)
HAIR = (15, 21, 27, 255)
HAIR_SHADE = (31, 42, 50, 255)
HAIR_SHINE = (69, 88, 99, 255)
WHITE = (248, 250, 246, 255)
ACCENT = {
    'tania': (40, 157, 255, 255),   # fixed blue hair ribbon
    'meem': (255, 105, 174, 255),   # fixed pink hair ribbon
    'husband': (255, 142, 42, 255), # fixed orange cap
    'father': (224, 226, 218, 255), # fixed white/grey beard
}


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
    dist = max(1.0, min(math.hypot(dx, dy), l1 + l2 - .01))
    ux, uy = dx / math.hypot(dx, dy), dy / math.hypot(dx, dy)
    along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist)
    h = math.sqrt(max(0.0, l1 * l1 - along * along))
    return (a[0] + ux * along - bend * uy * h,
            a[1] + uy * along + bend * ux * h)


def blink(t, phase=0):
    """Open / half / closed, with a 1–2 frame fully closed phase."""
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


def foot_pose(phase, walking, height_scale=1):
    """Anatomical step: planted stance, heel-off, swing, then soft heel strike.

    The stance foot is stationary in world space because the root advances at
    exactly STRIDE units per cycle. A Hermite swing matches the stance foot's
    velocity at both lift-off and touchdown, avoiding the skating/teleporting
    look of an ease-in/ease-out foot.
    """
    if not walking:
        return 0.0, 0.0
    q = phase % 1.0
    if q < .62:
        return STRIDE * (.31 - q), 0.0
    u = (q - .62) / .38
    # Local foot travel from -0.31 to +0.31 stride. Endpoint derivatives are
    # -STRIDE per cycle, so world-space foot velocity is zero at both contacts.
    h00 = 2 * u**3 - 3 * u**2 + 1
    h10 = u**3 - 2 * u**2 + u
    h01 = -2 * u**3 + 3 * u**2
    h11 = u**3 - u**2
    x = (-.31 * h00 - .38 * h10 + .31 * h01 - .38 * h11) * STRIDE
    lift = 96 * (math.sin(math.pi * u) ** 1.12)
    return x, lift


def _expression(draw, name, head, r, look, eyes, expression, viseme, tilt, accent, P, width):
    hx, hy = head
    # Big white eyes are the principal acting surface on the black head.
    for idx, ex in enumerate((hx - 31, hx + 31)):
        ey = hy - 6
        brow = 0
        if expression == 'angry':
            brow = 10 if idx == 0 else -10
        elif expression in ('sad', 'shocked', 'thinking'):
            brow = -7 if idx == 0 else 7
        if expression == 'thinking':
            brow += -5 if idx == 1 else 3
        draw.line([P(ex - 19, ey - 35 + brow), P(ex + 18, ey - 38 - brow)],
                  fill=(210, 218, 218, 255), width=width(5), joint='curve')
        if eyes == 2:
            draw.arc([P(ex - 22, ey - 14), P(ex + 22, ey + 18)], 15, 165,
                     fill=WHITE, width=width(5))
            continue
        openness = .40 if eyes == 1 else 1.0
        if expression == 'shocked':
            openness = 1.15
        elif expression == 'sad':
            openness = .74
        elif expression == 'angry':
            openness = .66
        ew, eh = 23, 29 * openness
        draw.ellipse([P(ex - ew, ey - eh), P(ex + ew, ey + eh)], fill=WHITE)
        if eyes == 0:
            px = ex + look * 7
            py = ey + (3 if expression == 'sad' else 0)
            pr = 8 if expression != 'shocked' else 7
            draw.ellipse([P(px - pr, py - pr), P(px + pr, py + pr)], fill=BLACK)
            draw.ellipse([P(px - 2, py - 3), P(px + 2, py + 1)], fill=(225, 240, 244, 255))
        if eyes == 1:
            draw.line([P(ex - 22, ey - 7), P(ex + 22, ey - 7)], fill=BLACK, width=width(6))
    # Eyebrows and eyelids carry the reaction without changing the model.
    my = hy + 43
    if viseme == 2:
        box = (hx - 24, my - 25, hx + 24, my + 30)
        draw.ellipse([P(box[0], box[1]), P(box[2], box[3])], fill=WHITE)
        draw.ellipse([P(hx - 13, my + 9), P(hx + 13, my + 25)], fill=(174, 75, 88, 255))
    elif viseme == 3:
        draw.ellipse([P(hx - 17, my - 20), P(hx + 17, my + 23)], fill=WHITE)
    elif viseme == 4:
        draw.ellipse([P(hx - 28, my - 10), P(hx + 28, my + 14)], fill=WHITE)
    elif viseme == 1:
        draw.ellipse([P(hx - 16, my - 10), P(hx + 16, my + 14)], fill=WHITE)
    elif expression == 'happy':
        draw.arc([P(hx - 29, my - 23), P(hx + 29, my + 24)], 10, 170, fill=WHITE, width=width(6))
    elif expression in ('sad', 'angry'):
        draw.arc([P(hx - 27, my - 2), P(hx + 27, my + 33)], 195, 345, fill=WHITE, width=width(5))
    elif expression == 'shocked':
        draw.ellipse([P(hx - 16, my - 10), P(hx + 16, my + 20)], fill=WHITE)
    elif expression == 'thinking':
        draw.line([P(hx - 19, my + 5), P(hx + 20, my)], fill=WHITE, width=width(5))
    else:
        draw.arc([P(hx - 23, my - 10), P(hx + 23, my + 15)], 12, 168, fill=WHITE, width=width(4))
    if name == 'meem' and expression == 'sad':
        for ex in (hx - 31, hx + 31):
            draw.line([P(ex - 7, hy + 27), P(ex - 10, hy + 55)], fill=(143, 211, 222, 210), width=width(4))


def _hair_back(d, name, head, rim, P, W, sway=0):
    """Fixed per-character hair silhouette, behind the facial disc."""
    hx, hy = head

    def shape(points, fill=HAIR, outline=rim, width=4):
        p = [P(x, y) for x, y in points]
        d.polygon(p, fill=fill)
        d.line(p + [p[0]], fill=outline, width=W(width), joint='curve')

    def strand(points, color=HAIR_SHINE, width=5):
        d.line([P(x, y) for x, y in points], fill=color, width=W(width), joint='curve')

    if name == 'tania':
        # Long back mass with a separate moving ponytail; blue ribbon is added
        # later as her one permanent colour identifier.
        shape([
            (hx + 50, hy - 83), (hx + 92 + sway * .18, hy - 67),
            (hx + 111 + sway * .45, hy - 15), (hx + 108 + sway * .72, hy + 49),
            (hx + 88 + sway, hy + 108), (hx + 63 + sway * .85, hy + 132),
            (hx + 48 + sway * .35, hy + 67), (hx + 42, hy - 24),
        ])
        shape([
            (hx - 78, hy - 65), (hx - 47, hy - 103), (hx - 4, hy - 118),
            (hx + 43, hy - 112), (hx + 76, hy - 84), (hx + 91, hy - 39),
            (hx + 95, hy + 33), (hx + 86 + sway * .30, hy + 95),
            (hx + 63 + sway * .55, hy + 143), (hx + 28, hy + 127),
            (hx - 3, hy + 148), (hx - 26, hy + 113), (hx - 70, hy + 126),
            (hx - 91, hy + 79), (hx - 96, hy + 14), (hx - 91, hy - 34),
        ])
        strand([(hx - 50, hy - 82), (hx - 60, hy - 17), (hx - 48, hy + 49), (hx - 65, hy + 102)])
        strand([(hx + 48, hy - 89), (hx + 72, hy - 31), (hx + 69 + sway * .35, hy + 40),
                (hx + 59 + sway * .65, hy + 110)])
        strand([(hx + 79, hy - 55), (hx + 94 + sway * .45, hy + 13),
                (hx + 82 + sway * .80, hy + 76)], width=4)
    elif name == 'meem':
        shape([
            (hx - 79, hy - 63), (hx - 46, hy - 103), (hx - 3, hy - 117),
            (hx + 45, hy - 108), (hx + 77, hy - 79), (hx + 91, hy - 30),
            (hx + 92, hy + 42), (hx + 72, hy + 94), (hx + 38, hy + 106),
            (hx + 5, hy + 90), (hx - 36, hy + 108), (hx - 73, hy + 87),
            (hx - 93, hy + 39), (hx - 94, hy - 24),
        ])
        # One visibly segmented braid, tied with Meem's pink ribbon.
        braid = [(hx + 64, hy + 52), (hx + 79 + sway * .22, hy + 86),
                 (hx + 73 + sway * .48, hy + 119), (hx + 83 + sway * .72, hy + 151),
                 (hx + 71 + sway, hy + 180)]
        for i in range(len(braid) - 1):
            a, b = braid[i], braid[i + 1]
            d.line([P(*a), P(*b)], fill=rim, width=W(21), joint='curve')
            d.line([P(*a), P(*b)], fill=HAIR, width=W(15), joint='curve')
        for i, (bx, by) in enumerate(braid[1:-1], 1):
            rr = 13 if i < 3 else 11
            d.ellipse([P(bx - rr, by - rr), P(bx + rr, by + rr)], fill=HAIR_SHADE,
                      outline=rim, width=W(3))
        tx, ty = braid[-1]
        d.ellipse([P(tx - 12, ty - 12), P(tx + 12, ty + 12)], fill=ACCENT['meem'])
        d.polygon([P(tx, ty), P(tx + 27 + sway * .35, ty + 23),
                   P(tx + 8, ty + 35)], fill=ACCENT['meem'])
        strand([(hx - 47, hy - 79), (hx - 57, hy - 12), (hx - 39, hy + 48)])
        strand([(hx + 44, hy - 84), (hx + 65, hy - 23), (hx + 53, hy + 43)], width=4)
    elif name == 'husband':
        shape([
            (hx - 82, hy - 40), (hx - 88, hy + 9), (hx - 78, hy + 56),
            (hx - 50, hy + 81), (hx - 56, hy + 33), (hx - 65, hy - 22),
        ], fill=HAIR)
        strand([(hx - 72, hy - 18), (hx - 66, hy + 31), (hx - 48, hy + 59)], width=6)
    elif name == 'father':
        grey = (137, 145, 141, 255)
        shape([
            (hx - 82, hy - 48), (hx - 86, hy + 8), (hx - 73, hy + 52),
            (hx - 43, hy + 72), (hx - 53, hy + 22), (hx - 61, hy - 31),
        ], fill=grey, outline=(197, 205, 197, 255))
        strand([(hx - 69, hy - 14), (hx - 62, hy + 28), (hx - 45, hy + 52)],
               color=(213, 218, 208, 255), width=6)


def _hair_front(d, name, head, rim, P, W):
    """Hairline and fixed accessories on top of the head, never over eyes."""
    hx, hy = head
    if name in ('tania', 'meem'):
        d.chord([P(hx - 86, hy - 108), P(hx + 86, hy + 30)], 180, 360, fill=HAIR)
        d.arc([P(hx - 78, hy - 99), P(hx + 76, hy + 9)], 202, 333,
              fill=HAIR_SHINE, width=W(7))
        if name == 'tania':
            # Side-swept fringe and two narrow side locks.
            d.polygon([P(hx - 78, hy - 49), P(hx - 58, hy - 89), P(hx + 4, hy - 101),
                       P(hx + 62, hy - 81), P(hx + 79, hy - 48),
                       P(hx + 31, hy - 65), P(hx + 4, hy - 41), P(hx - 31, hy - 68)],
                      fill=HAIR)
            d.polygon([P(hx - 82, hy - 47), P(hx - 73, hy + 21),
                       P(hx - 54, hy + 47), P(hx - 52, hy - 34)], fill=HAIR)
            d.polygon([P(hx + 78, hy - 48), P(hx + 72, hy + 17),
                       P(hx + 55, hy + 43), P(hx + 53, hy - 35)], fill=HAIR)
        else:
            # Centre part keeps Meem's face shape distinct from Tania's.
            d.polygon([P(hx - 79, hy - 50), P(hx - 55, hy - 89), P(hx - 7, hy - 104),
                       P(hx - 18, hy - 65), P(hx - 46, hy - 42)], fill=HAIR)
            d.polygon([P(hx + 79, hy - 50), P(hx + 55, hy - 89), P(hx + 7, hy - 104),
                       P(hx + 18, hy - 65), P(hx + 46, hy - 42)], fill=HAIR)
            d.line([P(hx, hy - 102), P(hx, hy - 72)], fill=HAIR_SHINE, width=W(4))
    elif name == 'husband':
        # Short hair remains visible below the permanent orange cap.
        d.arc([P(hx - 82, hy - 57), P(hx + 82, hy + 62)], 18, 158,
              fill=HAIR_SHINE, width=W(9))
        d.line([P(hx - 77, hy - 24), P(hx - 72, hy + 29)], fill=HAIR, width=W(13))
        d.line([P(hx + 77, hy - 24), P(hx + 72, hy + 29)], fill=HAIR, width=W(13))
    elif name == 'father':
        d.chord([P(hx - 85, hy - 104), P(hx + 85, hy + 17)], 180, 360,
                fill=(157, 165, 160, 255))
        d.arc([P(hx - 76, hy - 94), P(hx + 76, hy + 5)], 202, 333,
              fill=(224, 226, 218, 255), width=W(7))


def draw_character(im, name, x, ground, height, t, expression='normal', eyes=None,
                   viseme=0, gesture='rest', look=0, walking=False, phase=0,
                   walk_blend=1.0, facing=1, tilt=0, rim=(135, 196, 211, 255),
                   tremble=0, scene_light=1.0, prev_gesture=None, gesture_mix=1.0):
    """Draw one registered character at a world position.

    `walking` and `phase` are rig controls, not alternate character images.
    Feet remain on the ground during stance and root travel is handled by
    walk_root(), so there is no sliding translation.
    """
    scale = height / 1000.0
    s = SS
    layer = Image.new('RGBA', (CANVAS_W * s, CANVAS_H * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def P(px, py):
        return ((px + CANVAS_W / 2) * s, py * s)

    def W(v):
        return max(1, round(v * s))

    def line(points, core, width, rim_color=None):
        pts = [P(px, py) for px, py in points]
        d.line(pts, fill=rim_color or rim, width=W(width + 10), joint='curve')
        d.line(pts, fill=DARK, width=W(width + 5), joint='curve')
        d.line(pts, fill=core, width=W(width), joint='curve')

    def joint(p, radius, core=BLACK, rim_color=None):
        px, py = P(*p)
        rr = radius * s
        d.ellipse((px - rr - W(4), py - rr - W(4), px + rr + W(4), py + rr + W(4)),
                  fill=rim_color or rim)
        d.ellipse((px - rr, py - rr, px + rr, py + rr), fill=core)

    phase = (phase or 0) % 1.0
    walk = clamp(walk_blend) if walking else 0.0
    bob = (8 * math.cos(4 * math.pi * (phase - .1))) * walk + (1 + 2.2 * math.sin(t * 1.7)) * (1 - walk)
    # Weight transfers over the supporting foot instead of leaving the pelvis
    # on a perfectly straight vertical rail.
    hip = (10 * math.sin(2 * math.pi * phase) * walk, 600 + bob)
    shoulder = (-8 * math.sin(2 * math.pi * phase) * walk + 2 * math.sin(t * .83) * (1 - walk), 350 + bob * .72)
    neck = (shoulder[0], 315 + bob * .72)
    head = (neck[0] + look * 9, neck[1] - 91 + 2 * math.sin(t * .91))
    if tilt:
        head = rot(head, neck, tilt)
    lean = 5 * walk * facing
    if gesture in ('freeze', 'shock'):
        lean = -8
    shoulder = (shoulder[0] + lean, shoulder[1])
    neck = (neck[0] + lean * .65, neck[1])
    if tremble:
        head = (head[0] + math.sin(t * 41) * tremble, head[1] + math.cos(t * 37) * tremble * .6)
    hair_sway = (8 * math.sin(2 * math.pi * phase) * walk +
                 3 * math.sin(t * 1.7) * (1 - walk) + math.sin(t * 2.3) * tremble)

    # Legs: rear leg first, then the near leg. Both knees flex in the direction
    # of travel; opposite bends were the cause of the old scissor/backward-knee
    # silhouette. During stance the ankle stays planted while the pelvis moves
    # over it; during swing the knee folds and the foot follows a clear arc.
    legs = []
    rear_rim = tuple(round(c * .68) if i < 3 else c for i, c in enumerate(rim))
    for idx in (1, 0):
        offset = (0.0, .5)[idx]
        walk_fx, lift = foot_pose(phase + offset, walking, scale)
        idle_fx = -28 if idx == 0 else 28
        fx = walk_fx * walk + idle_fx * (1 - walk)
        lift *= walk
        fx *= facing
        foot = (fx, GROUND - lift)
        hip_joint = (hip[0] + (-17 if idx == 0 else 17), hip[1])
        knee_bend = -facing if walk > .05 else (1 if idx == 0 else -1)
        knee = ik(hip_joint, foot, 190, 190, knee_bend)
        leg_rim = rear_rim if idx == 1 else rim
        line([hip_joint, knee], BLACK, 20, leg_rim)
        line([knee, foot], BLACK, 17, leg_rim)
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
        heel_lift *= walk
        toe_lift *= walk
        toe = (foot[0] + 32 * facing, foot[1] - toe_lift)
        heel = (foot[0] - 23 * facing, foot[1] - heel_lift)
        line([heel, toe], BLACK, 14, leg_rim)
        joint(toe, 7, rim_color=leg_rim)
        legs.append((knee, foot))

    # Torso and neck.
    line([hip, shoulder], BLACK, 27)
    line([shoulder, neck], BLACK, 17)

    # Arms with walking counter-swing and story-specific targets.
    swing = math.sin(2 * math.pi * phase) * 46 * walk
    arm_data = []
    def gesture_targets(g):
        if g == 'freeze':
            return {0: (-138, 476), 1: (138, 476)}
        if g == 'shock':
            return {0: (-155, 390), 1: (155, 390)}
        if g == 'hand_mouth':
            return {1: (44 * facing, 272)}
        if g == 'dial':
            return {1: (100 * facing, 415)}
        if g == 'plead':
            return {0: (0, 425), 1: (0, 425)}
        if g == 'heart':
            return {1: (0, 438)}
        if g == 'drop':
            return {0: (-92, 600), 1: (92, 600)}
        return {}

    targets = gesture_targets(gesture)
    previous_targets = gesture_targets(prev_gesture) if prev_gesture else targets
    mix = max(-.08, min(1.08, gesture_mix))
    for idx, side in enumerate((-1, 1)):
        sh = (shoulder[0] + side * 13, shoulder[1] + 8)
        arm_swing = (-swing if idx == 0 else swing)
        default_elbow = (sh[0] + side * 66 + arm_swing * .35, sh[1] + 79)
        default_hand = (sh[0] + side * 78 + arm_swing, sh[1] + 161 - abs(arm_swing) * .12)
        target = targets.get(idx)
        previous = previous_targets.get(idx)
        if mix < 1:
            current_hand = target if target is not None else default_hand
            previous_hand = previous if previous is not None else default_hand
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
        line([sh, elbow], BLACK, 18)
        line([elbow, hand], BLACK, 15)
        joint(elbow, 8)
        joint(hand, 10)
        arm_data.append((elbow, hand))

    # Hair sits behind the face, then a clean facial disc and character-specific
    # hairline keep the large white eyes unobstructed.
    _hair_back(d, name, head, rim, P, W, hair_sway)
    joint(head, 82, BLACK)
    hx, hy = head
    d.ellipse([P(hx - 82, hy - 82), P(hx + 82, hy + 82)], fill=BLACK, outline=rim, width=W(5))
    _hair_front(d, name, head, rim, P, W)
    if name == 'tania':
        # Blue ribbon at screen-right of her long hair; never recoloured.
        ribbon = (hx + 76, hy - 65)
        d.polygon([P(ribbon[0] - 9, ribbon[1]), P(ribbon[0] + 35, ribbon[1] - 25),
                   P(ribbon[0] + 26, ribbon[1] + 17)], fill=ACCENT[name])
        d.polygon([P(ribbon[0] - 8, ribbon[1] + 2), P(ribbon[0] + 29, ribbon[1] + 29),
                   P(ribbon[0] + 31, ribbon[1] - 9)], fill=ACCENT[name])
        d.ellipse([P(ribbon[0] - 10, ribbon[1] - 10), P(ribbon[0] + 10, ribbon[1] + 10)], fill=ACCENT[name])
    elif name == 'meem':
        ribbon = (hx + 65, hy - 62)
        d.ellipse([P(ribbon[0] - 14, ribbon[1] - 14), P(ribbon[0] + 14, ribbon[1] + 14)], fill=ACCENT[name])
        d.polygon([P(ribbon[0], ribbon[1]), P(ribbon[0] + 35, ribbon[1] - 23),
                   P(ribbon[0] + 26, ribbon[1] + 20)], fill=ACCENT[name])
        # Mehndi marks remain on Meem's hands in every shot.
        for _, hand in arm_data:
            hx2, hy2 = hand
            d.line([P(hx2 - 7, hy2 - 3), P(hx2 + 7, hy2 + 3)], fill=(89, 137, 78, 255), width=W(4))
            d.line([P(hx2 - 5, hy2 + 5), P(hx2 + 6, hy2 - 5)], fill=(89, 137, 78, 255), width=W(3))
    elif name == 'husband':
        d.pieslice([P(hx - 85, hy - 100), P(hx + 85, hy + 2)], 180, 355, fill=ACCENT[name])
        d.line([P(hx - 86, hy - 42), P(hx + 86, hy - 42)], fill=ACCENT[name], width=W(10))
    elif name == 'father':
        d.chord([P(hx - 66, hy + 6), P(hx + 66, hy + 102)], 0, 180, fill=ACCENT[name])
        d.arc([P(hx - 48, hy + 38), P(hx + 48, hy + 84)], 200, 340,
              fill=(181, 187, 180, 255), width=W(7))

    if eyes is None:
        eyes = blink(t, {'tania': .6, 'meem': 1.2, 'husband': .2, 'father': 1.8}.get(name, 0))
    _expression(d, name, head, 82, look, eyes, expression, viseme, tilt, ACCENT[name], P, W)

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


def shadow(im, x, ground, height, opacity=.36, rim=(0, 0, 0, 255)):
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    w = height * .22
    d.ellipse((x - w, ground - 14, x + w, ground + 17), fill=(0, 0, 0, round(255 * opacity)))
    d.ellipse((x - w * .52, ground - 8, x + w * .52, ground + 10), fill=(0, 0, 0, round(255 * min(.58, opacity + .14))))


def sleeping(im, name, x, y, width, t, rim):
    """A lying stick figure built from the same head/body/accent rules."""
    h = width * .40
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # Body line and bent legs under a thin blanket silhouette.
    d.line((x - width * .30, y + h * .08, x + width * .20, y - h * .05), fill=rim, width=round(width * .065))
    d.line((x - width * .30, y + h * .08, x + width * .20, y - h * .05), fill=BLACK, width=round(width * .045))
    d.line((x + width * .15, y, x + width * .36, y + h * .22), fill=BLACK, width=round(width * .04))
    head = (x - width * .37, y - h * .02)
    r = width * .115
    if name == 'husband':
        d.ellipse((head[0] - r * 1.10, head[1] - r * .70,
                   head[0] + r * .45, head[1] + r * 1.03), fill=HAIR, outline=rim, width=3)
        d.arc((head[0] - r * 1.05, head[1] - r * .58,
               head[0] + r * .30, head[1] + r * .92), 95, 255,
              fill=HAIR_SHINE, width=4)
    elif name == 'father':
        d.ellipse((head[0] - r * 1.10, head[1] - r * .82,
                   head[0] + r * .50, head[1] + r * 1.00),
                  fill=(144, 152, 148, 255), outline=rim, width=3)
        d.arc((head[0] - r * .95, head[1] - r * 1.02,
               head[0] + r * .88, head[1] + r * .18), 185, 350,
              fill=ACCENT[name], width=6)
    else:
        d.ellipse((head[0] - r * 1.16, head[1] - r * .96,
                   head[0] + r * .72, head[1] + r * 1.34), fill=HAIR, outline=rim, width=3)
    d.ellipse((head[0] - r, head[1] - r, head[0] + r, head[1] + r), fill=BLACK, outline=rim, width=4)
    # Closed eyes and quiet mouth.
    d.arc((head[0] - r * .62, head[1] - r * .28, head[0] - r * .08, head[1] + r * .16), 15, 165, fill=WHITE, width=3)
    d.arc((head[0] + r * .08, head[1] - r * .28, head[0] + r * .62, head[1] + r * .16), 15, 165, fill=WHITE, width=3)
    d.line((head[0] - r * .25, head[1] + r * .46, head[0] + r * .25, head[1] + r * .46), fill=WHITE, width=3)
    if name == 'husband':
        d.pieslice((head[0] - r, head[1] - r * 1.15, head[0] + r, head[1]), 180, 355, fill=ACCENT[name])
        d.line((head[0] - r, head[1] - r * .15, head[0] + r, head[1] - r * .15), fill=ACCENT[name], width=5)
        d.arc((head[0] - r * .90, head[1] - r * .18,
               head[0] - r * .45, head[1] + r * .52), 80, 210,
              fill=HAIR_SHINE, width=4)
    elif name == 'father':
        d.chord((head[0] - r * .72, head[1] + r * .12, head[0] + r * .72, head[1] + r * 1.05), 0, 180, fill=ACCENT[name])
    else:
        d.chord((head[0] - r * .72, head[1] + r * .12, head[0] + r * .72, head[1] + r * 1.05), 0, 180, fill=ACCENT.get(name, ACCENT['father']))
    # Breathing is visible even while the supporting character sleeps.
    chest = (x + width * .02, y)
    breath = 1 + .16 * math.sin(t * 1.45)
    d.ellipse((chest[0] - 17, chest[1] - 10 * breath, chest[0] + 17, chest[1] + 10 * breath),
              outline=(170, 190, 195, 145), width=3)
    im.alpha_composite(layer)
