import {clamp, randomFrom} from '../../engine/pixels.js';
import {mapWidth} from './layout.js';
import {ascentFlights} from './ascent-layout.js';
import {sealCliff} from './tran-uyen-cliff.js';
import {towerCliff} from '../../tower/cliff.js';

const grass=[
  [84,115,86],[137,144,120],[66,108,104],
  [98,124,70],[103,89,133],[75,65,93],[116,143,166]
];
const slate=[
  [59,80,82],[76,95,109],[58,89,91],
  [68,91,69],[84,73,111],[62,53,84],[75,99,135]
];
const drops=[6,14,25,39,57,79,106,139,177,221,274,332];

export function terrainNoise(x,y) {
  return Math.sin(x*.042+y*.023)*.36+Math.sin(x*.112-y*.067)*.24+
    Math.sin(x*.177+y*.139)*.13;
}

function node(x,y,seed) {
  let hash=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);
  hash=Math.imul(hash^(hash>>>13),1274126177);
  return ((hash^(hash>>>16))>>>0)/4294967296;
}

function field(x,y,seed) {
  const ix=Math.floor(x),iy=Math.floor(y);
  let tx=x-ix,ty=y-iy;
  tx=tx*tx*(3-2*tx);
  ty=ty*ty*(3-2*ty);
  const a=node(ix,iy,seed),b=node(ix,iy+1,seed);
  const upper=a+(node(ix+1,iy,seed)-a)*tx;
  const lower=b+(node(ix+1,iy+1,seed)-b)*tx;
  return upper+(lower-upper)*ty;
}

function distantRidge(x,y,scale,center,seed) {
  const crest=center+field(x/scale,seed,13)*112+field(x/43,seed,5)*28;
  const depth=y-crest;
  return clamp(depth/14,0,1)*clamp(1-depth/290,0,1);
}

function cloudsAt(x,y) {
  const drift=field(x/430,y/180,4)-.5;
  const billow=field(x/216,(y+drift*96)/62,5)*.51+field(x/91,y/34,7)*.32+
    field(x/38,y/16,2)*.17;
  const envelope=field(x/640,y/146,6);
  const bank=clamp((billow-.33+(envelope-.50)*.35)*2.25,0,.91);
  const light=clamp((billow-.48)*3.7,0,1);
  const strand=clamp((field(x/160,(y+drift*48)/21,9)-.54)*1.3,0,.38)*(1-bank);
  const haze=clamp((y-100)/1800,0,1);
  const ridge=distantRidge(x,y,176,238,1)*10+distantRidge(x+290,y,315,120,3)*13;
  const gray=bank*75+light*27+strand*34;
  const jade=field(x/960,(y+x*.11)/430,17);
  const veil=field(x/270,(y-x*.08)/37,21);
  const banks=clamp((veil-.49)*1.7,0,.72)*bank;
  return [
    54+haze*21+gray+banks*34+(1-jade)*19-ridge,
    75+haze*18+gray*1.18+banks*43+jade*20-ridge*.80,
    114+haze*12+gray*.96+banks*37+jade*12-ridge*.49,
    bank
  ];
}

// Columns have their own fracture, shade and reach below the rim. World-space
// sampling keeps the same stratum intact along both axes of the tile cache.
const faultProfiles=[];
{
  const random=randomFrom(2511);
  for(let x=0;x<mapWidth+96;) {
    const span=17+Math.floor(random()*43), shade=(random()-.5)*26;
    const lit=.33+random()*.38, talus=48+random()*130, bend=(random()-.5)*14;
    const notch=random()*64;
    for(let i=0;i<span;i++,x++) {
      const t=i/span;
      const side=t<.09?-31 : t<.18?-16 : t<lit?12 : t<.81?1:-11;
      faultProfiles[x]={shade:shade+side,edge:Math.min(t,1-t),talus,bend,notch};
    }
  }
}

function sampleClimate(left,top,w,h,stepX,stepY) {
  const stride=Math.max(5,Math.floor(Math.min(stepX,stepY))), gridX=Math.floor(left/stride), gridY=Math.floor(top/stride);
  const columns=Math.ceil((left+w*stepX)/stride)-gridX+1;
  const rows=Math.ceil((top+h*stepY)/stride)-gridY+1;
  const cells=new Float32Array(columns*rows*5);
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const x=(gridX+col)*stride,y=(gridY+row)*stride;
    const i=(row*columns+col)*5;
    const [r,g,b,bank]=cloudsAt(x,y);
    cells[i]=r; cells[i+1]=g; cells[i+2]=b; cells[i+3]=bank;
    cells[i+4]=(field(x/180,y/146,2)-.50)*27+(field(x/49,y/43,8)-.50)*14;
  }
  function sample(x,y,result) {
    const sx=x/stride-gridX, sy=y/stride-gridY;
    const ix=Math.floor(sx),iy=Math.floor(sy),tx=sx-ix,ty=sy-iy;
    const row=(iy*columns+ix)*5, next=row+columns*5;
    for(let channel=0;channel<5;channel++) {
      const a=cells[row+channel],b=cells[next+channel];
      const upper=a+(cells[row+5+channel]-a)*tx, lower=b+(cells[next+5+channel]-b)*tx;
      result[channel]=upper+(lower-upper)*ty;
    }
  }
  return sample;
}

export function tranUyenCliffEdge(x,y) {
  if(x>=2092 && x<=2250 && y>=987 && y<=1310) return 1;
  if(x>=2469 && x<=2635 && y>=1055 && y<=1241) return 2;
  return 0;
}

