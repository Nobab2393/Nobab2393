# ডাক্তার ও ভুলোমনা রোগী

Full 93.14-second episode with all 37 coded Bengali dialogue turns, character designs, captions, chase and ending. The previous narrator voices the doctor; a separately selected voice plays the patient. To retain the original coded runtime without cuts, individual clips are sped approximately 1.25×–2.45×. Generated speech is aligned to each source line slot; captions and text-driven mouth poses are approximately timed, not phoneme-aligned. Music and sound effects are synthesized approximations of the coded audio.

Frames and character compositing layers are rendered natively at 1080×1920/60 fps and piped to ffmpeg for H.264/AAC encoding. Reproduction: run export.ts, prep.py, render-1080.ts with FFMPEG set, then mix-1080.py. Requires Node tsx/@napi-rs/canvas, Python numpy/scipy/imageio-ffmpeg, and fonts referenced by render.ts.

## 1.25× dialogue revision
Every dialogue clip runs at exactly 1.25×. The coded timeline is extended to approximately 110.85 seconds to fit all lines; scenes and effects follow the adjusted timing. Caption and procedural mouth timing remain approximate. Use the `-125` scripts to reproduce the revision.
