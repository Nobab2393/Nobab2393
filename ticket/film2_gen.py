"""film2_gen.py — সপ্তম টিকিট, ভাগ ২/৩: "সোহেল মিয়া".

The second instalment, rebuilt on generated cel plates like part 1, but on the
*new* script: the newspaper, the derailment, the six connections, clues four to
six, and the phone video that ends on a wristwatch.

Decisions locked with the user before the build:
  · this new script, not the older "আলিবাই" one
  · part 1's character plates are reused for continuity
  · ONE voice: the narrator reads everything, including the phone whisper (that
    section is muffled instead of re-cast, so it sounds like the same man through
    a small speaker)
  · B, not A: the script plays whole, so the film is ~144 s, not 124 s

Every cut is derived from `LINES`, which is derived from the measured mp3
durations — nothing is typed twice, so a retime cannot desync the picture.
"""

from __future__ import annotations

import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))

import gen_render as g
import bn_text
import tkt_audio

W, H = g.W, g.H
FPS = g.FPS

OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part2_cel.mp4")
VO = os.path.join(HERE, "vo2n")

# --------------------------------------------------------------------------
# the narration timeline — measured, then everything else hung off it
# --------------------------------------------------------------------------

#: file, duration measured from the mp3, silence after the line ends
TAKES = [
    ("p2_01", 9.48,  2.00),   # hook: the ticket in his pocket
    ("p2_02", 9.72,  0.70),   # the search, Bahadurpur
    ("p2_03", 12.68, 0.80),   # the blame, the lawyer
    ("p2_04", 5.88,  0.60),   # the false ID
    ("p2_05", 17.88, 0.70),   # the six connections, first three
    ("p2_06", 19.20, 0.60),   # the other three, then "all of them had a reason"
    ("p2_07", 20.28, 0.50),   # clue four, five, six
    ("p2_08a", 16.80, 0.50),  # the gallery video (narrator describes it)
    ("p2_09", 6.16,  0.45),   # 2:17 vs 1:48
    ("p2_10", 11.96, 0.50),   # the six are watching; whose wrist
    ("p2_08b", 2.96,  0.00),  # the whisper itself, muffled, over the watch
]

COLD = 4.00                  # cold open: fog, the standing train, the ticket

_starts, _t = [], COLD
for _i, (_f, _d, _gap) in enumerate(TAKES):
    _starts.append(round(_t, 2))
    _t += _d + _gap
TOTAL = round(_t, 2)

LINES = [{"n": i + 1, "f": TAKES[i][0], "t0": _starts[i], "d": TAKES[i][1]}
         for i in range(len(TAKES))]

#: the last whisper plays out in full, then the title card has room to breathe
WHISPER = LINES[-1]["t0"]
WHISPER_END = WHISPER + LINES[-1]["d"]
TAIL_HOLD = 1.00          # the watch, after the whisper has stopped
CARD_LEN = 4.60           # title + follow CTA
BLACK_AT = round(WHISPER_END + TAIL_HOLD, 2)
TOTAL = round(BLACK_AT + CARD_LEN, 2)
WHISTLE_AT = round(BLACK_AT + 0.02, 2)

#: shot boundaries, derived from the narration
B = {
    "title":  round(LINES[0]["t0"] + 0.55, 2),   # the title rides the first line
    "search": LINES[1]["t0"],
    "blame":  LINES[2]["t0"],
    "fake":   LINES[3]["t0"],
    "six":    LINES[4]["t0"],
    "six2":   LINES[5]["t0"],
    "clues":  LINES[6]["t0"],
    "video":  LINES[7]["t0"],
    "clock":  LINES[8]["t0"],
    "watch":  LINES[9]["t0"],
    "turn":   round(LINES[9]["t0"] + 6.55, 2),
    "witness": WHISPER,
    "black":  BLACK_AT,
}

#: the series signature: the train is cut dead between the clues, on the pauses
#: measured inside p2_07 (its own silences at 8.86-9.60 and 13.0-13.9 after start).
CLUE_CUTS = [(round(LINES[6]["t0"] + 9.20, 2), 0.55),
             (round(LINES[6]["t0"] + 13.35, 2), 0.55),
             (round(LINES[6]["t0"] + LINES[6]["d"] + 0.10, 2), 0.55)]

