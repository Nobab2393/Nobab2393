#!/usr/bin/env python3
"""মর্গের লিফটে ৩ নম্বর যাত্রী — VO-চালিত টাইমলাইন (২৪ fps)।

প্রতিটি beat-এর VO ফাইলের আসল দৈর্ঘ্য মেপে নতুন টাইমলাইন বানায়।
VO কখনো ১×-এর বেশি স্ট্রেচ হয় না; বরং beat/scene-এর দৈর্ঘ্য VO-কে মানে।
আউটপুট: src/lib/timeline.json
"""
import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VO = os.path.join(ROOT, "assets", "vo")
FPS = 24

# beat id -> সম্ভাব্য ভয়েস ফাইল (প্রথমটা পাওয়া গেলেই ব্যবহার)
VOICE_MAP = {
    "beat-hook-1": ["s1.mp3"],
    "beat-buildup-1": ["s2a.mp3", "beats/beat-buildup-1.wav"],
    "beat-buildup-2": ["s2b.mp3", "beats/beat-buildup-2.wav"],
    "beat-buildup-3": ["s2c.mp3", "beats/beat-buildup-3.wav"],
    "beat-open-1": ["s3a.mp3", "beats/beat-open-1.wav"],
    "beat-open-2": ["s3b.mp3", "beats/beat-open-2.wav"],
    "beat-reveal-1": ["s4a.mp3", "beats/beat-reveal-1.wav"],
    "beat-reveal-silence": [],
    "beat-reveal-2": ["s4b.mp3", "beats/beat-reveal-2.wav"],
    "beat-ending-1": [],
    "beat-ending-whisper": ["s5_whisper.mp3"],
    "beat-ending-card": ["s5c.mp3"],
}

SILENCE_LEN = {"beat-reveal-silence": 2.2, "beat-ending-1": 2.8}
# লোডশেডিংয়ের পর VO শুরুর আগে সত্যিকারের অন্ধকার-নীরবতা
EXTRA_LEAD = {"beat-open-1": 1.6}
LEAD = 0.45
TAIL = 0.60
MIN_BEAT = 1.0

FF = subprocess.run(
    [sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
    capture_output=True, text=True,
).stdout.strip()


def dur_of(path):
    out = subprocess.run([FF, "-i", path], capture_output=True, text=True).stderr
    for line in out.splitlines():
        if "Duration:" in line:
            h, m, s = line.split("Duration:")[1].split(",")[0].strip().split(":")
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0


def main():
    seed = json.load(open("/tmp/perf_seed.json"))
    scenes_out, cursor = [], 0.0
    missing = []
    for sc_i, sc in enumerate(seed, start=1):
        beats_out = []
        for b in sc["beats"]:
            cands = VOICE_MAP.get(b["id"], [])
            fname = next((c for c in cands if os.path.exists(os.path.join(VO, c))), None)
            if fname:
                path = os.path.join(VO, fname)
                vlen = dur_of(path)
                start = cursor + LEAD + EXTRA_LEAD.get(b["id"], 0.0)
                end = start + vlen + TAIL
                b0 = cursor if EXTRA_LEAD.get(b["id"]) else start - LEAD
                beats_out.append(
                    {"id": b["id"], "new0": round(b0, 3),
                     "new1": round(end, 3), "vo": fname,
                     "voStart": round(start, 3), "voDur": round(vlen, 3)}
                )
            elif cands:
                missing.append(b["id"])
                est = max(MIN_BEAT, len(b.get("voText", "")) / 13.0 + 1.2)
                beats_out.append({"id": b["id"], "new0": round(cursor, 3),
                                  "new1": round(cursor + est, 3), "vo": None,
                                  "voStart": None, "voDur": None, "estimated": True})
            else:
                ln = SILENCE_LEN.get(b["id"], 1.6)
                beats_out.append({"id": b["id"], "new0": round(cursor, 3),
                                  "new1": round(cursor + ln, 3), "vo": None,
                                  "voStart": None, "voDur": None})
            cursor = beats_out[-1]["new1"]
        scenes_out.append({"i": sc_i, "code": sc["code"],
                           "new0": round(beats_out[0]["new0"], 3),
                           "new1": round(beats_out[-1]["new1"], 3),
                           "beats": beats_out})

    total = round(cursor + 1.0, 3)
    tl = {"fps": FPS, "total": total, "scenes": scenes_out}
    out = os.path.join(ROOT, "src", "lib", "timeline.json")
    json.dump(tl, open(out, "w"), indent=1)

    for s in scenes_out:
        print("scene %d %-13s %6.2f → %6.2f  (%.2fs)" %
              (s["i"], s["code"], s["new0"], s["new1"], s["new1"] - s["new0"]))
        for b in s["beats"]:
            print("   %-22s %6.2f → %6.2f%s" %
                  (b["id"], b["new0"], b["new1"],
                   ("  VO " + b["vo"] + " %.2fs" % b["voDur"]) if b["vo"] else "  [silence]"))
    print("TOTAL %.2fs @ %d fps = %d frames" % (total, FPS, int(round(total * FPS))))
    if missing:
        print("!! MISSING VO:", ", ".join(missing))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
