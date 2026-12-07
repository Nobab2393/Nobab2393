"""sheru_audio.py — the sound of Sheru Bhai.

The series' signature is a *flex*, and a flex is a silence. So the bed is built to be
cut: a 92 BPM half-time trap pulse under a warm am7–fmaj7 loop, and then the whole
thing goes to nothing for two full seconds at the lever pull, and again on the sign-off.

Everything is synthesised at 44.1 kHz in float32 so a drop-out can land on an exact
sample rather than near one — a crossfade that is 3 ms late reads as a mistake.

Nothing here is sampled, so there is no licence to clear.
"""

from __future__ import annotations

import subprocess

import numpy as np

SR = 44100
BPM = 92.0
BEAT = 60.0 / BPM


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------

def _t(dur):
    return np.arange(int(dur * SR), dtype=np.float32) / SR


def _env(n, a=0.004, d=0.25, curve=3.0):
    """Percussive envelope: 4 ms attack, exponential decay."""
    t = np.arange(n, dtype=np.float32) / SR
    e = np.exp(-t / max(d, 1e-4) * curve)
    head = min(n, int(a * SR))
    if head:
        e[:head] *= np.linspace(0, 1, head)
    return e


def _saw(f, dur, detune=0.004):
    t = _t(dur)
    x = 2 * ((f * t) % 1.0) - 1
    x2 = 2 * ((f * (1 + detune) * t) % 1.0) - 1
    return (x + x2) * 0.5


def _sine(f, dur, phase=0.0):
    return np.sin(2 * np.pi * f * _t(dur) + phase).astype(np.float32)


def _lp(x, cutoff):
    """One-pole low-pass. Crude, but it is exactly the darkening a pad needs."""
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = a * acc + (1 - a) * x[i]
        y[i] = acc
    return y


def _lp_fast(x, cutoff):
    """FFT low-pass — vectorised, good enough for pads."""
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    spec[freqs > cutoff] *= np.exp(-(freqs[freqs > cutoff] - cutoff) / cutoff)
    return np.fft.irfft(spec, len(x)).astype(np.float32)


# --------------------------------------------------------------------------
# the bed
# --------------------------------------------------------------------------

def kick():
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 52 + 90 * np.exp(-t * 26)          # pitch drop = the thump
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (x * _env(n, 0.002, 0.16, 2.2)).astype(np.float32)


def snare(seed=3):
    rng = np.random.default_rng(seed)
    n = int(0.24 * SR)
    noise = rng.normal(0, 1, n).astype(np.float32)
    noise = _lp_fast(noise, 5200) - _lp_fast(noise, 220) * 0.6
    tone = np.sin(2 * np.pi * 186 * np.arange(n) / SR) * 0.35
    return ((noise / (np.abs(noise).max() + 1e-9) + tone) * _env(n, 0.001, 0.075, 3.0)).astype(np.float32)


def hat(seed=5, open_=False):
    rng = np.random.default_rng(seed)
    n = int((0.16 if open_ else 0.05) * SR)
    x = rng.normal(0, 1, n).astype(np.float32)
    x = x - _lp_fast(x, 5200)              # keep only the top
    return (x / (np.abs(x).max() + 1e-9) * _env(n, 0.0005, 0.02 if not open_ else 0.09, 4.0)).astype(np.float32)


def pad(freqs, dur, bar_len, cutoff=1800):
    """Warm detuned pad, one chord per bar, gently crossfaded."""
    out = np.zeros(int(dur * SR) + int(bar_len * SR), dtype=np.float32)
    pos = 0.0
    k = 0
    while pos < dur:
        chord = freqs[k % len(freqs)]
        seg_len = min(bar_len, dur - pos + bar_len)
        seg = np.zeros(int(seg_len * SR), dtype=np.float32)
        for f in chord:
            seg += _saw(f, seg_len) * 0.16 + _saw(f * 2, seg_len) * 0.05
        seg = _lp_fast(seg, cutoff)
        # bar-length swell so the loop breathes instead of buzzing
        seg *= np.linspace(0.55, 1.0, len(seg)) ** 0.7
        i = int(pos * SR)
        out[i:i + len(seg)] += seg
        pos += bar_len
        k += 1
    return out[:int(dur * SR)]


