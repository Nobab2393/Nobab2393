# দ্য ডেডলি পাজল: গ্র্যান্ড ফিনালে

A 24 fps vertical video adaptation of the supplied Part 3 timeline, with the complete script and the existing Part 1–2 narrator and Arif voice. Older Arif's dialogue uses the same voice, pitch-lowered and given echo. The quiet “Your turn” line is processed speech, not a genuine whispered performance. The score, claps, door sounds and other effects are synthesized approximations.

The SVG scene renderer reuses Arif's Part 1 artwork with a gray-haired/color-adjusted variant for older Arif. It depicts the keypad, control room, CCTV wall, turning chair, double, handoff and red button using limited procedural animation. Several coded camera positions and missing poses are approximated with readable screen-space staging; the animation is not a full production rig. Clips containing multiple lines have proportional, estimated line timing and no internal gaps, so subtitle timing and mouth movement are approximate, not phoneme-aligned. The on-screen CCTV wall is a representative grid rather than hundreds of separately animated feeds. Frames are rendered at 540×960 and upscaled to 1080×1920.

The code's arithmetic premise is portrayed as the story's keypad logic; simply pressing two digit keys together does not, by itself, mathematically define how a real keypad would add them.

## Reproduce

Requires Node, Python with numpy, scipy, imageio-ffmpeg; Noto Sans Bengali is at `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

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
