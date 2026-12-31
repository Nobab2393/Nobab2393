# fit the two censored words into their beep windows (voice 45)
import subprocess, numpy as np, imageio_ffmpeg, json
FF = imageio_ffmpeg.get_ffmpeg_exe(); SR = 44100
JOBS = [  # key, source mp3, sl, sr (source seconds of the word), target dur
    ('bx1', 'assets/vo/bx1.mp3', 0.00, None, 0.67),
    ('bx2', 'assets/vo/bx2.mp3', 1.24, 2.06, 0.54),
]
def dec(p):
    raw = subprocess.run([FF,'-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,dtype='<f4').astype(np.float64).copy()
meta = json.load(open('src/voice-meta.json'))
for key, src, sl, sr_, target in JOBS:
    x = dec(src)
    seg = x[int(sl*SR): (int(sr_*SR) if sr_ else len(x))]
    a = np.abs(seg); idx = np.where(a > 1e-3*a.max())[0]
    seg = seg[max(0, idx[0]-int(0.01*SR)): idx[-1]+int(0.02*SR)]
    rawdur = len(seg)/SR
    ratio = rawdur/target
    stages, r = [], ratio
    while r > 2.0: stages.append(2.0); r /= 2.0
    while r < 0.5: stages.append(0.5); r /= 0.5
    stages.append(r)
    chain = ','.join(f'atempo={s:.6f}' for s in stages)
    seg.astype('<f4').tofile(f'/tmp/{key}-in.f32')
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',f'/tmp/{key}-in.f32',
                    '-af', f'{chain},apad,atrim=0:{target}', f'/tmp/{key}-out.wav'], check=True)
    y = dec(f'/tmp/{key}-out.wav')[:int(round(target*SR))]
    y = np.pad(y, (0, max(0, int(round(target*SR))-len(y))))
    pk = np.abs(y).max()
    if pk > 0: y = y * (0.78/pk)
    f = min(int(0.004*SR), len(y)//8)
    y[:f] *= np.linspace(0,1,f); y[-f:] *= np.linspace(1,0,f)
    y.astype('<f4').tofile(f'build/vo/{key}.f32')
    subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i',f'build/vo/{key}.f32',
                    '-c:a','pcm_s16le',f'assets/vo-fitted/{key}.wav'], check=True)
    meta[key] = {'dur': round(target, 3), 'tone': 'savage'}
    print(f'{key}: {rawdur:.2f}s -> {target:.2f}s  atempo x{ratio:.2f}')
json.dump(meta, open('src/voice-meta.json','w'), indent=1, ensure_ascii=False)
