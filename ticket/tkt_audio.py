"""tkt_audio.py — the sound of the 7th Ticket.

The signature of the series is a rhythm, not a sound: the train's click-clack runs
under everything, and at each clue it is **cut dead** for half a second. Three clues,
three silences. That cut is the whole idea, so it is built here rather than sampled.

Everything is synthesised at 44.1 kHz stereo so the beat can be sample-accurate
against the picture — a rendered "chug" loop always drifts by a frame or two.
"""

from __future__ import annotations

import os
import subprocess

import numpy as np

SR = 44100
TOTAL = 124.0


# --------------------------------------------------------------------------
# the train
# --------------------------------------------------------------------------

def _band_noise(n, lo, hi, rng):
    x = rng.normal(0, 1, n)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    mask = (freqs >= lo) & (freqs <= hi)
    spec[~mask] = 0
    y = np.fft.irfft(spec, n)
    return y / (np.abs(y).max() or 1)


def train_bed(dur=TOTAL, bpm=104.0, seed=7):
    """Wheel-on-rail rhythm: two thumps per bar, bogie rumble, rail whine.

    104 bpm in 4/4 gives a beat every 0.577 s — a plausible joint interval, and it
    leaves room for the narration without fighting it.
    """
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    out = np.zeros((n, 2), dtype=np.float32)

    # low rumble
    rumble = _band_noise(n, 30, 140, rng) * 0.10
    out[:, 0] += rumble
    out[:, 1] += rumble

    # the clack: a filtered noise burst with a pitched thump under it
    beat = 60.0 / bpm
    for k in range(int(dur / beat) + 1):
        t0 = k * beat
        i = int(t0 * SR)
        if i >= n:
            break
        ln = int(0.16 * SR)
        tt = np.arange(ln) / SR
        burst = _band_noise(ln, 900, 3800, rng) * np.exp(-tt * 42) * 0.16
        thump = np.sin(2 * np.pi * 62 * tt) * np.exp(-tt * 26) * 0.13
        # alternate which side leads, as a bogie does
        if k % 2:
            out[i:i + ln, 0] += (burst + thump)[: max(0, min(ln, n - i))]
            out[i:i + ln, 1] += ((burst * 0.6 + thump)[: max(0, min(ln, n - i))])
        else:
            out[i:i + ln, 1] += (burst + thump)[: max(0, min(ln, n - i))]
            out[i:i + ln, 0] += ((burst * 0.6 + thump)[: max(0, min(ln, n - i))])

    # rail whine: a narrow, slowly drifting tone — the thing that makes a sleeper feel tight
    t = np.arange(n) / SR
    drift = 1850 + 40 * np.sin(2 * np.pi * 0.031 * t) + 18 * np.sin(2 * np.pi * 0.11 * t)
    phase = 2 * np.pi * np.cumsum(drift) / SR
    whine = np.sin(phase) * 0.012
    out[:, 0] += whine
    out[:, 1] += np.sin(phase + 0.6) * 0.012

    return out


# --------------------------------------------------------------------------
# the signature: cut the train dead
# --------------------------------------------------------------------------

#: (start, length) in seconds — half a second of nothing, right after each clue lands
CUTS = [(90.5, 0.55), (100.5, 0.55), (109.0, 0.60)]


def apply_cuts(bed, cuts=CUTS, fade=0.035):
    out = bed.copy()
    n = len(out)
    for start, length in cuts:
        i0 = int(start * SR)
        i1 = min(n, int((start + length) * SR))
        if i0 >= n:
            continue
        f = int(fade * SR)
        # hard gate, with a 35 ms ramp so the cut feels violent rather than clicky
        out[i0:i1] = 0.0
        if i0 - f >= 0:
            ramp = np.linspace(1, 0, f)[:, None] ** 2.2
            out[i0 - f:i0] *= ramp
        if i1 + f <= n:
            ramp = np.linspace(0, 1, f)[:, None] ** 1.6
            out[i1:i1 + f] *= ramp
    return out


# --------------------------------------------------------------------------
# score: low drone, and a heartbeat for the last act
# --------------------------------------------------------------------------

def drone(dur=TOTAL, f0=55.0, seed=3):
    n = int(dur * SR)
    t = np.arange(n) / SR
    # slow swell so it never becomes wallpaper
    env = 0.55 + 0.45 * np.sin(2 * np.pi * 0.017 * t - 1.2)
    sig = (np.sin(2 * np.pi * f0 * t) * 0.055
           + np.sin(2 * np.pi * f0 * 1.5 * t + 0.4) * 0.022
           + np.sin(2 * np.pi * f0 * 0.5 * t) * 0.030)
    sig *= env
    # a touch of detune for width
    sig2 = np.sin(2 * np.pi * (f0 * 1.003) * t) * 0.030
    return np.stack([sig + sig2, sig], axis=1).astype(np.float32)


def heartbeat(dur=TOTAL, start=110.0, bpm=58.0):
    """Two thumps per beat, quiet — starts under the scanner reveal."""
    n = int(dur * SR)
    out = np.zeros((n, 2), dtype=np.float32)
    beat = 60.0 / bpm
    k = 0
    while True:
        t0 = start + k * beat
        if t0 >= dur:
            break
        for off, amp in ((0.0, 0.085), (0.17, 0.055)):
            i = int((t0 + off) * SR)
            ln = int(0.22 * SR)
            if i + ln >= n:
                break
            tt = np.arange(ln) / SR
            thump = (np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 22)
                     + np.sin(2 * np.pi * 72 * tt) * np.exp(-tt * 30) * 0.5)
            out[i:i + ln, 0] += (thump * amp).astype(np.float32)
            out[i:i + ln, 1] += (thump * amp).astype(np.float32)
        k += 1
    return out


