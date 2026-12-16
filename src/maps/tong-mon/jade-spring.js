import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {carveStone,etch,jewel,mirrored,stoneCourse} from './seal-stone-art.js';
import {herbFountain,herbPond} from './island-layout.js';

const slate=['#446366','#6b8781','#294749','#8fa590','#e5d8a7'];
const enamel=['#1b4845','#2d6b61','#113738','#418575','#8cddbd'];
const bronze=['#88603b','#d1a261','#5b4433','#d5ad68','#ffeba8'];
const ink='#172735',gold='#d9ae66',glint='#fff6bc';
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const phase=t=>t-Math.floor(t);
const lift=5,lip=-30;
const gravityHalf=148;

function paintBowl(g) {
  stoneCourse(g,0,24,23,11,2,5,slate);
  stoneCourse(g,0,21,20,10,5,7,bronze);
  stoneCourse(g,0,19,18,9,7,10,enamel);
  stoneCourse(g,0,15.5,14,6,10,11.5,bronze);
  stoneCourse(g,0,15,14,6,11.5,20+lift,slate);
  mirrored(g,()=>{
    polygon(g,'#19424a',[[1,-6],[8,-6],[8,-15],[3,-13],[1,-11]]);
    etch(g,[[3,-6],[7,-8],[7,-15],[10,-17]]);
    line(g,[[9,-5],[14,-9],[14,-17]],'#d1bf8b',1);
    diamond(g,11,-11,1.4,3,'#85d9bc');
    etch(g,[[2,3],[10,3],[14,1],[17,1],[20,-2]]);
    jewel(g,13,3,1.25,1.42,'#46b9ab');
  });
  jewel(g,0,-9,3.6,5.6,'#71ffdb');
  g.translate(0,-lift);
  stoneCourse(g,0,16,15,7,19,22,bronze);
  // The corolla carries a shallow bowl, with fluted ribs under its lip.
  ellipse(g,ink,0,-22,20,9);
  for(let i=0;i<9;i++) {
    const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
    const pts=[[11*c,-18+s*5],[22*c-5,-26+s*10],[26*c,lip+s*12],[22*c+5,-26+s*10]];
    polygon(g,i<4?'#245651':'#457868',pts);
    outline(g,pts,ink,1);
    line(g,pts.slice(0,3),gold,.8);
  }
  for(const [y,r,d,c] of [[-26,26,12.5,ink],[-27,26,12.5,'#9c7141'],[-28,26,12.5,ink],
    [lip,26,12.5,'#edcd84'],[lip,24,11.2,'#2f514e'],[lip+1,22.5,9.4,'#23767b']])
    ellipse(g,c,0,y,r,d);
  arc(g,0,lip,25,12,3.45,5.37,glint,1.1);
  arc(g,0,lip+1,20,8,.24,2.91,'#88d9b5',1);
  mirrored(g,()=>{
    etch(g,[[1,-15],[6,-12],[11,-12],[14,-15],[12,-17],[9,-16]]);
    const spout=[[9,-20],[10,-15],[14,-13],[19,-16],[18,-20],[13,-21]];
    polygon(g,'#467661',spout);
    outline(g,spout,ink,1.8);
    line(g,spout.slice(0,4),gold,1);
    ellipse(g,ink,14,-17,3.2,1.9);
    arc(g,14,-17,3.2,1.9,.1,3.2,glint,.8);
    const fin=[[18,-20],[24,-22],[28,-26],[30,-34],[27,-37],[25,-36],[25,-33],[21,-29]];
    polygon(g,'#205755',fin);
    outline(g,fin,ink,2.3);
    line(g,fin.slice(0,7),gold,1.2);
    line(g,[[19,-21],[25,-26],[28,-34]],'#87dbbc',1);
    line(g,[[22,-28],[26,-31],[28,-31]],ink,4);
    line(g,[[22,-29],[26,-32],[28,-32]],gold,1.4);
  });
  jewel(g,0,-17,2.6,3.3,'#b7ffe1');
  for(let i=-4;i<5;i++) {
    const a=i*.31;
    line(g,[[22*Math.sin(a),lip+10*Math.cos(a)],[24*Math.sin(a),lip+12*Math.cos(a)]],ink,.76);
  }
}

