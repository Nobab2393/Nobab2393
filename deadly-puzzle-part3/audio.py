"""Part 3 exact narration, countdown, blackout, DING and finale score."""
from pathlib import Path
import json, math, subprocess, wave
import numpy as np
import imageio_ffmpeg
import puzzle_gfx as gfx

P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
D = 45.0
N = round(SR * D)
TEMPO = 1.37

# Exact narration sentences, with source-time boundaries located at natural pauses.
SCENES = {
    'hook': {
        'source': 'hook', 'gap': .25,
        'bounds': [0, 2.835, 6.065, 9.75, 11.52],
        'text': ['টাইমারে বাকি মাত্র ৩ সেকেন্ড!',
                 'স্ক্রিনে তার পরিবার, আর বাক্সে দুটো বাটন—',
                 'একটি চাপলে সে নিজে বাঁচবে, অন্যটি চাপলে পরিবার!',
                 'অর্ক কোনটা বাছবে?!']},
    'logic': {
        'source': 'logic', 'gap': .25,
        'bounds': [0, 4.435, 7.83, 10.66, 15.12],
        'text': ['ঠিক শেষ সেকেন্ডে অর্কর মাথায় এলো আসল সত্যটা!',
                 'ডায়াল-১ ঘুরিয়েছিল বলেই টাইমার চালু হয়েছিল,',
                 'ডায়াল-২ মেলানোতেই গ্যাস বেরিয়েছিল!',
                 'তার মানে... প্রতিটি পদক্ষেপই ছিল আসলে ফাঁদ!']},
    'move': {
        'source': 'move', 'gap': .25,
        'bounds': [0, 2.56, 5.33, 7.315, 12.64],
        'text': ['০২... ০১...',
                 'অর্ক কোনো বাটনই চাপল না!',
                 'সে হাত গুটিয়ে নিল!',
                 'আর শূন্য হতেই... গ্যাস বন্ধ হয়ে গেল, লাইভ স্ক্রিন উধাও!']},
    'finale': {
        'source': 'finale', 'gap': 0,
        'bounds': [0, 4.135, 7.77, 10.61, 14.01, 17.06, 21.04],
        'text': ['৩০০ বছরের এই পাজলের সমাধান কোনো কোড ছিল না,',
                 "সমাধান ছিল—'ধৈর্য্য ও নির্লোভ থাকা!'",
                 'পরিবার ছিল কেবল একটা হলোগ্রাম টেস্ট!',
                 'অর্ক জিতে নিল বিশ্বের সবচেয়ে বড় রত্ন!',
                 'তুমি অর্কর জায়গায় থাকলে কোন বাটনটা চাপতে?',
                 'কমেন্টে বলো আর এমন গল্পের জন্য এখনই সাবস্ক্রাইব করো!']},
}


def stamp(x):
    ms = round(x * 1000)
    h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'


