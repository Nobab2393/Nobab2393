from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg,math
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000;sc=json.loads((P/'work/scenario.json').read_text());out=[];anchors=[[0,0]];prev=0;now=0
for i,l in enumerate(sc['lines']):
 a,b=l['s0'],l['s1'];now+=a-prev;anchors.append([a,now]);name=f'e{i:02}';f=P/'audio'/f'{name}.mp3';y=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}-125.npy',y);out.append(dict(id=name+'-125',start=now,duration=len(y)/sr,rate=1.25));now+=max(b-a,len(y)/sr+.1);anchors.append([b,now]);prev=b
now+=sc['duration']-prev;anchors.append([sc['duration'],now]);duration=math.ceil(now*60)/60
(P/'work/voices-125.json').write_text(json.dumps(out,indent=2));(P/'work/timeline-125.json').write_text(json.dumps(dict(duration=duration,anchors=anchors),indent=2));print('Revised duration:',duration,'seconds')
