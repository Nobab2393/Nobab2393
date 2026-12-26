# চরিত্রহীন মুরগির ডিম!

The full main film retains the scripted Bengali dialogue and punchline. The previous narrator performs every role at 1.25×; the original 36.2-second animation timeline is stretched locally to fit the speech. Dialogue was generated in groups, so speaker changes, captions and text-driven mouth shapes are approximate rather than phoneme-aligned. Music, market ambience and sound effects are synthesized approximations. The 1080×1920 60 fps output is rasterized at 540×960 and upscaled.

To reproduce: install the dependencies in package.json and Python numpy, scipy and imageio-ffmpeg; use the Bengali and emoji fonts referenced in render.ts; create work/, run prep.py, run render.ts with FFMPEG set to the ffmpeg executable, then run mix.py. The src directory contains the supplied animation source.
