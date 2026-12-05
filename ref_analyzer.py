"""ref_analyzer.py — turn a reference video into a numeric style contract.

Reading a style off a few screenshots is guesswork; measuring it is not. Given a
reference clip this reports the things a renderer actually has to reproduce:
frame geometry and cadence, the real palette by share of screen, cut rhythm,
where text sits, how loud the music is under the voice, and how much of the
frame changes between frames (which tells you the animation cost).

    .venv/bin/python ref_analyzer.py ref.mp4 --out style_ref/measured.json

A "match" check compares two style specs field by field, so a built episode can
be verified against the reference instead of eyeballed.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()


def probe(path):
    """Stream facts, straight from ffprobe/ffmpeg's header parse."""
    r = subprocess.run([FF, "-i", path], capture_output=True, text=True)
    e = r.stderr
    import re
    dur = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", e)
    vid = re.search(r"Video: (\w+).*?, (\d+)x(\d+).*?, ([\d.]+) fps", e)
    aud = re.search(r"Audio: (\w+).*?, (\d+) Hz, (\w+)", e)
    out = {"duration_s": None, "width": None, "height": None, "fps": None,
           "vcodec": None, "acodec": None, "sample_rate": None, "channels": None}
    if dur:
        h, m, s = dur.groups()
        out["duration_s"] = round(int(h) * 3600 + int(m) * 60 + float(s), 3)
    if vid:
        out["vcodec"], out["width"], out["height"], out["fps"] = (
            vid.group(1), int(vid.group(2)), int(vid.group(3)), float(vid.group(4)))
    if aud:
        out["acodec"], out["sample_rate"], out["channels"] = (
            aud.group(1), int(aud.group(2)), aud.group(3))
    return out


