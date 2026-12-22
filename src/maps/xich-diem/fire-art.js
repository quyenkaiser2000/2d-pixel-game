import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createFlameStamp} from '../../effects/flame-stamp.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {sin,cos,PI}=Math;
// One timeline (ms) drives both braziers, the curtain and the shock wave.
export const sealTiming={extinguish:435,release:325,duration:1540};
const hue=['#991535','#e32b21','#ff5721','#ff9326','#ffd659','#fff3ac','#fffde0'];
const halo=smallSprite(128,64,64,g=>{
  wash(g,0,0,64,64,'#fc381989');
  wash(g,0,0,34,34,'#fb7d2bb2');
  wash(g,0,0,15,15,'#ffac4792');
},{density:1});

export function shine(g,x,y,w,h,power){
  if(!graphics.light || !power)return;
  g.save();g.translate(x,y);g.scale(w/64,h/64);
  g.globalAlpha*=power;g.globalCompositeOperation='lighter';
  halo(g,0,0);g.restore();
}

// Twist two torn tongues around a white core. Each layer travels upward at
// a different speed. Integer frequencies close the three-second cycle.
const cells=[];
let stamp;
function flameCell(time){
  const k=Math.floor(time*36)%108;
  if(cells[k])return cells[k];
  const image=canvas(72,64),ctx=image.getContext('2d');
  stamp??=createFlameStamp(72,64,36,60);
  const a=k*TAU/108;
  function strip(x,y,r,c){
    const u=Math.round(x-r);
    stamp.span(u,-y,Math.max(1,Math.round(x+r)-u),hue[c]);
  }
  for(const side of [-1,1,0]){
    const phase=side*2.1;
    const h=side?23+5*sin(6*a+phase)+3*cos(11*a+phase):37+4*sin(5*a)+3*cos(9*a)+2*cos(13*a);
    for(let y=0;y<h;y++){
      const f=y/h,flow=5*a-y*.22+phase;
      const drift=f*(4*sin(flow)+2.3*sin(7*a-y*.31)+1.8*sin(10*a-.44*y));
      const x=drift+(side?side*(9+4*sin(4.3*f)+2*f*cos(flow)):0);
      const r=(side?5:9)*(1+.15*sin(8*a-f*12)+.15*cos(6*a+f*6))*(1-f)**.76;
      strip(x,y,r+1,1);
      strip(x,y,r,2);
      if(f<.93)strip(x,y,r*.73,3);
      if(f<.79)strip(x+r*.14*sin(flow),y,r*.47,4);
      if(f<.62&&!side)strip(x,y,r*.27,5);
      if(f<.37)strip(x,y,r*.18,6);
    }
  }
  ctx.translate(36,60);
  stamp.draw(ctx);
  cells[k]=image;
  return image;
}

const random=randomFrom(7723);
const sparks=Array.from({length:24},(_,i)=>({
  origin:random()*22-11,dx:(i%2?1:-1)*(3+random()*19),rise:32+random()*50,
  phase:random(),speed:.49+random()*.91
}));
export function cinders(g,x,y,t,scale,reduced){
  if(reduced||!graphics.particles)return;
  g.save();g.translate(x,y);g.scale(scale,scale);
  const power=g.globalAlpha;
  for(let i=0;i<sparks.length*graphics.particles/100;i++){
    const {origin,dx,rise,phase,speed}=sparks[i],f=(phase+t*speed)%1;
    const u=origin+dx*f*(2-f)+sin(f*7+phase*9)*f*6,v=-rise*f*(1.58-.58*f);
    g.globalAlpha=power*sin(f*PI);
    g.fillStyle=hue[f<.3?5:f<.64?4:3];
    g.fillRect(Math.round(u),Math.round(v),1.4,1+2*(1-f));
  }
  g.restore();
}

const puff=smallSprite(72,36,36,g=>wash(g,0,0,36,36,'#88616c91'),{density:1});
export function smoke(g,x,y,t,scale,reduced){
  if(reduced||!graphics.mist)return;
  const power=g.globalAlpha;
  for(let i=0;i<7;i++){
    const f=(t*.45+i/7)%1,r=scale*(.23+.7*f);
    g.save();g.translate(x+scale*(12*sin(t*1.3-5*f)+f*24),y-scale*f*93);
    g.scale(r,r*.91);g.globalAlpha=power*.42*sin(f*PI);puff(g,0,0);g.restore();
  }
}
export function fire(g,x,y,t,scale,reduced){
  const pulse=.88+.07*sin(t*11)+.05*cos(t*16);
  shine(g,x,y-scale*13,68*scale,79*scale,.78*pulse);
  g.drawImage(flameCell(t),x-36*scale,y-60*scale,72*scale,64*scale);
  cinders(g,x,y-3,t,scale,reduced);
}

