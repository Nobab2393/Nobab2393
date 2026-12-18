"""Part 3 buttons, diamond key, hologram and Bangla projection effects."""
from pathlib import Path
import math, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np
P = Path(__file__).resolve().parent
sys.path.insert(0, str(P))
import puzzle_gfx as gfx

LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
RED = (255, 42, 45, 255)
GOLD = (255, 201, 60, 255)
DIAMOND = (169, 244, 255, 255)
CYAN = (98, 233, 226, 255)


def glow(im, box, color, radius=30, alpha=100):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(box, 30, fill=(*color[:3], alpha))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(radius)))


def button_console(im, cx, cy, width, t, hover=0, pressed=None, alpha=255):
    """Fixed two-button mechanism mounted on the unchanged bronze cube."""
    w, h = width, width * .54
    x0, y0 = cx - w / 2, cy - h / 2
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    d.rounded_rectangle((x0, y0, x0+w, y0+h), 28, fill=(14, 18, 20, alpha),
                        outline=(172, 143, 85, alpha), width=7)
    for i, (name, color, label) in enumerate([
        ('family', RED, 'SAVE FAMILY'), ('gold', GOLD, 'TAKE GOLD')]):
        bx = x0 + w * (.27 + i * .46)
        by = y0 + h * .45
        r = w * .145
        active = pressed == name
        lift = -5 if active else 0
        glow(layer, (bx-r*1.3, by-r*1.3, bx+r*1.3, by+r*1.3), color,
             round(r*.45), 150 if active or hover == i else 75)
        d.ellipse((bx-r-10, by-r-10+lift, bx+r+10, by+r+10+lift),
                  fill=(27, 30, 32, alpha), outline=(173, 160, 125, alpha), width=5)
        d.ellipse((bx-r, by-r+lift, bx+r, by+r+lift), fill=(*color[:3], alpha),
                  outline=(255, 239, 205, alpha), width=4)
        d.ellipse((bx-r*.58, by-r*.62+lift, bx+r*.12, by-r*.08+lift),
                  fill=(255, 255, 255, round(alpha*.34)))
        font = ImageFont.truetype(LATIN, max(15, round(w*.052)))
        bb = d.textbbox((0, 0), label, font=font)
        d.text((bx-(bb[2]-bb[0])/2, y0+h*.77), label, font=font,
               fill=(239, 242, 237, alpha))
    im.alpha_composite(layer)


def big_timer(im, value, color=RED, center=(835, 210), size=150, alpha=255):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    font = ImageFont.truetype(LATIN, size)
    text = str(value).zfill(2)
    bb = d.textbbox((0, 0), text, font=font)
    x = center[0] - (bb[2]-bb[0])/2
    y = center[1] - (bb[3]-bb[1])/2 - bb[1]
    glow(layer, (x-40, y-30, x+(bb[2]-bb[0])+40, y+(bb[3]-bb[1])+40),
         color, 34, round(alpha*.38))
    d.text((x, y), text, font=font, fill=(*color[:3], alpha),
           stroke_width=5, stroke_fill=(54, 0, 3, alpha))
    im.alpha_composite(layer)


