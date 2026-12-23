import {canvas,clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {field} from '../tong-mon/terrain-field.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fracture} from './thunderstroke.js';

const {sin,cos,exp}=Math;
const unit=x=>clamp(x,0,1);
const smooth=x=>{const v=unit(x);return v*v*(3-2*v);};
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// Bend a turbulent cloud field into the updraft. Inward-facing slopes
// see light from the eye, while the outward faces sit in each other's shadow.
// Both cloud decks are baked once, independently of camera resolution.
function billows(n,seed){
  const image=canvas(n,n),g=image.getContext('2d'),tex=g.createImageData(n,n);
  const h=new Float32Array(n*n),half=n/2;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i-half)/half,y=(j-half)/half,r=Math.sqrt(x*x+y*y);
    if(r>=1)continue;
    const twist=3.3*Math.log(r+.16),a=cos(twist),b=sin(twist);
    const u=(x*a-y*b)*6,v=(x*b+y*a)*6;
    const p=u+(field(1.6*v,1.6*u,seed)-.5)*.42;
    const q=v+(field(1.4*u,-1.4*v,seed+1)-.5)*.48;
    const swell=field(p,q,seed+2)*.54+field(p*2.3,q*2.3,seed+3)*.25+
      field(p*5,q*5,seed+4)*.14+field(p*11,q*11,seed+5)*.07;
    h[j*n+i]=swell+.14*exp(-((r-.34)**2)*19)-.54*exp(-r*r*62);
  }
  for(let j=2;j<n-2;j++)for(let i=2;i<n-2;i++){
    const x=i-half,y=j-half,d=Math.sqrt(x*x+y*y),r=d/half,k=j*n+i,l=h[k];
    if(r>=.99||l<.32)continue;
    const normal=(x*(h[k+1]-h[k-1])+y*(h[k+n]-h[k-n]))/(d+1);
    const step=Math.round(x*7/(d+1))+n*Math.round(y*7/(d+1));
    const lit=unit((l-h[k-step])*2.5+normal*1.8);
    const silver=unit(normal*6)*(1-r);
    const light=.14+unit((l-.49)*2)*.15+lit*(1.15-r)*.65;
    const v=4*k,p=tex.data;
    p[v]=15+light*113+silver*53;
    p[v+1]=18+light*132+silver*64;
    p[v+2]=44+light*194+silver*94;
    p[v+3]=255*smooth((1-r)*3.7)*smooth((l-.32)*3.65);
  }
  g.putImageData(tex,0,0);
  return image;
}
let ceiling,wisps;
function roll(g,image,r,pitch,turn,x,y,opacity){
  g.save();g.globalAlpha*=opacity;
  g.translate(x,y);g.scale(1,pitch);g.rotate(turn);
  g.drawImage(image,-r,-r,r*2,r*2);g.restore();
}

// Distant broken basalt flanking the pass. Each rib follows the same
// chipped shoulder as its neighbour. Depth haze dissolves the lower ends.
function ridge(g,rng,x,y,w,h){
  const count=8+Math.floor(w*.14),lean=(rng()-.5)*w;
  let prev;
  for(let j=0;j<=count;j++){
    const f=2*j/count-1,cap=x+lean+f*w*.38;
    const top=y-h+h*(Math.abs(f)*.21+.08*rng());
    const points=[[cap,top],[cap+f*w*.15,top+h*.12],[x+f*w*.79+lean*.5,y-h*(.33+rng()*.16)],
      [x+f*w,y-.11*h],[x+f*w*1.38,y]];
    if(prev){
      const lit=f<-.35?.78:f<.1?.52:f<.55?.32:.14;
      const glow=Math.floor(40*lit+19*rng());
      const p=points.concat(prev.slice().reverse());
      polygon(g,'#172344',p);
      polygon(g,'rgb('+(14+glow)+','+(19+glow)+','+(44+glow*1.3)+')',p);
      line(g,[prev[0],points[0]],'#91b0e1b8',1.9);
      line(g,points.slice(0,4),rng()<.45?'#9ca8d52e':'#0e13385e',1.3);
      if(rng()<.6)polygon(g,'#7588af51',[points[0],prev[0],prev[2]]);
    }
    prev=points;
  }
}

const mountains=smallSprite(2360,420,278,g=>{
  const rng=randomFrom(635);
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    for(let j=0;j<14;j++){
      const x=423+45*j;
      const h=(.65+.35*rng())*(378-236*Math.abs((x-770)/370));
      ridge(g,rng,x,213,44+rng()*49,h);
    }
    wash(g,703,62,442,196,'#8480cd70');
    for(let i=0;i<11;i++){
      const x=596+39*i;
      ridge(g,rng,x,259,41+rng()*52,141+235*rng());
    }
    g.restore();
  }
  g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,64,0,240);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
  g.fillStyle=fade;g.fillRect(-1180,-420,2360,698);
},{density:.75});

