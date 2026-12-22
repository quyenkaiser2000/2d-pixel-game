import {canvas,clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {wash,TAU} from '../tong-mon/inlay-art.js';
import {LAVA} from './layout.js';
import {surfaceHeightAt,rise} from './elevation.js';

const {sin,cos,PI}=Math;
const fraction=f=>f-Math.floor(f);
const flare=smallSprite(28,14,14,g=>wash(g,0,0,14,14,'#ff6416a0'),{density:1});
const spill=smallSprite(254,79,73,g=>wash(g,0,0,126,71,'#ff5c1b66'),{density:1});
const glint=smallSprite(420,334,74,g=>{
  const rand=randomFrom(491397);
  g.transform(1,0,-.39,1,0,0);
  const light=g.createLinearGradient(0,-320,0,62);
  light.addColorStop(0,'#ff8c3700');light.addColorStop(.68,'#ff9d5159');light.addColorStop(1,'#f8914000');
  g.fillStyle=light;
  for(let i=0;i<14;i++){
    const x=rand()*125-82;
    g.globalAlpha=rand()*.21+.07;
    g.fillRect(x,-319,rand()**3*63+3,378);
  }
  g.globalAlpha=1;
  wash(g,0,-8,96,41,'#ffd3932e');
},{density:1});

function vapor(rgb){
  let cache;
  return (g,x,y)=>{
    if(!cache){
      const w=242,h=88;
      cache=canvas(w,h);
      const ctx=cache.getContext('2d'),image=ctx.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const u=i/w-.5,v=j/h-.5;
        const a=field(u*6,v*3,517),b=field(u*14,v*7+a*1.3,211);
        const amount=clamp(1-u*u*4-v*v*4,0,1)*(a*.68+b*.32-.24);
        image.data.set([...rgb,amount*155],4*(i+j*w));
      }
      ctx.putImageData(image,0,0);
    }
    g.drawImage(cache,x-294,y-92,588,184);
  };
}
const soot=vapor([26,14,37]),sulfur=vapor([235,97,51]),ash=vapor([128,117,155]);

// The jail bars break up the glow on the ground. The forge has a much
// rounder opening and throws a short, broad patch beneath its three feet.
const grille=smallSprite(334,38,172,g=>{
  const falloff=g.createLinearGradient(0,-24,0,157);
  falloff.addColorStop(0,'#ff932164');
  falloff.addColorStop(.25,'#ff753c51');
  falloff.addColorStop(1,'#ea3b0b00');
  for(let i=-4;i<=4;i++)
    polygon(g,falloff,[[i*12-4,-21],[i*12+4,-21],[i*35+12,157],[i*35-12,157]]);
  wash(g,0,14,121,49,'#ff671352');
},{density:1});
const kiln=smallSprite(424,104,116,g=>{
  wash(g,0,4,209,97,'#ff491872');
  wash(g,0,8,123,41,'#ff802650');
},{density:1});
const pale=smallSprite(490,112,104,g=>wash(g,0,0,244,102,'#888fff2b'),{density:1});
// Cool light enters the stone forest through breaks in the vault. Long,
// sloping shafts belong to the rock, so panning never drags them sideways.
const breach=smallSprite(580,424,88,g=>{
  const rand=randomFrom(4191);
  const grad=g.createLinearGradient(0,-416,0,24);
  grad.addColorStop(0,'#8d89fa00');
  grad.addColorStop(.34,'#cfc5fe35');
  grad.addColorStop(.76,'#b2b9fc43');
  grad.addColorStop(1,'#a3a4ff00');
  for(let j=0;j<17;j++){
    const x=rand()*172-86,w=1.4+rand()**3*32;
    g.globalAlpha=.15+rand()*.34;
    polygon(g,grad,[[168+x*.7,-416],[168+(x+w)*.7,-416],[x+w,23],[x,23]]);
  }
  g.globalAlpha=1;
  wash(g,0,-13,132,59,'#a884e133');
},{density:1});
const stoneLights=[[909,3287],[1328,3175],[1526,3544],[1803,2864]];
function stoneForest(g,b,t,reduced){
  if(b.x>2100||b.x+b.width<620||b.y>3540||b.y+b.height<2300)return;
  if(!graphics.rays)return;
  g.save();
  for(const [x,y] of stoneLights){
    const u=x+10*sin(t*.27+x),v=y-surfaceHeightAt(x,y);
    g.globalAlpha=.65+.12*sin(x+t*.62);
    breach(g,u,v);
    if(reduced)continue;
    for(let n=0;n<11*graphics.particles/100;n++){
      const phase=n*1.87+x;
      const f=fraction(t*(.09+.024*sin(phase))+phase);
      const a=u+cos(phase)*97+f*117+sin(phase+f*7)*12,c=v-282*f;
      g.globalAlpha=.66*sin(f*PI)**2;
      g.fillStyle=n%4?'#c1b9ff':'#fff2b8';
      g.fillRect(a,c,1.3,n%4?1.2:2.1);
    }
  }
  g.restore();
}
const chambers=[
  [1536,1504,grille],[6280,1472,kiln],
  [3690,790,spill],[4110,790,spill],[3900,656,kiln],
  [1284,1679,pale],[1788,1679,pale],[1190,3320,pale],[1480,3100,pale]
];
// The spill positions, shadows and plumes belong to immutable patches
// of rock. Only intensity, drift and particle age change while panning.
const deposits=new WeakMap();
function samples(at){
  let grid=deposits.get(at);
  if(!grid)deposits.set(at,grid={spill:new Map(),stone:new Map(),air:new Map()});
  return grid;
}
function bank(at,x,y){
  if(at(x,y)!==LAVA)return null;
  if(at(x-92,y)===LAVA&&at(x+92,y)===LAVA&&at(x,y+72)===LAVA&&at(x,y-72)===LAVA)return null;
  return {z:y-surfaceHeightAt(x,y),p:fieldNode(x,y,654)*18};
}
function deposit(i,j,atmosphere,at){
  const seed=fieldNode(i,j,atmosphere?73:33);
  const x=atmosphere?i*272+seed*147:i*232+seed*185;
  const y=atmosphere?j*166+fieldNode(i,j,831)*83:j*164+fieldNode(i,j,14)*136;
  const hot=atmosphere&&(at(x,y)===LAVA||at(x-90,y)===LAVA||at(x+90,y)===LAVA);
  return {x,seed,py:y-surfaceHeightAt(x,y),hot};
}

