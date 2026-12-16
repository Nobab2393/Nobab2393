"""Cinematic stickman Tania/Meem film, acting test, sheet assets and endings."""
from pathlib import Path
import json, math, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw
import imageio_ffmpeg
import rig, gfx
P = Path(__file__).resolve().parent
ROOT = P.parent
W, H, FPS, D = 1080, 1920, 24, 50.0
FF = imageio_ffmpeg.get_ffmpeg_exe()
T = json.loads((P / 'timing.json').read_text())
V = {}
for p in (P / 'timed').glob('*.wav'):
    with wave.open(str(p), 'rb') as w:
        V[p.stem] = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768
RIM = {
    'bedroom': (114, 183, 204, 255), 'corridor': (105, 205, 174, 255),
    'meem-room': (246, 177, 105, 255), 'father-room': (219, 184, 142, 255),
    'choice-room': (142, 175, 215, 255),
}
SUBS = []
for cue in T['cues']:
    SUBS.extend(gfx.split_cue(cue))

TANIA_GESTURES = [
    (0.00, 'freeze', True), (3.05, 'rest', False), (9.65, 'freeze', True),
    (17.55, 'dial', True), (21.115, 'rest', True), (21.92, 'freeze', False),
    (23.00, 'hand_mouth', False), (25.35, 'hand_mouth', True),
    (28.00, 'freeze', False), (33.45, 'heart', True), (35.35, 'drop', True),
    (37.15, 'drop', True), (46.10, 'freeze', True),
]
MEEM_GESTURES = [(25.35, 'freeze', True), (28.50, 'drop', False),
                 (35.35, 'plead', True), (37.15, 'rest', True)]
TANIA_TEST_GESTURES = [(0.00, 'rest', True), (2.00, 'freeze', False)]
MEEM_TEST_GESTURES = [(0.00, 'rest', True), (2.80, 'freeze', False), (4.00, 'plead', False)]


def gesture_state(keys, t):
    idx = 0
    for i, (start, _, _) in enumerate(keys):
        if t >= start:
            idx = i
    start, target, cut = keys[idx]
    prev = keys[idx - 1][1] if idx else target
    if cut or target == prev:
        u = 1.0
    else:
        u = clamp((t - start) / .48)
        # A small anticipation/follow-through around the eased gesture.
        u = smooth(u) + .07 * math.sin(2 * math.pi * u) * (1 - u)
    return prev, target, u

CAP = {c['text']: gfx.caption_image(c['text']) for c in SUBS}


