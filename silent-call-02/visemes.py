"""What the mouth is doing, frame by frame.

A level meter only says how loud; a mouth needs a shape. So every take is cut into 1/24 s
windows and each window is measured three ways — loudness, spectral centroid, and where the
energy sits between 90 Hz and 5 kHz. That is enough to tell an open «আ» from a spread «ই» from a
rounded «ও», and to tell a pressed-lip «ম/ব/প» from a line that has simply gone quiet.

    python3 visemes.py             # prints a histogram per take
"""

import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
FPS = 24

CLOSED, PRESS, OPEN, SPREAD, ROUND = 0, 1, 2, 3, 4
NAMES = {CLOSED: "closed", PRESS: "press", OPEN: "আ", SPREAD: "ই", ROUND: "ও"}


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def load(path):
    raw = subprocess.run([ffmpeg(), "-v", "quiet", "-i", path, "-f", "f32le",
                          "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def frames(path, fps=FPS):
    """-> [(viseme, amount)] at `fps`, one entry per frame of the take."""
    x = load(path)
    win = int(SR / fps)
    n = len(x) // win
    if not n:
        return []
    raw = []
    for i in range(n):
        seg = x[i * win:(i + 1) * win]
        rms = 20.0 * np.log10(max(1e-9, float(np.sqrt(np.mean(seg ** 2)) + 1e-9)))
        w = seg * np.hanning(len(seg))
        spec = np.abs(np.fft.rfft(w, 2048))
        f = np.fft.rfftfreq(2048, 1.0 / SR)
        tot = float(spec.sum()) + 1e-9
        centroid = float((f * spec).sum()) / tot
        low = float(spec[(f > 90) & (f < 800)].sum()) / tot
        mid = float(spec[(f >= 800) & (f < 2200)].sum()) / tot
        high = float(spec[(f >= 2200) & (f < 5200)].sum()) / tot
        amp = float(np.clip((rms + 42.0) / 30.0, 0.0, 1.0))

        if rms < -40.0:
            v = CLOSED
        elif high > 0.26 or centroid > 1750.0:
            v = SPREAD                      # ই / এ — wide and thin
        elif low > 0.52 and centroid < 900.0:
            v = OPEN                        # আ / অ — the jaw is down
        elif mid + high < 0.30 and centroid < 1150.0:
            v = ROUND                       # ও / উ — lips pushed forward
        elif amp < 0.30:
            v = PRESS                       # ম / ব / প — closed but the line is live
        else:
            v = OPEN if low > 0.45 else SPREAD
        raw.append((v, amp))

    # a mouth cannot chatter at 24 fps: hold every shape for at least two frames, and let a
    # one-frame outlier between two equal neighbours be overruled
    for _ in range(2):
        out = []
        for i, (v, a) in enumerate(raw):
            if 0 < i < len(raw) - 1 and raw[i - 1][0] == raw[i + 1][0] != v:
                v = raw[i - 1][0]
            out.append((v, a))
        raw = out
    # hold: a run shorter than two frames is absorbed by the shape before it
    held, i = [], 0
    while i < len(raw):
        j = i
        while j < len(raw) and raw[j][0] == raw[i][0]:
            j += 1
        v = raw[i][0]
        if j - i < 2 and held:
            v = held[-1][0]
        for k in range(i, j):
            held.append((v, raw[k][1]))
        i = j
    return held


if __name__ == "__main__":
    import glob
    for path in sorted(glob.glob(os.path.join(HERE, "audio", "trim", "b*.mp3"))):
        fr = frames(path)
        hist = {}
        for v, _ in fr:
            hist[v] = hist.get(v, 0) + 1
        top = "  ".join("%s %d%%" % (NAMES[k], round(100 * c / max(1, len(fr))))
                        for k, c in sorted(hist.items()))
        print("%-10s %4d frames  %s" % (os.path.basename(path), len(fr), top))
