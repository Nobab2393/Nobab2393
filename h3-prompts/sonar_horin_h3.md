# সোনার হরিণ — H3 prompt set

Rewritten from `lesson/SCRIPT.md` into MiniMax-H3 format, following
`.claude/skills/h3-prompt-writing/references/{base-en,ref-en}.txt`
(repo commit `199b7d0`).

H3 generates **4–15 s** per call at **24 fps**, shorter side 768 px, 32 kHz stereo.
So the 120 s film is cut into shots of ≤15 s here, each one a separate call.

---

## Which mode for which job

| Job | Mode | Why |
|---|---|---|
| Generate a shot from scratch, no existing art | **T2VA** | full freedom |
| Start a shot from our rendered frame, then animate out of it | **I2VA / FL2VA** | locks the stickman look |
| Hold the last frame to a target composition (e.g. land on the moral card) | **L2VA** | ends exactly on the frame we designed |
| Keep the five cast members on-model across shots | **Ref2VA** | reference art + per-speaker voice reference |

Bangla is **not** in H3's 11 "stable" languages (Arabic, Chinese, English, French,
German, Italian, Japanese, Korean, Portuguese, Russian, Spanish) — it is
"supported to varying degrees". Treat the audio as the risky part: generate the
visual with H3 if you like it, but for the lesson film keep our TTS voices and
envelope lip sync, which are measured and stable.

---

## Shot 1 — porch, dusk (L1 + L2), 12 s, T2VA

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, a dusk village porch in rural Bengal. A weathered timber house with a deep veranda occupies the left half of the frame; a single hurricane lamp hangs from the beam and throws an amber pool of light down the wall. Beyond the veranda, a low mud wall and the dark silhouettes of distant huts recede into a deep indigo sky. A grandmother in a deep-green sari with silver hair, small and upright, sits on a low wooden stool at the left, her hands resting in her lap. A boy of about twelve in a white shirt, blue trousers and a canvas satchel stands at the right, facing her, weight on his back foot. The camera pushes in with small amplitude at slow speed until the two of them fill the middle of the frame. The boy leans forward slightly, brows raised, and asks in a clear, bright young male voice (S1): <d>[Bengali] দাদি, সত্যি বলো — সোনার হরিণ বলে কিছু আছে?</d> He closes his mouth and waits. The grandmother looks at him for a beat before answering, her voice low and unhurried (S2): <d>[Bengali] আছে রে, আছে। কিন্তু সে হরিণ যাকে ডাকে, তার আর ফেরা হয় না।</d> Her lips close and she lowers her eyes to her hands. The lamp flame dips once.

overall_soundscape: Crickets pulse in the dark beyond the veranda while a dry evening breeze moves through a neem tree. The lamp's tin frame creaks faintly on its hook, and cloth rustles as the woman shifts her weight on the stool.

non_diegetic_music: A single sustained harmonium drone at a slow tempo, with sparse, widely spaced plucked notes that thin out and stop just before the last line.
```

## Shot 2 — village square, evening (L3), 10 s, T2VA

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, a village square at early evening. Packed earth in the foreground, a low brick plinth with a red canopy behind, an irrigation well to the right, and the flat roofs of mud houses along the horizon under a violet sky. A man in his thirties, sleeves rolled, wearing a blue suit jacket over a white shirt and carrying a leather briefcase, walks in from the left edge with long strides and stops in the centre of the frame, turning to face back the way he came. The camera trucks right with small amplitude at slow speed, keeping him centred. He sets the briefcase down, spreads one arm toward the houses behind him and says in a loud, confident, slightly nasal male voice (S1): <d>[Bengali] এই গাঁয়ে তোমরা আজও ওই সব গল্পে বাঁচো? আমি শহরে যেটা চাই, সেটা কিনে ফেলি।</d> He closes his mouth and lets the arm drop, chin lifted, waiting for an answer.

overall_soundscape: Distant dogs bark across the village while a hand-pump clanks twice. His shoes scuff the packed earth, the briefcase handle creaks, and a small crowd's murmuring sits low under everything.

non_diegetic_music: A mid-tempo drum pattern with a dry, close-miked tone, joined by a two-note ascending figure that repeats and resolves as he stops walking.
```

## Shot 3 — forest, the golden deer (L6), 14 s, T2VA

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style, a cold green forest interior in the memory of a man. Tall pale trunks recede out of focus on both sides, thin shafts of light cut down through haze at a steep angle, and low undergrowth swallows the ground. A labourer in his forties in a mud-brown tunic and a pale cloth over one shoulder walks away from the camera along a narrow corridor between the trees, seen from behind and slightly left. The camera pushes in with small amplitude at slow speed, tracking him. He slows and stops, his shoulders dropping, his head turning slightly right. Beyond him, between two trunks, a golden deer resolves out of the haze: a slim body with pale spots, long slender legs, a raised head and tall branching antlers, lit from within, perfectly still, facing him. At 00:07.000, the shot cuts to a closer view of the deer from the man's eyeline as he speaks, off-screen and quiet, in a low, worn male voice (S1): <d>[Bengali] গিয়েছিলাম। বন গভীর হতে হতে আলো কমে এলো। হরিণটা থামল, আর আমার দিকে ফিরে তাকাল।</d> The deer's head turns toward the camera as the line ends. His lips are not visible in this shot.

