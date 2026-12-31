import numpy as np, struct, json, subprocess, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 44100

def readf32(p):
    b = open(p, 'rb').read()
    ch = struct.unpack('<H', b[22:24])[0]
    return np.frombuffer(b[44:], dtype='<f4').reshape(-1, ch).astype(np.float64)

mix = readf32('build/mix-raw.wav')
bed = readf32('build/bed-raw.wav')
n = min(len(mix), len(bed))
mix, bed = mix[:n], bed[:n]
voice = mix - bed

def db(v): return 20 * np.log10(max(v, 1e-9))
def rms(x): return np.sqrt((x ** 2).mean())

# active-speech envelope from the voice stem
mono = np.abs(voice.mean(1))
hop = 256
frames = len(mono) // hop
env = np.array([mono[i * hop:(i + 1) * hop].max() for i in range(frames)])
thr = 0.02
act = (env > thr).astype(float)
# attack 60 ms, release 350 ms
a_att = np.exp(-hop / (0.06 * SR)); a_rel = np.exp(-hop / (0.35 * SR))
sm = np.zeros(frames); prev = 0.0
for i in range(frames):
    target = act[i]
    prev = target + (prev - target) * (a_att if target > prev else a_rel)
    sm[i] = prev
duck = 1.0 - 0.55 * sm          # -5.2 dB under speech
def stretch(a, n):
    a = np.repeat(a, hop)[:n]
    return np.pad(a, (0, max(0, n - len(a))), mode='edge')
duck = stretch(duck, n)
actf = stretch(sm, n)

# loudness targets
v_rms = rms(voice[actf > 0.5]) if (actf > 0.5).any() else rms(voice)
b_rms = rms(bed)
gv = 10 ** ((-16.0 - db(v_rms)) / 20)
gb = 10 ** ((-22.0 - db(b_rms)) / 20)
print(f'voice stem rms {db(v_rms):.1f} dB -> gain {gv:.2f} ; bed rms {db(b_rms):.1f} dB -> gain {gb:.2f}')

out = voice * gv + bed * gb * duck[:, None]

# tail fade + limiter at -1 dBFS
fade = np.ones(n); fl = int(0.25 * SR)
fade[-fl:] = np.linspace(1, 0, fl); out *= fade[:, None]
CEIL = 10 ** (-1.0 / 20)
peak = np.abs(out).max()

def limit(x, ceil=CEIL, la=0.004, rel=0.12):
    from scipy.ndimage import minimum_filter1d
    pk = np.abs(x).max(1)
    need = np.minimum(1.0, ceil / np.maximum(pk, 1e-9))
    K = int(la * SR) | 1
    g = minimum_filter1d(need, size=K, mode='nearest')  # look-ahead: pull reduction forward
    # release smoothing (downward instant, upward slow)
    a = np.exp(-1.0 / (rel * SR))
    out = np.empty_like(g); prev = 1.0
    for i in range(len(g)):
        t = g[i]
        prev = t if t < prev else t + (prev - t) * a
        out[i] = prev
    return x * out[:, None]

if peak > CEIL:
    out = limit(out)
    print(f'limiter: {db(peak):.1f} -> {db(np.abs(out).max()):.1f} dBFS')

out.astype('<f4').tofile('build/mix-master-441.f32')

# resample to 48 kHz first, then limit (resampling adds inter-sample overshoot)
import imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', 'build/mix-master-441.f32',
                '-af', 'aresample=48000:resampler=soxr', '-f', 'f32le', '-ac', '2', '-ar', '48000', 'build/mix-master-48k.f32'], check=True)
SR48 = 48000
raw48 = np.fromfile('build/mix-master-48k.f32', dtype='<f4').astype(np.float64).reshape(-1, 2)
p48 = np.abs(raw48).max()
if p48 > CEIL:
    # sample-rate-local limiter (same stage logic, recomputed at 48 k)
    pk = np.abs(raw48).max(1)
    need = np.minimum(1.0, CEIL / np.maximum(pk, 1e-9))
    from scipy.ndimage import minimum_filter1d
    K = int(0.004 * SR48) | 1
    g48 = minimum_filter1d(need, size=K, mode='nearest')
    a48 = np.exp(-1.0 / (0.12 * SR48))
    env = np.empty_like(g48); prev = 1.0
    for i in range(len(g48)):
        t = g48[i]
        prev = t if t < prev else t + (prev - t) * a48
        env[i] = prev
    raw48 = raw48 * env[:, None]
    print(f'48k limiter: {db(p48):.1f} -> {db(np.abs(raw48).max()):.1f} dBFS')
n48 = len(raw48)
fade = np.ones(n48); fl = int(0.25 * SR48)
fade[-fl:] = np.linspace(1, 0, fl); raw48 *= fade[:, None]
raw48.astype('<f4').tofile('build/mix-master.f32')
with open('assets/mix-48k.f32', 'wb') as fh:
    fh.write(raw48.astype('<f4').tobytes())
json.dump({'dur': n48 / SR48, 'voice_rms': float(db(rms(voice))), 'gv': float(gv), 'gb': float(gb),
           'peak': float(db(np.abs(raw48).max()))}, open('build/mix.json', 'w'), indent=1)
np.save('build/duck.npy', duck[:n])
print('master', round(n48 / SR48, 3), 's', f'peak {db(np.abs(raw48).max()):.2f} dB  rms {db(rms(raw48)):.2f} dB')
