import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {arc,outline,path,TAU,wash} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {frost} from './snow-landmarks.js';
import {dressFoot,footSurface} from './snow-cliff-foot.js';
import {field} from './tong-mon/terrain-field.js';
import {iceFringe} from './snow-rime.js';
import {cliffPine} from './snow-crags.js';

// The collision line follows the mountain foot all the way to the eastern saddle.
const ridge = [
  [928,0],[947,32],[978,49],[1008,55],[1033,70],[1063,96],[1094,110],
  [1120,129],[1151,135],[1185,116],[1217,91],[1253,104],[1283,127],
  [1320,137],[1360,126],[1401,144],[1441,131],[1473,137],[1500,123],
  [1524,119],[1548,99],[1581,96],[1607,70],[1617,43],[1648,25],[1660,0]
];

const ridgeStart=ridge[0][0];
const ridgeFoot=new Float32Array(ridge.at(-1)[0]-ridgeStart+1);
for (let i=1;i<ridge.length;i++) {
  const [x0,y0]=ridge[i-1], [x1,y1]=ridge[i];
  for (let x=x0;x<=x1;x++) ridgeFoot[x-ridgeStart]=y0+(y1-y0)*(x-x0)/(x1-x0);
}

const pool={x:1114,y:143,rx:23,ry:9};

export function onMountain(x,y,margin=0) {
  return y<=ridgeFoot[Math.round(x)-ridgeStart]+margin;
}

export function onWaterfallPool(x,y) {
  return ((x-pool.x)/pool.rx)**2+((y-pool.y)/pool.ry)**2<1;
}

const line=(g,points,color,w=1)=>outline(g,points,color,w,false);
const edge=x=>ridgeFoot[Math.round(x)-ridgeStart];

// Project the same fault through several strata. The pale shoulder on
// its left catches daylight, the narrow right-hand split stays in shade.
function wall(g,rng) {
  const width=ridgeFoot.length,height=Math.ceil(Math.max(...ridgeFoot));
  const surface=canvas(width,height),ctx=surface.getContext('2d');
  const frame=ctx.createImageData(width,height),data=frame.data;
  const blocks=[];
  for(let start=0;start<width;) {
    const span=12+Math.floor(rng()**.76*43);
    const block={start,span,light:.16+rng()*.31,cut:.6+rng()*.25,
      tilt:rng()*.38-.23,layer:11+rng()*22,offset:rng()*46,tone:rng()*22-11,
      mineral:rng()<.34};
    for(let i=0;i<span;i++) blocks.push(block);
    start+=span;
  }
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const fromFoot=ridgeFoot[x]-y;
    if(fromFoot<-.5) continue;
    const i=(y*width+x)*4;
    const coarse=field(x/65,y/63,872)-.5;
    const grain=field(x/6,y/4,244)-.5;
    const strata=field(x/28,(y+x*.27)/11,49);
    const ridgelet=field(x/14,y/23,185)-.5;
    const striation=Math.floor(5*strata)-2;
    const lean=(field(x/143,y/179,77)-.5)*.82;
    const u=clamp(x+(height*.47-y)*lean+ridgelet*7+grain+striation*.78,0,width-1);
    const {start,span,light,cut,layer,offset,tilt,tone,mineral}=blocks[Math.floor(u)];
    const t=(u-start)/span,joint=Math.min(t,1-t)*span;
    const split=joint<1.5?-34:t<.12?-9:t<light?28:t<cut?6:-19;
    const pressure=field(u/15,(y+u*.6)/21,741);
    const plane=pressure>.74?19:pressure>.55?10:pressure>.31?-4:-12;
    const fracture=field(u/4.2,y/29,946);
    const slit=fracture>.74?10:fracture<.19?-15:0;
    const bedding=(y+offset+layer+(u-start)*tilt+coarse*14+grain*1.2+striation*.66+Math.abs(t-light)*3)%layer;
    const shelf=(bedding<1?-26:bedding<2.1?33:bedding<4?11:0)*(.26+strata);
    const foot=clamp(1-fromFoot/29,0,1),sky=clamp(1-y/140,0,1);
    const value=clamp(51+split+tone+slit+plane+shelf+coarse*17+Math.floor(grain*7)*3+
      rng()*7+sky*18-foot*34,10,144);
    // Thin mineral veins are only exposed where a seam cuts the rock.
    let ice=0;
    if(mineral) {
      const branch=bedding<layer*.48?Math.abs(bedding-t*span):99;
      const d=Math.min(Math.abs(joint-1.4),branch);
      const strength=clamp((strata-.28)*1.92,0,1);
      ice=(d<.8?1:Math.max(0,1-d/7)**2*.4)*strength;
    }
    data[i]=value+ice*48;
    data[i+1]=18+value*1.085+ice*102;
    data[i+2]=44+value+ice*94;
    data[i+3]=255;
  }
  ctx.putImageData(frame,0,0);
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(surface,ridgeStart,0);
  g.restore();
}

