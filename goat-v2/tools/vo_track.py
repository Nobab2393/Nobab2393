#!/usr/bin/env python3
"""Split the per-scene TTS takes back into the timeline's individual VO cues,
play everything at exactly 1.25x, place each cue on its scheduled time and
write assets/vo/timing.json (+ build/vo.wav)."""
import json
import os
import subprocess
import sys
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
RATE = 1.25
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
N = None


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


def snap_cuts(x, lens):
    """Boundaries from character counts, each snapped to the quietest 60 ms window
    within +-25% of that point (so cuts land inside real pauses)."""
    hop = int(0.01 * SR)
    nf = len(x) // hop
    rms = np.sqrt(np.mean(x[: nf * hop].reshape(nf, hop) ** 2, axis=1) + 1e-12)
    smooth = np.convolve(rms, np.ones(6) / 6, mode="same")     # 60 ms energy
    tot = float(sum(lens))
    cuts, acc = [], 0.0
    for L in lens[:-1]:
        acc += L
        nominal = acc / tot * nf
        span = max(8, int(0.25 * nf * L / tot))
        lo = max(3, int(nominal - span)); hi = min(nf - 3, int(nominal + span))
        if hi <= lo:
            cuts.append(int(nominal * hop)); continue
        cuts.append((lo + int(np.argmin(smooth[lo:hi]))) * hop)
    for i in range(1, len(cuts)):
        cuts[i] = max(cuts[i], cuts[i - 1] + int(0.15 * SR))
    return cuts


def trim(x):
    idx = np.where(np.abs(x) > 0.01 * max(1e-9, np.max(np.abs(x))))[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.05 * SR)]


def main():
    cues = json.load(open(os.path.join(ROOT, "assets", "cues.json")))
    total = cues["total"]
    N = int(total * SR) + SR
    vo = np.zeros(N, dtype=np.float32)

    groups = {}
    for i, v in enumerate(cues["vo"]):
        groups.setdefault(v["scene"], []).append(i)

    timing = [None] * len(cues["vo"])
    print("%-8s %s" % ("scene", "cues  take->@1.25  placed"))
    for scene, idxs in groups.items():
        path = os.path.join(ROOT, "assets", "vo", "s-%s.mp3" % scene)
        raw = decode(path)
        x = raw / (np.max(np.abs(raw)) + 1e-9)
        x = atempo(x, RATE)
        lens = [cues["vo"][ci]["dur"] for ci in idxs]   # engine word-count estimate = best weight
        cuts = snap_cuts(x, lens)
        bounds = [0] + list(cuts) + [len(x)]
        parts = [trim(x[bounds[k]:bounds[k + 1]]) for k in range(len(idxs))]
        print("%-8s %4d  %6.2f -> %5.2f" % (scene, len(idxs), len(raw) / SR, len(x) / SR), len(parts))
        prev_end = -1.0
        for k, ci in enumerate(idxs):
            seg = parts[k]
            seg = seg / (np.max(np.abs(seg)) + 1e-9) * 0.9
            rms = np.sqrt(np.mean(seg ** 2)) + 1e-9
            seg *= min(2.0, 10 ** (-17 / 20) / rms)          # even loudness per cue
            t = min(max(cues["vo"][ci]["t"], prev_end + 0.06), total - len(seg) / SR - 0.05)
            t = max(t, prev_end + 0.06)
            d = len(seg) / SR
            i0 = int(t * SR)
            n = min(len(seg), N - i0)
            s = seg[:n].copy()
            f = min(600, n // 10)
            if f: s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
            vo[i0:i0 + n] += s
            timing[ci] = {"t": round(t, 3), "dur": round(d, 3)}
            prev_end = t + d
            print("        cue %2d sched %6.2f -> %6.2f  dur %5.2f" % (ci, cues["vo"][ci]["t"], t, d))

    for dlg in cues["dlg"]:
        name = "d-ifat.mp3" if dlg["who"] == "ifat" else "d-motiur.mp3"
        raw = decode(os.path.join(ROOT, "assets", "vo", name))
        x = atempo(raw / (np.max(np.abs(raw)) + 1e-9) * 0.9, RATE)
        if len(x) > int(dlg["dur"] * SR):
            x = x[: int(dlg["dur"] * SR)]
            x[-1500:] *= np.linspace(1, 0, 1500)
        i0 = int(dlg["t"] * SR)
        n = min(len(x), N - i0)
        vo[i0:i0 + n] += x[:n]
        print("dlg %-7s at %.2f  len %.2f / slot %.2f" % (dlg["who"], dlg["t"], len(x) / SR, dlg["dur"]))

    json.dump(timing, open(os.path.join(ROOT, "assets", "vo", "timing.json"), "w"), indent=0)
    out = os.path.join(ROOT, "build", "vo.wav")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(vo, -1, 1) * 32767).astype("<i2").tobytes())
    speech = vo[vo != 0]
    print("wrote %s  speech %.1f s  rms %.2f dB" % (out, len(speech) / SR,
          20 * np.log10(np.sqrt(np.mean(speech ** 2)) + 1e-12)))


if __name__ == "__main__":
    main()