def clamp(x):
    return max(0.0, min(1.0, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def viseme(name, t):
    if name not in V:
        return 0
    v = V[name]
    c = round(t * 48000)
    n = round(.045 * 48000)
    q = v[max(0, c - n // 2):min(len(v), c + n // 2)]
    if len(q) < 100:
        return 0
    rms = float(np.sqrt(np.mean(q * q)))
    if rms < .018:
        return 0
    z = float(np.mean(np.abs(np.diff(np.sign(q))))) / 2
    if z > .24:
        return 4
    if rms > .13:
        return 2
    if z < .11:
        return 3
    return 1


def actor(im, name, x, ground, height, t, scene, **kwargs):
    rim = RIM.get(scene, RIM['bedroom'])
    rig.shadow(im, x, ground, height, .34)
    return rig.draw_character(im, name, x, ground, height, t, rim=rim, **kwargs)


def enter_to(mark, height, cycles, t, start, duration, facing=1):
    if t >= start + duration:
        return mark, False, 0.0, 0.0
    u = clamp((t - start) / duration)
    stride = rig.STRIDE * height / 1000.0
    origin = mark - facing * stride * cycles
    x = origin + facing * stride * cycles * u
    blend = min(smooth(u / .10), smooth((1 - u) / .22))
    return x, True, cycles * u, blend


def tania(im, t, x, ground, height, scene, expression='normal', gesture='rest', look=1, test=False, **kwargs):
    keys = TANIA_TEST_GESTURES if test else TANIA_GESTURES
    prev, target, mix = gesture_state(keys, t)
    return actor(im, 'tania', x, ground, height, t, scene, expression=expression,
                 gesture=target, look=look, prev_gesture=prev, gesture_mix=mix, **kwargs)


def meem(im, t, x, ground, height, scene, expression='normal', gesture='rest', look=-1, speaking=False, test=False, **kwargs):
    v = viseme('meem', t - (4.8 if test else 35.35)) if speaking else 0
    keys = MEEM_TEST_GESTURES if test else MEEM_GESTURES
    prev, target, mix = gesture_state(keys, t)
    return actor(im, 'meem', x, ground, height, t, scene, expression=expression,
                 gesture=target, look=look, viseme=v, prev_gesture=prev, gesture_mix=mix, **kwargs)


def world(name, t, zoom=1.0, px=0, py=0, atmosphere_seed=0):
    im = gfx.background(name)
    return im


def finish_world(im, t, zoom, scene, seed, shake=0):
    im = gfx.camera(im, zoom, 0, 0)
    if shake > 0:
        u = clamp((t - 28.5) / .32)
        if u < 1:
            amp = 9 * (1 - u)
            im = gfx.camera(im, 1.0, math.sin(t * 93) * amp, math.cos(t * 77) * amp * .55)
    gfx.atmosphere(im, t, seed)
    gfx.vignette(im, 34)
    return im


def scene_message(t):
    scene = 'bedroom'
    im = gfx.background(scene)
    rig.sleeping(im, 'husband', 825, 1325, 500, t, RIM[scene])
    tania(im, t, 335, 1760, 1250, scene, 'shocked', 'freeze', 1, tremble=.45)
    im = finish_world(im, t, 1 + .018 * smooth(t / 3), scene, 1)
    gfx.phone_card(im, 'message', 520, 500, 480, 610, t)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((46, 68, 810, 158), 18, fill=(7, 15, 27, 232))
    gfx.text(im, 'রাত ২টা | স্বামীর ফোন', 428, 88, 44, (255, 238, 196, 255), True)
    gfx.text(im, 'কাল কবুল বলার পরও', 540, 1190, 51, (255, 222, 72, 255), True, 3)
    gfx.text(im, 'আগের মতোই দেখা হবে তো?', 540, 1260, 43, (255, 255, 255, 255), True, 3)
    return im


def scene_bedroom(t):
    scene = 'bedroom'
    im = gfx.background(scene)
    rig.sleeping(im, 'husband', 810, 1330, 530, t, RIM[scene])
    x, walking, phase, blend = enter_to(400, 1250, 1, t, 3.0, 1.1)
    tania(im, t, x, 1700, 1250, scene, 'sad' if t > 5.3 else 'normal', 'rest', 1,
          walking=walking, phase=phase, walk_blend=blend)
    im = finish_world(im, t, 1 + .018 * smooth((t - 3.05) / 6.6), scene, 2)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((48, 76, 790, 158), 16, fill=(7, 15, 27, 225))
    gfx.text(im, 'রাত ২টা | মিরপুর | লোডশেডিং', 419, 94, 42, (239, 238, 218, 255), True)
    return im


def scene_clues(t):
    scene = 'bedroom'
    im = gfx.background(scene)
    x, walking, phase, blend = enter_to(265, 1240, 1, t, 9.65, .85)
    tania(im, t, x, 1720, 1240, scene, 'shocked', 'freeze', 1, tremble=.35,
          walking=walking, phase=phase, walk_blend=blend)
    im = finish_world(im, t, 1.025 + .012 * smooth((t - 9.65) / 7.9), scene, 3)
    gfx.phone_card(im, 'clues', 455, 390, 570, 860, t)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((54, 1370, 675, 1475), 16, fill=(204, 52, 76, 238))
    gfx.text(im, '৫০,০০০ টাকা বিকাশ', 365, 1391, 43, (255, 255, 255, 255), True)
    gfx.text(im, '“টাকা লাগবে না।”', 390, 1510, 46, (255, 232, 117, 255), True, 2)
    return im


def scene_call(t):
    scene = 'bedroom'
    im = gfx.background(scene)
    x, walking, phase, blend = enter_to(270, 1240, 1, t, 17.55, .75)
    tania(im, t, x, 1710, 1240, scene, 'thinking', 'dial', 1,
          walking=walking, phase=phase, walk_blend=blend)
    im = finish_world(im, t, 1.02, scene, 4)
    gfx.phone_card(im, 'dial', 480, 450, 520, 750, t)
    return im


def scene_corridor(t):
    scene = 'corridor'
    im = gfx.background(scene)
    x, walking, phase, blend = enter_to(365, 1250, 1, t, 21.115, 1.05)
    expr = 'shocked' if t >= 21.92 else 'thinking'
    gesture = 'hand_mouth' if t >= 23.0 else ('freeze' if t >= 21.92 else 'rest')
    tania(im, t, x, 1660, 1250, scene, expr, gesture, 1,
          walking=walking, phase=phase, walk_blend=blend, tremble=.55 if t >= 21.92 else 0)
    open_k = smooth((t - 24.25) / 1.0)
    if open_k:
        d = ImageDraw.Draw(im)
        d.polygon([(758, 360), (758 + round(240 * open_k), 390),
                   (758 + round(240 * open_k), 1360), (758, 1360)], fill=(3, 8, 13, 255))
        d.line((758, 360, 758, 1360), fill=(126, 99, 64, 255), width=9)
    im = finish_world(im, t, 1 + .022 * smooth((t - 21.115) / 4.2), scene, 5)
    if 21.92 <= t < 25.3:
        d = ImageDraw.Draw(im)
        for i in range(3):
            d.arc((690 - i * 28, 620 - i * 28, 830 + i * 28, 760 + i * 28), 285, 340,
                  fill=(183, 224, 198, 180), width=5)
        d.rounded_rectangle((445, 1420, 1025, 1525), 16, fill=(7, 15, 27, 225))
        gfx.text(im, 'পাশের ঘর থেকে...!', 735, 1440, 45, (255, 231, 164, 255), True)
    return im


def scene_reveal(t):
    scene = 'meem-room'
    im = gfx.background(scene)
    tx, tw, tp, tb = enter_to(255, 1200, 1, t, 25.35, 1.0)
    tania(im, t, tx, 1650, 1200, scene, 'shocked', 'hand_mouth' if t < 28 else 'freeze', 1,
          walking=tw, phase=tp, walk_blend=tb, tremble=.6)
    mx, mw, mp, mb = enter_to(835, 1250, 1, t, 25.35, 1.25, facing=-1)
    meem(im, t, mx, 1650, 1250, scene, 'shocked' if t < 31 else 'sad',
         'freeze' if t < 28.5 else 'drop', -1, walking=mw, phase=mp, walk_blend=mb,
         tremble=.8 if t < 31 else .35)
    im = finish_world(im, t, 1 + .026 * smooth((t - 25.35) / 8.1), scene, 6, shake=1)
    if 28.0 <= t < 33.34:
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((40, 90, 1040, 205), 18, fill=(101, 24, 41, 232))
        gfx.text(im, 'নিজের ছোট বোন মীম! কালই ওর বিয়ে!', 540, 116, 47, (255, 244, 212, 255), True)
    return im


def scene_father(t):
    scene = 'father-room'
    im = gfx.background(scene)
    rig.sleeping(im, 'father', 825, 1280, 560, t, RIM[scene])
    x, walking, phase, blend = enter_to(365, 1250, 1, t, 33.45, .65)
    tania(im, t, x, 1660, 1250, scene, 'sad', 'heart', 1,
          walking=walking, phase=phase, walk_blend=blend)
    return finish_world(im, t, 1.015, scene, 7)


def scene_meem(t):
    scene = 'meem-room'
    im = gfx.background(scene)
    tx, tw, tp, tb = enter_to(120, 1200, 1, t, 35.35, .55)
    tania(im, t, tx, 1800, 1200, scene, 'shocked', 'drop', 1,
          walking=tw, phase=tp, walk_blend=tb)
    mx, mw, mp, mb = enter_to(680, 1450, 1, t, 35.35, .55)
    meem(im, t, mx, 1900, 1450, scene, 'sad', 'plead', 0, speaking=True,
         walking=mw, phase=mp, walk_blend=mb, tremble=.45)
    im = finish_world(im, t, 1 + .035 * smooth((t - 35.35) / 1.8), scene, 8)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((80, 110, 1000, 230), 18, fill=(101, 24, 41, 230))
    gfx.text(im, 'আপা, বাবা মরে যাবে!', 540, 140, 56, (255, 244, 212, 255), True)
    return im


def scene_choice(t):
    scene = 'choice-room'
    im = gfx.background(scene)
    x, walking, phase, blend = enter_to(540, 1400, 1, t, 37.15, .85)
    look = max(-1, min(1, (t - 39.0) / 2.0))
    tania(im, t, x, 1900, 1400, scene, 'sad', 'drop', look,
          walking=walking, phase=phase, walk_blend=blend)
    im = finish_world(im, t, 1 + .022 * smooth((t - 37.15) / 8.95), scene, 9)
    gfx.choice_cards(im, t)
    return im


def scene_loop(t):
    if t >= 47.8:
        return scene_message(t - 47.8)
    im = scene_message(t)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((65, 1490, 1015, 1610), 18, fill=(15, 26, 41, 238))
    gfx.text(im, 'কমেন্টে লেখো: A না B?', 540, 1520, 53, (255, 236, 132, 255), True)
    return im


def end_card(im, t):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, H), fill=(13, 22, 34, 255))
    d.rounded_rectangle((70, 180, 1010, 1640), 36, fill=(25, 39, 55, 255),
                        outline=(225, 211, 161, 255), width=5)
    gfx.text(im, 'তুমি হলে কী করতে?', 540, 270, 63, (255, 236, 145, 255), True)
    gfx.text(im, 'বাবার জীবন, নাকি নিরপরাধ ছেলের জীবন?', 540, 390, 38, (238, 238, 221, 255), True)
    gfx.text(im, 'A — সব ফাঁস করো', 540, 620, 53, (239, 107, 116, 255), True)
    gfx.text(im, 'B — চুপ থাকো', 540, 770, 53, (126, 178, 240, 255), True)
    gfx.text(im, 'কমেন্টে A বা B লেখো', 540, 1040, 51, (255, 255, 255, 255), True)
    gfx.text(im, 'তোমার C কী?', 540, 1170, 43, (255, 223, 112, 255), True)
    gfx.atmosphere(im, t, 21, fog=False)
    # A restrained travelling light keeps even the alternate end card alive.
    pulse = .5 + .5 * math.sin(t * 2.4)
    d.rounded_rectangle((70, 180, 1010, 1640), 36, outline=(225, round(211 + 24 * pulse), 161, 255),
                        width=5 + round(2 * pulse))
    yy = 190 + (t * 95) % 1435
    d.rectangle((76, yy, 1004, yy + 3), fill=(255, 235, 176, 42))
    return im


def subtitles(im, t):
    for c in SUBS:
        if c['start'] <= t < c['end']:
            p = CAP[c['text']]
            im.alpha_composite(p, (0, H - 125 - p.height))
            break


def frame(t, alternate=False):
    if t >= 49.94 and not alternate:
        t = 0.0
    if t < 3.0:
        im = scene_message(t)
    elif t < 9.65:
        im = scene_bedroom(t)
    elif t < 17.55:
        im = scene_clues(t)
    elif t < 21.115:
        im = scene_call(t)
    elif t < 25.35:
        im = scene_corridor(t)
    elif t < 33.45:
        im = scene_reveal(t)
    elif t < 35.35:
        im = scene_father(t)
    elif t < 37.15:
        im = scene_meem(t)
    elif t < 46.10:
        im = scene_choice(t)
    else:
        im = scene_loop(t)
    if alternate and t >= 48.0:
        im = end_card(im, t)
    subtitles(im, t)
    return im.convert('RGB')


def test_frame(t):
    scene = 'meem-room'
    im = gfx.background(scene)
    tania(im, t, 220, 1760, 1220, scene, 'shocked' if t >= 2 else 'normal',
          'freeze' if t >= 2 else 'rest', 1, tremble=.4 if t >= 2 else 0, test=True)
    x, walking, phase, blend = enter_to(790, 1370, 2, t, 0.15, 1.8, facing=-1)
    speaking = 4.8 <= t < 6.55
    expr = 'normal' if t < 2 else ('shocked' if t < 4 else 'sad')
    gesture = 'rest' if t < 2.8 else ('freeze' if t < 4 else 'plead')
    meem(im, t, x, 1820, 1370, scene, expr, gesture, -1, speaking=speaking, test=True,
         walking=walking, phase=phase, walk_blend=blend, tremble=.7 if 2 <= t < 4 else .3)
    im = finish_world(im, t, 1 + .025 * smooth((t - 4.8) / 1.8), scene, 12)
    if speaking:
        c = {'start': 0, 'end': 0, 'text': 'আপা, বাবা মরে যাবে!'}
        p = gfx.caption_image(c['text'])
        im.alpha_composite(p, (0, H - 125 - p.height))
    return im.convert('RGB')


def make_test_audio():
    n = 8 * 48000
    a = np.zeros(n, dtype='float32')
    src = V['meem']
    j = round(4.8 * 48000)
    a[j:j + len(src)] += src * .9
    with wave.open(str(P / 'test.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(48000)
        w.writeframes((a * 32767).astype('<i2').tobytes())


def render_file(seconds, name, test=False, alternate=False, audio_path=None, start=0.0):
    out = Path(name)
    cmd = [FF, '-y', '-v', 'warning', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if audio_path:
        cmd += ['-i', str(audio_path)]
    cmd += ['-t', str(seconds), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21',
            '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-pix_fmt', 'yuv420p']
    if audio_path:
        cmd += ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000']
    cmd += ['-movflags', '+faststart', str(out)]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(round(seconds * FPS)):
        t = start + i / FPS
        im = test_frame(t) if test else frame(t, alternate)
        proc.stdin.write(im.tobytes())
        if i % (FPS * 2) == 0:
            print(out.name, 'rendered', round(i / FPS, 1), '/', seconds, flush=True)
    proc.stdin.close()
    code = proc.wait()
    if code:
        raise RuntimeError(code)
    print('Finished', out, flush=True)


def make_thumbnail():
    frame(0).save(P / 'thumbnail.png')
    im = Image.new('RGBA', (W, H), (13, 22, 34, 255))
    end_card(im, 49)
    im.convert('RGB').save(P / 'end-card.png')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'test':
        make_test_audio()
        render_file(8, ROOT / 'tania-stickman-acting-test.mp4', test=True, audio_path=P / 'test.wav')
    elif len(sys.argv) > 1 and sys.argv[1] == 'assets':
        make_thumbnail()
    elif len(sys.argv) > 1 and sys.argv[1] == 'endcard':
        render_file(D, ROOT / 'tania-stickman-2am-end-card-1080x1920.mp4', alternate=True, audio_path=P / 'mix.wav')
    else:
        render_file(D, ROOT / 'tania-stickman-2am-1080x1920.mp4', audio_path=P / 'mix.wav')