overall_soundscape: Dry leaves and twigs crunch underfoot, then stop. A low wind moves through the canopy above, insects tick in the undergrowth, and the air falls completely quiet around the deer except for the man's breathing.

non_diegetic_music: A single bowed, high string tone held almost without vibrato, with a very slow low drone underneath that swells slightly as the deer appears and holds flat to the end.
```

## Shot 4 — banyan, the warning (L7), 12 s, T2VA

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, the base of a vast banyan tree at last light. Thick aerial roots hang in a curtain down the left third of the frame, the canopy spreads dark green across the top, and warm orange light spills low across the earth from the right. An elderly village headman, broad and steadied by age, wears a rust-brown tunic with a pale sash across his chest and carries a short staff. He stands under the roots, facing a boy in a white shirt and blue trousers who stands at the left edge of frame, small and still. The camera arcs with small amplitude at slow speed around the headman's right shoulder. The headman lifts his free hand, palm up, and says in a deep, slow, gravelled male voice (S1): <d>[Bengali] সে তখন তোমার সবচেয়ে বড় ইচ্ছেটা শুনে নেয়। তারপর সেটাই তোমার খাঁচা হয়ে যায়।</d> He closes his mouth. The boy does not answer; his hands tighten on his satchel strap.

overall_soundscape: Dried leaves shift in the banyan's roots while a single bird calls twice overhead. The headman's staff taps the earth once against his weight, and the boy's canvas strap creaks as he grips it.

non_diegetic_music: A low solo cello line at a slow tempo, with one quiet plucked note landing after the final word and decaying into the noise floor.
```

## Shot 5 — moral card (L10), 15 s, L2VA

End on our existing end card so the film closes on the frame we designed.

```text
How the reference pictures align with the target video — <Picture 1> (from [Shot 1]) aligns with the 15.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, a village porch at night. The timber house and its lamp sit in the left half of frame, the lamp almost out, throwing a thin amber edge along the wall. A grandmother in a deep-green sari with silver hair stands alone at the centre-right of the veranda, facing the camera, hands folded. The camera pushes in with small amplitude at very slow speed, and the amber light on the wall narrows steadily across the shot. She lifts her head and says in a low, worn, unhurried female voice (S1): <d>[Bengali] যে হরিণের পিছনে ছোটে, সে আর ফিরে তাকায় না। আর যে ফিরে তাকায়, সে দেখে — বাড়ি আর নেই।</d> Her lips close. The camera continues its slow push until the composition settles into the framing of <Picture 1>: the woman centred, the lamp guttering, deep blue night behind her, and a line of gold Bengali text across the lower third reading "লোভে পাপ, পাপে মৃত্যু". The largest text reaches its final size and position on the last frame.

overall_soundscape: A single cricket continues somewhere off the veranda. The lamp wick sputters and the flame draws a low hiss, then the veranda settles into near silence with only a faint night breeze.

non_diegetic_music: The harmonium drone from the opening returns, quieter, with a slow decay to silence that finishes exactly on the last frame.
```

---

## Ref2VA variant — keeping the five on-model

Use this when you want H3 to animate our actual cast instead of inventing new people.
`images/stick_king.png` etc. are the subject sources; `lesson/vo_fx/*.wav` are the voice references.

```text
subject_definitions:
<Subject 1> is the boy in <Picture 1>, a minimal line-art figure in a white shirt, blue trousers and a canvas satchel.
<Subject 2> is the grandmother in <Picture 2>, a minimal line-art figure in a deep-green sari with silver hair.
<Subject 3> is the village square in <Picture 3>, with a brick plinth under a red canopy, an irrigation well, and mud houses along the horizon at dusk.
<Audio 1> is the voice-timbre reference for <Subject 1> (S1), containing a spoken Bengali vocal layer.

summary:
[reference generation + audio reference] The target video animates <Subject 1> and <Subject 2> in <Subject 3> for a single continuous Bengali exchange, with <Audio 1> guiding the boy's voice.

retention_analysis:
<Subject 1> (appears in [Shot 1]): fully_preserved - the white shirt, blue trousers, satchel and line-art proportions are retained, with the mouth newly animated to speak.
<Subject 2> (appears in [Shot 1]): fully_preserved - the green sari, silver hair and line-art proportions are retained.
<Subject 3> (appears in [Shot 1]): fully_preserved - the plinth, canopy, well and house line are retained as the background.
<Audio 1>: reference - its vocal timbre guides S1's delivery without copying the original signal.

detailed_description:
The target video is in a 2D-animated, hand-drawn minimal line-art style with flat warm colour fills.
[Shot 1] A medium two-shot establishes <Subject 3> at dusk, with <Subject 2> seated at the left and <Subject 1> standing at the right. The camera pushes in with small amplitude at slow speed. <Subject 1> (S1) asks, in the bright young male voice referenced from <Audio 1>, <d>[Bengali] দাদি, সত্যি বলো — সোনার হরিণ বলে কিছু আছে?</d> <Subject 2> (S2) answers slowly, <d>[Bengali] আছে রে, আছে। কিন্তু সে হরিণ যাকে ডাকে, তার আর ফেরা হয় না।</d> Both close their mouths and hold the final composition.

overall_soundscape: Crickets pulse beyond the veranda while a dry breeze moves through a neem tree.

non_diegetic_music: A single sustained harmonium drone at a slow tempo.
```

