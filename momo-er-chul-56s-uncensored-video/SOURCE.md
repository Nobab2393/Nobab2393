# মোমোর চুল — ৫৬ সেকেন্ডের আনসেন্সরড কাট

## Authoritative source

This is a **separate film** built from the user-selected **`Studio-4.tsx` + `story-2.ts`** attachment set. The completed 57.6-second `Studio-5.tsx` + `story-3.ts` production in `momo-er-chul-video/` was not used as a picture, dialogue, timing, voice-take, censor, or audio source.

- Source duration: **56.0 seconds**
- Picture: **2160×3840, 9:16, 60 fps**, rendered from the source's 1080×1920 vector design at 2×
- Frames: **3,360**
- Source cues: **9**, plus the user-added closing cue = **10 output cues**
- Scenes: street **0–35.9 s**; room **36.0–56.0 s**
- Storyteller: Dadu PiP during narration
- Source end card: **সমাপ্ত**, beginning at **55.0 s**
- Original source files are preserved in `original-source/`.

## User-selected 56-second retime

The added closing line needs more than the 0.6 seconds left after source cue 9. Rather than hide an extension or time-crush the line beyond intelligibility, the user selected a **56-second retime**. The picture duration and frame count stay exactly **56.0 s / 3,360 frames**.

| Cue | Original source window | Output window | Change |
|---|---|---|---|
| 1–7 | Authored `story-2.ts` timing | Same | None |
| 8 | 43.3–49.7 | 43.3–48.9 | Shortened by 0.8 s |
| 9 | 50.3–55.4 | 49.0–53.7 | Starts 1.3 s earlier; ends 1.7 s earlier |
| 10 (added closing) | — | 53.8–55.9 | New user line |

The first seven source cues retain their authored timing. The final retime is intentional and disclosed, not represented as a source-faithful render. Speech is fitted into the retimed windows at no more than **1.7×**; the added line is not dropped.

## Uncensored dialogue and closing line

The requested replacement order is preserved: **গাঁড়** in three places (twice in cue 5, once in cue 8), then **চাটতাছে** in cue 7. Other masks are also restored for this uncensored cut, so no `*` subtitles or bleeps remain.

The added closing cue is:

> **“বাইনচোদ, আর লাস্টে চুদে দিব।”**

It is spoken at **53.850–55.750 s** and its subtitle remains visible through the 56.0-second boundary. Subtitles render above the source end card so the closing text stays readable.

## Fresh voice routing and takes

- Dadu / narrator: `voice-86`
- Rafik: `voice-84`
- Karim: `voice-85`
- Ten separately fitted speech segments are used: nine source cues plus the closing.
- `voice-natural/` contains only takes made for this separate cut. No voice take is reused from the 57.6-second production.
- Cue 2 uses a meaning-preserving spoken paraphrase because direct synthesis of the beating description was moderation-blocked; its burned subtitle and SRT retain the exact source wording.
- Cue 5 is assembled from same-voice phrase takes so its two **গাঁড়** occurrences are spoken without a censor tone; the third requested occurrence is in cue 8.
- Source music, footsteps, action SFX, and ambience are newly rendered from `audio-5.ts`; all source bleep events are omitted for this uncensored cut.

## Delivery

- H.264 / AAC MP4, **2160×3840, 60 fps, 48 kHz stereo**
- Burned-in Bangla subtitles plus matching `momo-er-chul-56s-uncensored-bangla.srt`
- `cue-audio-manifest.json` records source/output timing, speech takes, rates, and subtitle cues
- `QC.md` and `qc/qc-report.json` record the final verification
- GitHub download links on the session branch