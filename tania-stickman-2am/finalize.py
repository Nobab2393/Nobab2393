from pathlib import Path
import subprocess, sys, os
import imageio_ffmpeg
P = Path(__file__).resolve().parent
ROOT = P.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
sys.path.insert(0, str(P))
import render


def run(cmd):
    print('+', ' '.join(map(str, cmd)), flush=True)
    subprocess.run(list(map(str, cmd)), check=True)


main = ROOT / 'tania-stickman-2am-1080x1920.mp4'
segment = P / '.end-segment.mp4'
render.render_file(2, segment, alternate=True, start=48.0)
common = P / '.common.mp4'
run([FF, '-y', '-v', 'warning', '-i', main, '-an', '-frames:v', '1152', '-c:v', 'copy', common])
concat = P / '.concat.txt'
concat.write_text(f"file '{common}'\nfile '{segment}'\n")
video = P / '.end-video.mp4'
run([FF, '-y', '-v', 'warning', '-f', 'concat', '-safe', '0', '-i', concat, '-c', 'copy', video])
end = ROOT / 'tania-stickman-2am-end-card-1080x1920.mp4'
tmp = ROOT / '.stickman-end-new.mp4'
run([FF, '-y', '-v', 'warning', '-i', video, '-i', P / 'mix.wav', '-map', '0:v:0', '-map', '1:a:0',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', '50',
     '-movflags', '+faststart', tmp])
os.replace(tmp, end)
for p in (segment, common, concat, video):
    p.unlink(missing_ok=True)
print('End-card version finalized.')