const slate=['#16263e','#2d455f','#486881','#7898ad','#aac7db'];
const mix=([x,y],[u,v],k)=>[x+(u-x)*k,y+(v-y)*k];

function shelfFace(g,left,right,base,foot,tone,rng) {
  const plane=[left,right,base,foot];
  const p=(u,v)=>mix(mix(left,right,u),mix(foot,base,u),v);
  polygon(g,slate[tone],plane);
  if(Math.abs(right[0]-left[0])<2.5) return;
  g.save();
  path(g,plane);
  g.clip();
  polygon(g,'#11294184',[left,right,p(1,.29),p(.54,.18),p(.07,.51)]);
  for(let i=0;i<6;i++) {
    const u=rng(),v=rng()*.56;
    polygon(g,i%2?'#aed3e038':'#081c364a',[p(u,v),p(u+.23,v-.2),p(u+.17,v+.26),p(u+.23,v+.24),p(u-.07,1)]);
    pixel(g,...p(rng(),rng()),1+rng()*2,1,i%3?'#16335077':'#b9d9e388');
  }
  const stratum=([x,y])=>.26+field(x/45,y/77,252)*.48;
  const f=stratum(left),j=stratum(right);
  const seam=[p(0,f),p(.38,(f+j)*.5+rng()*.14-.04),p(.62,j-.05),p(1,j)];
  line(g,seam,'#0f203dbb',1);
  line(g,seam.map(([x,y])=>[x,y+.88]),'#a7c8db90',.76);
  if(foot[1]-left[1]>14) {
    const joint=[p(.51,.16),p(.62,f-.13),seam[2],p(.51,j+.08),p(.58,.81),p(.37,1)];
    line(g,joint,'#101f367d',1.47);
    line(g,joint.slice(1).map(([x,y])=>[x+.9,y]),'#98bad174',.72);
    if(field(left[0]/7,left[1]/19,583)>.69) {
      wash(g,...seam[2],9,17,'#6adee457');
      line(g,joint.slice(1,5),'#3ec3c0bc',1.87);
      line(g,joint.slice(1,4),'#a1f6f6db',.71);
    }
  }
  if(tone>1) line(g,[left,foot],'#c2dce1b5',.88);
  g.restore();
}

