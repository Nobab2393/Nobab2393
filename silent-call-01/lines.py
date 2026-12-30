"""নীরব কল · পার্ট ১/৩ — the script, beat by beat.

One voice. Rakib tells the whole story, his sister's name in his own throat, and Habib's two
lines come out of the same speaker — the mix puts a room and a little low-mid behind them so
they read as a second man even though the audience is hearing one larynx. That is deliberate:
the film ends on the idea that you cannot tell who is talking to you.

    python3 lines.py        # line count, characters, rough speech time
"""

TITLE = "নীরব কল"
SUBTITLE = "নীরব কল · পার্ট ১/৩"
SHOW = "৯৯৯ · ০২:১৪ AM"

BEATS = [
    dict(id="b01", who="rakib", beat="হুক", pause_before=0.0, pause_after=0.70, text=
         "আমি ৯৯৯-এ কাজ করি। সাত বছরে হাজার কল ধরেছি। কিন্তু সেই রাতের কলে কেউ একটা শব্দও "
         "বলেনি। তবু আমি বুঝেছিলাম, ওপাশের মানুষটা আমাকে চেনে।"),

    dict(id="b02", who="rakib", beat="নিয়ম", pause_before=0.55, pause_after=0.0, text=
         "আমাদের নিয়ম, নীরব কল সবচেয়ে বিপজ্জনক। যে কথা বলতে পারে না, সে বিপদে আছে। "
         "আমি নিচু গলায় বললাম, আপনি কথা বলতে না পারলে একবার ঠোকা দিন। না হলে দুবার। "
         "লাইনে নীরবতা। তারপর…"),

    # the first knock is a sound, not a word: no take, just the line going quiet for a second
    dict(id="b03", who="rakib", beat="প্রথম ঠক", pause_before=0.05, pause_after=0.05, text="",
         silent=1.05),

    dict(id="b04", who="rakib", beat="প্রশ্ন", pause_before=0.10, pause_after=0.0, text=
         "আপনি কি বিপদে আছেন? … আপনি কি কেউ আটকে রেখেছে? … আপনি কি জানেন আপনি কোথায়? "
         "ঠক, ঠক।"),

    dict(id="b05", who="rakib", beat="লাইনের শব্দ", pause_before=0.60, pause_after=0.0, text=
         "আমি হেডসেটের ভলিউম বাড়ালাম। ব্যাকগ্রাউন্ডে দুটো শব্দ। এক, একটা পুরোনো দেয়ালঘড়ির "
         "টিক টিক, যার প্রতি দশম টিকে একটা ফাঁক। দুই, কেউ খুব আস্তে গুনগুন করছে। "
         "ঘুম পাড়ানি মাসি পিসি…"),

    dict(id="b06", who="rakib", beat="ট্রেস", pause_before=0.55, pause_after=0.0, text=
         "আমার হাত জমে গেল। এই সুর আমার মা গাইতেন। শুধু আমাদের দুই ভাইবোনের জন্য। "
         "স্ক্রিনে ট্রেস শেষ হলো। ঠিকানা, ফ্ল্যাট চার বি, সুবাস্তু ভিলা, মিরপুর। "
         "ল্যান্ডলাইন নম্বর, শূন্য দুই, নয় শত…"),

    dict(id="b07", who="rakib", beat="পুরোনো বাড়ি", pause_before=0.45, pause_after=0.0, text=
         "আমি নম্বরটা দেখে বরফ হয়ে গেলাম। কারণ এটা আমাদের পুরোনো বাড়ির নম্বর। সাত বছর আগে "
         "যেদিন আমার ছোট বোন তিশা হারিয়ে গিয়েছিল, সেদিনই লাইনটা কেটে দেওয়া হয়েছে।"),

    dict(id="b08", who="rakib", beat="তিশা?", pause_before=0.70, pause_after=0.0, text=
         "আমি মাইক্রোফোনে মুখ নামিয়ে ফিসফিস করলাম। তিশা…? তুই কি তিশা? নীরবতা। দুই সেকেন্ড। "
         "তিন সেকেন্ড। তারপর খুব আস্তে… ঠক।"),

    dict(id="b09", who="rakib", beat="উঠে দাঁড়ালাম", pause_before=0.35, pause_after=0.0, text=
         "আমি উঠে দাঁড়ালাম। সুপারভাইজার হাবিব স্যার আমার কাঁধে হাত রেখে বললেন,"),

    dict(id="b10", who="habib", beat="হাবিব ১", pause_before=0.15, pause_after=0.35, text=
         "শান্ত হও, রাকিব। আমি পুলিশ পাঠাচ্ছি।"),

    dict(id="b11", who="rakib", beat="মোর্স", pause_before=0.30, pause_after=0.0, text=
         "কিন্তু ঠিক তখনই, লাইনে ঠোকার ধরন বদলে গেল। ঠক-ঠক-ঠক… ঠক-ঠক… ঠক… ঠক-ঠক-ঠক… "
         "আমি মোর্স কোড চিনি। আমি কাগজে লিখলাম, এক একটা অক্ষর।"),

    dict(id="b12", who="rakib", beat="হাবিব", pause_before=0.80, pause_after=0.0, text=
         "হাবিব। আমার পেছনে দাঁড়ানো মানুষটার নাম। আমার কাঁধে তাঁর হাত তখনও ছিল।"),

    dict(id="b13", who="habib", beat="হাবিব ২", pause_before=0.25, pause_after=0.30, text=
         "কলটা কেটে দাও, রাকিব। এটা প্র্যাঙ্ক কল।"),

    dict(id="b14", who="rakib", beat="ব্রেসলেট", pause_before=0.60, pause_after=0.0, text=
         "আমি ধীরে মাথা ঘোরালাম। আর তাঁর কব্জিতে দেখলাম… একটা সরু রূপোর ব্রেসলেট। ভেতরে "
         "খোদাই করা, তিশা। আমি নিজে ওটা ওকে জন্মদিনে দিয়েছিলাম। আর হারিয়ে যাওয়ার রাতে "
         "ও ওটা পরেই ছিল।"),
]

END_CARD = "কলটা কেটে দিলাম না।"
END_CARD2 = "পার্ট ২ — রাত ৩:০৪"
END_SUB = "নীরব কল · ৯৯৯"

VOICES = {"rakib": "voice-45", "habib": "voice-45"}   # এক কণ্ঠ; হাবিবের লাইন ফিল্টার করা

CAST = {
    "rakib": dict(name="রাকিব", role="৩২ · ৯৯৯ ডিসপ্যাচার · সাত বছর"),
    "habib": dict(name="হাবিব স্যার", role="সুপারভাইজার · নাইট শিফট"),
    "tisha": dict(name="তিশা", role="রাকিবের ছোট বোন · সাত বছর আগে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    spoken = sum(len(b["text"]) for b in BEATS if b["who"] == "rakib")
    print("%d lines, %d chars (~%.1f s at 12.4 chars/s)" % (len(BEATS), n, n / 12.4))
    print("%d chars in the narrator's own throat" % spoken)
    for b in BEATS:
        print("%-4s %-6s %-16s %s…" % (b["id"], b["who"], b["beat"], b["text"][:36]))
