"""নীরব কল · পার্ট ৩/৩ — «আপনি কি শুনছেন?»

The last part. Rakib gets his sister back in the same twenty minutes he finds out who kept her,
and the series' clock — the one that always misses the tenth tick — turns out to have been her,
all along, keeping time so that one day he would notice.

    python3 lines.py        # line count, characters, rough speech time
"""

TITLE = "নীরব কল"
SUBTITLE = "নীরব কল · পার্ট ৩/৩"
SHOW = "৯৯৯ · ০২:৫২ AM"

BEATS = [
    dict(id="b01", who="rakib", beat="হুক", pause_before=0.0, pause_after=0.55, text=
         "সাত বছর আমি যাঁকে সবচেয়ে বড় সন্দেহ করেছি, সেই মানুষটাই ছিলেন আমার বোনের একমাত্র রক্ষক। "
         "আর আমার বোন… এতদিন আমার ঠিক পাশের দেয়ালেই ছিল।"),

    dict(id="b02", who="rakib", beat="ঘড়ি নামে", pause_before=0.30, pause_after=0.0, text=
         "হাবিব স্যার দেয়ালের ঘড়িটা নামালেন। পেছনে একটা লোহার দরজা। গায়ে কোনো হাতল নেই, "
         "শুধু একটা ছোট স্পিকার।"),

    dict(id="b03", who="habib", beat="স্বীকারোক্তি", pause_before=0.25, pause_after=0.0, text=
         "সাত বছর আগে, তিশা মিরপুরের পাশের ফ্ল্যাটে একটা খুন দেখেছিল, রাকিব। খুনি তখনকার ডিআইজি "
         "জাফর কবির। আমি ওকে সিঁড়ির নিচে লুকিয়ে থাকতে পেলাম। থানায় নিয়ে গেলে ও সেই রাতেই মরত। "
         "তাই আমি ফাইলে লিখেছিলাম, স্বেচ্ছায় পলাতক।"),

    dict(id="b04", who="rakib", beat="চিৎকার", pause_before=0.20, pause_after=0.0, text=
         "আমি চিৎকার করে বললাম, আপনি আমাদের সাত বছর কাঁদিয়েছেন!"),

    dict(id="b05", who="habib", beat="হাবিব ২", pause_before=0.15, pause_after=0.0, text=
         "তোমাদের বাড়ির ফোন ট্যাপ হচ্ছিল। তোমার মায়ের কান্না আসল না হলে ওরা বিশ্বাস করত না। "
         "ক্ষমা চাইব না। শুধু বলছি, এই দরজা আমি খুলতে পারি না।"),

    dict(id="b06", who="rakib", beat="রেকর্ডিং", pause_before=0.45, pause_after=0.0, text=
         "আমি কলের রেকর্ডিংটা আবার চালালাম। সেদিন ভয়ে আমি মোর্স কোডের শুধু প্রথম শব্দটা "
         "লিখেছিলাম। বাকিটা শুনিনি।"),

    dict(id="b07", who="rakib", beat="ডিকোড", pause_before=0.30, pause_after=0.0, text=
         "এবার পুরোটা ডিকোড করলাম। হাবিব সেফ। ওপেন। তিশা আগে থেকেই জানিয়ে দিয়েছিল, "
         "হাবিব শত্রু নয়।"),

    dict(id="b08", who="habib", beat="হাবিব ৩", pause_before=0.20, pause_after=0.0, text=
         "তিশা তালাটা সেট করেছে। ও শুধু একটা জিনিসে দরজা খোলে। ওর দাদার গলায় ঘুমপাড়ানি গান। "
         "এ জন্যই তোমাকে সাত বছর কাছে রেখেছি, রাকিব। তুমিই একমাত্র চাবি।"),

    dict(id="b09", who="rakib", beat="গান", pause_before=0.75, pause_after=0.0, text=
         "আমি দরজার সামনে দাঁড়ালাম। গলা কাঁপছিল। ঘুম পাড়ানি মাসি পিসি… আমার বাড়ি এসো…"),

    dict(id="b10", who="rakib", beat="ক্লিক", pause_before=0.40, pause_after=0.0, text=
         "স্পিকার থেকে একটা ক্লিক শব্দ হলো।"),

    dict(id="b11", who="rakib", beat="দরজা খোলে", pause_before=0.55, pause_after=0.0, text=
         "দরজা খুলে গেল। ঘরের কোণে একটা মেয়ে দাঁড়িয়ে। চুল ছোট করে কাটা। চোখ ফ্যাকাশে। "
         "হাতে একটা ছোট্ট ঘড়ি, ঠিক বাইরের ঘড়ির যমজ।"),

    dict(id="b12", who="tisha", beat="তিশা ১", pause_before=0.95, pause_after=0.0, text=
         "দাদা… তুমি এত দেরি করলে!"),

    dict(id="b13", who="rakib", beat="ব্রেসলেট", pause_before=0.45, pause_after=0.0, text=
         "আমি কিছু বলতে পারলাম না। হাবিব স্যার ধীরে এগিয়ে এসে রূপোর ব্রেসলেটটা খুলে তার কব্জিতে "
         "পরিয়ে দিলেন।"),

    dict(id="b14", who="rakib", beat="ভোর", pause_before=0.40, pause_after=0.0, text=
         "ভোরের আগেই তিশার বয়ানসহ কল রেকর্ডিং পৌঁছে গেল দুদকে আর সংবাদমাধ্যমে। জাফর কবির "
         "গ্রেপ্তার হলেন শপথের আগের রাতেই।"),

    dict(id="b15", who="rakib", beat="প্রশ্ন", pause_before=0.45, pause_after=0.0, text=
         "আমি তিশাকে জিজ্ঞেস করলাম, দেয়ালঘড়ির দশম টিকে ফাঁক ছিল কেন?"),

    dict(id="b16", who="tisha", beat="তিশা ২", pause_before=0.25, pause_after=0.0, text=
         "ওটা আমি ছিলাম, দাদা। প্রতি দশম টিকে আমি ঘড়ি থামিয়ে দিতাম, যাতে তুমি একদিন বুঝতে পারো। "
         "তুমি রোজ রাতে ঠিক ওই দেয়ালের পাশে বসে কাজ করতে। আমি রোজ শুনতাম তোমার কিবোর্ডের শব্দ।"),

    dict(id="b17", who="rakib", beat="শুধু শুনিনি", pause_before=0.50, pause_after=0.0, text=
         "সাত বছর আমি ওর এত কাছে ছিলাম। শুধু শুনিনি।"),

    dict(id="b18", who="rakib", beat="আপনি কি শুনছেন?", pause_before=0.60, pause_after=0.0, text=
         "তাই বলছি, আপনার ফোনে যদি কখনো এমন একটা নীরব কল আসে, কেটে দেবেন না। হয়তো ওপাশের মানুষটা "
         "শুধু একটা শব্দ শোনার অপেক্ষায় আছে। আর আপনার ঠিক পাশের দেয়ালেও হয়তো কেউ আপনাকে ডাকছে। "
         "আপনি কি শুনছেন?"),
]

END_CARD = "৯৯৯ · ইনকামিং কল"
END_CARD2 = "আপনার লাইনে…"
END_SUB = "নীরব কল · ৩/৩"

VOICES = {"rakib": "voice-55", "habib": "voice-55", "tisha": "voice-56"}

CAST = {
    "rakib": dict(name="রাকিব", role="৩২ · ৯৯৯ ডিসপ্যাচার"),
    "habib": dict(name="হাবিব স্যার", role="সুপারভাইজার · একসময় এসআই"),
    "tisha": dict(name="তিশা", role="২১ · সাত বছর দেয়ালের ওপাশে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d lines, %d chars (~%.1f s at 12.4 chars/s)" % (len(BEATS), n, n / 12.4))
    for b in BEATS:
        print("  %-4s %-6s %-16s %5.1f s" % (b["id"], b["who"], b["beat"], len(b["text"]) / 12.4))
