#!/usr/bin/env python3
"""TTS takes -> episode VO track. Every line at 1.25x or as close as its window allows;
narrator (off-screen) lines may use the gap before the next line, on-screen lines are
squeezed into their own lip-sync window. Writes assets/vo/timing.json + build/vo.wav."""
import json
import os
import subprocess
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
DUR = 44
N = int((DUR + 2) * SR)
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# (file, [(t0, t1), ...], speaker-on-screen?)
VODIR = os.environ.get("VO_DIR", "assets/vo")

CLIPS = [
    ("l1",  [(0.800, 3.400)], False),
    ("l2",  [(3.600, 8.600)], False),
    ("l3",  [(9.000, 11.400)], False),
    ("l4",  [(11.500, 14.000)], False),
    ("l5",  [(15.500, 19.700)], False),
    ("l6",  [(20.100, 22.400)], False),
    ("l7",  [(23.400, 27.600)], False),
    ("l8",  [(27.800, 32.000)], False),
    ("l9",  [(32.200, 34.100)], True),
    ("l10", [(34.600, 36.400)], False),
    ("l11", [(36.500, 38.800)], False),
    ("l12", [(39.000, 42.200)], False),
]


def decode(path):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run([FF, "-y", "-v", "error", "-i", path, "-ar", str(SR), "-ac", "1", tmp], check=True)
    with wave.open(tmp) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    os.unlink(tmp)
    return x


def atempo(x, f):
    if abs(f - 1.0) < 1e-4:
        return x
    tmp, raw = tempfile.mktemp(suffix=".wav"), tempfile.mktemp(suffix=".raw")
    (np.clip(x, -1, 1) * 32767).astype("<i2").tofile(raw)
    subprocess.run([FF, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", raw,
                    "-af", "atempo=%.4f" % f, "-ar", str(SR), "-ac", "1", tmp], check=True)
    with wave.open(tmp) as w:
        y = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    os.unlink(tmp); os.unlink(raw)
    return y


def trim(x):
    idx = np.where(np.abs(x) > 0.02 * max(1e-9, np.abs(x).max()))[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.05 * SR)]


def split2(x, weights):
    """cut one take into parts at the quietest 60 ms window near the proportional point"""
    hop = int(0.01 * SR)
    nf = len(x) // hop
    rms = np.sqrt(np.mean(x[: nf * hop].reshape(nf, hop) ** 2, axis=1) + 1e-12)
    sm = np.convolve(rms, np.ones(6) / 6, mode="same")
    tot = float(sum(weights)); acc = 0.0; cuts = []
    for w in weights[:-1]:
        acc += w
        nominal = acc / tot * nf
        span = max(6, int(0.22 * nf * w / tot))
        lo, hi = max(3, int(nominal - span)), min(nf - 3, int(nominal + span))
        cuts.append((lo + int(np.argmin(sm[lo:hi]))) * hop if hi > lo else int(nominal * hop))
    bounds = [0] + cuts + [len(x)]
    return [x[bounds[i]:bounds[i + 1]] for i in range(len(bounds) - 1)]


def main():
    vo = np.zeros(N, dtype=np.float32)
    timing = []
    print("%-9s %5s %6s %5s %5s  %s" % ("clip", "part", "take", "win", "tempo", "placement"))
    for name, wins, onscreen in CLIPS:
        raw = trim(decode(os.path.join(ROOT, VODIR, name + ".mp3")))
        raw = raw / (np.max(np.abs(raw)) + 1e-9) * 0.92
        parts = split2(raw, [w[1] - w[0] for w in wins]) if len(wins) > 1 else [raw]
        for i, (seg, (t0, t1)) in enumerate(zip(parts, wins)):
            seg = trim(seg)
            take = len(seg) / SR
            win = t1 - t0
            tempo = float(np.clip(take / win, 1.05, 1.8))
            y = atempo(seg, tempo)
            if len(y) > int((win + (0.0 if onscreen else 0.9)) * SR):
                lim = int((win + (0.0 if onscreen else 0.9)) * SR)
                y = y[:lim].copy()
                y[-800:] *= np.linspace(1, 0, 800)
            y = y / (np.max(np.abs(y)) + 1e-9) * 0.9
            y *= min(2.0, 10 ** (-16 / 20) / (np.sqrt(np.mean(y ** 2)) + 1e-9))
            i0 = int(t0 * SR)
            n = min(len(y), N - i0)
            s_ = y[:n].copy()
            f = min(500, n // 10)
            if f:
                s_[:f] *= np.linspace(0, 1, f); s_[-f:] *= np.linspace(1, 0, f)
            vo[i0:i0 + n] += s_
            timing.append({"clip": name, "part": i, "t": round(t0, 3), "dur": round(n / SR, 3),
                           "tempo": round(tempo, 3)})
            print("%-9s %5d %6.2f %5.2f %5.2f  %.2f -> %.2f" % (name, i, take, win, tempo, t0, t0 + n / SR))

    json.dump(timing, open(os.path.join(ROOT, "assets", "vo", "timing.json"), "w"), indent=0)
    out = os.path.join(ROOT, "build", "vo.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(vo, -1, 1) * 32767).astype("<i2").tobytes())
    sp = vo[vo != 0]
    print("wrote %s  speech %.1f s  rms %.2f dB" % (out, len(sp) / SR,
          20 * np.log10(np.sqrt(np.mean(sp ** 2)) + 1e-12)))


if __name__ == "__main__":
    main()
