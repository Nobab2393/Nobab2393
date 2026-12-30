# দ্য ডেডলি পাজল: পার্ট ২

A 45-second, 24 fps vertical procedural animation adapted from the supplied screenplay, reusing Arif's Part 1 character artwork and rendering engine. The SVG frames are rendered at 540×960 and upscaled to 1080×1920. The animation is limited/procedural, not hand-animated cinematic character performance. On-screen captions are shortened summaries, not verbatim subtitles. Narration uses the Part 1 narrator; some sections are sped up substantially (up to approximately 1.8×) to fit the full script in the requested runtime. The laser hum, heartbeat, alarms, crash, door and stylized synthetic laugh are procedurally generated approximations. The end card says “COMING SOON” rather than promising a release date. The 9/1 clue is intentionally unresolved; the prompt's suggested arithmetic is not presented as a proven solution.

## Suggested pinned comment

৯ আর ১ দিয়ে কীভাবে ০ বানানো যায়? দেখি কার মাথায় সবচেয়ে বেশি বুদ্ধি! 🤔 তোমার থিওরি কমেন্ট করো!

## Reproducing

Requires Node, npm, Python with numpy, scipy, imageio-ffmpeg, and the bundled Noto Sans Bengali font at `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```
npm ci
mkdir -p work
printf '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><dir>%s/../deadly-puzzle-extract/public</dir><dir>/usr/share/fonts</dir><cachedir>%s/work/fontcache</cachedir></fontconfig>' "$PWD" "$PWD" > work/fonts.conf
export FONTCONFIG_FILE="$PWD/work/fonts.conf"
export FFMPEG="$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.tsx
python mix.py
```
