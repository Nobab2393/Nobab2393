"""Fixed bronze/cyan time-lock cube with three mechanical dials."""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BRONZE = (105, 82, 47, 255)
BRONZE_DARK = (42, 34, 26, 255)
BRONZE_LIGHT = (176, 143, 82, 255)
CYAN = (71, 215, 236, 255)
RED = (255, 48, 46, 255)


def glow(im, box, color, radius=28, alpha=100):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(box, 32, fill=(*color[:3], alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(radius))
    im.alpha_composite(layer)


def draw_box(im, cx, cy, width, t, mode='cyan', turns=(0, 0, 0), timer=None,
             warning=False, rise=0.0, impact=0.0):
    """Draw the one unchanged cube; only mechanisms, light and inserts move."""
    w = width
    h = w * .76
    x0, y0 = cx - w / 2, cy - h / 2
    x1, y1 = cx + w / 2, cy + h / 2
    accent = CYAN if mode == 'cyan' else RED
    pulse = .5 + .5 * math.sin(t * 4.2)
    glow(im, (x0 - 34, y0 - 32, x1 + 40, y1 + 38), accent, 35,
         round((48 if mode == 'cyan' else 64) + 26 * pulse + 100 * impact))
    d = ImageDraw.Draw(im, 'RGBA')
    # Right side and top planes give the cube weight without changing its design.
    top_depth = w * .15
    d.polygon([(x0 + 16, y0), (x1 - 8, y0), (x1 + top_depth, y0 - top_depth),
               (x0 + top_depth + 22, y0 - top_depth)], fill=(127, 105, 63, 255))
    d.polygon([(x1 - 8, y0), (x1 + top_depth, y0 - top_depth),
               (x1 + top_depth, y1 - top_depth - 12), (x1 - 8, y1)], fill=(57, 45, 31, 255))
    d.polygon([(x0 + top_depth + 22, y0 - top_depth), (x1 + top_depth, y0 - top_depth),
               (x1 + top_depth, y0 - top_depth + 18), (x0 + top_depth + 22, y0 - top_depth + 18)],
              fill=(191, 157, 90, 130))
    d.rounded_rectangle((x0, y0, x1, y1), round(w * .035), fill=BRONZE,
                        outline=(198, 163, 94, 220), width=max(3, round(w * .009)))
    # Hammered metal bands and fixed engraved mathematical symbols.
    for yy in (y0 + h * .17, y1 - h * .17):
        d.line((x0 + 8, yy, x1 - 8, yy), fill=BRONZE_DARK, width=max(5, round(w * .016)))
        d.line((x0 + 12, yy - 3, x1 - 12, yy - 3), fill=BRONZE_LIGHT, width=max(2, round(w * .004)))
    rune_y = y0 + h * .29
    for i, rx in enumerate((x0 + w * .20, x0 + w * .50, x0 + w * .80)):
        rr = w * .043
        d.ellipse((rx - rr, rune_y - rr, rx + rr, rune_y + rr),
                  outline=(*accent[:3], 150), width=max(2, round(w * .006)))
        if i == 0:
            d.polygon([(rx, rune_y - rr * .65), (rx + rr * .65, rune_y + rr * .55),
                       (rx - rr * .65, rune_y + rr * .55)], outline=accent)
        elif i == 1:
            d.line((rx - rr * .6, rune_y, rx + rr * .6, rune_y), fill=accent,
                   width=max(2, round(w * .006)))
            d.line((rx, rune_y - rr * .6, rx, rune_y + rr * .6), fill=accent,
                   width=max(2, round(w * .006)))
        else:
            d.arc((rx - rr * .65, rune_y - rr * .65, rx + rr * .65, rune_y + rr * .65),
                  30, 325, fill=accent, width=max(2, round(w * .006)))
    # Three physical dials across the lower face.
    dial_y = y0 + h * .65
    for i, dx in enumerate((x0 + w * .22, x0 + w * .50, x0 + w * .78)):
        r = w * .105
        d.ellipse((dx - r - 8, dial_y - r - 8, dx + r + 8, dial_y + r + 8),
                  fill=BRONZE_DARK, outline=BRONZE_LIGHT, width=max(2, round(w * .006)))
        d.ellipse((dx - r, dial_y - r, dx + r, dial_y + r), fill=(25, 29, 30, 255),
                  outline=accent, width=max(2, round(w * .005)))
        angle = turns[i]
        for k in range(12):
            a = math.radians(k * 30 + angle)
            r0, r1 = r * .67, r * .84
            d.line((dx + math.cos(a) * r0, dial_y + math.sin(a) * r0,
                    dx + math.cos(a) * r1, dial_y + math.sin(a) * r1),
                   fill=(169, 157, 119, 220), width=max(1, round(w * .004)))
        a = math.radians(angle - 90)
        d.line((dx, dial_y, dx + math.cos(a) * r * .58, dial_y + math.sin(a) * r * .58),
               fill=accent, width=max(3, round(w * .009)))
        d.ellipse((dx - r * .13, dial_y - r * .13, dx + r * .13, dial_y + r * .13),
                  fill=BRONZE_LIGHT)
    # Rising timer insert is the same concealed mechanism in every shot.
    if timer is not None or rise > 0:
        panel_w, panel_h = w * .56, h * .34
        py = y0 - panel_h * (.25 + .75 * rise) - h * .06
        px = cx - panel_w / 2
        if rise < 1:
            d.rectangle((px + panel_w * .46, py + panel_h * rise, px + panel_w * .54, y0),
                        fill=(22, 25, 26, 255))
        glow(im, (px - 10, py - 10, px + panel_w + 10, py + panel_h + 10), RED, 22, 110)
        d.rounded_rectangle((px, py, px + panel_w, py + panel_h), 14,
                            fill=(12, 14, 16, 250), outline=RED, width=max(3, round(w * .007)))
        value = '60' if timer is None else str(max(0, int(timer))).zfill(2)
        font = ImageFont.truetype(LATIN, round(panel_h * .70))
        bb = d.textbbox((0, 0), value, font=font)
        d.text((cx - (bb[2] - bb[0]) / 2, py + panel_h * .10), value, font=font,
               fill=(255, 65, 58, 255), stroke_width=2, stroke_fill=(80, 0, 0, 255))
    if warning:
        panel = (x0 + w * .08, y0 + h * .34, x1 - w * .08, y0 + h * .57)
        d.rounded_rectangle(panel, 10, fill=(18, 7, 9, 238), outline=RED, width=max(2, round(w * .005)))
        phrase = 'Look Behind You'
        size = round(w * .082)
        font = ImageFont.truetype(LATIN, size)
        while d.textlength(phrase, font=font) > panel[2] - panel[0] - 24 and size > 12:
            size -= 2
            font = ImageFont.truetype(LATIN, size)
        bb = d.textbbox((0, 0), phrase, font=font)
        d.text((cx - (bb[2] - bb[0]) / 2, panel[1] + (panel[3] - panel[1] - (bb[3] - bb[1])) / 2 - bb[1]),
               phrase, font=font, fill=(255, 72, 62, 255))
    # Small seam light and a red alarm lamp.
    d.line((x0 + w * .06, y1 - h * .07, x1 - w * .06, y1 - h * .07),
           fill=(*accent[:3], round(110 + 100 * pulse)), width=max(2, round(w * .006)))
    lamp = (x1 - w * .09, y0 + h * .08)
    d.ellipse((lamp[0] - 8, lamp[1] - 8, lamp[0] + 8, lamp[1] + 8),
              fill=(255, 58, 48, 255) if mode != 'cyan' else (62, 182, 192, 255))
    return {'front': (x0, y0, x1, y1), 'dial_y': dial_y}
