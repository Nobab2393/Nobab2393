import json,struct,wave
from pathlib import Path
P=Path(__file__).parent;SR=24000;speed=1.35;gap=.12;cursor=1.5;timing={}
for i in range(1,38):
    path=P/'vo'/f'line-{i:02d}.wav'
    with wave.open(str(path),'rb') as w:
        ch=w.getnchannels();sr=w.getframerate();n=w.getnframes();raw=struct.unpack('<%dh'%(n*ch),w.readframes(n))
    if sr!=SR: raise ValueError(f'{path} sample rate {sr}; expected {SR}')
    mono=[max(abs(v) for v in raw[j:j+ch]) for j in range(0,len(raw),ch)]
    peak=max(mono) or 1;threshold=peak*.035;hop=240
    active=[]
    for j in range(0,len(mono),hop):
        if max(mono[j:j+hop],default=0)>threshold:active.append(j)
    if not active: raise ValueError(f'No speech detected in {path}')
    start=max(0,active[0]-int(.02*SR));end=min(n,active[-1]+hop+int(.05*SR))
    duration=(end-start)/SR/speed
    timing[str(i)]={'t0':round(cursor,4),'t1':round(cursor+duration,4),'source_start':start,'source_end':end,'speed':speed}
    cursor+=duration+gap
json_path=P/'vo-timing.json';json_path.write_text(json.dumps(timing,ensure_ascii=False,indent=2))
ts='export const VO_TIMING: Record<number, {t0:number;t1:number}> = '+json.dumps({int(k):{'t0':v['t0'],'t1':v['t1']} for k,v in timing.items()},ensure_ascii=False,indent=2)+';\n'
(P/'engine/vo-timing.ts').write_text(ts)
print('Schedule:',len(timing),'lines; final VO ends at',round(cursor-gap,2),'s; per-line playback',speed,'x')