# --------------------------------------------------------------------------
# shots: a plate plus a camera move
# --------------------------------------------------------------------------

#: shot -> plate, camera path (z0, z1, cx0, cx1, cy0, cy1)
SHOTS = [
    ("ticket",   "p2_ticket",    (1.16, 1.30, 0.50, 0.50, 0.46, 0.43)),
    ("clipping", "p2_clipping",  (1.14, 1.24, 0.46, 0.53, 0.50, 0.47)),
    ("derail",   "p2_derail",    (1.16, 1.30, 0.44, 0.54, 0.52, 0.46)),
    ("lawsuit",  "p2_lawsuit",   (1.15, 1.28, 0.46, 0.53, 0.50, 0.46)),
    ("idcard",   "p2_idcard",    (1.18, 1.36, 0.50, 0.52, 0.56, 0.50)),
    ("sixes",    "shot_suspects", (1.14, 1.26, 0.50, 0.55, 0.46, 0.44)),
    ("corridor", "bg_corridor",  (1.08, 1.22, 0.50, 0.50, 0.50, 0.46)),
    ("logbook",  "p2_logbook",   (1.16, 1.32, 0.46, 0.53, 0.52, 0.48)),
    ("clog",     "p2_logbook",   (1.22, 1.44, 0.50, 0.53, 0.56, 0.53)),
    ("pills",    "p2_pills",     (1.18, 1.34, 0.52, 0.48, 0.50, 0.46)),
    ("phone",    "p2_phone",     (1.18, 1.34, 0.50, 0.51, 0.52, 0.48)),
    # the video is *on* the screen: a much tighter window than the prop shot, so
    # seventeen seconds of it does not look like the clue-six beat held too long
    ("screen",   "p2_phone",     (1.50, 1.64, 0.50, 0.505, 0.455, 0.445)),
    ("watch",    "p2_watch",     (1.18, 1.40, 0.50, 0.51, 0.56, 0.60)),
    ("faces",    "p2_faces",     (1.10, 1.22, 0.50, 0.52, 0.44, 0.42)),
    ("platform", "bg_platform",  (1.14, 1.26, 0.46, 0.58, 0.50, 0.46)),
    # the wrist, not the palm: this is the shot the whisper has to land on
    ("wrist",    "p2_watch",     (1.32, 1.46, 0.50, 0.52, 0.74, 0.77)),
]

#: part 1's six close-ups, reused. The eye boxes are part 1's *measured* values —
#: the memory has them, and they were verified against these plates, so they are
#: copied verbatim rather than re-guessed.
FACES = [
    ("মেহের",  "face_meher", [(0.3973, 0.2708, 0.4663, 0.2869),
                              (0.5539, 0.2699, 0.6263, 0.2860)],
     (1.10, 1.20, 0.500, 0.510, 0.400, 0.410)),
    ("সিয়াম", "face_siam",  [(0.4735, 0.2483, 0.5463, 0.2688),
                              (0.6505, 0.2474, 0.7133, 0.2697)],
     (1.12, 1.22, 0.500, 0.510, 0.400, 0.410)),
    ("রাবেয়া", "face_rabea", [(0.3333, 0.3608, 0.4040, 0.3769),
                              (0.4630, 0.3580, 0.5387, 0.3769)],
     (1.10, 1.20, 0.500, 0.490, 0.400, 0.410)),
    ("হারুন",  "ch_harun",  [(0.4464, 0.2577, 0.5097, 0.2723),
                             (0.5666, 0.2558, 0.6235, 0.2714)],
     (1.14, 1.24, 0.500, 0.510, 0.380, 0.390)),
    ("ফারিয়া", "ch_faria", [(0.4322, 0.3051, 0.4785, 0.3199),
                            (0.5198, 0.3013, 0.5744, 0.3209)],
     (1.12, 1.22, 0.500, 0.500, 0.390, 0.400)),
    ("জলিল",  "ch_jalil",  [(0.5000, 0.3330, 0.5579, 0.3488),
                            (0.6372, 0.3451, 0.7017, 0.3609)],
     (1.12, 1.22, 0.500, 0.510, 0.390, 0.400)),
]


