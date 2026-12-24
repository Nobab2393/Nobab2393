# বাঁশের থিওরি

The full episode is rendered from the supplied multi-character Canvas animation, script, captions and scene design at 1080×1920, 24 fps. It runs 40.42 seconds rather than the coded 31.6 seconds: the user chose to extend it if the complete text at 1.25× did not fit. The separate movement test is not rendered.

The previously selected Bengali voice is sped up using FFmpeg `atempo=1.25`; the final line's volume follows the quieter coded setting, but it is not a true whispered performance. The original script is kept. Visuals, text cues and SFX are retimed using a piecewise-linear mapping from each coded speech interval to its rendered voice clip, keeping the coded gaps. This preserves the scene choreography approximately, but does not make spoken-word alignment or text-based lip sync exact. Audio is synthesized offline as a source-inspired reconstruction, not a capture of the browser WebAudio, and may sound different from the source. Rapid glitch and flash effects are retained.

## Rebuild
Node and Python with numpy, scipy and imageio-ffmpeg are required; Bengali font is `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```sh
npm ci
mkdir -p work
python prep.py
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.ts
python mix.py
```
