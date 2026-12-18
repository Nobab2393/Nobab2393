"""Shared laser, gas and live-feed effects for The Deadly Puzzle."""
import math
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import numpy as np
import family_rig

LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
RED = (255, 42, 45, 255)
GREEN = (96, 226, 125, 255)


def line_glow(im, a, b, color, width=5, alpha=180):
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.line((a, b), fill=(*color[:3], alpha), width=width * 5)
    layer = layer.filter(ImageFilter.GaussianBlur(width * 2))
    im.alpha_composite(layer)
    d = ImageDraw.Draw(im, 'RGBA')
    d.line((a, b), fill=(*color[:3], alpha), width=width * 2)
    d.line((a, b), fill=(255, 225, 220, min(255, alpha + 40)), width=max(1, width // 2))


def laser(im, source, target, t):
    line_glow(im, source, target, RED, 5, 190)
    d = ImageDraw.Draw(im, 'RGBA')
    x, y = target
    r = 18 + 5 * math.sin(t * 9)
    d.ellipse((x-r, y-r, x+r, y+r), outline=(255, 90, 78, 220), width=4)
    d.line((x - 26, y, x + 26, y), fill=(255, 190, 176, 220), width=2)
    d.line((x, y - 26, x, y + 26), fill=(255, 190, 176, 220), width=2)


@lru_cache(maxsize=8)
def green_vignette(intensity=1.0):
    w, h = 1080, 1920
    yy, xx = np.mgrid[0:h, 0:w]
    q = np.sqrt(((xx-w/2)/(w*.65))**2 + ((yy-h/2)/(h*.60))**2)
    a = np.clip((q-.34)*135*intensity, 0, 155).astype(np.uint8)
    out = Image.new('RGBA', (w, h), (29, 112, 56, 0))
    out.putalpha(Image.fromarray(a, 'L'))
    return out


def gas(im, t, intensity=1.0, origin=(650, 1120)):
    if intensity <= 0: return
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(15):
        life = (t * (.16 + i * .006) + i * .137) % 1.0
        x = origin[0] + math.sin(i * 2.1 + t * .6) * (70 + 280 * life)
        y = origin[1] - life * 620 + math.cos(i * 1.3 + t) * 35
        rx = (80 + 170 * life) * intensity
        ry = (45 + 100 * life) * intensity
        d.ellipse((x-rx, y-ry, x+rx, y+ry), fill=(73, 179, 88, round(45 * intensity * (1-life*.45))))
    layer = layer.filter(ImageFilter.GaussianBlur(35))
    im.alpha_composite(layer)
    im.alpha_composite(green_vignette(intensity))


def family_feed(im, x, y, w, h, t, look=-1, hologram=False):
    feed = Image.new('RGBA', (round(w), round(h)), (6, 17, 19, 255))
    d = ImageDraw.Draw(feed)
    d.rectangle((0, 0, w, h), fill=(8, 24, 26, 255))
    for i in range(6):
        yy = h * (i + 1) / 7
        d.line((0, yy, w, yy), fill=(46, 81, 74, 35), width=3)
    d.line((w*.08, h*.10, w*.08, h*.94), fill=(107, 142, 131, 90), width=7)
    d.line((w*.92, h*.10, w*.92, h*.94), fill=(107, 142, 131, 90), width=7)
    family_rig.draw_family(feed, 'mother', w*.34, h*.94, h*.80, t, look=look,
                           tremble=.45, rim=(107, 236, 160, 255))
    family_rig.draw_family(feed, 'brother', w*.70, h*.94, h*.64, t, look=look,
                           tremble=.65, rim=(255, 143, 190, 255))
    d = ImageDraw.Draw(feed, 'RGBA')
    d.polygon([(w*.08, 0), (w*.35, 0), (w*.16, h), (w*.02, h)], fill=(196, 238, 229, 15))
    for yy in range(0, round(h), 7):
        d.line((0, yy, w, yy), fill=(170, 224, 203, 10), width=1)
    d.rectangle((8, 8, w-8, h-8), outline=(141, 192, 175, 120), width=4)
    if int(t*2) % 2 == 0:
        d.ellipse((24, 24, 48, 48), fill=(255, 42, 45, 240))
    if hologram:
        cyan = Image.new('RGBA', feed.size, (56, 226, 214, 0))
        a = np.zeros((feed.height, feed.width), dtype=np.uint8)
        a[::5, :] = 28
        cyan.putalpha(Image.fromarray(a, 'L'))
        feed.alpha_composite(cyan)
    im.alpha_composite(feed, (round(x), round(y)))
    d = ImageDraw.Draw(im, 'RGBA')
    d.rectangle((x-8, y-8, x+w+8, y+h+8), outline=(57, 74, 71, 255), width=10)
    return feed
