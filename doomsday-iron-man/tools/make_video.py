#!/usr/bin/env python3
"""ডুমসডে EP04 — SVG ফ্রেম → বাংলা ক্যাপশন/HUD → 60fps MP4।
ফ্রেম আসে tools/frames.mjs (Node + resvg) থেকে, length-prefixed PNG পাইপে।
"""
import io
import json
import os
import re
import struct
import subprocess
import sys
import time

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
STUDIO = os.path.join(ROOT, "..", "stickman-studio")
sys.path.insert(0, STUDIO)
import bntext as B  # noqa: E402

W, H = 1080, 1920

# ── VO-অনুযায়ী টানা টাইমলাইন (src/lib/timeline.json)
_TL = json.load(open(os.path.join(ROOT, "src", "lib", "timeline.json")))
TL_TOTAL = float(_TL["total"])


def warp(t):
    a = _TL["anchors"]
    if t <= a[0][0]:
        return a[0][1]
    for i in range(1, len(a)):
        if t <= a[i][0]:
            o0, n0 = a[i - 1]
            o1, n1 = a[i]
            k = (t - o0) / max(o1 - o0, 1e-9)
            return n0 + (n1 - n0) * k
    return a[-1][1]


def unwarp(n):
    a = _TL["anchors"]
    if n <= a[0][1]:
        return a[0][0]
    for i in range(1, len(a)):
        if n <= a[i][1]:
            o0, n0 = a[i - 1]
            o1, n1 = a[i]
            k = (n - n0) / max(n1 - n0, 1e-9)
            return o0 + (o1 - o0) * k
    return a[-1][0]

GOLD = (255, 212, 0)
WHITE = (245, 246, 250)
DIM = (176, 184, 198)
SPEAKER_COL = {
    "peter": (194, 36, 48),
    "doom": (29, 122, 68),
    "strange": (194, 58, 90),
    "tony": (242, 182, 50),
    "narrator": (127, 232, 255),
}
SPEAKER_NAME = {
    "peter": "পিটার পার্কার",
    "doom": "ডক্টর ডুম",
    "strange": "ডক্টর স্ট্রেঞ্জ",
    "tony": "টনি স্টার্ক",
    "narrator": "ন্যারেটর",
}


# ───────── project ডেটা projects.ts থেকে ─────────
def load_project():
    src = open(os.path.join(ROOT, "src", "lib", "projects.ts"), encoding="utf-8").read()
    lines = []
    i0 = src.index("const ironManLines")
    block = src[i0:src.index("const ticks", i0)]
    for m in re.finditer(r'\{ who: "(\w+)", t0: ([\d.]+), t1: ([\d.]+), text: "(.*?)" \}', block):
        who, t0, t1, text = m.group(1), float(m.group(2)), float(m.group(3)), m.group(4)
        parts = []
        rest = text
        while rest:
            i, j = rest.find("[["), rest.find("]]")
            if i < 0 or j < 0:
                parts.append((rest, False))
                break
            if i:
                parts.append((rest[:i], False))
            parts.append((rest[i + 2:j], True))
            rest = rest[j + 2:]
        lines.append({"who": who, "t0": t0, "t1": t1, "parts": parts,
                      "plain": "".join(p[0] for p in parts)})
    hook = re.search(r'kind: "hook", text: "(.*?)"', src).group(1)
    hook = re.sub(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]", "", hook).strip()
    return lines, hook


LINES, HOOK = load_project()


def line_at(t):
    for l in LINES:
        if l["t0"] - 0.05 <= t <= l["t1"]:
            return l
    return None


# ───────── টেক্সট হেল্পার ─────────
def text_w(s, size, weight=700):
    return B.width(s, size, weight)


def shadow_text(im, xy, s, size, color, weight=700, anchor="la", sh=3, sh_col=(0, 0, 0, 165)):
    x, y = xy
    B.draw(im, (x + sh, y + sh + 1), s, size, sh_col, weight, anchor=anchor)
    B.draw(im, (x, y), s, size, color, weight, anchor=anchor)


