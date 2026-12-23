"""chars — মডেল করা ভেক্টর মুখ (পুতুল নয়)।

    from chars import head
    im = head("arif", 900, mouth=0.4, blink=0.0)      # RGBA

নর্মালাইজড ইউনিট: মাথার উচ্চতা ১.০, চওড়া প্রায় ০.৭২।
আলো উপর-বাঁ থেকে, ডান কিনারায় ঠান্ডা রিম।
"""

import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vec as V  # noqa: E402

P = {
    "arif": dict(skin=(198, 150, 118), skin_hi=(236, 194, 158), skin_sh=(92, 62, 52),
                 hair=(26, 22, 22), hair_hi=(78, 70, 66), lip=(154, 100, 90),
                 iris=(76, 54, 36), jaw=0.252, chin=0.072, cheek=0.330, age=0.0,
                 stubble=0.12, brow=(30, 24, 22), brow_h=0.030),
    "sikdar": dict(skin=(188, 140, 108), skin_hi=(230, 186, 152), skin_sh=(84, 56, 46),
                   hair=(48, 46, 48), hair_hi=(132, 130, 130), lip=(142, 92, 84),
                   iris=(58, 42, 28), jaw=0.232, chin=0.062, cheek=0.318, age=0.55,
                   stubble=0.06, brow=(46, 40, 38), brow_h=0.026),
    "baba": dict(skin=(180, 134, 102), skin_hi=(222, 178, 144), skin_sh=(80, 52, 42),
                 hair=(190, 188, 186), hair_hi=(244, 242, 240), lip=(134, 86, 80),
                 iris=(52, 40, 28), jaw=0.222, chin=0.056, cheek=0.312, age=0.95,
                 stubble=0.0, brow=(154, 152, 150), brow_h=0.022),
}


