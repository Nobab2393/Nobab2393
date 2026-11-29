"""Timeline for রাত দুইটার ঘোষণা — ভূত এফএম, part 2/3.

Reads the ten narration clips, measures them, finds the real silences inside each one, and snaps
every camera cut into a silence. Nothing ever cuts under a syllable; that is the whole point of
this file.

    python3 plan.py               # writes build/timeline.json and prints the table
"""

import glob
import json
import os
import subprocess

import numpy as np

import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(HERE, "audio", "trim")
BUILD = os.path.join(HERE, "build")

FPS = 24
SR = 48000
PRE = 1.00            # the room first, then the first word
GAP = 0.42            # the breath between beats — cuts may land here too
GAPS = {"b01": 0.55, "b02": 0.34, "b03": 0.40, "b04": 0.55, "b05": 0.34,
        "b06": 0.40, "b07": 0.34, "b08": 0.90, "b09": 0.40, "b10": 0.40,
        "b11": 0.44, "b12": 0.40, "b13": 0.40, "b14": 0.80, "b15": 1.60}
SPEED = 1.22          # fallback
SPEEDS = {k: 1.07 for k in ("b%02d" % i for i in range(1, 16))}
LEAD_IN = 0.10
TAIL_SIL = 1.90
BEEP_GAP = 0.85
END_CARD = 4.80
CARD_IN = 0.55
FPS = 24

# beat -> [(fraction along the clip, shot id)] — the fraction is a wish; the snap makes it true
SHOT_IDS = {
    "b01": [(0.00, "s01"), (0.20, "s02"), (0.64, "s03")],
    "b02": [(0.00, "s04"), (0.52, "s05")],
    "b03": [(0.00, "s06")],
    "b04": [(0.00, "s07"), (0.32, "s08")],
    "b05": [(0.00, "s10"), (0.48, "s11")],
    "b06": [(0.00, "s12"), (0.56, "s13")],
    "b07": [(0.00, "s14"), (0.30, "s15"), (0.66, "s16")],
    "b08": [(0.00, "s17"), (0.46, "s18")],
    "b09": [(0.00, "s19"), (0.52, "s20")],
    "b10": [(0.00, "s21"), (0.54, "s22")],
    "b11": [(0.00, "s23")],
    "b12": [(0.00, "s24"), (0.46, "s25")],
    "b13": [(0.00, "s26"), (0.44, "s27")],
    "b14": [(0.00, "s28"), (0.58, "s29")],
    "b15": [(0.00, "s30"), (0.44, "s31")],
}

CARDS = {}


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


def snap(target, runs):
    """The middle of the silence nearest the target time."""
    if not runs:
        return target
    best = min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - target))
    return (best[0] + best[1]) / 2


def mouth_env(path, dur, speed):
    """How open the mouth should be, at frame rate, measured off the line itself.

    Three things make this read as lip-sync rather than as a wobble:

      * the clip's own head air is skipped, so the mouth does not open before the first syllable
        (score.py swallows the same air when it places the line — both read the same onset);
      * level is measured in 2-frame windows with a fast attack and a slower release, the way a
        jaw actually moves;
      * a syllable floor keeps a closed mouth closed between words.
    """
    x = load(path)
    win = max(1, int(SR / FPS * speed))
    n = int(dur * FPS)
    # the same onset score.py hears: the first window with real level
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
    # fast attack, slow release
    out = np.zeros_like(env)
    prev = 0.0
    for i, v in enumerate(env):
        k = 0.62 if v > prev else 0.28
        prev = prev + (v - prev) * k
        out[i] = prev
    # hold the mouth shut on the gaps
    out[out < 0.13] = 0.0
    return [round(float(v), 3) for v in out]


def build(verbose=True):
    timeline, shots, narration = [], [], []
    t = PRE
    for beat in L.BEATS:
        path = os.path.join(AUDIO, beat["id"] + ".mp3")
        if not os.path.exists(path):
            if not os.environ.get("PLAN_ALLOW_MISSING"):
                raise SystemExit("missing %s — generate the narration first" % path)
            sp = SPEEDS.get(beat["id"], SPEED)
            d = len(beat["text"]) / 10.4        # a stand-in, for laying out the cut only
            runs = [(d * 0.4, d * 0.55)]
        else:
            sp = SPEEDS.get(beat["id"], SPEED)
            d = duration(path) / sp
            runs = [(a / sp, b / sp) for a, b in silences(load(path))]
        start = t + LEAD_IN + float(beat.get("pause_before", 0.0))
        env = mouth_env(path, d, sp) if os.path.exists(path) else []
        entry = dict(id=beat["id"], beat=beat["beat"], at=start, dur=d, path=path, speed=sp,
                     who=beat.get("who"), env=env,
                     card=CARDS.get(beat["id"]), stamp=beat.get("stamp"),
                     cam=beat.get("cam"), left=beat.get("left"))
        timeline.append(entry)
        narration.append(dict(id=beat["id"], path=path, at=start, dur=d, speed=sp,
                              who=beat.get("who"), voice=beat.get("voice"),
                              env=env))

        # the cuts, snapped into the pauses, and never closer than a second to each other
        marks = [0.0]
        for frac, shot_id in SHOT_IDS[beat["id"]]:
            if frac <= 0:
                shots.append(dict(id=shot_id, t0=start, beat=beat["id"]))
                continue
            cut = snap(frac * d, runs)
            cut = min(max(cut, marks[-1] + 1.00), d - 0.90)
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
    out = dict(fps=FPS, speed=SPEED, pre=PRE, total=round(total, 3),
               beats=timeline, shots=shots, narration=narration,
               black_at=round(black_at, 3), card_at=round(card_at, 3),
               end_card=dict(title=L.END_CARD, sub=L.END_SUB))
    json.dump(out, open(os.path.join(BUILD, "timeline.json"), "w"), ensure_ascii=False, indent=1)

    if verbose:
        for b in timeline:
            print("%-4s %7.2f → %7.2f  (%5.2f s)  %s" %
                  (b["id"], b["at"], b["at"] + b["dur"], b["dur"], b["beat"]))
        print("shots: %d   black at %.2f   card at %.2f   total %.2f s" %
              (len(shots), black_at, card_at, total))
        for s in shots:
            print("   %-4s %7.2f → %7.2f  (%.2f s)" % (s["id"], s["t0"], s["t1"], s["t1"] - s["t0"]))
    return out


if __name__ == "__main__":
    build()
