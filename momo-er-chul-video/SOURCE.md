# মোমোর চুল — verified source extraction

## Authoritative source

The user selected the **57.6-second, 12-cue** engine from the second attachment set. The earlier 56.0-second, 9-cue engine is a different cut and is not mixed into this production.

- Source entry: `Studio-5.tsx` + `story-3.ts` (`buildMomoStory()`)
- Duration: **57.6 seconds**
- Picture: **2160×3840, 9:16, 60 fps**
- Frames: **3,456**
- Story actors: **19 instances / 8 character designs**
- Scenes: street **0–35.9 s**; room **35.9–57.6 s**
- Storyteller: Dadu PiP during narration
- Censor: **36.0–43.4 s**, attached to `rafik_r` and `woman`
- End card: **সমাপ্ত**
- Database routes are optional; rendering uses the deterministic story/audio engines directly.

## Source cue map

| # | Source window | Speaker | Displayed Bangla cue |
|---:|---|---|---|
| 1 | 00:00.400–00:03.400 | Dadu | একবার এক লোক মোমো খেতে গেল। |
| 2 | 00:05.200–00:11.700 | Dadu | তার মোমোতে একটা চুল বের হলো, সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল। |
| 3 | 00:12.200–00:17.800 | Rafik | “বা***দ, আমার মোমোতে চুল এলো কীভাবে? মোমো বানাতে জানিস না?” |
| 4 | 00:18.200–00:22.800 | Dadu | এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল। |
| 5 | 00:23.100–00:24.200 | Dadu | দোকানদার বলল, |
| 6 | 00:24.400–00:29.700 | Karim | “ঠিক আছে বা***দ, একটা চুল বের হইছে বলে আমার বারোটা বাজিয়ে দিল। এবার আমি ওর বারোটা বাজাব।” |
| 7 | 00:30.200–00:35.800 | Dadu | সে ৩-৪ জন লোক নিয়ে ধাওয়া করল। লোকটা পালিয়ে একটা পতিতালয়ে ঢুকে গেল, এরাও ঢুকে গেল। |
| 8 | 00:36.400–00:42.700 | Dadu | সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর ঝুঁকে আছে। |
| 9 | 00:43.000–00:44.000 | Dadu | দোকানদার বলল, |
| 10 | 00:44.200–00:49.100 | Karim | “বা***দ, আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত বারোটা বাজালি, ওখানে দেখ কত চুল!” |
| 11 | 00:49.300–00:50.100 | Dadu | লোকটা বলল, |
| 12 | 00:50.300–00:55.900 | Rafik | “দেখ ভাই, আমি নীতির পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা-কে ■■■■ দেব।” |

Subtitle files remove only the source’s highlighting markers (`«»`), not its wording. Subtitle display follows the renderer’s 50 ms lead and 350 ms tail, clipped at the 57.6-second master boundary.

## Fresh voice routing

- Dadu / narrator: `voice-86`
- Rafik: `voice-84`
- Karim: `voice-85`
- Final natural speech files are in `voice-natural/`; `voice-raw/` retains the earlier unapproved draft takes for revision history.
- Natural Bangla takes are fitted inside their source windows; picture timing is never changed to accommodate speech.
- Speech is split around the four source bleeps so the bleep remains audible and no masked word is spoken.
- The second narration cue uses a moderation-safe spoken paraphrase because direct synthesis of its beating description was blocked. Its burned subtitle and SRT text remain the exact source wording.
- The final word **“দেব।”** uses the subtitle’s existing 0.35 s display tail (ending at 56.25 s), as approved. The authored cue, picture, SRT and 57.6 s master timing are unchanged.

## Delivery plan

- H.264 / AAC MP4, 2160×3840, 60 fps, 48 kHz stereo
- Burned-in Bangla subtitles plus matching SRT
- Source music, ambience, footsteps, action SFX and censor bleeps
- Storyteller PiP, timed mosaic and `সমাপ্ত` end card retained
- Cue/audio manifest and QC report
- GitHub download links on the session branch
