"""সাত মিনিট পরে — part 2 of 3. Narration script, beat by beat.

Naeem ran. The gate is locked from the outside, camera one shows an empty chair — and camera four
in the lobby shows him already on the floor, with the woman in white standing in front of him.
Rahim's notebook explains the rest: a thirteenth floor, a lift, a witness.

Ten beats, one TTS clip each (`audio/<id>.mp3`). `left` is the red countdown at the head of the
beat; it runs down to the next beat's value, so the numbers on screen are the script's numbers.
"""

TITLE = "সাত মিনিট পরে"
SUBTITLE = "নীলাচল টাওয়ার · পার্ট ২"
PART = "পার্ট ২ · সাক্ষী"

BEATS = [
    dict(id="b01", card=None, stamp="03:07:18", cam="CAM 01 · GUARD ROOM", beat="হুক", left=405,
         text="আমি ভাবলাম, ভাগ্য বদলানো কঠিন কিছু না — শুধু চেয়ার থেকে উঠলেই হলো। "
              "কিন্তু জানতাম না, ভাগ্য যত বদলায়, ক্যামেরা তত ভয়ংকর দেখায়।"),

    dict(id="b02", card=None, stamp="03:07:41", cam="CAM 02 · MAIN GATE", beat="মেইন গেট", left=320,
         text="আমি একদৌড়ে মেইন গেটে গেলাম। গেটে তালা। বাইরে থেকে। অথচ বাইরে কেউ নেই।"),

    dict(id="b03", card=None, stamp="03:08:02", cam="CAM 01 · GUARD ROOM", beat="ফাঁকা চেয়ার", left=272,
         text="এক নম্বর ক্যামেরা চালালাম। স্ক্রিনে সেই চেয়ারটা ফাঁকা। "
              "আমি হেসে ফেললাম — বদলে ফেলেছি!"),

    dict(id="b04", card=None, stamp="03:08:19", cam="CAM 04 · LOBBY", beat="লবি", left=238,
         text="কিন্তু চোখ পড়ল লবির চার নম্বর ক্যামেরায়। সময় তিনটে সাত। আমি মেঝেতে পড়ে আছি। "
              "সাদা শাড়ির মূর্তিটা এবার আমার ঠিক সামনে। জায়গা বদলেছে, মৃত্যু বদলায়নি।"),

    dict(id="b05", card=None, stamp="03:09:05", cam="CAM 01 · GUARD ROOM", beat="খাতা", left=164,
         text="গার্ড রুমে ফিরে ড্রয়ারের তলায় একটা খাতা পেলাম — রহিম ভাইয়ের হাতের লেখা। "
              "প্রথম রাতে নিজের মৃত্যু দেখলাম। পালালাম। দ্বিতীয় রাতে আবার। ছয় রাত পালিয়েছি, "
              "ও প্রতিবার আরও কাছে এসেছে।"),

    dict(id="b06", card=None, stamp="03:09:48", cam="CAM 09 · LIFT SHAFT", beat="শেফালী", left=125,
         text="পরের পাতায় — এই বিল্ডিংয়ে তেরো তলা ছিল। লিফট ছিঁড়ে মারা যান মালিকের স্ত্রী, শেফালী। "
              "মালিক তেরো তলা সিল করে দেন। কিন্তু শেফালী রোজ রাত তিনটায় লিফট চালান। "
              "তিনি কাউকে মারেন না — শুধু একজন সাক্ষী খোঁজেন।"),

    dict(id="b07", card=None, stamp="03:10:22", cam="CAM 01 · GUARD ROOM", beat="শেষ পাতা", left=90,
         text="খাতার শেষ পাতায়, কাঁপা হাতে — সপ্তম রাতে আমি আর পালাইনি। আমি তেরো তলায় গিয়েছিলাম। "
              "আর নিচে, লাল কালিতে — ক্যামেরাটা তোকে দেখাচ্ছে না, নাঈম। ও তোকে দেখছে।"),

    dict(id="b08", card=None, stamp="03:10:51", cam="CAM 01 · GUARD ROOM", beat="আমার নাম", left=72,
         text="আমার শরীর বরফ হয়ে গেল। খাতায় আমার নাম লেখা কেন? রহিম ভাই তো আমাকে কখনো দেখেননি।"),

    dict(id="b09", card=None, stamp="03:11:20", cam="CAM 07 · LIFT CAR", beat="পেছনে তাকাও", left=34,
         text="কাঁপতে কাঁপতে সাত নম্বর ক্যামেরায় চোখ রাখলাম। মূর্তিটা ধীরে ঘুরল। "
              "ক্যামেরার দিকে তাকিয়ে ঠোঁট নাড়ল। আমি পড়ে ফেললাম — পেছনে তাকাও।"),

    dict(id="b10", card=None, stamp="03:11:44", cam="CAM 01 · GUARD ROOM", beat="কাঁধের ওপর", left=10,
         text="ঘুরে দেখলাম — সিলিংয়ের কোণে পুরোনো একটা ক্যামেরা, লাল আলো জ্বলছে, তার নেই। "
              "আর মনিটরে যে অ্যাঙ্গেল দেখছিলাম, সেটা এই ক্যামেরার না। সেটা আমার ঠিক কাঁধের ওপর থেকে।"),
]

END_CARD = "ক্যামেরাটা কার চোখ দিয়ে দেখছিল?"
END_SUB = "পার্ট ৩ আসছে"

# the line the figure's lips make, drawn on the monitor in red
SPOKEN = dict(beat="b09", text="পেছনে তাকাও")

CAST = {
    "naeem": dict(name="নাঈম", role="২৯ · নাইট গার্ড · পালাচ্ছে"),
    "rahim": dict(name="রহিম", role="নিখোঁজ গার্ড · খাতার লেখক"),
    "figure": dict(name="শেফালী", role="সাদা শাড়ি · ২০০৩ · সাক্ষী খোঁজেন"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d beats, %d chars, ~%.1f s at 10.4 chars/s" % (len(BEATS), n, n / 10.4))
    for b in BEATS:
        print("%-4s %-16s left %3ds  %s" % (b["id"], b["beat"], b["left"], b["text"][:44] + "…"))
