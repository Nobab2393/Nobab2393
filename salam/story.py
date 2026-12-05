"""Storyboard timing for সালাম, স্যার Part 1.

The script gives five acts. This file turns them into shots with explicit
in/out times that sum to exactly 120.0 s, and records the production notes as
data so the renderer cannot quietly forget them:

  - first 3 s: only the mirror eyes and "সালাম দিই"
  - Sikder's first line has no narration under it (he is on screen speaking)
  - the discovery scene has no music: breathing and zips only
  - 2 seconds of total silence immediately before the final line
  - teal-black grade; only the recorder light and phone screens are bright

Times are for a 120.0 s film at 24 fps = 2880 frames.
"""

# act windows (seconds)
ACT = {
    "hook":     (0.0, 8.0),
    "father":   (8.0, 35.0),
    "plan":     (35.0, 65.0),
    "discover": (65.0, 95.0),
    "cliff":    (95.0, 120.0),
}

# --- narration and dialogue, placed by the writer, not by measurement.
# Measured lengths: n01 5.60, n02 14.52, n03 12.09, n04 7.96, n05 6.34,
# v01 4.82, v02 6.27. Placed so the pauses land where the script wants them.
VO = [
    # id,      file,                start,  the beat it belongs to
    ("n01", "n01_hook.mp3",          0.90),   # after 3 s of only the mirror + title
    ("n02", "n02_father.mp3",        8.60),
    ("v01", "v01_sikder_warm.mp3",  44.20),   # Sikder, on screen, no narration under
    ("n03", "n03_plan.mp3",         49.60),
    ("n04", "n04_note.mp3",         74.00),
    ("v02", "v02_sikder_cold.mp3", 104.60),   # after the 2 s silence (102.4-104.4)
    ("n05", "n05_whisper.mp3",     111.40),
]

# --- the two seconds where nothing at all is heard
SILENCE = [(102.40, 104.40)]

# --- subtitles: (start, end, text, keyword)
SUBS = [
    (1.00, 7.60,  "প্রতিদিন সকাল আটটায় আমি একজনকে সালাম দিই।", "সালাম"),
    (1.00, 7.60,  "যে আমার বাবার পুরো জীবনটা কেড়ে নিয়েছে।", "কেড়ে নিয়েছে"),
    (9.00, 23.40, "আমার বাবা ছিলেন সৎ হিসাবরক্ষক।", "সৎ"),
    (23.60, 30.00, "একটা ভবন ধসে পড়ল, দোষ পড়ল বাবার সইয়ে।", "সইয়ে"),
    (30.20, 34.60, "বাবা বলেছিলেন, \"ওই সই আমার ছিল না।\"", "ছিল না"),
    (49.80, 61.60, "আট বছর লেগেছে। নাম বদলেছি, চেহারা বদলেছি।", "আট বছর"),
    (61.80, 65.40, "ও আমাকে ড্রাইভার ভাবে।", "ড্রাইভার"),
    (74.20, 81.60, "সইটা নকল করা হয়েছিল। আমি জানতাম।", "নকল"),
    (81.80, 87.60, "কিন্তু এই হাতের লেখাটা… আমি চিনি।", "চিনি"),
    (111.45, 114.40, "আমি ভেবেছিলাম আমি ওকে ধরতে এসেছি।", "ধরতে"),
    (114.45, 117.80, "আসলে ও-ই আট বছর ধরে আমার জন্য অপেক্ষা করছিল।", "অপেক্ষা"),
]

# --- Sikder's on-screen lines get their own subtitle treatment (no outline box)
SINDER_SUBS = [
    (44.40, 49.20, "কবির, তুই খাঁটি লোক। তোকে ছাড়া আমার চলেই না।", "খাঁটি"),
    (105.10, 110.90, "কবির না… আরিফ। তোর বাবার মতোই…", "আরিফ"),
]

# --- shots: (start, end, set, camera move, note)
SHOTS = [
    (0.00,  4.00, "mirror_eyes",  "slow_push",  "ONLY the eyes in the mirror and the line"),
    (4.00,  8.00, "car_wide",     "pull_back",  "reveal: the passenger laughing on the phone"),
    (8.00, 14.00, "tv_news",      "push",       "flashback opens on the CRT"),
    (14.00, 22.00, "arrest",      "track",      "father in cuffs, boy in the crowd"),
    (22.00, 28.00, "door",        "slow_push",  "the cell door closing"),
    (28.00, 35.00, "crowd_gone",  "hold_drift", "the crowd disperses; he is alone"),
    (35.00, 42.00, "bathroom",    "mirror",     "shaving; trembling hands"),
    (42.00, 49.00, "id_card",     "macro",      "the new ID: কবির হোসেন"),
    (49.00, 58.00, "office",      "low_angle",  "Sikder's hand on his shoulder"),
    (58.00, 65.00, "dashcam",     "macro",      "the recorder's red light under the dash"),
    (65.00, 74.00, "night_drop",  "track",      "the bag on the seat, the empty road"),
    (74.00, 84.00, "bag_open",    "slow_push",  "the zip, the file, the forged signatures"),
    (84.00, 95.00, "note",        "slow_zoom",  "the handwritten note; the phone rings"),
    (95.00, 102.40, "phone_stare", "hold_tension", "he is stone; the name on the screen"),
    (102.40, 104.40, "black",     "none",       "TOTAL SILENCE, two seconds"),
    (104.40, 111.00, "sikder_back", "reveal",   "Sikder rises out of the dark, holding the recorder"),
    (111.00, 118.00, "sikder_close", "push_in", "the cold smile; the whisper"),
    (118.00, 120.00, "end_card",  "none",       "cut to black; PART 2 card"),
]

TITLES = [
    (3.10, 5.30, "সালাম, স্যার", "পার্ট ১"),   # brief: first 3 s = mirror eyes ONLY
]

END_CARD = (118.0, 120.0, "পার্ট ২: মামা কেন?", "ফলো করুন — পরের পার্ট মিস করবেন না")
