#!/bin/bash
# full render: canvas frames -> x264 (memory-lean), muxed with the mastered mix
set -e
cd "$(dirname "$0")/.."
FF=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
OUT=${1:-/tmp/apaa-year-end-2d.mp4}
node src/render.mjs 2>/tmp/render.log | "$FF" -v warning -y \
  -f rawvideo -pix_fmt rgba -s 1080x1920 -r 60 -i - \
  -i assets/mix.wav \
  -map 0:v -map 1:a -t 42 \
  -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -profile:v high -level 4.2 -g 120 -bf 2 -threads 2 \
  -c:a aac -b:a 192k -ar 48000 -shortest "${OUT%.mp4}-raw.mp4"
"$FF" -v error -y -i "${OUT%.mp4}-raw.mp4" -c copy -movflags +faststart "$OUT"
rm -f "${OUT%.mp4}-raw.mp4"
echo "done $OUT"
