#!/usr/bin/env python3
"""VO-এর দৈর্ঘ্য অনুযায়ী টাইমলাইন ওয়ার্প-টেবিল তৈরি করে।

আউটপুট: src/lib/timeline.json  — {oldTotal, total, anchors: [[old_t, new_t], ...]}
anchor-গুলোর মাঝে পিসওয়াইজ-লিনিয়ার; StageFrame/compose/make_audio সবাই এই টেবিল
দিয়ে পুরনো (স্ক্রিপ্ট) সময় → নতুন (ভিডিও) সময় ম্যাপ করে।
"""
import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

spec = importlib.util.spec_from_file_location("ma", os.path.join(HERE, "make_audio.py"))
ma = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ma)

MAX_SPEED = 1.12   # এর বেশি দ্রুত করব না
MAX_SLOW = 1.08    # এতটাই ধীর করা যাবে (কম = শান্ত)
FLOOR = 0.90       # উইন্ডো এর চেয়ে বেশি ছোট করব না


def main():
    files = sorted([f for f in os.listdir(os.path.join(ROOT, "assets", "vo")) if f.endswith(".mp3")])
    assert len(files) == len(ma.LINES), (len(files), len(ma.LINES))
    anchors = [[0.0, 0.0]]
    prev_old, prev_new = 0.0, 0.0
    rows = []
    for l, f in zip(ma.LINES, files):
        x = ma.decode(os.path.join(ROOT, "assets", "vo", f))
        nat = len(ma.tighten(x)) / ma.SR
        win = l["t1"] - l["t0"]
        need = max(nat / MAX_SPEED, win * FLOOR)
        need = max(need, nat / MAX_SPEED)
        S = prev_new + (l["t0"] - prev_old)
        E = S + need
        anchors += [[round(l["t0"], 4), round(S, 4)], [round(l["t1"], 4), round(E, 4)]]
        rows.append((l["who"], l["t0"], l["t1"], win, nat, need, nat / need))
        prev_old, prev_new = l["t1"], E
    total = prev_new + (90.0 - prev_old)
    anchors.append([90.0, round(total, 4)])
    # মনোটোনিক কিনা যাচাই
    for i in range(1, len(anchors)):
        assert anchors[i][0] > anchors[i - 1][0] - 1e-6, anchors[i]
        assert anchors[i][1] >= anchors[i - 1][1] - 1e-6, anchors[i]
    out = {"oldTotal": 90.0, "total": round(total, 4), "anchors": anchors}
    p = os.path.join(ROOT, "src", "lib", "timeline.json")
    with open(p, "w") as f:
        json.dump(out, f, indent=1)
    for r in rows:
        print("%-8s %6.2f→%6.2f  win %5.2f  nat %5.2f  new %5.2f  tempo ×%.2f" % r)
    print("total %.2f s → %d frames @60fps" % (total, int(round(total * 60))))
    print("wrote", p)


if __name__ == "__main__":
    main()
