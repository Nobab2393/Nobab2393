# ভ্লগ বয় — "Animated Talking Vlog Character" (house style, locked 2026-11-23)

Based on the Instagram reel by **@garib.ka.iphone2027** (reel `DgkLsuBI4M1`).
Reference screenshots are not stored here; this file is the contract.

**This is the DEFAULT style for every future project** unless the user says
otherwise in that message. It supersedes `style_ref/STYLE_FLAT.md` for new work;
that file remains the spec for the earlier village-cast look.

---

## 1. The character — one boy, never redesigned

| | |
|---|---|
| shape | big round head, **~1.05 × body width**, small body (head is ~40% of his height) |
| eyes | big, round, high-contrast; **white sclera + large dark pupil**; brows float above |
| hat | **red beanie** with a rolled brim, sits low over the forehead |
| hoodie | **yellow**, hood behind the neck, drawstrings, kangaroo pocket, ribbed cuffs |
| face | friendly, highly emotional — sad, delighted, pleading, proud |
| framing | chest-up most of the time, **directly to camera**, like a vlogger |

He is the only host. No other characters appear on screen; supporters are
thanked by name in text, not as drawings.

## 2. Art direction

- Flat 2D cartoon. **Bold clean outlines, uniform weight.** No gradient, no
  shading, no texture anywhere on the character.
- Head, hat, hoodie, hands, brows and mouth are **separate moving pieces** —
  this is a puppet, not a sequence of drawings. That is what allows 30-60 s of
  talk at low cost.
- Background: **one simple soft set**, used in every episode and never changed.
  A flat warm wall, a window shape, a shelf, a poster — four or five flat
  shapes, muted, well behind the character. Nothing busy.
- Palette: cheerful but not neon. The character owns yellow + red; the set stays
  desaturated so he always pops.

## 3. Format

- **1080 × 1920, 30 fps**, 30-60 seconds. One video = one "Day" episode.
- **Hindi voiceover**, one young male voice, energetic and warm, speaking fast.

## 4. Structure — this order, every episode

| # | Beat | Screen |
|---|---|---|
| 1 | **HOOK** (0-3 s) | he pops in excited; huge bold text: **दिन [X] / [TOTAL] दिन** |
| 2 | **कल का नतीजा** | views, likes, comments — each as a huge pop-in number |
| 3 | **प्रगति** | total raised so far as one big counter; then how much is still needed; then days left |
| 4 | **धन्यवाद** | supporters named one by one, name + amount pop in together; he goes emotional |
| 5 | **जश्न** | confetti burst + music swell at a milestone |
| 6 | **CTA** | QR code card fills the frame: "स्क्रीनशॉट लेकर स्कैन करें"; plus the UPI / link-in-bio line |
| 7 | **मुफ़्त सहायता** | "पैसे नहीं दे सकते? कमेंट करें '[KEYWORD]' और फ़ॉलो करें" |
| 8 | **END CARD** | "मिलते हैं दिन [X+1] पर!" with confetti |

Beats 2-5 are what change per episode. Beats 1, 6, 7, 8 are fixed furniture.

## 5. Text

- **Subtitles: every spoken line, bottom of frame.** Thick white or yellow
  letters with a dark outline; **keywords in a second colour** (cyan or red).
  Max two lines. Never sit under the CTA card or the QR.
- **Pop-in numbers:** HUGE. A number must be readable at arm's length on a
  phone — target **≥ 150 px cap height at 1080 wide**. Amounts use ₹.
- Every pop-in enters with a scale-overshoot (1.0 → 1.18 → 1.0) over ~0.18 s
  plus a 1-frame settle. That overshoot is the style's signature.
- Typeface: **Noto Sans Devanagari Black** for display, Bold for subtitles.
  Bundled at `assets/fonts/NotoSansDevanagari-{Black,Bold,ExtraBold,Regular}.otf`.

## 6. Audio

- One upbeat, cheerful music bed at **low volume** (-18 dB under the voice).
- **Pop / ding on every number, name and amount.** Confetti = a sparkle burst.
- The voice is the loudest thing in the mix, always. This is a talking video,
  not a music video.

## 7. What I need per episode

```
DAY            [e.g. 3]
TOTAL_DAYS     [e.g. 30]
views / likes / comments
amount_raised_total
new_supporters [(name, amount), ...]
still_needed
CTA_KEYWORD    [e.g. साथ]
upi_or_link
milestone_reached?  yes/no
```

Anything missing I will ask about, not invent.

## 8. What this style cannot do — say it, do not fake it

- No lip-sync to actual phonemes. The mouth has **four states** (shut, half,
  wide, sad) selected from the voice envelope. It reads as talking; it is not
  a phoneme match, and I will never call it lip-sync.
- The character cannot turn around or be seen in profile — he is a frontal
  puppet. Any episode that needs him to turn needs a different rig.
- One camera framing (chest-up) plus punch-ins. No camera moves through space.

## 9. Engineering

| file | role |
|---|---|
| `vlogboy.py` | the puppet: parts, expressions, blink, mouth states, gesture poses |
| `vlogtext.py` | Hindi display type via `ticket/bn_text.py` (HarfBuzz + FreeType) |
| `vlogep.py` | episode builder: takes the variable block, lays out the 8 beats |

`ticket/bn_text.py` is script-agnostic: it shapes with HarfBuzz and rasterises
with FreeType, so it renders Devanagari correctly given the OTF paths above.
Verified: conjuncts (स्क्रीनशॉट), matras, nukta (सफ़र), and ₹ all shape and
render correctly.
