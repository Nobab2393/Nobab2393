# দ্য ডেডলি পাজল: পার্ট ২ — code-based version

This is a video adaptation of the supplied Part 2 timeline. It retains the complete coded script, Part 1 narrator and Arif's selected separate voice, and the code's camera/acting/sound-cue structure. The extended scene props are drawn by `render.tsx`; the laser, door, keypad, floor opening, shadow, red flash and other effects are procedural approximations rather than a browser recording. The stylized laugh and score/effects are synthesized approximations. The ending is “COMING SOON”, as requested.

The original Part 1 character and animation engine are used with approximate fallback poses for the missing punch, fall and two-hand poses. A clear readable screen-space riddle and keypad close-up replace some camera framing, and the opening gesture is adapted to aim at the red button. The clip groups retain the full speech but internal gaps are removed and per-line timing is estimated by text length. Subtitles and mouth animation are therefore approximate, not phoneme-aligned. The timeline's countdown is mapped from ten to zero over the scripted remaining interval, as in the supplied code, rather than a real-time stopwatch. The puzzle's answer is not revealed.

Output is 24 fps, 540×960 rendered and upscaled to 1080×1920. **Contains repeated red flashes.**

## Reproduce

Requires Node, Python with numpy, scipy and imageio-ffmpeg; Noto Sans Bengali is at `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```
npm ci
mkdir -p work
python prep.py
printf '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><dir>%s/../deadly-puzzle-extract/public</dir><dir>/usr/share/fonts</dir><cachedir>%s/work/fontcache</cachedir></fontconfig>' "$PWD" "$PWD" > work/fonts.conf
export FONTCONFIG_FILE="$PWD/work/fonts.conf"
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.tsx
python mix.py
```
