"""সাত মিনিট পরে — part 3 of 3 (final). Narration script, beat by beat.

Rahim is standing behind him, with a small red light where his left eye used to be. What he says
explains the whole series: a witness who sees the truth and dies before telling it becomes a
camera. The thirteenth floor is not a ghost story, it is a wall. Naeem testifies — and is released.
Then, one night later, his own phone's camera switches itself on.

Eleven beats, one TTS clip each (`audio/<id>.mp3`). `left` is the red countdown at the head of the
beat. Rahim's line (b03) is the only clip the score processes — the same voice, a hard echo.
"""

TITLE = "সাত মিনিট পরে"
SUBTITLE = "নীলাচল টাওয়ার · পার্ট ৩"
PART = "পার্ট ৩ · সাক্ষ্য"

BEATS = [
    dict(id="b01", card=None, stamp="03:12:00", cam="CAM 01 · GUARD ROOM", beat="হুক", left=240,
         text="আমি ভাগ্য বদলাতে পারিনি। শুধু বুঝেছি — ভূত আমাকে মারতে আসেনি। "
              "সে এসেছিল, আমাকে দিয়ে একটা কথা বলাতে।"),

    dict(id="b02", card=None, stamp="03:12:11", cam="CAM 01 · GUARD ROOM", beat="রহিম ভাই", left=213,
         text="আমি ঘুরে দাঁড়ালাম। পেছনে রহিম ভাই। গাল বসা, চোখ ফ্যাকাশে — "
              "বাঁ চোখের জায়গায় ছোট একটা লাল আলো।"),

    dict(id="b03", card=None, stamp="03:12:24", cam="CAM 01 · GUARD ROOM", beat="ক্যামেরা", left=190,
         voice="rahim",
         text="ভয় পাস না, নাঈম। আমিই সাত নম্বর ক্যামেরা। যে সাক্ষী সত্য দেখে, বলার আগে মরে যায় — "
              "সে-ই ক্যামেরা হয়ে আটকে থাকে। আমি ভবিষ্যৎ দেখাইনি, সময় দিচ্ছিলাম। "
              "শেফালী কাউকে মারে না — শুধু চায়, কেউ তার কথা শুনুক।"),

    dict(id="b04", card=None, stamp="03:13:02", cam="CAM 09 · LIFT SHAFT", beat="তেরো তলা", left=140,
         text="লিফটের দরজা নিজে থেকেই খুলল। বারোর ওপরের টেপ-মোড়া বোতামটা জ্বলে উঠল। তেরো তলা। "
              "ধুলো, অন্ধকার — আর শেষে নতুন সিমেন্টের একটা দেয়াল।"),

    dict(id="b05", card=None, stamp="03:13:41", cam="CAM 09 · LIFT SHAFT", beat="কেউ কি শুনছে", left=112,
         text="দেয়ালে আঁচড়ের দাগ। ভেতর থেকে। আর ভেতর থেকে, খুব ক্ষীণ কণ্ঠে কেউ জিজ্ঞেস করল — "
              "কেউ কি শুনছে?"),

    dict(id="b06", card=None, stamp="03:13:58", cam="CAM 09 · LIFT SHAFT", beat="সত্য", left=95,
         text="শেফালী লিফটে পড়ে মরেননি। তিনি বেঁচে ছিলেন। আর তাঁর স্বামী, যে বলেছিল দুর্ঘটনা — "
              "তাঁকে জ্যান্ত দেয়ালে গেঁথেছিল।"),

    dict(id="b07", card=None, stamp="03:14:26", cam="PHONE · REC", beat="সাক্ষ্য", left=70,
         text="ফোনের ক্যামেরা চালু করে দেয়ালের দিকে ধরলাম। কাঁপা গলায় বললাম — আমি নাঈম, আমি দেখেছি। "
              "শেফালী বেগম এই দেয়ালের ভেতরে। আমি সবাইকে বলব।"),

    dict(id="b08", card=None, stamp="03:14:55", cam="CAM 09 · LIFT SHAFT", beat="দীর্ঘশ্বাস", left=15,
         text="ওপাশ থেকে একটা দীর্ঘশ্বাস ভেসে এল। ভারী, ক্লান্ত — আর মুক্ত। ঘড়িতে পনেরো সেকেন্ড। "
              "লিফটে দৌড়ে উঠলাম। রহিম ভাই ফিসফিস করে বললেন — আমি বলতে পারিনি, তুই পারলি।"),

    dict(id="b09", card=None, stamp="03:15:00", cam="CAM 02 · MAIN GATE", beat="ভোর", left=0,
         text="ভোরে পুলিশ দেয়াল ভাঙল। ভেতরে শেফালীর কঙ্কাল, হাতে সোনার চুড়ি। "
              "মালিক হারুন চৌধুরী গ্রেপ্তার, বাইশ বছর পর। রহিম ভাইয়ের লাশ মিলল শাফটের তলায়। "
              "সাত নম্বর ক্যামেরা আর চালু হয়নি।"),

    dict(id="b10", card=None, stamp="11:40:02", cam="PHONE · FRONT CAM", beat="নতুন চাকরি", left=0,
         text="নতুন চাকরি নিয়েছি, দিনের বেলার। সব ঠিক ছিল — গতকাল রাত পর্যন্ত। "
              "রাত তিনটায় আমার ফোনের ক্যামেরা নিজে থেকে চালু হলো।"),

    dict(id="b11", card=None, stamp="03:07:00", cam="PHONE · FRONT CAM", beat="আরেকজন সাক্ষী", left=0,
         text="স্ক্রিনে সময়, তিনটে সাত। একজন অচেনা লোক, ঘুমন্ত চেয়ারে। আর তার পেছনে সাদা শাড়ি। "
              "ফোনের কোণে লাল আলো জ্বলছে। আর আমার বাঁ চোখে অদ্ভুত একটা ঝিলিক।"),

    dict(id="b12", card=None, stamp="03:07:14", cam="PHONE · FRONT CAM", beat="সরাসরি প্রশ্ন", left=0,
         text="তাহলে বলুন — আপনার ফোনের সামনের ক্যামেরার লাল আলোটা কি এই মুহূর্তে জ্বলছে?"),
]

END_CARD = "আপনার ফোনের সামনের ক্যামেরার"
END_CARD2 = "লাল আলোটা কি এখন জ্বলছে?"
END_SUB = "REC ● 03:07"

# the line the finish leaves on screen, in red
SPOKEN = dict(beat="b12", text="")   # nothing is captioned: the end card says it in red

CAST = {
    "naeem": dict(name="নাঈম", role="২৯ · সাক্ষী · এখন ক্যামেরা"),
    "rahim": dict(name="রহিম", role="নিখোঁজ গার্ড · ৭ নম্বর ক্যামেরা"),
    "figure": dict(name="শেফালী", role="২০০৩ · দেয়ালের ভেতরে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d beats, %d chars, ~%.1f s at 10.4 chars/s" % (len(BEATS), n, n / 10.4))
    for b in BEATS:
        print("%-4s %-16s left %3ds  %s" % (b["id"], b["beat"], b["left"], b["text"][:42] + "…"))
