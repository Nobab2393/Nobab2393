# Animator handoff — মেট্রোরেলের সেই ছবিটা, Part 3

**Status:** production plan, not an animated video or a completed rig. This handoff replaces neither the approved acting test nor phoneme alignment. The existing full cut is a limited cutout edit and must not be used as proof of finished character animation or accurate lip sync.

## 1. Deliverable and locked decisions

- **Story:** “ফোনটা বাজলো… ওরই পকেটে!” — Part 3 finale. Reveal Alamgir as photographer, Tania as the person who locked the chain, and Rafi as owner of the second SIM and the watch-wearing hand. Preserve the final viewer choice.
- **Length:** preserve the full narration rather than forcing 45 seconds. The existing audio edit is approximately **1:44.29**. The scripted 28-second reveal and 45-second runtime cannot both be retained with this narration.
- **Format:** vertical 1080×1920, 24 fps. Use the existing 1:44.29 mix as a timing reference; re-conform if the voice track is edited.
- **Look:** 2D cel-shaded characters, consistent heavy clean outlines, flat fills and hard-edged shadows. Bright, readable environments that remain stable within each shot. No stick figures, realistic humans or changing costumes. Keep the camera mostly still; cuts carry location changes.
- **Voice:** one consistent Bengali narrator, including quoted lines. Keep voiceover narration off the characters' mouths. For the three quoted lines identified below, the animator may show the relevant character speaking while the selected narrator reads the quotation; this is a stylistic convention, not a separately cast performance.
- **Workflow gate:** before the full film, make and obtain approval for a **5–10-second acting test** demonstrating the requirements in section 5. The existing prototype did not meet them.

## 2. Files and provenance

All paths are repository-root-relative.

| Asset | Path | Production use / warning |
|---|---|---|
| Character sheet | `metro-finale-cel/character-sheet.png` | Five redesigned cast references and six Farhan expression concepts; other cast expression sets remain incomplete. Portraits are independently generated, so resolve small face-shape drift before building rigs. |
| Full-body reference art | `metro-finale-cel/characters/farhan-clean.png`, `rafi.png`, `tania.png`, `niloy-clean.png`, `alamgir.png` | Design references only; flattened artwork, **not** separable animation rigs. Use cleaned Farhan/Niloy versions without watches. |
| Individual Farhan expression studies | `metro-finale-cel/expressions/` | Normal, happy, angry, sad, shocked and thinking; translate into a single consistent model rather than swapping mismatched AI faces. |
| Existing full narration clips | `stickman-finale/audio/01.mp3` through `09.mp3` | Single narrator. Playback order is **01, 02, 03, 04, 05, 06, 07, 09, 08**. Clip 09 is an added explanation drawn from the creator notes. |
| Current full mix/video | `metro-finale-cel/full/part3-cel-limited-1080x1920.mp4` | Timing and narrative reference only; the prior animation is not a production-quality acting reference. |
| Transcript/SRT | `metro-finale-cel/full/finale-bangla.srt` | Text reference; cue times are character-count estimates, **not** verified speech boundaries. |
| Background concepts | `metro-finale-cel/full/backgrounds/` | Apartment, hospital, doorway, finale, phone and watch images; generated flat illustrations, not layered production plates. The phone image has its own illustrated faces: redraw to match the final models if reused. |
| Earlier Part 1 cut | `metro-photo/metro-photo-part1-1080x1920.mp4` | Continuity reference only. The originally delivered photograph did not visibly contain the detailed watch/doorway evidence; do not present a recreated image as a genuine enhancement. |
| Earlier Part 2 cut | `metro-photo-part2/metro-photo-part2-1080x1920.mp4` | The watch/doorway photograph was a recreated visual. Part 2 treated the watch match as suspicion, not proof. |

## 3. Character model and acting direction

Build each character from the approved full-body reference, with separate artwork at a consistent scale. The images themselves are not ready to be rigged without redraw/cut-up and hidden underdraw.

