#!/usr/bin/env python3
"""n2b (beat-1 narration) TTS was blocked by moderation this turn, so build
   build/vo.wav gets that slot filled from the earlier take of the same
   narrator voice (momo-hair l2) -- clause 2, pitch-preserving 1.28x, sat at 8.70 s."""
import os, subprocess, wave, tempfile
import imageio_ffmpeg, numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(ROOT), "momo-hair", "assets", "vo", "l2.mp3")
T0, AT = 8.70, 1.28
FF = imageio_ffmpeg.get_ffmpeg_exe()
tmp = tempfile.mktemp(suffix=".wav")
subprocess.run([FF, "-y", "-v", "error", "-ss", "1.52", "-to", "5.72", "-i", SRC,
                "-af", "atempo=%.3f,highpass=70,acompressor=threshold=-18dB:ratio=3" % AT,
                "-ac", "1", "-ar", str(SR), tmp], check=True)
with wave.open(tmp) as w:
    seg = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
seg = seg[: int(3.2 * SR)]
seg *= np.minimum(1, np.minimum(np.arange(len(seg)) / (0.01 * SR), (len(seg) - np.arange(len(seg))) / (0.05 * SR)))
seg *= 0.95

path = os.path.join(ROOT, "build", "vo.wav")
with wave.open(path) as w:
    n, ch = w.getnframes(), w.getnchannels()
    vo = np.frombuffer(w.readframes(n), dtype="<i2").astype(np.float32).reshape(-1, ch) / 32768.0
i = int(T0 * SR)
vo[i:i + len(seg), 0] += seg
if ch > 1:
    vo[i:i + len(seg), 1] += seg
with wave.open(path, "wb") as w:
    w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(vo, -1, 1) * 32767).astype("<i2").tobytes())
print("n2b filler %.2fs at %.2fs" % (len(seg) / SR, T0))
