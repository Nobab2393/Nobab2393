#!/usr/bin/env bash
# Recreate the CPU-only ComfyUI environment used in this project.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="$ROOT/.local/ComfyUI"
VENV="$ROOT/.local/comfyui-venv"
REV='3c786618c44d24ee483cc5a5ca9f943e10a8ee3a'
mkdir -p "$ROOT/.local"
if [[ ! -e "$DEST" ]]; then
  git clone --no-checkout https://github.com/Comfy-Org/ComfyUI.git "$DEST"
  git -C "$DEST" checkout --detach "$REV"
elif [[ ! -d "$DEST/.git" ]]; then
  echo "Refusing to overwrite existing non-git directory: $DEST" >&2; exit 1
elif [[ "$(git -C "$DEST" rev-parse HEAD)" != "$REV" ]]; then
  echo "Existing ComfyUI checkout is at a different commit; leaving it untouched: $DEST" >&2; exit 1
fi
python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install --upgrade pip
"$VENV/bin/python" -m pip install --no-cache-dir 'torch==2.7.1' 'torchvision==0.22.1' -r "$DEST/requirements.txt"
echo "Installed. Start locally: $VENV/bin/python $ROOT/comfyui-integration/run_cpu.py"
