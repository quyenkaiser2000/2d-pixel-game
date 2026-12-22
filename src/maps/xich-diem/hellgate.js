import {graphics} from '../../engine/graphics.js';
import {ellipse,polygon} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {canWalk,cell,sealY,sealLamps,throne} from './layout.js';
import {surfaceHeightAt} from './elevation.js';
import {shine,sealTiming} from './fire-art.js';

const {cos,sin,PI}=Math;
const cx=throne[0];
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);

// Trace the open walk mask once. The fire stops against the gate pillars,
// reaches both rock faces, and seals the two side passages as well.
let spans;
function openings(){
  if(!spans){
    spans=[];
    let left;
    for(let i=-920;i<=920;i+=cell){
      if(canWalk(cx+i,sealY,true))left??=i;
      else if(left!==undefined){
        // The outer spans cross the ash below the platform. The seal and
        // central chain stay level with the gate, including their sparks.
        const middle=cx+(left+i-cell)/2;
        spans.push([left-cell/2,i-cell/2,surfaceHeightAt(cx,sealY)-surfaceHeightAt(middle,sealY)]);
        left=undefined;
      }
    }
  }
  return spans;
}

// The rock banks are asymmetric. Span all passages on the map.
export function sealThreshold(){
  const gaps=openings(),left=gaps[0][0],right=gaps.at(-1)[1];
  return {x:cx+(left+right)/2,y:sealY,w:right-left,h:0};
}

// A brush-cut flame sigil carried by the sun wheel. Each tongue is curved
// on its long edge, sharply pointed at the far tip and tapered at the heel.
const glyph=smallSprite(50,26,26,g=>{
  for(const side of [1,-1]){
    g.save();g.scale(side,1);
    polygon(g,'#ffb535',[[3,16],[13,12],[16,4],[13,-7],[11,2],[8,5],[9,10]]);
    polygon(g,'#ffeca0',[[6,14],[13,11],[14,3],[12,8]]);
    g.restore();
  }
  polygon(g,'#ff7b21',[[0,15],[-8,4],[-5,-6],[4,-19],[2,-10],[7,-3],[6,7]]);
  polygon(g,'#ffe88a',[[0,12],[-5,3],[0,-11],[0,-3],[4,4]]);
  diamond(g,0,5,2,5,'#fffef0');
},{density:3});
const wheel=smallSprite(110,55,55,g=>{
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    const long=i%3===0;
    const tip=long?48:41;
    polygon(g,'#522134',[[29,-6],[tip,0],[29,6]]);
    line(g,[[30,-6],[tip,0],[30,6]],'#ffb957',1.4);
    diamond(g,35,0,long?7:4,2,'#fff0a2');
    arc(g,0,0,33,33,.14,.38,'#f46c20',2.5);
    arc(g,0,0,35,35,.14,.38,'#ffe992',1);
  }
  for(const [r,color,w] of [[30,'#ff862a',4],[30,'#ffea99',1.2],[23,'#f58b31',1.6]])
    arc(g,0,0,r,r,0,TAU,color,w);
  for(let i=0;i<24;i++){
    g.rotate(TAU/24);
    line(g,[[25,-1],[26,1],[28,-1]],'#ffdc7c',1);
  }
},{density:3});

function tether(g,t,phase){
  const h=(-59+sin(t*2)*2)*(1-phase*phase);
  for(const s of [-1,1]){
    const wick=sealLamps.y-sealY-46;
    // Bend inwards on the near half of the arc to clear the stone lions.
    const point=f=>[s*(sealLamps.offset*(1-f)-78*sin(f*PI)),wick+(h-wick)*f-13*sin(f*PI)];
    const tail=Math.max(0,phase-.56),points=[];
    for(let j=0;j<=24;j++)points.push(point(tail+(phase-tail)*j/24));
    for(let j=1;j<points.length;j++){
      const span=[points[j-1],points[j]],r=j/24;
      if(graphics.light)line(g,span,'#ff581743',r*13);
      line(g,span,'#ff973b',r*3.4);
      line(g,span,'#fff9b3',r*1.5);
      if(j%3===0&&graphics.particles)diamond(g,points[j][0]+7*sin(t*9+j),points[j][1],r*1.5,r*3,'#ffe899');
    }
    const [x,y]=points.at(-1);
    shine(g,x,y,44,44,.95);
    diamond(g,x,y,4,9,'#ffe55d');diamond(g,x,y,2.5,6,'#fffddd');
  }
}

const veil=smallSprite(320,116,18,g=>{
  const gradient=g.createLinearGradient(0,0,0,-104);
  gradient.addColorStop(0,'#ffa12cb3');gradient.addColorStop(.32,'#f62e0c7e');
  gradient.addColorStop(.78,'#bf173034');gradient.addColorStop(1,'#b2192a00');
  g.fillStyle=gradient;g.fillRect(-160,-104,320,104);
  g.fillStyle='#fa661c';g.fillRect(-160,-3,320,4);
  g.fillStyle='#ffed98';g.fillRect(-160,-2,320,1);
  const edges=g.createLinearGradient(-160,0,160,0);
  edges.addColorStop(0,'transparent');edges.addColorStop(.13,'#fff');
  edges.addColorStop(.87,'#fff');edges.addColorStop(1,'transparent');
  g.globalCompositeOperation='destination-in';
  g.fillStyle=edges;g.fillRect(-160,-116,320,134);
},{density:1.5});

