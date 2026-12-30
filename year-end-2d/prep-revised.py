from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg,math
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
ranges=[(1.25,5.95),(6.55,16.55),(18.1,24.75),(26,29.2)];off=0;prev=0;new=0;anchors=[[0,0]];voices=[]
for i,(a,b) in enumerate(ranges,1):
 new+=a-prev;anchors.append([a,new]);name='g03-revised' if i==3 else f'g{i:02}';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(P/'audio'/f'{name}.mp3'),'-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',x);voices.append(dict(id=name,start=new,rate=1.25,duration=len(x)/sr));dur=max(b-a,len(x)/sr+.15);new+=dur;anchors.append([b,new]);prev=b
new+=30.6-prev;anchors.append([30.6,new]);new=math.ceil(new*60)/60
(P/'work/voices-revised.json').write_text(json.dumps(voices,indent=2));(P/'work/timeline-revised.json').write_text(json.dumps(dict(anchors=anchors,duration=new),indent=2));print('duration',new,'voices',voices)