// Each ledge projects a broken front edge, then steps back into the wall.
// Snow overhangs the lip, with longer icicles below channels in the cap.
function ledge(g,x,y,w,d,rng,talus=false) {
  const h=talus?d:d*(1.33+rng()*1.91);
  const tilt=(rng()-.5)*.35;
  const shift=w*(rng()-.5)*.39;
  const front=[],base=[],back=[];
  const n=Math.max(4,Math.ceil(w/7));
  for(let i=0;i<=n;i++) {
    const t=2*(i+(i===0 || i===n?0:(rng()-.5)*.66))/n-1;
    const u=x+t*w,k=Math.max(0,1-t*t),jitter=d*(rng()-.5)*.24;
    const v=y+tilt*t*w*(talus?.33:1)+jitter+d*.16*Math.sin(i+x);
    front.push([u,v-d*.48*(1-k)]);
    back.push([u+shift*k,v-d*(.44+k*(.42+rng()*.21))]);
    const bx=x+t*w*(talus?1.12:.99)+shift*(.32+k);
    const depth=h*(.54+k*.39+rng()*.45);
    base.push([bx,talus?Math.max(v+depth,(edge(bx)??y)+1):v+depth]);
  }
  const shell=[...front,...base.toReversed()];
  wash(g,x+w*.18,y+h*.6,w*1.48,h*1.94,'#091936d5');
  if(!talus) {
    // Carry projections into the lower beds, widening the base where
    // material has broken off below the snow cap.
    const foot=base.map(([a,b],i)=>[a+(i/n-.51)*w*.36+shift,b+h*(.57+field(a/27,b/9,61))]);
    for(let i=0;i<n;i++) {
      const [u,v]=base[i];
      const lower=g.createLinearGradient(u,v,u,foot[i][1]);
      lower.addColorStop(0,i<n*.3?'#3b5971':'#1a3349');
      lower.addColorStop(1,'#172d4800');
      polygon(g,lower,[base[i],base[i+1],foot[i+1],foot[i]]);
      line(g,[base[i],foot[i]],'#1023396b',1);
    }
  }
  polygon(g,'#11233d63',shell.map(([u,v])=>[u+h*.29,v+h*.22]));
  polygon(g,slate[0],shell);
  for(let i=0;i<n;i++) {
    const light=i<n*.24?3:i<n*.56?2:1;
    shelfFace(g,front[i],front[i+1],base[i+1],base[i],Math.max(0,light-(rng()<.29?1:0)),rng);
  }
  if(!talus) {
    const slope=g.createLinearGradient(0,y,0,y+h*1.1);
    slope.addColorStop(0,'#11243c00');
    slope.addColorStop(.44,'#142e4641');
    slope.addColorStop(1,'#0d1d38cd');
    polygon(g,slope,shell);
  }
  const upper=[...back,...front.toReversed()];
  polygon(g,slate[2],upper);
  line(g,front,slate[4],.87);
  if(talus && rng()<.23) {
    const seam=mix(back[0],front.at(-1),.47);
    polygon(g,slate[3],[back[0],back[1],back[2],seam,front[0]]);
    polygon(g,slate[1],[seam,back.at(-2),front.at(-1),front.at(-2)]);
    line(g,[back[1],seam,front[2]],'#1d3657b0',.83);
    line(g,back,'#b3d6de',.71);
    g.save();
    path(g,upper);
    g.clip();
    const grain=randomFrom(Math.round(x*219+y));
    for(let j=0;j<w*1.57;j++) {
      pixel(g,x+(grain()-.5)*w*2,y-grain()*d,1+grain()*2,1,j%3?'#a1c3d16e':'#0f325590');
    }
    g.restore();
    frost(g,[back[0],back[1],back[2],seam],1.36);
    return;
  }
  const lip=[],crest=[];
  const depth=Math.min(4.1,.69+d*.18);
  for(let i=0;i<n;i++) {
    const span=front[i+1][0]-front[i][0];
    const m=1+Math.floor(span/3.7);
    const bare=talus && rng()<.35;
    for(let j=0;j<m;j++) {
      const [u,v]=mix(front[i],front[i+1],j/m);
      const [a,b]=mix(back[i],back[i+1],j/m);
      const runoff=rng();
      const l=v-depth*(bare?1.5:.89-runoff*.58);
      lip.push([u,l]);
      crest.push([a,b-depth*rng()*.68]);
      if(!talus && (runoff>.69 || i===1 && !j)) {
        const len=(4+rng()**2*17)*(w<22?.68:1);
        iceFringe(g,u,l+depth*.71,.79+len*.073,len);
        if(runoff>.87) iceFringe(g,u+2.35,l+depth*.7,.63,len*.56);
      }
    }
  }
  const [u,v]=front.at(-1);
  const cap=[...crest,[u,v-depth],...lip.toReversed()];
  frost(g,cap,depth);
  if(w>10) {
    line(g,lip,'#f0fbfedc',.79);
    g.save();
    path(g,cap);
    g.clip();
    const blue=g.createLinearGradient(x-w,y-d,x+w,y);
    blue.addColorStop(0,'#fffff6e2');
    blue.addColorStop(.56,'#edf8ff3c');
    blue.addColorStop(1,'#71afd17a');
    polygon(g,blue,cap);
    for(let i=0;i<w*.42;i++) {
      const a=x+(rng()-.5)*w*1.88,b=y-d*rng();
      pixel(g,a,b,1+rng()*4,1,i%3?'#edfaffcb':'#83aec89e');
    }
    g.restore();
  }
}

