"""build_srt.py — Devanagari captions timed to the recorded takes.

Captions are split on real punctuation, then each chunk gets a slice of the take's
measured speech window proportional to its character count. Proportional-by-character
is crude, but Devanagari is close to syllable-timed here and the alternative — forced
alignment — needs a model this sandbox does not have.

Output: sheru_ep10_draftA.srt  (scenes 1-5, matches sheru_ep10_draftA.mp3 exactly)
"""

from __future__ import annotations

import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio_ffmpeg  # noqa: E402
import sheru_audio as A  # noqa: E402
from build_vo import DRAFT_A, OUT, V  # noqa: E402

# speaker, text — chunked where a human would let the caption breathe
LINES = {
    "v01_s1_beta.mp3": ("बेटा", ["पापा…", "मेरा वीडियो वायरल नहीं हुआ।", "तीन व्यूज़।", "आप… मम्मी…", "और एक गलती से।"]),
    "v02_s1_sheru.mp3": ("शेरू भाई", ["तीन?", "कौन तीन?", "…वो गलती वाला जीनियस है।"]),
    "v03_s2_beta.mp3": ("बेटा", ["मुझे पूरा इंटरनेट चाहिए, पापा।", "पूरा!"]),
    "v04_s2_sheru.mp3": ("शेरू भाई", ["बस?", "मुझे लगा कुछ महंगा मांगेगा।"]),
    "v05_s3_lomdi.mp3": ("लोमड़ी भाई", ["सर, पूरा इंटरनेट अवेलेबल है।", "फाइबर, सैटेलाइट, सब।", "बस…",
                                          "अरबो, खरबो, तरबो,", "तड़प-तड़प के मरन", "ट्रिलियन डॉलर!"]),
    "v06_s3_sheru.mp3": ("शेरू भाई", ["इतने पैसे तो मैं सुबह नाश्ते में खर्च कर देता हूँ।", "वाई-फ़ाई का पासवर्ड क्या है?"]),
    "v07_s4_lomdi.mp3": ("लोमड़ी भाई", ["प-पासवर्ड?", "सर… पासवर्ड तो मैं ही हूँ।", "शेरू, एक, दो, तीन।"]),
    "v08_s4_sheru.mp3": ("शेरू भाई", ["गेस कर लिया था।"]),
    "v09_s5_sheru.mp3": ("शेरू भाई", ["बेटा, ये देखो।", "असली पावर।"]),
}


def speech_window(path):
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    r = subprocess.run([ff, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1",
                        "-ar", str(A.SR), "-"], capture_output=True, check=True)
    import numpy as np
    x = np.frombuffer(r.stdout, dtype=np.int16).astype(np.float32) / 32768
    pk = float(abs(x).max()) or 1.0
    idx = np.nonzero(abs(x) > pk * 0.02)[0]
    if not len(idx):
        return 0.0, len(x) / A.SR
    return idx[0] / A.SR, idx[-1] / A.SR


def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = int(t % 60); ms = int(round((t - int(t)) * 1000))
    if ms == 1000:
        s, ms = s + 1, 0
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main():
    cues, n = [], 1
    for t0, name in DRAFT_A:
        if name not in LINES:
            continue
        who, chunks = LINES[name]
        a, b = speech_window(os.path.join(V, name))
        start, span = t0 + a, max(0.4, b - a)
        total_chars = sum(len(c) for c in chunks) or 1
        cur = start
        for c in chunks:
            d = span * len(c) / total_chars
            d = max(0.55, d)
            cues.append((cur, min(start + span + 0.15, cur + d), who, c))
            cur += d
    lines = []
    for i, (a, b, who, text) in enumerate(cues, 1):
        if b - a < 0.2:
            b = a + 0.2
        lines += [str(i), f"{ts(a)} --> {ts(b)}", text, ""]
    p = os.path.join(OUT, "sheru_ep10_draftA.srt")
    with open(p, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"{len(cues)} cues -> {p}")


if __name__ == "__main__":
    main()