// Pools light the stone before the ash and sparks pass in front of it.
// Sparse shafts break through the vault in the west and through the open gate.
export function furnaceLight(g,b,t,at){
  if(!graphics.light&&!graphics.shadows&&!graphics.rays)return;
  const right=b.x+b.width,bottom=b.y+b.height;
  const cache=samples(at);
  g.save();
  for(let i=Math.floor((b.x-340)/232);i*232<right+350;i++){
    for(let j=Math.floor((b.y-220)/164);j*164<bottom+455;j++){
      const key=i*256+j;
      let patch=cache.stone.get(key);
      if(!patch)cache.stone.set(key,patch=deposit(i,j,false,at));
      const {seed,x,py}=patch;
      if(graphics.shadows&&py<bottom+125&&seed<.64){
        g.globalAlpha=.76;
        soot(g,x+sin(t*.15+seed*27)*21,py+8*cos(t*.25+seed*9));
      }
      if(graphics.rays&&seed>.816){
        g.globalAlpha=.65+.16*cos(t*.41+seed*57);
        glint(g,x+sin(t*.126+j)*14,py);
      }
    }
  }
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    for(const [x,y,draw] of chambers){
      if(x<b.x-245||x>right+245||y<b.y-176||y>bottom+116)continue;
      g.globalAlpha=draw===pale?.62:.72+.098*sin(t*3.1+x)+.068*sin(t*5.7+y);
      draw(g,x,y-surfaceHeightAt(x,y));
    }
    for(let j=Math.floor((b.y-92)/72);j*72<bottom+100;j++){
      for(let i=Math.floor((b.x-138)/92);i*92<right+138;i++){
        const x=i*92,key=i*256+j;
        let sample=cache.spill.get(key);
        if(sample===undefined)cache.spill.set(key,sample=bank(at,x,j*72));
        if(!sample)continue;
        const {p,z}=sample;
        g.globalAlpha=.41+.085*cos(t*2.13+p)+.061*sin(t*1.31+p);
        spill(g,x,z);
      }
    }
  }
  g.restore();
}

function sparks(g,x,y,seed,t,hot){
  const count=(hot?10:6)*graphics.particles/100;
  for(let n=0;n<count;n++){
    const p=seed*87+n*3.721;
    const f=fraction(t*(.108+.041*sin(p))+p);
    const u=x+cos(p*13)*95+f*(33+12*sin(p+f*7))+5*cos(p+f*TAU);
    const v=y+sin(p)*73-f*(88+48*cos(p*5));
    const lit=n%4===1||hot&&n%3;
    g.globalAlpha=Math.min(1,Math.sin(PI*f)*1.25)*(lit?.77:.51);
    if(lit&&graphics.light&&n===1)flare(g,u,v);
    g.fillStyle=lit?(f<.37?'#fff4b8':f<.7?'#ffbc47':'#ed5d2a'):n%2?'#c3a995':'#2e1a27';
    g.fillRect(Math.round(u),Math.round(v),lit?1.3:2.3,lit?2.1:1.3);
  }
}

// The foreground never translates the canvas. Combat markers and nameplates
// remain on their projected contacts even where the air above the rock glows.
export function furnaceAir(g,b,t,reduced,at){
  if(!graphics.mist&&!graphics.light&&(reduced||!graphics.particles))return;
  g.save();
  const right=b.x+b.width,bottom=b.y+b.height;
  const {air}=samples(at);
  g.imageSmoothingEnabled=true;
  stoneForest(g,b,t,reduced);
  for(let i=Math.floor((b.x-380)/272);i*272<right+385;i++){
    for(let j=Math.floor((b.y-180)/166);j*166<bottom+rise+240;j++){
      const key=i*256+j;
      let patch=air.get(key);
      if(!patch)air.set(key,patch=deposit(i,j,true,at));
      const {seed,x,py,hot}=patch;
      if(graphics.mist&&(hot||seed<.51)){
        g.globalAlpha=(hot?.49:.39)+.07*cos(seed*19+t*.49);
        const fog=hot?sulfur:ash;
        fog(g,x+sin(seed*39+t*.18)*64,py+17*sin(seed*28+t*.28));
      }
      if(!reduced&&graphics.particles&&x<right+107&&x>b.x-162&&py<bottom+213&&py>b.y-82)
        sparks(g,x,py,seed,t,hot);
    }
  }
  if(graphics.light){
    g.globalAlpha=1;
    g.translate(b.x,b.y);g.scale(b.width,b.height);
    const shade=g.createRadialGradient(.5,.51,.27,.5,.51,.71);
    shade.addColorStop(0,'#1a0c1c00');shade.addColorStop(.72,'#11091c2c');shade.addColorStop(1,'#100a1a7a');
    g.fillStyle=shade;g.fillRect(0,0,1,1);
  }
  g.restore();
}