// Cast surfaces have one long highlight on the left, with the strongest
// reflected fire on the inside of the bowl. The front lip is a separate pass.
function casting(g,y,h,top,base,metal){
  const polished=metal?['#43202a','#b96b37','#ffda87','#ae5726','#4c2330','#924b32']:
    ['#170f1c','#433240','#826365','#503541','#23182b','#4b3034'];
  const r=Math.max(base,top),fill=g.createLinearGradient(-r,0,r,0);
  for(const [i,f] of [0,.17,.26,.48,.83,1].entries())fill.addColorStop(f,polished[i]);
  ellipse(g,'#170f1d',0,y+h,base+1,base*.34+1);
  ellipse(g,fill,0,y+h,base,base*.34);
  polygon(g,fill,[[-top,y],[-base,y+h],[base,y+h],[top,y]]);
  ellipse(g,metal?'#cf8245':'#73515a',0,y,top,.34*top);
  arc(g,0,y,top,.34*top,0,PI,metal?'#ffd679':'#b58a79',.85);
  arc(g,0,y+h,base,base*.34,0,PI,'#1a101d',1);
}
const stand=smallSprite(104,70,26,g=>{
  wash(g,3,2,46,18,'#100916de');
  ellipse(g,'#140d1bd1',0,1,24,8);
  for(const [y,h,a,b,m] of [[-6,6,20,23],[-9,3,19,19,1],[-13,5,13,18],[-25,13,10,12],
      [-27,4,13,11,1],[-35,8,19,11],[-39,5,21,18,1]])casting(g,y,h,a,b,m);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    for(let k=0;k<3;k++){
      const x=6+k*5;
      const socket=[[x-3,-7],[x,-10-k],[x+2,-7],[x,-3]];
      polygon(g,'#201322',socket);outline(g,socket,'#a76339',.87);
    }
    const handle=[[12,-29],[22,-33],[29,-44],[28,-51],[23,-55],[19,-47],[22,-43],
      [25,-46],[22,-49],[24,-51],[26,-47],[25,-42],[19,-37],[13,-37]];
    polygon(g,'#693136',handle);outline(g,handle,'#1a101f',2.2);
    outline(g,handle.slice(0,7),'#f9bf68',1.4,false);
    outline(g,handle.slice(8),'#b3663b',1.6,false);
    outline(g,[[7,-11],[5,-17],[6,-21],[7,-19]],'#d19249',1.2,false);
    g.restore();
  }
  diamond(g,0,-14,5.5,8,'#211424');diamond(g,0,-14,4,6,'#c47e46');
  diamond(g,0,-14,3,5,'#291625');
  ellipse(g,'#261322',0,-39,18,5.9);
  for(let j=-6;j<=6;j++){
    const y=-39-1.72*sin(j*7);
    ellipse(g,'#100d16',2.3*j,y,2.6,1.8);
    ellipse(g,'#604044',2.3*j,y-.85,2,1);
  }
},{density:3});
const rim=smallSprite(56,50,3,g=>{
  for(const [y,w,c,n] of [[-38,20,'#27111e',4],[-38,20,'#a55c35',3],[-39,20,'#ffdb81',1]])
    arc(g,0,y,w,6.5,0,PI,c,n);
  for(let i=-3;i<=3;i++){
    const x=5.7*i,y=-32+.4*(-i*i);
    const petal=[[x,y+3],[x-3,y-.6],[x-2,y-5],[x,y-7],[x+3,y-2]];
    polygon(g,'#842f20',petal);outline(g,petal,'#311822',1.8);
    outline(g,petal.slice(1),'#eaa657',1,false);
    diamond(g,x,y-1,1,2.4,'#ffc951');
  }
},{density:3});

export function drawBrazier(g,t,reduced,age){
  stand(g,0,0);
  const power=Math.max(0,1-age/sealTiming.extinguish);
  if(power>0){
    g.save();g.globalAlpha*=power;
    shine(g,0,4,75,23,.54);
    diamond(g,0,-14,2.4,4,'#ffac43');
    ellipse(g,'#f54a18',0,-39,15,4);
    ellipse(g,'#ffbe30',0,-39,11,2);
    for(let i=-4;i<=4;i++){
      const a=t*6+i*3.7;
      ellipse(g,i%2?'#932025':'#491526',i*3.3,-38+sin(i*11)*1.9,2.3,1.35);
      ellipse(g,'#ff9536',i*3.3,-39+sin(i*11)*1.9,1.4+.52*sin(a),.61);
    }
    smoke(g,0,-64,t,.7,reduced);
    fire(g,0,-38,t,.4+.62*power,reduced);
    g.restore();
  }
  rim(g,0,0);
  if(age>0&&age<sealTiming.duration&&!reduced){
    g.save();g.globalAlpha*=sin(age/sealTiming.duration*PI);
    smoke(g,0,-39,t,.53,reduced);g.restore();
  }
}
