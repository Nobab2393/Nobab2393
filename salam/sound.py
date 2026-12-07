"""Audio for সালাম, স্যার Part 1.

The script's sound notes are the spec, and they are enforced here rather than
remembered:

  - flashback music is lowered (the whole bed ducks for 8-35 s)
  - the discovery scene has no music at all: breathing and zips only (65-95 s)
  - two seconds of TOTAL silence at 102.4-104.4, immediately before the last line
  - music stops dead when Sikder speaks

Everything is synthesised: no sample library exists in this sandbox.
"""
import math
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)
sys.path.insert(0, HERE)

import imageio_ffmpeg
import story as Story

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100
TOTAL = 120.0

VO = os.path.join(HERE, "vo")


def env(n, a=0.01, d=0.2, s=0.7, r=0.4):
    """Simple ADSR over n samples."""
    t = np.linspace(0, 1, n, endpoint=False)
    e = np.ones(n)
    na, nd, nr = int(a * n), int(d * n), int(r * n)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nd:
        e[na:na + nd] = np.linspace(1, s, len(e[na:na + nd]))
    e[na + nd:n - nr] = s
    if nr:
        e[n - nr:] = np.linspace(s, 0, nr)
    return e


def sine(f, dur, gain=1.0):
    t = np.arange(int(dur * SR)) / SR
    return np.sin(2 * np.pi * f * t) * gain


def noise(dur, gain=1.0, seed=1):
    rng = np.random.default_rng(seed)
    return rng.normal(0, 1, int(dur * SR)).astype(np.float32) * gain


def lowpass(x, k=0.02):
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += k * (x[i] - acc)
        y[i] = acc
    return y


def drone(total, freqs=(43.0, 64.5, 86.0), gain=0.10):
    """A cold sustained bed. Three detuned sine partials and a slow swell."""
    n = int(total * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(freqs):
        det = 1.0 + (i - 1) * 0.0016
        swell = 0.65 + 0.35 * np.sin(2 * np.pi * (0.03 + i * 0.011) * t)
        out += np.sin(2 * np.pi * f * det * t).astype(np.float32) * swell * (0.5 ** i)
    return out * gain


def pad(total, gain=0.05):
    """A minor-second cluster that only appears in the climax."""
    return drone(total, freqs=(58.0, 61.5, 87.0), gain=gain)


def heartbeat(dur=0.36, gain=0.5):
    """Two thumps: low sine with a fast pitch drop."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 62 * np.exp(-t * 12) + 34
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (x * np.exp(-t * 7) * gain).astype(np.float32)


def footstep(gain=0.30, seed=3):
    """A heel contact: filtered noise plus a low thud."""
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    nz = noise(0.16, seed=seed) * np.exp(-t * 40)
    nz = lowpass(nz, 0.35)
    thud = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 26)
    return ((nz * 0.7 + thud * 0.5) * gain).astype(np.float32)


def zip_sfx(dur=0.42, gain=0.42, seed=7):
    """A zip: band-limited noise with a fast amplitude ripple (the teeth)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = noise(dur, seed=seed)
    nz = lowpass(nz, 0.55) - lowpass(nz, 0.12)
    ripple = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 52 * t))
    e = np.sin(np.pi * np.clip(t / dur, 0, 1))
    return (nz * ripple * e * gain).astype(np.float32)


def door_close(dur=0.9, gain=0.55):
    """A heavy cell door: a metallic clang plus a long low boom."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    clang = (np.sin(2 * np.pi * 186 * t) * 0.5 +
             np.sin(2 * np.pi * 421 * t) * 0.3 +
             np.sin(2 * np.pi * 913 * t) * 0.2) * np.exp(-t * 9)
    thump = np.sin(2 * np.pi * 48 * t) * np.exp(-t * 5)
    nz = lowpass(noise(dur, seed=11), 0.08) * np.exp(-t * 14)
    return ((clang * 0.5 + thump * 0.9 + nz * 0.6) * gain).astype(np.float32)


def phone_ring(dur=2.4, gain=0.42):
    """A phone on vibrate-adjacent ring: two tones, gated."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 554 * t) * 0.6)
    gate = ((t % 0.9) < 0.55).astype(np.float32)
    gate = np.convolve(gate, np.ones(400) / 400, mode="same")
    return (tone * gate * gain).astype(np.float32)


