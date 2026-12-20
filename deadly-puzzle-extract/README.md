# The Deadly Puzzle: Part 1 — video export

This is a rendered adaptation of the user-supplied procedural SVG animation, not an extracted existing video file. The source animation had no export function. The 24 fps MP4 is rendered at 540×960 and upscaled to 1080×1920. The unavailable Google TTS has been replaced by nine generated Bengali narration clips using one voice. Lines within each clip are assigned durations by text length, so captions, highlighted words, and mouth movement are approximate, not phoneme-synchronized. The source's Web Audio background music and sound effects are omitted. The end card's unsupported specific release-time claim was replaced with “PART 2 COMING NEXT”.

To reproduce with Node 22+, Python with numpy and imageio-ffmpeg, and an ffmpeg build with libx264:

```
npm ci
mkdir -p work
python prepare_audio.py
printf '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><dir>%s/public</dir><dir>/usr/share/fonts</dir><cachedir>%s/work/fontcache</cachedir></fontconfig>' "$PWD" "$PWD" > work/fonts.conf
export FONTCONFIG_FILE="$PWD/work/fonts.conf"
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.tsx
python mix_audio.py
```

`render.tsx` uses the supplied story, characters and animation engine. `audio/` contains replacement speech; `public/NotoSansBengali.ttf` is the Noto Sans Bengali font (see `FONT-LICENSE.txt`). Intermediate files in `work/` are not needed for playback.

## Scored edition

`deadly-puzzle-part1-with-score-1080x1920.mp4` adds a synthesized suspense drone, dissonant score, gas hiss and timed effects (heartbeat, clock, alarms, impacts and glitch) based on the original source's cues. It is an approximation of the browser-generated audio, not a recording of the original soundtrack. The original narration and picture remain unchanged. To reproduce it after the steps above, install SciPy and run:

```
npx tsx render.tsx --timeline-only
python add_score.py
```

## Alternate Arif voice

`deadly-puzzle-part1-young-arif-1080x1920.mp4` replaces the three Arif speech clips with the selected voice in `arif-voice/`, while keeping the narrator and synthesized score. The animation, captions, and effects were retimed to the new speech durations; captions and mouth animation remain approximate rather than phoneme-aligned. To reproduce, use the same prerequisites above:

```
ARIF_VOICE=1 python prepare_audio.py
npx tsx render.tsx
OUTPUT_VIDEO=work/new-voice-silent-score.mp4 python mix_audio.py
INPUT_VIDEO=work/new-voice-silent-score.mp4 OUTPUT_VIDEO=deadly-puzzle-part1-young-arif-1080x1920.mp4 python add_score.py
```
