"""audio.py — the sound of শেষ শ্রোতা.

Nothing melodic. A low drone a fifth apart, a room tone with a rain leak, and a heartbeat
that appears only where it hurts. Everything is synthesised at 44.1 kHz so the three
silences can be gated on an exact sample rather than near one.

The silences are the film's spine:
  after "ও কিছুই শুনতে পায় না"   — 2.0 s, room only
  before "ওরা ভেবেছিল"            — 1.0 s, nothing at all
  before the lamp ignites         — 1.0 s, nothing at all
Get those wrong and the ending is a shrug.
"""

from __future__ import annotations

import subprocess

import numpy as np

SR = 44100


def _t(d):
    return np.arange(int(d * SR), dtype=np.float32) / SR


def _lp(x, cut):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec[f > cut] *= np.exp(-(f[f > cut] - cut) / cut)
    return np.fft.irfft(spec, len(x)).astype(np.float32)


def _hp(x, cut):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec[f < cut] *= np.exp(-(cut - f[f < cut]) / max(cut, 1))
    return np.fft.irfft(spec, len(x)).astype(np.float32)


def _env(n, a, d, curve=3.0):
    e = np.exp(-np.arange(n, dtype=np.float32) / SR / d * curve)
    h = min(n, int(a * SR))
    if h:
        e[:h] *= np.linspace(0, 1, h)
    return e


def drone(total, seed=3):
    """D2 + A2, slowly detuned against itself — a held breath, not a chord."""
    t = _t(total)
    x = np.zeros(len(t), dtype=np.float32)
    for f, g in ((73.42, 0.30), (110.0, 0.17), (146.83, 0.06), (36.71, 0.14)):
        wob = 1.0 + 0.0016 * np.sin(2 * np.pi * 0.07 * t + f)
        x += g * np.sin(2 * np.pi * f * wob * t)
    return _lp(x, 420)


def room(total, seed=5):
    """Room tone: filtered noise with a faint rain leak and a 50 Hz mains hum."""
    rng = np.random.default_rng(seed)
    n = len(_t(total))
    x = rng.normal(0, 1, n).astype(np.float32)
    x = _lp(_hp(x, 120), 2400) * 0.055
    x += np.sin(2 * np.pi * 50 * _t(total)) * 0.006
    x += np.sin(2 * np.pi * 100 * _t(total)) * 0.003
    return x


def heartbeat(total, at=(0.0,), gain=0.5):
    n = len(_t(total))
    out = np.zeros(n, dtype=np.float32)
    for t0 in at:
        for k, off in enumerate((0.0, 0.26)):
            d = 0.30 if k == 0 else 0.20
            m = int(d * SR)
            tt = np.arange(m) / SR
            f = 46 * np.exp(-tt * 5) + 34
            beat = np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(m, 0.004, d * 0.6, 2.4)
            i = int((t0 + off) * SR)
            if i < n:
                seg = beat[: n - i]
                out[i:i + len(seg)] += seg * gain
    return out


def beep(dur=0.09, f=1046.0, gain=0.16):
    m = int(dur * SR)
    x = np.sin(2 * np.pi * f * np.arange(m) / SR)
    return (x * _env(m, 0.004, dur * 0.5, 2.0) * gain).astype(np.float32)


def clap(seed=9, gain=0.5):
    """One hand. Two slaps 9 ms apart — that is what makes a clap read as a clap."""
    rng = np.random.default_rng(seed)
    m = int(0.34 * SR)
    out = np.zeros(m, dtype=np.float32)
    for dt in (0.0, 0.009, 0.021):
        i = int(dt * SR)
        seg = int(0.30 * SR)
        n = rng.normal(0, 1, seg).astype(np.float32)
        n = _hp(_lp(n, 5200), 900)
        n /= (np.abs(n).max() + 1e-9)
        e = _env(seg, 0.0008, 0.035, 3.4)
        out[i:i + seg] += (n * e)[: max(0, min(seg, m - i))]
    # body
    tt = np.arange(m) / SR
    out += (np.sin(2 * np.pi * 210 * tt) * _env(m, 0.002, 0.05, 3.0) * 0.35)
    return (out * gain).astype(np.float32)