// Forged charm suspended from each span, with a lit core and a small tail.
const charm=smallSprite(46,24,34,g=>{
  diamond(g,0,0,11,20,'#501322');diamond(g,0,0,10,19,'#ffb438');
  diamond(g,0,0,8.5,17,'#92261c');diamond(g,0,0,7,15,'#54142a');
  diamond(g,0,26,1.8,5,'#ffcf5b');
  line(g,[[-5,-4],[0,-1],[5,-4]],'#ff9a22',1.3);
  line(g,[[-3,6],[0,2],[3,6]],'#ffae35',1.4);
  diamond(g,0,-7,1.5,4,'#fff295');
  diamond(g,0,2,1.5,7,'#fff295');
},{density:2});

function curtain(g,t,reduced,f){
  const fade=1-f,power=g.globalAlpha*fade;
  for(const [left,right,drop] of openings()){
    g.save();g.translate(0,drop);
    const w=right-left;
    g.globalAlpha=power;
    g.save();g.translate((left+right)/2,0);g.scale(w/320,1);
    veil(g,0,0);g.restore();
    shine(g,(left+right)/2,0,w*.71,32,.65);
    const count=Math.round(w/45);
    if(!reduced)for(let i=0;i<count;i++){
      const x=left+w*(i+.5)/count;
      for(let k=0;k<6*graphics.particles/100;k++){
        const a=(t*(.56+.08*k)+k*.71+(x+920)*.056)%1;
        const u=x+sin(k*31+x)*16+sin(a*5+k)*5;
        g.globalAlpha=sin(PI*a)*power;
        diamond(g,u,-a*(53+6*k),1.1,1.7+2*(1-a),k%2?'#fff8ae':'#ffad35');
      }
    }
    g.globalAlpha=power;
    const chain=[],n=48;
    for(let i=0;i<=n;i++){
      const a=i/n,x=left+w*a;
      const h=70-(w>150?34:16)*sin(a*PI)+2*sin(5*a+t*2.1);
      chain.push([x,-h*fade]);
    }
    contour(g,chain);
    g.strokeStyle='#691622';g.lineWidth=3.6;g.stroke();
    g.strokeStyle='#f58539';g.lineWidth=1.9;g.stroke();
    g.strokeStyle='#ffed99';g.lineWidth=.83;g.stroke();
    for(let i=0;i<=n;i+=3){
      const [x,y]=chain[i];
      if(w>150&&i%12===0)charm(g,x,y);
      else diamond(g,x,y,2.2,2.9,'#ffe284');
    }
    g.restore();
  }
  g.globalAlpha=power;
  g.save();g.translate(0,(-59+sin(t*2)*2)*(1-f*f));
  shine(g,0,0,106,106,.88);
  ellipse(g,'#360e20ed',0,0,30,30);
  glyph(g,0,0);
  g.rotate(t*.29+f*f*1.2);
  wheel(g,0,0);
  g.restore();
}

// Shock rings stay on the floor. Hot shards follow ballistic paths in front
// of the receding curtain, and fade before returning to the ground.
function release(g,age){
  const f=(age-sealTiming.release)/(sealTiming.duration-sealTiming.release),spread=1-(1-f)**3;
  const power=Math.min(1,f*8)*(1-f)**1.6;
  shine(g,0,-21,210,146,power);
  g.globalAlpha=power;
  g.save();g.scale(1,.53);
  const r=15+spread*224;
  arc(g,0,0,r,r,0,TAU,'#ffab34',4);
  arc(g,0,0,r-1,r-1,0,TAU,'#fff6ce',1.8);
  g.rotate(f*1.6);
  const scale=(r*.72)/30;
  g.scale(scale,scale);wheel(g,0,0);
  g.restore();
  for(let i=0;i<60*graphics.particles/100;i++){
    const a=i*2.4,life=(f-i%9*.011)/(.73+.25*sin(i*44));
    if(life<=0||life>=1)continue;
    const range=18+life*(151+86*sin(i*7));
    const v=.49*range*sin(a)-life*(1-life)*(206+97*sin(i*5));
    const u=range*cos(a);
    g.globalAlpha=sin(PI*life);
    diamond(g,u,v,1+i%3,2+i%4,(i%2?'#fff49b':'#ff7535'));
  }
}

export function barrier(g,t,reduced,age,y){
  if(age>=sealTiming.duration||(age>0&&reduced))return;
  g.save();g.translate(cx,y);
  if(age<sealTiming.extinguish){
    const phase=age/sealTiming.extinguish;
    g.save();curtain(g,t,reduced,phase);g.restore();
    if(age>0){
      g.save();g.globalAlpha=sin(phase*PI);
      tether(g,t,phase);g.restore();
    }
  }
  if(age>sealTiming.release)release(g,age);
  g.restore();
}
