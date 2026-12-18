# Part 3 cel-shaded redesign — design and early acting prototype

The user chose Part 3, the full script rather than a strict 45-second cut, newly designed characters, and one Bangla narrator. The five full-body portraits and the six Farhan facial studies are AI-generated design references, not animation rigs. The other four characters do not yet have six illustrated expression states. Independently generated expression images differ in facial details, so exact consistency is not verified. Farhan and Niloy's cleaned references remove unintended wristwatches; Rafi keeps the blue-dial watch.

## Acting prototype — does not yet meet the requested standard

The 9.5-second prototype shows Farhan listening to the line about Rafi and then speaking “আজ রাতেই সব সত্যি বের হবে।” Both lines use the same selected narrator voice. It uses a static generated illustration, overlaid eyelid blinks, a single rigid arm cutout rotated in reaction, and energy-gated mouth shapes during the second line. There are visible cutout seams. The body, face and head do not have a complete jointed rig or a convincing change of expression, and there is no genuine breathing or independently bending elbow. The mouth is **not phoneme aligned**, and caption timing is approximate. It is not an acceptable demonstration of the requested complete acting, and should not be represented as such. No full video has been made; the user's approval is required before full production.

## Technical

Prototype output is 1080×1920 at 24fps, 228 frames and 9.5 seconds; FFmpeg decoded it successfully. `test/render.py` requires pillow, numpy, freetype-py, uharfbuzz and imageio-ffmpeg, plus Bengali shaping and font assets from `../cel-style-sample/`. `make_sheet.py` builds the reference sheet using Pillow and system DejaVu fonts. Reproduction may vary with library versions.
