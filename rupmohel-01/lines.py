"""রূপমহল · পর্ব ১ — «হারানো দ্বীপ»

A children's comedy-mystery set in Old Dhaka. Four kids who are each convinced they are a
professional (a queen, a lawyer, a detective, a dancer) are cast in Natyada Ishak's new play two
days before the show. Then Natyada disappears, leaving a wet shoe, a torn ticket stub and a
half-painted island on the backdrop. The kids investigate as their characters and get almost
everything wrong, until the smallest of them turns the backdrop around.

    python3 lines.py        # line count, characters, rough speech time
"""

TITLE = "রূপমহল"
SUBTITLE = "রূপমহল · পর্ব ১/১ — «হারানো দ্বীপ»"
SHOW = "রূপমহল · পুরান ঢাকা"

BEATS = [
    dict(id="b01", who="rakib", beat="হুক", pause_before=0.0, pause_after=0.50, text=
         "পুরান ঢাকার রূপমহল — টিনের ছাদ, লাল মখমলের চেয়ার, আর ছয় মাস ধরে ভাঙা একটা ঝাড়বাতি। "
         "এই মঞ্চে চারটা বাচ্চা, আর তাদের চারটা ভুয়া পেশা: রানি, উকিল, ডিটেকটিভ আর নাচিয়ে। "
         "আজ সন্ধ্যায় ওরা যেটা খুঁজে পাবে, সেটা কোনো চোর না — একটা হারানো মঞ্চ।"),

    dict(id="b02", who="rakib", beat="নাট্যদা", pause_before=0.30, pause_after=0.0, text=
         "নাট্যদা ইশাক পাঁচ দিন ধরে নতুন নাটক লিখছেন, নাম «হারানো দ্বীপ»। শো আছে দুই দিন পরে, "
         "আর তাঁর হাতে তখনও শেষ দৃশ্যটাই বাকি। রাতে তিনি শুধু বললেন, একটা সত্যি সূত্র দরকার।"),

    dict(id="b03", who="habib", beat="ডাক", pause_before=0.20, pause_after=0.0, text=
         "শোন সবাই! কাল থেকে রিহার্সাল। আর শো-এর দিন কেউ বাদ যাবে না — বুঝেছ?"),

    dict(id="b04", who="rakib", beat="ফাঁকা মঞ্চ", pause_before=0.40, pause_after=0.0, text=
         "পরদিন সকালে মঞ্চ ফাঁকা। নাট্যদা নেই, তাঁর চায়ের কাপ ঠান্ডা। পড়ে আছে শুধু একটা ভেজা "
         "জুতো, একটা ছেঁড়া টিকিট, আর পর্দায় আধা-আঁকা একটা দ্বীপ।"),

    dict(id="b05", who="tisha", beat="রানি", pause_before=0.25, pause_after=0.0, text=
         "শান্ত! সবাই শান্ত! আমি রানি — মানে, আমি তদন্তের নেতৃত্ব দেব।"),

    dict(id="b06", who="rakib", beat="তিন তদন্ত", pause_before=0.25, pause_after=0.0, text=
         "উকিল রাফি বলল, এ তো সরাসরি চুরি, ধারা তিনশো সাত। ডিটেকটিভ সজীব আতশকাচ দিয়ে মাটি "
         "দেখল, আর কুড়িয়ে পেল নিজের পুরনো চকলেটের মোড়ক। আর নাচিয়ে টুকু কিছুই বলল না, "
         "শুধু পর্দাটা উল্টে দিল।"),

    dict(id="b07", who="rakib", beat="সূত্র", pause_before=0.25, pause_after=0.0, text=
         "পর্দার ওপাশে দ্বীপটা পুরো আঁকা — নৌকা, খেজুরগাছ, নীল জল। জুতোর তলায় নদীর পলি। "
         "তখনই ওরা বুঝল: নাট্যদা পালায়নি, তিনি নদীর ধারেই আছেন।"),

    dict(id="b08", who="rakib", beat="ঘাট", pause_before=0.35, pause_after=0.0, text=
         "ঘাটে গিয়ে ওরা থমকে গেল। একটা ভেলা, তার উপর কাঠের খুঁটি, রঙের বালতি, আর এক বুড়ো "
         "মানুষ একটা পর্দা টানছে — একা হাতে, সূর্য ডোবার আগে।"),

    dict(id="b09", who="habib", beat="নাট্যদা বলে", pause_before=0.20, pause_after=0.0, text=
         "কাল রাতে ঝড়ে মঞ্চের ছাদ গেল। নাটক তো বাতিল করতে পারি না — পাড়ার বাচ্চারা এক মাস "
         "ধরে মুখস্থ করছে। তাই আজ ভেলাটাই মঞ্চ।"),

    dict(id="b10", who="rakib", beat="ভাসমান মঞ্চ", pause_before=0.45, pause_after=0.0, text=
         "সন্ধ্যায় নদীর উপর ভাসল সেই দ্বীপ। পুরো পাড়া এসে বসে গেল, নৌকা থেকেও লোকে দেখল। "
         "পর্দা উঠল, আর চারজন নায়ক বুঝল — এই মঞ্চটা কখনো হারায়নি, শুধু ভাসতে শিখেছে।"),
]

END_CARD = "রূপমহল"
END_CARD2 = "পর্ব ১ · «হারানো দ্বীপ»"
END_SUB = "পরের পর্বে · «ভেজা জুতো»"

VOICES = {"rakib": "voice-45", "habib": "voice-55", "tisha": "voice-56"}

CAST = {
    "rakib": " narrator",
    "habib": "নাট্যদা ইশাক",
    "tisha": "রানি টিয়া",
}


if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d lines, %d chars (~%.1f s at 12.4 chars/s)" % (len(BEATS), n, n / 12.4))
    for b in BEATS:
        print("  %-4s %-6s %-14s %5.1f s" % (b["id"], b["who"], b["beat"], len(b["text"]) / 12.4))
