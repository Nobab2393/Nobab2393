"""Quick source-level subtitle coverage check; not word/phoneme alignment."""
import numpy as np
import render

missing = []
active = 0
for name, start in render.START.items():
    frames = round(len(render.VO[name]) / render.SR * render.FPS)
    for i in range(frames):
        t = start + i / render.FPS
        if render.energ(name, t) > .03:
            active += 1
            if not any(a <= t < b for a, b, _, _ in render.SUB):
                missing.append((name, round(t, 3)))
print(f"Voice-active frames: {active}; without subtitle: {len(missing)}")
if missing:
    print(missing[:30])
    raise SystemExit(1)
print("Threshold coverage passed. This does not replace listening or verify phoneme synchronization.")