def breath(dur=1.1, gain=0.20, seed=5):
    """A shaky exhale: filtered noise with a slow swell."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = lowpass(noise(dur, seed=seed), 0.22)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return (nz * e * gain).astype(np.float32)


def whoosh(dur=0.7, gain=0.22, seed=2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = noise(dur, seed=seed)
    y = lowpass(nz, 0.02) - lowpass(nz, 0.006)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return (y * e * gain).astype(np.float32)


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf) or i < 0:
        return
    seg = x[: max(0, len(buf) - i)]
    buf[i:i + len(seg)] += seg * gain


def build():
    n = int(TOTAL * SR)
    t_all = np.arange(n) / SR

    voice = np.zeros(n, dtype=np.float32)
    for lid, fn, t0 in Story.VO:
        p = os.path.join(VO, fn)
        if not os.path.exists(p):
            continue
        r = subprocess.run([FF, "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR),
                            "-f", "s16le", "-"], capture_output=True)
        x = np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768.0
        # trim silence at the ends
        pk = float(np.abs(x).max()) or 1.0
        idx = np.nonzero(np.abs(x) > pk * 0.02)[0]
        if len(idx):
            x = x[max(0, idx[0] - 400): idx[-1] + 800]
        place(voice, x, t0, 1.0)
    voice *= 1.0

    # ---- the bed, with the script's ducking and silences
    bed = drone(TOTAL, freqs=(40.0, 60.0, 80.5), gain=0.085)

    # music is lowered through the whole flashback (8-35 s)
    duck = np.ones(n, dtype=np.float32)
    for (a, b, k) in [(8.0, 35.0, 0.45),          # flashback: music down
                      (65.0, 95.0, 0.0),          # discovery: NO music at all
                      (102.4, 104.4, 0.0),        # total silence
                      (104.4, 111.0, 0.30)]:      # Sikder speaking: music almost out
        i, j = int(a * SR), int(b * SR)
        duck[i:j] = k
    # smooth the duck edges so nothing clicks
    win = int(0.35 * SR)
    duck = np.convolve(duck, np.ones(win) / win, mode="same")
    bed = bed * duck

    # climax pad enters under the final act, above the ducked bed
    pad_track = pad(TOTAL, gain=0.055)
    pad_gate = np.zeros(n, dtype=np.float32)
    i0, i1 = int(95.0 * SR), int(111.0 * SR)
    pad_gate[i0:i1] = np.linspace(0, 1, i1 - i0) ** 1.5
    pad_track *= pad_gate

    # ---- effects
    fx = np.zeros(n, dtype=np.float32)

    # heartbeats in the hook, accelerating slightly
    for i in range(7):
        place(fx, heartbeat(gain=0.30), 0.5 + i * 0.86 - i * 0.03)

    # footsteps: he walks to the car 4-8 s, and along the road 65-74 s
    for i in range(5):
        place(fx, footstep(gain=0.16, seed=3 + i), 4.2 + i * 0.62)
    for i in range(7):
        place(fx, footstep(gain=0.13, seed=13 + i), 65.6 + i * 0.74)

    # the cell door
    place(fx, door_close(gain=0.60), 26.0)

    # the zip, and the breathing, in the discovery scene
    place(fx, zip_sfx(gain=0.50), 69.4)
    for i in range(6):
        place(fx, breath(gain=0.16, seed=21 + i), 71.0 + i * 3.2)

    # the note reveal: one low boom when the handwriting lands
    place(fx, heartbeat(gain=0.55), 86.0)
    place(fx, whoosh(gain=0.20), 84.6)

    # the phone rings at 96 s and keeps ringing until the cut
    place(fx, phone_ring(gain=0.34), 96.0)
    place(fx, phone_ring(gain=0.30), 99.0)

    # the rear door opens 104.4: a whoosh and a soft thud
    place(fx, whoosh(gain=0.26), 104.2)
    place(fx, door_close(gain=0.30), 106.6)

    # music stops dead at 104.4 — the script asks for it, so hard-cut the bed
    bed[int(104.4 * SR):int(104.45 * SR)] *= 0.0

    mix = voice * 1.0 + bed + pad_track + fx

    # gating: total silence 102.4-104.4 on EVERYTHING except voice (which has none)
    for (a, b) in Story.SILENCE:
        i, j = int(a * SR), int(b * SR)
        mix[i:j] = 0.0
        f = int(0.01 * SR)
        if i - f > 0:
            mix[i - f:i] *= np.linspace(1, 0, f)
        if j + f < n:
            mix[j:j + f] *= np.linspace(0, 1, f)

    # normalise with the voice as the loudest element
    vs = float(np.abs(voice).max()) or 1.0
    rest = float(np.abs(bed + pad_track + fx).max()) or 1.0
    mix = voice * 0.92 + (bed + pad_track + fx) * min(1.0, vs / rest * 0.42)
    pk = float(np.abs(mix).max()) or 1.0
    mix = mix / pk * 0.93

    out = os.path.join(HERE, "salam_mix.wav")
    st = np.stack([mix, mix], 1)
    pcm = (np.clip(st, -1, 1) * 32767).astype(np.int16)
    import wave
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    # report the levels so the design can be checked, not assumed
    def db(x):
        return 20 * math.log10(max(1e-9, float(np.sqrt(np.mean(x ** 2)))))
    print(f"voice {db(voice):6.1f} dB   bed {db(bed):6.1f} dB   fx {db(fx):6.1f} dB")
    sil = mix[int(102.6 * SR):int(104.2 * SR)]
    print(f"silence window RMS {db(sil):6.1f} dB  (must be very low)")
    disc = mix[int(66 * SR):int(94 * SR)]
    print(f"discovery window RMS {db(disc):6.1f} dB")
    print("mix ->", out)
    return out


if __name__ == "__main__":
    build()