function cliff(g,rng) {
  // Fade contact outwards from the exact collision line.
  for(let x=934;x<1658;x+=6) {
    const h=5+field(x/29,0,94)*9;
    wash(g,x+2,edge(x),12,h,'#1c3c6267');
  }
  polygon(g,slate[0],ridge);
  g.save();
  g.clip();
  wall(g,rng);
  const ledges=[
    [977,14,38,15],[1018,43,29,9],[1037,7,25,12],[1060,63,18,10],
    [1081,26,28,12],[1083,94,14,9],[1158,33,36,17],[1167,94,27,12],
    [1192,11,25,12],[1210,70,14,7],[1242,19,47,21],[1259,78,35,13],
    [1295,49,24,9],[1319,109,34,15],[1359,12,52,16],[1371,73,23,11],
    [1408,98,19,12],[1434,28,33,16],[1469,87,43,17],[1505,8,35,18],
    [1521,63,19,10],[1564,29,32,12],[1592,75,24,7],[1627,19,15,7]
  ];
  for(const [x,y,w,h] of ledges.toSorted((a,b)=>a[1]-b[1])) ledge(g,x,y,w,h,rng);
  // Give foliage and the waterfall independent streams, so adding rock
  // detail cannot move a tree or change a whitewater streak.
  const trees=randomFrom(2021338012);
  for(const [x,y,w,h] of ledges) {
    if(y>41 && w>18 && trees()<.76) {
      const side=x%2?1:-1;
      cliffPine(g,x-w*.22*side,y-h*.37,.64+trees()*.55,side,trees);
    }
  }
  for(let x=935;x<1653;) {
    const w=5+rng()**1.65*19,h=w*(.32+rng()*.46);
    const y=edge(x)-h-rng()*3.5;
    if(Math.abs(x-pool.x)>31) ledge(g,x,y,w,h,rng,true);
    x+=w*(.82+rng()*.91);
  }
  g.restore();
  // Only the ledges are clipped to the mountain. Snowbanks and debris
  // cross the rock/ground seam, except at the outflow of the waterfall.
  dressFoot(g,ridgeStart+2,pool.x-25,edge,footSurface,slate,2147);
  dressFoot(g,pool.x+25,ridge.at(-1)[0]-2,edge,footSurface,slate,6181);
}

