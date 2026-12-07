"""build_vo.py — assemble the timed Hindi draft for Sheru Bhai ep 10.

Two artefacts:

  sheru_ep10_draftA.mp3  scenes 1-5, 53 s. It ends on the lever pull, which is a
                         real ending in this script: the music drops, the city dies,
                         nothing follows. That is the best three seconds in the film,
                         so the draft is allowed to stop there.

  sheru_signoff_test.mp3 the brand line on its own, so the delivery can be judged
                         before it is buried under nine other voices.

Timings are hand-placed, not machine-fitted: a gap in this series is a comic beat,
and a fitter that closes gaps to save time is a fitter that kills the joke.
"""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sheru_audio as A  # noqa: E402

V = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vo")
OUT = os.path.dirname(os.path.abspath(__file__))

# speech lengths measured from the takes: 7.36 3.30 2.99 2.48 12.23 5.21 7.03 1.00 3.15
DRAFT_A = [
    (0.60, "v01_s1_beta.mp3"),     # teen views, about to cry
    (8.40, "v02_s1_sheru.mp3"),    # "kaun teen?" ... "woh galti wala genius hai"
    (12.30, "v03_s2_beta.mp3"),    # "mujhe poora internet chahiye"
    (15.40, "v04_s2_sheru.mp3"),   # "bas? kuch mehnga maangega"
    (18.40, "v05_s3_lomdi.mp3"),   # fibre, satellite... trillion dollar
    (31.20, "v06_s3_sheru.mp3"),   # nashte mein kharch / wi-fi password
    (37.20, "v07_s4_lomdi.mp3"),   # "password toh main hi hoon"
    (44.40, "v08_s4_sheru.mp3"),   # "guess kar liya tha"
    (47.00, "v09_s5_sheru.mp3"),   # "asli power" -> lever
]

TOTAL_A = 53.20
DROP_A = [(50.20, 53.20)]          # the lever pull: bed gated dead, and it stays dead

SIGNOFF = [(0.50, "v10_s10_sheru.mp3")]
TOTAL_S = 7.40


def main():
    a = A.build(os.path.join(OUT, "sheru_ep10_draftA.mp3"), TOTAL_A,
                [(t, os.path.join(V, f)) for t, f in DRAFT_A],
                dropouts=DROP_A, bed_gain=0.50, voice_gain=1.05, fade_out=0.0)
    b = A.build(os.path.join(OUT, "sheru_signoff_test.mp3"), TOTAL_S,
                [(t, os.path.join(V, f)) for t, f in SIGNOFF],
                bed_gain=0.40, voice_gain=1.05)
    print(f"draftA {a:.2f}s  signoff {b:.2f}s")


if __name__ == "__main__":
    main()