def wrap_parts(parts, size, maxw, weight=700):
    """[[highlight]] অক্ষুণ্ণ রেখে শব্দ ধরে লাইন ভাঙা।"""
    toks = []
    for txt, hi in parts:
        for k, w in enumerate(txt.split(" ")):
            if w == "":
                continue
            toks.append((w, hi))
    lines, cur, curw = [], [], 0.0
    space = text_w(" ", size, weight)
    for w, hi in toks:
        ww = text_w(w, size, weight)
        add = ww if not cur else curw + space + ww
        if add > maxw and cur:
            lines.append(cur)
            cur, curw = [(w, hi)], ww
        else:
            cur.append((w, hi))
            curw = add
    if cur:
        lines.append(cur)
    return lines


def draw_parts_line(im, cx, y, words, size, weight=700):
    space = text_w(" ", size, weight)
    total = sum(text_w(w, size, weight) for w, _ in words) + space * (len(words) - 1)
    x = cx - total / 2
    for w, hi in words:
        col = GOLD if hi else WHITE
        shadow_text(im, (x, y), w, size, col, weight, sh=3)
        x += text_w(w, size, weight) + space


# ───────── ওভারলে লেয়ার ক্যাশ ─────────
_cache = {}


def line_pages(line):
    """লম্বা লাইনকে ৪ লাইনের পেজে ভাগ করা (টাইম উইন্ডো সমান ভাগে)।"""
    if "pages" in line:
        return line["pages"]
    size = 57
    lines = wrap_parts(line["parts"], size, 930)
    if len(lines) > 4:
        size = 51
        lines = wrap_parts(line["parts"], size, 950)
    per = 4
    chunks = [lines[i:i + per] for i in range(0, len(lines), per)]
    span = (line["t1"] - line["t0"]) / len(chunks)
    pages = []
    for i, ch in enumerate(chunks):
        pages.append({"t0": line["t0"] + i * span, "t1": line["t0"] + (i + 1) * span,
                      "lines": ch, "size": size})
    line["pages"] = pages
    return pages


