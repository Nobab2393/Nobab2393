# Nobab2393

Bengali 2D animation, rendered from Python.

## The standing visual style

**All artwork and every future project uses the 2D cel-shaded style in
[`STYLE.md`](STYLE.md).** Read it before generating any image or building any scene.

Short version: flat blocks of solid colour, at most two tones per surface, hard-edged
cast shadows from a single light direction, dark outlines whose weight thins with
distance, and a limited palette where **cool fills the frame and warm is rationed to
the subject**. No gradients, no airbrush, no 3D.

Reference frame: [`images/sonar_horin_celshaded.png`](images/sonar_horin_celshaded.png)
— the palette in `STYLE.md` is sampled from that image, not invented.

| file | what it does |
|---|---|
| [`STYLE.md`](STYLE.md) | the style contract — palette, rules, prompt wording |
| [`cel.py`](cel.py) | the style as code: palette, cast shadows, depth outlines, light shafts, palette audit |
| [`tests/test_cel.py`](tests/test_cel.py) | 11 tests that fail if the look drifts |

```bash
.venv/bin/python -m pytest tests/test_cel.py -q     # 11 passed
```

## Films

| film | length | notes |
|---|---|---|
| [`output/zamindar_bari_bangla_horror.mp4`](output) | 120 s | horror short, 5 voices |
| `output/sonar_horin_bangla_lesson.mp4` | 120 s | moral fable part 1, 5 voices |

Sources live in `horror/` and `lesson/`. Engine: `rig.py` → `char.py` → `{bt, bg}` → film.

## Notes

- [`UA_NOTES.md`](UA_NOTES.md) — study of Understand-Anything, incl. two import bugs it exposed
- [`H3_SKILLS_NOTES.md`](H3_SKILLS_NOTES.md) — MiniMax H3 study, prompt formats
- [`h3-prompts/`](h3-prompts) — H3 prompts written for the lesson film
