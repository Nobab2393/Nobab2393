# দ্য মিরর অব ডেথ — Part 3 (Grand Finale)

A vertical 1080×1920, 24 fps, 59.54-second MP4, made with the same procedural cel-shaded Deadly Puzzle character engine as Mirror Part 2. The supplied story and scene directions were adapted to a standalone renderer; the character acting, mirror, reflection, melting hand, watch, screen crack, camera framing and sound effects are simplified approximations rather than a fully rigged animation. Frames are rendered at 540×960 and upscaled.

The full supplied narration was retained, so runtime exceeds 45 seconds by user choice. Caption timing is estimated within grouped speech clips, not phoneme-aligned. The final narration is quieter with slight echo, not a true whispered performance. The countdown is story-paced to reach zero near the gravity/shadow transition. The chosen one-second background-only silence zeroes the pre-encode music and effect buses, but speech continues; AAC may introduce small boundary artifacts. The final frame is black, but the opening frame differs, as selected. The original comment prompt and finale card remain in the video.

Contains stylized horror, injury, rapid flashing, and high-frequency sound.

## Rebuild
Requires Node and Python with numpy, scipy and imageio-ffmpeg; Bengali font is `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```sh
npm ci
mkdir -p work
python prep.py
printf '<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd"><fontconfig><dir>%s/../deadly-puzzle-extract/public</dir><dir>/usr/share/fonts</dir><cachedir>%s/work/fontcache</cachedir></fontconfig>' "$PWD" "$PWD" > work/fonts.conf
export FONTCONFIG_FILE="$PWD/work/fonts.conf"
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.tsx
python mix.py
```
