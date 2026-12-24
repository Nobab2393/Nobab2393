import fs from "node:fs";
import path from "node:path";
import ffmpegInstaller from "@ffmpeg-installer/ffmpeg";

const repositoryFfmpeg = path.resolve(
  "../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2",
);

export const FF =
  process.env.FFMPEG_PATH ||
  (fs.existsSync(repositoryFfmpeg) ? repositoryFfmpeg : ffmpegInstaller.path);