def sub_bass(freqs, dur, bar_len):
    out = np.zeros(int(dur * SR), dtype=np.float32)
    pos, k = 0.0, 0
    while pos < dur:
        n = int(min(bar_len, dur - pos) * SR)
        if n <= 0:
            break
        f = freqs[k % len(freqs)]
        tt = np.arange(n, dtype=np.float32) / SR
        seg = np.sin(2 * np.pi * (f / 2) * tt).astype(np.float32) * 0.55
        ramp = np.minimum(1.0, np.arange(n, dtype=np.float32) / (0.02 * SR))
        decay = np.exp(-np.arange(n, dtype=np.float32) / (0.9 * SR))
        seg = (seg * ramp * decay).astype(np.float32)
        i = int(pos * SR)
        m = min(n, len(out) - i)
        out[i:i + m] += seg[:m]
        pos += bar_len
        k += 1
    return out


def bed(total, dropouts=(), seed=11):
    """92 BPM half-time bed. `dropouts` = [(t_start, t_end)] fully silent, but the
    signal continues underneath so we do not have to restart phase — it is gated,
    not deleted."""
    n = int(total * SR)
    out = np.zeros(n, dtype=np.float32)

    bar = BEAT * 4
    # am7 -> fmaj7 -> cmaj7 -> g6 : expensive, unhurried
    chords = [
        [110.0, 164.81, 220.0, 261.63],
        [87.31, 130.81, 174.61, 220.0],
        [130.81, 196.0, 246.94, 329.63],
        [98.0, 146.83, 196.0, 246.94],
    ]
    p = pad(chords, total, bar, cutoff=1900) * 0.30
    b = sub_bass([110.0, 87.31, 130.81, 98.0], total, bar) * 0.30
    mix = p[:n] + b[:n]

    k = kick()
    s = snare()
    h = hat()
    ho = hat(seed=9, open_=True)

    def put(sig, t0, gain=1.0, pitch=1.0):
        if pitch != 1.0:
            idx = (np.arange(int(len(sig) / pitch)) * pitch).astype(int)
            idx = idx[idx < len(sig)]
            sig = sig[idx]
        i = int(t0 * SR)
        if i >= n:
            return
        seg = sig[: n - i]
        out_segment = mix[i:i + len(seg)]
        mix[i:i + len(seg)] = out_segment + seg * gain

    beat_i = 0
    t = 0.0
    while t < total:
        in_bar = beat_i % 4
        if in_bar == 0:
            put(k, t, 0.95)
        if in_bar == 2:
            put(s, t, 0.30)
        if in_bar in (1, 3):
            put(ho, t, 0.055)
        else:
            put(h, t, 0.05)
        put(h, t + BEAT / 2, 0.035)
        t += BEAT
        beat_i += 1
    mix = mix + out[:n]

    # gate
    gate = np.ones(n, dtype=np.float32)
    for a, bb in dropouts:
        i, j = int(a * SR), min(n, int(bb * SR))
        gate[i:j] = 0.0
        # 6 ms fades so the cut is sharp but not a click
        f = int(0.006 * SR)
        if i - f > 0:
            gate[i - f:i] = np.linspace(1, 0, f)
        if j + f < n:
            gate[j:j + f] = np.linspace(0, 1, f)
    return mix * gate


# --------------------------------------------------------------------------
# narration bus
# --------------------------------------------------------------------------

def read_mono(path):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    r = subprocess.run([ff, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1",
                        "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768


def trim(x, thresh=0.02, pad=0.05):
    """Cut the model's lead-in/tail silence so a `gap` in the plan means a gap."""
    pk = float(np.abs(x).max()) or 1.0
    idx = np.nonzero(np.abs(x) > pk * thresh)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(pad * SR))
    b = min(len(x), idx[-1] + int(pad * SR))
    return x[a:b]


def build(path, total, plan, dropouts=(), voice_gain=1.0, bed_gain=0.55, fade_out=0.6):
    """`plan` = [(t0, wav_or_mp3_path)] — narration already timed by build_vo.py."""
    n = int(total * SR)
    narr = np.zeros(n, dtype=np.float32)
    for t0, p in plan:
        x = trim(read_mono(p)) * voice_gain
        i = int(t0 * SR)
        j = min(n, i + len(x))
        if i < n:
            narr[i:j] += x[: j - i]

    m = bed(total, dropouts) * bed_gain + narr
    peak = float(np.abs(m).max()) or 1.0
    m = m / peak * 0.92
    tail = int(fade_out * SR)
    if 0 < tail < n:
        m[-tail:] *= np.linspace(1, 0, tail)

    st = np.stack([m, m], axis=1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)

    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    raw = pcm.tobytes()
    cmd = [ff, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2",
           "-i", "-", "-c:a", "libmp3lame", "-b:a", "192k", path]
    r = subprocess.run(cmd, input=raw, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode()[-600:])
    return total
