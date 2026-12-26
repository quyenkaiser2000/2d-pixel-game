import {canvas,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,TAU} from '../tong-mon/inlay-art.js';
import {WATER,DECK,mapWidth,mapHeight} from './layout.js';
import {spring,lip} from './spring.js';

// Stationary light pools, with two broad crossing swells breaking the
// caustics into short ribbons. Only the two small stamps are rasterized.
export function caustic(seed){
  const image=canvas(128,64),g=image.getContext('2d'),pixels=g.createImageData(128,64);
  for(let j=0;j<64;j++)for(let i=0;i<128;i++){
    const edge=1-((i-64)/64)**2-((j-32)/32)**2;
    if(edge<0)continue;
    const x=i*.16+seed,y=j*.35;
    const u=x+1.24*Math.sin(y*.67+x*.28)+.32*Math.cos(y*2.31);
    const v=y+.71*Math.sin(x*.9+y*.44)+.19*Math.sin(x*2.38);
    const a=Math.sin(u+.53*v),b=Math.cos(v-.35*u+seed),c=Math.cos(.79*u-.78*v);
    const beam=Math.min(Math.abs(a-b),Math.abs(b-c),Math.abs(c-a));
    const value=Math.max(0,1-beam*3.1);
    const k=4*(i+128*j);
    pixels.data[k]=105+value*67;pixels.data[k+1]=238;pixels.data[k+2]=204;
    pixels.data[k+3]=edge*edge*(42+value*value*140);
  }
  g.putImageData(pixels,0,0);
  return image;
}

const span=224,defaultPatches=new Map();
let rays;
// Survey only when a patch first enters the camera. Keep a clear margin for
// the full excursion of each wave, even on the small pools around camps.
function patch(u,v,at,patches=defaultPatches){
  const key=u+v*mapWidth;
  if(patches.has(key))return patches.get(key);
  const rand=randomFrom(173+u*7111+v*2377),points=[];
  for(let j=0;j<7;j++)for(let i=0;i<6;i++){
    const x=u+span*(i+rand())/6,y=v+span*(j+rand())/7;
    if(at(x,y)!==WATER||at(x-13,y)!==WATER||at(x+13,y)!==WATER||
       at(x,y-6)!==WATER||at(x,y+6)!==WATER)continue;
    const deep=at(x-28,y)===WATER&&at(x+28,y)===WATER&&at(x,y-17)===WATER&&at(x,y+17)===WATER;
    const roll=rand();
    const light=roll<.11&&deep&&at(x-58,y)===WATER&&at(x+58,y)===WATER&&
      at(x,y-30)===WATER&&at(x,y+30)===WATER;
    const kind=light?'light':roll<.19?'ring':deep&&roll>.945?'leaf':'glint';
    const p=rand(),length=deep?12+rand()*14:5+rand()*9;
    points.push({kind,x,y,p,length,rate:(.14+rand()*.16)*(x>5100?.64:1)});
  }
  patches.set(key,points);
  return points;
}

function ripple(g,x,y,age,r,phase){
  // A disturbance lifts a few bright arcs before the second crest overtakes
  // the reflection. Both flatten into the same camera plane.
  const rx=1+r*age*(2-age),ry=.39*rx,a=phase*TAU;
  g.globalAlpha=.64*Math.min(1,age*14)*(1-age)**2;
  arc(g,x,y+.9,rx,ry,a,a+2.91,'#0b3243',1.9);
  arc(g,x,y,rx,ry,a,a+2.79,'#92ebda',1.15);
  arc(g,x,y,rx,ry,a+3.54,a+5.46,'#adecdc');
  if(rx>4)arc(g,x,y,rx-3,ry-1,a+.21,a+1.64,'#d9fff7',.74);
}

function glint(g,x,y,p,length,pulse){
  const w=length*(.29+.7*pulse),u=x-w*.5;
  g.globalAlpha=pulse*pulse*(.24+.22*p);
  g.fillStyle='#0a3445';g.fillRect(u+1,y+1,w,1.6);
  g.fillStyle='#76cfc5';g.fillRect(u,y,w,1.15);
  g.fillStyle='#ccfff4';g.fillRect(u+w*.25,y-.55,w*.36,1.1);
  if(p>.5)g.fillRect(u+w*.6,y+3,w*.31,1);
  if(p>.86&&pulse>.87&&graphics.light){
    const r=(pulse-.87)*28;
    g.globalAlpha=Math.min(1,r*.3);
    g.fillStyle='#fff8c4';g.fillRect(x-r,y-.5,2*r,1);g.fillRect(x-.5,y-r,1,2*r);
  }
}

