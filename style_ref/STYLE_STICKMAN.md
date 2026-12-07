# সিনেম্যাটিক স্টিকম্যান — MASTER SPEC (locked 2026-11-23)

The user's master prompt for every stickman project. This file is the contract.
It supersedes nothing; it runs alongside `style_ref/STYLE_VLOG.md` (that one is
the default unless a message asks for stickman).

---

## 1. The look

**Stick figures, not cartoon characters.** Round head, single-line torso, line
limbs, small oval hands and feet. A filled, clothed body is a rejection.

One **high-contrast colour identifier per character**, fixed for the whole
series. Colour lives in the limb lines and the identifier (cap/band), never as a
changing outfit.

Faces: dot/line eyes that blink, floating brows, a mouth that changes shape with
emotion *and* speech.

## 2. Cinema comes from light, not detail

- layered silhouettes: foreground / middle / background, moving at different
  rates for parallax
- atmosphere: fog, rain, dust, light rays
- a real key light plus a **rim light on every figure** — this is what makes a
  stick figure read as physical
- a colour grade per mood: warm = safe, cold blue/teal = danger or grief,
  red = climax
- dramatic cast shadows on the ground plane

## 3. Rig

Jointed, every joint bends: head, neck, torso, upper arm, forearm, hand, upper
leg, lower leg, foot.
Eyes open / half / closed. Mouth: closed line, small open, wide open, smile,
frown, shock.

## 4. Motion law — hard rules

- nothing holds still longer than **1.5 s**; idle life is always on
- blink every 2–4 s, irregular
- head turns toward whoever is speaking
- speaking = mouth driven by the voice envelope + head nods + emotion-matched gesture
- listening = reaction: flinch, step back, look away, grip, shoulders drop
- ease in/out everywhere; anticipation before an action; follow-through after it
- **no skating**: a planted foot does not slide. Contact → down → passing → up →
  opposite contact, heel-toe roll, knee bend on the passing leg, two bobs per
  cycle, hips and shoulders counter-rotate, arms swing opposite the same-side leg
- running is longer airtime + bigger lean, never a sped-up walk
- characters **walk or run in**. Never fade in, never slide in

## 5. Action

Clear posed keyframes, hard cuts on impact, speed lines, a single white flash
frame on a big hit, slow motion on exactly one key moment per scene. Camera:
push-in on reveals, low angle for power, high angle for weakness, tracking on
runs. Dust on landings, splashes in rain.

## 6. Formats

- **CHOICE**: two big A / B cards, hero freezes 1 s at the decision, cliffhanger
  text: "তুমি কোনটা নেবে? Comment-এ লেখো — A না B?"
- **SKETCH**: relatable frustration, a joke or twist every 10–15 s, deadpan
- **WHAT IF**: second-person hook in the first 3 s, consequences step by step, a
  twist at the end
- **MORAL / DARK**: quiet pacing, cold grade, one reveal, a lesson line

## 7. Voice, text, sound

- narration/dialogue in the requested language, default **Bangla**, one
  consistent narrator voice per series
- bold subtitles for every line: thick white, dark outline, bottom; keywords in
  the hero's colour
- SFX for footsteps, hits, doors, rain; music low under the voice, rising only
  in action and climax
- new projects are **9:16, 1080×1920, true 24 fps**

## 8. Hard bans — the video fails if any of these appear

1. a still with a zoom sold as animation
2. figures sliding or floating instead of walking
3. frozen figures under narration
4. a character's colour identifier changing between scenes
5. empty white backgrounds in story scenes (only the A/B cards may use white)
6. mouths not moving while a character speaks

## 9. Workflow

1. character sheet — colours and face states — for approval
2. a **5–10 s motion test**: hero walks in, speaks one line, one small action.
   Approve motion and look here, not on the finished film.
3. only after approval, the full story shot by shot at that same quality

## 10. What I need per project

story/script · format · characters + colours · language · length (default
60–120 s) · 9:16 1080×1920 at 24 fps

---

## Feasibility — what is real here and what is not

Stated plainly, because the spec itself demands it.

**Can do, natively, in code:**

- jointed rig with per-joint bending and IK arms/legs
- the four-pose walk cycle with no skating (feet driven by a gait function, not
  by translating the whole figure)
- blink, brow, mouth states, idle breath, head turn
- parallax layers, fog/rain/dust particles, light rays, rim light, cast shadows
- per-mood colour grading, vignette, letterbox
- camera moves: push-in, low/high angle, tracking, whip pan
- speed lines, impact flash frames, one slow-motion beat
- bold subtitles with the keyword recoloured, and Bangla shaping via HarfBuzz
- SFX synthesis (footsteps, whoosh, impact, rain, door) and a music bed

**Cannot do — will refuse rather than fake:**

- **hand-drawn animation on twos with real line boil.** Everything here is
  procedural, so lines are mathematically clean. That reads as "vector
  animation", not "drawn animation". It is close, it is not identical, and I
  will not claim it is.
- **photoreal or painted backgrounds.** Backgrounds are built from flat shapes
  plus light and atmosphere. Cinematic in composition and grade, not in texture.
- **actual voice acting.** TTS with one chosen voice. It can be energetic and
  emotional, but it is not a performance, and there is no true lip-sync — the
  mouth follows the envelope.
- **true 24 fps with motion blur at scale.** 24 fps render is fine; motion blur
  is expensive and will be used sparingly, not on every frame.
- **arbitrary crowds.** A handful of rigged figures, not a battle of hundreds.

**The honest gap with the existing code:** the rig in `rig.py`/`char.py` draws
*clothed cartoon bodies* — filled torsos, merged legs, a 6.6-head adult
proportion. It is not a stick figure and cannot be configured into one. A
stickman renderer has to be written: line-based limbs with configurable stroke,
circular head, dot features, and the walk cycle driving joint angles rather than
whole-body translation. That is the first build, before any story.
