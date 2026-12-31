import json, subprocess, os, numpy as np, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100
meta = json.load(open('src/voice-meta.json'))
os.makedirs('build/vo', exist_ok=True)
os.makedirs('assets/vo-fitted', exist_ok=True)

def decode(p):
    raw = subprocess.run([FF,'-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw, dtype='<f4').copy()

def trim(x, thr_db=-42.0, pad=0.03):
    a = np.abs(x)
    thr = 10 ** (thr_db/20) * max(1e-9, a.max())
    idx = np.where(a > thr)[0]
    if len(idx) == 0: return x
    s = max(0, idx[0] - int(pad*SR)); e = min(len(x), idx[-1] + int(pad*SR))
    return x[s:e]

for key, m in meta.items():
    target = m['dur']
    src = f'assets/vo/{key}.mp3'
    x = trim(decode(src))
    raw = len(x)/SR
    ratio = raw/target
    # chain atempo (0.5..2.0 per stage)
    stages, r = [], ratio
    while r > 2.0: stages.append(2.0); r /= 2.0
    while r < 0.5: stages.append(0.5); r /= 0.5
    stages.append(r)
    chain = ','.join(f'atempo={s:.6f}' for s in stages)
    wav = f'/tmp/fit_{key}.wav'
    subprocess.run([FF,'-v','error','-y','-i',src,'-af',
        f'aresample={SR},silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,'
        f'areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,'
        f'{chain},apad,atrim=0:{target}', wav], check=True)
    y = decode(wav)
    n = int(round(target*SR))
    y = np.pad(y, (0, max(0, n-len(y))))[:n]
    # gentle normalise to -3 dBFS peak, then a small fade to avoid clicks
    pk = np.abs(y).max()
    if pk > 0: y = y * (0.708/pk)
    f = min(int(0.004*SR), n//8)
    y[:f] *= np.linspace(0,1,f); y[-f:] *= np.linspace(1,0,f)
    y.astype('<f4').tofile(f'build/vo/{key}.f32')
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',f'build/vo/{key}.f32',
                    '-c:a','pcm_s16le',f'assets/vo-fitted/{key}.wav'], check=True)
    print(f'{key:4s} raw {raw:5.2f}s -> {target:5.2f}s  atempo x{ratio:4.2f}  peak {pk:.2f}')
