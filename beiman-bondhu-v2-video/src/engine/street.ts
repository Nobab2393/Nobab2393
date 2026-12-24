import { Cam, LOOK_STREET, bird, cloud, screenSpace, setCam, wrapX } from "./common";
import { Ctx, H, W, TAU, clamp, fract, lerp, mix, rnd, rgba, fillC, fillE, fillR, line, poly } from "./util";
import { cel, capsule } from "./cel";

export interface StreetEnv { doorAngle: number; wind: number; alarmT: number; camX: number }

export function drawStreetBack(c: Ctx, S: number, cam: Cam, t: number, env: StreetEnv) {
  const L = LOOK_STREET;
  // warm late-afternoon Dhaka sky
  screenSpace(c,S);
  const bands = ["#332052","#57306a","#8a416c","#c65c62","#ed855e","#ffb36a","#ffd392"];
  bands.forEach((col,i)=>{ fillR(c,0,i*170,W,172,col); });
  fillC(c,850,380,120,"#ffe7ad");
  fillC(c,850,380,170,rgba("#ffe7ad",0.16));
  for (let i=0;i<5;i++) cloud(c,((i*330+t*(6+i))%(W+500))-220,240+i*105,0.75+(i%2)*0.25,"#ffc0a0","#a65378");
  for (let i=0;i<3;i++) bird(c,220+i*300+Math.sin(t+i)*30,330+i*70,0.8,t*2+i*2,"#2a1730");

  // distant skyline, slow parallax
  setCam(c,S,cam,0.16);
  const x0 = cam.x*0.16-1100, x1 = cam.x*0.16+1100;
  for (let x=Math.floor(x0/230)*230;x<x1;x+=230) {
    const h=260+rnd(x)*300;
    fillR(c,x,-h-520,190,h,"#5a3b67");
    fillR(c,x+20,-h-560,150,50,"#4a315d");
    for (let yy=-h-490;yy<-540;yy+=58) for (let xx=x+22;xx<x+160;xx+=48) fillR(c,xx,yy,24,30,rgba("#ffd68a",0.35+0.2*Math.sin(t+xx)));
  }

  // mid-ground old buildings and hanging cables
  setCam(c,S,cam,0.48);
  const mx0=cam.x*0.48-1200, mx1=cam.x*0.48+1200;
  fillR(c,mx0,-720,mx1-mx0,720,"#7a4a62");
  for (let x=Math.floor(mx0/360)*360;x<mx1;x+=360) {
    const col=["#a55d62","#b96c62","#8b526b","#c17b68"][Math.abs(x/360)%4|0];
    fillR(c,x,-690,330,690,col);
    fillR(c,x-10,-710,350,34,"#493047");
    for (let yy=-620;yy<-80;yy+=115) {
      for (let xx=x+30;xx<x+280;xx+=90) {
        fillR(c,xx-8,yy-10,70,86,"#3b2b45");
        fillR(c,xx,yy,54,66,rgba("#ffd89a",0.55));
        line(c,xx+27,yy,xx+27,yy+66,"#4b3346",5);
      }
    }
  }
  c.strokeStyle="#24182d";c.lineWidth=6;
  for (let k=0;k<3;k++) {
    c.beginPath();c.moveTo(mx0,-800+k*35);
    for(let x=mx0;x<=mx1;x+=80)c.lineTo(x,-800+k*35+Math.sin(x*0.006+k)*36);
    c.stroke();
  }
  for (const bx of [-520,180,760]) {
    const by=-765+Math.sin(bx)*18;
    bird(c,bx,by,0.75,t*2.2+bx,"#1a1022");
  }

  // action-layer shopfronts and pavement
  setCam(c,S,cam,1);
  const ax0=cam.x-1300, ax1=cam.x+1300;
  fillR(c,ax0,-570,ax1-ax0,570,"#8e5960");
  // brick courses
  for (let y=-540;y<0;y+=48) {
    line(c,ax0,y,ax1,y,rgba("#4a263d",0.36),3);
    for (let x=Math.floor(ax0/120)*120+(y%96?60:0);x<ax1;x+=120) line(c,x,y,x,y+48,rgba("#4a263d",0.28),2);
  }
  // tea stall, shutter, signs, door
  cel(c,L,(p)=>{p.beginPath();p.moveTo(-720,0);p.lineTo(-720,-430);p.lineTo(-250,-430);p.lineTo(-250,0);p.closePath();},"#b46a58",430,{ink:7});
  fillR(c,-690,-390,410,18,"#342238");
  for (let x=-680;x<-300;x+=34) fillR(c,x,-370,24,270,"#4a5260");
  for (let y=-350;y<-110;y+=26) line(c,-690,y,-280,y,"#282836",4);
  cel(c,L,(p)=>{p.beginPath();p.moveTo(-680,-455);p.lineTo(-300,-455);p.lineTo(-270,-560);p.lineTo(-710,-560);p.closePath();},"#f0d08a",100,{ink:6});
  c.save();c.translate(-490,-508);c.rotate(-0.03);c.textAlign="center";c.textBaseline="middle";c.font='900 68px "Baloo Da 2","Noto Sans Bengali",sans-serif';c.fillStyle="#8f1d22";c.fillText("চা + সিঙাড়া",0,0);c.restore();
  // open doorway camera-right
  cel(c,L,(p)=>{p.beginPath();p.rect(170,-390,250,390);},"#2a1a2c",390,{ink:8});
  c.save();c.translate(180,-390);c.transform(1,0,0,1,0,0);c.rotate(-env.doorAngle*0.7);
  cel(c,L,(p)=>{p.beginPath();p.rect(0,0,235,390);},"#5c3540",390,{ink:6});
  fillC(c,195,195,10,"#ffd36a");c.restore();
  // neon sign and alarm lamp
  const alarm=clamp(1-Math.abs(t-env.alarmT)*2);
  fillC(c,445,-440,18+alarm*8,rgba("#ff3020",0.45+alarm*0.5));
  cel(c,L,(p)=>{p.beginPath();p.moveTo(500,-520);p.lineTo(900,-520);p.lineTo(900,-320);p.lineTo(500,-320);p.closePath();},"#21152f",200,{ink:8});
  c.save();c.translate(700,-420);c.textAlign="center";c.textBaseline="middle";c.font='900 86px "Baloo Da 2","Noto Sans Bengali",sans-serif';c.fillStyle=alarm>0.2?"#ff4b3a":"#ff7a4a";c.fillText("বিল?",0,0);c.restore();
  // street lamp
  cel(c,L,capsule(950,0,950,-740,28,22),"#343244",740,{ink:5});
  cel(c,L,capsule(950,-720,820,-720,20,20),"#343244",130,{ink:5});
  cel(c,L,(p)=>{p.beginPath();p.ellipse(810,-700,58,32,0,0,TAU);},"#ffe8a8",70,{ink:5});
  fillE(c,810,-680,130,80,rgba("#ffd68a",0.12));
  // pavement and road
  fillR(c,ax0,0,ax1-ax0,80,"#c69a79");
  fillR(c,ax0,80,ax1-ax0,380,"#4a414c");
  for(let x=Math.floor(ax0/180)*180;x<ax1;x+=180) line(c,x,0,x,80,rgba("#6b4050",0.6),4);
  line(c,ax0,80,ax1,80,"#2a2030",8);
  for(let x=Math.floor(ax0/300)*300;x<ax1;x+=300) fillR(c,x+40,250,150,12,"#e8d6aa");
  // small street dog watching the roast
  const dx=wrapX(1120,cam.x,2500), wag=Math.sin(t*10)*0.3;
  c.save();c.translate(dx,-40);c.scale(-1,1);
  fillE(c,0,0,78,38,"#8a5a3a");fillC(c,60,-35,34,"#8a5a3a");
  fillE(c,75,-30,28,15,"#6a402c");fillC(c,68,-44,5,"#111");
  poly(c,[[46,-62],[58,-100],[74,-60]],"#6a402c");
  c.save();c.translate(-72,-15);c.rotate(wag);c.strokeStyle="#6a402c";c.lineWidth=14;c.lineCap="round";c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-40,-40,-55,-10);c.stroke();c.restore();
  c.restore();
  void H; void lerp; void clamp; void fract;
}

export function drawStreetFront(c: Ctx, S: number, cam: Cam, t: number, env: StreetEnv) {
  setCam(c,S,cam,1.25);
  // passing traffic streaks and dust, all wind-driven toward +x
  for (let k=0;k<10;k++) {
    const x=wrapX(k*310+t*(170+k*13)*env.wind,cam.x*1.25,2800);
    const y=-20-(k%4)*20;
    line(c,x,y,x-120-(k%3)*40,y-4,rgba("#ffd9ad",0.24),4+(k%3));
  }
  // foreground signboard on a pole
  setCam(c,S,cam,1.45);
  const sx=wrapX(-760,cam.x*1.45,2600);
  cel(c,LOOK_STREET,capsule(sx,0,sx,-310,18,18),"#3a2c35",310,{ink:4});
  cel(c,LOOK_STREET,(p)=>{p.beginPath();p.rect(sx-170,-400,340,110);},"#e9d0a0",120,{ink:6});
  c.save();c.translate(sx,-345);c.textAlign="center";c.textBaseline="middle";c.font='900 46px "Baloo Da 2","Noto Sans Bengali",sans-serif';c.fillStyle="#8f1d22";c.fillText("বিল আগে!",0,0);c.restore();
}