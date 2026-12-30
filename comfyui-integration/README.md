# ComfyUI — installation and working notes

## What was installed and verified

- Official repository: https://github.com/Comfy-Org/ComfyUI
- Checked out commit `3c786618c44d24ee483cc5a5ca9f943e10a8ee3a` (reports ComfyUI 0.49.0), in `.local/ComfyUI`; isolated Python environment in `.local/comfyui-venv`.
- This sandbox exposes **CPU only**, approximately 3.8 GiB RAM. Python 3.11.2 and PyTorch 2.7.1+cu126 were installed from PyPI. Although the PyTorch wheel includes CUDA libraries, no usable GPU is present. Upstream recommends Python 3.12–3.14 and a newer PyTorch where feasible.
- The offline UI started, `/system_stats` reported CPU, and `smoke_test.py` successfully queued an `EmptyImage` → `SaveImage` graph and saved a 64×64 PNG. This is a **model-free functional test**, not image/video generation or a lip-sync test.
- No image/video checkpoint, VAE, text encoder, LoRA, custom nodes or phoneme/lip-sync system has been installed or tested. Real generation—especially video—will likely be impractically slow or fail for memory on this machine. Selecting hardware, an appropriate model and its license are separate decisions.

## Persistence and setup

`.local/` is excluded from Arena workspace snapshots. The installed checkout, Python environment, ComfyUI outputs and loaded models can disappear when the sandbox resets. Tracked files in `comfyui-integration/` preserve the setup recipe, not the 7 GB environment. To rebuild in an equivalent Linux environment:

```bash
bash comfyui-integration/install.sh
.local/comfyui-venv/bin/python comfyui-integration/run_cpu.py
# In another server-side terminal:
.local/comfyui-venv/bin/python comfyui-integration/smoke_test.py
```

The script checks out the above upstream commit and pins Torch/torchvision; other dependencies are resolved from upstream requirements, not fully locked. `observed-environment.txt` records the tested package versions for diagnosis, not a guarantee of identical future installs. PyPI Torch includes large CUDA runtime dependencies even in this CPU-only environment; ensure several GB of free space. The script refuses to overwrite an existing non-repository directory or switch an existing checkout at another revision.

### Why the CPU wrapper exists

With this exact package combination, launching `python main.py --cpu` directly failed because `comfy-kitchen` imported Triton and Triton initialized with zero GPU drivers. `run_cpu.py` blocks the optional Triton import **for that process**, then uses CPU/eager mode; this does not uninstall Triton or modify upstream code. This is a local workaround, not an upstream-recommended GPU configuration. Do not use this wrapper for GPU acceleration. On a GPU machine, follow upstream's hardware-specific PyTorch installation guidance and run the normal ComfyUI launcher instead.

The wrapper defaults to `127.0.0.1:8188`, `--cpu`, `--offline` and `--disable-all-custom-nodes`. The Arena live preview runs it with `--listen 0.0.0.0`; **ComfyUI is not an authenticated public service**. Do not expose it to an untrusted network, upload private material to an untrusted server, or install unreviewed custom nodes. `--offline` disables partner/API nodes and restricts frontend network requests; it is not a substitute for network isolation or authentication. Models and workflows can contain sensitive material; saved media may embed workflow metadata.

## ComfyUI basics

- A **workflow** is a directed graph: nodes have typed inputs and outputs. Connections pass outputs to later nodes. Queueing executes the necessary graph; a node's inputs, parameters and model versions affect the result.
- Standard local text-to-image: `CheckpointLoaderSimple` provides MODEL/CLIP/VAE; `CLIPTextEncode` supplies positive and negative conditioning; `EmptyLatentImage` supplies the initial latent; `KSampler` uses these plus seed, steps, CFG, sampler and scheduler; `VAEDecode` turns the latent into pixels; `SaveImage` writes the output. This is a conceptual workflow—not a claim that a compatible checkpoint is installed.
- Save workflow JSON for repeatability; seeds alone are insufficient when models, node versions, settings or software change. ComfyUI can embed workflow/prompt metadata in output files unless disabled; review metadata before sharing private prompts or project details.
- Model locations are under `models/` (for example checkpoints and VAE); other model types use their relevant directories. `extra_model_paths.yaml.example` documents additional paths. Only obtain trusted model files and inspect their licenses. Never commit large checkpoints to this repository; retain them in external storage.
- Frontend workflow JSON and API prompt JSON are distinct formats. The upstream `script_examples/basic_api_example.py` demonstrates API-format graphs. `/prompt` queues, `/history/{prompt_id}` returns results, `/queue` exposes queue state, `/object_info` describes node interfaces and `/system_stats` reports device/system data. The included model-free JSON is API format, not a full UI workflow.
- Custom nodes are arbitrary executable code: audit source, pin versions, isolate dependencies and enable only what is needed. They are currently disabled. Partner/API nodes may require network access, account credentials or payment and are disabled in this offline launch.

## Applying this to the user's animation direction

ComfyUI can orchestrate image/video model nodes and reference, masking, compositing and frame-processing workflows **when compatible models and sufficient hardware are available**. It is not itself a guarantee of stable character design, rigged acting, proper joints, word-level Bangla lip sync or a seamless loop. For a production-quality test:

1. Lock one character sheet and use legally usable, compatible reference assets/models; verify consistency across poses.
2. Choose a video or animation model and test a short shot on suitable GPU hardware; inspect temporal stability, anatomy, hands, blinks and movement.
3. For dialogue, use a Bengali-capable speech/phoneme alignment and character facial-rig or model workflow, then manually verify words, mouth shapes and silence; model availability and quality are untested here.
4. Retain the user-requested 5–10-second approval gate before full production, and test edit, audio, caption and loop separately. Do not claim phoneme-accurate sync or full animation without evidence.

Useful starting points in the cloned upstream source: `README.md`, `docs/installation.md`, `nodes.py`, `server.py`, `script_examples/` and `extra_model_paths.yaml.example`. The upstream README links the documentation and workflow library; accessibility and model downloads depend on the active network environment.
