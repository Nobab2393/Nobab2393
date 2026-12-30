"""রাত দুইটার ঘোষণা — ভূত এফএম, পার্ট ১/৩.

A live late-night show. One caller, one unplugged radio, one announcement a night, and a voice she
has heard every night for ten years without recognising it — until she hears it on the radio, live,
coming out of a man who is sitting three metres from a radio that is switching itself on.

Ten lines, ten clips (`audio/<id>.mp3`). Three voices: the RJ (clean), the caller (phone), and the
announcer (the RJ's voice, filtered — which is the whole point).
"""

TITLE = "রাত দুইটার ঘোষণা"
SUBTITLE = "ভূত এফএম · পার্ট ১"
SHOW = "রাতের আড্ডা এফএম ১০৩.৩ · লাইভ"

BEATS = [
    dict(id="b01", who="rj", beat="হুক", onair="02:00", text=
         "শুভ রাত্রি, রাতজাগা বন্ধুরা। আমি আরজে নিশুত, আপনাদের প্রিয় রাতের আড্ডা এফএম ১০৩.৩ থেকে। "
         "আজ একজন কলার এমন একটা কথা বলেছেন, যা শুনে আমি লাইভ শো থামিয়ে দিয়েছি।"),

    dict(id="b02", who="rj", beat="কল সংযোগ", onair="02:01", text=
         "লাইনে আছেন মিতু, কিশোরগঞ্জ থেকে। বলুন মিতু, শুনছি।"),

    dict(id="b03", who="mitu", beat="ব্যাটারিহীন রেডিও", onair="02:02", text=
         "ভাইয়া, আমার নানুবাড়িতে একটা পুরোনো ফিলিপস রেডিও আছে। তার ব্যাটারি নেই, তার নেই — "
         "বছর দশেক ধরে নষ্ট। কিন্তু প্রতি রাতে ঠিক দুইটায় ওটা নিজে নিজে চালু হয়। "
         "স্ট্যাটিকের মধ্যে একজন পুরুষ কণ্ঠ বলে — শুভ রাত্রি, আজ রাতের ঘোষণা।"),

    dict(id="b04", who="mitu", beat="নাম পড়া", onair="02:03", text=
         "ঘোষণায় শুধু একটা নাম পড়া হয়। প্রথম রাতে পড়ল, হাসেম মাঝি। সকালে খবর এল, "
         "হাসেম মাঝি নদীতে ডুবে মরেছেন। দ্বিতীয় রাতে, জরিনা বেওয়া। সকালে তার লাশ পাওয়া গেল ঘরে।"),

    dict(id="b05", who="mitu", beat="নানুর সতর্কবার্তা", onair="02:04", text=
         "আমি নানুকে বললাম। নানু শুধু ফ্যাকাশে মুখে বললেন — ওই রেডিও যে বছর তোর নানা মারা গেল, "
         "সেই রাতেই প্রথম বেজেছিল। আমরা তারপর ওটা আর কাউকে ধরতে দিইনি।"),

    dict(id="b06", who="mitu", beat="তৃতীয় রাত", onair="02:05", pause_after=2.0, text=
         "তৃতীয় রাতে ঘোষণায় পড়া হলো, আছিয়া খাতুন। মৃত্যুর তালিকায় তিন নম্বর নাম। "
         "ভাইয়া… আছিয়া খাতুন আমার নানুর নাম।"),

    dict(id="b07", who="mitu", beat="নানুর শেষ রাত", onair="02:06", text=
         "আমি নানুকে সারারাত জড়িয়ে ধরে রাখলাম। দুইটা বাজতেই রেডিওর কণ্ঠটা বলল — "
         "আছিয়া খাতুন, সময় হয়েছে। আর তখন নানু ফিসফিস করে বললেন, মিতু, ওই গলাটা আমি চিনি। "
         "এটা তোর নানার গলা না। ওটা একজন রেডিও ঘোষকের গলা। পরদিন ভোরে নানু আর উঠলেন না।"),

    dict(id="b08", who="rj", beat="আপনি কেন", onair="02:07", text=
         "মিতু… কিন্তু আপনি আমাকে এই গল্পটা কেন বলছেন?"),

    dict(id="b09", who="mitu", beat="স্বীকারোক্তি", onair="02:08", pause_before=2.0, text=
         "ভাইয়া, গত রাতে রেডিওতে যে কণ্ঠ শুনেছি, আমি সেটা এতদিন চিনতে পারিনি। আজ আপনার শো শুনে "
         "চিনলাম। ওই ঘোষকের গলাটা… হুবহু আপনার।"),

    dict(id="b10", who="radio", beat="ঘোষণা", onair="02:09", text=
         "শুভ রাত্রি… আজ রাতের ঘোষণা। আরজে নিশুত রহমান…"),
]

END_CARD = "রেডিওতে এই কণ্ঠ কার?"
END_CARD2 = "পার্ট ২ আসছে"
END_SUB = "ON AIR ● 02:00"

VOICES = {"rj": "voice-52", "mitu": "voice-53", "radio": "voice-52"}

CAST = {
    "rj": dict(name="আরজে নিশুত", role="৩২ · রাতের আড্ডা এফএম ১০৩.৩"),
    "mitu": dict(name="মিতু", role="২২ · কিশোরগঞ্জ · কলার"),
    "nana": dict(name="আছিয়া খাতুন", role="নানু · তালিকার তিন নম্বর নাম"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d lines, %d chars, ~%.1f s of speech" % (len(BEATS), n, n / 10.4))
    for b in BEATS:
        print("%-4s %-9s %-16s %s…" % (b["id"], b["who"], b["beat"], b["text"][:34]))
