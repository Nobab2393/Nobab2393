#!/usr/bin/env python3
"""Generate a 45-second Goku vs Ben 10 image-to-video sequence with Wan 2.1.

Run --help for options. This invokes a large external model; it is not a
frame-interpolation or pan-and-zoom substitute for character animation.
"""
from __future__ import annotations
import argparse
import math
from pathlib import Path
import shutil
import subprocess
import sys
import wave

# Each shot uses its correspondingly numbered PNG as the first-frame reference.
ACTIONS = [
    "Goku and Ben stand facing each other, wind blowing their clothes, both take a fighting stance.",
    "Ben raises his left wrist and activates the Omnitrix, green light pulses, he smiles.",
    "Goku bends his knees and powers up, blue-white energy and wind swirl around him.",
    "Ben presses the Omnitrix, vivid green transformation energy swirls around his body.",
    "Four Arms charges forward and Goku steps back into a defensive martial arts stance.",
    "Four Arms throws a powerful punch; Goku raises both arms to block, dust bursts outward.",
    "Four Arms pounds the ground with his fists; Goku leaps away over the cracking ground.",
    "Goku flies forward and fires a bright blue energy blast; Four Arms raises his arms to block.",
    "Smoke rises after the impact as green Omnitrix light surrounds Four Arms.",
    "Diamondhead appears in green light and turns toward Goku, crystalline body catching the sun.",
    "Diamondhead raises a crystal shield to block Goku's blue energy blast, sparks scatter.",
    "Diamondhead raises crystal pillars and Goku dodges between them at high speed.",
    "Goku hovers over the crystal pillars and smiles; Diamondhead looks up and braces.",
    "Green Omnitrix light surrounds Diamondhead as he changes back into teenage Ben.",
    "Ben taps the watch on his left wrist, green light pulses, Goku prepares for the next move.",
    "XLR8 sprints around Goku leaving fast blue-green trails while Goku turns to follow.",
    "Goku and XLR8 race side by side through the canyon, dust and speed lines streaming behind.",
    "Goku and XLR8 exchange a rapid friendly clash, blue and green energy radiates outward.",
    "The dust settles, Ben returns to human form, both fighters relax and smile at each other.",
    "Goku and Ben step forward and fist bump with friendly smiles as sunset light glows behind them.",
]
NEGATIVE = ("static still image, freeze frame, slideshow, subtitles, watermark, text, "
            "extra limbs, malformed hands, distorted face, duplicate character, flickering")
STYLE = ("Anime action scene, cel shaded, sunset rocky desert canyon, preserve the appearance "
         "of the characters and clothing in the input image, dynamic continuous body motion. ")
MODEL = "Wan-AI/Wan2.1-I2V-14B-480P-Diffusers"
WIDTH, HEIGHT, MODEL_FPS = 480, 832, 16
GENERATED_FRAMES, USED_FRAMES = 37, 36  # 4n+1 generated; 36 / 16 = 2.25 seconds
SHOTS = 20


def run(cmd: list[str]) -> None:
    print("+", " ".join(str(x) for x in cmd), flush=True)
    subprocess.run(cmd, check=True)


def image_files(directory: Path) -> list[Path]:
    paths = [directory / f"{i:02}.png" for i in range(1, SHOTS + 1)]
    missing = [p for p in paths if not p.is_file()]
    if missing:
        raise FileNotFoundError("Missing input images: " + ", ".join(map(str, missing)))
    return paths


def generate_shot(pipe, image_path: Path, output: Path, index: int, steps: int) -> None:
    import torch
    from PIL import Image, ImageOps

    with Image.open(image_path) as img:
        image = ImageOps.fit(img.convert("RGB"), (WIDTH, HEIGHT), method=Image.Resampling.LANCZOS)
    generator = torch.Generator(device="cuda").manual_seed(20261123 + index)
    with torch.inference_mode():
        frames = pipe(
            image=image, prompt=STYLE + ACTIONS[index], negative_prompt=NEGATIVE,
            height=HEIGHT, width=WIDTH, num_frames=GENERATED_FRAMES,
            num_inference_steps=steps, guidance_scale=5.0, generator=generator,
        ).frames[0]
    if len(frames) < USED_FRAMES:
        raise RuntimeError(f"Shot {index + 1}: got only {len(frames)} frames")
    temp = output.with_name(output.stem + ".partial.mp4")
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo",
               "-pixel_format", "rgb24", "-video_size", f"{WIDTH}x{HEIGHT}",
               "-framerate", str(MODEL_FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
               "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-r", str(MODEL_FPS), str(temp)]
    process = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        assert process.stdin is not None
        for frame in frames[:USED_FRAMES]:
            process.stdin.write(frame.convert("RGB").tobytes())
        process.stdin.close()
        if process.wait() != 0:
            raise RuntimeError(f"ffmpeg failed encoding shot {index + 1}")
        temp.replace(output)
    except BaseException:
        process.kill()
        process.wait()
        temp.unlink(missing_ok=True)
        raise


