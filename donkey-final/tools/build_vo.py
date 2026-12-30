#!/usr/bin/env python3
"""Build the episode voice track from grouped TTS takes.

The engine (voice.ts) expects voice-data.json = per line { id, role, sub, dur, words[t,d,w], env[100/s] }
for a prerecorded /episode/audio.m4a that was NOT part of the upload. This script:

  1. decodes the grouped takes (assets/vo/gN.mp3) and splits each group into its lines at the
     quietest window near the proportional split point,
  2. trims, normalises and plays every line at 1.25x (standing rule),
  3. writes build/lines/<id>.wav + a rebuilt lib/ep/voice-data.json with word timings and a
     100 Hz loudness envelope measured from that audio,
  4. after the engine is rebundled (new DURATION/S[]), assemble.py places the lines on the
     episode schedule -> build/vo.wav
"""
import json
import os
import subprocess
import tempfile
import wave

import imageio_ffmpeg
import numpy as np

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
SPEED = 1.25
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
META = json.load(open(os.path.join(ROOT, "assets", "meta.json")))

# group take -> the line ids it contains, in order
GROUPS = [
    ("g1", ["hook1", "hook2", "hook3", "hook4"]),
    ("g2", ["esc1", "esc2", "esc3", "esc4"]),
    ("g3", ["esc5"]),
    ("g4", ["tw1"]),
    ("g5", ["tw2", "tw3"]),
    ("g6", ["pl1"]),
    ("g7", ["pl2"]),
    ("g8", ["pl3", "pl5"]),
    ("g9", ["pl4"]),
    ("g10", ["pl6", "pl7", "pl8", "pl9"]),
]

LINES = {l["id"]: l for l in META["lines"]}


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


def trim(x, thr=0.02, lead=0.02, tail=0.04):
    idx = np.where(np.abs(x) > thr * max(1e-9, np.abs(x).max()))[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(lead * SR)): idx[-1] + int(tail * SR)]


def split_at_quiet(x, weights):
    """cut at the quietest SUSTAINED dip near each position expected from the spoken length of
    each line (TTS pace is roughly constant, so character count beats the old durations).
    The level is averaged over 0.15 s so one-sample artefacts (glottal stops) cannot win, and
    candidates are scored with a penalty for drifting away from the expected position."""
    hop = 480
    rms = np.sqrt(np.mean(x[: len(x) // hop * hop].reshape(-1, hop) ** 2, axis=1) + 1e-12)
    db = np.convolve(20 * np.log10(rms + 1e-9), np.ones(15) / 15, mode="same")
    tot = float(sum(weights)); acc = 0.0; cuts = []
    for w in weights[:-1]:
        acc += w
        nominal = int(acc / tot * len(db))
        span = int(0.40 * SR / hop)
        lo, hi = max(8, nominal - span), min(len(db) - 8, nominal + span)
        idx = np.arange(lo, hi)
        score = db[lo:hi] + 6.0 * np.abs(idx - nominal) / max(1, span)
        cut = int(idx[int(np.argmin(score))])
        cuts.append(cut * hop)
    bounds = [0] + cuts + [len(x)]
    return [x[bounds[i]:bounds[i + 1]] for i in range(len(bounds) - 1)]


def spoken_len(line):
    s = line["sub"].replace("{", "").replace("}", "")
    return sum(1 for ch in s if ch not in " ,?!।—…\u201c\u201d")


def words_of(line):
    sub = line["sub"].replace("{", "").replace("}", "")
    return sub.split()


def word_timings(words, dur):
    """proportional to word length, 18 % of each slot left as the gap between words"""
    w = np.array([max(2.0, len(x)) for x in words], dtype=np.float64)
    w = w / w.sum()
    out = []
    t = 0.06 * dur
    span = 0.9 * dur
    for wi, frac in zip(words, w):
        d = span * frac * 0.82
        out.append({"t": round(float(t), 3), "d": round(float(d), 3), "w": wi})
        t += span * frac
    return out


def envelope(x, dur):
    hop = SR // 100
    n = int(dur * 100)
    e = []
    for i in range(n):
        seg = x[i * hop:(i + 1) * hop]
        e.append(float(np.sqrt(np.mean(seg ** 2)) + 1e-9) if len(seg) else 0.0)
    e = np.array(e)
    if e.max() > 0:
        e = e / e.max()
    e = np.clip(e ** 0.7, 0, 1)
    return [round(float(v), 3) for v in e]


def main():
    outdir = os.path.join(ROOT, "build", "lines")
    os.makedirs(outdir, exist_ok=True)
    data = []
    for gname, ids in GROUPS:
        x = trim(decode(os.path.join(ROOT, "assets", "vo", gname + ".mp3")))
        weights = [max(3, spoken_len(LINES[i])) for i in ids]
        parts = split_at_quiet(x, weights) if len(ids) > 1 else [x]
        for lid, seg in zip(ids, parts):
            seg = trim(seg)
            seg = atempo(seg, SPEED)
            seg = seg / (np.max(np.abs(seg)) + 1e-9) * 0.92
            seg = seg * min(2.0, 10 ** (-17 / 20) / (np.sqrt(np.mean(seg ** 2)) + 1e-9))
            path = os.path.join(outdir, lid + ".wav")
            with wave.open(path, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
                w.writeframes((np.clip(seg, -1, 1) * 32767).astype("<i2").tobytes())
            dur = round(len(seg) / SR, 3)
            line = LINES[lid]
            words = words_of(line)
            rec = {"id": lid, "role": line["role"], "sub": line["sub"], "dur": dur,
                   "words": word_timings(words, dur), "env": envelope(seg, dur)}
            data.append(rec)
            print("%-7s %-6s %5.2f s (%4.2f orig x%.2f)  %2d words" %
                  (lid, line["role"], dur, line["dur"], line["dur"] / dur, len(words)))
    # keep the engine's ORDER stable
    order = [i for i, _ in META["order"]]
    data.sort(key=lambda r: order.index(r["id"]))
    path = os.path.join(ROOT, "lib", "ep", "voice-data.json")
    json.dump(data, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    print("wrote", path, "%.2f s of speech" % sum(d["dur"] for d in data))


if __name__ == "__main__":
    main()