function lotus(g) {
  stoneCourse(g,0,9,8,4,28,32,bronze);
  for(const [dx,dy,h,w] of [[-7,-2,13,4],[7,-2,13,4],[0,0,17,5],[-15,1,7,5],[15,1,7,5],
    [-9,3,10,4],[9,3,10,4],[0,5,9,4]]) {
    const base=[dx*.22,-32+dy],tip=[dx,-32+dy-h];
    const a=[dx*.52-w,-32+dy-h*.5],b=[dx*.52+w,-32+dy-h*.5];
    polygon(g,'#185348',[base,a,tip,b]);
    polygon(g,dy>=3?'#62cc95':'#81e8bd',[base,a,tip]);
    polygon(g,dy>=3?'#2d8976':'#38ad98',[base,tip,b]);
    outline(g,[base,a,tip,b],ink,1.8);
    line(g,[base,a,tip,b],'#ffe3a0',.95);
    line(g,[base,tip],'#d9ffbd',.68);
  }
  ellipse(g,ink,0,-40,3.7,2.4);
  arc(g,0,-40,3.7,2.4,0,TAU,gold,1.2);
}

// One gravity in screen units for all six arcs. Projecting travel in
// depth only adds a linear term. Pin both ends to their painted sockets.
function jet(x,y,endX,endY,width,period,offset,layer) {
  const dx=endX-x,dy=endY-y,drop=gravityHalf*period*period;
  // A slow pressure change travels outwards with the water. Its influence
  // vanishes at both ends, keeping the spill inside the same foam patch.
  const at=(age,t=0,out=[])=>{
    const p=(t-age*period)*2.8+offset*12;
    const bow=age*(1-age);
    out[0]=x+dx*age+bow*1.6*Math.sin(p*1.8);
    out[1]=y+dy*age-bow*drop*(1+.084*Math.sin(p)+.031*Math.sin(p*2.4));
    return out;
  };
  // Reuse these vertices as the jet changes shape.
  const strip=()=>Array.from({length:25},()=>[0,0]);
  const samples=strip(),left=strip(),right=strip();
  const shape=[...left,...right.slice().reverse()];
  const streak=[[0,0],[0,0]];
  return {at,endX,endY,width,period,offset,layer,shape,left,right,samples,streak};
}
export const fountainJets=[-1,1].flatMap(s=>[
  jet(s*27,-31-lift,s*51,-13,1.98,.76,s*.235,'rear'),
  jet(s*14,-17-lift,s*32,22,2.18,.79,s*.316,'front'),
  jet(0,-40-lift,s*16,-27-lift,1.15,.66,s*.154,'crown')
]);