def feedback(dur=0.5, gain=0.10):
    """The mic ring — a resonant peak that blooms and is cut."""
    m = int(dur * SR)
    tt = np.arange(m) / SR
    x = np.sin(2 * np.pi * 2770 * tt) * 0.5 + np.sin(2 * np.pi * 4150 * tt) * 0.3
    return (x * _env(m, 0.05, dur * 0.7, 2.0) * gain).astype(np.float32)


def boom(dur=1.5, gain=0.55):
    """A sub drop — felt, not heard. Lands under each name stamp and under the card."""
    m = int(dur * SR)
    tt = np.arange(m) / SR
    f = 62 * np.exp(-tt * 2.2) + 31
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (x * _env(m, 0.004, dur * 0.42, 2.2) * gain).astype(np.float32)


def riser(dur=1.0, gain=0.18):
    """A thin shepard-ish rise into the ignition."""
    m = int(dur * SR)
    tt = np.arange(m) / SR
    f = 180 * (1 + 3.2 * (tt / dur))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (x * (tt / dur) ** 2 * gain).astype(np.float32)


# ---------------------------------------------------------------------------

def read_mono(path):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    r = subprocess.run([ff, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1",
                        "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768


def trim(x, thresh=0.02, pad=0.04):
    pk = float(np.abs(x).max()) or 1.0
    idx = np.nonzero(np.abs(x) > pk * thresh)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(pad * SR)): idx[-1] + int(pad * SR)]


def build(path, total, plan, silences=(), voice_gain=1.0, mix_gain=1.0,
          beats=(), fx=(), fade_out=0.8):
    """plan = [(t0, wav)] — narration. silences = [(t0,t1)] gated on bed AND room."""
    n = int(total * SR)

    narr = np.zeros(n, dtype=np.float32)
    for t0, p in plan:
        x = trim(read_mono(p)) * voice_gain
        i = int(t0 * SR)
        if i >= n:
            continue
        seg = x[: n - i]
        narr[i:i + len(seg)] += seg

    bed = drone(total) * 0.30 + room(total) * 0.85
    bed += heartbeat(total, at=beats, gain=0.34)

    for t0, kind in fx:
        if kind == "beep":
            b = beep(); i = int(t0 * SR); seg = b[: max(0, n - i)]
            if len(seg):
                bed[i:i + len(seg)] += seg
        elif kind == "clap":
            c = clap(gain=1.9); i = int(t0 * SR); seg = c[: max(0, n - i)]
            if len(seg):
                bed[i:i + len(seg)] += seg
        elif kind == "boom":
            c = boom(); i = int(t0 * SR); seg = c[: max(0, n - i)]
            if len(seg):
                bed[i:i + len(seg)] += seg
        elif kind == "fb":
            f = feedback(); i = int(t0 * SR); seg = f[: max(0, n - i)]
            if len(seg):
                bed[i:i + len(seg)] += seg
        elif kind == "riser":
            r_ = riser(); i = max(0, int(t0 * SR) - len(r_))
            r_ = r_[: max(0, n - i)]
            if len(r_):
                bed[i:i + len(r_)] += r_

    # gate the bed (not the narration) at the three silences, with 8 ms edges
    g = np.ones(n, dtype=np.float32)
    for a, b in silences:
        i, j = int(a * SR), min(n, int(b * SR))
        g[i:j] = 0.0
        f = int(0.008 * SR)
        if i - f > 0:
            g[i - f:i] = np.linspace(1, 0, f)
        if j + f < n:
            g[j:j + f] = np.linspace(0, 1, f)
    mix = bed * g * mix_gain + narr
    pk = float(np.abs(mix).max()) or 1.0
    mix = mix / pk * 0.92
    tail = int(fade_out * SR)
    if 0 < tail < n:
        mix[-tail:] *= np.linspace(1, 0, tail)

    st = np.stack([mix, mix], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)

    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    r = subprocess.run([ff, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2",
                        "-i", "-", "-c:a", "libmp3lame", "-b:a", "192k", path],
                       input=pcm.tobytes(), capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.decode()[-600:])
    return total
