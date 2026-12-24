# QC report — টেবিল নম্বর ৩ (Part 3 FINALE)

Final automated verification result: **PASS** (`errors: []`).

## Delivered master

| Check | Measured result |
|---|---|
| File | `morgue-table-3-part3-1080x1920.mp4` |
| Size | 14,350,825 bytes |
| SHA-256 | `e95ff202605fa2099e6b8ec9821b9b270a071fa247bb0d4b21b8f881249ca3d5` |
| Container | 45.000s, start 0.000s |
| Video | H.264 High, yuv420p, 1080×1920, 24 fps |
| Audio | AAC LC, 48,000 Hz, stereo |
| Decoded video | 1,080 / 1,080 frames, zero decode errors |
| Frame uniqueness | **1,080 / 1,080 unique decoded frames** |
| Black frames / intervals | **0 / 0** |
| Frozen intervals | **0** (both pixel-motion and `freezedetect` passes) |
| Integrated loudness | **−16.0 LUFS** |
| Loudness range | **4.0 LU** |
| True peak | **−2.8 dBFS** |
| SRT | 15 cards, 00:00:00,200 through 00:00:43,000 |

The decoded-motion analysis found no black frames and no low-motion run of 12
or more frames. Mean frame difference was 5.5751 luma levels; the minimum was
0.0019, with no frozen interval.

## Exact reveal silence

- Scripted window: **21.970–22.970 seconds**, exactly 1.000 second.
- `work/audio/mix.wav`: 48,000 / 48,000 stereo frames digital zero.
- `work/audio/final.wav`: 48,000 / 48,000 stereo frames digital zero.
- Final AAC-decoded MP4: **48,000 / 48,000 stereo frames digital zero**, peak 0.
- A 20 ms mux-only pre-roll guard prevents AAC transform-edge leakage; it does
  not alter the one-second story window or the delivered PCM master.

## Natural-speed timing

| Component | Seconds |
|---|---:|
| 15 natural narration clips | 33.38 |
| Source gaps | 4.95 |
| Dramatic holds | 4.67 |
| Trilogy end card | 2.00 |
| **Total** | **45.00** |

Every voice clip has `tempo: 1.0`; no speech-speed compression or per-line
retiming is present. No narration clips overlap, and all narration ends at
43.000s before the two-second trilogy card.

### Timeline

| ID | Start | End | Approved subtitle |
|---|---:|---:|---|
| a1 | 0.200 | 2.520 | সায়ান ঢুকল মর্গের হিমঘরে… |
| a2 | 3.420 | 5.050 | এখানেই রহস্যের চাবি! |
| b1 | 5.750 | 8.710 | কাশেম মৃত, পেছনে পায়ের শব্দ! |
| b2 | 8.860 | 10.990 | এক্সিটে চাবিটা ভেঙে গেল! |
| b3 | 12.040 | 14.160 | পালানোর সব পথ বন্ধ! |
| c1 | 15.060 | 18.100 | টেবিলে প্রফেসর আর লিফটম্যানের লাশ! |
| c2 | 18.250 | 19.970 | ইন্টারকমে কাশেমের গলা! |
| c3 | 20.070 | 21.870 | রেকর্ডারটা সায়ানের পকেটে! |
| d1 | 22.970 | 24.750 | লিফটে কোনো ভূত ছিল না! |
| d2 | 24.900 | 26.690 | তিন নম্বর টেবিলটা খালি! |
| d3 | 26.840 | 28.960 | আসল খুনি কোনো প্রফেসর নয়… |
| d4 | 29.060 | 31.570 | স্বয়ং ডক্টর সায়ান নিজে! |
| d5 | 32.920 | 37.210 | মাল্টিপল পারসোনালিটিতে নিজের খুনগুলোকেই সে ভূত ভাবছিল! |
| e1 | 37.910 | 40.200 | প্রথম ফ্রেমের অমিলটা খুঁজে নাও! |
| e2 | 42.120 | 43.000 | কমেন্টে বলো! |

The SRT text and millisecond boundaries were compared programmatically against
the story timeline. All 15 cards passed.

## Picture, subtitle, and loop checks

- All 15 subtitle midpoints were sampled from the **encoded MP4**. Yellow
  keyword pixels were present in every card and increased from the pre-line
  sample. Minimum midpoint count: 2,412 pixels; minimum increase: 2,380.
- Bengali overlay and subtitle wrapping was measured with the loaded Noto Sans
  Bengali font. No overflow was found.
- Table labels dynamically fit a 280 px maximum footprint, including
  `টেবিল ৩ — খালি`; none clips or drops below 18 px.
- The MPD shadow is staged as a separate screen-right silhouette with a red
  rim and eyes while Sayan remains screen-left during the confession.
- `public/part1-opening.png` is bit-identical to a freshly decoded frame 0 of
  the completed Part 1 MP4:
  `ad7d8129f810e25d3a8be472ddda74c26c7ece022a2e06c291a5337f1905d33d`.
- The loop trap uses that exact opening image with a slow push/drift, devil
  smile, catchlights, and a masked subtitle backing so e1/e2 remain legible.
- Five flashback images, central table, both side-corpse positions, the
  empty-table state, and the two-second trilogy card are present in the
  deterministic scene/cue path.

## Audio routing and events

- 15 natural-speed narrator recordings, no speech-speed processing.
- 61 synthesized/recorded SFX events across 15 cue types: metal door, ticks,
  drips, heartbeat, drops, footsteps, key snap, sheet whoosh, tape transport,
  flash cuts, horror sting, flat tone, lift bell, non-verbal devil chuckle, and
  reversed whisper texture.
- Sidechain separation ducks SFX/bed under narration.
- No additional spoken dialogue is introduced by the whisper texture.

Machine-readable details are regenerated in `work/qc/verification.json`, with
frame hashes, motion samples, subtitle-pixel samples, stream information, and
decode logs under `work/qc/`.