def soundtrack(path: Path) -> None:
    """Produce an original, simple electronic bed and synthetic impacts, not dialogue."""
    import numpy as np
    sr, duration = 24000, 45
    n = sr * duration
    result = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(1729)

    def mix(start, samples):
        pos = max(0, round(start * sr)); count = min(len(samples), n - pos)
        if count > 0:
            result[pos:pos + count] += samples[:count]

    notes = [110.0, 130.81, 146.83, 164.81, 146.83, 130.81, 98.0, 130.81]
    step = 60 / 124 / 2
    for i, start in enumerate(np.arange(0, duration, step)):
        t = np.arange(int(.24 * sr)) / sr
        f = notes[i % len(notes)]
        envelope = np.minimum(t / .01, 1) * np.exp(-8 * t)
        mix(float(start), .07 * np.sin(2 * np.pi * f * t) * envelope)
        if i % 4 == 0:
            mix(float(start), .045 * np.sin(2 * np.pi * f * .5 * t) * envelope)
    for i in range(1, 19):
        start = i * 2.25
        t = np.arange(int(.36 * sr)) / sr
        env = np.minimum(t / .01, 1) * np.exp(-12 * t)
        phase = 2 * np.pi * (105 * t - 65 * t * t)
        mix(start, .13 * np.sin(phase) * env + .04 * rng.standard_normal(len(t)) * env)
    fade = np.minimum(np.arange(n) / (sr * .4), 1) * np.minimum((n - np.arange(n)) / (sr * 1.0), 1)
    pcm = (np.clip(result * fade, -.95, .95) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(sr); wav.writeframes(pcm.tobytes())


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--images", type=Path, default=Path("../goku-ben10"), help="directory containing 01.png through 20.png")
    p.add_argument("--work", type=Path, default=Path("work"))
    p.add_argument("--output", type=Path, default=Path("goku-vs-ben10-45s.mp4"))
    p.add_argument("--steps", type=int, default=40)
    p.add_argument("--resume", action="store_true", help="reuse successfully encoded existing shot files")
    p.add_argument("--no-offload", action="store_true", help="load full model on GPU instead of CPU offload")
    p.add_argument("--dry-run", action="store_true", help="check inputs and shot plan without loading the model")
    args = p.parse_args()
    if args.steps < 1:
        p.error("--steps must be positive")
    paths = image_files(args.images)
    if not shutil.which("ffmpeg"):
        raise RuntimeError("ffmpeg must be installed and available on PATH")
    if args.dry_run:
        print(f"Found {len(paths)} PNGs. Plan: {SHOTS} shots × 2.25 seconds = 45 seconds.")
        for i, (path, action) in enumerate(zip(paths, ACTIONS), 1):
            print(f"{i:02}: {path} — {action}")
        return

    import torch
    from diffusers import AutoencoderKLWan, WanImageToVideoPipeline
    if not torch.cuda.is_available():
        raise RuntimeError("A CUDA-capable NVIDIA GPU is required. See README for memory guidance.")
    if not torch.cuda.is_bf16_supported():
        raise RuntimeError("This example requires an NVIDIA GPU with bfloat16 support.")
    args.work.mkdir(parents=True, exist_ok=True)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    print("Loading model; first run downloads a large checkpoint.", flush=True)
    vae = AutoencoderKLWan.from_pretrained(MODEL, subfolder="vae", torch_dtype=torch.float32)
    pipe = WanImageToVideoPipeline.from_pretrained(MODEL, vae=vae, torch_dtype=torch.bfloat16)
    if args.no_offload:
        pipe.to("cuda")
    else:
        pipe.enable_model_cpu_offload()
    pipe.vae.enable_tiling()
    for i, path in enumerate(paths):
        clip = args.work / f"shot-{i + 1:02}.mp4"
        if args.resume and clip.is_file() and clip.stat().st_size > 0:
            print(f"Reusing {clip}", flush=True)
            continue
        print(f"Generating shot {i + 1}/{SHOTS}: {ACTIONS[i]}", flush=True)
        generate_shot(pipe, path, clip, i, args.steps)
        torch.cuda.empty_cache()
    listing = args.work / "clips.txt"
    listing.write_text("".join(f"file 'shot-{i:02}.mp4'\n" for i in range(1, SHOTS + 1)), encoding="utf-8")
    sound = args.work / "soundtrack.wav"
    soundtrack(sound)
    # The model makes 16 distinct frames/sec. fps=60 duplicates frames; no interpolation is claimed.
    vf = "scale=1080:1920:flags=lanczos,setsar=1,fps=60,format=yuv420p"
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0",
         "-i", str(listing), "-i", str(sound), "-map", "0:v:0", "-map", "1:a:0", "-vf", vf,
         "-frames:v", "2700", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
         "-c:a", "aac", "-b:a", "192k", "-t", "45", "-movflags", "+faststart", str(args.output)])
    print(f"Done: {args.output}")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, FileNotFoundError, subprocess.CalledProcessError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        raise SystemExit(1)
