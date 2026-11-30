"""Timeline for নীরব কল · পার্ট ২/৩ — «যে লোক সবকিছু জানে».

Same machinery as parts 1 and 2: read the twelve narration clips, measure them, find the real
silences inside each one, and snap every camera cut into a silence. Nothing cuts under a syllable.

    python3 plan.py               # writes build/timeline.json and prints the table
"""

import json
import os
import subprocess

import numpy as np

import lines as L
import visemes as V

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, "audio", "trim")
BUILD = os.path.join(HERE, "build")

FPS = 24
SR = 48000
PRE = 0.80            # the screen first, then the first word
GAP = 0.18            # the breath between beats — cuts may land here too
GAPS = {"b01": 0.36, "b02": 0.26, "b03": 0.28, "b04": 0.26, "b05": 0.18, "b06": 0.34,
        "b07": 0.34, "b08": 0.28, "b09": 0.26, "b10": 0.30, "b11": 0.28, "b12": 0.30,
        "b13": 0.28, "b14": 0.26, "b15": 0.36, "b16": 0.34}
SPEED = 1.23           # voice-55 reads long: 1.20 brings part 2 to part 1's running time
SPEEDS = {k: 1.23 for k in ("b%02d" % i for i in range(1, 17))}
LEAD_IN = 0.10
TAIL_SIL = 0.80
BEEP_GAP = 0.55
END_CARD = 4.20
CARD_IN = 0.55

# beat -> [(fraction along the clip, shot id)] — the fraction is a wish; the snap makes it true
SHOT_IDS = {
    "b01": [(0.00, "s01"), (0.40, "s02"), (0.72, "s03")],
    "b02": [(0.00, "s04"), (0.55, "s05")],
    "b03": [(0.00, "s06")],
    "b04": [(0.00, "s07"), (0.52, "s08")],
    "b05": [(0.00, "s09")],
    "b06": [(0.00, "s10"), (0.50, "s11")],
    "b07": [(0.00, "s12"), (0.45, "s13")],
    "b08": [(0.00, "s14"), (0.34, "s15"), (0.66, "s16")],
    "b09": [(0.00, "s17"), (0.55, "s18")],
    "b10": [(0.00, "s19"), (0.45, "s20")],
    "b11": [(0.00, "s21"), (0.45, "s22"), (0.78, "s23")],
    "b12": [(0.00, "s24"), (0.35, "s25"), (0.70, "s26")],
    "b13": [(0.00, "s27"), (0.34, "s28"), (0.66, "s29")],
    "b14": [(0.00, "s30")],
    "b15": [(0.00, "s31"), (0.55, "s32")],
    "b16": [(0.00, "s33")],
}


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def duration(path):
    out = subprocess.run([ffmpeg(), "-i", path], capture_output=True, text=True).stderr
    for line in out.splitlines():
        if "Duration:" in line:
            hh, mm, ss = line.split("Duration:")[1].split(",")[0].strip().split(":")
            return int(hh) * 3600 + int(mm) * 60 + float(ss)
    raise RuntimeError("could not read duration of %s" % path)


def load(path):
    raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", path, "-f", "f32le",
                          "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def silences(x, thr_db=-40.0, min_len=0.10, edge=0.03):
    """Runs of near-silence, as (start, end) in seconds — real pauses, not gaps in a waveform."""
    win = int(SR * 0.01)
    n = len(x) // win
    if not n:
        return []
    env = np.abs(x[:n * win]).reshape(n, win).max(axis=1)
    db = 20 * np.log10(np.maximum(env, 1e-9))
    quiet = db < thr_db
    runs, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            a, b = i * 0.01 + edge, j * 0.01 - edge
            if b - a >= min_len:
                runs.append((a, b))
            i = j
        else:
            i += 1
    return runs


def envelope(x, win=0.01):
    """Level per 10 ms, in dB — the same yardstick `silences` uses, kept for the snap."""
    n = len(x) // int(SR * win)
    if not n:
        return np.zeros(1, np.float32)
    env = np.abs(x[:n * int(SR * win)]).reshape(n, int(SR * win)).max(axis=1)
    return 20 * np.log10(np.maximum(env, 1e-9))


def snap(target, runs, db=None, reach=1.60):
    """Where to put a cut: the middle of a real pause, as near the wished-for time as possible.

    Part 2 snapped to the nearest silence and let the shot lengths fall where they may. Part 3's
    lines are tighter, so the search reaches a little further (1.6 s) rather than accepting a cut
    under a syllable — a cut under a syllable is the one thing this film is not allowed to do.
    Only if the take has no pause anywhere near does it fall back on the quietest frame.
    """
    if not runs:
        return target
    best = min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - target))
    mid = (best[0] + best[1]) / 2
    if abs(mid - target) <= reach:
        return mid
    if db is None:
        return target
    lo = max(0, int((target - 0.6) / 0.01))
    hi = min(len(db) - 1, int((target + 0.6) / 0.01))
    if hi <= lo:
        return target
    return (lo + int(np.argmin(db[lo:hi]))) * 0.01


