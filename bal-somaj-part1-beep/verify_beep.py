"""Check rendered beep intervals and masked source captions.

This cannot detect unknown uncensored words outside the planned intervals and
cannot replace a human listening review or certify platform compliance.
"""
import subprocess
import re
from pathlib import Path
import numpy as np
import imageio_ffmpeg
import render_beep as edit

forbidden = ('মাদারচোদ', 'গান্ডু', 'চুতিয়া', 'শালা')
for _, _, caption, _ in edit.r.SUB:
    assert not any(word in caption for word in forbidden), caption
    assert not re.search(r'(?<![\u0980-\u09ff])বাল(?![\u0980-\u09ff])', caption), caption

path = Path(__file__).resolve().parent.parent / 'bal-somaj-2009-part1-beep-1080x1920.mp4'
result = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-i', str(path),
                         '-vn', '-ac', '1', '-ar', str(edit.SR), '-f', 's16le', 'pipe:1'],
                        stdout=subprocess.PIPE, check=True)
audio = np.frombuffer(result.stdout, dtype='<i2').astype(np.float64) / 32768
for start, end in edit.BLEEPS:
    segment = audio[edit.sample(start+.04):edit.sample(end-.04)]
    t = np.arange(len(segment)) / edit.SR
    basis = np.column_stack([np.sin(2*np.pi*1000*t), np.cos(2*np.pi*1000*t)])
    fit = basis @ np.linalg.lstsq(basis, segment, rcond=None)[0]
    residual = np.mean((segment-fit)**2) / max(np.mean(segment**2),1e-20)
    print(f'{start:.3f}–{end:.3f}s: 1 kHz tone, residual ratio {residual:.5f}')
    assert residual < .02, 'Planned beep window contains unexpected audio'
print('Masked captions and planned beep-window checks passed; playback review still needed.')