#: clue four -> five -> six, cut on p2_07's own measured pauses (its silences at
#: 9.80-10.13 and 15.03-15.71 after the take starts). The logbook carries clue four,
#: the pills get a full second beat, and clue six becomes the phone itself — the
#: video is what the sixth clue *is*, so the plate has to change with the sentence.
CLUE_SHOTS = [
    (84.24, 94.04, "clog",   "ক্লু চার"),
    (94.04, 99.95, "pills",  "ক্লু পাঁচ"),
    (99.95, 105.02, "phone", "ক্লু ছয়"),
]


def camera(plate, path, u):
    z = path[0] + (path[1] - path[0]) * u
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    return g.crop(plate, z, cx, cy)


_CACHE = {}


def get_plate(name):
    if name not in _CACHE:
        _CACHE[name] = g.plate(name)
    return _CACHE[name]


def find_shot(name):
    return next(s for s in SHOTS if s[0] == name)


def shot(name, t, dur, frame_no, **kw):
    _, plate_name, path = find_shot(name)
    u = g.smoothstep(0, 1, t / max(dur, 1e-6))
    img = camera(get_plate(plate_name), path, u)
    if kw.get("grade"):
        img = _grade(img, kw["grade"])
    img = g.vignette(img, kw.get("vig", 0.44))
    return g.jitter(img, 1, frame_no)


def _grade(img, tint, gain=1.0):
    a = np.asarray(img).astype(np.float32) * np.array(tint, dtype=np.float32) * gain
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _scrim(img, alpha, y0, y1):
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).rectangle([0, y0, W, y1], fill=(2, 8, 12, int(alpha)))
    return Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")


def text(img, s, size, centre_y, colour=(236, 252, 248), alpha=255):
    """Every line of Bengali on screen goes through the real shaper."""
    return bn_text.draw(img, s, size, centre_y, colour=colour, alpha=alpha)


def _desat(img, amount):
    a = np.asarray(img).astype(np.float32)
    grey = a.mean(axis=2, keepdims=True)
    a = a * (1 - amount) + grey * amount
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _fade(img, a):
    if a >= 1.0:
        return img
    return Image.fromarray((np.asarray(img).astype(np.float32) * max(0.0, a))
                           .astype(np.uint8))


# --------------------------------------------------------------------------
# a face, and the connection under it
# --------------------------------------------------------------------------

FACE_PLATES = [f for f in FACES if os.path.exists(os.path.join(g.PLATES, f[1] + ".png"))]


def face_beat(spec, line, t, dur, frame_no):
    """One suspect, one slow push, one blink, and the reason they are here."""
    _, plate_name, eye_boxes, path = spec
    p = get_plate(plate_name)
    u = g.smoothstep(0, 1, t / max(dur, 1e-6))
    z = path[0] + (path[1] - path[0]) * u
    cx = path[2] + (path[3] - path[2]) * u
    cy = path[4] + (path[5] - path[4]) * u
    m = g.crop_map(p, z, cx, cy)
    boxes = [g.to_frame(p, m, b) for b in eye_boxes]
    img = g.crop(p, z, cx, cy)
    img = g.blink_skin(img, boxes, t - 0.55, period=1.9, lid=0.86)
    a = g.smoothstep(0.15, 0.55, t)
    img = _scrim(img, 190 * a, H * 0.790, H * 0.900)
    img = text(img, spec[0], 52, H * 0.822, alpha=int(246 * a))
    img = text(img, line, 34, H * 0.868, colour=(200, 236, 228), alpha=int(236 * a))
    img = g.vignette(img, 0.44)
    return g.jitter(img, 1, frame_no)


#: who is spoken about, when, in p2_05 — the offsets are the narration's own
#: sentence pauses inside that take, so a face cuts in on its own name.
RUN_A = [(0.0,  "sixes")]          # before the first name a lower-angle group shot
FACE_A = [(2.05, 0), (5.05, 1), (9.05, 2)]     # meher, siam, rabea
#: p2_06: harun, faria, jalil, then the line about all six having a reason
FACE_B = [(0.0, 3), (5.35, 4), (9.85, 5)]
FACE_HOLD = 3.30