---

## What to check before spending a credit

1. **Bangla audio.** H3's stable list does not include Bengali. Generate one shot and
   listen before committing to five — mispronunciation is the likeliest failure.
2. **Duration.** Every prompt above matches its `target.duration_seconds`. H3 clamps
   to 4–15 s; a 12 s prompt sent as 8 s will be cut, not condensed.
3. **Timestamps.** `[Shot 1]` carries no time. Later shots use `At 00:07.000` and must
   strictly increase and stay under the clip length.
4. **`overall_soundscape`** holds ambience only — no dialogue, no diegetic music.
   **`non_diegetic_music`** holds audience-only score, described by instrument, tempo
   and dynamics, never by mood.
5. **Dialogue inside `<d>` is verbatim** from `lesson/SCRIPT.md` — never translated,
   never paraphrased.

---

## Shot 2b — fireside (L4 + L5), 10 s, T2VA

Kamal's only scene, and the turn of the film: the boy asks a direct question.

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, a small fire at the edge of a village at night. Three stones ring a low flame in the centre of the frame; the fire is the only light source, throwing warm orange up onto the faces and hard shadows out behind. Behind, the dark shapes of drying racks and a mud wall. A labourer in his forties in a mud-brown tunic with a pale cloth over one shoulder crouches at the left of the fire, forearms on his knees, looking into the flame rather than at the boy. The boy in the white shirt sits on the far side of the fire, further back and smaller in frame, hugging his knees. The camera holds a static shot, the flame moving on its own. The labourer speaks without looking up, in a low, worn male voice (S1): <d>[Bengali] কিনতে পারলে তো ভালোই। আমি একবার হরিণটা দেখেছিলাম। তারপর থেকে পায়ের নিচে মাটি নেই।</d> The boy shifts forward and asks, quick and direct, in a bright young male voice (S2): <d>[Bengali] তুমি কি তার পিছনে গিয়েছিলে?</d> The labourer's jaw sets and he says nothing yet, his eyes still on the flame.

overall_soundscape: The fire pops and shifts as air moves through it, with a steady low roar underneath. Crickets ring out in the darkness beyond the stones, and cloth drags as the boy changes his footing.

non_diegetic_music: A single low frame drum at a slow, uneven pulse, with a thin bowed note entering under the boy's question.
```

## Shot 6 — village square, the refusal (L8 + L9), 11 s, T2VA

Two speakers, closing on the grandmother's warning.

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style with flat warm colour fills, the same village square at deeper dusk, the red canopy now a dark shape and the first lamps lit in the doorways. A young man in a white shirt and blue trousers with a canvas satchel stands centre frame, turned half away, chin up, arguing. An elderly woman in a deep-green sari with silver hair stands at the right edge of frame, closer to the camera, facing him, one hand raised. The camera pans left with small amplitude at slow speed, catching the man as he speaks first, brash and quick, in a bright young male voice (S1): <d>[Bengali] এ তো গল্পের কথা। আমি এখনই বনে যাচ্ছি, নিজের চোখে দেখব।</d> He closes his mouth and lifts the satchel onto his shoulder. The woman steps forward into frame and answers, quiet and flat, a low worn female voice (S2): <d>[Bengali] যেও না। যা চাও, তার দাম তোকে কেউ আগেই বলে দিচ্ছে।</d> Her hand stays raised as he turns away.

overall_soundscape: Night insects rise in volume as the light fails. A door latch clicks shut somewhere behind them, and the man's sandals scrape twice on the packed earth as he turns.

non_diegetic_music: The two-note figure from the square returns, slowed, played once on a single plucked string and left to ring.
```

## Shot 5b — the hunt, cut short (L6 tail), 6 s, T2VA

A short insert to break the forest stretch, using the same deer as Shot 3.

```text
integrated_multimodal_description: [Shot 1] 2D-animated, hand-drawn minimal line-art style, extreme close view inside the cold green forest. A golden deer head fills the right half of the frame, its tall branching antlers reaching past the top edge, pale spots on the neck, eyes open and fixed on the lens. Behind it, out of focus, pale trunks and hanging haze. The camera pushes in with small amplitude at very slow speed. The deer's ears rotate once, its head turns a few degrees to its left, and it holds perfectly still, unblinking. No one speaks.

overall_soundscape: A single dry twig snaps close to the lens, then the forest goes entirely silent except for a soft, even animal breath.

non_diegetic_music: A high sustained string tone that rises very slightly in pitch and stops abruptly on the final frame.
```
