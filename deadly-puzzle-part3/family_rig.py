"""Fixed green mother and pink younger brother for feed and safe reunion."""
import math
from PIL import Image, ImageDraw

COLORS = {'mother': (64, 206, 126, 255), 'brother': (255, 111, 176, 255)}
DARK = {'mother': (15, 88, 57, 255), 'brother': (116, 39, 79, 255)}
WHITE = (250, 252, 250, 255)
INK = (8, 18, 24, 255)


def blink(t, phase=0):
    q = (t + phase) % 3.1
    return 2 if .05 < q < .13 else (1 if q < .18 else 0)


def draw_family(im, role, cx, ground, height, t, look=0, tremble=.35, rim=None, mood='scared'):
    col = COLORS[role]
    dark = DARK[role]
    rim = rim or col
    s = height / 1000.0
    d = ImageDraw.Draw(im, 'RGBA')

    def line(points, width):
        d.line(points, fill=rim, width=round((width + 8) * s), joint='curve')
        d.line(points, fill=dark, width=round((width + 3) * s), joint='curve')
        d.line(points, fill=col, width=round(width * s), joint='curve')

    breath = math.sin(t * 1.8 + (0 if role == 'mother' else .8)) * 5 * s
    tremble_x = math.sin(t * 35) * tremble * s
    head = (cx + tremble_x, ground - height + 102 * s + breath)
    hr = 82 * s
    shoulder = (cx, head[1] + 160 * s)
    hip = (cx, shoulder[1] + 205 * s)
    line([shoulder, hip], 27)
    line([hip, (cx - 105 * s, hip[1] + 40 * s), (cx - 118 * s, hip[1] + 158 * s)], 20)
    line([hip, (cx + 105 * s, hip[1] + 40 * s), (cx + 118 * s, hip[1] + 158 * s)], 20)
    line([shoulder, (cx - 93 * s, shoulder[1] + 88 * s), (cx - 70 * s, shoulder[1] + 180 * s)], 17)
    line([shoulder, (cx + 93 * s, shoulder[1] + 88 * s), (cx + 70 * s, shoulder[1] + 180 * s)], 17)
    if role == 'mother':
        hair = [(head[0] - 91*s, head[1] - 42*s), (head[0] - 72*s, head[1] - 112*s),
                (head[0] + 55*s, head[1] - 119*s), (head[0] + 97*s, head[1] - 53*s),
                (head[0] + 102*s, head[1] + 105*s), (head[0] + 58*s, head[1] + 151*s),
                (head[0] - 64*s, head[1] + 139*s), (head[0] - 99*s, head[1] + 65*s)]
        d.polygon(hair, fill=(10, 46, 37, 255))
        d.line(hair + [hair[0]], fill=rim, width=round(5*s), joint='curve')
    d.ellipse((head[0]-hr, head[1]-hr, head[0]+hr, head[1]+hr), fill=col, outline=rim, width=max(2, round(5*s)))
    if role == 'mother':
        d.chord((head[0]-85*s, head[1]-107*s, head[0]+85*s, head[1]+20*s), 180, 360,
                fill=(10, 46, 37, 255))
        d.polygon([(head[0]-78*s, head[1]-49*s), (head[0]-42*s, head[1]-91*s),
                   (head[0]+65*s, head[1]-86*s), (head[0]+80*s, head[1]-47*s),
                   (head[0]+24*s, head[1]-65*s), (head[0]-8*s, head[1]-39*s)],
                  fill=(10, 46, 37, 255))
    else:
        d.chord((head[0]-85*s, head[1]-106*s, head[0]+85*s, head[1]+20*s), 180, 360,
                fill=(52, 20, 43, 255))
        d.polygon([(head[0]-78*s, head[1]-50*s), (head[0]-47*s, head[1]-94*s),
                   (head[0]+52*s, head[1]-91*s), (head[0]+80*s, head[1]-45*s),
                   (head[0]+20*s, head[1]-65*s)], fill=(52, 20, 43, 255))
    eyes = blink(t, .4 if role == 'mother' else 1.1)
    for ex in (head[0]-31*s, head[0]+31*s):
        ey = head[1]-6*s
        d.line((ex-18*s, ey-36*s, ex+18*s, ey-39*s), fill=dark, width=round(6*s))
        if eyes == 2:
            d.arc((ex-21*s, ey-13*s, ex+21*s, ey+18*s), 15, 165, fill=WHITE, width=round(5*s))
            continue
        eh = 27*s * ((.90 if mood == 'happy' else 1.12) if role == 'brother' else .92)
        d.ellipse((ex-22*s, ey-eh, ex+22*s, ey+eh), fill=WHITE)
        px = ex + look*7*s
        d.ellipse((px-7*s, ey-7*s, px+7*s, ey+7*s), fill=INK)
        d.ellipse((px-2*s, ey-3*s, px+2*s, ey+1*s), fill=(225, 245, 250, 255))
    my = head[1] + 44*s
    if mood == 'happy':
        d.arc((head[0]-24*s, my-14*s, head[0]+24*s, my+25*s), 5, 175,
              fill=INK, width=round(6*s))
    else:
        d.ellipse((head[0]-17*s, my-12*s, head[0]+17*s, my+24*s), fill=INK)
    return {'head': head, 'scale': s}
