import numpy as np, subprocess, wave, os
from imageio_ffmpeg import get_ffmpeg_exe
ff = get_ffmpeg_exe(); SR = 48000
TARGET = {"q1": 5.2, "q2": 5.6, "q3": 7.4, "q4": 8.4, "q5": 7.0, "q6": 6.6}
BASE = "/home/user/Nobab2393/assets/pf2"

def load(p):
    raw = subprocess.run([ff, "-v", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768

def span(a, thr=0.02):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, a.size / SR)

os.makedirs(os.path.join(BASE, "w"), exist_ok=True)
for k, tgt in TARGET.items():
    a = load(os.path.join(BASE, k + ".mp3")); s = span(a)
    seg = a[int(max(0, s[0] - 0.03) * SR): int((s[1] + 0.05) * SR)]
    cur = seg.size / SR
    tempo = max(0.92, min(1.32, cur / tgt))
    tmp = "/tmp/%s_t.wav" % k
    with wave.open(tmp, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(seg, -1, 1) * 32767).astype(np.int16).tobytes())
    out = os.path.join(BASE, "w", k + ".wav")
    fin = cur / tempo
    subprocess.run([ff, "-y", "-v", "error", "-i", tmp, "-filter:a",
                    "atempo=%.4f,afade=t=in:st=0:d=0.02,afade=t=out:st=%.3f:d=0.05" % (tempo, max(0.0, fin - 0.06)),
                    "-ar", str(SR), "-ac", "1", out], check=True)
    b = load(out); s2 = span(b)
    print("%s raw %.2f -> %.2f (x%.3f) span %.2f-%.2f" % (k, cur, b.size / SR, tempo, s2[0], s2[1]))
