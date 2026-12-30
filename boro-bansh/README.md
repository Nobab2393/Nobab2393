# পৃথিবীর সবচেয়ে বড় বাঁশ!

Full-episode MP4 rendered from the supplied canvas character, scenes, script and player engine. Vertical 1080×1920 at 24 fps; runtime 54.5 seconds. The complete script and double-entendre are retained, and the title and end card remain. Spoken subtitles were removed by request; labels belonging to the scenes are still present. The separately supplied acting test was not rendered.

The source's browser `speechSynthesis` is replaced by the previously selected Bengali narrator; the story timing follows those speech clips rather than the original estimated line durations. The code's text-based viseme and cue estimates are not audio-aligned phoneme-level lip sync. Browser WebAudio music and effects are reconstructed offline in the source's mystery/rise/silence/sad moods, and are not an exact capture of the browser sound. Unsupported emoji glyphs were redrawn as simple vector icons.

## Rebuild
Requires Node, Python with numpy, scipy and imageio-ffmpeg, and the Bengali font in `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```sh
npm ci
mkdir -p work
python prep.py
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.ts
python mix.py
```