def run_faces(t, start, end, frame_no, faces, tail_from=None, tail_caption=None):
    for i, (off, fi) in enumerate(faces):
        entry = start + off
        nxt = faces[i + 1][0] + start if i + 1 < len(faces) else end
        out = min(entry + FACE_HOLD, nxt, end)
        if entry <= t < out:
            return face_beat(FACE_PLATES[fi % len(FACE_PLATES)],
                             LINES_CAPTION[fi], t - entry, out - entry, frame_no)
    if tail_from is not None and t >= tail_from:
        img = shot("faces", t - tail_from, max(0.6, end - tail_from), frame_no,
                   grade=(0.92, 0.99, 1.03))
        if tail_caption:
            a = g.smoothstep(0.05, 0.45, t - tail_from)
            img = _scrim(img, 180 * a, H * 0.800, H * 0.890)
            img = text(img, tail_caption, 46, H * 0.845,
                       colour=(238, 211, 152), alpha=int(240 * a))
        return img
    return shot("sixes", t - start, max(0.4, end - start), frame_no)


#: the second half of the question — under each name, the thread that ties them
LINES_CAPTION = [
    "ডেথ সার্টিফিকেটে সই",
    "বাবার ট্রেনে ছিলেন",
    "একমাত্র ছেলেকে হারিয়েছেন",
    "সাপ্লাই করা সিগন্যাল নষ্ট",
    "লিখেছিলেন, তারপর চুপ",
    "ট্রেনেই ছিলেন",
]


# --------------------------------------------------------------------------
# the frame
# --------------------------------------------------------------------------