def head(name, Hpx, mouth=0.0, blink=0.0, look=(0.0, 0.0), smile=0.0,
         rimcol=(120, 196, 214), rim_a=0.85):
    p = P[name]
    K = float(Hpx)
    Wd, Ht = int(K * 1.05), int(K * 1.30)
    cx, cy = Wd / 2, K * 0.10
    S = K

    def X(u):
        return cx + u * S

    def Y(v):
        return cy + v * S

    def pts(seq):
        return [(X(x), Y(y)) for x, y in seq]

    im = Image.new("RGBA", (Wd, Ht), (0, 0, 0, 0))
    jw, ch, ck = p["jaw"], p["chin"], p["cheek"]

    # ---------------------------------------------------------- গলা
    neck = V.mask((Wd, Ht))
    V.poly(neck, pts([(-0.145, 0.86), (0.145, 0.86), (0.185, 1.28), (-0.185, 1.28)]))
    V.paint_grad(im, neck, V.lin((Wd, Ht), V.shade(p["skin"], 0.60),
                                 V.shade(p["skin"], 0.38), ang=120))
    ch_sh = V.mask((Wd, Ht))
    V.ell(ch_sh, [X(-0.20), Y(0.80), X(0.20), Y(1.02)])
    V.paint(im, V.clip(V.blur(ch_sh, S * 0.055), neck), V.shade(p["skin_sh"], 0.75), 0.85)

    # ---------------------------------------------------------- মাথার রূপরেখা
    half = []
    half += V.curve((0.0, -0.070), (0.215, -0.066), (0.335, 0.03), (0.352, 0.170), 16)
    half += V.curve((0.352, 0.170), (0.362, 0.262), (ck + 0.02, 0.305), (ck, 0.380), 12)
    half += V.curve((ck, 0.380), (ck - 0.018, 0.470), (ck - 0.028, 0.520), (ck - 0.050, 0.575), 12)
    half += V.curve((ck - 0.050, 0.575), (jw + 0.030, 0.665), (jw + 0.004, 0.795), (jw, 0.840), 12)
    half += V.curve((jw, 0.840), (jw - 0.028, 0.918), (ch + 0.070, 0.952), (ch, 0.968), 10)
    half += V.curve((ch, 0.968), (ch * 0.58, 0.992), (ch * 0.22, 0.998), (0.0, 1.0), 8)
    skull = pts(half) + pts([(-x, y) for x, y in reversed(half)])
    head_m = V.mask((Wd, Ht))
    V.poly(head_m, skull)

    ears = V.mask((Wd, Ht))
    for s in (-1, 1):
        V.ell(ears, [X(s * 0.315 - 0.045), Y(0.330), X(s * 0.315 + 0.045), Y(0.520)])
    V.paint_grad(im, ears, V.lin((Wd, Ht), V.shade(p["skin"], 0.80),
                                 V.shade(p["skin"], 0.56), ang=90))
    body_m = V.add(head_m, ears)

    # ---------------------------------------------------------- ত্বক
    V.paint_grad(im, body_m, V.lin((Wd, Ht), p["skin_hi"], p["skin_sh"], ang=118, power=1.25))

    dark = V.mask((Wd, Ht))
    V.poly(dark, pts([(0.10, -0.2), (0.6, -0.2), (0.6, 1.3), (0.02, 1.3)]))
    V.paint(im, V.clip(V.blur(dark, S * 0.075), body_m), V.shade(p["skin_sh"], 0.9), 0.55)
    edge = V.mask((Wd, Ht))
    V.poly(edge, pts([(0.235, -0.2), (0.6, -0.2), (0.6, 1.3), (0.20, 1.3)]))
    V.paint(im, V.clip(V.blur(edge, S * 0.030), body_m), V.shade(p["skin_sh"], 0.7), 0.55)
    tl = V.mask((Wd, Ht))
    V.ell(tl, [X(-0.40), Y(-0.02), X(-0.16), Y(0.36)])
    V.paint(im, V.clip(V.blur(tl, S * 0.045), body_m), V.shade(p["skin_sh"], 1.05), 0.35)

    # ---------------------------------------------------------- চোখের কোটর
    eyeY, eyeX = 0.452, 0.148
    eyeW, eyeH = 0.078, 0.040
    soc = V.mask((Wd, Ht))
    for s in (-1, 1):
        V.ell(soc, [X(s * eyeX - eyeW - 0.045), Y(eyeY - eyeH - 0.075),
                    X(s * eyeX + eyeW + 0.045), Y(eyeY + eyeH + 0.045)])
    V.paint(im, V.clip(V.blur(soc, S * 0.030), body_m), V.shade(p["skin_sh"], 0.95), 0.55)
    br = V.mask((Wd, Ht))
    V.ell(br, [X(-0.30), Y(eyeY - 0.145), X(0.30), Y(eyeY - 0.035)])
    V.paint(im, V.clip(V.blur(br, S * 0.026), body_m), V.shade(p["skin_sh"], 0.85), 0.5)

    # ---------------------------------------------------------- নাক
    nose_hi = V.mask((Wd, Ht))
    V.poly(nose_hi, pts([(-0.035, 0.40), (0.006, 0.40), (0.010, 0.585), (-0.030, 0.585)]))
    V.paint(im, V.blur(nose_hi, S * 0.012), p["skin_hi"], 0.85)
    nose_sh = V.mask((Wd, Ht))
    V.poly(nose_sh, pts([(0.012, 0.395), (0.070, 0.405), (0.080, 0.575), (0.020, 0.575)]))
    V.paint(im, V.clip(V.blur(nose_sh, S * 0.016), head_m), V.shade(p["skin_sh"], 0.85), 0.75)
    tip = V.mask((Wd, Ht))
    V.ell(tip, [X(-0.062), Y(0.545), X(0.062), Y(0.605)])
    V.paint(im, V.blur(tip, S * 0.020), p["skin_hi"], 0.5)
    wing = V.mask((Wd, Ht))
    V.ell(wing, [X(-0.088), Y(0.575), X(-0.040), Y(0.612)])
    V.ell(wing, [X(0.040), Y(0.575), X(0.088), Y(0.612)])
    V.paint(im, V.blur(wing, S * 0.008), V.shade(p["skin_sh"], 0.95), 0.55)
    nos = V.mask((Wd, Ht))
    V.ell(nos, [X(-0.070), Y(0.585), X(-0.036), Y(0.606)])
    V.ell(nos, [X(0.036), Y(0.585), X(0.070), Y(0.606)])
    V.paint(im, V.blur(nos, S * 0.004), (44, 28, 24), 0.75)
    under = V.mask((Wd, Ht))
    V.ell(under, [X(-0.075), Y(0.605), X(0.075), Y(0.640)])
    V.paint(im, V.blur(under, S * 0.014), V.shade(p["skin_sh"], 0.8), 0.6)

    # ---------------------------------------------------------- চোখ
    closed = blink > 0.55
    for s in (-1, 1):
        ex = s * eyeX
        sc = V.mask((Wd, Ht))
        pts_ = (V.curve((ex - eyeW, eyeY), (ex - eyeW * 0.45, eyeY - eyeH * 1.15),
                        (ex + eyeW * 0.5, eyeY - eyeH * 1.0), (ex + eyeW, eyeY), 14) +
                V.curve((ex + eyeW, eyeY), (ex + eyeW * 0.45, eyeY + eyeH * 0.95),
                        (ex - eyeW * 0.45, eyeY + eyeH * 0.9), (ex - eyeW, eyeY), 14))
        V.poly(sc, pts(pts_))
        if not closed:
            V.paint(im, sc, (236, 230, 224), 0.96)
            ir = V.mask((Wd, Ht))
            icx = ex + look[0] * eyeW * 0.55
            icy = eyeY + look[1] * eyeH * 0.35
            rr = eyeH * 0.86
            V.ell(ir, [X(icx - rr), Y(icy - rr), X(icx + rr), Y(icy + rr)])
            V.paint_grad(im, ir, V.rad((Wd, Ht), V.mix(p["iris"], (255, 255, 255), 0.14),
                                       V.shade(p["iris"], 0.45), center=(0.5, 0.45), r=0.5))
            pu = V.mask((Wd, Ht))
            V.ell(pu, [X(icx - rr * 0.40), Y(icy - rr * 0.40),
                       X(icx + rr * 0.40), Y(icy + rr * 0.40)])
            V.paint(im, pu, (12, 10, 10), 0.95)
            cl = V.mask((Wd, Ht))
            V.ell(cl, [X(icx - rr * 0.60), Y(icy - rr * 0.80),
                       X(icx - rr * 0.18), Y(icy - rr * 0.34)])
            V.paint(im, cl, (255, 252, 246), 0.95)
            lidsh = V.mask((Wd, Ht))
            V.poly(lidsh, pts([(ex - eyeW, eyeY - eyeH), (ex + eyeW, eyeY - eyeH),
                               (ex + eyeW, eyeY - eyeH * 0.15), (ex - eyeW, eyeY - eyeH * 0.25)]))
            V.paint(im, V.clip(V.blur(lidsh, S * 0.006), sc), (30, 20, 18), 0.45)
            lid = V.mask((Wd, Ht))
            p2 = V.curve((ex - eyeW * 1.03, eyeY + 0.004), (ex - eyeW * 0.5, eyeY - eyeH * 1.25),
                         (ex + eyeW * 0.55, eyeY - eyeH * 1.1), (ex + eyeW * 1.03, eyeY - 0.002), 20)
            V.line(lid, pts(p2), taper=(S * 0.012, S * 0.022))
            V.paint(im, lid, (26, 18, 16), 0.92)
            cr = V.mask((Wd, Ht))
            p3 = V.curve((ex - eyeW * 0.95, eyeY - eyeH * 1.35), (ex - eyeW * 0.3, eyeY - eyeH * 2.0),
                         (ex + eyeW * 0.5, eyeY - eyeH * 1.85), (ex + eyeW * 1.0, eyeY - eyeH * 1.2), 16)
            V.line(cr, pts(p3), w=max(1.0, S * 0.006))
            V.paint(im, V.blur(cr, S * 0.004), V.shade(p["skin_sh"], 0.9), 0.5)
            lo = V.mask((Wd, Ht))
            p4 = V.curve((ex - eyeW * 0.95, eyeY + eyeH * 0.55), (ex - eyeW * 0.3, eyeY + eyeH * 1.0),
                         (ex + eyeW * 0.45, eyeY + eyeH * 0.95), (ex + eyeW * 0.95, eyeY + eyeH * 0.35), 14)
            V.line(lo, pts(p4), w=max(1.0, S * 0.007))
            V.paint(im, lo, V.shade(p["skin_hi"], 1.0), 0.6)
        else:
            V.paint(im, sc, V.mix(p["skin"], p["skin_hi"], 0.35), 0.95)
            cl = V.mask((Wd, Ht))
            p5 = V.curve((ex - eyeW * 1.0, eyeY + eyeH * 0.1), (ex - eyeW * 0.4, eyeY + eyeH * 0.55),
                         (ex + eyeW * 0.4, eyeY + eyeH * 0.55), (ex + eyeW * 1.0, eyeY + eyeH * 0.05), 16)
            V.line(cl, pts(p5), taper=(S * 0.008, S * 0.016))
            V.paint(im, cl, (34, 24, 20), 0.9)
            cr = V.mask((Wd, Ht))
            p6 = V.curve((ex - eyeW * 0.9, eyeY - eyeH * 0.55), (ex - eyeW * 0.3, eyeY - eyeH * 0.85),
                         (ex + eyeW * 0.4, eyeY - eyeH * 0.8), (ex + eyeW * 0.95, eyeY - eyeH * 0.5), 14)
            V.line(cr, pts(p6), w=max(1.0, S * 0.005))
            V.paint(im, V.blur(cr, S * 0.003), V.shade(p["skin_sh"], 0.95), 0.45)

    # ---------------------------------------------------------- ভুরু
    for s in (-1, 1):
        ex = s * eyeX
        b = V.mask((Wd, Ht))
        p7 = V.curve((ex - eyeW * 1.05, eyeY - eyeH * 1.45), (ex - eyeW * 0.45, eyeY - eyeH * 2.6),
                     (ex + eyeW * 0.55, eyeY - eyeH * 2.45), (ex + eyeW * 1.05, eyeY - eyeH * 1.5), 18)
        V.line(b, pts(p7), taper=(S * p["brow_h"] * 0.55, S * p["brow_h"] * 1.15))
        V.paint(im, V.blur(b, S * 0.004), p["brow"], 0.9)

    # ---------------------------------------------------------- মুখ
    mY, mW = 0.772, 0.082
    mOpen = max(0.0, min(1.0, mouth))
    lipdark = V.mix(p["lip"], (30, 16, 16), 0.45)
    if mOpen < 0.06:
        outer = V.mask((Wd, Ht))
        V.line(outer, pts([(-mW, mY + smile * 0.012), (-mW * 0.35, mY + 0.012 - smile * 0.008),
                           (mW * 0.35, mY + 0.012 - smile * 0.008), (mW, mY + smile * 0.012)]),
               w=max(1.4, S * 0.009))
        V.paint(im, outer, lipdark, 0.85)
        ll = V.mask((Wd, Ht))
        V.poly(ll, pts([(-mW * 0.95, mY), (-mW * 0.3, mY + 0.030),
                        (mW * 0.3, mY + 0.030), (mW * 0.92, mY)]))
        V.paint(im, V.blur(ll, S * 0.006), V.mix(p["lip"], p["skin"], 0.25), 0.55)
        hl = V.mask((Wd, Ht))
        V.ell(hl, [X(-mW * 0.5), Y(mY + 0.020), X(mW * 0.45), Y(mY + 0.034)])
        V.paint(im, V.blur(hl, S * 0.008), V.mix(p["skin_hi"], p["lip"], 0.30), 0.55)
        ul = V.mask((Wd, Ht))
        V.ell(ul, [X(-mW * 1.1), Y(mY - 0.032), X(mW * 1.1), Y(mY - 0.004)])
        V.paint(im, V.blur(ul, S * 0.010), V.shade(p["skin_sh"], 0.9), 0.35)
    else:
        h = 0.030 + 0.048 * mOpen
        cavity = V.mask((Wd, Ht))
        cc = (V.curve((-mW, mY), (-mW * 0.35, mY - 0.016), (mW * 0.35, mY - 0.016), (mW, mY), 14) +
              V.curve((mW, mY), (mW * 0.4, mY + h + 0.016), (-mW * 0.4, mY + h + 0.016), (-mW, mY), 14))
        V.poly(cavity, pts(cc))
        V.paint(im, cavity, (44, 20, 20), 0.95)
        teeth = V.mask((Wd, Ht))
        V.rect(teeth, [X(-mW * 0.8), Y(mY + 0.002), X(mW * 0.8), Y(mY + 0.020)])
        V.paint(im, V.clip(teeth, cavity), (226, 216, 202), 0.9)
        lipm = V.mask((Wd, Ht))
        V.line(lipm, pts(V.curve((-mW, mY), (-mW * 0.35, mY - 0.016),
                                 (mW * 0.35, mY - 0.016), (mW, mY), 16)), w=max(1.4, S * 0.010))
        V.paint(im, lipm, lipdark, 0.85)
        lowlip = V.mask((Wd, Ht))
        V.ell(lowlip, [X(-mW * 0.85), Y(mY + h + 0.006), X(mW * 0.85), Y(mY + h + 0.042)])
        V.paint(im, V.blur(lowlip, S * 0.007), V.mix(p["lip"], p["skin"], 0.35), 0.5)

    cf = V.mask((Wd, Ht))
    V.ell(cf, [X(-0.055), Y(0.885), X(0.055), Y(0.925)])
    V.paint(im, V.blur(cf, S * 0.014), V.shade(p["skin_sh"], 0.95), 0.35)

    # গালের হাড়
    for s in (-1, 1):
        ckm = V.mask((Wd, Ht))
        V.ell(ckm, [X(s * 0.105 - 0.085), Y(0.545), X(s * 0.105 + 0.085), Y(0.640)])
        V.paint(im, V.clip(V.blur(ckm, S * 0.030), head_m),
                p["skin_hi"] if s < 0 else V.shade(p["skin_sh"], 1.0),
                0.30 if s < 0 else 0.35)

    if p["age"] > 0.2:
        for yy, aa in ((0.645, 0.22), (0.665, 0.18)):
            ln = V.mask((Wd, Ht))
            V.line(ln, pts(V.curve((-0.14, yy), (-0.05, yy + 0.012),
                                   (0.05, yy + 0.012), (0.14, yy), 14)), w=max(1.0, S * 0.005))
            V.paint(im, V.blur(ln, S * 0.004), V.shade(p["skin_sh"], 0.9), aa * p["age"])
        for yy, aa in ((0.285, 0.20), (0.325, 0.16)):
            ln = V.mask((Wd, Ht))
            V.line(ln, pts(V.curve((-0.20, yy + 0.004), (-0.06, yy),
                                   (0.06, yy), (0.20, yy + 0.004), 14)), w=max(1.0, S * 0.004))
            V.paint(im, V.clip(V.blur(ln, S * 0.005), head_m), V.shade(p["skin_sh"], 0.95),
                    aa * p["age"])
        for s in (-1, 1):
            bg = V.mask((Wd, Ht))
            V.ell(bg, [X(s * eyeX - 0.075), Y(eyeY + 0.050), X(s * eyeX + 0.075), Y(eyeY + 0.078)])
            V.paint(im, V.blur(bg, S * 0.012), V.shade(p["skin_sh"], 0.95), 0.30 * p["age"])

    if p["stubble"] > 0:
        st = V.mask((Wd, Ht))
        V.poly(st, pts([(-0.22, 0.72), (0.22, 0.72), (0.20, 0.86), (jw, 0.90),
                        (-jw, 0.90), (-0.20, 0.86)]))
        V.paint(im, V.clip(V.blur(st, S * 0.020), head_m), (52, 38, 34), p["stubble"])

    # ---------------------------------------------------------- চুল
    hair = V.mask((Wd, Ht))
    backp = pts([(-0.36, 0.40), (-0.375, 0.16), (-0.30, -0.03), (-0.10, -0.13), (0.10, -0.13),
                 (0.30, -0.03), (0.375, 0.16), (0.36, 0.40), (0.34, 0.20), (0.20, 0.14),
                 (0.0, 0.16), (-0.20, 0.14), (-0.34, 0.20)])
    V.poly(hair, backp)
    hl_pts = []
    hl_pts += V.curve((-0.345, 0.175), (-0.33, 0.02), (-0.16, -0.10), (0.0, -0.10), 18)
    hl_pts += V.curve((0.0, -0.10), (0.17, -0.10), (0.33, 0.02), (0.345, 0.175), 18)
    hl_pts += V.curve((0.345, 0.175), (0.30, 0.20), (0.20, 0.155), (0.145, 0.185), 14)
    hl_pts += V.curve((0.145, 0.185), (0.05, 0.225), (-0.05, 0.225), (-0.145, 0.185), 14)
    hl_pts += V.curve((-0.145, 0.185), (-0.20, 0.155), (-0.30, 0.20), (-0.345, 0.175), 14)
    V.poly(hair, pts(hl_pts))
    V.paint_grad(im, hair, V.lin((Wd, Ht), p["hair_hi"], p["hair"], ang=115, power=1.4))
    sh_top = V.mask((Wd, Ht))
    V.ell(sh_top, [X(-0.20), Y(-0.075), X(0.02), Y(0.02)])
    V.paint(im, V.clip(V.blur(sh_top, S * 0.030), hair), p["hair_hi"], 0.5)
    for i in range(14):
        t = i / 13
        x0 = -0.30 + 0.60 * t
        ln = V.mask((Wd, Ht))
        V.line(ln, pts(V.curve((x0 * 0.7, -0.10), (x0, 0.00),
                               (x0 * 1.12, 0.09), (x0 * 1.18, 0.17), 10)), w=max(1.0, S * 0.004))
        V.paint(im, V.clip(V.blur(ln, S * 0.003), hair),
                p["hair"] if i % 2 else p["hair_hi"], 0.35)
    fs = V.mask((Wd, Ht))
    V.poly(fs, pts(hl_pts))
    V.paint(im, V.clip(V.blur(fs, S * 0.022), head_m), V.shade(p["skin_sh"], 0.95), 0.35)
    body_m = V.add(body_m, hair)

    # ---------------------------------------------------------- গোঁফ / দাড়ি
    if name == "sikdar":
        mo = V.mask((Wd, Ht))
        V.poly(mo, pts([(-0.098, 0.740), (-0.02, 0.726), (0.02, 0.726), (0.098, 0.740),
                        (0.092, 0.760), (0.0, 0.752), (-0.092, 0.760)]))
        V.paint_grad(im, mo, V.lin((Wd, Ht), p["hair"], V.shade(p["hair"], 1.6), ang=90))
        ms = V.mask((Wd, Ht))
        V.line(ms, pts(V.curve((-0.09, 0.744), (-0.03, 0.734), (0.03, 0.734), (0.09, 0.744), 10)),
               w=max(1.0, S * 0.004))
        V.paint(im, ms, V.shade(p["hair"], 2.2), 0.55)
    if name == "baba":
        bd = V.mask((Wd, Ht))
        V.poly(bd, pts([(-0.21, 0.72), (-0.24, 0.84), (-0.16, 0.95), (0.0, 1.005),
                        (0.16, 0.95), (0.24, 0.84), (0.21, 0.72), (0.10, 0.80),
                        (0.0, 0.808), (-0.10, 0.80)]))
        V.paint_grad(im, bd, V.lin((Wd, Ht), p["hair_hi"], p["hair"], ang=110))
        V.paint(im, V.clip(V.blur(bd, S * 0.006), head_m), p["hair"], 0.30)

    # ---------------------------------------------------------- রিম
    V.rim(im, body_m, rimcol, S * 0.014, rim_a, side=1)
    V.rim(im, body_m, (255, 214, 168), S * 0.009, rim_a * 0.5, side=-1)

    # চোয়ালের রেখা
    jaw = V.mask((Wd, Ht))
    V.line(jaw, pts(V.curve((jw, 0.845), (jw - 0.02, 0.925), (ch + 0.07, 0.962),
                            (ch, 0.982), 14)), taper=(S * 0.004, S * 0.010))
    V.paint(im, V.clip(V.blur(jaw, S * 0.003), body_m), V.shade(p["skin_sh"], 0.55), 0.55)

    return im