// Narrow thawing seam between two fluted walls of ice. The channel bends
// at the lip and thins as water accelerates toward the impact pool.
const channel=(t,lane)=>[1125-11*(1-(1-t)**2)+lane*(1-.18*t+.21*t**8),141*t];
export function icefall(g,rng,winter=true) {
  const strip=(a,b,c)=>{
    const band=[];
    for(let j=0;j<=18;j++) band.push(channel(j/18,a+rng()*.81));
    for(let j=18;j>=0;j--) band.push(channel(j/18,b+rng()*.81));
    polygon(g,c,band);
  };
  strip(-22,22,winter?'#193852':'#163934');
  strip(-20,20,winter?'#32617f':'#1c514a');
  strip(-14,14,winter?'#3098aa':'#286c63');
  const ribbon=g.createLinearGradient(0,0,0,138);
  ribbon.addColorStop(0,winter?'#c4faff':'#80c2a8');
  ribbon.addColorStop(.31,winter?'#67d0d3':'#489d8c');
  ribbon.addColorStop(.7,winter?'#3297aa':'#286f68');
  ribbon.addColorStop(1,winter?'#bcfff7':'#98d5c0');
  strip(-9,9,ribbon);
  for(let i=0;i<29;i++) {
    const side=i%2?1:-1;
    const u=side*(i+2)*.7;
    const glint=winter?'#d2fcff8f':'#a1ddc353',shade=winter?'#3e8aad69':'#25666064';
    strip(u,u+1.6,i%3===0?glint:shade);
  }
  if(winter)for(const s of [-1,1]) {
    for(let i=0;i<26;i++) {
      const offset=(10+rng()*11)*s;
      const [x,y]=channel(rng()*.85,offset),length=Math.min(140-y,9+48*rng());
      const w=(2+rng()*5)*s;
      const face=[[x,y],[x+w,y-1],[x+w*.9-1.2,y+length*.34],[x+w*.31-1,y+length*.8],[x-1,y+length]];
      polygon(g,i%3===0?'#387498':'#75b6cd',face);
      polygon(g,'#c2f4fc9b',[face[0],[x+w*.48,y+1],face[3],face[4]]);
      polygon(g,'#1e547982',[face[1],face[2],face[3],[x+w*.46,y+length*.28]]);
      line(g,[face[0],face.at(-1)],s<0?'#d1f7fa':'#bdebf6',.8+rng());
      line(g,face.slice(1,4),'#2c608588',.87);
      if(i%2===0) iceFringe(g,x,y,Math.abs(w)*.24,length);
    }
    for(const y of (s<0?[3,56,91]:[5,42,99,123])) {
      const [x]=channel(y/141,21*s);
      polygon(g,'#16263e',[[x-4*s,y],[x+16*s,y-3],[x+13*s,y+7],[x+3*s,y+9]]);
      polygon(g,'#486881',[[x-4*s,y],[x+4*s,y],[x+3*s,y+9]]);
      for(let j=0;j<5;j++) iceFringe(g,x+2*s*j,y+.8,.66+rng(),4+rng()*9);
      frost(g,[[x-4*s,y],[x+3*s,y-4],[x+13*s,y-3],[x+17*s,y+.5],[x+8*s,y],[x+4*s,y+2]],1.6);
    }
  }
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,pool.x,117,40,40,winter?'#65edff79':'#55ac8f38');
  wash(g,pool.x,58,31,75,winter?'#54f6de45':'#358c7838');
  g.restore();
  const water=g.createLinearGradient(0,134,0,152);
  water.addColorStop(0,winter?'#144669':'#164b4c');
  water.addColorStop(.48,winter?'#267990':'#276964');
  water.addColorStop(1,winter?'#78b9ce':'#438578');
  wash(g,pool.x,pool.y,38,14,winter?'#21526ecc':'#398e7d83');
  if(winter)ellipse(g,'#103d55',pool.x,pool.y,pool.rx+.9,pool.ry+.7);
  if(winter)ellipse(g,water,pool.x,pool.y,pool.rx,pool.ry);
  arc(g,pool.x,pool.y,pool.rx,pool.ry,0,Math.PI,winter?'#def8ff':'#91c9b46b',1.2);
  arc(g,pool.x,pool.y,19,6,.3,2.7,winter?'#9ad4e3':'#79ae9e',.8);
  for(let i=0;i<27;i++) {
    const x=pool.x+(rng()-.5)*38;
    const y=pool.y+(rng()-.5)*6;
    ellipse(g,i%2?'#6bb8cf':'#b9edf0',x,y,.7+rng()*2,.36+rng()*.9);
  }
  for(let i=0;i<73;i++) {
    const x=pool.x+(rng()-.5)*29;
    const y=pool.y-1.6-rng()**2*6;
    ellipse(g,i%3?'#d8f9faad':'#ffffffba',x,y,.55+rng()*1.9,.43+rng()*.8);
  }
  g.save();
  g.globalCompositeOperation='screen';
  wash(g,pool.x,pool.y-4,27,13,winter?'#ebffffb5':'#a5ded077');
  g.restore();
}

export function drawGlacierCliff(g) {
  g.save();
  g.lineJoin='round';
  cliff(g,randomFrom(21071));
  icefall(g,randomFrom(3493264126));
  g.restore();
}

