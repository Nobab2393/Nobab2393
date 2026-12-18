"""The Deadly Puzzle — Part 3: animated grand-finale master."""
from pathlib import Path
import json, math, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import imageio_ffmpeg
import puzzle_gfx as gfx
import puzzle_rig as rig
import family_rig
import props
import part2_fx as fx
import part3_fx as p3

P = Path(__file__).resolve().parent
ROOT = P.parent
W, H, FPS = 1080, 1920, 24
FF = imageio_ffmpeg.get_ffmpeg_exe()
LATIN = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
T = json.loads((P/'timing.json').read_text())
D = float(T['duration'])
SC = T['scenes']
ZERO = float(T['zero_time'])
WHITE = float(T['white_time'])
CARDS = json.loads((P/'subtitle-cards.json').read_text())
CAPS = [(c, gfx.caption_image(c['text'])) for c in CARDS]


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x*x*(3-2*x)


def impulse(t, at, duration=.5, amount=1):
    return amount*(1-smooth((t-at)/duration)) if at <= t < at+duration else 0


def timer_value(t):
    if t < 3.4: return 4
    if t < 6.5: return 3
    if t < SC['move'] + .9: return 2
    if t < ZERO: return 1
    return 0


def caption(im, t):
    if ZERO <= t < WHITE: return
    for c, p in CAPS:
        if c['start'] <= t < c['end']:
            im.alpha_composite(p, (0, H-118-p.height))
            return


def callback(im, t, at=9.0):
    if not at <= t < at+3.0: return
    pulse = .5 + .5*math.sin(t*11)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    d.rounded_rectangle((70, 320, 610, 430), 18, fill=(19, 7, 9, 220),
                        outline=(255, 49, 47, round(170+70*pulse)), width=5)
    font = ImageFont.truetype(LATIN, 39)
    d.text((104, 351), 'LOOK BEHIND YOU', font=font, fill=(255, 91, 77, 255))
    im.alpha_composite(layer)


def choice_wide(t, orko_x=200, gas_intensity=.72, feed=True):
    world = gfx.background('choice-room')
    if feed:
        fx.family_feed(world, 350, 420, 580, 820, t, look=-1, hologram=True)
    fx.gas(world, t, gas_intensity, (735, 1230))
    props.draw_box(world, 780, 1450, 520, t, 'red', (0, 20*math.sin(t), 0),
                   timer=timer_value(t), rise=1)
    p3.button_console(world, 780, 1450, 500, t, hover=0)
    gfx.shadow(world, orko_x, 1830, 200, .44)
    rig.draw_orko(world, orko_x, 1830, 1120, t, mood='scared', gesture='freeze',
                  look=1, tremble=.8, rim=(248, 100, 85, 255))
    return world


def hook_scene(t):
    u = t - SC['hook']
    if u < 3.0 or u >= 6.2:
        world = choice_wide(t, 200, .72, True)
        world = gfx.camera(world, 1.045 + .025*smooth(u/8.5),
                           math.sin(t*91)*1.2, math.cos(t*83)*1.0)
    else:
        world = gfx.background('button-macro')
        fx.gas(world, t, .42, (720, 1080))
        props.draw_box(world, 740, 1070, 360, t, 'red', timer=timer_value(t), rise=1)
        p3.button_console(world, 740, 1070, 450, t, hover=0)
        gfx.shadow(world, 410, 1880, 220, .42)
        rig.draw_orko(world, 410, 1900, 1420, t, mood='scared', gesture='reach',
                      look=1, tremble=1.25, rim=(255, 117, 82, 255))
        world = gfx.camera(world, 1.03 + .025*smooth((u-3)/3.2), -15, 0)
    gfx.atmosphere(world, t, 12, 'blackout')
    return world


def memory_insert(world, t, second=False):
    world = gfx.background('button-macro')
    turn = (t * (210 if second else 150)) % 360
    props.draw_box(world, 650, 1110, 650, t, 'red',
                   (0 if second else turn, turn if second else 0, 0),
                   timer=2 if not second else 1, rise=1)
    if second:
        fx.gas(world, t, .68, (680, 1060))
    gfx.shadow(world, 210, 1880, 180, .40)
    rig.draw_orko(world, 210, 1900, 1350, t, mood='focused', gesture='dial',
                  look=1, tremble=.55, rim=(255, 101, 84, 255))
    return world


