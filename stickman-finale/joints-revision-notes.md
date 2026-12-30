# Joints and expressions revision

The same 1:44.29 finale now uses a procedural two-segment rig: shoulder, elbow, wrist, hip, knee and ankle positions are evaluated frame-by-frame. The knees use a two-bone geometric solution to keep the ankles planted, while shoulder and elbow angles vary during gestures. Faces have scene-dependent brow, eye and mouth shapes for concern, fear, anger, focus and sadness, plus blinks and gaze shifts. Narration, music, scenes and approximate subtitles remain from the original cut.

This is still simplified 2D procedural motion, not hand-keyed performance or a physically realistic walk cycle. Figures mainly stand in place, gestures are not precisely aligned to individual words, faces are stylized rather than lip-synced, and some scripted actions are narrated instead of performed. The artistic and loop limitations in the original README still apply. The output is rendered at 540×960 and upscaled to 1080×1920.

Render using `python render-joints.py` with the dependencies documented in README.md. FFmpeg decoded all 2,503 frames successfully; this does not certify animation quality or subtitle sync.
