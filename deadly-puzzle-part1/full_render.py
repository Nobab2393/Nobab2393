"""Full 50-second cinematic Deadly Puzzle film, scene animation and CTA ending."""
from pathlib import Path
import json, math, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio_ffmpeg
import puzzle_gfx as gfx
import puzzle_rig as rig
import props

P = Path(__file__).resolve().parent
ROOT = P.parent
W, H, FPS, D = 1080, 1920, 24, 50.0
FF = imageio_ffmpeg.get_ffmpeg_exe()
T = json.loads((P / 'timing.json').read_text())
CARDS = json.loads((P / 'subtitle-cards.json').read_text())
CAPS = [(c, gfx.caption_image(c['text'])) for c in CARDS]
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def clamp(x):
    return max(0.0, min(1.0, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def pose(t, start, previous, target, duration=.45):
    u = smooth((t - start) / duration)
    u = u + .06 * math.sin(2 * math.pi * u) * (1 - u)
    return previous, target, u


def walk_pose(t, start, duration, x0, x1, cycles):
    if t >= start + duration:
        return x1, False, cycles, 0.0
    u = clamp((t - start) / duration)
    blend = min(smooth(u / .07), smooth((1 - u) / .16))
    return x0 + (x1 - x0) * u, True, cycles * u, blend


def subtitles(im, t):
    for c, p in CAPS:
        if c['start'] <= t < c['end']:
            im.alpha_composite(p, (0, H - 124 - p.height))
            break


def finish(world, t, zoom, px, py, mode, seed, shake=0):
    if shake:
        u = clamp((t - 26.85) / .55)
        amp = 12 * (1 - u)
        px += math.sin(t * 101) * amp
        py += math.cos(t * 83) * amp * .55
    world = gfx.camera(world, zoom, px, py)
    gfx.atmosphere(world, t, seed, mode)
    return world


def box(world, t, cx, cy, width, turns=None, warning=False, mode=None, rise=None):
    if turns is None:
        turns = (t * 22, -t * 16, t * 11)
    if mode is None:
        mode = 'cyan' if t < 26.85 else ('red' if t < 42.5 else 'blackout')
    timer = None
    if t >= 27.0:
        timer = 60 - int(max(0, t - 27.0) // 1)
    if rise is None:
        rise = smooth((t - 26.90) / .65) if 26.85 <= t < 28.0 else (1.0 if t >= 28.0 else 0.0)
    return props.draw_box(world, cx, cy, width, t, mode, turns,
                          timer=timer, warning=warning, rise=rise,
                          impact=1.0 if 26.85 <= t < 26.93 else 0.0)


def orko(world, x, ground, height, t, mood='normal', gesture='rest', look=1,
         rim=(112, 207, 239, 255), **kwargs):
    return rig.draw_orko(world, x, ground, height, t, mood=mood, gesture=gesture,
                         look=look, rim=rim, **kwargs)


def hook(t):
    if t < 2.55:
        world = gfx.background('room-cyan')
        box(world, t, 675, 1060, 430)
        orko(world, 220, 1810, 1250, t, 'scared', 'freeze', 1, tremble=.38)
        world = finish(world, t, 1.05 + .20 * smooth(t / 5), 38 * smooth(t / 5), 0, 'cyan', 3)
    elif t < 5.0:
        u = (t - 2.55) / 2.45
        world = gfx.background('mechanism-macro')
        box(world, t, 560, 990, 610, (t * 34, -t * 23, t * 15))
        world = finish(world, t, 1.06 + .12 * smooth(u), 35 * (1 - u), 0, 'cyan', 4)
    elif t < 7.25:
        world = gfx.background('room-cyan')
        orko(world, 540, 1980, 1610, t, 'scared', 'freeze', 1, tremble=.55)
        world = finish(world, t, 1.04 + .05 * smooth((t - 5.0) / 2.25), -35, 0, 'cyan', 5)
    else:
        world = gfx.background('mechanism-macro')
        box(world, t, 540, 1010, 590, (t * 25, -t * 18, t * 12))
        world = finish(world, t, 1.11 + .05 * smooth((t - 7.25) / 2.15), 25, 0, 'cyan', 6)
    if 2.50 <= t < 2.66:
        world.alpha_composite(Image.new('RGBA', (W, H), (177, 236, 255, round(105 * (1 - (t - 2.50) / .16)))))
    return world


def setup(t):
    if t < 12.65:
        x, walking, phase, blend = walk_pose(t, 9.40, 3.25, -75, 300, 1.5)
        world = gfx.background('room-cyan')
        box(world, t, 720, 1080, 360)
        prev, target, mix = pose(t, 11.45, 'rest', 'inspect', .65)
        orko(world, x, 1760, 1250, t, 'focused', target, 1, walking=walking,
             phase=phase, walk_blend=blend, prev_gesture=prev, gesture_mix=mix)
        world = finish(world, t, 1.02 + .035 * smooth((t - 9.4) / 3.25), 10, 0, 'cyan', 7)
    elif t < 16.85:
        world = gfx.background('room-cyan')
        box(world, t, 720, 1080, 360)
        info = orko(world, 320, 1760, 1250, t, 'focused', 'inspect', 1)
        rig.magnifier(world, info['hands'][1], info['scale'], -42)
        world = finish(world, t, 1.04 + .045 * smooth((t - 12.65) / 4.2), -15, 0, 'cyan', 8)
    elif t < 19.55:
        world = gfx.background('mechanism-macro')
        box(world, t, 540, 980, 625, (t * 30, -t * 21, t * 13))
        world = finish(world, t, 1.08 + .08 * smooth((t - 16.85) / 2.70), -20, 0, 'cyan', 9)
    else:
        world = gfx.background('room-cyan')
        turns = (min(360, (t - 19.4) * 65), -t * 18, t * 12)
        box(world, t, 720, 1080, 360, turns)
        prev, target, mix = pose(t, 19.55, 'inspect', 'dial', .45)
        orko(world, 310, 1760, 1250, t, 'confident', target, 1,
             prev_gesture=prev, gesture_mix=mix)
        world = finish(world, t, 1.055 + .06 * smooth((t - 19.55) / 2.7), 10, 0, 'cyan', 10)
    return world


def action(t):
    if t < 26.80:
        world = gfx.background('room-cyan')
        turns = (min(360, (t - 19.4) * 82), -t * 18, t * 12)
        box(world, t, 720, 1080, 360, turns)
        orko(world, 310, 1760, 1250, t, 'confident', 'dial', 1)
        world = finish(world, t, 1.09 + .09 * smooth((t - 22.25) / 4.55), 18, 0, 'cyan', 11)
    elif t < 29.0:
        world = gfx.background('room-red')
        box(world, t, 540, 1030, 545, (360 + math.sin(t * 35) * 5, -t * 18, t * 12),
            rise=smooth((t - 26.88) / .62))
        prev, target, mix = pose(t, 26.85, 'dial', 'shock', .28)
        # Approximately 0.5 seconds of slow motion on the timer-reveal reaction.
        ot = 26.85 + (t - 26.85) * .38 if t < 27.35 else t - .3135
        orko(world, 205, 1820, 1260, ot, 'shocked', target, 1, tremble=.8,
             prev_gesture=prev, gesture_mix=mix)
        world = finish(world, t, 1.13 + .06 * smooth((t - 26.8) / 2.2), 20, 0, 'red', 12, shake=1)
    elif t < 32.35:
        world = gfx.background('room-red')
        box(world, t, 540, 1020, 510, (360 + math.sin(t * 31) * 4, -t * 18, t * 12))
        world = finish(world, t, 1.10 + .07 * smooth((t - 29.0) / 3.35), -12, 0, 'red', 13)
    else:
        world = gfx.background('room-red')
        box(world, t, 790, 1100, 380, (360 + math.sin(t * 31) * 4, -t * 18, t * 12))
        prev, target, mix = pose(t, 32.30, 'shock', 'freeze', .40)
        orko(world, 340, 1810, 1300, t, 'shocked', target, 1, tremble=.75,
             prev_gesture=prev, gesture_mix=mix)
        world = finish(world, t, 1.12 + .10 * smooth((t - 32.35) / 2.95), 12, 0, 'red', 14)
    if 26.85 <= t < 26.94:
        world.alpha_composite(Image.new('RGBA', (W, H), (255, 38, 34, 185)))
    return world


def cliff(t):
    if t < 37.50:
        world = gfx.background('room-blackout')
        box(world, t, 540, 960, 650, (360, -t * 18, t * 12), warning=True)
        world = finish(world, t, 1.09 + .10 * smooth((t - 35.30) / 2.2), 0, -15, 'blackout', 15)
    elif t < 40.95:
        world = gfx.background('room-blackout')
        look = 1 - 2 * smooth((t - 39.25) / 1.25)
        orko(world, 540, 2020, 1660, t, 'scared', 'freeze', look, tremble=.9,
             rim=(242, 107, 99, 255))
        world = finish(world, t, 1.06 + .09 * smooth((t - 37.50) / 3.45), -18, 0, 'blackout', 16)
    else:
        mode = 'blackout' if t >= 42.50 else 'red'
        world = gfx.background('room-blackout')
        box(world, t, 835, 1100, 350, (360, -t * 18, t * 12), warning=True, mode=mode)
        look = -1 * smooth((t - 40.95) / 1.35)
        prev, target, mix = pose(t, 41.35, 'freeze', 'look_back', .65)
        orko(world, 475, 1810, 1340, t, 'scared', target, look, tremble=.8,
             rim=(223, 92, 91, 255) if mode == 'red' else (132, 149, 177, 255),
             prev_gesture=prev, gesture_mix=mix)
        world = finish(world, t, 1.09 + .08 * smooth((t - 40.95) / 3.05), 15, 0, mode, 17)
    return world


def cta(t):
    im = Image.new('RGBA', (W, H), (2, 3, 7, 255))
    d = ImageDraw.Draw(im, 'RGBA')
    pulse = .5 + .5 * math.sin(t * 3.0)
    d.ellipse((170, 430, 910, 1170), fill=(85, 4, 12, round(18 + 12 * pulse)))
    im = im.filter(__import__('PIL').ImageFilter.GaussianBlur(55))
    d = ImageDraw.Draw(im)
    title = 'PART 2 COMING TOMORROW!'
    sub = 'Follow for Part 2'
    f1 = ImageFont.truetype(LATIN, 61)
    f2 = ImageFont.truetype(LATIN, 43)
    for text, font, y, col in ((title, f1, 710, (255, 239, 214, 255)),
                               (sub, f2, 825, (255, 74, 67, 255))):
        bb = d.textbbox((0, 0), text, font=font)
        x = (W - (bb[2] - bb[0])) / 2
        d.text((x, y), text, font=font, fill=col, stroke_width=3, stroke_fill=(0, 0, 0, 255))
    d.line((280, 940, 800, 940), fill=(177, 36, 42, 220), width=3)
    gfx.atmosphere(im, t, 23, 'blackout', fog=False)
    return im


def frame(t):
    if t < 9.40:
        im = hook(t)
    elif t < 22.25:
        im = setup(t)
    elif t < 35.30:
        im = action(t)
    elif t < 44.0:
        im = cliff(t)
    else:
        im = cta(t)
    subtitles(im, t)
    return im.convert('RGB')


def render_full():
    out = ROOT / 'deadly-puzzle-part1-1080x1920.mp4'
    cmd = [FF, '-y', '-v', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', str(P / 'mix.wav'),
           '-t', str(D), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
           '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(round(D * FPS)):
        t = i / FPS
        proc.stdin.write(frame(t).tobytes())
        if i % (FPS * 2) == 0:
            print('full rendered', i / FPS, '/', D, flush=True)
    proc.stdin.close()
    if proc.wait():
        raise RuntimeError('ffmpeg failed')
    print('Finished', out)


def assets():
    frame(0).save(P / 'thumbnail.png')
    frame(46).save(P / 'cta-frame.png')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'assets':
        assets()
    else:
        render_full()