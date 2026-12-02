"""script_ep1.py — the timed text of শেষ শ্রোতা, পর্ব ১.

Scope for this pass: one complete act, cut where the narration that has actually been
recorded runs out. That is a decision, not a compromise — a 69 s film that ends on a
cliffhanger is releasable; a 146 s film with twelve unrecorded lines is a hole.

The act ends on "আজ তিনজনই সাফল্যের চূড়ায়", and then the three of them appear in silence,
one freeze-frame at a time, each stamped with a red cross. No voice over the pictures.
The silence is the introduction.
"""

from __future__ import annotations

# (id, beat, start_seconds, caption, take)
LINES = [
    # ---- B1 · the hook · 0:00
    ("n01", "b1", 0.55, "আজ রাত বারোটায়… তিনজন মানুষ নিজের অপরাধ স্বীকার করবে।", "n01_b1.mp3"),
    ("n02", "b1", 7.10, "কিন্তু তাদের কেউ — একটা শব্দও বলবে না।", "n02_b1.mp3"),

    # ---- B2 · the night the voice was stolen · 0:11
    ("n03", "b2", 11.60, "আমি আরিফ চৌধুরী। চোদ্দ বছর — দেশের প্রিয় রেডিও জকি।", "n03_b2.mp3"),
    ("n04", "b2", 20.05, "তিন বছর আগে একটা অডিও ভাইরাল হলো। আমার কণ্ঠ, আমার ভঙ্গি।", "n04_b2.mp3"),
    ("n05", "b2", 30.30, "একদিনে চাকরি গেল। বন্ধুরা ফোন ধরল না।", "n05_b2.mp3"),

    # ---- B3 · Mim · 0:34
    ("n07", "b3", 35.40, "এক রাতে সে ঘুমাল। আর জেগে উঠল না।", "n07_b3.mp3"),
    ("n08", "b3", 39.40, "তিন বছর ধরে কোমায়। ডাক্তার বলেছে — ও কিছুই শুনতে পায় না।", "n08_b3.mp3"),

    # ---- B4 · the hold · 0:45.3 · two seconds of nothing but the monitor
    ("n09", "b4", 47.10, "তাই আজ আমি গোটা দেশকে শোনাব।", "n09_b3.mp3"),

    # ---- B5 · three names, then silence and three faces · 0:51
    ("n10", "b5", 51.60, "আমার কণ্ঠ চুরি করেছিল তিনজন। আজ তিনজনই সাফল্যের চূড়ায়।", "n10_b4.mp3"),
]

CARD = "আমার গলায়… আমার আগে কথা বলল কে?"
POSTER = "পর্ব ২ — আগামীকাল রাত ১২টা"

BEAT_AT = {"b1": 0.0, "b2": 11.0, "b3": 34.0, "b4": 45.2, "b5": 51.2, "card": 63.4}

# the three freeze-frames, silent, scored by the riser only
STAMPS = [(56.6, 0, "তানভীর আহমেদ", "চ্যানেলের মালিক"),
          (59.4, 1, "সোহেল রানা", "সাউন্ড ইঞ্জিনিয়ার"),
          (62.2, 2, "নুসরাত জাহান", "সেই ইন্টার্ন")]

# the silences: after "she hears nothing", and the beat before the first stamp
SILENCES = [(45.1, 47.1), (56.30, 56.60)]

TOTAL = 69.0