def diamond_key(im, cx, cy, scale, rise=1, t=0):
    """Faceted diamond key rising from the open box; the jewel itself, not a keyring."""
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    y = cy + (1-rise)*260*scale
    glow(layer, (cx-150*scale, y-260*scale, cx+150*scale, y+220*scale),
         DIAMOND, round(55*scale), round(175*rise))
    # Bow: an open diamond-cut loop.
    outer = [(cx, y-245*scale), (cx+105*scale, y-150*scale),
             (cx+76*scale, y-48*scale), (cx, y-4*scale),
             (cx-76*scale, y-48*scale), (cx-105*scale, y-150*scale)]
    inner = [(cx, y-190*scale), (cx+54*scale, y-143*scale),
             (cx+38*scale, y-94*scale), (cx, y-62*scale),
             (cx-38*scale, y-94*scale), (cx-54*scale, y-143*scale)]
    d.polygon(outer, fill=(188, 249, 255, 245), outline=(238, 255, 255, 255))
    d.polygon(inner, fill=(31, 82, 101, 235), outline=(104, 204, 227, 255))
    # Crown facets.
    d.polygon([(cx, y-245*scale), (cx+105*scale, y-150*scale), (cx, y-124*scale)],
              fill=(230, 255, 255, 230))
    d.polygon([(cx, y-245*scale), (cx-105*scale, y-150*scale), (cx, y-124*scale)],
              fill=(103, 212, 239, 220))
    d.polygon([(cx-105*scale, y-150*scale), (cx-76*scale, y-48*scale), (cx, y-124*scale)],
              fill=(84, 172, 218, 220))
    d.polygon([(cx+105*scale, y-150*scale), (cx+76*scale, y-48*scale), (cx, y-124*scale)],
              fill=(137, 231, 249, 225))
    # Shaft and teeth.
    d.polygon([(cx-29*scale, y-20*scale), (cx+29*scale, y-20*scale),
               (cx+24*scale, y+164*scale), (cx-24*scale, y+164*scale)],
              fill=(169, 239, 252, 245), outline=(239, 255, 255, 255))
    d.polygon([(cx+22*scale, y+90*scale), (cx+83*scale, y+90*scale),
               (cx+83*scale, y+126*scale), (cx+22*scale, y+126*scale)],
              fill=(139, 225, 246, 245), outline=(238, 255, 255, 255))
    d.polygon([(cx+22*scale, y+139*scale), (cx+65*scale, y+139*scale),
               (cx+65*scale, y+171*scale), (cx+22*scale, y+171*scale)],
              fill=(139, 225, 246, 245), outline=(238, 255, 255, 255))
    # Moving spectral sparkle.
    for i in range(7):
        a = t*(.7+i*.06) + i*1.71
        sx = cx + math.sin(a)*145*scale
        sy = y - 155*scale + math.cos(a*.83)*185*scale
        r = (3+i%3)*scale*(.6+.4*math.sin(t*3+i)**2)
        d.line((sx-r*3, sy, sx+r*3, sy), fill=(237, 255, 255, 210), width=max(1,round(2*scale)))
        d.line((sx, sy-r*3, sx, sy+r*3), fill=(237, 255, 255, 210), width=max(1,round(2*scale)))
    im.alpha_composite(layer)


def projection(im, box, t, alpha=255, size=46):
    """Exact Bangla mastermind message, wrapped and softly projected on the wall."""
    x0, y0, x1, y1 = box
    source = ['লোভী মানুষ সবসময় জিততে চায়,',
              'কিন্তু একজন জিনিয়াস জানে কখন থামতে হয়।',
              'অভিনন্দন!']
    lines = []
    for paragraph in source:
        words = paragraph.split()
        current = []
        for word in words:
            trial = ' '.join(current + [word])
            if current and gfx.bn(trial, size, (255, 255, 255, 255)).width > x1-x0-70:
                lines.append(' '.join(current)); current = [word]
            else:
                current.append(word)
        if current: lines.append(' '.join(current))
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    d.rounded_rectangle(box, 22, fill=(5, 23, 29, round(alpha*.38)),
                        outline=(112, 232, 222, round(alpha*.45)), width=3)
    rendered = [gfx.bn(line, size if line != 'অভিনন্দন!' else size+12,
                       (188, 255, 246, alpha)) for line in lines]
    gap = 18
    total = sum(p.height for p in rendered) + gap*(len(rendered)-1)
    yy = y0 + max(28, (y1-y0-total)/2)
    for p in rendered:
        xx = x0 + (x1-x0-p.width)/2
        a = p.getchannel('A')
        halo = Image.new('RGBA', p.size, (68, 239, 218, 0))
        halo.putalpha(a.filter(ImageFilter.GaussianBlur(8)).point(lambda v: round(v*alpha/255*.55)))
        layer.alpha_composite(halo, (round(xx), round(yy)))
        layer.alpha_composite(p, (round(xx), round(yy)))
        yy += p.height + gap
    sy = y0 + ((t*95) % max(1, y1-y0))
    d.line((x0+12, sy, x1-12, sy), fill=(153, 255, 242, round(alpha*.15)), width=3)
    im.alpha_composite(layer)


def hologram_wash(im, strength=1):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    for y in range(0, im.height, 9):
        d.line((0, y, im.width, y), fill=(112, 255, 238, round(24*strength)), width=2)
    layer = layer.filter(ImageFilter.GaussianBlur(.5))
    im.alpha_composite(layer)


def white_room():
    base = gfx.paint_room('blackout').convert('RGB')
    a = np.asarray(base, dtype=np.float32)
    white = np.array([238, 248, 249], dtype=np.float32)
    out = a*.28 + white*.72
    return Image.fromarray(np.uint8(np.clip(out, 0, 255)), 'RGB').convert('RGBA')
