"""Full Deadly Puzzle narration edit, original countdown score and Bangla SRT."""
from pathlib import Path
import json, math, subprocess, wave
import numpy as np
import imageio_ffmpeg
import puzzle_gfx as gfx

P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
D = 50.0
N = SR * 50


def stamp(x):
    ms = round(x * 1000)
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'


def convert(src, dst, tempo=None):
    cmd = [FF, '-y', '-v', 'error', '-i', str(src)]
    if tempo:
        cmd += ['-af', f'atempo={tempo}']
    cmd += ['-ar', str(SR), '-ac', '1', str(dst)]
    subprocess.run(cmd, check=True)


def read(path):
    with wave.open(str(path), 'rb') as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype('float32') / 32768


def add(dst, at, v, amp=1.0):
    j = round(at * SR)
    if j < 0:
        v = v[-j:]; j = 0
    if j >= len(dst):
        return
    v = v[:len(dst) - j]
    dst[j:j + len(v)] += v * amp


def tone(freq, dur, amp=.1, decay=0, phase=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t / .008) * np.minimum(1, (dur - t) / .04)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.sin(2 * np.pi * freq * t + phase)).astype('float32')


def noise(dur, amp, seed, decay=0):
    t = np.arange(round(dur * SR)) / SR
    env = np.minimum(1, t / .008) * np.minimum(1, (dur - t) / .05)
    if decay:
        env *= np.exp(-decay * t)
    return (amp * env * np.random.default_rng(seed).standard_normal(len(t))).astype('float32')


def low(x, k=15):
    return np.convolve(x, np.ones(k, dtype='float32') / k, mode='same')


def heartbeat(amp=.12):
    out = np.zeros(round(.58 * SR), dtype='float32')
    add(out, 0, tone(54, .18, amp, 10))
    add(out, .22, tone(47, .22, amp * .72, 9))
    return out


def gear(dur=.8, seed=1):
    n = round(dur * SR)
    t = np.arange(n) / SR
    sig = low(noise(dur, .075, seed, 1.4), 9)
    for at in np.arange(0, dur, .12):
        add(sig, float(at), tone(145 + 24 * math.sin(at * 9), .08, .030, 14))
    return (sig * np.minimum(1, t / .03) * np.minimum(1, (dur - t) / .08)).astype('float32')


# name, source, source offset, duration, exact on-screen Bangla
C = [
    ('hook_a', 'hook_a', 0, 2.48, 'এই বাক্সটা যে খুলতে পারবে,'),
    ('hook_b', 'hook_b', 0, 2.404, 'সে পাবে বিশ্বের সবচেয়ে বড় গুপ্তধন!'),
    ('hook_c', 'hook_c', 0, 4.08, 'কিন্তু প্রথম ভুলেই... নিশ্চিত মৃত্যু!'),
    ('setup_a1', 'setup_a', 0, 3.05, 'বিশ্বের সেরা কোড-ব্রেকার অর্কর কাছে'),
    ('setup_a2', 'setup_a', 3.05, 3.99, 'আজ এসেছে এই ৩০০ বছরের পুরনো ‘টাইম-লক কিউব’।'),
    ('setup_b', 'setup_b', 0, 5.16, 'শর্ত একটাই—৩টি লজিক্যাল ধাঁধার সমাধান করতে হবে।'),
    ('action_a', 'action_a', 0, 4.40, 'অর্ক প্রথম ক্লু-টা মিলিয়ে ভাবলো সে জিতে গেছে!'),
    ('action_b1', 'action_b', 0, 1.83, 'কিন্তু ডায়ালটা ঘুরতেই'),
    ('action_b2', 'action_b', 1.83, 3.13, 'বাক্স থেকে বেরিয়ে এলো একটা ডিজিটাল টাইমার—'),
    ('action_c', 'action_c', 0, 2.68, 'আর সময় মাত্র ৬০ সেকেন্ড!'),
    ('cliff_a1', 'cliff_a', 0, 1.95, 'বাক্সে লেখা উঠলো—'),
    ('cliff_a2', 'cliff_a', 1.95, 3.17, '‘তুমি প্রথম ভুলটি করে ফেলেছো!’'),
    ('cliff_b', 'cliff_b', 0, 3.04, 'অর্কর পেছনে আসলে কী দাঁড়িয়ে আছে?'),
    ('cliff_c', 'cliff_c', 0, 4.52, 'জানতে এখনই লাইক দিয়ে পার্ট-২ (Part 2) এর জন্য ফলো করুন!'),
]
STARTS = {
    'hook_a': .05, 'hook_b': 2.55, 'hook_c': 5.15,
    'setup_a1': 9.55, 'setup_a2': 12.68, 'setup_b': 16.93,
    'action_a': 22.40, 'action_b1': 27.05, 'action_b2': 29.00, 'action_c': 32.40,
    'cliff_a1': 35.45, 'cliff_a2': 37.55, 'cliff_b': 40.95, 'cliff_c': 44.25,
}


