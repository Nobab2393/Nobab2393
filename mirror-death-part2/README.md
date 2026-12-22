# দ্য মিরর অব ডেথ — Part 2

A procedural SVG adaptation of the supplied Mirror Part 2 story, following the user's choice to use the Deadly Puzzle character engine rather than the Shayan artwork from Mirror Part 1. Full-color frames are rendered at 540×960 and upscaled to 1080×1920, 24 fps. The supplied mirror props, timer, ice, blade, wound, heart, corpse, word card and finale card are approximate animated drawings, not a full acting rig. Framing and hand/wound placement were adapted for readability.

## Audio and timing

- The opening line “গলায় পচা হাতের ফাঁস...” is **on screen but unvoiced**: the speech generator did not produce it. All remaining narration uses the existing Bengali narrator. The final release line and card say “coming soon”, as selected, rather than promising tomorrow at 8.
- “প্রতিবিম্ব” is voiced with quiet, reverberant speech; it is not a genuinely whispered performance. Sound effects and score are synthesized approximations.
- The selected silence is background-only: the pre-encode music and effect buses are zero for exactly one second, while narration continues. AAC may introduce small boundary artifacts.
- Natural-speed speech and the word/loop spacing make the episode longer than 45 seconds. The timer is adjusted to reach zero at the reveal, not a real-time stopwatch. Grouped clips use proportional text timing, so subtitle alignment is approximate.
- The finale card is followed by black frames. Decoded first and last video frames were verified identical (MD5 `f07d0b060e007107c339f63652210453`); audio-loop seamlessness is not guaranteed.

Contains stylized injury, blood, horror imagery and rapid visual effects.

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