def mouth_env(path, dur, speed):
    """How open the mouth should be, at frame rate, measured off the line itself."""
    x = load(path)
    win = max(1, int(SR / FPS * speed))
    n = int(dur * FPS)
    probe = np.abs(x[: max(1, len(x) // max(1, int(0.01 * SR))) * int(0.01 * SR)])
    if len(probe):
        probe = probe.reshape(-1, int(0.01 * SR)).max(axis=1)
        hit = np.nonzero(probe > 10 ** (-32 / 20.0))[0]
        onset = int(hit[0]) * int(0.01 * SR) if len(hit) else 0
    else:
        onset = 0
    env = np.zeros(n, np.float32)
    for i in range(n):
        a = onset + int(i * win)
        seg = x[a:a + win]
        if len(seg) == 0:
            break
        env[i] = float(np.sqrt(np.mean(seg ** 2)))
    if env.max() > 1e-6:
        env = env / env.max()
    env = np.clip((env - 0.10) / 0.90, 0.0, 1.0)
    out = np.zeros_like(env)
    prev = 0.0
    for i, v in enumerate(env):
        k = 0.62 if v > prev else 0.28
        prev = prev + (v - prev) * k
        out[i] = prev
    out[out < 0.13] = 0.0
    return [round(float(v), 3) for v in out]


def build(verbose=True):
    timeline, shots, narration = [], [], []
    t = PRE
    for beat in L.BEATS:
        path = os.path.join(AUDIO, beat["id"] + ".mp3")
        if beat.get("silent"):
            sp = SPEEDS.get(beat["id"], SPEED)
            d = float(beat["silent"])
            runs, db, env = [], None, []
            start = t + LEAD_IN + float(beat.get("pause_before", 0.0))
            timeline.append(dict(id=beat["id"], beat=beat["beat"], at=start, dur=d, path=None,
                                 speed=sp, who=beat.get("who"), env=[]))
            shots.append(dict(id=SHOT_IDS[beat["id"]][0][1], t0=start, beat=beat["id"]))
            shots[-1]["t_end"] = start + d
            t = start + d + float(beat.get("pause_after", 0.0)) + GAPS.get(beat["id"], GAP)
            continue
        if not os.path.exists(path):
            if not os.environ.get("PLAN_ALLOW_MISSING"):
                raise SystemExit("missing %s — generate the narration first" % path)
            sp = SPEEDS.get(beat["id"], SPEED)
            d = len(beat["text"]) / 12.4
            runs = [(d * 0.4, d * 0.55)]
            db = None
        else:
            sp = SPEEDS.get(beat["id"], SPEED)
            d = duration(path) / sp
            x = load(path)
            runs = [(a / sp, b / sp) for a, b in silences(x)]
            db = envelope(x)
        start = t + LEAD_IN + float(beat.get("pause_before", 0.0))
        env = mouth_env(path, d, sp) if os.path.exists(path) else []
        vis = V.frames(path) if os.path.exists(path) else []
        entry = dict(id=beat["id"], beat=beat["beat"], at=start, dur=d, path=path, speed=sp,
                     who=beat.get("who"), env=env, vis=vis)
        timeline.append(entry)
        narration.append(dict(id=beat["id"], path=path, at=start, dur=d, speed=sp,
                              who=beat.get("who"), voice=beat.get("voice"),
                              env=env))

        marks = [0.0]
        for frac, shot_id in SHOT_IDS[beat["id"]]:
            if frac <= 0:
                shots.append(dict(id=shot_id, t0=start, beat=beat["id"]))
                continue
            cut = snap(frac * d, runs, db)
            cut = min(max(cut, marks[-1] + 0.90), d - 0.60)
            marks.append(cut)
            shots.append(dict(id=shot_id, cut=cut, t0=start + cut, beat=beat["id"]))
        shots[-1]["t_end"] = start + d
        t = start + d + float(beat.get("pause_after", 0.0)) + GAPS.get(beat["id"], GAP)

    for a, b in zip(shots, shots[1:]):
        a["t1"] = a.get("t_end", b["t0"])
    shots[-1]["t1"] = shots[-1].get("t_end", shots[-1]["t0"] + 1.5)
    for s in shots:
        s.pop("cut", None)
        s.pop("t_end", None)

    black_at = shots[-1]["t1"] + TAIL_SIL + BEEP_GAP
    card_at = black_at + 0.55
    total = card_at + END_CARD
    reveal_at = timeline[-2]["at"]        # b13: the bracelet
    out = dict(fps=FPS, speed=SPEED, pre=PRE, total=round(total, 3),
               beats=timeline, shots=shots, narration=narration,
               black_at=round(black_at, 3), card_at=round(card_at, 3),
               reveal_at=round(reveal_at, 3),
               end_card=dict(title=L.END_CARD, sub=L.END_SUB))
    json.dump(out, open(os.path.join(BUILD, "timeline.json"), "w"), ensure_ascii=False, indent=1)

    if verbose:
        for b in timeline:
            print("%-4s %7.2f → %7.2f  (%5.2f s)  %-20s %s" %
                  (b["id"], b["at"], b["at"] + b["dur"], b["dur"], b["beat"], b["who"]))
        print("shots: %d   reveal %.2f   black %.2f   card %.2f   total %.2f s" %
              (len(shots), reveal_at, black_at, card_at, total))
        for s in shots:
            print("   %-4s %7.2f → %7.2f  (%.2f s)" % (s["id"], s["t0"], s["t1"], s["t1"] - s["t0"]))
    return out


if __name__ == "__main__":
    build()