def prepare():
    (P / 'timed').mkdir(exist_ok=True)
    for name in sorted({x[1] for x in C}):
        dst = P / 'timed' / f'{name}.wav'
        convert(P / 'voice' / f'{name}.wav', dst, 1.75 if name == 'hook_b' else None)


def make():
    prepare()
    voice = np.zeros(N, dtype='float32')
    music = np.zeros(N, dtype='float32')
    sfx = np.zeros(N, dtype='float32')
    clips = []
    for name, source, offset, duration, text in C:
        v = read(P / 'timed' / f'{source}.wav')
        j, n = round(offset * SR), round(duration * SR)
        q = v[j:j + n].copy()
        # Very short edge fades prevent clicks at phrase-edit boundaries.
        fade = min(round(.008 * SR), len(q) // 2)
        if fade:
            q[:fade] *= np.linspace(0, 1, fade)
            q[-fade:] *= np.linspace(1, 0, fade)
        start = STARTS[name]
        add(voice, start, q, .98)
        clips.append({'name': name, 'source': source, 'offset': offset,
                      'start': start, 'end': start + len(q) / SR, 'text': text})

    t = np.arange(N, dtype='float32') / SR
    # Original accelerating cinematic pulse: low strings/drone, no borrowed melody.
    drift = .76 + .24 * np.sin(2 * np.pi * .071 * t + .5)
    drone = (np.sin(2 * np.pi * 43.65 * t) + .32 * np.sin(2 * np.pi * 65.41 * t + .4)
             + .13 * np.sin(2 * np.pi * 98.0 * t + 1.1))
    music += (drone * drift * .018 * np.minimum(1, t / .4) * np.minimum(1, (50 - t) / .8)).astype('float32')
    for at in np.arange(.5, 26.85, .5):
        add(sfx, float(at), tone(2100 if int(at * 2) % 2 else 1580, .032, .023, 18))
    for at in np.arange(26.85, 44.0, .25):
        add(sfx, float(at), tone(2350 if int(at * 4) % 2 else 1740, .026, .022, 20))
    for at in (0.02, 2.52, 9.40, 22.35, 26.85, 35.40, 44.0):
        add(sfx, at, tone(51 if at != 26.85 else 39, .55, .30 if at == 26.85 else .20, 7))
        add(sfx, at, noise(.25, .065, int(at * 10) + 2, 10))
    # Mechanical inspection and the actual wrong-dial movement.
    for at in (10.2, 13.0, 17.3, 20.0, 22.8, 25.9):
        add(sfx, at, gear(.72, int(at * 10)))
    add(sfx, 26.75, gear(1.1, 91))
    # Red alarm, glitch and low sub-bass drop.
    alarm_n = round(8.1 * SR)
    ta = np.arange(alarm_n) / SR
    sweep = 720 + 180 * np.sin(2 * np.pi * 1.55 * ta)
    phase = 2 * np.pi * np.cumsum(sweep) / SR
    alarm = (.040 * np.sin(phase) * np.minimum(1, ta / .03) * np.minimum(1, (8.1 - ta) / .3)).astype('float32')
    add(sfx, 26.85, alarm)
    add(sfx, 26.85, tone(38, 1.4, .28, 3.2))
    add(sfx, 26.86, noise(.48, .15, 8, 8))
    # Cliffhanger heartbeat, then a jump-scare hit as the picture cuts to black.
    for at in np.arange(35.5, 44.0, .78):
        add(sfx, float(at), heartbeat(.085))
    add(sfx, 43.98, noise(.62, .22, 14, 6))
    add(sfx, 43.98, tone(42, .95, .34, 5))
    # Dialogue-first sidechain; the final CTA stays intelligible over the drone.
    sm = np.zeros(N, dtype='float32')
    for c in clips:
        j = round(c['start'] * SR)
        k = min(N, round(c['end'] * SR) + SR // 4)
        sm[j:k] = 1
    sm = np.convolve(sm, np.ones(2401, dtype='float32') / 2401, mode='same')
    mix = voice + (music + sfx) * (1 - .43 * sm)
    fade = round(.7 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix *= .88 / max(.10, float(np.max(np.abs(mix))))
    stereo = np.column_stack([mix, mix])
    with wave.open(str(P / 'mix.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((stereo * 32767).astype('<i2').tobytes())
    timing = {'duration': 50.0, 'fps': 24, 'sample_rate': SR,
              'voices': {'narrator': 'voice-66'}, 'clips': clips, 'cues': clips}
    (P / 'timing.json').write_text(json.dumps(timing, ensure_ascii=False, indent=2))
    cards = []
    for cue in clips:
        cards.extend(gfx.split_cue(cue))
    srt = '\n\n'.join(f"{i}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}"
                       for i, c in enumerate(cards, 1)) + '\n'
    (ROOT / 'deadly-puzzle-part1-bangla.srt').write_text(srt, encoding='utf-8')
    (P / 'subtitle-cards.json').write_text(json.dumps(cards, ensure_ascii=False, indent=2))
    print('Full mix:', len(clips), 'voice cues,', len(cards), 'subtitle cards, peak',
          round(float(np.max(np.abs(mix))), 3))


if __name__ == '__main__':
    make()