// Stagger whole ribbons, including their tails, so there is no periodic
// stop at the end of the descent. A longer fall gives a longer streak.
const flowSeed=randomFrom(901);
const streams=Array.from({length:44},(_,i)=>({
  lane:flowSeed()*18-9,speed:.67+flowSeed()*.53,phase:flowSeed(),
  width:.52+flowSeed()*1.3,span:.02+flowSeed()*.088,
  tint:i%5===0?'#2f939d':i%3?'#efffff':'#affff1'
}));
const spray=Array.from({length:22},(_,i)=>({
  start:flowSeed()*17-8.5,reach:(i%2?1:-1)*(4+flowSeed()*7),
  height:3+flowSeed()**2*10,speed:1.36+flowSeed()*.9,phase:flowSeed()
}));
const plume=smallSprite(50,12,12,g=>{
  g.scale(25,12);
  const haze=g.createRadialGradient(0,0,0,0,0,1);
  haze.addColorStop(0,'#e4fcffb5');
  haze.addColorStop(1,'#e4fcff00');
  g.fillStyle=haze;
  g.fillRect(-1,-1,2,2);
});

export function drawWaterfallFlow(g,time) {
  g.save();
  const alpha=g.globalAlpha;
  g.lineCap='round';
  for(const {lane,phase,speed,span,width,tint} of streams) {
    const t=(time*speed+phase)%1;
    // Keep each ribbon's lateral drift tied to its release time, with
    // short streaks at the lip and longer tails towards the pool.
    const parcel=u=>{
      const release=time-u/speed;
      const wave=1.3*Math.sin(release*6+lane*.63)+.72*Math.cos(release*13);
      return channel(u*(.29+.71*u),lane+wave*u);
    };
    g.globalAlpha=alpha*Math.min(1,12*t,12*(1-t))*.77;
    g.strokeStyle=tint;
    g.beginPath();
    g.moveTo(...parcel(Math.max(0,t-span)));
    g.quadraticCurveTo(...parcel(Math.max(0,t-span*.52)),...parcel(t));
    g.lineWidth=width;
    g.stroke();
  }
  // Near ripples stay on the unfrozen ellipse. The liquid core and foam
  // are on separate planes, so the splash never slides with its reflection.
  for(let i=0;i<3;i++) {
    const u=(time*.81+i/3)%1;
    const radius=1-(1-u)**2;
    g.globalAlpha=alpha*(1-u)*.88;
    arc(g,pool.x,pool.y,8+14*radius,2+6*radius,.2+i*.4,Math.PI-.1,'#defcfa',.8);
    pixel(g,pool.x-5+Math.sin(u*TAU)*2,pool.y+8*radius,6+u*3,1,'#dffefd');
  }
  if(graphics.particles) {
    const count=Math.ceil(spray.length*graphics.particles/100);
    for(let i=0;i<count;i++) {
      const {start,reach,height,speed,phase}=spray[i];
      const u=(time*speed+phase)%1;
      g.globalAlpha=alpha*Math.sin(Math.PI*u);
      const x=pool.x+start+u*reach,y=pool.y-2+u*3-4*u*(1-u)*height;
      ellipse(g,'#f1ffff',x,y,.63,.87);
      if(i%3===0 && graphics.light) {
        const light=Math.max(0,1-Math.abs(u-.44)*6);
        if(light>0) {
          g.globalAlpha*=light;
          pixel(g,x-2,y,5,1,'#efffff');
          pixel(g,x,y-2,1,5,'#f8fffd');
        }
      }
    }
  }
  if(graphics.mist) {
    for(let i=0;i<5;i++) {
      const t=(time*(.32+i*.046)+i*.29)%1;
      g.save();
      g.globalAlpha=alpha*Math.sin(t*Math.PI)*.64;
      g.translate(pool.x+Math.cos(i*3.12)*(4+t*22),pool.y-2-9*t);
      g.scale(.44+t*.56,.41+t*.59);
      plume(g,0,0);
      g.restore();
    }
  }
  g.restore();
}
