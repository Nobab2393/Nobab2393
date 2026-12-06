"""Subtle, eased character-specific articulated acting."""
import math
POSE={'Tanvir':('point','open'),'Masud':('open','head'),'Roni':('head','open'),
      'Sakib':('chest','open'),'Jabbar':('present','point'),'Riya':('present','chest'),
      'Nantu':('present','open'),'Guest1':('open','open'),'Guest2':('open','open'),'Guest3':('open','open')}
def smooth(x):
 x=max(0.,min(1.,x));return x*x*(3-2*x)
def arms(name,t,speech,start,duration,gesture,walking):
 if walking:return None,None
 a,b=POSE.get(name,('present','open'))
 if speech and start<=t<start+duration:
  u=t-start;envelope=smooth(u/.25)*smooth((duration-u)/.30)
  cycle=.5-.5*math.cos(2*math.pi*max(0,u-.1)/2.5)
  return (a,envelope*(.3+.55*cycle)),(b,envelope*(.12+.43*(1-cycle)))
 if gesture:return (a,.18+.06*math.sin(t*1.5+len(name))),None
 return None,None