function splinter(g,x,y,w,h,rng){
  const left=[x-w,y],lip=[x-w*.13,y+w*.3],right=[x+w,y-w*.2];
  const end=[x+(rng()-.6)*w,y+h],side=[x+w*.63,y+h*.4];
  polygon(g,'#151935',[left,lip,right,side,end,[x-.73*w,y+h*.51]]);
  polygon(g,'#36436b',[left,lip,end,[x-.73*w,y+h*.51]]);
  polygon(g,'#6577a2',[left,[x+w*.1,y-w*.47],right,lip]);
  line(g,[left,lip,right],'#acbded',1.3);
  line(g,[lip,end],'#52668e',1);
}
const shards=Array.from({length:6},(_,i)=>smallSprite(128,48,112,g=>{
  const rng=randomFrom(9823+i);
  splinter(g,0,0,14+rng()*17,26+rng()*34,rng);
  for(let j=0;j<9;j++){
    const x=(j%2?1:-1)*(19+rng()*29),y=-11+rng()*66;
    splinter(g,x,y,1+rng()*5,4+rng()*8,rng);
  }
},{density:1}));

const flash=smallSprite(550,127,127,g=>{
  wash(g,0,0,272,126,'#5e58fd98');
  wash(g,0,0,125,53,'#aadfff83');
},{density:.7});
const forks=[];
function flicker(g,t,side,rage){
  const period=side>0?3.37:4.13,cycle=Math.floor(t/period);
  const seed=cycle+side*571,age=t-cycle*period;
  const response=exp(-age*7)+.52*exp(-Math.abs(age-.19)*26);
  if(response<.012)return;
  const index=side>0?1:0;
  let fork=forks[index];
  if(!fork||fork.seed!==seed){
    const rng=randomFrom(seed),x=side*(135+rng()*111),y=-35+rng()*75;
    const main=fracture(x,y,x+side*(235+rng()*232),y-36-rng()*45,seed,.14);
    const twigs=[];
    for(let i=5;i<main.length-3;i+=6+Math.floor(rng()*9)){
      const [u,v]=main[i];
      twigs.push(fracture(u,v,u+side*(30+rng()*96),v+(rng()-.59)*95,i+seed,.18));
    }
    fork=forks[index]={seed,main,twigs,x:x+side*96,y};
  }
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=response;
  flash(g,fork.x,fork.y);
  for(const p of fork.twigs)line(g,p,'#959cffa6',1.5);
  line(g,fork.main,rage>.5?'#fe90346e':'#6a57e872',10);
  line(g,fork.main,rage>.5?'#ffdc93df':'#becaffef',2.6);
  line(g,fork.main,'#fffffe',1);
  g.restore();
}

export function drawArenaSky(g,t,state,reduced){
  const {power,rage,focus,awakening,energy}=state;
  const wind=reduced||!graphics.sea?0:t;
  const charge=Math.max(energy[0],energy[1]);
  g.save();g.translate(0,-580);g.imageSmoothingEnabled=true;
  wash(g,0,-44,1248,431,'#0d1133fa');
  wash(g,0,52,1140,330,'#454985e6');
  const calm=1-power;
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha*=.55+.35*calm;
  wash(g,0,0,618,213,'#727ada');
  if(graphics.light)wash(g,0,0,243,76,calm>.5?'#ffe6b8':'#badfff');
  g.restore();
  ceiling??=billows(440,73);
  roll(g,ceiling,1150,.32,-wind*.036,0,-24+6*sin(wind*.21),.96-.42*calm);
  if(graphics.light&&power&&!reduced){
    g.save();g.globalAlpha*=power*(1-.68*focus);
    flicker(g,t+.72,-1,rage);flicker(g,t+2,1,rage);
    g.restore();
  }
  if(graphics.sea){
    wisps??=billows(290,31);
    roll(g,wisps,776,.31,-wind*.084,12*sin(wind*.31),11,.71-.43*calm);
  }
  if(graphics.light){
    g.save();g.globalCompositeOperation='lighter';
    const strength=.11+.25*charge+.32*awakening;
    g.globalAlpha*=(strength+.35*rage+.36*calm)*(1-.74*focus);
    wash(g,0,2,721,199,rage>.5||calm>.5?'#ffae52':'#8a73ef');
    wash(g,0,0,254,57,'#d6eeff');
    g.restore();
  }
  mountains(g,0,0);
  if(graphics.mist)roll(g,ceiling,1097,.103,.95-wind*.025,46*sin(wind*.16),148,.55);
  for(let j=0;j<shards.length;j++){
    const x=(j%2?1:-1)*(345+116*j);
    const scale=.39+.1*j;
    g.save();g.translate(x+6*sin(wind*.28+j),64+78*cos(j*72)+7*sin(wind*.49+j));
    g.scale(scale,scale);shards[j](g,0,0);g.restore();
  }
  g.restore();
}
