# নাবিল — রাত ৩:১৩

A fictional **30-second, 1080×1920, 24 fps** Bangla vertical horror-choice short set in Old Dhaka. Nabil is a teenager; the narrator tells his story rather than speaking as Nabil. The mother is both someone to protect and someone to fear. No drowning impact, corpse, blood, weapon, real app branding or resolved ending is shown.

## User-approved production choices

- Exact 30 seconds with the shortened script below; original longer draft was not retained verbatim.
- Previous male narrator `voice-58`; separately auditioned feminine Ammu `voice-59`.
- White faces, black bodies, thin off-white outlines and visible clothing.
- Phone reveal appears before 0:14, with its identifying narration beginning at 14.40s.
- Final question and comment prompt are spoken; A and B are displayed but not read.
- Full Bangla burned-in captions plus `nabil-30-bangla.srt`.
- Character-sheet and motion-test reviews were explicitly skipped.

## Final spoken script

| Time | Speaker | Bangla |
|---|---|---|
| 0:00–0:04 | Narrator | মৃত ভাইয়ের মেসেজ… মায়ের ফোন থেকে? রিপ্লাই দিলে মা মরবে। |
| 0:04–0:12 | Narrator | তানভীর ঈদে বুড়িগঙ্গায় ডুবে মারা যায়। তিন মাস পর, রাত ৩:১৩। মেসেজ: নাবিল, ঘাটে আয়। একা। |
| 0:12–0:18 | Narrator | মা পাশের ঘরে ঘুমাচ্ছে। মায়ের ফোন নাবিলের হাতে। তবু মেসেজ টাইপ হচ্ছে। |
| 0:18–0:23 | Narrator | আম্মু ধাক্কা দিয়েছিল। নদী না। খাট কড়কড় করে উঠল। পায়ের শব্দ থামল দরজার বাইরে। |
| 0:23–0:26 | Ammu | নাবিল… ফোনটা দে, বাবা। |
| 0:27–0:30 | Narrator | তুমি কী করতে? কমেন্টে A বা B। |

The two visual choices are **A — দরজা খোলো** and **B — ঘাটে ছোটো**. The final composition and captions are stable for the last two seconds. “না দিলে ভাই শান্তি পাবে না” remains a visual hook because the approved spoken trim could not fit every original line at a calm pace.

## Timing and sound

Speech clips are trimmed at low-energy edges and receive modest pitch-preserving tempo changes to fit 30 seconds without overlap. Subtitle cues are phrase-level estimates within each generated recording, not forced word alignment. There are exact digital-silence intervals at 13.85–14.35, 23.30–23.80 and 26.60–27.10 seconds; the second is also a pure-black half-second cut. Ambience, drone, heartbeat, typing ticks, vibration, water, dog barks, bed creak, footsteps and hand-on-wood sounds are synthesized locally. No external music, sound-effect or footage recordings are used.

The visuals use three newly generated cinematic 2D background plates and a procedural jointed Pillow rig. Motion includes breathing, blinking, shaking hands, typing dots, water/ripples, fan/net movement, atmosphere, camera moves and hard cuts. Tanvir appears as a one-frame phone-screen reflection at 16.375s, then disappears. It is approximate 2D animation, not hand-drawn feature animation or phoneme-accurate lip sync.

## Rebuild

Requires Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg, plus the existing `bal-somaj-hq-common` helpers and Hind Siliguri font:

```
python nabil-30/audio.py
python nabil-30/render.py
python nabil-30/verify.py
```

Outputs are `nabil-30-1080x1920.mp4` and `nabil-30-bangla.srt`. `verify.py` checks full decode, exact frame count, source and encoded silence, caption coverage, the black cut and the two-second final hold. **No subjective listening review has been performed**: Bangla pronunciation, emotional delivery, phrase alignment, whisper filtering and mix balance still require human review.