# ---------------------------------------------------------------- নোয়ার
def noir(im, p, split=0.02, soft=0.012, deep=0.30, bands=(0.42, 0.62)):
    """স্প্লিট-লাইট: বাঁ দিকের আলো, ডান দিক অন্ধকারে — মুখের দুর্বলতা ঢাকে।"""
    import numpy as np
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    W_, H_ = im.size
    yy, xx = np.mgrid[0:H_, 0:W_].astype(np.float32)
    u = xx / max(1, W_ - 1)
    # নরম কিন্তু প্রায়-ধারালো সীমানা
    t = np.clip((u - (0.50 + split)) / max(1e-4, soft), 0, 1)
    t = t * t * (3 - 2 * t)
    dark = 1.0 - t * (1.0 - deep)
    rgb = rgb * dark[..., None]
    # ঠান্ডা ছায়া
    rgb[..., 2] *= 1.0 + 0.16 * t
    rgb[..., 0] *= 1.0 - 0.10 * t
    y = (0.30 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]) / 255.0
    idx = np.digitize(y, np.array(bands))
    ramp = [V.shade(p["skin_sh"], 0.42), V.shade(p["skin_sh"], 0.95), p["skin_hi"]]
    out = np.zeros_like(rgb)
    for i, c in enumerate(ramp):
        out[idx == i] = c
    sat = (rgb.max(-1) - rgb.min(-1)) / (rgb.max(-1) + 1.0)
    keep = (y > 0.62) & (sat < 0.17)
    out[keep] = np.clip(rgb[keep] * 0.9 + 26, 0, 255)
    e = np.zeros(idx.shape, bool)
    e[:, 1:] |= np.abs(y[:, 1:] - y[:, :-1]) > 0.10
    e[1:, :] |= np.abs(y[1:, :] - y[:-1, :]) > 0.10
    out[e] = V.shade(p["skin_sh"], 0.22)
    res = Image.fromarray(np.dstack([np.clip(out, 0, 255), al]).astype(np.uint8), "RGBA")
    return res


