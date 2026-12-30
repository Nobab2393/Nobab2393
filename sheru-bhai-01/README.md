# SHERU BHAI · «MONDAY KA FRANCHISE»

**9:16 · 1080×1920 · 30 fps · 1:32 · 10 scenes · 20 lines · 3 voices (voice-45 / voice-58 / voice-59)**

Mini Sheru hates Mondays. So Sheru Bhai does what any self-respecting billionaire father does:
he calls Lomdi Bhai and buys **every Monday on Earth** — and shuts them down.

What follows is the most expensive mistake in parenting history: the world gets a permanent
Sunday, every shop stays shut, salaries stop, ice cream runs out — and by day five the kid is
begging for Monday to come back. Sheru pays a *second* trillion to get it back, because the only
thing he loves more than money is his beta's mood.

## What's here

| File | What it does |
|---|---|
| `lines.py` | the ten scenes and their twenty lines, in order |
| `scene/s01…s10.png` | ten 9:16 stills, painted from prompts that carry the full character DNA |
| `audio/*.mp3` | one clip per line: Sheru (voice-45), Mini (voice-58), Lomdi (voice-59) |
| `make.py` | camera move, grade, subtitles, the beat under it, the mux |
| `fonts/` | DejaVu, for the Latin titles and subtitles |

## Commands

```
python3 make.py --stills 3,26,50     # a few frames, for a look
python3 make.py                      # build/video.mp4 + build/mix.wav -> sheru-bhai-01-1080x1920.mp4
python3 make.py --silent             # picture only
```

## Notes

* **The voice.** Sheru is `voice-45` — the heaviest read on the shelf: slow, low, bored of money.
  Mini is `voice-58` (bright, childish), Lomdi is `voice-59` (nasal, fast, salesman). All three
  read Hindi natively; the subtitles stay in the Hinglish the script was written in.
* **The pace.** Each line gets a 0.22 s breath, each scene a short lead-in and tail; the whole
  voice track is laid at 1.05× so the reel keeps moving without the boss losing his weight.
* **The subtitles are burned in.** Most people watch reels on mute, so every line is on screen
  with a speaker tag in that character's colour (Sheru gold, Mini blue, Lomdi orange).
* **The bed** is synthesised in `make.py`: 96 BPM kick/clap/hats, one bass note a bar, and a coin
  bell on every "Trillion Dollar". It ducks 55% under the dialogue.
* **The stills are not video.** They are painted frames with a slow push/pull; for true motion,
  feed each scene's prompt to Veo 3 / Kling with the motion notes from the script — the cuts and
  timings here already match them.