| Character | Locked identifiers | Performance in finale |
|---|---|---|
| Farhan | Short tousled black hair, light stubble, teal rolled-sleeve shirt, navy trousers, brown sandals, **no watch**. | Anxious in hospital, controlled while setting the trap, shocked at the pocket vibration, restrained sadness in the ending. |
| Rafi | Neat side-parted black hair, light grey overshirt, burgundy T-shirt, charcoal trousers, **silver watch with blue dial on left wrist**. | Reassuring facade gives way to tension and fear. Avoid a design change when the reveal lands. |
| Tania | Long dark low ponytail, maroon salwar kameez, cream dupatta, flat sandals. | Controlled and guarded in the trap; tense, accusatory gesture in the confrontation. |
| Niloy | Short wavy black hair, white head bandage, mustard T-shirt and olive trousers, **no watch**. | Weak but alert; a small hand squeeze, uneasy eyes, measured delivery of the quoted revelation. |
| Alamgir | Short grey hair and moustache, green caretaker shirt and brown trousers. | Avoids eye contact; shoulders lower as he confesses. |

**Required rig parts per character:** head/neck, torso/pelvis, upper and lower arms, wrists/hands (at least neutral, open palm, point and grip), upper and lower legs, feet, brows, independent eyelids/eyeballs, jaw and mouth shapes. Extend artwork beneath joints so rotation does not reveal holes. Hands must hold the actual prop layer; do not rotate a flat photo of the whole arm over a body and call it an elbow rig. Nail down pivots and test deformations at neutral, extreme bends and return-to-rest.

**Face library:** build normal, happy, angry, sad, shocked and thinking as controls on each consistent head. Include fully closed eyelids, half-lids, gaze directions and brow asymmetry. Target occasional 1–2-frame full closures during natural blinks, adjusted to the acting; do not insert synchronized mechanical blinks for every character.

## 4. Narration and shot breakdown

Times below are **approximate clip boundaries**, derived from the current edit and rounded to hundredths of a second. They are planning ranges, not verified word or phoneme timestamps. In the edit, first lock the voice mix and locate exact spoken-word boundaries before final animation. Each row may contain more than one clean cut.

