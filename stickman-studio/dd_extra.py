"""dd_extra.py — থাম্বনেইল, সাবটাইটেল ভার্সন, ১৫ s টিজার।

    python3 dd_extra.py thumb     # build/doomsday-thumb.png
    python3 dd_extra.py subs      # build/doomsday-if-subs.mp4 (একই ৪৫ s + বাংলা সাব)
    python3 dd_extra.py teaser    # build/doomsday-teaser.mp4 (১৫ s)
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import bntext as B
import dd_bg
import dd_film as F
from dd_film import (BUILD, DUR, FPS, INK, NEON, GOLD, NFR, SR, fade, ff, frame,
                     clamp, L2, shot_at)

SUBSIZE = 56
SUB_Y = 1540
W, H = 1080, 1920

PHRASES = {
    "n1": [("মাল্টিভার্স জিতল।", {"মাল্টিভার্স"}),
           ("অ্যাভেঞ্জার্স বেঁচে, নাম কেউ মনে রাখেনি।", {"নাম"}),
           ("শুধু একজন রেখেছে।", {"একজন"})],
    "n2": [("টনি স্টার্ক আয়নায় নিজেকে চিনলেন না।", {"চিনলেন"})],
    "a1": [("স্যার, আপনি তো কখনো", set()), ("বিলিয়নেয়ার ছিলেন না।", {"বিলিয়নেয়ার"})],
    "n3": [("ঘরে একটাই জিনিস ছিল —", set()),
           ("শিশুর আঁকা এক লোহার মানুষ।", {"লোহার", "মানুষ"})],
    "n4": [("সিলেটের এক মাঝি, নাম রফিক।", {"রফিক"})],
    "n5": [("তবু খাতায় লেখা প্রতিটা হিরোর নাম,", {"খাতায়"}),
           ("শেষ কথা, আর কে কোথায় থাকত।", set())],
    "h1": [("আমাদের ভুলে যেও না।", {"ভুলে"})],
    "n6": [("শুরি দেখলেন —", set()),
           ("একজনের স্মৃতি মাল্টিভার্সের বাইরে থেকেও আনা যায়।", {"স্মৃতি"})],
    "n7": [("সেটা রফিকের খাতা।", {"রফিকের"}),
           ("সেখানে যা আছে, কোনো সুপার-কম্পিউটারে নেই —", set()),
           ("ভালোবাসা।", {"ভালোবাসা"})],
    "n8": [("শেষ লাইন পড়তেই", set()),
           ("ভাঙা দরজাটা একটু খুলে গেল।", {"দরজাটা"})],
    "n9": [("তুমি হলে কার নাম খাতায় লিখে রাখতে?", {"খাতায়"}),
           ("কমেন্টে লেখো।", {"কমেন্টে"})],
}


# ---------------------------------------------------------------- সাবটাইটেল
def build_subs():
    F.prepare_audio()
    out = []
    for p in F.TIMELINE:
        for cid, at in p["vev"]:
            ph = PHRASES.get(cid)
            segs = F.MOUTH.get(cid) or []
            if not ph or not segs:
                continue
            t0, t1 = segs[0][0] - 0.06, segs[-1][1] + 0.22
            tot = sum(len(x[0]) for x in ph) or 1
            cur, acc = t0, 0
            for txt, keys in ph:
                share = (t1 - t0) * len(txt) / tot
                a, b = cur, cur + max(0.75, share)
                out.append((a, b, txt, keys))
                cur, acc = b, acc + share
    out.sort()
    return out


def draw_sub(im, t, subs):
    end_t = [p["v0"] for p in F.TIMELINE if p["key"] == "end"]
    if end_t and t >= end_t[0]:          # এন্ড কার্ডে নিজের লেখা আছে
        return im
    for (a, b, txt, keys) in subs:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.10:
                al = (t - a) / 0.10
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            words = txt.split()
            gap = B.width(" ", SUBSIZE)
            wid = [B.width(w, SUBSIZE) for w in words]
            total = sum(wid) + gap * (len(words) - 1)
            x = W / 2 - total / 2
            layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
            dl = ImageDraw.Draw(layer)
            cx = x
            for w, wd in zip(words, wid):
                col = GOLD if w.strip("।,!?—") in keys else (255, 255, 255)
                B.draw(layer, (cx + 4, SUB_Y + 6), w, SUBSIZE, (0, 0, 0), weight=800)
                B.draw(layer, (cx, SUB_Y), w, SUBSIZE, col, weight=800)
                cx += wd + gap
            if al < 1:
                layer.putalpha(layer.split()[3].point(lambda v: int(v * al)))
            im.alpha_composite(layer)
            return im
    return im


def render_subs():
    wav = F.build_audio()
    subs = build_subs()
    vid = os.path.join(BUILD, "_dd-subs.mp4")
    cmd = [ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920",
           "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast",
           "-crf", "19", "-pix_fmt", "yuv420p", "-g", "48", vid]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(NFR):
        im = frame(f / FPS).convert("RGBA")
        im = draw_sub(im, f / FPS, subs)
        pr.stdin.write(im.convert("RGB").tobytes())
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "doomsday-if-subs.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("subs rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")
    return out


# ---------------------------------------------------------------- থাম্বনেইল
def fit(text, size, color, maxw=980, weight=800):
    """লেখা maxw-এ না এলে ফন্ট ছোট করে।"""
    while size > 30 and B.width(text, size, weight) > maxw:
        size -= 3
    return B.render(text, size, color, weight=weight)


def thumb():
    base = dd_bg_zoom()
    im = base.convert("RGBA")

    # উপরে-নিচে কালো গ্রেডিয়েন্ট
    grad = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(260):
        gd.rectangle([0, i, W, i + 1], fill=(5, 3, 8, int(230 * (1 - i / 260))))
    for i in range(700):
        gd.rectangle([0, H - 700 + i, W, H - 700 + i + 1], fill=(5, 3, 8, int(240 * (i / 700))))
    im.alpha_composite(grad)

    # নিয়ন ট্যাগ
    tag = B.render("WHAT IF...", 78, NEON, weight=800)
    im.alpha_composite(tag.filter(ImageFilter.GaussianBlur(24)), (62, 108))
    im.alpha_composite(tag, (62, 108))

    # বড় টাইটেল (মাপ ধরে, মাঝ বরাবর)
    l1 = fit("AVENGERS-এর নাম", 92, (250, 246, 238))
    l2 = fit("ভুলে গেছে?", 136, GOLD)
    s1 = fit("কিন্তু একজন এখনো মনে রেখেছে", 50, (236, 232, 224), maxw=900, weight=700)
    # লেখার পেছনে কালো স্ক্রিম (পড়া নিশ্চিত)
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for i in range(420):
        sd.rectangle([0, 1230 + i, W, 1231 + i], fill=(6, 4, 9, int(232 * min(1, i / 90))))
    im.alpha_composite(scrim)
    for lay, y in ((l1, 1240), (l2, 1350), (s1, 1552)):
        im.alpha_composite(lay, (54, y))

    B.draw(im, (60, 1745), "৪৫ সেকেন্ড · Bangla What If", 42, GOLD, weight=700)

    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W - 1, H - 1], outline=(18, 14, 20), width=12)
    im.convert("RGB").save(os.path.join(BUILD, "doomsday-thumb.png"))
    print("thumb ok")


def dd_bg_zoom():
    """ব্যাজ বড় করে মাঝখানে — থাম্বনেইলের পটভূমি।"""
    out = Image.new("RGBA", (W, H), (11, 9, 14, 255))
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([120, 380, 960, 1160], fill=(64, 62, 74, 70))
    out.alpha_composite(gl.filter(ImageFilter.GaussianBlur(100)))
    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(rim).ellipse([110, 300, 970, 1010], fill=(150, 158, 180, 90))
    out.alpha_composite(rim.filter(ImageFilter.GaussianBlur(80)))
    bg_img = badge_img(880)
    out.alpha_composite(bg_img, (100, 300))
    return out.convert("RGB")


def badge_img(size=820):
    """স্বচ্ছ পটভূমিতে ফাটা গোল ব্যাজ (থাম্বনেইলের জন্য)।"""
    S = 900
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = cy = S // 2
    r = S * 0.40
    # বাইরের রিম
    d.ellipse([cx - r, cy - r * 0.55, cx + r, cy + r * 0.55], fill=(96, 100, 110), outline=INK, width=10)
    d.ellipse([cx - r * 0.995, cy - r * 0.545, cx + r * 0.995, cy + r * 0.545],
              fill=(120, 124, 134), outline=INK, width=8)
    rr = r * 0.76
    d.ellipse([cx - rr, cy - rr * 0.56, cx + rr, cy + rr * 0.56], fill=(80, 86, 98), outline=INK, width=8)
    # তারা
    star = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rad = rr * 0.94 if i % 2 == 0 else rr * 0.40
        star.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad * 0.58))
    d.polygon(star, fill=(206, 210, 220), outline=INK, width=8)
    # ফাটল
    d.line([(cx - r * 0.92, cy - r * 0.16), (cx - r * 0.36, cy + r * 0.04),
            (cx - r * 0.06, cy - r * 0.20), (cx + r * 0.42, cy + r * 0.08)],
           fill=(20, 18, 24), width=10)
    d.line([(cx + r * 0.46, cy - r * 0.34), (cx + r * 0.72, cy - r * 0.14),
            (cx + r * 0.90, cy + r * 0.06)], fill=(20, 18, 24), width=7)
    return im.resize((size, size), Image.LANCZOS)


# ---------------------------------------------------------------- টিজার
def teaser():
    """১৫ s: ব্যাজ → ঘাট ("ভুলে যেও না") → খাতা → দরজা → CTA (দৈর্ঘ্য অডিও থেকে)।"""
    plan = [("hook", [("n1", 0.28)], 0.10),
            ("ghat", [("h1", 0.30)], 0.18),
            ("page", [("n8", 0.22)], 0.14),
            ("doors", [], 1.10),
            ("end", [("n9", 0.20)], 0.22)]
    target = 15.0
    durs = {c: len(F.trimmed(c)) / SR for c in ("n1", "n8", "n9", "h1")}

    nat = 0.0
    for key, vo, tail in plan:
        t = 0.0
        for cid, lead in vo:
            t += lead + durs[cid]
        nat += max(t + tail, 0.5)
    k = target / nat
    atempo = 1.0 / k
    print("teaser atempo %.3f  (nat %.2fs)" % (atempo, nat))

    os.makedirs(os.path.join(BUILD, "tmp"), exist_ok=True)
    audios = {}
    for cid in {c for _, vo, _ in plan for c, _ in vo}:
        a = F.trimmed(cid)
        base = os.path.join(BUILD, "tmp", "tt_" + cid + ".wav")
        with wave.open(base, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes())
        sp = F.stretch(cid, atempo, os.path.join(BUILD, "tmp", "ts_" + cid + ".wav"), src=base)
        audios[cid] = F.load(sp)

    timeline, cur = [], 0.0
    for key, vo, tail in plan:
        t = 0.0
        evs = []
        for cid, lead in vo:
            t += lead
            evs.append(cid)
            t += durs[cid]
        dnak = max(t + tail, 0.5)
        timeline.append(dict(key=key, v0=cur * k, vd=dnak * k,
                             vev=[(c, (cur + lead) * k) for c, lead in
                                  [(c, sum(l for cc, l in vo[:i])) for i, (c, _l) in enumerate(vo)]]))
        cur += dnak
    for p_ in timeline:
        p_["v1"] = p_["v0"] + p_["vd"]

    F.MOUTH.clear()
    for key, vo, tail in plan:
        for cid, lead in vo:
            pass
    for p_ in timeline:
        for cid, at in p_["vev"]:
            F.MOUTH[cid] = [(at + s0, at + s1, amp) for (s0, s1, amp, _m) in F.segs(audios[cid])]

    F.TIMELINE_ORIG = list(F.TIMELINE)
    F.TIMELINE[:] = timeline

    def tframe(t):
        p_ = shot_at(t)
        tl = t - p_["v0"]
        im = F.SHOT_FN[p_["key"]](None, tl, p_["vd"])
        a = 0.0
        if tl < 0.14 and p_["key"] not in ("hook", "end"):
            a = 1 - tl / 0.14
        out = fade(im.convert("RGB"), a)
        if p_["key"] == "hook" and tl > 0.8:      # টিজারে ব্যাজ ধীরে জ্বলে ওঠে
            k2 = 1.0 + 0.85 * clamp((tl - 0.8) / 1.4)
            out = out.point(lambda v: min(255, int(v * k2)))
        return out

    n = int(round(target * SR))
    vo_mix = np.zeros(n, dtype=np.float32)
    for p_ in timeline:
        for cid, at in p_["vev"]:
            a2 = audios[cid]
            i = int(at * SR)
            m = min(len(a2), n - i)
            if m > 0:
                vo_mix[i:i + m] += a2[:m] * 0.95
    tt = np.arange(n) / SR
    music = (0.05 * np.sin(2 * np.pi * 55 * tt) + 0.04 * np.sin(2 * np.pi * 82.4 * tt)
             + 0.028 * np.sin(2 * np.pi * 110.3 * tt)).astype(np.float32)
    rng = np.random.default_rng(5)
    for at in (0.4, 3.4, 6.2, 9.0, 11.8):
        ln = int(2.0 * SR)
        xx = np.arange(ln) / SR
        f0 = float(rng.choice([261.6, 311.1, 349.2, 392.0]))
        note = (np.sin(2 * np.pi * f0 * xx) * np.exp(-xx * 1.7)
                + 0.35 * np.sin(2 * np.pi * f0 * 2 * xx) * np.exp(-xx * 2.8))
        i = int(at * SR)
        m = min(ln, n - i)
        music[i:i + m] += (note * 0.045).astype(np.float32)[:m]
    sfx = np.zeros(n, dtype=np.float32)
    for p_ in timeline:
        if p_["key"] in ("page", "doors"):
            ln = int(1.2 * SR)
            xx = np.arange(ln) / SR
            b = (np.sin(2 * np.pi * 54 * xx) * np.exp(-xx * 3.0) * 0.5).astype(np.float32)
            i = int(p_["v0"] * SR)
            m = min(ln, n - i)
            if m > 0:
                sfx[i:i + m] += b[:m]
    mix = np.tanh((vo_mix + music * 0.6 + sfx * 0.5) * 1.15) * 0.92
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.92
    wp = os.path.join(BUILD, "doomsday-teaser.wav")
    with wave.open(wp, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())

    nfr = int(round(target * 24))
    vid = os.path.join(BUILD, "_dd-teaser.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "1080x1920", "-r", "24", "-i", "-", "-an", "-c:v", "libx264",
                           "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", vid],
                          stdin=subprocess.PIPE)
    for f in range(nfr):
        pr.stdin.write(tframe(f / 24).tobytes())
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "doomsday-teaser.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wp, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    F.TIMELINE[:] = F.TIMELINE_ORIG
    for p_ in timeline:
        print("  %-6s %.2f-%.2f" % (p_["key"], p_["v0"], p_["v1"]))
    print("teaser rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "thumb"
    if cmd == "thumb":
        thumb()
    elif cmd == "subs":
        render_subs()
    elif cmd == "teaser":
        teaser()
