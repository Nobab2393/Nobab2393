"""রাত দুইটার ঘোষণা — ভূত এফএম, পার্ট ২/৩ · «আর্কাইভের টেপ».

Part 1 ended with the RJ hearing his own voice announce his own name. Part 2 is the paperwork
afterwards: a number that was cut off in 2010, a peon who whispers instead of answering, a tape
with a red label, and a man on that tape who has the RJ's throat and says he built the radio.

Fifteen lines, fifteen clips (`audio/<id>.mp3`). Five speakers, three voices:

    rj / rahmat / jalil  →  voice-52   (rahmat is the tape, jalil is the old man — filters)
    ivr / mitu           →  voice-53   (the recorded operator, the caller from part 1)

The whole twist of the series rests on rahmat being the RJ's voice played back on tape, so the
filter, not the actor, has to do the ageing.
"""

TITLE = "রাত দুইটার ঘোষণা"
SUBTITLE = "ভূত এফএম · পার্ট ২"
SHOW = "আর্কাইভ · ২০১০ · সম্প্রচার বন্ধ করা হয়েছে"

BEATS = [
    dict(id="b01", who="rj", beat="হুক", onair="02:05", text=
         "রেডিওতে আমার নিজের নাম শোনার পর বুঝলাম, মৃত্যুর ঘোষণা আমি আগেও পড়েছি। "
         "শুধু জানতাম না, সেই গলাটা আমারই।"),

    dict(id="b02", who="rj", beat="কল লগ", onair="02:05", text=
         "আমি কল লগ খুললাম। মিতুর নম্বরে রিং করলাম।"),

    dict(id="b03", who="ivr", beat="নম্বর বন্ধ", onair="02:06", pause_before=0.35, text=
         "আপনার ডায়াল করা নম্বরটি দুই হাজার দশ সাল থেকে বন্ধ আছে।"),

    dict(id="b04", who="rj", beat="দশ বছর", onair="02:06", pause_after=0.5, text=
         "দুই হাজার দশ? অথচ মিতু আমার সঙ্গে মিনিট দশেক আগে কথা বলেছে।"),

    dict(id="b05", who="rj", beat="জলিল চাচা", onair="02:07", text=
         "স্টুডিওর বাইরে এসে নাইট পিয়ন জলিল চাচাকে ডাকলাম। চাচা আমার মুখের দিকে তাকিয়ে "
         "ফিসফিস করে বললেন,"),

    dict(id="b06", who="jalil", beat="পুরোনো ঘোষক", onair="02:07", pause_before=0.3, text=
         "বাবা, তুমি ওই রেডিওটা চালু করেছ? এই স্টুডিওর পুরোনো ঘোষক রহমত আলী ওটা চালু করে "
         "মারা গিয়েছিলেন।"),

    dict(id="b07", who="rj", beat="আর্কাইভ", onair="02:08", text=
         "আমরা আর্কাইভ রুমে গেলাম। শেলফের শেষ মাথায় একটা টেপ, লাল কালিতে লেখা — "
         "দুই হাজার দশ, রাত দুটো, সম্প্রচার বন্ধ করা হয়েছে। টেপটা প্লেয়ারে চালালাম।"),

    dict(id="b08", who="rj", beat="আমার গলা", onair="02:09", pause_after=2.0, text=
         "স্ট্যাটিকের ভেতর থেকে একটা কণ্ঠ ভেসে এল। গভীর, মসৃণ, মখমলে। আমার গলা।"),

    dict(id="b09", who="rahmat", beat="টেপ · রহমত", onair="02:09", pause_before=0.4, text=
         "শুভ রাত্রি, বন্ধুরা। আমি আরজে রহমত। আজ লাইনে আছে কিশোরগঞ্জ থেকে একটা ছোট্ট মেয়ে, মিতু।"),

    dict(id="b10", who="rj", beat="একই কথা", onair="02:10", text=
         "আমার হাত থেমে গেল। কারণ মিতুর কণ্ঠ ভেসে এল — ঠিক আজকের মতোই। একই কথা, একই কান্না।"),

    dict(id="b11", who="mitu", beat="টেপে মিতু", onair="02:10", pause_before=0.4, text=
         "ভাইয়া, নানুর নাম পড়া হলো।"),

    dict(id="b12", who="rahmat", beat="আমিই বানিয়েছি", onair="02:11", pause_before=0.4, text=
         "মিতু, তুমি যা বলছ আমি সবই জানি। কারণ ওই রেডিওটা আমিই বানিয়েছিলাম। "
         "ওটা মৃতদের কথা বলে না — জীবিতদের নাম মুছে ফেলে।"),

    dict(id="b13", who="jalil", beat="ছেলের ছবি", onair="02:12", pause_before=0.4, text=
         "বাবা, ওই রাতে রহমত স্যারের লাশ আমি বের করেছিলাম। গলায় হেডফোনের তার জড়ানো। "
         "আর মুখে একটা ছোট্ট ছেলের ছবি।"),

    dict(id="b14", who="rahmat", beat="শেষ কথা", onair="02:13", pause_before=0.6, text=
         "নিশুত, বাবা। যদি কোনোদিন এই টেপ শোনিস — রেডিওর ঘোষণা কখনো পড়িস না। ওটা তোর "
         "নামেই আসবে। কারণ তোর মা আমাকে মিথ্যা বলেছিল।"),

    dict(id="b15", who="mitu", beat="ক্লিফহ্যাঙ্গার", onair="02:13", pause_before=3.0, text=
         "ভাইয়া, আপনি টেপটা পুরো শোনেননি। আসল ঘোষণা আজ রাতে পড়া হবে। তবে আপনার নাম নয়।"),
]

END_CARD = "আসল ঘোষণা কার নাম?"
END_CARD2 = "পার্ট ৩ আসছে"
END_SUB = "ON AIR ● 02:13"

VOICES = {"rj": "voice-52", "rahmat": "voice-52", "jalil": "voice-52",
          "ivr": "voice-53", "mitu": "voice-53"}

CAST = {
    "rj": dict(name="আরজে নিশুত", role="৩২ · রাতের আড্ডা এফএম ১০৩.৩"),
    "rahmat": dict(name="রহমত আলী", role="২০১০-এর ঘোষক · টেপে, মৃত"),
    "jalil": dict(name="জলিল চাচা", role="নাইট পিয়ন · তেত্রিশ বছর ধরে"),
    "mitu": dict(name="মিতু", role="২২ · কিশোরগঞ্জ · টেপে"),
}

if __name__ == "__main__":
    n = sum(len(b["text"]) for b in BEATS)
    print("%d lines, %d chars, ~%.1f s of speech" % (len(BEATS), n, n / 8.8))
    for b in BEATS:
        print("%-4s %-7s %-18s %s…" % (b["id"], b["who"], b["beat"], b["text"][:34]))