def logic_scene(t):
    u = t - SC['logic']
    if 2.8 <= u < 5.4:
        world = memory_insert(t, False)
        world = gfx.camera(world, 1.05 + .03*smooth((u-2.8)/2.6), 0, 0)
    elif 5.4 <= u < 8.4:
        world = memory_insert(t, True)
        world = gfx.camera(world, 1.07 + .025*smooth((u-5.4)/3), 0, 0)
    elif u < 9.6:
        world = choice_wide(t, 200, .68, True)
        callback(world, t, SC['logic'] + .35)
        world = gfx.camera(world, 1.055 + .035*smooth(u/9.6), 0, 0)
    else:
        world = gfx.background('choice-room')
        fx.gas(world, t, .62, (735, 1230))
        gfx.shadow(world, 490, 1880, 240, .45)
        info = rig.draw_orko(world, 480, 1900, 1500, t, mood='focused',
                             gesture='inspect', look=0, tremble=.12,
                             rim=(133, 225, 222, 255))
        rig.magnifier(world, info['hands'][1], info['scale'], -58)
        world = gfx.camera(world, 1.035 + .035*smooth((u-9.6)/2), 0, -12)
    gfx.atmosphere(world, t, 21, 'blackout')
    return world


def move_scene(t):
    u = t - SC['move']
    withdraw = smooth((t-21.75)/1.0)
    world = gfx.background('button-macro')
    fx.gas(world, t, .78, (730, 1080))
    props.draw_box(world, 740, 1070, 360, t, 'red', timer=timer_value(t), rise=1)
    p3.button_console(world, 740, 1070, 450, t, hover=0)
    gfx.shadow(world, 410-withdraw*60, 1880, 220, .42)
    info = rig.draw_orko(world, 410-withdraw*60, 1900, 1420, t,
                         mood='scared' if t < 23.7 else 'focused',
                         eyes=2 if 23.75 <= t < WHITE else None,
                         gesture='freeze' if withdraw > .55 else 'reach',
                         prev_gesture='reach', gesture_mix=withdraw,
                         look=1, tremble=1.25*(1-withdraw)+.15,
                         rim=(255, 116, 81, 255))
    world = gfx.camera(world, 1.05 + .035*smooth(u/5.6),
                       math.sin(t*101)*(1.1+1.5*impulse(t, ZERO, .5, 1)), 0)
    gfx.atmosphere(world, t, 46, 'blackout')
    return world


def white_scene(t):
    world = gfx.background('white-room')
    props.draw_box(world, 780, 1450, 520, t, 'cyan', timer=None, rise=0)
    gfx.shadow(world, 360, 1830, 220, .26)
    rig.draw_orko(world, 360, 1830, 1180, t, mood='confident', gesture='freeze',
                  look=1, tremble=0, rim=(169, 244, 255, 255))
    # The hologram vanishes as cyan pixels in the first moments of white light.
    u = (t-WHITE)/1.0
    if 0 <= u < 1:
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer, 'RGBA')
        for i in range(55):
            x = 330 + (i*83 % 620)
            y = 410 + (i*137 % 840) - u*150
            r = 5 + i % 11
            d.rectangle((x, y, x+r, y+r), fill=(98, 233, 226, round(170*(1-u))))
        im = layer.filter(ImageFilter.GaussianBlur(1))
        world.alpha_composite(im)
    world = gfx.camera(world, 1.045 - .02*smooth((t-WHITE)/2.8), 0, 0)
    gfx.atmosphere(world, t, 60, 'cyan', fog=False)
    if t < WHITE + .18:
        world.alpha_composite(Image.new('RGBA', (W, H), (245, 255, 255,
                                      round(210*(1-(t-WHITE)/.18)))))
    return world


def end_text(im, t):
    if t < 38.65: return
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer, 'RGBA')
    d.rounded_rectangle((62, 1375, 1018, 1595), 26, fill=(5, 8, 14, 220),
                        outline=(255, 201, 60, 210), width=4)
    for text, y, size, col in [('WOULD YOU SURVIVE?', 1405, 64, (255, 220, 68, 255)),
                               ('COMMENT BELOW!', 1494, 66, (250, 252, 255, 255))]:
        font = ImageFont.truetype(LATIN, size)
        bb = d.textbbox((0, 0), text, font=font)
        d.text(((W-(bb[2]-bb[0]))/2, y), text, font=font, fill=col,
               stroke_width=3, stroke_fill=(8, 9, 13, 255))
    im.alpha_composite(layer)


