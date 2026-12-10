import {canvas,clamp,pixel,randomFrom} from '../../engine/pixels.js';

const roots=[
  {x:455,y:1031,drift:-171,rise:97,weight:.84},
  {x:706,y:1061,drift:-74,rise:118,weight:1},
  {x:872,y:1084,drift:100,rise:122,weight:.92},
  {x:1096,y:1022,drift:166,rise:100,weight:.79}
];
const crown=[
  {x:332,y:573,drift:-182,rise:108,weight:.92},
  {x:584,y:226,drift:-158,rise:91,weight:.86},
  {x:917,y:310,drift:180,rise:140,weight:.95},
  {x:1168,y:454,drift:186,rise:94,weight:.81}
];
const lift=[
  {x:481,y:1004,drift:98,rise:702,weight:.76},
  {x:759,y:1004,drift:-93,rise:856,weight:.86},
  {x:1060,y:1006,drift:92,rise:777,weight:.82}
];

function hash(x,y,seed) {
  let bits=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);
  bits=Math.imul(bits^(bits>>>13),1274126177);
  return ((bits^(bits>>>16))>>>0)/4294967296;
}

function noise(x,y,seed) {
  const col=Math.floor(x),row=Math.floor(y),dx=x-col,dy=y-row;
  const a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy);
  const n0=hash(col,row,seed)*(1-a)+hash(col+1,row,seed)*a;
  const n1=hash(col,row+1,seed)*(1-a)+hash(col+1,row+1,seed)*a;
  return n0*(1-b)+n1*b;
}

function wispSprite(seed) {
  const image=canvas(76,52),ctx=image.getContext('2d');
  const cool=seed%3===0;
  const art=ctx.createImageData(image.width,image.height),data=art.data;
  for(let x=0;x<image.width;x++) {
    const u=2*x/(image.width-1)-1;
    const sweep=Math.sin(u*2.9+seed*.7)*.24+Math.sin(u*5.6-seed)*.10;
    const ends=Math.sin(x/(image.width-1)*Math.PI)**1.12;
    for(let y=0;y<image.height;y++) {
      const v=2*y/(image.height-1)-1;
      const cloud=noise(u*3.5+7,v*4.9,seed);
      const grain=noise(u*12,v*14,seed+39);
      const wake=1-Math.abs(v-sweep)/(.54+cloud*.24);
      const edge=clamp((1-Math.abs(v))*3.3,0,1);
      const body=clamp((wake+(cloud-.5)*.65+(grain-.5)*.22)*ends*edge,0,1);
      const fold=clamp(1-Math.abs(v-sweep-.18*Math.sin(u*4+seed))/.28,0,1)*cloud;
      const pearl=clamp(.24+fold*.81+body*.34,0,1);
      const i=(y*image.width+x)*4;
      data[i]=(cool?168:215)+pearl*(cool?79:34);
      data[i+1]=(cool?138:113)+pearl*(cool?105:123);
      data[i+2]=183+pearl*70;
      data[i+3]=body**1.32*(146+fold*95);
    }
  }
  ctx.putImageData(art,0,0);
  return image;
}

function glowSprite() {
  const image=canvas(40,40),ctx=image.getContext('2d');
  const light=ctx.createRadialGradient(20,20,0,20,20,20);
  light.addColorStop(0,'#fcf2ffec');
  light.addColorStop(.22,'#ebc8f5b8');
  light.addColorStop(.54,'#c696e451');
  light.addColorStop(.80,'#9e73cd13');
  light.addColorStop(1,'#9e73cd00');
  ctx.fillStyle=light;
  ctx.fillRect(0,0,40,40);
  return image;
}

