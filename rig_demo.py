"""Can the flat-vector rig actually carry a scene? A 4-second proof, rendered honestly.

Not a film. A test: a painted studio plate (shesh/plates), one rigged character,
mouth driven from the real voice waveform of n01, blink on its own clock, an
IK arm gesture, and a camera move. If this reads as animation rather than a
sticker sliding around, the hybrid route is viable.

    ../.venv/bin/python rig_demo.py      -> build/_rig_anim.mp4
"""
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio_ffmpeg
import shesh.audio as A
import motion as M
from char import Pose, render
from rig import CHARACTERS, lerp, smoothstep

W, H, FPS = 540, 960, 30
DUR = 4.0
N = int(DUR * FPS)
FF = imageio_ffmpeg.get_ffmpeg_exe()

# ---------------------------------------------------------------- the voice
x = A.trim(A.read_mono("shesh/vo/n01_b1.mp3"))
hop = A.SR // FPS
env = np.abs(x)
rms = np.array([np.sqrt(np.mean(env[i * hop:(i + 1) * hop] ** 2))
                for i in range(max(1, len(env) // hop))])
rms = rms / (rms.max() or 1.0)
rms = np.convolve(rms, np.array([0.25, 0.5, 0.25]), "same")
rms = np.clip(rms * 1.35, 0, 1)


def mouth_at(t):
    """RMS envelope with a decay so the jaw shuts between syllables.

    A raw envelope leaves the mouth hanging open on every soft consonant; the
    release is what makes it read as speech rather than as a volume meter.
    """
    i = int(t * FPS)
    if i >= len(rms):
        return 0.0
    a = float(rms[i])
    b = float(rms[max(0, i - 2)])

    def curve(v):
        return v ** 1.25

    return max(curve(a), 0.45 * curve(b))


# ---------------------------------------------------------------- the plate
PLATE = Image.open("shesh/plates/plate_studio.png").convert("RGB")
PLATE = PLATE.resize((W, H), Image.LANCZOS)
PLATE = ImageEnhance.Brightness(PLATE).enhance(1.30)
PLATE = ImageEnhance.Color(PLATE).enhance(0.92)

CH = CHARACTERS["boss"]
CH.height = 700.0
# one render, reused: the rig's look does not change with the camera, only its size
PROBE = render(CH, Pose(), scale=1.0)
FEET_Y = PROBE.size[1] * 0.53 + 0.462 * CH.height   # hip origin + leg length
print("canvas", PROBE.size, "feet y in canvas", round(FEET_Y, 1))


def figure(pose):
    """Full rig canvas — cropping to a pose's bbox silently cuts off whatever that
    pose happens to move, which is how the legs vanished on the first attempt."""
    return render(CH, pose, scale=1.0)


def grade(base, fig, fx, fy):
    """Sink the figure into the plate: contact shadow, teal shadows, warm rim.

    The first attempt looked pasted on because it was pasted on. A painted
    background has a light direction and a colour; an ungraded flat figure
    ignores both and the eye spots it immediately.
    """
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse(
        [fx + fig.width * 0.14, fy + fig.height * 0.955,
         fx + fig.width * 0.86, fy + fig.height * 1.02],
        fill=(0, 0, 0, 205))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    out = Image.alpha_composite(base.convert("RGBA"), sh)

    f = fig.copy()
    arr = np.asarray(f).astype(np.float32)
    rgb, a = arr[..., :3], arr[..., 3:4] / 255.0
    lum = rgb.mean(2, keepdims=True) / 255.0
    # shadows toward the plate's teal, highlights get a faint warm kiss from the lamp
    teal = np.array([0.72, 0.90, 0.98], np.float32)
    warm = np.array([1.00, 0.94, 0.86], np.float32)
    cool_amt = (1.0 - lum) ** 1.4 * 0.55
    warm_amt = np.clip((lum - 0.62) / 0.38, 0, 1) * 0.30
    rgb = rgb * (1.0 - cool_amt - warm_amt) + rgb * teal * cool_amt + rgb * warm * warm_amt
    # match the plate's black point so the figure does not float over it
    rgb = np.clip(rgb, 0, 255)
    rgb = rgb * 0.90 + 12.0
    f = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8))

    out.alpha_composite(f, (int(fx), int(fy)))
    return out.convert("RGB")


def camera(img, t):
    """A slow push with a breath of handheld drift. Nothing in this film holds still."""
    k = t / DUR
    z = 1.02 + 0.045 * smoothstep(0, 1, k)
    dx = math.sin(t * 1.7) * 2.2
    dy = math.cos(t * 1.1) * 1.6 + 3.0 * smoothstep(0, 1, k)
    cw, ch = W / z, H / z
    cx = (W - cw) / 2 + dx
    cy = (H - ch) / 2 + dy
    cx = max(0, min(W - cw, cx))
    cy = max(0, min(H - ch, cy))
    return img.resize((W, H), Image.LANCZOS, box=(cx, cy, cx + cw, cy + ch))


frames = []
for i in range(N):
    t = i / FPS
    pose = Pose()
    # standing, weight on the front foot, a slow shift between feet
    sway = math.sin(t * 1.15) * 0.010 * CH.height
    pose.hip = (sway, 0.0)
    # Y is DOWN in this rig; feet sit below the hip at 0.462 * height
    pose.foot_n = (0.105 * CH.height, 0.462 * CH.height)
    pose.foot_f = (-0.115 * CH.height, 0.462 * CH.height)
    dx, dy, ta, ha = M.idle(t, amp=1.3)
    pose.torso = ta + math.sin(t * 1.15) * 0.012
    pose.head = ha * 1.4 - 0.02
    pose.blink = 0.05 if (t % 1.85) < (2.0 / FPS) else 1.0
    pose.mouth = mouth_at(t)
    pose.smile = 0.10
    pose.brow = 0.25 + 0.20 * math.sin(t * 0.9)

    # right hand talks; at 2.2 s it lifts into the "on air" gesture and stays
    base = (0.175 * CH.height, 0.215 * CH.height)
    talk = M.talk_hand(t, CH.height, base, amp=0.75, speed=1.15)
    k = smoothstep(2.2, 2.9, t)
    gest = (0.40 * CH.height, -0.05 * CH.height)
    pose.hand_n = (lerp(talk[0], gest[0], k), lerp(talk[1], gest[1], k))
    pose.hand_open = lerp(0.55, 0.12, k)
    pose.hand_f = (-0.19 * CH.height, 0.225 * CH.height + math.sin(t * 2.0) * 3)

    fig = figure(pose)
    # anchor the FEET, not the canvas: the rig's canvas is sized for the tallest pose
    sc = 0.74
    fig = fig.resize((int(fig.width * sc), int(fig.height * sc)), Image.LANCZOS)
    fx = W // 2 - fig.width // 2 + 6
    fy = int(H * 0.945) - int(FEET_Y * sc)

    img = grade(PLATE, fig, fx, fy)
    frames.append(np.asarray(camera(img, t)))

out = "build/_rig_anim.mp4"
p = subprocess.Popen(
    [FF, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
     "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "20",
     "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
    stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for f in frames:
    p.stdin.write(f.tobytes())
p.stdin.close()
p.wait()
print("done ->", out, os.path.getsize(out) // 1024, "KB", N, "frames")

# a contact sheet so the result is inspectable without a player
tiles = [Image.fromarray(frames[int(i * (N - 1) / 7)]) for i in range(8)]
tiles = [t.resize((W // 2, H // 2), Image.LANCZOS) for t in tiles]
sheet = Image.new("RGB", (W // 2 * 4, H // 2 * 2))
for i, tl in enumerate(tiles):
    sheet.paste(tl, ((i % 4) * W // 2, (i // 4) * H // 2))
sheet.save("build/_rig_anim_sheet.png")
print("sheet -> build/_rig_anim_sheet.png")