def whistle(dur=TOTAL, at=(0.6, 123.2), amp=0.13):
    """The shriek that opens and closes the film."""
    n = int(dur * SR)
    out = np.zeros((n, 2), dtype=np.float32)
    for t0 in at:
        i = int(t0 * SR)
        ln = int(1.5 * SR)
        if i >= n:
            continue
        # a whistle near the end of the film must be truncated by the film, not
        # dropped: the old `continue` here is why shot 14 had no whistle at all
        ln = min(ln, n - i)
        if ln < int(0.25 * SR):
            continue
        tt = np.arange(ln) / SR
        f = 1180 + 260 * np.exp(-tt * 3.2)
        # phase must ACCUMULATE over the instantaneous frequency. The old line
        # multiplied a constant cumsum by f, which is a straight line in time, so
        # the sine's argument barely moved and this function rendered silence.
        phase = 2 * np.pi * np.cumsum(f) / SR
        sig = np.sin(phase) * np.exp(-tt * 2.6) * amp
        sig += np.sin(phase * 2.02) * np.exp(-tt * 3.4) * amp * 0.3
        out[i:i + ln, 0] += sig.astype(np.float32)
        out[i:i + ln, 1] += sig.astype(np.float32)
    return out


# --------------------------------------------------------------------------
# mix
# --------------------------------------------------------------------------

def gate_on_silence(narration, cuts, floor=0.006, min_gap=0.45):
    """Move each gate onto the longest real pause near it.

    Hand-timed gates kept landing on speech, because the mp3 clips carry leading
    silence and the script's sentence breaks are not where the TTS put them. So the
    placement is measured instead: find voice-inactive stretches in the narration
    bus, and snap each requested gate to the middle of the best one within ±1.2 s.
    """
    hop = int(0.01 * SR)
    env = np.array([np.sqrt((narration[i:i + hop] ** 2).mean())
                    for i in range(0, len(narration) - hop, hop)])
    quiet = env < floor
    runs, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        elif not q and start is not None:
            runs.append((start * 0.01, (i - start) * 0.01))
            start = None
    if start is not None:
        runs.append((start * 0.01, (len(quiet) - start) * 0.01))

    moved = []
    # one gate per pause: two gates that snapped to the same silence would cut the
    # bed twice in the same place and leave the other clue beat completely open
    taken = []
    for want, length in cuts:
        cands = []
        for a, ln in runs:
            if ln < min_gap:
                continue
            mid = a + ln / 2
            if abs(mid - want) > 2.6:
                continue
            if any(abs(mid - t) < 0.35 for t in taken):
                continue
            cands.append((mid, ln))
        if not cands:
            moved.append((want, length))
            continue
        # nearest pause first; a long one only wins if it is also close
        cands.sort(key=lambda c: abs(c[0] - want) - 0.15 * c[1])
        mid, ln = cands[0]
        taken.append(mid)
        span = max(0.30, min(length, ln * 0.7))
        moved.append((mid - span / 2, span))
    return moved


def build_audio(path, lines=(), narration_gain=1.0, seed=11, cuts=CUTS, total=None):
    """`lines` is [(t0, wav_path)] — already time-stretched, already levelled.

    `total` lets a later instalment use the same machinery with its own length; the
    beds are generated at that length, not at the module default.
    """
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()

    dur = TOTAL if total is None else float(total)
    beds = (train_bed(dur) + drone(dur) + heartbeat(dur, start=min(110.0, dur - 14.0))
            + whistle(dur, at=(0.6, dur - 0.8)))

    def read(p):
        r = subprocess.run([ff, "-v", "error", "-i", p, "-f", "s16le",
                            "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
        return np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768

    # build the narration bus first, so the gates can be placed on its real pauses
    narr = np.zeros(len(beds), dtype=np.float32)
    clips = []
    for t0, p in lines:
        x = read(p) * narration_gain
        clips.append((t0, x))
        i = int(t0 * SR)
        j = min(len(narr), i + len(x))
        if i < len(narr):
            narr[i:j] += x[: j - i]

    placed = gate_on_silence(narr, cuts)
    for (a, ln), (b, lm) in zip(cuts, placed):
        if abs(a - b) > 0.05:
            print(f"  gate {a:.2f}s -> {b:.2f}s (snapped to a real pause, {lm:.2f}s)")
    beds = apply_cuts(beds, placed).astype(np.float32)

    for t0, x in clips:
        i = int(t0 * SR)
        j = min(len(beds), i + len(x))
        if i >= len(beds):
            continue
        # narration sits centre; a little stereo width keeps it from fighting the whine
        beds[i:j, 0] += x[: j - i] * 0.98
        beds[i:j, 1] += x[: j - i] * 0.86

    peak = float(np.abs(beds).max() or 1)
    beds *= min(1.0, 0.90 / peak)

    pcm = (np.clip(beds, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run([ff, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2",
                    "-i", "-", "-t", f"{dur:.3f}", "-c:a", "pcm_s16le", path],
                   input=pcm, check=True)
    return path


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "build", "ticket_bed.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    build_audio(out)
    print("bed ->", out)
