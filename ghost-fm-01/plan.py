"""Timeline for রাত দুইটার ঘোষণা — ভূত এফএম, part 1/3.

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
PRE = 1.00            # a cold open: the room, already breathing, before the first word
GAP = 0.42            # the breath between beats — cuts may land here too
# the script asks for real silence in two places, so the picture holds its breath there
GAPS = {"b01": 1.00, "b03": 0.60, "b06": 0.70, "b09": 0.80, "b10": 1.60}
SPEED = 1.22          # fallback
# per beat: slow enough to hear every consonant; b05 drops to natural speed
SPEEDS = {k: 1.00 for k in ("b%02d" % i for i in range(1, 11))}
LEAD_IN = 0.10        # a hair of air in front of each line
TAIL_SIL = 1.90       # the script's two seconds of silence before the last line lands
BEEP_GAP = 0.85       # line drops, beep, then black
END_CARD = 4.80
CARD_IN = 0.55        # the hook text comes on this long after the first word

# beat -> [(fraction along the clip, shot id)] — the fraction is a wish; the snap makes it true
SHOT_IDS = {
    "b01": [(0.00, "s01"), (0.22, "s02"), (0.62, "s03")],
    "b02": [(0.00, "s04"), (0.58, "s05")],
    "b03": [(0.00, "s06"), (0.34, "s07"), (0.66, "s08")],
    "b04": [(0.00, "s09"), (0.36, "s10"), (0.70, "s11")],
    "b05": [(0.00, "s12"), (0.54, "s13")],
    "b06": [(0.00, "s14"), (0.40, "s15"), (0.70, "s16")],
    "b07": [(0.00, "s17"), (0.30, "s18"), (0.62, "s19"), (0.84, "s20")],
    "b08": [(0.00, "s21")],
    "b09": [(0.00, "s23"), (0.46, "s24"), (0.78, "s25")],
    "b10": [(0.00, "s26"), (0.40, "s27")],
}

# the beats that carry an on-screen line, and how long it fades in for
# no title cards in part 2: the red countdown does that job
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
        entry = dict(id=beat["id"], beat=beat["beat"], at=start, dur=d, path=path, speed=sp,
                     card=CARDS.get(beat["id"]), stamp=beat.get("stamp"),
                     cam=beat.get("cam"), left=beat.get("left"))
        timeline.append(entry)
        narration.append(dict(id=beat["id"], path=path, at=start, dur=d, speed=sp,
                              who=beat.get("who"), voice=beat.get("voice")))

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