function paintMeadow(data,i,land,x,y,margin,weather,grain,climb) {
  const biome=land.biomeAt(x,y),base=grass[biome];
  const patches=weather[4];
  const wear=Math.max(0,1-margin/25)*(9+patches*.35)-Math.max(0,1-margin/3)*16;
  const color=terrainNoise(x&~1,y&~1)*5+grain+patches+wear;
  let r=base[0]+color, g=base[1]+color*.94, b=base[2]+color*.55+wear*.22;
  const bank=margin<18 && tranUyenCliffEdge(x,y);
  if(bank) {
    const edge=1-clamp((margin-6)/12,0,1);
    const course=margin<2?-11:margin<5?9:2;
    const surface=bank===1?[130,148,148]:[107,100,120];
    r+=(surface[0]+course+grain-r)*edge;
    g+=(surface[1]+course+grain-g)*edge;
    b+=(surface[2]+course+grain-b)*edge;
  }
  const cross=climb && Math.abs(x-climb.x)-climb.width/2;
  if(cross>12 && cross<168) {
    const side=x<climb.x?-1:1;
    const intervals=Math.sin(y*.015+side*2)*16+Math.sin(y*.038-side)*10;
    const ribs=Math.sin(y*.022+side)*12+Math.sin(y*.079)*4;
    const falloff=clamp((y-climb.top)/49,0,1)*clamp((climb.bottom-y)/53,0,1);
    const spine=clamp(1-Math.abs(cross-43-intervals)/35,0,1);
    const ledge=clamp(1-Math.abs(cross-107+ribs)/38,0,1)*.63;
    const rock=clamp((spine+ledge+(patches-2)/31)*1.28,0,.95)*falloff;
    const stratum=(y+x*.40+Math.sin(x*.10)*4)%23;
    const stone=104+color*.62+(stratum<1.3?-14:stratum<3.0?8:0)+
      clamp((cross-32-intervals)/8,-2,1)*6;
    r+=(stone-r)*rock; g+=(stone+8-g)*rock; b+=(stone-4-b)*rock;
  }
  data[i]=r; data[i+1]=g; data[i+2]=b;
}

function paintEscarpment(data,i,land,x,y,weather,grain,drift,wave) {
  const fold=Math.sin(x*.039+y*.017)*7+Math.sin(x*.012-y*.020)*6;
  const fault=faultProfiles[clamp(Math.floor(x+drift+fold),0,faultProfiles.length-1)];
  let depth=0, sourceY=y;
  for(;depth<drops.length;depth++) {
    sourceY=y-drops[depth];
    if(land.marginAt(x,sourceY)>depth*1.9) break;
  }
  let mist=1,r=0,g=0,b=0;
  if(depth<drops.length) {
    const dressed=tranUyenCliffEdge(x,sourceY);
    const base=slate[land.biomeAt(x,sourceY)];
    const distance=drops[depth];
    const shelf=y+x*.19+fault.bend+wave+Math.sin((x+fault.notch)*.023)*10;
    const fracture=(shelf%33+33)%33, bed=(shelf%17+17)%17;
    const texture=(fracture<1.55?-11:fracture<3.4?7:bed<1.1?-5:0);
    const exposed=clamp(1-distance/96,0,1);
    const moss=dressed?0:exposed*clamp((weather[4]+7)/14,0,1)*(fault.edge>.12?1:.35);
    const erosion=clamp((distance-fault.talus*.7)/120,0,1);
    const strata=dressed?fault.shade*.69+texture*.61:fault.shade+texture;
    const relief=strata*(1-erosion*.40)+grain*1.8+(y-sourceY)*-.046;
    mist=clamp(distance/(fault.talus+163)+weather[3]*distance/219,0,1);
    r=base[0]+relief+moss*13; g=base[1]+relief+moss*24; b=base[2]+relief-moss*2;
  }
  data[i]=r+(weather[0]+grain*.42-r)*mist;
  data[i+1]=g+(weather[1]+grain*.42-g)*mist;
  data[i+2]=b+(weather[2]+grain*.42-b)*mist;
}

export function drawRangeSurface(ctx,land,left,top,w,h,stepX=1,stepY=1) {
  const art=ctx.createImageData(w,h), data=art.data;
  const sample=sampleClimate(left,top,w,h,stepX,stepY), weather=new Float32Array(5);
  const cliff=sealCliff(land,field,left,top,w*stepX,h*stepY);
  const tower=towerCliff(land,field,left,top,w*stepX,h*stepY);
  for(let row=0;row<h;row++) {
    const y=top+row*stepY, drift=y*.054+Math.sin(y*.028)*8, wave=Math.sin(y*.041)*4;
    const flight=ascentFlights.find(({top,bottom})=>y>top && y<bottom);
    for(let col=0;col<w;col++) {
      const x=left+col*stepX, margin=land.marginAt(x,y), i=(row*w+col)*4;
      const grain=(((x*739 ^ y*1531 ^ (x*y*71))>>>3)&7)*.52-1.82;
      sample(x,y,weather);
      if(margin>0) {
        paintMeadow(data,i,land,x,y,margin,weather,grain,flight);
        if(cliff && margin<14 && land.biomeAt(x,y)===5) cliff.rim(data,i,x,y,margin,grain);
        if(tower && margin<23) tower.rim(data,i,x,y,margin,grain);
      }
      else if(tower && tower.below(x,y)) tower.face(data,i,x,y,weather,grain);
      else if(cliff && y>=cliff.frontAt(x)) cliff.face(data,i,x,y,weather,grain);
      else paintEscarpment(data,i,land,x,y,weather,grain,drift,wave);
      data[i+3]=255;
    }
  }
  if(cliff && stepX===1 && stepY===1) cliff.details(data,left,top,w,h);
  if(tower && stepX===1 && stepY===1) tower.details(data,left,top,w,h);
  ctx.putImageData(art,0,0);
}