| Time / source | Story beat and recommended cel-shaded shots | Acting / sound direction |
|---|---|---|
| **00:00–00:03.84 / 01** | Farhan and Rafi in the flat. Close-up: Farhan holds the phone with his thumb near the green call button. Cut to Rafi listening; keep the pocket reveal for its payoff. | Farhan's thumb trembles subtly; Rafi avoids his gaze and a bead of sweat appears. Dial tone → vibration → heartbeat, restrained under narration. Hook: “অচেনা নাম্বারটায় কল দিতেই… ফোনটা বাজলো—” |
| **00:04.12–00:15.44 / 02** | Hospital corridor. Farhan beside bandaged Niloy; a brief separate flashback cut to the apartment doorway, then return to Niloy. | Niloy grips Farhan's hand, blinks and gathers strength. His **quoted** line is “ভাইয়া… ওই রাতে বাসায়… রাফি ভাই ছিল!” Animate Niloy's mouth only during those spoken words, not while the narrator sets up the scene. Farhan reacts with a slight head pull-back and listening blink. Hospital monitor beep. |
| **00:15.72–00:29.40 / 03** | Farhan makes tea and invites Tania and Rafi. A cut reveals Alamgir arriving from the inner room; keep all five references identifiable without adding characters. | One deliberate cup placement; Farhan's shoulders settle as he speaks. Quoted line: “পুলিশ দারোয়ান আলমগীরকে ধরেছে… আজ রাতেই সব সত্যি বের হবে।” Sync Farhan only for the actual quote; the surrounding narration remains off-screen. Tania and Rafi listen with subtle reactions, not random waving. Cup sound and low drone. |
| **00:29.68–00:40.84 / 04** | Alamgir's confession. Use clearly separated flashback cuts for Tania sending a payment, her secret meeting with Rafi, and Alamgir observing. Do not imply that the phone transaction UI itself proves the relationship without the confession. | Alamgir lowers his head and avoids eye contact. On-screen label may read “৬ বার… ৫০ হাজার… চুপ করার দাম!” Narrator tells the confession; do not lip-sync Alamgir to narration unless a new spoken line is recorded. |
| **00:41.12–00:56.48 / 05** | Farhan dials the unknown number. Show **two distinct phones**: Farhan's in his hand, Rafi's vibrating in Rafi's pocket. Reveal the second-SIM explanation with a legible visual insert that uses fictional, non-personal UI. | On the vibration, Rafi freezes for a beat, his eyes widen and his hand moves toward the pocket. A short impact/slow moment is permissible; do not mistake a freeze for the full shot's animation. Reduce the score under the vibration. The 28-second original placement no longer applies. |
| **00:56.76–01:12.04 / 06** | Distinct flashback shots: Rafi overpowers and binds Niloy without graphic injury; Tania locks the door chain herself and pretends to be unconscious; Alamgir photographs through the doorway on Rafi's instructions. Use an explicitly recreated photo insert. | Animate the chain, hand, chair restraint and camera as separate prop actions; don't rely on narration over unrelated static poses. Keep actions legible, non-graphic and coherent across cuts. |
| **01:12.32–01:19.36 / 07** | Return to the flat. Tania confronts Rafi. | On her quoted “সব প্ল্যান ওর!” Tania points toward Rafi and speaks; hold the point briefly, then settle. Her voice is still the chosen narrator. Rafi reacts in the background. Sync only the quoted phrase after checking the audio. |
| **01:19.64–01:28.48 / 09** | Brief evidence insert: Alamgir fled after sending the photo and Farhan trapped him; reveal the blue-dial watch as the hand clue. | This extra narration came from the creator notes. The close-up is a story reconstruction, not a real enhancement of the delivered Part 1 image. |
| **01:28.76–01:44.29 / 08** | Police lights in the window; Farhan alone with the wedding photo. Present “১ = বিশ্বাসঘাতক বউ / ২ = ভাই-বন্ধু রাফি”. End with the chosen call setup as the loop reference. | Small weight shift and downcast gaze. The story line “ঠিক রাত ৯টায়” refers to the fictional scene, **not** a promised publication time. The one narrator asks the viewer's choice. Do not invent a Part 3 release date. |

### Evidence and continuity checks

1. Part 2 established a **৫০,০০০ transaction and six transfers over three months**, but did not establish that all six were ৫০,০০০ each. Part 3's supplied narration says “ছয়বার ৫০ হাজার”; treat that as a new finale claim and confirm before locking graphics if the distinction matters. Do not silently assert a calculated total as established earlier.
2. Part 1 only made the incoming photo **appear live** to Farhan; do not add a verified live timestamp. The Part 2 watch/doorway image was recreated, not a recovery from the earlier delivered frame.
3. Earlier scripts speculate that a guard's pocket rings; the selected Part 3 finale explicitly says **Rafi's second SIM**. Use Rafi's pocket in this finale.
4. The selected ending returns to the call setup. The originally requested phone-on-floor Part 1 frame and this call image are different shots. An exact match to both is impossible without editorial redesign. Do not claim an exact series loop.

## 5. Required 5–10-second acting test

**Subject:** Niloy in the hospital corridor, with Farhan off-screen or partially visible. Use the narrator's clip 02, selecting a short segment containing the revelation. Final start/end points must be marked by listening to the actual recording.

