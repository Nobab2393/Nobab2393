# দ্য মিরর অব ডেথ — Part 1 video render

The supplied files describe a browser animation; no pre-existing video was included. This MP4 was rendered from the supplied `core.ts`, `draw.ts`, `props.ts`, `render.ts` and `script.ts` with a Node canvas at 1080×1920 and 24 fps. The end-card text is scaled down only when necessary to avoid font-fallback clipping.

The supplied browser player uses system speech synthesis, which is not available in this export environment. Moreover, its recorder captures the Web Audio bus, not the browser speech synthesis. This render substitutes generated Bengali speech (one voice) and source-inspired synthesized effects and score rather than an exact recording of the original Web Audio. To fit the original ~45-second timing, speech segments are accelerated (approximately 1.4×–2.3×); grouped-clip narration, captions and the source's text-derived mouth shapes are only approximately synchronized. The original timer and flashing/glitch effects are retained. Contains horror imagery and flashing effects.

## Reproduce

Requires Node with npm, Python with numpy, scipy and imageio-ffmpeg, and the Noto Sans Bengali font in `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```
npm ci
mkdir -p work
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render-video.ts
python mix.py
```

The source browser's audio implementation is preserved in `src/browser-audio-reference.ts` for comparison. Files in `audio/` are generated replacement narration.