def caption_layer(line, pi):
    key = ("cap", id(line), pi)
    if key in _cache:
        return _cache[key]
    pg = line_pages(line)[pi]
    size, lines = pg["size"], pg["lines"]
    lay = Image.new("RGBA", (W, 600), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    n = len(lines)
    lh = int(size * 1.40)
    base0 = 500 - (n - 1) * lh
    col = SPEAKER_COL.get(line["who"], WHITE)
    name = SPEAKER_NAME.get(line["who"], "")
    cw = text_w(name, 27) + 44
    chip_y = base0 - 78
    d.rounded_rectangle([W / 2 - cw / 2, chip_y, W / 2 + cw / 2, chip_y + 46], radius=23,
                        fill=(int(col[0] * 0.22), int(col[1] * 0.22), int(col[2] * 0.22), 210),
                        outline=(*col, 190), width=2)
    B.draw(lay, (W / 2, chip_y + 9), name, 27, col, anchor="ma")
    for i, words_ in enumerate(lines):
        draw_parts_line(lay, W / 2, base0 + i * lh, words_, size)
    _cache[key] = lay
    return lay


def hook_layer():
    if "hook" in _cache:
        return _cache["hook"]
    lay = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    lines = wrap_parts([(HOOK, False)], 44, 880)
    h = 40 + len(lines) * 62
    y0 = 0
    d.rounded_rectangle([60, y0, W - 60, y0 + h], radius=18,
                        fill=(8, 8, 12, 205), outline=(255, 212, 0, 150), width=2)
    for i, words_ in enumerate(lines):
        draw_parts_line(lay, W / 2, y0 + 20 + i * 62, words_, 44)
    _cache["hook"] = lay
    return lay


def timer_layer(sec):
    key = ("timer", sec)
    if key in _cache:
        return _cache[key]
    lay = Image.new("RGBA", (470, 190), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    d.rounded_rectangle([0, 0, 470, 186], radius=18, fill=(6, 6, 10, 200),
                        outline=(255, 90, 110, 170), width=3)
    B.draw(lay, (26, 18), "EARTH-616 · DETONATION", 23, (255, 138, 150))
    t_str = "00:%02d" % sec
    B.draw(lay, (24, 58), t_str, 92, (255, 90, 110))
    _cache[key] = lay
    return lay


def brand_layer():
    if "brand" in _cache:
        return _cache["brand"]
    lay = Image.new("RGBA", (520, 110), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    d.rounded_rectangle([0, 16, 236, 74], radius=9, fill=(161, 18, 31, 235))
    B.draw(lay, (18, 26), "DOOMSDAY", 30, (255, 255, 255))
    B.draw(lay, (256, 28), "EP · 04", 27, (168, 176, 190))
    _cache["brand"] = lay
    return lay


def mask_chip():
    if "mask" in _cache:
        return _cache["mask"]
    lay = Image.new("RGBA", (560, 90), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    d.rounded_rectangle([0, 8, 556, 76], radius=12, fill=(4, 8, 10, 215),
                        outline=(127, 232, 255, 190), width=3)
    B.draw(lay, (24, 22), "MASK OFF · 00:26", 34, (127, 232, 255))
    _cache["mask"] = lay
    return lay


def options_layer():
    if "opts" in _cache:
        return _cache["opts"]
    lay = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay, "RGBA")
    cards = [
        ("১ — টনিকে নিজ হাতে মারো", "নিজের পৃথিবীকে বাঁচাও · ৮০০ কোটি মানুষ", (255, 90, 110), (26, 5, 9)),
        ("২ — টনির কথা মেনে নাও", "মাল্টিভার্স বাঁচাতে নিজের পৃথিবী শেষ হতে দাও", (255, 212, 0), (20, 16, 4)),
    ]
    B.draw(lay, (W / 2, 0), "WHAT WOULD YOU DO?", 24, (150, 158, 172), anchor="ma")
    y = 44
    for title, sub, col, bg in cards:
        d.rounded_rectangle([56, y, W - 56, y + 100], radius=14, fill=(*bg, 232),
                            outline=(*col, 175), width=2)
        B.draw(lay, (84, y + 12), title, 33, col)
        B.draw(lay, (84, y + 58), sub, 24, (226, 230, 238))
        y += 112
    _cache["opts"] = lay
    return lay


VIG = None


def vignette():
    global VIG
    if VIG is None:
        yy, xx = np.mgrid[0:H, 0:W]
        r = np.sqrt(((xx - W / 2) / (W * 0.78)) ** 2 + ((yy - H * 0.46) / (H * 0.72)) ** 2)
        a = np.clip((r - 0.55) / 0.85, 0, 1) ** 1.5 * 210
        VIG = Image.fromarray(np.dstack([np.zeros_like(a), np.zeros_like(a), np.zeros_like(a),
                                        a.astype(np.uint8)]).astype(np.uint8), "RGBA")
    return VIG


def countdown(t):
    return max(0, 60 - int(t - 55))


# ───────── মেইন ─────────
def main():
    fps = 60
    dur = TL_TOTAL
    out = os.path.join(ROOT, "build", "iron-man-ep04.mp4")
    stills = None
    t_from, t_to = 0.0, TL_TOTAL
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--fps":
            fps = int(args[i + 1])
        elif a == "--out":
            out = args[i + 1]
        elif a == "--stills":
            stills = args[i + 1]
        elif a == "--from":
            t_from = float(args[i + 1])
        elif a == "--to":
            t_to = float(args[i + 1])
    os.makedirs(os.path.dirname(out), exist_ok=True)

    if stills:
        os.makedirs(os.path.join(ROOT, "build", "stills"), exist_ok=True)
        for ts in stills.split(","):
            t = float(ts)
            png = subprocess.run(["node", os.path.join(HERE, "stills.cjs"), str(t)],
                                 capture_output=True, cwd=ROOT).stdout
            im = Image.open(io.BytesIO(png)).convert("RGBA")
            tv = unwarp(t)
            im = post_fx(im, tv)
            compose(im, tv)
            im.convert("RGB").save(os.path.join(ROOT, "build", "stills", "s%06.2f.png" % t))
            print("still", t)
        return

    t_to = min(t_to, dur)
    dur = t_to - t_from
    n = int(round(dur * fps))
    print("frames", n, "fps", fps, flush=True)
    ff = os.environ.get("FFMPEG") or subprocess.run(
        ["python3", "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
        capture_output=True, text=True).stdout.strip()
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(fps), "-i", "-",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "22",
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]
    enc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    node = subprocess.Popen(["node", os.path.join(HERE, "frames.cjs"), "--fps", str(fps),
                             "--from", str(t_from), "--to", str(t_to)],
                            stdout=subprocess.PIPE, cwd=ROOT)
    t0 = time.time()
    for i in range(n):
        head = node.stdout.read(4)
        if len(head) < 4:
            raise SystemExit("node frame stream ended at %d" % i)
        size = struct.unpack(">I", head)[0]
        rgb = node.stdout.read(size)
        im = (Image.frombytes("RGB", (W, H), rgb) if size == W * H * 3
              else Image.frombytes("RGBA", (W, H), rgb)).convert("RGBA")
        tv = unwarp(t_from + i / fps)
        im = post_fx(im, tv)
        compose(im, tv)
        enc.stdin.write(im.convert("RGB").tobytes())
        if i % 120 == 0:
            el = time.time() - t0
            print("  %d/%d  %.1f fps  eta %.1f min" % (i, n, i / max(el, 1e-6),
                                                       (n - i) / max(i / max(el, 1e-6), 1e-6) / 60), flush=True)
    enc.stdin.close()
    enc.wait()
    try:
        node.wait(timeout=20)
    except subprocess.TimeoutExpired:
        node.kill()
    print("done", out, os.path.getsize(out) / 1e6, "MB", flush=True)


# ───────── সিনেমাটিক পোস্ট-এফএক্স ─────────
HIT_T = [0.9, 5.0, 8.0, 13.45, 16.4, 21.6, 26.05, 26.5, 31.2, 36.2, 43.0,
         46.9, 55.4, 57.0, 60.0, 66.0, 74.0, 86.4, 88.2]
_GRAIN = None


def _grain_tiles():
    global _GRAIN
    if _GRAIN is None:
        _GRAIN = []
        for k in range(4):
            rng = np.random.default_rng(1000 + k)
            _GRAIN.append(rng.normal(0.0, 5.0, (H, W, 1)).astype(np.int16))
    return _GRAIN


def _hit(t):
    e = 0.0
    for ts in HIT_T:
        d = t - ts
        if 0.0 <= d < 0.5:
            e += np.exp(-d * 10.0)
    return float(min(1.0, e))


def post_fx(im, t):
    """ব্লুম + ফিল্ম গ্রেইন + হিটে ক্রোম্যাটিক স্প্লিট — ক্যাপশনের নিচে।"""
    rgb = im.convert("RGB")
    sm = rgb.resize((W // 4, H // 4), Image.BILINEAR)
    a = np.asarray(sm, dtype=np.float32)
    lum = a.max(axis=2, keepdims=True)
    m = np.clip((lum - 138.0) / 112.0, 0.0, 1.0) ** 1.25
    gl = np.clip(a * m, 0, 255).astype(np.uint8)
    gimg = Image.fromarray(gl, "RGB").filter(ImageFilter.GaussianBlur(7.5))
    gimg = gimg.resize((W, H), Image.BILINEAR)
    gimg = ImageChops.multiply(gimg, Image.new("RGB", (W, H), (158, 152, 146)))
    rgb = ImageChops.screen(rgb, gimg)
    arr = np.asarray(rgb, dtype=np.int16) + _grain_tiles()[int(t / 3.0) % 4]
    h = _hit(t)
    if h > 0.05:
        sh = int(round(1 + 4 * h))
        arr = arr.copy()
        arr[:, sh:, 0] = arr[:, :-sh, 0]
        arr[:, :-sh, 2] = arr[:, sh:, 2]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")


def compose(im, t):
    im.alpha_composite(vignette())
    if not (0.0 <= t < 5.0):
        im.alpha_composite(brand_layer(), (40, 44))

    if 55.0 <= t < 74.0:
        im.alpha_composite(timer_layer(countdown(t)), (W - 510, 44))

    if 0.0 <= t < 5.0:
        im.alpha_composite(hook_layer(), (0, 34))

    if 25.9 <= t < 27.7:
        im.alpha_composite(mask_chip(), ((W - 640) // 2, 250))

    if 78.5 <= t <= 85.0:
        im.alpha_composite(options_layer(), (0, 962))

    l = line_at(t)
    if l is not None:
        pages = line_pages(l)
        pi = 0
        for i, pg in enumerate(pages):
            if t >= pg["t0"]:
                pi = i
        lay = caption_layer(l, pi)
        age = t - pages[pi]["t0"]
        e = min(1.0, max(0.0, age / 0.24))
        if e < 1.0:
            e2 = e * e * (3 - 2 * e)
            lay = lay.copy()
            ch = np.asarray(lay.split()[3], dtype=np.float32) * e2
            lay.putalpha(Image.fromarray(ch.astype(np.uint8), "L"))
            im.alpha_composite(lay, (0, 1200 + int((1 - e2) ** 2 * 30)))
        else:
            im.alpha_composite(lay, (0, 1200))


if __name__ == "__main__":
    main()
