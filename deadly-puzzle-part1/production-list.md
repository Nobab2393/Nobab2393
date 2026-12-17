# The Deadly Puzzle — Part 1: production record

## Locked creative decisions

- **Runtime:** approximately **50 seconds**, approved instead of forcing the dense narration into 45 seconds.
- **Character:** Orko is bright blue **#2591F6** with white eyes, fixed short dark hair and one magnifier. Red **#FF302E** is reserved for danger; no villain appears.
- **Cube:** ancient bronze **#69522F**, cyan **#47D7EC** symbols, three dials. It is a prop, not an extra character.
- **Subtitles:** exact Bangla dialogue, bold white with dark outline, bottom centre, one line at a time. Yellow keyword emphasis; red for death/mistake/timer.
- **Voice:** `voice-66`, the deep male Bangla narrator selected during audition after the old narrator ID was found unavailable for new lines.
- **Music/SFX:** original fast ticking, low cinematic pulse, heavy drums, gears, red alarm, sub-bass drop, heartbeat and black-cut jump scare.
- **Screen text:** exact scripted English **“Look Behind You”**, **“PART 2 COMING TOMORROW!”** and **“Follow for Part 2”**.
- **Timer:** starts at 60 at 27 seconds and counts down in real time while visible.
- **Ending:** Orko begins to turn, but the picture cuts to black before any reveal.

## Timeline

| Time | Shot / story beat |
|---|---|
| 00.00–02.55 | Cyan hook, cube and Orko reaction |
| 02.55–05.00 | Fast mechanism push-in and drum hit |
| 05.00–07.25 | Orko close-up; “নিশ্চিত মৃত্যু” |
| 07.25–09.40 | Low-angle cube insert |
| 09.40–12.65 | Orko walks in with planted feet and body bob |
| 12.65–16.85 | Magnifier inspection, eased arm and blink |
| 16.85–19.55 | Three-dial mechanism insert |
| 19.55–22.25 | Confident first-clue setup |
| 22.25–26.80 | Orko turns the first dial |
| 26.85–27.35 | Red impact frame + approximately 0.5-second slow motion |
| 27.00–35.08 | Real-time timer reveal and 60-second warning |
| 35.45–37.40 | “Look Behind You” appears |
| 37.55–40.72 | Orko’s terrified close-up and head turn |
| 40.95–43.99 | Behind-Orko composition; lights fail; no threat shown |
| 44.00 | Instant black cut and jump-scare hit |
| 44.25–48.77 | Spoken CTA over black |
| 44.00–50.00 | Exact Part 2 screen text; no extra character or logo |

## Background plates

`room-cyan` · `mechanism-macro` · `room-red` · `room-blackout`

All were painted before animation. The room layout remains consistent, with only the scripted lighting changes. Each shot leaves clear acting space and uses camera movement on the complete composite.

## Deliverables

- `deadly-puzzle-part1-1080x1920.mp4` — full 50-second master
- `deadly-puzzle-scene1-5s-test.mp4` — approved five-second test
- `deadly-puzzle-part1-bangla.srt` — 15 sequential subtitle cards
- `character-colour-list.png`, `background-list.png`
- `thumbnail.png`, `cta-frame.png`, `full-film-contact.png`, `scene1-test-contact.png`
- `motion-audit.json`, `timing.json`, `subtitle-cards.json`
- `verify.py`, `publishing.md`

Technical checks establish playback and timing integrity only; they are not subjective visual approval.