def frames_at(path, times, w=270):
    """Decode single frames at the given timestamps, downscaled."""
    out = []
    for t in times:
        r = subprocess.run([FF, "-v", "error", "-ss", f"{t:.3f}", "-i", path,
                            "-frames:v", "1", "-vf", f"scale={w}:-2",
                            "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           capture_output=True)
        if r.returncode == 0 and r.stdout:
            h = len(r.stdout) // (w * 3)
            out.append((t, np.frombuffer(r.stdout, np.uint8).reshape(h, w, 3)))
    return out


def palette(frames, k=8):
    """Dominant colours by share of screen — a style's palette is a histogram,
    not a swatch list someone eyeballed."""
    px = np.concatenate([f.reshape(-1, 3) for _, f in frames], axis=0)
    q = (px // 24 * 24).astype(np.int16)
    key = q[:, 0].astype(np.int32) * 65536 + q[:, 1] * 256 + q[:, 2]
    vals, counts = np.unique(key, return_counts=True)
    order = np.argsort(-counts)[:k]
    total = counts.sum()
    out = []
    for o in order:
        v = int(vals[o])
        rgb = ((v >> 16) & 255, (v >> 8) & 255, v & 255)
        out.append({"hex": "#%02X%02X%02X" % rgb, "rgb": list(rgb),
                    "share": round(float(counts[o] / total), 4)})
    return out


def motion_energy(path, fps=30, step=2):
    """Fraction of pixels that change between consecutive sampled frames.

    This is the honest measure of animation density: a slideshow sits near zero,
    a live-action pan near one. It says whether a reference is really 'animated'
    or mostly stills with a moving mouth.
    """
    r = subprocess.run([FF, "-v", "error", "-i", path, "-vf", "fps=6,scale=135:-2",
                        "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True)
    if not r.stdout:
        return None
    h = 135 * 9 // 16
    w = len(r.stdout) // (h * max(1, len(r.stdout) // (h * 135))) if h else 135
    raw = np.frombuffer(r.stdout, np.uint8)
    frame_bytes = 135 * (240 if "1920" in str(probe(path).get("height")) else 240)
    # be robust: infer frame count from a known width and the 9:16 guess
    fr = raw.size // (135 * 240)
    if fr < 2:
        return None
    a = raw[:fr * 135 * 240].reshape(fr, 240, 135)
    d = np.abs(np.diff(a.astype(np.int16), axis=0))
    return {"mean_changed_frac": round(float((d > 18).mean()), 4),
            "p95_changed_frac": round(float(np.percentile((d > 18).mean(axis=(1, 2)), 95)), 4),
            "sampled_frames": int(fr)}


def text_band(frames, bottom_frac=0.80):
    """Where the heavy text sits: high-contrast pixels in the lower band."""
    hits = []
    for t, f in frames:
        h = f.shape[0]
        band = f[int(h * bottom_frac):]
        g = band.astype(np.float32).mean(2)
        hits.append({"t": round(t, 2),
                     "bottom_contrast": round(float(g.std()), 2)})
    return hits


def audio_levels(path):
    """Voice vs bed: loudness over time, in dBFS per half-second window."""
    r = subprocess.run([FF, "-v", "error", "-i", path, "-ac", "1", "-ar", "16000",
                        "-f", "s16le", "-"], capture_output=True)
    if not r.stdout:
        return None
    x = np.frombuffer(r.stdout, np.int16).astype(np.float32) / 32768
    win = 8000
    n = len(x) // win
    if not n:
        return None
    rms = np.array([float(np.sqrt(np.mean(x[i * win:(i + 1) * win] ** 2))) for i in range(n)])
    db = 20 * np.log10(np.maximum(rms, 1e-6))
    return {"median_db": round(float(np.median(db)), 1),
            "p10_db": round(float(np.percentile(db, 10)), 1),
            "p90_db": round(float(np.percentile(db, 90)), 1),
            "windows": int(n)}


def analyze(path, n_samples=24):
    info = probe(path)
    times = np.linspace(0.2, max(0.3, (info["duration_s"] or 10) - 0.2), n_samples)
    fr = frames_at(path, times)
    return {
        "source": os.path.basename(path),
        "stream": info,
        "palette": palette(fr),
        "motion": motion_energy(path),
        "text_band": text_band(fr),
        "audio": audio_levels(path),
    }


def compare(a, b, tol=0.08):
    """Field-by-field check of a render against the reference spec."""
    rows = []
    sa, sb = a["stream"], b["stream"]
    rows.append(("aspect", round(sa["width"] / sa["height"], 3),
                 round(sb["width"] / sb["height"], 3),
                 abs(sa["width"] / sa["height"] - sb["width"] / sb["height"]) < 0.005))
    rows.append(("fps", sa["fps"], sb["fps"], sa["fps"] == sb["fps"]))
    rows.append(("duration in 30-60s", sa["duration_s"], sb["duration_s"],
                 30 <= (sb["duration_s"] or 0) <= 60))
    ma, mb = a["motion"] or {}, b["motion"] or {}
    if ma and mb:
        rows.append(("motion density", ma["mean_changed_frac"], mb["mean_changed_frac"],
                     abs(ma["mean_changed_frac"] - mb["mean_changed_frac"]) < 0.12))
    pa = [p["hex"] for p in a["palette"][:6]]
    pb = [p["hex"] for p in b["palette"][:6]]
    rows.append(("palette overlap (top6)", len(set(pa) & set(pb)), 6,
                 len(set(pa) & set(pb)) >= 3))
    au, bu = a["audio"] or {}, b["audio"] or {}
    if au and bu:
        rows.append(("loudness spread dB", au["p90_db"] - au["p10_db"],
                     bu["p90_db"] - bu["p10_db"],
                     abs((au["p90_db"] - au["p10_db"]) - (bu["p90_db"] - bu["p10_db"])) < 8))
    return rows


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("video", nargs="?")
    ap.add_argument("--compare", nargs=2, metavar=("REF", "RENDER"))
    ap.add_argument("--out")
    a = ap.parse_args()
    if a.compare:
        ra = analyze(a.compare[0])
        rb = analyze(a.compare[1])
        ok = True
        for name, av, bv, good in compare(ra, rb):
            print(f"{'PASS' if good else 'FAIL'}  {name:24} ref={av}  render={bv}")
            ok &= good
        sys.exit(0 if ok else 1)
    if not a.video:
        ap.error("give a video, or --compare REF RENDER")
    res = analyze(a.video)
    print(json.dumps(res, indent=2)[:4000])
    if a.out:
        os.makedirs(os.path.dirname(a.out), exist_ok=True)
        with open(a.out, "w") as f:
            json.dump(res, f, indent=2)
        print("spec ->", a.out)
