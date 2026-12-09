import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {rooms} from './layout.js';

const tau=Math.PI*2;
const {x,y}=rooms.lake;
const ringY=.62;
const runeLines=[
  [[-4,3],[0,-4],[4,3],[0,1],[-4,3]],
  [[-4,-2],[4,-2],[1,4],[-1,4],[-4,-2]],
  [[-3,4],[2,4],[2,-3],[-2,-3],[-2,1],[4,1]]
];
const ramp=(age,start,end)=>{
  const t=clamp((age-start)/(end-start),0,1);
  return t*t*(3-2*t);
};

function stroke(g,color,width,points,closed=false) {
  g.beginPath();
  for(const [px,py] of points) g.lineTo(px,py);
  if(closed) g.closePath();
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function orbit(g,rx,ry,cy,color,width,start=0,end=tau) {
  g.beginPath();
  g.ellipse(0,cy,rx,ry,0,start,end);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function drawSeal(g,angle) {
  orbit(g,102,102*ringY,0,'#6adfff',1.5);
  orbit(g,96,96*ringY,0,'#c6f4ff',1);
  orbit(g,70,70*ringY,0,'#8acce9',1.4);
  orbit(g,66,66*ringY,0,'#6d9ada',1);
  for(let i=0;i<12;i++) {
    const a=i*tau/12, cos=Math.cos(a), sin=Math.sin(a);
    const px=cos*83, py=sin*83*ringY;
    const bright=.55+.45*Math.cos(2*(a-angle));
    g.save();
    g.translate(Math.round(px),Math.round(py));
    g.globalAlpha*=.65+.35*bright;
    stroke(g,bright>.9?'#f1faff':'#a3dcef',1.5,runeLines[i%runeLines.length]);
    g.restore();
    if(i%3!==0) continue;
    polygon(g,'#b5cafc',[[99*cos,99*sin*ringY],[px-4*sin,py+3*cos],
      [71*cos,71*sin*ringY],[px+4*sin,py-3*cos]]);
  }
  for(const offset of [0,Math.PI/4]) {
    const corners=Array.from({length:4},(_,i)=>{
      const a=angle*.22+offset+i*Math.PI/2;
      return [Math.cos(a)*59,Math.sin(a)*59*ringY];
    });
    stroke(g,offset?'#81bce8':'#bbdcff',1.3,corners,true);
  }
}

function paintPortalHalo() {
  const art=canvas(220,220), g=art.getContext('2d');
  const light=g.createRadialGradient(110,110,8,110,110,110);
  light.addColorStop(0,'#92e5f68a');
  light.addColorStop(.44,'#619cfa59');
  light.addColorStop(.72,'#8d91f92d');
  light.addColorStop(1,'#678ff800');
  g.fillStyle=light;
  g.fillRect(0,0,art.width,art.height);
  return art;
}

const arcCount=72;
function riftRim(time) {
  return Array.from({length:arcCount},(_,i)=>{
    const a=i*tau/arcCount;
    const roughness=1+.022*Math.sin(a*11+time*2)+.036*Math.sin(a*4-time*1.3);
    return [Math.cos(a)*58*roughness,Math.sin(a)*95*roughness];
  });
}

function drawVortex(g,time,edge) {
  polygon(g,'#172c4c',edge);
  g.save();
  g.clip();
  ellipse(g,'#111d42',0,-1,43,74);
  ellipse(g,'#0a112e',-3,-1,24,41);

  // Starting at the rim, each ribbon spirals into the same dark point.
  for(let i=0;i<5;i++) {
    const arm=i*tau/5+time*.95;
    const points=Array.from({length:30},(_,j)=>{
      const t=j/29, a=arm+t*6.2;
      const r=(1-t)**1.56;
      return [Math.cos(a)*57*r,Math.sin(a)*94*r];
    });
    stroke(g,i%2?'#798bdf5a':'#4cb4d979',5,points);
    stroke(g,i%2?'#9ba9ea':'#73def3',1.4,points.slice(0,19));
  }
  g.restore();

  stroke(g,'#439be28f',9,edge,true);
  stroke(g,'#9ec4ff',3.5,edge,true);
  for(let i=0;i<arcCount;i++) {
    const shimmer=Math.cos(i*tau/arcCount*2-time*2.15);
    if(shimmer<-.38) continue;
    stroke(g,shimmer>.72?'#effeff':'#a4f7ff',shimmer>.72?2.6:1.4,[edge[i],edge[(i+1)%arcCount]]);
  }
}

export function createVictoryPortal() {
  const halo=paintPortalHalo(), random=randomFrom(743154);
  const motes=Array.from({length:25},(_,i)=>({
    angle:random()*tau,phase:random(),speed:.23+random()*.31,rad:65+random()*36,size:i%5===0?3:2
  }));

  function drawFloor(g,time,age) {
    if(age<0) return;
    const waking=ramp(age,0,.78), angle=time*1.25;
    g.save();
    g.translate(x,y);
    g.globalAlpha=waking*.79;
    g.drawImage(halo,-137,-76,274,152);
    drawSeal(g,angle);
    for(let i=0;i<3;i++) {
      const wave=(time*.43+i/3)%1;
      g.globalAlpha=waking*.54*Math.sin(wave*Math.PI);
      orbit(g,30+79*wave,(30+79*wave)*ringY,0,'#92e4ff',2,angle+i,angle+i+Math.PI);
    }
    g.restore();
  }

  function drawPortal(g,time,age) {
    const open=ramp(age,.36,1.72);
    if(open<=0) return;
    g.save();
    g.translate(x,y);
    g.globalAlpha=open*.69;
    g.drawImage(halo,-127,-238,254,258);
    g.drawImage(halo,-98,-166,196,183);
    for(let i=0;i<3;i++) {
      const phase=(time*.38+i/3)%1;
      g.globalAlpha=open*Math.sin(phase*Math.PI)*.53;
      orbit(g,70-26*phase,20-7*phase,-phase*137,'#9ee6fa',1.6,Math.PI,tau);
    }

    g.save();
    g.scale(.12+.88*open,open);
    g.translate(0,-103);
    g.globalAlpha=open;
    drawVortex(g,time,riftRim(time));
    g.restore();

    for(const {angle,phase,speed,rad,size} of motes) {
      const v=(time*speed+phase)%1;
      const a=angle+v*5.4;
      const radius=rad*(1-v*.5);
      g.globalAlpha=Math.sin(v*Math.PI)*open*.9;
      pixel(g,Math.cos(a)*radius,-(v*176+5)*open+Math.sin(a)*19,size,1+size/2,
        size===3?'#e3fbff':'#9edbfa');
    }
    for(let i=0;i<3;i++) {
      const phase=(time*.38+i/3)%1;
      g.globalAlpha=open*Math.sin(phase*Math.PI)*.52;
      orbit(g,70-26*phase,20-7*phase,-phase*137,'#c6eafe',1.2,0,Math.PI*.88);
    }
    g.restore();
  }

  return {drawFloor,drawPortal};
}
