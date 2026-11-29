"""One-off patch: procedural white-saree figure + a re-framed 24-shot table."""
import io
import os

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "film.py")
s = io.open(P, encoding="utf-8").read()

MARK = "\ndef beat_at(t, beats):"
assert MARK in s

# ---------------------------------------------------------------- 1. the woman in white
old_fig = s[s.index('def figure(name="figure-white"):'):s.index("\n\nARMS = dict(ik1=0")]
new_fig = '''def saree(h, t=0.0, seed=0.0):
    """The woman in white, drawn — not cut out of a plate.

    Tall, thin, a saree with the pallu over one shoulder, and a sheet of black hair from crown to
    chest. There is no face under it: the hair is the face.
    """
    w = int(round(h * 0.42))
    im = Image.new("RGBA", (w, int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    sc = h / 1000.0
    cx = w / 2.0
    sway = 2.5 * math.sin(2 * math.pi * 0.17 * (t + seed))

    WHITE = (236, 238, 230)
    SHADE = (170, 178, 172)
    INK = (26, 28, 30)
    HAIR = (16, 16, 20)

    def P(dx, dy):
        return (cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc)

    ol = max(2, int(3.0 * sc))

    body = [P(-112, 250), P(-96, 470), P(-152, 995), P(152, 995), P(96, 470), P(112, 250)]
    d.polygon(body, fill=WHITE)
    d.line(body + [body[0]], fill=INK, width=ol, joint="curve")
    d.polygon([P(-152, 995), P(-96, 470), P(-56, 470), P(-94, 995)], fill=SHADE)

    pallu = [P(104, 246), P(142, 300), P(20, 762), P(-22, 744), P(32, 420)]
    d.polygon(pallu, fill=(248, 249, 243))
    d.line(pallu + [pallu[0]], fill=INK, width=ol, joint="curve")
    d.polygon([P(20, 762), P(-22, 744), P(-4, 700), P(36, 718)], fill=SHADE)

    # the head: a dark mass, no face at all
    d.ellipse([cx - 92 * sc + sway * sc, 40 * sc, cx + 92 * sc + sway * sc, 252 * sc], fill=HAIR)
    hairpts = [(-92, 150), (-98, 480), (-58, 528), (-24, 476), (24, 476), (58, 528),
               (98, 480), (92, 150), (60, 58), (0, 32), (-60, 58)]
    hp = [(cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc) for dx, dy in hairpts]
    d.polygon(hp, fill=HAIR)
    d.line(hp + [hp[0]], fill=(2, 2, 3), width=ol, joint="curve")
    for dx in (-54, -26, 4, 34, 64):
        d.line([(cx + dx * sc, 118 * sc), (cx + dx * 1.35 * sc, 470 * sc)],
               fill=(38, 38, 44), width=max(2, int(2.0 * sc)))
    d.ellipse([cx - 54 * sc, 122 * sc, cx + 54 * sc, 296 * sc], fill=(4, 4, 6))

    return im


def ghost(im, xf, yf, hf, alpha=1.0, t=0.0, seed=0.0):
    """Put her in the room: a pale body, a bloom around the white cloth, nothing hard-edged."""
    h = int(hf * H)
    if h < 24:
        return im
    src = saree(h, t, seed)
    w = src.width
    x0 = int(xf * W - w / 2)
    y0 = int(yf * H)
    out = im.convert("RGBA")

    a = np.asarray(src).astype(np.float32)
    rgb = Image.fromarray(a[..., :3].astype(np.uint8))
    al = Image.fromarray(a[..., 3].astype(np.uint8))

    blur = max(2, int(h * 0.030))
    bloom = Image.merge("RGBA", (*rgb.filter(ImageFilter.GaussianBlur(blur)).split(),
                                 al.filter(ImageFilter.GaussianBlur(blur)).point(
                                     lambda v: int(v * 0.34 * alpha))))
    out.alpha_composite(bloom, (x0 - int(h * 0.02), y0 - int(h * 0.012)))

    out.alpha_composite(Image.merge("RGBA", (*rgb.split(), al.point(lambda v: int(v * alpha)))),
                        (x0, y0))
    return out.convert("RGB")


'''
s = s.replace(old_fig, new_fig)