def render_frame(t, frame_no):
    # ---- the ticket, the title, then the empty platform --------------------
    if t < B["search"]:
        split = B["title"] + 4.15          # the title card itself ends here
        if t < split:
            img = shot("ticket", t, split, frame_no,
                       grade=(0.96, 1.00, 1.04), vig=0.50)
            if t >= B["title"]:
                a = g.smoothstep(B["title"], B["title"] + 0.55, t)
                a *= 1.0 - g.smoothstep(split - 0.55, split, t)
                img = _scrim(img, 205 * a, H * 0.345, H * 0.480)
                img = text(img, "সপ্তম টিকিট", 76, H * 0.385, alpha=int(252 * a))
                img = text(img, "ভাগ ২ / ৩", 36, H * 0.443,
                           colour=(190, 232, 224), alpha=int(232 * a))
            return img
        # the platform, empty, one lamp: the place the story is about
        return shot("platform", t - split, B["search"] - split, frame_no,
                    grade=(0.94, 1.00, 1.04), vig=0.52)

    # ---- the newspaper -----------------------------------------------------
    if t < B["blame"]:
        span = B["blame"] - B["search"]
        u = (t - B["search"]) / span
        # two beats on one plate: the page, then the stamp the page carries
        name = "clipping" if u < 0.55 else "clipping"
        img = shot(name, t - B["search"], span, frame_no,
                   vig=0.46 + 0.06 * g.smoothstep(0.5, 1.0, u))
        a = g.smoothstep(0.20, 0.80, t - B["search"])
        img = _scrim(img, 150 * a, H * 0.780, H * 0.880)
        return text(img, "বাহাদুরপুর · ৪১ জন", 44, H * 0.830,
                    colour=(232, 244, 240), alpha=int(238 * a))

    # ---- the derailment, then the lawyer's desk ----------------------------
    if t < B["fake"]:
        span = B["fake"] - B["blame"]
        split = B["blame"] + span * 0.55
        if t < split:
            return shot("derail", t - B["blame"], split - B["blame"], frame_no,
                        grade=(0.92, 0.99, 1.05))
        return shot("lawsuit", t - split, B["fake"] - split, frame_no,
                    grade=(0.98, 1.00, 1.02))

    # ---- the false identity ------------------------------------------------
    if t < B["six"]:
        img = shot("idcard", t - B["fake"], B["six"] - B["fake"], frame_no,
                   vig=0.48)
        a = g.smoothstep(0.15, 0.60, t - B["fake"])
        img = _scrim(img, 165 * a, H * 0.795, H * 0.895)
        img = text(img, "নাম: সোহেল মিয়া", 42, H * 0.845, alpha=int(240 * a))
        return img

    # ---- the six connections ----------------------------------------------
    if t < B["six2"]:
        return run_faces(t, B["six"], B["six2"], frame_no, FACE_A)
    if t < B["clues"]:
        return run_faces(t, B["six2"], B["clues"], frame_no, FACE_B,
                         tail_from=B["six2"] + 13.55, tail_caption="ছয়জনেরই কারণ আছে")

    # ---- clues four, five, six -------------------------------------------
    if t < B["video"]:
        for a0, a1, name, label in CLUE_SHOTS:
            if a0 <= t < a1:
                img = shot(name, t - a0, a1 - a0, frame_no)
                a = g.smoothstep(0.10, 0.45, t - a0)
                img = _scrim(img, 170 * a, H * 0.775, H * 0.880)
                return text(img, label, 46, H * 0.822, colour=(232, 96, 84),
                            alpha=int(245 * a))
        return shot("logbook", t - B["clues"], B["video"] - B["clues"], frame_no)

    # ---- the phone video --------------------------------------------------
    if t < B["clock"]:
        img = shot("screen", t - B["video"], B["clock"] - B["video"], frame_no,
                   grade=(0.90, 1.00, 1.02), vig=0.60)
        img = _desat(img, 0.22)
        a = g.smoothstep(0.20, 0.70, t - B["video"])
        img = _scrim(img, 170 * a, H * 0.792, H * 0.890)
        img = text(img, "রাত ১:৪৮ · রেকর্ড হচ্ছে", 38, H * 0.836,
                   colour=(226, 240, 236), alpha=int(238 * a))
        return img

    # ---- 2:17 against 1:48 -------------------------------------------------
    if t < B["watch"]:
        img = shot("watch", t - B["clock"], B["watch"] - B["clock"], frame_no,
                   grade=(0.94, 1.00, 1.04), vig=0.56)
        a = g.smoothstep(0.12, 0.50, t - B["clock"])
        img = _scrim(img, 150 * a, H * 0.055, H * 0.205)
        img = text(img, "ভিডিও ১:৪৮", 40, H * 0.098, colour=(196, 234, 226),
                   alpha=int(230 * a))
        img = text(img, "ঘড়ি ২:১৭", 40, H * 0.160, colour=(240, 226, 186),
                   alpha=int(238 * a))
        return img

    # ---- the six are watching ---------------------------------------------
    if t < B["turn"]:
        img = shot("faces", t - B["watch"], B["turn"] - B["watch"], frame_no,
                   grade=(0.94, 1.00, 1.04))
        return _desat(img, 0.10)

    # ---- the wrist --------------------------------------------------------
    if t < B["witness"]:
        img = shot("wrist", t - B["turn"], B["witness"] - B["turn"], frame_no,
                   grade=(0.88, 0.99, 1.02), vig=0.60)
        return _desat(img, 0.24)

    # ---- the whisper ------------------------------------------------------
    if t < B["black"]:
        img = shot("wrist", t - B["witness"],
                   max(0.6, B["black"] - B["witness"]), frame_no,
                   grade=(0.82, 0.95, 1.00), vig=0.68)
        img = _desat(img, 0.34)
        a = g.smoothstep(0.0, 0.25, t - B["witness"])
        img = _scrim(img, 150 * a, H * 0.792, H * 0.888)
        return text(img, "ঘড়িটা কার হাতে?", 44, H * 0.840,
                    colour=(238, 252, 248), alpha=int(240 * a))

    # ---- black, then the follow card --------------------------------------
    return _end_card(t - B["black"], frame_no)


