# Multiverse animation film

This folder contains the Next.js animation studio source and the renderer used to export the attached story as a vertical 90-second film.

## Run the animation studio

```sh
npm install
npm run dev
```

## Rebuild the exported film

The renderer uses Node.js, `tsx`, `sharp`, `@resvg/resvg-js`, FFmpeg (the script currently locates the imageio-ffmpeg binary from the sibling `ComfyUI/.venv`), Python with NumPy/SciPy/imageio-ffmpeg, and the six Bengali narration WAVs in this folder. The Bengali font is `../303-cinematic-part1/HindSiliguri-Regular.ttf`.

```sh
node --import tsx render_code_video.tsx
python assemble_video.py
```

The frame renderer writes `../deadly-puzzle/rig-ready/code-film-frames.mp4`; the assembler writes `../deadly-puzzle/rig-ready/mukhosher-pechoner-shashok-90s-1080x1920.mp4`.

The original export is 1080 × 1920, 24 fps, 90 seconds, H.264 video with AAC audio. Its MP4 is under `deadly-puzzle/rig-ready/`.

## “Doomsday: A Father's Last Gift” alternate project

The studio now also includes `BABAR_UPOHAR` as a separate project tab; the original film remains available. The new story reuses the existing cel-shaded rigs with a project-local palette, aliases and added props. Render it with:

```sh
PROJECT=upohar node --import tsx render_code_video.tsx
python assemble_upohar.py
```

The ten `upohar-voice-*.wav` clips are the distinct Bengali narrator, Doom, Tony, Peter and Strange performances used in this alternate cut. The assembler adds a custom score and effects, then exports `deadly-puzzle/rig-ready/doomsday-babar-er-shesh-upohar-90s-1080x1920.mp4`.