function leaf(g,x,y,p,pulse){
  const w=4+3*p;
  g.globalAlpha=.78*pulse;
  arc(g,x,y+.9,w+3,2.6,-1,2.1,'#bce4b9',.8);
  g.fillStyle='#0d393ecb';g.fillRect(x-w,y+1,w*2,2);
  g.fillStyle=p>.55?'#e6bf68':'#a1bf5d';
  g.beginPath();g.moveTo(x-w,y+1);g.quadraticCurveTo(x-1,y-4,x+w,y-1);
  g.quadraticCurveTo(x+2,y+3,x-w,y+1);g.fill();
  g.fillStyle='#fff5ae';g.fillRect(x-1,y-.7,3,.85);
}

// Advance by distance along the channel. Uniform changes in y would make
// the current jerk forward at every near-horizontal bend above the falls.
const channel=[];
let distance=0;
for(let i=1;i<spring.length;i++){
  const [x,y]=spring[i-1],[u,v]=spring[i];
  if(v>lip)break;
  const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length;
  for(let d=channel.length-distance;d<length;d++)channel.push({x:x+d*dx,y:y+d*dy});
  distance+=length;
}
const seed=randomFrom(2763);
const currents=Array.from({length:102},()=>({
  lane:seed()*36-18,phase:seed(),speed:32+seed()*22,tail:4+seed()*11
}));
function current(g,time,at,bounds){
  const n=channel.length-12;
  g.lineCap='round';
  for(const {lane,phase,speed,tail} of currents){
    const d=(time*speed+phase*n)%n,k=Math.floor(d)+6,f=d%1;
    const a=channel[k],b=channel[k+1],lo=channel[k-6],hi=channel[k+6];
    const dx=(hi.x-lo.x)/12,dy=(hi.y-lo.y)/12;
    const x=a.x+(b.x-a.x)*f+lane*dy,y=a.y+(b.y-a.y)*f-lane*dx;
    if(x<bounds.x-18||x>bounds.x+bounds.width+18||y<bounds.y-18||y>bounds.y+bounds.height+18||at(x,y)===DECK)continue;
    g.globalAlpha=Math.min(1,d/24,(n-d)/18)*(.28+.19*Math.sin(time*2.3+phase*154));
    g.beginPath();g.moveTo(x-dx*tail,y-dy*tail);g.lineTo(x,y);
    g.lineWidth=phase>.7?1.6:.95;g.strokeStyle='#86e3cc';g.stroke();
    g.fillStyle='#c4fdea';g.fillRect(x-1,y-1,2,2);
  }
}

export function drawWater(g,b,t,reduced,at,heightAt,grid){
  if(!graphics.water)return;
  const time=reduced?0:t;
  const left=Math.max(0,Math.floor((b.x-72)/span)*span),top=Math.max(0,Math.floor((b.y-38)/span)*span);
  const right=Math.min(mapWidth,b.x+b.width+72),bottom=Math.min(mapHeight,b.y+b.height+38);
  const cx=b.x+b.width/2,cy=b.y+b.height/2;
  g.save();
  for(let v=top;v<bottom;v+=span)for(let u=left;u<right;u+=span){
    for(const {kind,x,y:groundY,p,length,rate} of patch(u,v,at,grid?.patches)){
      const margin=kind==='light'?72:25;
      if(Math.abs(x-cx)>b.width/2+margin||Math.abs(groundY-cy)>b.height/2+.55*margin)continue;
      const y=groundY-(heightAt?.(x,groundY)??0);
      const age=(time*rate+p)%1;
      if(kind==='light'){
        if(!graphics.light)continue;
        rays??=[caustic(8),caustic(13)];
        const sway=Math.sin(time*.61+TAU*p);
        g.globalAlpha=(x>5100?.13:.24)*(.83+.17*sway);
        g.drawImage(rays[p>.5?1:0],x-64+5*sway,y-32,128,64+3*sway);
      }else if(kind==='ring')ripple(g,x,y,age,length*.85,p);
      else if(kind==='leaf')leaf(g,x+(age-.5)*24,y+4*Math.sin(TAU*age),p,Math.sin(Math.PI*age));
      else glint(g,x+9*age-4,y+1.8*Math.sin(TAU*age),p,length,Math.sin(Math.PI*age));
    }
  }
  if(!grid&&b.x<2100&&right>1480&&b.y<lip&&bottom>1280){
    g.translate(0,-(heightAt?.(spring[0][0],spring[0][1])??0));
    current(g,time,at,b);
  }
  g.restore();
}