# ---------------------------------------------------------------- সেল-শেড
def cel(im, p, edges=(0.34, 0.47, 0.60, 0.76), ink=None, ink_a=0.55):
    """৪-ব্যান্ড সেল শেড + কালি-রেখা: পোস্টার-সদৃশ গ্রাফিক লুক।"""
    import numpy as np
    ink = ink or V.shade(p["skin_sh"], 0.40)
    ramp = [V.shade(p["skin_sh"], 0.62), p["skin_sh"],
            V.mix(p["skin"], p["skin_hi"], 0.35), p["skin_hi"]]
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    y = (0.30 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]) / 255.0
    idx = np.digitize(y, np.array(edges))
    out = np.zeros_like(rgb)
    for i, c in enumerate(ramp):
        m = idx == i
        out[m] = c
    # সাদা অংশ (স্ক্লেরা, দাঁত) অক্ষত
    sat = (rgb.max(-1) - rgb.min(-1)) / (rgb.max(-1) + 1.0)
    keep = (y > 0.70) & (sat < 0.16)
    out[keep] = rgb[keep]
    # কালি-রেখা: ব্যান্ড বদলানোর জায়গায়
    e = np.zeros(idx.shape, bool)
    e[:, 1:] |= idx[:, 1:] != idx[:, :-1]
    e[1:, :] |= idx[1:, :] != idx[:-1, :]
    out[e] = ink
    out = np.dstack([np.clip(out, 0, 255), al]).astype(np.uint8)
    im2 = Image.fromarray(out, "RGBA")
    if ink_a < 1.0:
        return Image.blend(im, im2, ink_a) if False else im2
    return im2