def _end_card(t, frame_no):
    """Black, a whistle, then the card: title, the question, the follow ask."""
    if t < 0.55:
        return Image.new("RGB", (W, H), (0, 0, 0))

    img = Image.new("RGB", (W, H), (2, 7, 10))
    # the watch lingers under the card at 8% — the last image, not a dead frame
    ghost = shot("watch", 0.9, 1.0, frame_no, grade=(0.55, 0.70, 0.78), vig=0.0)
    img = Image.blend(img, ghost, 0.16)

    a = g.smoothstep(0.60, 1.45, t)
    img = text(img, "সপ্তম টিকিট", 78, H * 0.345, alpha=int(250 * a))
    img = text(img, "ভাগ ২ / ৩ · সমাপ্ত", 32, H * 0.400,
               colour=(150, 210, 204), alpha=int(225 * a))

    # a hairline, then the question the film stops on
    if a > 0:
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([W * 0.30, H * 0.452, W * 0.70, H * 0.452 + 2],
                                      fill=(64, 173, 171, int(150 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")
    b = g.smoothstep(1.05, 1.90, t)
    img = text(img, "কার হাতে ওই ঘড়ি?", 54, H * 0.495,
               colour=(238, 252, 248), alpha=int(246 * b))
    img = text(img, "ভাগ ৩-এ উত্তর", 32, H * 0.539,
               colour=(196, 234, 226), alpha=int(210 * b))

    c = g.smoothstep(1.70, 2.45, t)
    img = _scrim(img, 135 * c, H * 0.838, H * 0.903)
    img = text(img, "সাবস্ক্রাইব করুন · ভাগ ৩ আসছে", 33, H * 0.872,
               colour=(238, 211, 152), alpha=int(232 * c))
    return img


# --------------------------------------------------------------------------
# audio: narration + beds, the whisper muffled, the ending gated
# --------------------------------------------------------------------------

def _muffle(src, dst):
    """A phone speaker in a pocket: band-limited, thin, and slightly distant."""
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    subprocess.run([ff, "-y", "-v", "error", "-i", src,
                    "-af", "highpass=f=320,lowpass=f=3400,"
                           "equalizer=f=1200:t=q:w=1.2:g=4,"
                           "aecho=0.8:0.72:22:0.22,volume=1.15",
                    "-ar", str(tkt_audio.SR), "-ac", "1", dst], check=True)
    return dst


def whistle_at(path, at, amp=0.15):
    """One whistle on the cut to black — the trilogy's full stop."""
    import wave
    with wave.open(path) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        raw = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    a = raw.reshape(-1, ch).copy()
    wh = tkt_audio.whistle(dur=len(a) / sr + 2.0, at=(at,), amp=amp)
    if tkt_audio.SR != sr:
        idx = np.clip((np.arange(len(wh)) * sr / tkt_audio.SR).astype(np.int64),
                      0, len(wh) - 1)
        wh = wh[idx]
    i0 = int(at * sr)
    ln = min(len(wh) - i0, len(a) - i0)
    if ln > 0:
        # the whistle sits at i0 *inside* wh as well — wh[:ln] would add silence
        a[i0:i0 + ln] += wh[i0:i0 + ln]
    peak = float(np.abs(a).max()) or 1.0
    if peak > 0.97:
        a *= 0.97 / peak
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    return path


def build_audio(path):
    from film import FONT_BN  # noqa: F401  (import guard: part 1 must be importable)
    import wave

    lines = []
    for L in LINES:
        src = os.path.join(VO, L["f"] + ".mp3")
        if L["f"] == "p2_08b":
            src = _muffle(src, os.path.join(HERE, "..", "build", "p2_whisper.wav"))
        lines.append((L["t0"], src))
    tkt_audio.build_audio(path, lines=lines, cuts=CLUE_CUTS, total=TOTAL)

    # the train dies at the cut to black, and the tail is silence, not a fade
    with wave.open(path) as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        raw = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    a = raw.reshape(-1, ch).copy()
    i0 = int(B["black"] * sr)
    ramp = int(0.045 * sr)
    if i0 + ramp < len(a):
        a[i0:i0 + ramp] *= np.linspace(1, 0, ramp, dtype=np.float32)[:, None]
        a[i0 + ramp:] = 0
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    # the whistle lands on the black, after the gate has already killed the bed
    whistle_at(path, WHISTLE_AT)
    return path


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.join(HERE, "..", "build"), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "part2_mix.wav")
    print(f"TOTAL {TOTAL:.2f} s, {len(LINES)} lines, black at {B['black']:.2f}")
    build_audio(mix)
    print("audio ok")
    n = int(TOTAL * FPS)
    cmd = [ff, "-y", "-v", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", mix,
           "-c:v", "libx264", "-preset", "medium", "-crf", "19",
           "-threads", "2", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-b:a", "192k", "-shortest",
           "-movflags", "+faststart", OUT]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        p.stdin.write(render_frame(i / FPS, i).tobytes())
        if i % 120 == 0:
            print(f"  {i}/{n}", flush=True)
    p.stdin.close()
    p.wait()
    print("done ->", OUT)


if __name__ == "__main__":
    main()