def finale_scene(t):
    u = t - SC['finale']
    world = gfx.background('diamond-room')
    # Projection fades in first; the key then rises from the open cube.
    if u > .35:
        p3.projection(world, (85, 265, 995, 755), t, round(255*smooth((u-.35)/1.2)), 46)
    rise = smooth((u-.45)/2.4)
    key_y = 1950 - 710*rise
    props.draw_box(world, 800, 1480, 520, t, 'cyan', timer=None, rise=0)
    key_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    p3.diamond_key(key_layer, 800, key_y, 1.25, rise, t)
    # The key emerges through the top plane; no diamonds leak below the cube.
    key_layer.paste((0, 0, 0, 0), (0, 1370, W, H))
    world.alpha_composite(key_layer)
    reunion = smooth((u-4.8)/1.5)
    if reunion > 0:
        gfx.shadow(world, -180+380*reunion, 1850, 155, .24)
        gfx.shadow(world, -130+540*reunion, 1850, 125, .22)
        family_rig.draw_family(world, 'mother', -180+380*reunion, 1850, 950, t,
                               look=1, tremble=0, mood='happy', rim=(107, 236, 160, 255))
        family_rig.draw_family(world, 'brother', -130+540*reunion, 1850, 730, t,
                               look=1, tremble=0, mood='happy', rim=(255, 143, 190, 255))
    ox = 320 + 300*reunion
    gfx.shadow(world, ox, 1850, 205, .30)
    rig.draw_orko(world, ox, 1850, 1150, t, mood='confident' if reunion > .7 else 'focused',
                  gesture='freeze', look=-1 if reunion > .5 else 1,
                  tremble=0, rim=(169, 244, 255, 255))
    world = gfx.camera(world, 1.025 + .035*smooth(u/12), 0, -10)
    gfx.atmosphere(world, t, 72, 'cyan', fog=False)
    end_text(world, t)
    return world


def scene(t):
    if t < SC['logic']: return hook_scene(t)
    if t < SC['move']: return logic_scene(t)
    if t < ZERO: return move_scene(t)
    if t < WHITE: return Image.new('RGBA', (W, H), (0, 0, 0, 255))
    if t < SC['finale']: return white_scene(t)
    return finale_scene(t)


def world_frame(t):
    if ZERO <= t < WHITE: return scene(t)
    for b in (SC['logic'], SC['move'], SC['finale']):
        if 0 <= t-b < .17:
            return Image.blend(scene(max(0, b-.02)), scene(t), smooth((t-b)/.17))
    if 0 <= t-WHITE < .17:
        return Image.blend(Image.new('RGBA', (W, H), (245, 255, 255, 255)),
                           scene(t), smooth((t-WHITE)/.17))
    return scene(t)


def frame(t):
    if ZERO <= t < WHITE:
        return Image.new('RGB', (W, H), (0, 0, 0))
    world = world_frame(t)
    if t < ZERO:
        p3.big_timer(world, timer_value(t), center=(850, 205), size=138)
    caption(world, t)
    return world.convert('RGB')


def render(out, test=False):
    duration = 5.0 if test else D
    cmd = [FF, '-y', '-v', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', str(P/'mix.wav'),
           '-t', f'{duration:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
           '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart',
           '-metadata', 'title=The Deadly Puzzle — Part 3 (Grand Finale)',
           '-metadata', 'comment=Patience wins: the diamond-key grand finale',
           str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    count = round(duration*FPS)
    for i in range(count):
        proc.stdin.write(frame(i/FPS).tobytes())
        if i % FPS == 0: print(f'{"test" if test else "film"} {i//FPS:02d} / {round(duration)} sec', flush=True)
    proc.stdin.close()
    if proc.wait(): raise RuntimeError('ffmpeg failed')
    print('Finished', out)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'test':
        render(ROOT/'deadly-puzzle-part3-scene1-5s-test.mp4', test=True)
    elif len(sys.argv) > 1 and sys.argv[1] == 'stills':
        points = [1.0, 3.8, 6.8, 9.2, 12.3, 15.1, 17.9, 20.6, 22.5, 24.6,
                  ZERO+.4, WHITE+.5, 29.8, 32.5, 35.7, 38.2, 41.0, 44.3]
        for i, t in enumerate(points):
            p = P/f'still-{i:02d}.png'
            frame(t).save(p)
            print(p)
    else:
        render(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/'deadly-puzzle-part3-1080x1920.mp4')