let wisps,glow;
const random=randomFrom(27031);
function particles(count,sources) {
  return Array.from({length:count},(_,i)=>({
    source:sources[i%sources.length],phase:random(),speed:.18+random()*.26,
    offset:random()*2-1,turn:random()*Math.PI*2,size:.62+random()*.78,frame:i%6
  }));
}
const rearWisps=particles(27,[...lift,...crown]);
const rootWisps=particles(16,roots);
const crownWisps=particles(14,crown);
const risingWisps=particles(13,lift);
const risingMotes=particles(36,lift);
const strayMotes=particles(39,[...roots,...crown]);

function drawCentered(ctx,art,x,y,w,h) {
  ctx.drawImage(art,x-w*.5,y-h*.5,w,h);
}

export function playerClearance(x,y,player) {
  if(!player) return 1;
  const distance=Math.hypot((x-player.x)/173,(y-player.y)/209);
  return clamp((distance-.62)/.55,0,1);
}

function drawWisps(ctx,group,time,player,baseline,widthScale=1) {
  wisps??=Array.from({length:6},(_,i)=>wispSprite(2907+i*17));
  const opacity=ctx.globalAlpha;
  for(const {source,phase,speed,offset,turn,size,frame} of group) {
    const t=(time*speed+phase)%1,fade=Math.sin(t*Math.PI);
    const drift=source.drift*t**.85;
    const swirl=Math.sin(t*6.3+turn)*49*t+offset*(20+65*t);
    const x=source.x+drift+swirl,y=source.y-source.rise*t**.91+Math.sin(t*7+turn)*22*t;
    const alpha=fade**1.4*baseline*source.weight*playerClearance(x,y,player);
    if(alpha<.025) continue;
    const width=(104+127*t)*size*widthScale;
    ctx.globalAlpha=opacity*alpha;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.sin(t*5+turn)*.32-source.drift*.00125);
    drawCentered(ctx,wisps[frame],0,0,width,width*(.25+t*.19));
    ctx.restore();
  }
  ctx.globalAlpha=opacity;
}

function drawMotes(ctx,group,time,player) {
  glow??=glowSprite();
  const opacity=ctx.globalAlpha;
  for(const {source,phase,speed,offset,turn,size,frame} of group) {
    const t=(time*speed*.83+phase)%1;
    const wind=Math.sin(t*6.1+turn)*52*t+offset*(18+105*t);
    const x=source.x+source.drift*t+wind;
    const y=source.y-source.rise*t+Math.cos(t*8+turn)*20*t;
    const bead=frame===0;
    const alpha=Math.sin(t*Math.PI)**1.15*source.weight*(.74+.18*Math.sin(time*2.4+turn))*
      playerClearance(x,y,player);
    if(alpha<.027) continue;
    const r=(2.6+size*3.5)*(bead?1.46:1);
    ctx.globalAlpha=opacity*alpha*.84;
    drawCentered(ctx,glow,x,y,r*5.3,r*4.8);
    ctx.globalAlpha=opacity*alpha;
    pixel(ctx,x-r*.28,y-r*.25,r*.60,r*.52,bead?'#f9f0ff':'#ecc6f0');
  }
  ctx.globalAlpha=opacity;
}

export function drawRootQi(ctx,time,reduced,player) {
  glow??=glowSprite();
  const opacity=ctx.globalAlpha;
  for(const {x,y,weight} of roots) {
    // Keep the illumination low across the root bed.
    const breathe=reduced?.51:.53+.13*Math.sin(time*1.28+x*.013);
    ctx.globalAlpha=opacity*breathe*weight*playerClearance(x,y,player);
    drawCentered(ctx,glow,x,y-4,166,60);
  }
  ctx.globalAlpha=opacity;
  if(reduced) return;
  drawWisps(ctx,rootWisps,time,player,.92,1.15);
  drawWisps(ctx,risingWisps,time,player,.67,.91);
  drawWisps(ctx,crownWisps,time,player,.86);
  drawMotes(ctx,risingMotes,time,player);
  drawMotes(ctx,strayMotes,time,player);
}

export function drawSpiritDrift(ctx,time) {
  drawWisps(ctx,rearWisps,time,undefined,.67,1.24);
}