# ---------------------------------------------------------------- 2. the shot table
start = s.index("ARMS = dict(ik1=0")
old_shots = s[start:s.index(MARK)]
new_shots = '''# `sh` is the figure's height in screen heights (0.55 = a full standing man, floor under his
# feet); `sface` is where the head centre sits at the top of the shot.
ARMS = dict(ik1=0, la=8, ra=8)
DESK = dict(ik1=1, hx1=30, hy1=-520)
LOW = dict(ik1=0, la=2, ra=2, headup=-10)


def A2(who, sx, sface, sh, keys, **kw):
    d = dict(who=who, sx=sx, sface=sface, sh=sh, keys=keys)
    d.update(kw)
    return d


SHOTS = {
    # 1 · the hook — the feed is already running, and already wrong
    "s01": dict(bg="monitors", cam=((0.50, 0.50, 1.02), (0.46, 0.47, 1.18)),
                cams="CAM 01 · GUARD ROOM"),
    "s02": dict(bg="guard-room", cam=((0.50, 0.50, 1.00), (0.49, 0.49, 1.10)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.63, 0.30, 0.58, [
                    (0.0, dict(ARMS, head=-3, eye=0.9, brow=0.4, mouth=-0.2)),
                    (5.0, dict(ARMS, head=2, eye=1.0, brow=0.5, mouth=-0.3))], seed=0.11)]),

    # 2 · night duty
    "s03": dict(bg="corridor-12", cam=((0.50, 0.50, 1.00), (0.48, 0.49, 1.14)),
                cams="CAM 05 · CORRIDOR 12"),
    "s04": dict(bg="guard-room", cam=((0.52, 0.56, 1.14), (0.53, 0.57, 1.22)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.46, 0.33, 1.02, [
                    (0.0, dict(DESK, head=2, eye=0.85, brow=0.3, mouth=-0.2)),
                    (6.0, dict(DESK, head=4, eye=0.8, brow=0.4, mouth=-0.3))], seed=0.27)]),
    "s05": dict(bg="note", cam=((0.50, 0.52, 1.06), (0.47, 0.49, 1.20)),
                cams="CAM 01 · GUARD ROOM"),

    # 3 · the note
    "s06": dict(bg="guard-room", cam=((0.48, 0.50, 1.30), (0.49, 0.51, 1.38)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.50, 0.36, 1.62, [
                    (0.0, dict(DESK, head=8, eye=0.7, brow=0.6, mouth=0.1)),
                    (5.0, dict(DESK, head=6, eye=0.75, brow=0.5, mouth=0.3))], seed=0.41)]),

    # 4 · the button that is not there
    "s07": dict(bg="lift-panel", cam=((0.50, 0.66, 1.16), (0.50, 0.67, 1.30)),
                cams="CAM 04 · LIFT LOBBY"),
    "s08": dict(bg="corridor-12", cam=((0.44, 0.54, 1.06), (0.45, 0.55, 1.16)),
                cams="CAM 04 · LIFT LOBBY",
                actors=[A2("naeem", 0.42, 0.29, 0.60, [
                    (0.0, dict(ARMS, head=-5, eye=0.9, brow=0.4, mouth=-0.2)),
                    (5.0, dict(ARMS, head=-7, eye=0.95, brow=0.5, mouth=-0.3))], seed=0.63)]),

    # 5 · camera seven
    "s09": dict(bg="lift-interior", cam=((0.50, 0.50, 1.00), (0.48, 0.48, 1.16)),
                cams="CAM 07 · LIFT CAR"),
    "s10": dict(bg="guard-room", cam=((0.52, 0.56, 1.12), (0.53, 0.57, 1.20)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.46, 0.31, 0.96, [
                    (0.0, dict(ARMS, head=0, eye=0.9, brow=0.3, mouth=-0.2)),
                    (5.0, dict(ARMS, head=2, eye=0.85, brow=0.4, mouth=-0.2))], seed=0.19)]),

    # 6 · the clock that is seven minutes ahead
    "s11": dict(bg="monitors", cam=((0.46, 0.54, 1.10), (0.44, 0.55, 1.24)),
                cams="CAM 07 · LIFT CAR"),
    "s12": dict(bg="guard-room", cam=((0.40, 0.42, 1.34), (0.41, 0.41, 1.46)),
                cams="CAM 01 · GUARD ROOM"),

    # 7 · the cabin that does not stop
    "s13": dict(bg="lift-interior", cam=((0.50, 0.46, 1.04), (0.48, 0.44, 1.20)),
                cams="CAM 07 · LIFT CAR"),
    "s14": dict(bg="lift-panel", cam=((0.50, 0.56, 1.14), (0.50, 0.58, 1.28)),
                cams="CAM 04 · LIFT LOBBY"),
    "s15": dict(bg="corridor-12", cam=((0.60, 0.52, 1.12), (0.62, 0.53, 1.22)),
                cams="CAM 04 · LIFT LOBBY"),

    # 8 · the proof
    "s16": dict(bg="monitors", cam=((0.50, 0.46, 1.04), (0.47, 0.44, 1.20)),
                cams="CAM 01 · GUARD ROOM"),
    "s17": dict(bg="guard-room", cam=((0.48, 0.50, 1.34), (0.47, 0.51, 1.44)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.46, 0.34, 1.66, [
                    (0.0, dict(DESK, head=2, eye=1.15, brow=0.9, mouth=-0.5)),
                    (6.0, dict(DESK, head=0, eye=1.2, brow=1.0, mouth=-0.6))], seed=0.73)]),
    "s18": dict(bg="corridor-12", cam=((0.92, 0.55, 1.30), (0.93, 0.56, 1.38)), flip=True,
                cams="CAM 04 · LIFT LOBBY"),

    # 9 · the camera is showing the future
    "s19": dict(bg="guard-room", cam=((0.52, 0.54, 1.10), (0.53, 0.55, 1.18)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.48, 0.31, 0.98, [
                    (0.0, dict(ARMS, head=-2, eye=1.2, brow=1.1, mouth=-0.7)),
                    (5.0, dict(ARMS, head=-4, eye=1.25, brow=1.2, mouth=-0.8))], seed=0.29)]),
    "s20": dict(bg="lift-interior", cam=((0.50, 0.54, 1.10), (0.49, 0.55, 1.24)),
                cams="CAM 07 · LIFT CAR"),

    # 10 · camera one: his own room, seven minutes from now
    "s21": dict(bg="guard-room", cam=((0.44, 0.50, 1.04), (0.45, 0.51, 1.12)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.58, 0.40, 0.60, [
                    (0.0, dict(LOW, eye=0.0, brow=0.2))], seed=0.53)]),
    "s22": dict(bg="guard-room", cam=((0.46, 0.50, 1.06), (0.47, 0.51, 1.14)),
                cams="CAM 01 · GUARD ROOM",
                gd=dict(x=0.80, y=0.06, h=0.94, a=0.62, seed=1.3),
                actors=[A2("naeem", 0.56, 0.40, 0.60, [
                    (0.0, dict(LOW, eye=0.0, brow=0.3))], seed=0.53)]),
    "s23": dict(bg="guard-room", cam=((0.56, 0.48, 1.18), (0.57, 0.49, 1.30)),
                cams="CAM 01 · GUARD ROOM",
                gd=dict(x=0.38, y=0.00, h=1.02, a=1.0, seed=2.1),
                actors=[A2("naeem", 0.68, 0.44, 0.70, [
                    (0.0, dict(LOW, eye=0.0, brow=0.4))], seed=0.53)]),
    "s24": dict(bg="guard-room", cam=((0.56, 0.48, 1.18), (0.57, 0.49, 1.30)), glitch=1.0,
                cams="CAM 01 · GUARD ROOM",
                gd=dict(x=0.38, y=0.00, h=1.02, a=1.0, seed=2.1),
                actors=[A2("naeem", 0.68, 0.44, 0.70, [
                    (0.0, dict(LOW, eye=0.0, brow=0.4))], seed=0.53)]),
}


'''
s = s[:start] + new_shots + s[s.index(MARK):]

# ---------------------------------------------------------------- 3. frame_at hooks
s = s.replace('''    gd = shot.get("ghostd")
    if gd:
        im = ghost(im, gd["x"] * W, gd["y"] * H, gd["h"] * H, gd["alpha"])''',
'''    gd = shot.get("gd")
    if gd:
        im = ghost(im, gd["x"], gd["y"], gd["h"], gd.get("a", 1.0), t, gd.get("seed", 0.0))''')
s = s.replace('''    return add_stamp(im, b["stamp"], b["cam"], t - b["at"])''',
'''    return add_stamp(im, b["stamp"], shot.get("cams", b["cam"]), t - b["at"])''')

io.open(P, "w", encoding="utf-8").write(s)
print("patched", len(s))