// The blue transparent body and the thin sunlit edge are continuous.
// Shorter ribbons and glints moving at different rates break up the surface.
function drawRibbon(g,j,t,reduced) {
  const {shape,at,width,left,right,samples,period,offset,streak}=j;
  const flow=t/period+offset;
  const last=samples.length-1;
  for(let i=0;i<=last;i++) at(i/last,t,samples[i]);
  for(let i=0;i<=last;i++) {
    // The normal keeps the stream round as it turns over the apex.
    const [x,y]=samples[i],a=samples[Math.max(0,i-1)],b=samples[Math.min(last,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],age=i/last;
    const texture=1+(.06+.25*age)*Math.sin((flow-age)*27);
    const r=width*texture*(1-.7*age)/Math.hypot(dx,dy);
    left[i][0]=x+dy*r; left[i][1]=y-dx*r;
    right[i][0]=x-dy*r; right[i][1]=y+dx*r;
  }
  polygon(g,'#3395b2b9',shape);
  line(g,right,'#65e9ed9c',.78);
  line(g,left,'#c4fffac2',.85);
  line(g,samples,'#b3fff171',width*.66);
  for(let i=0;i<7;i++) {
    const age=phase(flow+i*.61803);
    const len=.065+.032*(i%3);
    at(Math.max(0,age-len),t,streak[0]);
    at(age,t,streak[1]);
    const shift=width*.4*Math.sin(i*2.41+age*5);
    streak[0][0]+=shift;
    streak[1][0]+=shift;
    line(g,streak,i%3?'#b8ffffb7':'#f4ffff',width*.58);
    if(age>.49 && !reduced && i<7*graphics.particles/100) {
      const spray=width*(age-.49)*Math.sin(i*3.73+offset)*3.2;
      at(age-.018,t,streak[0]);
      streak[0][0]+=spray;
      streak[1][0]+=spray-shift;
      line(g,streak,i%2?'#ecffff':'#7afbff',.94);
    }
  }
}

function ripple(g,x,y,age,reach) {
  const r=2+reach*(1-(1-age)**2.3);
  g.save();
  g.globalAlpha*=Math.min(1,age*10)*(1-age)**1.2;
  arc(g,x,y+.75,r,r*.44,0,TAU,'#125359',1.6);
  arc(g,x,y,r,r*.44,-2.97,-.25,'#78e8dc',1.1);
  arc(g,x,y,r,r*.44,.24,2.9,'#c5fff0',.88);
  arc(g,x,y,r,r*.44,.4,1.31,'#fffde8',1.15);
  g.restore();
}

function impact(g,j,t,reduced) {
  const {endX:x,endY:y,offset,period,layer}=j;
  const crown=layer==='crown';
  const flow=t/period+offset;
  const r=(crown?2.7:5.4)+.39*Math.sin(flow*11);
  if(graphics.light && !crown) wash(g,x,y-1,15,10,'#6bffe384');
  ellipse(g,'#51bfc9cb',x,y,r*1.24,r*.45);
  ellipse(g,'#a2fff0',x-.3,y-.25,r*.77,r*.31);
  for(let i=0;i<5;i++) {
    const a=i*2.39;
    const px=x+Math.cos(a)*r*.7,py=y+Math.sin(a)*r*.33;
    ellipse(g,i%2?'#dfffff':'#8ee9ea',px,py,.94+.43*Math.sin(flow*8+a),.76);
  }
  if(reduced) return;
  const n=Math.ceil((crown?4:10)*graphics.particles/100);
  for(let i=0;i<n;i++) {
    const age=phase(flow*(1.9+.12*(i%3))+i*.618);
    const dx=(i%2?-1:1)*r*(.75+.16*(i%4));
    const dy=(i%3-1)*r*.32;
    const h=(.55+(i%4)*.23)*r;
    const u=x+dx*age,v=y+dy*age-4*h*age*(1-age);
    g.fillStyle=i%2?'#ecfff9':'#86ece2';
    g.fillRect(u,v,1,1+Math.abs(age*2-1));
  }
}

const plume=randomFrom(1983);
const spray=Array.from({length:25},(_,i)=>({
  offset:plume(),duration:.71+plume()*.21,dx:(plume()-.5)*24,
  drift:plume()*4-2,bright:i%3===0
}));

function plumeJet(g,t,reduced) {
  const pulse=reduced?0:Math.sin(t*2.49)*1.7+Math.sin(t*4.8)*.55;
  g.translate(0,-lift);
  if(graphics.light) {
    wash(g,0,-48,23,29,'#48ffdf78');
    wash(g,0,-50,12,17,'#b6ffb998');
  }
  ellipse(g,'#caffee',0,-40,2.75,1.4);
  polygon(g,'#5bf9edac',[[-2,-40],[-3,-51],[-1,-60-pulse],[2,-54],[2,-40]]);
  line(g,[[0,-40],[-.55,-48],[1,-54-pulse]],'#efffff',1.65);
  const count=reduced?0:spray.length*graphics.particles/100;
  for(let i=0;i<count;i++) {
    const {offset,duration,dx,drift,bright}=spray[i];
    const age=phase(t/duration+offset),drop=gravityHalf*duration**2;
    const u=dx*age+Math.sin(age*Math.PI)*drift;
    const v=-40+age*11-drop*age*(1-age);
    if(v>-38 && age>.5) continue;
    const speed=Math.abs(11+drop*(2*age-1));
    g.fillStyle=bright?'#fffff4':'#87f8ee';
    g.fillRect(u,v,bright?1.35:.95,1+speed*.025);
  }
}

let base,flower;
export function drawHerbFountain(g,{x,y},time,reduced,hero) {
  base??=carveStone(68,48+lift,18,721,[[14,1],[-18,4],[19,-19]],paintBowl,3);
  flower??=carveStone(36,52,2,617,[],lotus,3);
  const t=reduced?0:time;
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  ellipse(g,'#092e3996',4,1,28,13);
  g.lineCap='round';
  for(const j of fountainJets) {
    if(reduced && j.layer!=='crown') impact(g,j,0,true);
    if(j.layer==='rear') drawRibbon(g,j,t,reduced);
  }
  g.drawImage(base,-34,-48-lift,68,66+lift);
  for(const j of fountainJets) if(j.layer==='crown') {
    drawRibbon(g,j,t,reduced);
    impact(g,j,t,reduced);
  }
  g.drawImage(flower,-18,-52-lift,36,54);
  if(graphics.light) {
    const radiance=.5+.5*Math.sin(t*2.5);
    g.save();
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=.31+.16*radiance;
    wash(g,0,-9,13,13,'#2bfccb');
    wash(g,0,-31,32,12,'#33d9cf');
    g.restore();
  }
  g.save();
  if(hero && hero.y<y) {
    const distance=Math.hypot(hero.x-x,hero.y-y+63);
    g.globalAlpha*=.22+.78*Math.min(1,Math.max(0,(distance-5)/18));
  }
  plumeJet(g,t,reduced);
  g.restore();
  for(const j of fountainJets) if(j.layer==='front') drawRibbon(g,j,t,reduced);
  g.restore();
}

export function drawHerbFountainRipples(g,t) {
  g.save();
  g.translate(herbFountain.x,herbFountain.y);
  const incoming=phase(t*.97);
  ripple(g,19,-41,incoming,8);
  for(let k=0;k<5;k++) {
    const a=phase(t*2.1+k*.234);
    pixel(g,16+1.7*k-a*2,-45+5*a,1,1,'#edffff');
  }
  for(const j of fountainJets) {
    if(j.layer==='crown') continue;
    const {endX:x,endY:y,offset,period}=j;
    const age=phase(t/period+offset);
    ripple(g,x,y,age,14);
    ripple(g,x,y,phase(age+.5),10);
    impact(g,j,t,false);
  }
  // Light refracted from the four jets slides along the submerged petals.
  if(graphics.light) {
    for(let i=0;i<12;i++) {
      const a=i*TAU/12,p=t*2.1+i*4.3;
      const r=46+6*Math.sin(p),u=r*Math.sin(a),v=r*Math.cos(a)*(herbPond.ry/herbPond.rx)-2;
      g.globalAlpha=.32*(.5+.5*Math.cos(p*.86));
      pixel(g,u-3,v,6,1,'#a4ffd2');
      pixel(g,u-1.5,v+1.7,2.5,1,'#e6ffa2');
    }
  }
  // Reflect the jade petals in broken strips below the waterline.
  for(let i=0;i<21;i++) {
    const d=i/20,a=t*2.5+i*.93;
    g.globalAlpha=(1-d)*(.27+.13*Math.sin(a));
    const width=17-9*d+Math.sin(a*.6)*4;
    pixel(g,-width*.5+Math.sin(a)*3,10+i*1.4,width,1,i%3?'#143b41':'#7aebbd');
    pixel(g,Math.sin(a*.88)*4-2,10+i*1.4,3,1,'#ffdd88');
  }
  g.restore();
}