1. Begin in a stable medium close-up. Niloy breathes gently, makes a natural full blink and looks toward Farhan. His shoulders remain grounded.
2. As the narrator introduces the revelation, Niloy listens with mouth at rest; use a small hand squeeze and worried brow.
3. During the actual quoted line “ভাইয়া… ওই রাতে বাসায়… রাফি ভাই ছিল!” animate the mouth to the **heard sounds**. Add a small head reaction and one controlled gesture rather than looping the hand.
4. Let the mouth close and settle in the following pause; no animation to off-screen narration. Show a listening reaction from Farhan only if he is included in the test shot.
5. Include the locked hospital background, one Bengali narrator, and white outlined Bengali captions. If yellow word emphasis is used, align it manually after the word timings are verified.

**Review deliverables:** test MP4 at 1080×1920/24 fps with actual audio, a clean mouth/face close-up version for evaluation, a marked cue sheet showing where the animator placed each shape, and the project file or editable layer/rig package. Show the test to the user and wait for explicit approval before animating the full film.

## 6. Lip-sync method and cue-sheet template

The recordings and existing SRT have **not** been phoneme-aligned. Existing volume-gated mouth versions are approximations and must not be used as the phoneme reference. Bengali timing must be checked against the recording at normal speed and frame-by-frame. A suitable Bengali-capable aligner can propose word/sound boundaries, but a qualified animator or language-aware reviewer must audit and correct them by ear. Do not present automatically inferred timing as verified.

Build at least these editable visual mouth families, adjusted for each character's design:

- **Closed / rest:** lips together, including audible bilabial closures such as ম / ব / প where visually appropriate.
- **Small open / neutral vowel** and **wide open** (including an appropriate আ-like sound).
- **Rounded** for উ / ও-like shapes; **spread** for ই / এ-like shapes.
- **Teeth/lip contact** where the actual articulation calls for it, and a transitional jaw control.

The mapping above is a starting point, not a verified transcript of this performance. Bengali sounds coarticulate; do not assign a new shape mechanically to every written letter. Only create a frame-addressed cue after checking the spoken sound.

| Clip | Character / exact quoted text | Audio start/end | Frame | Heard sound / mouth family | Reviewer |
|---|---|---|---|---|---|
| 02 | Niloy: “ভাইয়া… ওই রাতে বাসায়… রাফি ভাই ছিল!” | **To be marked from audio** | **TBD** | **TBD after listening** | **Pending** |
| 03 | Farhan: “পুলিশ দারোয়ান আলমগীরকে ধরেছে… আজ রাতেই সব সত্যি বের হবে।” | **To be marked from audio** | **TBD** | **TBD after listening** | **Pending** |
| 07 | Tania: “সব প্ল্যান ওর!” | **To be marked from audio** | **TBD** | **TBD after listening** | **Pending** |

At 24 fps, record frame numbers relative to the locked **final mix**, not relative to a separately trimmed MP3. Insert rests for pauses, and confirm that characters not speaking do not mouth the narrator's words. If narration is re-recorded, redo the cue sheet.

## 7. Sound, captions, loop and final QA

- Preserve one narrator at a consistent level; use low suspense music and only story-motivated dial, vibration, heartbeat, hospital beep and cup sounds. Do not promise a seamless audio transition without listening across the join.
- Set one bold, white, dark-outlined Bengali subtitle line at bottom center; keep it within safe margins. Re-time against actual speech by listening. Highlight only confirmed key words in yellow without obscuring text. Existing SRT is a draft.
- Use the selected call scene at the ending if constructing the loop. Check the decoded first/last frames and audio splice separately: matching a raw source frame does not establish equality after compression, nor does it establish seamless motion or sound. Report measured results rather than watch-time predictions.
- Verify every shot at full output resolution: character model/costume consistency; prop attachment and joint seams; planted feet; blink closures; facial reactions; spoken versus narrator mouth activity; subtitle spelling and timing; story evidence and chronology; cropping/safe area; no unintended text or watermark.
- Decode the whole final MP4, check duration/frame rate/resolution and audio, review the loop in playback, and retain editable source files. Record any remaining deviations before delivery.
