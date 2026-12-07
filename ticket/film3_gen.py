"""film3_gen.py — সপ্তম টিকিট, ভাগ ৩/৩: "সময়".

The last instalment. The script is the user's, played whole; the cast is part 1
and part 2's plates, with eight new plates for the shots only part 3 needs (the
six wrists, the sleeve coming up, the door latch with its fishing line, the spool,
the handcuffs and the pen drive, the officer on the floor, the cabin at dawn, and
the train walking away into the mist).

Locked with the user before the build:
  · ONE voice for everything — the narrator reads Sohel's confession and Rabea's
    line too, in their own tone. The series keeps one narrator.
  · part 1-2 plates for the people, new plates for the new shots
  · the whole script, nothing cut (~2:23, not 2:00)
  · ending: whistle, black, a card WITHOUT a follow CTA

As in part 2, the timeline is derived, never typed twice: `TAKES` carries the
measured mp3 lengths, and every cut hangs off `LINES`, so a retime cannot desync.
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

OUT = os.path.join(HERE, "..", "output", "saptam_ticket_part3_cel.mp4")
VO = os.path.join(HERE, "vo3n")

# --------------------------------------------------------------------------
# the narration timeline
# --------------------------------------------------------------------------

#: file, measured mp3 length, silence kept after the line
TAKES = [
    ("p3_01",  8.60, 1.70),   # hook: nobody turned the watch back
    ("p3_02", 15.20, 0.70),   # 2:17 is the derailment; a man who leaves a time
    ("p3_03",  9.36, 0.70),   # six wrists, five watches, one hidden
    ("p3_04", 32.48, 0.80),   # the latch, the thread, the ticket, the pills
    ("p3_07", 15.72, 0.70),   # Jalil's confession
    ("p3_08",  4.16, 0.90),   # Rabea: I hid my boy for five years
    ("p3_09",  8.56, 0.70),   # Jalil is Sohel Mia
    ("p3_10", 18.00, 0.70),   # the pen drive, and why he stopped running
    ("p3_11", 11.32, 0.60),   # what the pen drive holds
    ("p3_13",  5.64, 0.60),   # the train moves; only five years late
]

COLD = 3.20
_starts, _t = [], COLD
for _f, _d, _gap in TAKES:
    _starts.append(round(_t, 2))
    _t += _d + _gap
LINES = [{"n": i + 1, "f": TAKES[i][0], "t0": _starts[i], "d": TAKES[i][1]}
         for i in range(len(TAKES))]

CARD = 5.40                       # the closing card
TOTAL = round(_t + CARD, 2)
BLACK_AT = round(_t - 0.35, 2)    # the cut to black: end of the last line's tail
WHISTLE_AT = round(BLACK_AT + 0.02, 2)

#: shot boundaries, all derived from the narration
B = {
    "hook":    COLD,
    "title":   round(LINES[0]["t0"] + 1.35, 2),
    "two17":   LINES[1]["t0"],
    "wrists":  LINES[2]["t0"],
    "latch":   LINES[3]["t0"],
    "confess": LINES[4]["t0"],
    "rabea":   LINES[5]["t0"],
    "sohel":   LINES[6]["t0"],
    "cuffs":   LINES[7]["t0"],
    "drive":   LINES[8]["t0"],
    "move":    LINES[9]["t0"],
    "black":   BLACK_AT,
}

#: the signature: the train is cut dead at each clue beat, on real pauses
#: measured inside the takes (p3_04 at 18.54-19.38 and 23.90-24.84, p3_07 at
#: 9.46-10.36). `gate_on_silence` then snaps each one to a different pause.
CLUE_CUTS = [
    (round(LINES[3]["t0"] + 19.00, 2), 0.55),   # after the latch is explained
    (round(LINES[3]["t0"] + 24.40, 2), 0.55),   # after the ticket is explained
    (round(LINES[4]["t0"] + 9.90, 2), 0.55),    # after "আমি মেরেছি"
]

# --------------------------------------------------------------------------
# shots
# --------------------------------------------------------------------------

#: shot -> plate, camera path (z0, z1, cx0, cx1, cy0, cy1)
SHOTS = [
    # the hook is part 1's own image: the watch, cracked, stopped
    ("watchnail", "p2_watch",     (1.30, 1.52, 0.500, 0.520, 0.735, 0.760)),
    ("wrists",    "p3_wrists",    (1.16, 1.30, 0.480, 0.540, 0.480, 0.520)),
    ("sleeve",    "p3_sleeve",    (1.18, 1.36, 0.500, 0.530, 0.560, 0.520)),
    ("latch",     "p3_latch",     (1.20, 1.38, 0.500, 0.530, 0.470, 0.520)),
    ("reel",      "p3_reel",      (1.18, 1.34, 0.500, 0.520, 0.500, 0.470)),
    ("scan",      "shot_scan",    (1.20, 1.32, 0.500, 0.520, 0.500, 0.470)),
    ("pills",     "p2_pills",     (1.18, 1.34, 0.520, 0.490, 0.500, 0.460)),
    ("handcuff",  "p3_handcuff",  (1.18, 1.36, 0.500, 0.520, 0.560, 0.520)),
    ("drive",     "p3_abdomen",   (1.16, 1.30, 0.500, 0.520, 0.520, 0.480)),
    ("dawn",      "p3_cabin_dawn",(1.16, 1.32, 0.520, 0.480, 0.500, 0.460)),
    ("away",      "p3_train_away",(1.14, 1.30, 0.500, 0.520, 0.520, 0.470)),
    ("mirror",    "shot_mirror",  (1.12, 1.24, 0.500, 0.510, 0.480, 0.450)),
    ("corridor",  "bg_corridor",  (1.10, 1.22, 0.500, 0.520, 0.500, 0.460)),
    ("derail",    "p2_derail",    (1.16, 1.30, 0.470, 0.530, 0.520, 0.470)),
    ("faces",     "p2_faces",     (1.10, 1.24, 0.500, 0.520, 0.440, 0.420)),
]

#: part 1-2's six close-ups, with the eye boxes measured for *those* plates.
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
FACE_PLATES = [f for f in FACES if os.path.exists(os.path.join(g.PLATES, f[1] + ".png"))]

FACES_BY_NAME = {f[0]: f for f in FACES}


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


def shot(name, t, dur, frame_no, **kw):
    _, plate_name, path = next(s for s in SHOTS if s[0] == name)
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
    return bn_text.draw(img, s, size, centre_y, colour=colour, alpha=alpha)


def _desat(img, amount):
    a = np.asarray(img).astype(np.float32)
    grey = a.mean(axis=2, keepdims=True)
    return Image.fromarray(np.clip(a * (1 - amount) + grey * amount, 0, 255).astype(np.uint8))


def _blurred(img, r):
    return img.filter(ImageFilter.GaussianBlur(r))


# --------------------------------------------------------------------------
# people: a face beat, and a caption that carries the line
# --------------------------------------------------------------------------

def face_beat(spec, line, t, dur, frame_no):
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
    if line:
        img = _scrim(img, 190 * a, H * 0.790, H * 0.900)
        img = text(img, spec[0], 52, H * 0.822, alpha=int(246 * a))
        img = text(img, line, 34, H * 0.868, colour=(200, 236, 228), alpha=int(236 * a))
    img = g.vignette(img, 0.44)
    return g.jitter(img, 1, frame_no)


def face(name, t, dur, frame_no, line=""):
    return face_beat(FACES_BY_NAME[name], line, t, dur, frame_no)


# --------------------------------------------------------------------------
# the frame
# --------------------------------------------------------------------------

def render_frame(t, frame_no):
    # ---- hook: the watch, and the title -----------------------------------
    if t < B["two17"]:
        img = shot("watchnail", t, B["two17"], frame_no,
                   grade=(0.94, 0.99, 1.04), vig=0.62)
        # the freeze-frame is a freeze: grain only, no camera drift under the line
        if t >= B["title"]:
            a = g.smoothstep(B["title"], B["title"] + 0.60, t)
            a *= 1.0 - g.smoothstep(B["two17"] - 0.80, B["two17"], t)
            img = _scrim(img, 205 * a, H * 0.330, H * 0.480)
            img = text(img, "সপ্তম টিকিট", 74, H * 0.372, alpha=int(252 * a))
            img = text(img, "ভাগ ৩ / ৩ · সময়", 34, H * 0.430,
                       colour=(190, 232, 224), alpha=int(232 * a))
        # the script's own super: ভৈরব স্টেশন, ভোর ৪:০০
        b = g.smoothstep(0.30, 1.00, t)
        img = _scrim(img, 130 * b, H * 0.905, H * 0.962)
        img = text(img, "ভৈরব স্টেশন, ভোর ৪:০০", 29, H * 0.934,
                   colour=(212, 244, 236), alpha=int(228 * b))
        return img

    # ---- 2:17 is the derailment -------------------------------------------
    if t < B["wrists"]:
        span = B["wrists"] - B["two17"]
        u = (t - B["two17"]) / max(span, 1e-6)
        # three beats, not one long hold on a watch: the glass, the crash, the glass
        if u < 0.40:
            z = 1.46 + 0.10 * (u / 0.40)
            img = camera(get_plate("p2_watch"), (z, z, 0.505, 0.520, 0.745, 0.752), 1.0)
            img = g.vignette(img, 0.70)
        elif u < 0.70:
            k = (u - 0.40) / 0.30
            img = shot("derail", k * 3.4, 3.4, frame_no,
                       grade=(0.88, 0.96, 1.05), vig=0.56)
        else:
            z = 1.44 + 0.12 * ((u - 0.70) / 0.30)
            img = camera(get_plate("p2_watch"), (z, z, 0.518, 0.505, 0.748, 0.744), 1.0)
            img = g.vignette(img, 0.72)
        # the supers sit ON the dial, not on the open palm: the palm is blank
        # value, the dial is quiet and dark, so the numbers read without a box
        if u < 0.40 or u >= 0.70:
            a1 = g.smoothstep(0.15, 0.85, t - B["two17"])
            # a soft oval of shadow behind the burn: the palm is mid-value and the
            # numeral alone disappears into it
            lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
            ImageDraw.Draw(lay).ellipse([W * 0.24, H * 0.408, W * 0.76, H * 0.500],
                                        fill=(2, 9, 13, int(120 * a1)))
            lay = lay.filter(ImageFilter.GaussianBlur(46))
            img = Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")
            img = text(img, "২:১৭", 76, H * 0.455, colour=(246, 251, 249),
                       alpha=int(242 * a1))
            img = _scrim(img, 120 * g.smoothstep(0.6, 1.3, t - B["two17"]),
                         H * 0.905, H * 0.960)
            img = text(img, "বাহাদুরপুর, পাঁচ বছর আগে", 27, H * 0.933,
                       colour=(206, 238, 232),
                       alpha=int(222 * g.smoothstep(0.6, 1.3, t - B["two17"])))
        return g.jitter(img, 1, frame_no)

    # ---- six wrists -------------------------------------------------------
    if t < B["latch"]:
        span = B["latch"] - B["wrists"]
        u = (t - B["wrists"]) / max(span, 1e-6)
        # five ticking watches, then the sleeve: the shot list changes with the line
        if u < 0.62:
            img = shot("wrists", t - B["wrists"], span * 0.62, frame_no,
                       grade=(0.93, 0.99, 1.04))
            return img
        img = shot("sleeve", t - B["wrists"] - span * 0.62, span * 0.38, frame_no,
                   grade=(0.90, 0.98, 1.03), vig=0.52)
        a = g.smoothstep(0.2, 0.6, u - 0.62)
        img = _scrim(img, 175 * a, H * 0.800, H * 0.895)
        return text(img, "অ্যাটেনডেন্ট জলিল", 44, H * 0.847,
                    colour=(238, 211, 152), alpha=int(238 * a))

    # ---- the latch, the thread, the ticket, the pills ---------------------
    if t < B["confess"]:
        base = B["latch"]
        for a0, a1, name, label in LATCH_SHOTS:
            if a0 <= t < a1:
                img = shot(name, t - a0, a1 - a0, frame_no,
                           grade=(0.94, 1.00, 1.03))
                if label:
                    a = g.smoothstep(0.10, 0.45, t - a0)
                    img = _scrim(img, 160 * a, H * 0.815, H * 0.895)
                    img = text(img, label, 36, H * 0.855,
                               colour=(206, 240, 232), alpha=int(232 * a))
                return img
        return shot("latch", t - base, B["confess"] - base, frame_no)

    # ---- the confession ---------------------------------------------------
    if t < B["rabea"]:
        span = B["rabea"] - B["confess"]
        u = (t - B["confess"]) / max(span, 1e-6)
        # Jalil says it plainly; the sleeve comes all the way up
        if u < 0.55:
            return face("জলিল", t - B["confess"], span * 0.55, frame_no,
                        line="অ্যাটেনডেন্ট জলিল")
        return shot("sleeve", t - B["confess"] - span * 0.55, span * 0.45, frame_no,
                    grade=(0.88, 0.97, 1.02), vig=0.58)

    # ---- Rabea stands ------------------------------------------------------
    if t < B["sohel"]:
        a = g.smoothstep(0.10, 0.60, t - B["rabea"])
        img = face("রাবেয়া", t - B["rabea"], B["sohel"] - B["rabea"], frame_no)
        img = _scrim(img, 150 * a, H * 0.055, H * 0.170)
        img = text(img, "রাবেয়া", 34, H * 0.112, colour=(238, 211, 152),
                   alpha=int(226 * a))
        return img

    # ---- Jalil is Sohel Mia ------------------------------------------------
    if t < B["cuffs"]:
        return face("জলিল", t - B["sohel"], B["cuffs"] - B["sohel"], frame_no,
                    line="সোহেল মিয়া")

    # ---- the cuffs and the pen drive --------------------------------------
    if t < B["drive"]:
        span = B["drive"] - B["cuffs"]
        u = (t - B["cuffs"]) / max(span, 1e-6)
        if u < 0.62:
            return shot("handcuff", t - B["cuffs"], span * 0.62, frame_no,
                        grade=(0.92, 0.99, 1.03), vig=0.55)
        return shot("drive", t - B["cuffs"] - span * 0.62, span * 0.38, frame_no,
                    grade=(0.90, 0.98, 1.02), vig=0.58)

    # ---- the pen drive, and what it holds ---------------------------------
    if t < B["move"]:
        span = B["move"] - B["drive"]
        u = (t - B["drive"]) / max(span, 1e-6)
        # stay on the man on the floor: "একচল্লিশটা মৃত্যুর হিসাব" is the line that
        # needs his face under it, not an empty corridor
        if u < 0.55:
            return shot("drive", t - B["drive"], span * 0.55, frame_no,
                        grade=(0.90, 0.98, 1.02), vig=0.56)
        img = shot("corridor", t - B["drive"] - span * 0.55, span * 0.45,
                   frame_no, grade=(0.88, 0.97, 1.02), vig=0.54)
        return img

    # ---- the train moves ---------------------------------------------------
    if t < B["black"]:
        span = B["black"] - B["move"]
        u = (t - B["move"]) / max(span, 1e-6)
        # the cabin at first light, then the last carriage walking into the mist
        if u < 0.62:
            return shot("dawn", t - B["move"], span * 0.62, frame_no,
                        grade=(0.98, 1.02, 1.04), vig=0.42)
        img = shot("away", t - B["move"] - span * 0.62, span * 0.38, frame_no,
                   grade=(0.98, 1.02, 1.05), vig=0.40)
        return img

    # ---- black, then the card ---------------------------------------------
    return _end_card(t - B["black"], frame_no)


#: inside p3_04 the narrator walks through four objects. The boundaries sit on the
#: take's own measured pauses so the plate changes on the sentence, not on a guess.
LATCH_SHOTS = [
    (0.00, 7.60, "latch", ""),
    (7.60, 12.30, "latch", "ছিটকিনি"),
    (12.30, 23.10, "scan", "স্ক্যানার লগ"),
    (23.10, 23.90, "reel", "মাছ ধরার সুতো"),
    (23.90, 32.48, "pills", "মেহেরের স্ট্যাম্প"),
]
#: rebase them onto the clue line
LATCH_SHOTS = [(round(LINES[3]["t0"] + a, 2), round(LINES[3]["t0"] + b, 2), n, l)
               for a, b, n, l in LATCH_SHOTS]


def _end_card(t, frame_no):
    """Whistle, black, then the card — no follow CTA, by the user's choice."""
    if t < 0.60:
        return Image.new("RGB", (W, H), (0, 0, 0))

    img = Image.new("RGB", (W, H), (2, 7, 10))
    # the last image lingers at 14%, so the card is not a dead frame
    ghost = shot("away", 0.9, 1.0, frame_no, grade=(0.55, 0.70, 0.78), vig=0.0)
    img = Image.blend(img, ghost, 0.14)

    a = g.smoothstep(0.65, 1.55, t)
    img = text(img, "সময় থেমে থাকলেও", 50, H * 0.350, alpha=int(248 * a))
    img = text(img, "সত্য থামে না।", 50, H * 0.404, alpha=int(248 * a))

    # a hairline, then the series' full stop
    if a > 0:
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([W * 0.32, H * 0.462, W * 0.68, H * 0.462 + 2],
                                      fill=(64, 173, 171, int(150 * a)))
        img = Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")

    b = g.smoothstep(1.15, 2.05, t)
    img = text(img, "সিরিজ শেষ", 42, H * 0.512, colour=(150, 210, 204),
               alpha=int(230 * b))
    b = g.smoothstep(1.70, 2.60, t)
    img = text(img, "সপ্তম টিকিট", 40, H * 0.860, colour=(238, 211, 152),
               alpha=int(210 * b))
    return img


# --------------------------------------------------------------------------
# audio
# --------------------------------------------------------------------------

def whistle_at(path, at, amp=0.15):
    """One whistle on the cut to black. `wh` is indexed from zero, so the slice
    must start at at*sr inside it — the part-2 bug, kept fixed here."""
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
        a[i0:i0 + ln] += wh[i0:i0 + ln]
    peak = float(np.abs(a).max()) or 1.0
    if peak > 0.97:
        a *= 0.97 / peak
    with wave.open(path, "wb") as w:
        w.setnchannels(ch); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
    return path


def build_audio(path):
    import wave
    lines = [(L["t0"], os.path.join(VO, L["f"] + ".mp3")) for L in LINES]
    tkt_audio.build_audio(path, lines=lines, cuts=CLUE_CUTS, total=TOTAL)

    # the train dies on the cut to black; the tail is silence, not a fade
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
    whistle_at(path, WHISTLE_AT)
    return path


def main():
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    os.makedirs(os.path.join(HERE, "..", "build"), exist_ok=True)
    mix = os.path.join(HERE, "..", "build", "part3_mix.wav")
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
