"""Stickman STEP 2 motion test — walk in, speak one line, one small action.

This is the approval gate from the master spec, not a film. It exists to prove
four things before any story is animated:

  1. the figure WALKS in (feet plant, no skating)
  2. the mouth moves with the voice, not on a loop
  3. idle life never stops — breath, sway, blink
  4. the cinema is in light and camera, not in detail

    .venv/bin/python stick_test.py   -> output/stick_motion_test.mp4
"""
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio_ffmpeg
import shesh.audio as A
import stick as S

W, H = 1080, 1920
FPS = 24
DUR = 8.0
N = int(DUR * FPS)
FF = imageio_ffmpeg.get_ffmpeg_exe()

# ------------------------------------------------------------------ voice
x = A.trim(A.read_mono("shesh/vo/n01_b1.mp3"))
hop = A.SR // FPS
env = np.abs(x)
rms = np.array([math.sqrt(float(np.mean(env[i * hop:(i + 1) * hop] ** 2)))
                for i in range(max(1, len(env) // hop))])
rms = rms / (rms.max() or 1.0)
rms = np.convolve(rms, np.array([0.25, 0.5, 0.25]), "same")


def mouth_at(t):
    """Speech-driven, with a release so the jaw shuts between syllables."""
    i = int(t * FPS)
    if i >= len(rms):
        return 0.0
    v = float(rms[i]) ** 1.25
    prev = float(rms[max(0, i - 2)]) ** 1.25
    return max(v, 0.45 * prev)


def blink_at(t):
    """Irregular, 2-4 s, two frames shut."""
    period = 2.0 + 2.0 * ((math.sin(t * 0.43) + 1) / 2)
    return 0.0 if (t + 0.9) % period < 2.0 / FPS else 1.0


# ------------------------------------------------------------------ staging
GROUND_Y = int(H * 0.72)     # the floor line the feet must meet
FIG_H = 620                  # figure height in px
WALK_SPEED = 150.0           # px per second
START_X = -120.0
STOP_X = W * 0.46
WALK_END = (STOP_X - START_X) / WALK_SPEED     # ~3.7 s

# a layered street: far buildings, fog, a lamp, a foreground railing
def build_bg():
    bg = Image.new("RGB", (W, H), (16, 20, 34))
    d = ImageDraw.Draw(bg)
    # sky gradient, cold teal — danger
    for y in range(GROUND_Y):
        k = y / GROUND_Y
        col = (int(14 + 40 * k), int(22 + 46 * k), int(44 + 54 * k))
        d.line([(0, y), (W, y)], fill=col)
    # far silhouettes
    rng = np.random.default_rng(4)
    x = -40
    while x < W + 40:
        bw = int(rng.integers(50, 130))
        bh = int(rng.integers(220, 620))
        shade = int(rng.integers(18, 30))
        d.rectangle([x, GROUND_Y - bh, x + bw, GROUND_Y], fill=(shade, shade + 4, shade + 12))
        for wy in range(GROUND_Y - bh + 26, GROUND_Y - 30, 42):
            if rng.random() < 0.30:
                d.rectangle([x + 12, wy, x + 28, wy + 16],
                            fill=(220, 190, 120) if rng.random() < 0.5 else (70, 90, 120))
        x += bw + int(rng.integers(10, 40))
    # ground
    d.rectangle([0, GROUND_Y, W, H], fill=(12, 15, 22))
    # a wet reflection band
    d.rectangle([0, GROUND_Y, W, GROUND_Y + 26], fill=(26, 34, 46))
    return bg


BG = build_bg()


def lights(img, t):
    """Key + rim + fog + grain. This is where the cinema lives."""
    arr = np.asarray(img).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # key light: a street lamp off-frame upper-left
    d1 = np.sqrt(((xx - W * 0.10) / (W * 1.15)) ** 2 + ((yy - H * 0.02) / (H * 0.95)) ** 2)
    key = np.clip(1.55 - d1 * 0.95, 0.35, 1.35)
    # rim from behind-right, cold
    d2 = np.sqrt(((xx - W * 1.02) / (W * 0.55)) ** 2 + ((yy - H * 0.30) / (H * 0.70)) ** 2)
    rim = np.clip(1.0 - d2 * 0.55, 0.0, 1.0) * 0.30
    arr[..., 0] = arr[..., 0] * key + rim * 0.35
    arr[..., 1] = arr[..., 1] * key + rim * 0.80
    arr[..., 2] = arr[..., 2] * key + rim * 1.00
    # fog bank, drifting
    fog = (0.5 + 0.5 * np.sin(xx * 0.004 + t * 0.6)) * (0.5 + 0.5 * np.sin(yy * 0.006 - t * 0.4))
    arr = arr * (1.0 - 0.10 * fog[..., None]) + 0.045 * fog[..., None]
    arr = np.clip(arr, 0, 1)
    # vignette
    vig = np.clip(1.30 - np.sqrt(((xx - W / 2) / (W * 0.80)) ** 2 +
                                 ((yy - H * 0.55) / (H * 0.92)) ** 2) * 0.95, 0.30, 1.0)
    arr = np.clip(arr * vig[..., None], 0, 1)
    out = Image.fromarray((arr * 255).astype(np.uint8))
    return out


def camera(img, t, focus_x):
    """A slow push-in and a slight low angle. The camera serves, never replaces."""
    z = 1.0 + 0.045 * (t / DUR)
    cw, ch = W / z, H / z
    cx = focus_x - cw * 0.5
    cy = (GROUND_Y - ch * 0.80)
    cx = max(0, min(W - cw, cx))
    cy = max(0, min(H - ch, cy))
    return img.resize((W, H), Image.LANCZOS, box=(cx, cy, cx + cw, cy + ch))


fig = S.Figure("hero", S.HERO, FIG_H, identifier="cap")
LEG_LEN = (fig.thigh + fig.shin) * FIG_H
HIP_H = LEG_LEN * 0.96          # hip sits this far above the floor when standing


def stance(t):
    """Feet as WORLD positions. This is what makes skating impossible: the
    planted foot's x is a constant while it is planted."""
    return (W * 0.5 - 34, GROUND_Y), (W * 0.5 + 34, GROUND_Y)


frames = []
for i in range(N):
    t = i / FPS
    walk_t = min(t, WALK_END)
    x_now = START_X + walk_t * WALK_SPEED
    stopped = t >= WALK_END

    if not stopped:
        phase = ((x_now - START_X) / (WALK_SPEED / 1.05)) % 1.0
        fn, ff, bob = S.walk_cycle(phase, stride=0.30, lift=0.075)
        hip = (x_now, GROUND_Y - HIP_H + bob * FIG_H)
        # foot targets = hip + the gait offset, snapped to the floor
        ft_n = (x_now + fn[0] * FIG_H, GROUND_Y + fn[1] * FIG_H)
        ft_f = (x_now + ff[0] * FIG_H, GROUND_Y + ff[1] * FIG_H)
        swing = math.sin(phase * math.tau)
        pose = S.Pose(
            lean=0.07,
            arm_n=(-0.62 * swing, 0.30), arm_f=(0.62 * swing, 0.30),
            blink=1.0, mouth=0.0,
            foot_targets=(ft_n, ft_f),
        )
        hip_pos = hip
    else:
        # settle, then talk. Feet are FIXED here — contact must not drift.
        k = min(1.0, (t - WALK_END) / 0.40)
        breath = math.sin(t * math.tau * 0.28)
        sway = math.sin(t * math.tau * 0.17 + 0.7)
        foot_n, foot_f = stance(t)
        # a tiny weight shift moves the HIP, never the planted feet
        hip_pos = (W * 0.5 + sway * 3.0, GROUND_Y - HIP_H + breath * 1.6)
        pose = S.Pose(
            lean=0.02 + breath * 0.008,
            head_turn=math.sin(t * 0.6) * 0.35,
            head_tilt=sway * 0.06,
            arm_n=(-0.20 + sway * 0.05, 0.30 + breath * 0.03),
            arm_f=(0.20 - sway * 0.05, 0.30 + breath * 0.03),
            blink=blink_at(t),
            mouth=mouth_at(t - WALK_END) if t > WALK_END + 0.3 else 0.0,
            mouth_shape="line",
            brow=0.12 + 0.25 * max(0, math.sin(t * 0.9)),
            foot_targets=(foot_n, foot_f),
        )

    frame = BG.copy()
    fig_img, joints = S.draw_figure(W, H, fig, pose, origin=hip_pos)

    # contact shadows, anchored to the ACTUAL feet
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    for foot in joints["feet"]:
        sd.ellipse([foot[0] - 44, GROUND_Y - 13, foot[0] + 44, GROUND_Y + 15],
                   fill=(0, 0, 0, 155))
    sh = sh.filter(ImageFilter.GaussianBlur(8))
    frame = Image.alpha_composite(frame.convert("RGBA"), sh)
    frame.alpha_composite(fig_img)
    frame = frame.convert("RGB")

    frame = lights(frame, t)
    frame = camera(frame, t, hip_pos[0])
    frames.append(np.asarray(frame))

out = os.path.join(S.BUILD, "_stick_test.mp4")
p = subprocess.Popen([FF, "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                      "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-crf", "20",
                      "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
                     stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for f in frames:
    p.stdin.write(f.tobytes())
p.stdin.close()
p.wait()

mix = os.path.join(S.BUILD, "_stick_mix.m4a")
subprocess.run([FF, "-y", "-i", "shesh/vo/n01_b1.mp3", "-t", str(DUR),
                "-af", "adelay=400|400,afade=t=out:st=7.2:d=0.8",
                "-c:a", "aac", "-b:a", "128k", mix], capture_output=True)
final = os.path.join(S.HERE, "output", "stick_motion_test.mp4")
subprocess.run([FF, "-y", "-i", out, "-i", mix, "-c:v", "copy", "-c:a", "aac",
                "-shortest", "-movflags", "+faststart", final], capture_output=True)
print("final ->", final, os.path.getsize(final) // 1024, "KB", N, "frames")

tiles = [Image.fromarray(frames[int(i * (N - 1) / 7)]).resize((W // 4, H // 4), Image.LANCZOS)
         for i in range(8)]
sheet = Image.new("RGB", (W // 4 * 4, H // 4 * 2))
for i, tl in enumerate(tiles):
    sheet.paste(tl, ((i % 4) * W // 4, (i // 4) * H // 4))
sheet.save(os.path.join(S.BUILD, "_stick_test_sheet.png"))
print("sheet saved")
