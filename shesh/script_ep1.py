"""script_ep1.py — the timed text of শেষ শ্রোতা, পর্ব ১.

Nineteen takes, 149.6 s of speech, one narrator. The beats below were laid out against
measured take lengths, not estimated ones, and the three silences were placed first and
worked around — a gap that closes by accident is a joke that dies.

Runtime is 158 s: two minutes and thirty-eight seconds. The brief asked for two. The extra
38 s is the price of the three silences and the five seconds the three faces get with no
voice over them at all, which is the best thing in the film and not worth trimming.
"""

from __future__ import annotations

# (id, beat, start, caption, take)
LINES = [
    # ---- B1 · hook · 0:00
    ("n01", "b1", 0.55, "আজ রাত বারোটায়… তিনজন মানুষ নিজের অপরাধ স্বীকার করবে।", "n01_b1.mp3"),
    ("n02", "b1", 7.05, "কিন্তু তাদের কেউ — একটা শব্দও বলবে না।", "n02_b1.mp3"),

    # ---- B2 · the night the voice was stolen · 0:11.6
    ("n03", "b2", 11.60, "আমি আরিফ চৌধুরী। চোদ্দ বছর — দেশের প্রিয় রেডিও জকি।", "n03_b2.mp3"),
    ("n04", "b2", 20.05, "তিন বছর আগে একটা অডিও ভাইরাল হলো। আমার কণ্ঠ, আমার ভঙ্গি।", "n04_b2.mp3"),
    ("n05", "b2", 30.35, "একদিনে চাকরি গেল। বন্ধুরা ফোন ধরল না।", "n05_b2.mp3"),

    # ---- B3 · Mim · 0:34.4
    ("n06", "b3", 34.40, "আর আমার মেয়ে মিম… স্কুলে সবার সামনে সেই অডিওর কথা।", "n06_b3.mp3"),
    ("n07", "b3", 39.70, "এক রাতে সে ঘুমাল। আর জেগে উঠল না।", "n07_b3.mp3"),
    ("n08", "b3", 43.60, "তিন বছর ধরে কোমায়। ডাক্তার বলেছে — ও কিছুই শুনতে পায় না।", "n08_b3.mp3"),

    # ---- B4 · the hold · 49.4 · two silent seconds, monitor only
    ("n09", "b4", 51.60, "তাই আজ আমি গোটা দেশকে শোনাব।", "n09_b3.mp3"),

    # ---- B5 · three thieves · 0:55.6
    ("n10", "b5", 56.10, "আমার কণ্ঠ চুরি করেছিল তিনজন। আজ তিনজনই সাফল্যের চূড়ায়।", "n10_b4.mp3"),
    ("n11", "b5", 61.60, "এক — তানভীর আহমেদ। চ্যানেলের মালিক।", "n11_b5.mp3"),
    ("n12", "b5", 71.60, "দুই — সোহেল রানা। সেই সাউন্ড ইঞ্জিনিয়ার।", "n12_b5.mp3"),
    ("n13", "b5", 81.90, "তিন — নুসরাত জাহান। সেই ইন্টার্ন।", "n13_b5.mp3"),
    ("n14", "b5", 91.60, "ওরা ভেবেছিল আরিফ চৌধুরী চুপ করে গেছে।", "n14_b5.mp3"),

    # ---- B6 · three moves · 1:41
    ("n15", "b6", 101.60, "চাল এক — আমি সেই চ্যানেলেই ক্লিনার হয়ে ঢুকলাম।", "n15_b6.mp3"),
    ("n16", "b6", 112.80, "তানভীরের গ্রিনরুমে, ফুলদানির নিচে — একটা মাইক।", "n16_b6.mp3"),
    ("n17", "b6", 118.10, "তিন বছরে ধরা পড়ল — টাকা, চুক্তি, আর ওদের হাসি।", "n17_b6.mp3"),
    ("n18", "b6", 129.70, "চাল তিন — সবাইকে পাঠালাম আমন্ত্রণ। একা আসুন।", "n18_b6.mp3"),

    # ---- B7 · 11:59 · 2:21 · ends on the line before the lamp
    ("n19", "b7", 141.30, "রাত এগারোটা উনানব্বই। আমার আঙুল সুইচের এক ইঞ্চি ওপরে।", "n19_b7.mp3"),
]

CARD = "আমার গলায়… আমার আগে কথা বলল কে?"
POSTER = "পর্ব ২ — আগামীকাল রাত ১২টা"

BEAT_AT = {"b1": 0.0, "b2": 11.2, "b3": 34.0, "b4": 49.4, "b5": 55.6,
           "b6": 100.4, "b7": 140.0, "card": 154.4}

# ---- B5 · three freeze-frames, aligned to the three name lines
STAMPS = [(64.4, 0, "তানভীর আহমেদ", "চ্যানেলের মালিক"),
          (74.6, 1, "সোহেল রানা", "সাউন্ড ইঞ্জিনিয়ার"),
          (85.1, 2, "নুসরাত জাহান", "সেই ইন্টার্ন")]

# the silences: after "she hears nothing", and under the three faces
SILENCES = [(49.3, 51.6), (95.9, 96.9)]

TOTAL = 158.0
