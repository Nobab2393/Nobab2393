#!/usr/bin/env python3
"""Start the pinned ComfyUI in CPU/offline mode with Triton imports disabled.

Usage: .local/comfyui-venv/bin/python comfyui-integration/run_cpu.py
Optional CLI arguments are appended, e.g. --listen 0.0.0.0 for a preview.
"""
from pathlib import Path
import os
import runpy
import sys

root=Path(__file__).resolve().parents[1]
comfy=root/'.local'/'ComfyUI'
main=comfy/'main.py'
if not main.exists():
    raise SystemExit('ComfyUI is not installed here. Run comfyui-integration/install.sh first.')
# The pinned CPU environment uses a CUDA PyTorch wheel with Triton installed;
# comfy-kitchen attempts to initialize Triton without a GPU and crashes. Blocking
# that optional import for this CPU-only process allows eager operations instead.
# Do not use this wrapper for GPU acceleration.
sys.modules['triton']=None
os.chdir(comfy)
sys.path.insert(0,str(comfy))
sys.argv=[str(main),'--cpu','--offline','--disable-all-custom-nodes','--listen','127.0.0.1','--port','8188',*sys.argv[1:]]
runpy.run_path(str(main),run_name='__main__')
