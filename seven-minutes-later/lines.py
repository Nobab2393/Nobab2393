"""সাত মিনিট পরে — part 1 of 3. Narration script, beat by beat.

Naeem, night guard, Nilachal Tower. One narrator throughout (male). The picture is a CCTV feed:
green, grainy, time-stamped, and it is seven minutes ahead of the wall clock.

Ten beats, one TTS clip each (`audio/<id>.mp3`); `trim.py` takes the dead air off the head,
`plan.py` measures the rest and snaps every cut into a real pause.
"""

TITLE = "সাত মিনিট পরে"
SUBTITLE = "নীলাচল টাওয়ার · পার্ট ১"

BEATS = [
    dict(id="b01", card=None, stamp="03:07:14", cam="CAM 01 · GUARD ROOM", beat="হুক",
         text="আমি সিসিটিভিতে নিজের লাশ দেখেছি। চেয়ারে বসা, চোখ খোলা। "
              "আর ক্যামেরার সময় বলছে, ঘটনাটা এখনো ঘটেনি।"),

    dict(id="b02", card=None, stamp="02:41:08", cam="CAM 01 · GUARD ROOM", beat="নাইট ডিউটি",
         text="আমি নাঈম। নাইট গার্ড, নীলাচল টাওয়ার, বারো তলা। আগের গার্ড রহিম ভাই "
              "তিন সপ্তাহ আগে হঠাৎ নিখোঁজ হয়ে গেছেন।"),

    dict(id="b03", card=None, stamp="02:44:52", cam="CAM 01 · GUARD ROOM", beat="হলুদ কাগজ",
         text="মনিটরের নিচে হলুদ কাগজে ওঁর হাতের লেখা পেলাম, রাত তিনটার পর সাত নম্বর ক্যামেরা "
              "দেখবি না। আমি হেসে ফেললাম।"),

    dict(id="b04", card=None, stamp="02:47:03", cam="CAM 04 · LIFT LOBBY", beat="বোতাম",
         text="লিফটের বোতামে বারোর ওপরে একটা টেপ মোড়ানো ফাঁকা জায়গা। এই বিল্ডিংয়ে তেরো তলা নেই। "
              "অথচ বোতামের গর্তটা আছে।"),

    dict(id="b05", card=None, stamp="02:53:00", cam="CAM 07 · LIFT CAR", beat="সাত নম্বর ক্যামেরা",
         text="রাত দুটো বেজে তিপ্পান্ন। কৌতূহল জিতে গেল। আমি সাত নম্বর ক্যামেরা, লিফটের ভেতরের "
              "ফুটেজ, চালু করলাম।"),

    dict(id="b06", card="সাত মিনিট এগিয়ে", stamp="03:00:00", cam="CAM 07 · LIFT CAR", beat="সময়ের ফারাক",
         text="লিফট ফাঁকা। কিন্তু স্ক্রিনের কোণে সময় লেখা, তিনটে। আমার হাতঘড়িতে তখনও দুটো বেজে "
              "তিপ্পান্ন। সিসিটিভির ঘড়ি সাত মিনিট এগিয়ে।"),

    dict(id="b07", card=None, stamp="03:00:04", cam="CAM 07 · LIFT CAR", beat="বারোর পরে",
         text="ভাবলাম, মেশিনের গোলমাল। ঠিক তখনই লিফটের দরজা বন্ধ হলো। কেবিন উঠতে শুরু করল। "
              "এক... দুই... তিন... বারো... আর বারোর পরেও থামল না।"),

    dict(id="b08", card=None, stamp="02:59:59", cam="CAM 04 · LIFT LOBBY", beat="প্রমাণ",
         text="আমি ঘড়ির দিকে তাকিয়ে রইলাম। চুয়ান্ন... পঞ্চান্ন... ছাপ্পান্ন... ঊনষাট... "
              "ঠিক তিনটে বাজতেই সামনের প্যানেলের আলো জ্বলে উঠল। এক... দুই... বারো... "
              "একদম একইভাবে।"),

    dict(id="b09", card=None, stamp="03:03:26", cam="CAM 01 · GUARD ROOM", beat="ভবিষ্যৎ",
         text="আমার গলা শুকিয়ে গেল। এই ক্যামেরা ভবিষ্যৎ দেখাচ্ছে। আমি কাঁপা হাতে এক নম্বর ক্যামেরা "
              "চালালাম, আমার নিজের গার্ড রুম।"),

    dict(id="b10", card="আর ঠিক সাত মিনিট", stamp="03:07:14", cam="CAM 01 · GUARD ROOM", beat="ক্লিফহ্যাঙ্গার",
         text="স্ক্রিনে সময়, তিনটা সাত। আমি চেয়ারে বসে আছি। মাথা পেছনে হেলানো, চোখ খোলা, নড়ছি না। "
              "আর আমার ঠিক পেছনে একটা সাদা শাড়ি পরা মূর্তি, মাথা প্রায় ছাদ ছুঁয়েছে। "
              "আমি ঘড়ি দেখলাম, তিনটে। আমার হাতে সময় আছে, ঠিক সাত মিনিট।"),
]

END_CARD = "সাত মিনিটে নাঈম কি নিজের ভাগ্য বদলাতে পারবে?"
END_SUB = "পার্ট ২ আসছে"

CAST = {
    "naeem": dict(name="নাঈম", role="২৯ · নাইট গার্ড"),
    "rahim": dict(name="রহিম", role="নিখোঁজ গার্ড · কাগজে রেখে যাওয়া"),
    "figure": dict(name="সাদা শাড়ি", role="মাথা ছাদ ছুঁয়েছে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d beats, %d chars, ~%.1f s at 10.4 chars/s" % (len(BEATS), n, n / 10.4))
    for b in BEATS:
        print("%-4s %-18s %s" % (b["id"], b["beat"], b["text"][:40] + "…"))
