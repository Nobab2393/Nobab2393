"""Render the five-second scene-one approval test."""
from pathlib import Path
import json, math, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw
import imageio_ffmpeg
import puzzle_gfx as gfx
import puzzle_rig as rig
import props

P = Path(__file__).resolve().parent
ROOT = P.parent
W, H, FPS = 1080, 1920, 24
FF = imageio_ffmpeg.get_ffmpeg_exe()
T = json.loads((P / 'test-timing.json').read_text())
CAPS = [(c, gfx.caption_image(c['text'])) for c in T['cues']]


def smooth(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def subtitles(im, t):
    for c, p in CAPS:
        if c['start'] <= t < c['end']:
            im.alpha_composite(p, (0, H - 126 - p.height))
            break


def test_frame(t):
    world = gfx.background('room-cyan')
    turns = (t * 24, -t * 17, t * 11)
    props.draw_box(world, 675, 1060, 430, t, 'cyan', turns)
    rig.draw_orko(world, 220, 1810, 1250, t, mood='scared', gesture='freeze', look=1,
                  tremble=.38, rim=(112, 207, 239, 255))
    zoom = 1.05 + .25 * smooth(t / 5)
    world = gfx.camera(world, zoom, 38 * smooth(t / 5), 0)
    gfx.atmosphere(world, t, 3, 'cyan')
    if 2.50 <= t < 2.66:
        u = 1 - (t - 2.50) / .16
        flash = Image.new('RGBA', (W, H), (172, 236, 255, round(105 * u)))
        world.alpha_composite(flash)
    subtitles(world, t)
    return world.convert('RGB')


def render():
    out = ROOT / 'deadly-puzzle-scene1-5s-test.mp4'
    cmd = [FF, '-y', '-v', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', str(P / 'test.wav'),
           '-t', '5', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20',
           '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-pix_fmt', 'yuv420p',
           '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(120):
        t = i / FPS
        proc.stdin.write(test_frame(t).tobytes())
        if i % 24 == 0:
            print('test rendered', i // FPS, '/ 5', flush=True)
    proc.stdin.close()
    if proc.wait():
        raise RuntimeError('ffmpeg failed')
    print('Finished', out)


def thumbnail():
    test_frame(0).save(P / 'scene1-test-frame.png')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'thumb':
        thumbnail()
    else:
        render()
