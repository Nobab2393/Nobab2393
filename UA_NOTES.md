# Understand-Anything — study notes and what it found in *this* project

Source: https://github.com/Egonex-AI/Understand-Anything (fork-free clone at HEAD `b232f35`, 2026-11-25)
MIT. ~95 k stars. TypeScript. Turns a codebase into a knowledge graph + dashboard.

---

## 1 · What it actually is

A Claude-Code *plugin* that runs a 7-phase, multi-agent pipeline:

| Phase | Agent | Produces |
|---|---|---|
| 1 | `project-scanner` | file inventory, languages, frameworks, complexity |
| 2 | `file-analyzer` ×N (5 parallel) | per-file functions/classes/imports/call graph |
| 3 | `architecture-analyzer` | layers: API / Service / Data / UI / Utility |
| 4 | `tour-builder` | dependency-ordered guided tour |
| 5 | `code-lesson-writer` | `.ua/code-lessons.json` |
| 6 | `graph-reviewer` | referential integrity |
| 7 | persist | `.ua/knowledge-graph.json` |

**The design idea worth stealing:** it splits the work by what each tool is good at.

- **Tree-sitter = deterministic.** Parses to a real syntax tree; imports, exports,
  definitions, call sites, inheritance. Same input, same output, every run. Also
  powers fingerprint-based incremental re-analysis.
- **LLM = semantic.** Reads the parsed structure *and* the source to write plain-English
  summaries, tags, layer assignments, business-domain maps.

That split is why the edges are reproducible while the descriptions are still useful.
It is the same principle as our envelope-driven lip sync: measure the real thing
deterministically, let the model do only the interpretive part.

---

## 2 · Can it run here? Yes — the engine, not the UI

| Piece | Status in this sandbox |
|---|---|
| Skill files (Markdown + `.mjs`) | ✅ clone fine, ~10 MB |
| `@understand-anything/core` (tree-sitter engine) | ✅ **built it**: `npm i --ignore-scripts` + `tsc` → 4 MB `dist/` |
| Grammars | ✅ all 15 `.wasm` present (python, js, ts, go, rust, java, ruby, php, scala, cpp, c-sharp, kotlin, swift, dart) |
| React dashboard | ❌ not built (pulls the whole React/pnpm workspace) |
| LLM semantic passes | ❌ no model access from inside the sandbox |

### How to build the engine (the working recipe)

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/Egonex-AI/Understand-Anything.git
cd Understand-Anything && git sparse-checkout set understand-anything-plugin
# pnpm uses workspace:* which npm rejects — patch to file: paths
#   @understand-anything/tree-sitter-{dart,swift}-wasm -> file:../tree-sitter-*-wasm
cd understand-anything-plugin/packages/core
npm install --no-save --no-package-lock --ignore-scripts
npm i --no-save typescript@5.7.3    # tsc is not a runtime dep
./node_modules/.bin/tsc             # -> packages/core/dist/
```

Then `node_modules/@understand-anything/core` must symlink to `packages/core`, and the
plugin root needs its own `node_modules` containing the grammar packages — the skill
scripts resolve through `createRequire(pluginRoot/package.json)`.

### Two real bugs found while doing it

1. **`buildResult()` drops `imports` entirely.** `extract-structure-result.mjs` only
   emits `functions`, `classes`, `exports`, `sections`… so every import edge is lost.
2. **`metrics.importCount` only counts relative imports** (`src.startsWith('.')`).
   For Python that means `import bt` and `from char import Pose` count as **zero**.

Net effect on a Python project: the graph gets **5812 call edges and 0 import edges**.
On a JS/TS project it works, because imports are mostly `./relative`. Fix is three lines:
keep `analysis.imports`, and resolve bare specifiers against the project root.

---

## 3 · What it found in this project

After patching both bugs: **393 nodes, 5833 edges** (49 files, 344 functions).

### Dependency layers (imported-by / imports)

```
  5 in  0 out   rig.py          ← the base: nothing above it
  4 in  1 out   char.py         ← imports rig
  3 in  0 out   bt.py           ← text; leaf
  2 in  4 out   lesson/film.py
  0 in  4 out   horror/film.py  ← top of the tree, nothing imports it
  0 in  4 out   video.py
```

Read as a stack: `rig` → `char` → `{bt, bg}` → `film`. Clean, no cycles, no file
depends on a film. That is a good shape and it means the two films can keep sharing
an engine.

### The duplication finding

`lesson/film.py` and `horror/film.py` are 689 and 684 lines — near-identical in size,
and they share **9 function names**:

```
blink_at, build_audio, camera, line_at, main, mouth, other_talking, render_frame, vignette
```

Everything else is genuinely different (18 lesson-only, 15 horror-only — the shot
functions and the grade). So the engine surface is already factored out correctly, but
**the film scaffolding is copy-pasted twice**. Part 2 would make it three times.

That is the concrete, evidence-backed refactor waiting to happen: lift `line_at`,
`mouth`, `blink_at`, `camera`, `vignette`, `build_audio`, `render_frame`, `main` into a
shared `scene.py`, and leave each film with only its `shot_*` functions and its grade.

### Size profile

| file | functions | body lines |
|---|---|---|
| `char.py` | 14 | 358 |
| `horror/hbg.py` | 14 | 279 |
| `lesson/lbg.py` | 15 | 234 |
| `bg.py` | 9 | 179 |
| `bt.py` | 3 | 54 |
| `rig.py` | 11 | 35 |

`rig.py` is 11 functions in 35 lines of body — it is pure primitives (vector maths,
IK), which is why everything can depend on it without cost. `char.py` carries the
real weight.

---

## 4 · Is it worth adopting?

- **As a tool here:** marginally. It needs an LLM for the useful half, and the sandbox
  has none. The engine alone gives structure, which `grep` and a 40-line script also give.
- **As a set of ideas:** yes, three of them.
  1. Deterministic extraction, LLM interpretation — never let the model invent structure.
  2. Layers computed from fan-in/fan-out, not declared by hand.
  3. Incremental re-analysis by fingerprint, so a repeat run is cheap.
- **As a demonstration:** it found a real, actionable duplication between the two films
  in about ten minutes, which is exactly what it claims to do.
