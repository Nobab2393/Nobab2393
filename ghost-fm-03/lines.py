"""রাত দুইটার ঘোষণা — ভূত এফএম, পার্ট ৩/৩ · «শেষ ঘোষণা».

Part 2 left the tape running: Rahmat built the radio to talk to a son who never died, so the set
spends its night reading the names of the living. Part 3 is the last half hour of the shift — the
mother who told the first lie, the boy who is still alive, and the announcement that has to be
read in the RJ's own voice to stop it.

Twelve lines, twelve clips (`audio/<id>.mp3`). Three voices, exactly as in part 2:

    rj / jalil / rahmat  →  voice-52   (jalil and rahmat are filters, not other actors)
    mitu                 →  voice-53   (the handset voice)

The last voice — the one that comes out of the set after the dial dies — is the RJ's *own* clip
run through `cold`, so the audience hears the same throat and knows it before the film says it.
"""

TITLE = "রাত দুইটার ঘোষণা"
SUBTITLE = "ভূত এফএম · পার্ট ৩"
SHOW = "শেষ ঘোষণা · ২০১০ · ০২:১৪"

BEATS = [
    dict(id="b01", who="rj", beat="হুক", text=
         "রেডিও আমার নাম পড়বে না। পড়বে এমন একজনের নাম, যাঁর মৃত্যুর খবর আমি পনেরো বছর ধরে "
         "ভুল জানতাম।"),

    dict(id="b02", who="jalil", beat="সালমা ম্যাডাম", pause_before=0.55, text=
         "বাবা, সালমা ম্যাডাম এই স্টেশনেরই লোক ছিলেন। স্টাফ কোয়ার্টারেই থাকতেন। "
         "আর রহমত স্যার ছিলেন ওঁর স্বামী।"),

    dict(id="b03", who="jalil", beat="দুটো মিথ্যা", pause_before=0.40, pause_after=0.45, text=
         "ওঁরা দুজন দুটো আলাদা মিথ্যা বলেছিলেন। স্যার বলেছিলেন, ছেলে মারা গেছে — তাই রেডিও "
         "বানালেন। ম্যাডাম বলেছিলেন, রেডিওটা নষ্ট, কেউ যেন না ছোঁয়।"),

    dict(id="b04", who="mitu", beat="সেই রাতে", pause_before=0.60, text=
         "ভাইয়া, আমি মিতু। দুই হাজার দশ সালের সেই রাতেই আমি মারা গেছি। রেডিও আমার নানুর নাম "
         "পড়েছিল, তারপর আমার।"),

    dict(id="b05", who="mitu", beat="মৃত ছেলে", pause_before=0.40, text=
         "রহমত স্যার রেডিওটা বানিয়েছিলেন তাঁর মৃত ছেলের সঙ্গে কথা বলতে। কিন্তু ছেলে তো মরেনি। "
         "তাই রেডিও মৃতের ঘর খুঁজে পায়নি, আর জীবিতদের নাম মুছে চলেছে। তোমার গলায় কথা বলত, "
         "কারণ ও তোমাকেই খুঁজছিল।"),

    dict(id="b06", who="mitu", beat="শুধু একজন", pause_before=0.40, pause_after=0.60, text=
         "সেই রাতে স্যার সত্যিটা জেনে নিজের নামই পড়ে দিয়েছিলেন, ওকে থামাতে। কিন্তু রেডিও "
         "থামেনি। ওকে থামাতে পারে শুধু একজন — যার কণ্ঠ রেডিও চেনে।"),

    dict(id="b07", who="rj", beat="মাইকের সামনে", pause_before=0.50, text=
         "আমি মাইক্রোফোনের সামনে বসলাম। হাত কাঁপছে, গলা শুকনো। রেডিও আমার কণ্ঠেই বলল — "
         "শুভ রাত্রি, আজ রাতের ঘোষণা। আর আমি ওকে থামিয়ে দিলাম।"),

    dict(id="b08", who="rj", beat="শেষ ঘোষণা", pause_before=0.45, pause_after=1.30, text=
         "আমি মাইক টেনে নিলাম। বললাম — আজ রাতের শেষ ঘোষণা। রহমত আলী। মৃত্যু, দুই হাজার দশ, "
         "রাত দুটো। সম্প্রচার বন্ধ।"),

    # the static dies here: 2.4 s of nothing, then the tape's own tired voice
    dict(id="b09", who="rahmat", beat="ভালো থাকিস, বাবা", pause_before=2.40, pause_after=0.90,
         text="ভালো থাকিস, বাবা। ভালো থাকিস, আমার ছেলে।"),

    dict(id="b10", who="mitu", beat="ধন্যবাদ", pause_before=1.20, pause_after=1.60, text=
         "ভাইয়া… ধন্যবাদ। এখন আমার নামটা শান্তিতে থাকুক।"),

    # the new voice: the RJ's clip, cold — no fourth actor in the booth
    dict(id="b11", who="cold", beat="নতুন কণ্ঠ", pause_before=1.10, pause_after=2.00, text=
         "রেডিও কখনো শ্রোতা ছাড়া চুপ থাকে না… এই গল্পটা যিনি শুনছেন…"),

    dict(id="b12", who="cold", beat="শেষ লাইন", pause_before=2.00, text=
         "শুভ রাত্রি। আজ রাতের ঘোষণা…"),
]

END_CARD = "আপনি এখনো জেগে আছেন?"
END_CARD2 = "ON AIR ● ০৫:১১"
END_SUB = "ভূত এফএম · ১০৩.৩"

VOICES = {"rj": "voice-52", "jalil": "voice-52", "rahmat": "voice-52",
          "mitu": "voice-53", "cold": "voice-52"}

CAST = {
    "rj": dict(name="আরজে নিশুত", role="৩২ · রাতের আড্ডা এফএম ১০৩.৩"),
    "jalil": dict(name="জলিল চাচা", role="নাইট পিয়ন · তেত্রিশ বছর ধরে"),
    "salma": dict(name="সালমা ম্যাডাম", role="স্টেশন স্টাফ · ১৯৯৫–২০১০"),
    "rahmat95": dict(name="রহমত আলী", role="ঘোষক · ২০১০-এর রাতে"),
    "mitu": dict(name="মিতু", role="২২ · কিশোরগঞ্জ · টেপে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d lines, %d chars, ~%.1f s of speech" % (len(BEATS), n, n / 12.4))
    for b in BEATS:
        print("%-4s %-8s %-20s %s…" % (b["id"], b["who"], b["beat"], b["text"][:34]))
