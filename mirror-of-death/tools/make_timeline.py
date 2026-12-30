#!/usr/bin/env python3
"""VO-র দৈর্ঘ্য অনুযায়ী সিন-টাইমলাইন টেনে দেয় → src/lib/timeline.json

প্রতিটি সিনের দৈর্ঘ্য বাড়ানো/কমানো হয় যাতে VO ০.৯৩–১.০৫× টেম্পোতেই ধরে।
বিট, ক্যামেরা, সাবটাইটেল সব একই ফ্যাক্টরে স্কেল হয় (entry.ts করে)।
"""
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

spec = importlib.util.spec_from_file_location(
    "ma", "/home/user/Nobab2393/doomsday-iron-man/tools/make_audio.py")
ma = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ma)

MAX_SPEED = 1.05   # VO এর চেয়ে বেশি দ্রুত করব না
FLOOR = 0.93       # সিন এর চেয়ে ৭%+ ছোট করব না


def main():
    src = open(os.path.join(ROOT, "src", "lib", "story-seed.ts"), encoding="utf-8").read()
    block = src[src.index("export const DEFAULT_SCENES"):]
    scenes = []
    for m in re.finditer(r'orderIndex: (\d+),\s*title: "(.*?)",\s*startSec: ([\d.]+),\s*endSec: ([\d.]+)',
                         block, re.S):
        scenes.append(dict(i=int(m.group(1)), t0=float(m.group(3)), t1=float(m.group(4))))

    files = sorted(f for f in os.listdir(os.path.join(ROOT, "assets", "vo")) if f.endswith(".mp3"))
    assert len(files) == len(scenes), (len(files), len(scenes))

    out, cursor, rows = [], 0.0, []
    for sc, f in zip(scenes, files):
        x = ma.decode(os.path.join(ROOT, "assets", "vo", f))
        nat = len(ma.tighten(x)) / ma.SR
        win = sc["t1"] - sc["t0"]
        need = max(nat / MAX_SPEED, win * FLOOR)
        new0, new1 = cursor, cursor + need
        out.append(dict(i=sc["i"], old0=sc["t0"], old1=sc["t1"],
                        new0=round(new0, 3), new1=round(new1, 3),
                        f=round(need / win, 5)))
        rows.append((sc["i"], win, nat, need, nat / need))
        cursor = new1
    total = round(cursor, 3)
    data = {"oldTotal": scenes[-1]["t1"], "total": total, "scenes": out}
    with open(os.path.join(ROOT, "src", "lib", "timeline.json"), "w") as fh:
        json.dump(data, fh, indent=1)
    for i, win, nat, need, tempo in rows:
        print("scene %d  old %5.2fs → new %5.2fs   VO %5.2fs  tempo ×%.2f" % (i, win, need, nat, tempo))
    print("total %.2f s → %d frames @60fps" % (total, int(round(total * 60))))


if __name__ == "__main__":
    main()