def read(path):
    with wave.open(str(path), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768


def add(dst, at, v, amp=1.0):
    j = round(at * SR)
    if j < 0:
        v = v[-j:]; j = 0
    if j >= len(dst): return
    v = v[:len(dst)-j]
    dst[j:j+len(v)] += v * amp


def tone(freq, dur, amp=.1, decay=0, slide=0, phase0=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t / .008) * np.minimum(1, (dur-t) / .04)
    if decay: env *= np.exp(-decay*t)
    phase = 2*np.pi*(freq*t + .5*slide*t*t) + phase0
    return (amp*env*np.sin(phase)).astype('float32')


def noise(dur, amp, seed, decay=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t/.008) * np.minimum(1, (dur-t)/.05)
    if decay: env *= np.exp(-decay*t)
    return (amp*env*np.random.default_rng(seed).standard_normal(len(t))).astype('float32')


def low(x, k=15):
    return np.convolve(x, np.ones(k, dtype='float32')/k, mode='same')


def heartbeat(amp=.12):
    out = np.zeros(round(.55*SR), dtype='float32')
    add(out, 0, tone(54, .18, amp, 10))
    add(out, .21, tone(47, .22, amp*.72, 9))
    return out


def prepare():
    (P/'timed').mkdir(exist_ok=True)
    for name in SCENES:
        subprocess.run([FF, '-y', '-v', 'error', '-i', str(P/'voice'/f'{name}.wav'),
                        '-af', f'atempo={TEMPO}', '-ar', str(SR), '-ac', '1',
                        str(P/'timed'/f'{name}.wav')], check=True)


def make():
    prepare()
    voice = np.zeros(N, dtype='float32')
    music = np.zeros(N, dtype='float32')
    sfx = np.zeros(N, dtype='float32')
    clips, cues = [], []
    scene_times = {}
    cursor = .05
    for scene, cfg in SCENES.items():
        scene_times[scene] = cursor if scene == 'hook' else cursor - .12
        v = read(P/'timed'/f'{scene}.wav')
        add(voice, cursor, v, .98)
        clips.append({'scene': scene, 'start': cursor, 'end': cursor+len(v)/SR})
        for i, text in enumerate(cfg['text']):
            a = cfg['bounds'][i] / TEMPO
            b = cfg['bounds'][i+1] / TEMPO
            cues.append({'scene': scene, 'start': cursor+a, 'end': cursor+b, 'text': text})
        cursor += len(v)/SR + cfg['gap']
    voice_end = max(c['end'] for c in clips)
    zero_time = scene_times['move'] + 7.77 / TEMPO
    white_time = zero_time + 1.0

    t = np.arange(N, dtype='float32') / SR
    drone = (np.sin(2*np.pi*43*t) + .30*np.sin(2*np.pi*64.5*t+.4)
             + .12*np.sin(2*np.pi*86*t+1.1))
    music += (drone * (.78+.22*np.sin(2*np.pi*.11*t)) * .018 * np.minimum(1,t/.25)).astype('float32')
    # Muffled, slow heartbeat under the deduction.
    logic_i = round(scene_times['logic']*SR)
    music[logic_i:round(zero_time*SR)] = low(music[logic_i:round(zero_time*SR)], 31) * .72
    for at in np.arange(.10, zero_time, .32):
        add(sfx, float(at), tone(1120 if int(at*3)%2 else 920, .115, .026, 18))
    for at in np.arange(.45, zero_time, 1.25):
        add(sfx, float(at), low(noise(.72, .026, int(at*10), 2), 19))
    for at in np.arange(scene_times['logic'], zero_time, .83):
        add(sfx, float(at), heartbeat(.11))
    # One second of true black/silence at 00:00, then the sweet DING and white light.
    cut = round(zero_time*SR)
    music[cut:] = 0; sfx[cut:] = 0
    ding = tone(880, 1.7, .11, 2.4)
    for freq, dur, amp, dec in ((1320, 1.5, .065, 2.7), (1760, 1.2, .035, 3)):
        q = tone(freq, dur, amp, dec); ding[:len(q)] += q
    add(sfx, white_time, ding)
    # Warm victory harmony begins at the white reveal and blooms at the key reveal.
    for start, amp in ((white_time, .020), (scene_times['finale'], .030)):
        dur = D-start
        tt = np.arange(round(dur*SR))/SR
        chord = np.zeros_like(tt)
        for f in (130.81, 164.81, 196.0, 261.63, 329.63):
            chord += np.sin(2*np.pi*f*tt + .15*np.sin(2*np.pi*.4*tt)) / 5
        env = np.minimum(1, tt/.35) * np.minimum(1, (dur-tt)/.6)
        add(music, start, (chord*env*amp).astype('float32'))
    for at in np.arange(scene_times['finale']+.4, D-1, .72):
        add(sfx, float(at), tone(1560+(at%3)*220, .32, .018, 6, 180))
    sm = np.zeros(N, dtype='float32')
    for c in cues:
        j = round(c['start']*SR); k = min(N, round(c['end']*SR)+SR//4); sm[j:k] = 1
    sm = np.convolve(sm, np.ones(2401, dtype='float32')/2401, mode='same')
    mix = voice + (music+sfx)*(1-.43*sm)
    endfade = round(.45*SR)
    mix[-endfade:] *= np.linspace(1, 0, endfade)
    mix *= .88 / max(.1, float(np.max(np.abs(mix))))
    with wave.open(str(P/'mix.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.column_stack([mix,mix])*32767).astype('<i2').tobytes())
    timing = {'duration': D, 'fps': 24, 'sample_rate': SR, 'tempo': TEMPO,
              'voices': {'narrator': 'voice-66'}, 'clips': clips, 'cues': cues,
              'scenes': scene_times, 'zero_time': zero_time, 'white_time': white_time,
              'voice_end': voice_end, 'buttons': {'red': 'SAVE FAMILY', 'gold': 'TAKE GOLD'},
              'projection_language': 'Bangla', 'callback': 'LOOK BEHIND YOU'}
    (P/'timing.json').write_text(json.dumps(timing, ensure_ascii=False, indent=2))
    cards = []
    for c in cues: cards.extend(gfx.split_cue(c))
    (P/'subtitle-cards.json').write_text(json.dumps(cards, ensure_ascii=False, indent=2))
    srt = '\n\n'.join(f"{i}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}"
                          for i, c in enumerate(cards, 1)) + '\n'
    (ROOT/'deadly-puzzle-part3-bangla.srt').write_text(srt, encoding='utf-8')
    print('Scenes', scene_times, 'zero', zero_time, 'white', white_time, 'voice end', voice_end)
    print('Cues', len(cues), 'cards', len(cards), 'peak', float(np.max(np.abs(mix))))


if __name__ == '__main__':
    make()