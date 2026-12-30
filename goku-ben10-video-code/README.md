# Goku vs Ben 10 — 45-second image-to-video generator

This is **code, not a finished video**. It uses the 20 PNGs in the adjacent `goku-ben10` folder as references for 20 independently generated, 2.25-second image-to-video shots using Wan 2.1 I2V 14B. The shots are assembled in order with a simple synthesized soundtrack (no dialogue). Character motion is model-generated, not camera movement over static images. Faces, clothing, transformations and continuity may drift; review the individual shots and regenerate/edit as needed. It does not guarantee smooth shot-to-shot transitions or that every requested action will be followed.

## Requirements
- Linux, Python 3.10+, `ffmpeg` with H.264/AAC encoders, and an NVIDIA CUDA GPU supporting bfloat16.
- A powerful GPU: 48 GB VRAM or more is a reasonable starting point; 64 GB+ system RAM and substantial free storage are recommended. Actual requirements depend on software and GPU; CPU offloading can help but does not guarantee a fit. Video generation will be slow, potentially hours or more.
- Internet access to download the large Hugging Face model checkpoint. Review the model's terms and GPU costs before running.
- The 20 input PNGs: `../goku-ben10/01.png` through `../goku-ben10/20.png`.

## Run

```bash
cd goku-ben10-video-code
python3 -m venv .venv
source .venv/bin/activate
# Install a compatible CUDA-enabled PyTorch build for your GPU, per pytorch.org.
pip install torch torchvision
pip install -r requirements.txt
python make_video.py --dry-run
python make_video.py
```

Use `--images /path/to/pngs` if the PNGs are elsewhere; use `--resume` after an interruption to reuse completed shots. To retry a bad shot, delete its `work/shot-NN.mp4` first, then run `--resume`. `--steps` changes inference steps, and `--no-offload` loads the model entirely on the GPU if there is enough VRAM. Defaults place intermediates in `work/` and the final MP4 in the current directory.

The model generates **480×832 at 16 fps**. The code center-crops/resizes references to that aspect ratio, keeps 36 generated frames per shot, and upscales the assembled film to 1080×1920. The delivered container is 60 fps by repeating frames, **not native 60-fps motion or native 1080p**. The exact output is 45 seconds. This workflow was syntax- and input-plan-checked only; model inference could not be run in the current environment, so dependencies and hardware should be validated on the target machine.

Model documentation: https://huggingface.co/docs/diffusers/v0.35.0/en/api/pipelines/wan
