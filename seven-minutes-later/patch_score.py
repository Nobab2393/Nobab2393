import io
import os

P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "score.py")
s = io.open(P, encoding="utf-8").read()

start = s.index("def build_bed(tl, verbose=True):")
end = s.index("def onset_of(x, thr_db=-32.0):")

new = '''def build_bed(tl, verbose=True):
    """Sound for সাত মিনিট পরে.

    There is no music in the old sense: the score is the building at three in the morning — the
    hum of the NVR, the lift arriving, a stairwell that is too quiet — and a clock that is
    allowed to be wrong.
    """
    total = tl["total"]
    n = int(total * SR)
    buf = np.zeros((n, 2), np.float32)
    b = {x["id"]: x for x in tl["beats"]}
    shots = tl["shots"]

    def at(key, frac=0.0):
        return b[key]["at"] + frac * b[key]["dur"]

    # ---- the building: room tone and the NVR's low hum, start to black
    place(buf, room(tl["black_at"]), 0.0, 0.85)
    place(buf, drone(tl["black_at"], 50.0, 1.0), 0.0, 0.30)
    place(buf, drone(tl["black_at"], 100.4, 0.7), 0.0, 0.12, pan=0.2)

    # ---- the feed: tape hiss under everything, ducked by the mix anyway
    place(buf, noise(int(tl["black_at"] * SR), "pink") * 0.05, 0.0, 0.5, pan=0.1)

    # ---- b01 · the hook: a burst of static, then a hit under the line
    place(buf, gravel(0.9, 1.0), at("b01", 0.02), 0.30, pan=-0.1)
    place(buf, thump(52, 1.1, 1.0), at("b01", 0.10), 0.52)
    place(buf, beep(0.10, 1400, 0.7), at("b01", 0.02), 0.24)

    # b02 · night duty: a chair, a kettle, nothing
    place(buf, creak(0.55, 0.6), at("b02", 0.18), 0.22, pan=0.25)
    place(buf, thump(64, 0.4, 0.7), at("b02", 0.62), 0.24, pan=-0.2)

    # b03 · the yellow note
    place(buf, paper(0.55, 0.9), at("b03", 0.14), 0.50, pan=-0.15)
    place(buf, drone(b["b03"]["dur"], 61.7, 0.6), at("b03"), 0.16)

    # b04 · the button: one clean chime, and the ninth button is not there
    place(buf, beep(0.14, 880, 1.0), at("b04", 0.22), 0.34, pan=0.2)
    place(buf, beep(0.14, 880, 1.0), at("b04", 0.60), 0.26, pan=0.2)
    place(buf, creak(0.8, 0.5), at("b04", 0.72), 0.18, pan=-0.25)

    # b05 · the switch to camera seven
    place(buf, beep(0.08, 1650, 0.8), at("b05", 0.30), 0.30)
    place(buf, gravel(0.6, 0.8), at("b05", 0.32), 0.22, pan=0.1)

    # b06 · the clock is seven minutes ahead: the first real swell
    place(buf, swell(2.4, 0.9), at("b06", 0.30), 0.50)
    place(buf, thump(46, 1.4, 1.0), at("b06", 0.55), 0.42)
    for k in range(4):                                     # the lift, breathing
        place(buf, tick(0.42, 0.8), at("b06", 0.6) + k * 1.0, 0.30, pan=0.15)

    # b07 · the cabin will not stop: floor chimes climbing past twelve
    place(buf, creak(1.1, 0.9), at("b07", 0.10), 0.40, pan=-0.2)     # the doors
    place(buf, drone(b["b07"]["dur"] + 0.6, 43.2, 1.0), at("b07", 0.05), 0.34)
    for k in range(13):
        f = 720.0 * (1.0 + 0.035 * k)
        place(buf, beep(0.10, f, 0.6), at("b07", 0.28) + k * b["b07"]["dur"] * 0.052, 0.26,
              pan=0.28 - 0.03 * k)
    place(buf, thump(40, 2.0, 1.0), at("b07", 0.86), 0.55)           # it keeps going

    # b08 · the watch: six ticks, then the panel lights up with the same sequence
    for k in range(6):
        place(buf, tick(0.44, 1.0), at("b08", 0.08) + k * 0.82, 0.42, pan=0.12)
    place(buf, swell(1.8, 1.0), at("b08", 0.42), 0.60)
    for k in range(12):
        f = 720.0 * (1.0 + 0.035 * k)
        place(buf, beep(0.09, f, 0.55), at("b08", 0.50) + k * b["b08"]["dur"] * 0.035, 0.30,
              pan=-0.20 + 0.03 * k)

    # b09 · "this camera is showing the future" — the room gets smaller
    place(buf, heartbeat(b["b09"]["dur"] + 1.0, 78.0, 0.7), at("b09", 0.10), 0.34)
    place(buf, drone(b["b09"]["dur"] + 0.4, 38.9, 1.0), at("b09", 0.05), 0.30)
    place(buf, beep(0.30, 2400, 0.5), at("b09", 0.62), 0.14, pan=0.3)

    # b10 · camera one: the drone opens, the ticks run out, everything stops
    place(buf, drone(b["b10"]["dur"] * 0.92, 36.7, 1.0), at("b10", 0.02), 0.34)
    place(buf, heartbeat(b["b10"]["dur"] * 0.8, 86.0, 0.9), at("b10", 0.12), 0.30)
    t2 = at("b10", 0.10)
    while t2 < at("b10", 0.78):
        place(buf, tick(0.30 + 0.30 * (t2 - at("b10", 0.1)) / b["b10"]["dur"], 1.0),
              t2, 0.34, pan=0.2)
        t2 += 1.0
    place(buf, gravel(1.2, 1.0), at("b10", 0.80), 0.30, pan=-0.15)   # the feed tearing
    place(buf, swell(2.2, 1.0), at("b10", 0.74), 0.72)

    # the cut: the line drops, one beep, then nothing at all
    place(buf, beep(0.12, 1180, 1.0), tl["black_at"] - 0.40, 0.55)
    cut = np.zeros((int(0.9 * SR), 2), np.float32)
    place(buf, cut, tl["black_at"] - 0.05, 1.0)             # hard silence, by overwrite
    i = int((tl["black_at"] - 0.05) * SR)
    buf[i:i + len(cut)] *= 0.0
    place(buf, thump(44, 1.6, 1.0), tl["black_at"] + 0.04, 0.80)
    place(buf, swell(1.8, 0.8), tl["card_at"], 0.85)
    place(buf, drone(tl["total"] - tl["card_at"], 49.0, 0.8), tl["card_at"] + 0.2, 0.30)

    return buf


'''
s = s[:start] + new + s[end:]

# output name for this film
s = s.replace('''    out = a.out or os.path.splitext(a.video)[0].replace("video", "eleven-eleven-p3") + ".mp4"''',
'''    out = a.out or os.path.join(os.path.dirname(HERE), "seven-minutes-later-p1.mp4")''')

io.open(P, "w", encoding="utf-8").write(s)
print("score rewritten", len(s))
