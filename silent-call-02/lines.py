"""নীরব কল · পার্ট ২/৩ — «যে লোক সবকিছু জানে».

One voice, as the series has always been: Rakib tells it, and Habib's three lines come out of
the same throat with a filter on them — the audience is never given a second larynx to trust.

    python3 lines.py        # line count, characters, rough speech time
"""

TITLE = "নীরব কল"
SUBTITLE = "নীরব কল · পার্ট ২/৩"
SHOW = "৯৯৯ · ০২:৩১ AM"

BEATS = [
    dict(id="b01", who="rakib", beat="হুক", pause_before=0.0, pause_after=0.55, text=
         "আমি হাবিব স্যারের চোখের দিকে তাকিয়ে হাসলাম। সাত বছরে বুঝেছি, যে লোক সবকিছু জানে, "
         "তার সামনে কিছু না জানার অভিনয়টাই সবচেয়ে বিপজ্জনক খেলা।"),

    dict(id="b02", who="rakib", beat="কাগজ", pause_before=0.30, pause_after=0.0, text=
         "আমি মোর্স কোড লেখা কাগজটা মুঠোয় দলা পাকিয়ে পকেটে ঢোকালাম। ঠিকই বলেছেন, স্যার। "
         "প্র্যাঙ্ক কল।"),

    dict(id="b03", who="habib", beat="হাবিব ১", pause_before=0.20, pause_after=0.30, text=
         "ভালো। এই চাকরিতে আবেগ চলে না, রাকিব।"),

    dict(id="b04", who="rakib", beat="ব্রেসলেটের প্রশ্ন", pause_before=0.30, pause_after=0.0, text=
         "আমি কফির কাপ এগিয়ে দিয়ে স্বাভাবিক গলায় বললাম, স্যার, ব্রেসলেটটা সুন্দর। কোথায় পেলেন?"),

    dict(id="b05", who="rakib", beat="এক সেকেন্ড", pause_before=0.35, pause_after=0.0, text=
         "এক সেকেন্ডের জন্য… মাত্র এক সেকেন্ড, তাঁর হাসি থেমে গেল।"),

    dict(id="b06", who="habib", beat="হাবিব ২", pause_before=0.15, pause_after=0.90, text=
         "অনেক পুরোনো জিনিস। কিছু জিনিস ফেলে দেওয়া যায় না।"),

    dict(id="b07", who="rakib", beat="অর্ধসত্য", pause_before=0.20, pause_after=0.0, text=
         "তিনি চলে গেলেন। আর আমি বুঝলাম, এই উত্তরটা মিথ্যা না, কিন্তু পুরো সত্যিও না।"),

    dict(id="b08", who="rakib", beat="রেকর্ড রুম", pause_before=0.75, pause_after=0.0, text=
         "ভোর চারটায় আমি রেকর্ড রুমে ঢুকলাম। পুরোনো মিসিং কেসের তাকে একটা হলদে ফাইল। "
         "তিশা রহমান, বয়স চৌদ্দ, নিখোঁজ। শেষ পাতায় তদন্তকারী কর্মকর্তার সই, এস আই হাবিব আহমেদ।"),

    dict(id="b09", who="rakib", beat="তিন দিনে", pause_before=0.30, pause_after=0.0, text=
         "হাবিব স্যার তখন পুলিশে ছিলেন। আর কেস বন্ধ হয়েছিল মাত্র তিন দিনে। কারণ লেখা, "
         "স্বেচ্ছায় পলাতক।"),

    dict(id="b10", who="rakib", beat="উদ্ধার হয়নি", pause_before=0.35, pause_after=0.0, text=
         "প্রমাণের তালিকায় নিচে লেখা, রূপোর ব্রেসলেট, নাম খোদাই, তিশা। উদ্ধার হয়নি। "
         "অথচ ওটা এখন ঠিক সেই লোকের কব্জিতে, যিনি এই কেস বন্ধ করেছিলেন।"),

    dict(id="b11", who="rakib", beat="কল লগ", pause_before=0.55, pause_after=0.0, text=
         "আমি ফিরে এসে কল লগ খুললাম। স্ক্রিনে ট্রেস, ফ্ল্যাট চার বি, মিরপুর। কিন্তু রাউটিং লগ "
         "খুলতেই একটা জিনিস চোখে পড়ল। কলটা বাইরে থেকে আসেনি। এসেছে আমাদের নিজেদের ইন্টারনাল "
         "এক্সটেনশন থেকে। এক্সটেনশন শূন্য নয়, যেটা সিস্টেমে কখনো রেজিস্টার্ড ছিল না।"),

    dict(id="b12", who="rakib", beat="ঘড়ি", pause_before=0.40, pause_after=0.0, text=
         "আমি কলের রেকর্ডিং আবার চালালাম। হেডফোনে ভলিউম সর্বোচ্চ। সেই দেয়ালঘড়ির টিক… টিক… "
         "ফাঁক। আমার গা কাঁটা দিল। কারণ এই ঘড়ির শব্দ আমি আজ রাতেই শুনেছি। আমার ঠিক পেছনের "
         "কেবিনে। হাবিব স্যারের ঘরে।"),

    dict(id="b13", who="rakib", beat="কেবিন", pause_before=0.80, pause_after=0.0, text=
         "আমি স্যারের কেবিনের ডুপ্লিকেট চাবি দিয়ে দরজা খুললাম। ঘর ফাঁকা। শুধু দেয়ালে সেই ঘড়ি, "
         "দশম টিকে ফাঁক। ড্রয়ারের ওপর খোলা একটা ফাইল। আমার নিজের নিয়োগপত্র। সাত বছর আগের "
         "তারিখ, তিশা হারিয়ে যাওয়ার ঠিক এক মাস পরে।"),

    dict(id="b14", who="rakib", beat="লাল কালি", pause_before=0.20, pause_after=0.0, text=
         "নিচে হাবিব স্যারের হাতের লেখা, লাল কালিতে। ছেলেটাকে কাছে রাখো। ও-ই একমাত্র চাবি।"),

    dict(id="b15", who="rakib", beat="সুর", pause_before=0.50, pause_after=0.0, text=
         "আমি কাঁপতে কাঁপতে ঘুরলাম। দেয়ালের ওপাশ থেকে ঘুমপাড়ানি সুরটা ভেসে আসছিল। "
         "আর দরজার মুখে দাঁড়িয়ে হাবিব স্যার। শান্ত গলায় বললেন,"),

    dict(id="b16", who="habib", beat="হাবিব ৩", pause_before=0.25, pause_after=0.40, text=
         "তুমি ফাইলটা পড়ে ফেলেছ, রাকিব। তাহলে এবার… ওই দেয়ালটা খোলার সময় হয়েছে।"),
]

END_CARD = "দেয়ালের ওপাশে কে?"
END_CARD2 = "পার্ট ৩ — রাত ৩:০৪"
END_SUB = "নীরব কল · ৯৯৯"

VOICES = {"rakib": "voice-45", "habib": "voice-45"}   # এক কণ্ঠ; হাবিবের লাইন ফিল্টার করা

CAST = {
    "rakib": dict(name="রাকিব", role="৩২ · ৯৯৯ ডিসপ্যাচার · সাত বছর"),
    "habib": dict(name="হাবিব স্যার", role="সুপারভাইজার · একসময় এসআই"),
    "tisha": dict(name="তিশা", role="রাকিবের ছোট বোন · নিখোঁজ · বয়স ১৪"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    spoken = sum(len(b["text"]) for b in BEATS if b["who"] == "rakib")
    print("%d lines, %d chars (~%.1f s at 12.4 chars/s)" % (len(BEATS), n, n / 12.4))
    print("%d chars in the narrator's own throat" % spoken)
    for b in BEATS:
        print("  %-4s %-8s %-16s %5.1f s" % (b["id"], b["who"], b["beat"], len(b["text"]) / 12.4))
