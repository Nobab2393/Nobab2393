from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
spans={'hook':(.45,4.95),'pain':(5.2,10.85),'plan':(11.1,18.9),'board':(19.1,23.9),'cta':(24.1,29.9)};data=[];anchors=[[0,0]];offset=0
for name,(a,b) in spans.items():
 x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(P/'audio'/f'{name}.mp3'),'-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}-125.npy',x);start=a+offset;end=start+max(b-a,len(x)/sr+.15);anchors.extend([[a,start],[b,end]]);data.append({'id':name,'start':start,'duration':len(x)/sr,'rate':1.25});offset=end-b
anchors.append([30,30+offset]);dur=np.ceil((30+offset)*60)/60;(P/'work/plan-125.json').write_text(json.dumps({'voices':data,'anchors':anchors,'duration':dur},indent=2));print('duration',dur,'voices',data)
