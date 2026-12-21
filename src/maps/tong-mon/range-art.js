import {field} from './terrain-field.js';
import {clamp, randomFrom} from '../../engine/pixels.js';
import {mapWidth,stairPitch,stairRiserHeight} from './layout.js';
import {ascentFlights,ascentY} from './ascent-layout.js';
import {courtAxis,lowerCourt,mainCourt,upperCourt} from './plaza-layout.js';
import {sealCliff} from './tran-uyen-cliff.js';
import {swordCliff} from './van-kiem-cliff.js';
import {herbIslandCliff} from './herb-island-cliff.js';
import {archiveCliff} from './tang-van-terrain.js';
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

export function sampleClimate(left,top,w,h,stepX,stepY) {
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

function paintMeadow(data,i,land,x,y,margin,weather,grain) {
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
  data[i]=r; data[i+1]=g; data[i+2]=b;
}

const strata=[
  [[1360,1371],[1540,1372],[1640,1363],[1790,1382],[1930,1371]],
  [[1410,1495],[1515,1426],[1580,1432],[1685,1415],[1795,1442],[1870,1438]],
  [[1370,1550],[1450,1532],[1520,1488],[1670,1548],[1800,1492],[1870,1525]],
  [[1340,1640],[1420,1595],[1500,1589],[1580,1620],[1680,1622],[1740,1590]],
  [[1330,1695],[1430,1660],[1500,1697],[1590,1658],[1650,1683],[1730,1660]],
  [[1360,1720],[1430,1723],[1520,1710],[1620,1745],[1720,1720]],
  [[1360,1810],[1440,1780],[1510,1818],[1640,1765],[1750,1835],[1810,1806],[1890,1845]],
  [[1390,1870],[1470,1844],[1560,1872],[1670,1845],[1770,1890],[1920,1860]]
];

function contourY(line,x) {
  for(let i=1;i<line.length;i++) {
    const [a,y]=line[i-1],[b,z]=line[i];
    if(x<=b) return y+(z-y)*Math.max(0,(x-a)/(b-a));
  }
  return line.at(-1)[1];
}

// Divide each climb's projected rise between its successive rock bands.
const onRidge=(x,y)=>x>1301 && x<1919 && y>ascentY(1340) && y<ascentY(1940);
const terraces=[];
for(const [index,first,count] of [[2,0,2],[1,2,4],[0,6,2]]) {
  const flight=ascentFlights[index],pitch=stairPitch(flight);
  const steps=Math.round((flight.bottom-flight.top)/pitch);
  const rise=steps*stairRiserHeight(pitch)/count;
  for(let j=0;j<count;j++) {
    const row=first+j;
    const rim=new Float32Array(620);
    for(let k=0;k<rim.length;k++) {
      const x=k+1300;
      rim[k]=ascentY(contourY(strata[row],x))+
        (field(x/19,row,513)-.5)*9+(field(x/5,row,517)-.5)*3;
    }
    terraces.push({rim,rise});
  }
}

function paintTerraces(data,i,x,y,margin,grain) {
  const column=Math.floor(x)-1300;
  const chip=field(x/6,y/4,610);
  const drift=field(x/38,y/17,611);
  const py=y+chip*2-1;
  let height=0,depth=0,shade=0;
  for(const {rim,rise} of terraces) {
    const d=py-rim[column];
    if(d<0) {
      shade=d>-3?9:d>-7?-4:0;
      break;
    }
    height=rise;
    depth=d;
  }
  const level=clamp((ascentY(1910)-y)/540,0,1);
  const blend=clamp(Math.min((y-ascentY(1340))/39,(ascentY(1940)-y)/78,(margin-2)/12,
    (x-1301)/74,(1919-x)/75),0,1);
  const rock=field(x/23,(y+x*.27)/9,613);
  const grit=Math.floor(chip*6)*2+grain*2-6;
  let r,g,b;
  if(height && depth<height) {
    const t=depth/height;
    const u=x+t*(x<1558?6:-5)+drift*12+chip*2;
    const split=(u/19+field(u/29,1,621)*.74)%1;
    const fissure=field((u+chip*2)/4,y/28,629);
    const facet=split<.065?-28:split<.16?18:split<.42?7:split>.78?-16:-3;
    const crack=(depth+rock*7+x*.18)%14;
    const band=crack<1?-14:crack<2?9:0;
    const light=facet+grit+band+Math.floor(fissure*5)*6-10+Math.floor(rock*5)*5-9-22*t+
      (depth<1.5?24:depth<4?-14:0);
    const moss=clamp((chip+drift*.45-.63)*6,0,1)*clamp(1-t*1.6,0,1);
    r=62+light+11*moss;
    g=83+light+28*moss;
    b=86+light-24*moss;
  } else {
    const contact=height?Math.max(0,1-(depth-height)/12):0;
    const turf=clamp((drift*.5+chip*.23+rock*.27-.4)*6,0,1);
    const vein=(y+x*.18+rock*8)%17;
    const light=shade+grit+Math.floor(rock*5)*4-9+level*16-32*contact+
      (vein<1?-12:vein<2?7:0)*(1-turf);
    r=92+light-20*turf;
    g=105+light+3*turf;
    b=99+light-30*turf;
  }
  // Broken turf and trailing roots follow the lip down the exposed face.
  if(height && depth<height) {
    const root=field(x/3,(y-depth)/7,718);
    const moisture=field(x/37,(y-depth)/19,721);
    const fringe=(moisture-.43)*14+(root-.5)*7+chip*2;
    if(depth<fringe || (moisture>.55 && root>.78 && depth<height*.8 && chip>.36)) {
      const fleck=field(x/2,y/2,720);
      const light=grit+Math.floor(fleck*5)*13-11-depth*2;
      r=62+light; g=94+light; b=62+light*.55;
    }
  }
  data[i]+=(r-data[i])*blend;
  data[i+1]+=(g-data[i+1])*blend;
  data[i+2]+=(b-data[i+2])*blend;
}

// Low, walkable stone shelves around the entrance. Blend into the last flight.
function foothillSurface(data,i,x,y,margin,grain,blend) {
  const fine=field(x*.065,y*.087,731)-.5;
  const patch=field(x*.016+fine*.22,y*.026,732)+fine*.3;
  const fold=field((x+y*.29)*.035,y*.064,733)+fine*.28;
  const moss=clamp((field(x*.012,y*.018,734)-.45+fine*.34)*3.5,0,1);
  const bank=margin+fine*9+fold*9+patch*13;
  const lip=bank<34?bank:bank-50;
  const edge=(lip<0?0:lip<3?-25:lip<6?-10:lip<8?17:0)*clamp((fold-.33)*3,0,1);
  const value=66+patch*21+fine*11+grain*2+(fold>.6?5:0)+
    (patch>.62?8:patch>.595?-6:0)+edge;
  data[i]+=(value-18*moss-data[i])*blend;
  data[i+1]+=(value+12+7*moss-data[i+1])*blend;
  data[i+2]+=(value+11-15*moss-data[i+2])*blend;
}

// Follow the terrain mask along both switchbacks, including the narrow east ravine.
function ascentRim(data,i,x,y,margin,grain) {
  const patch=field(x/53,y/39,419);
  const fracture=field((x+y*.4)/13,y/10,420);
  const chip=field(x/4,y/4,421);
  const depth=margin+(chip-.5)*5+grain*.35;
  const width=3+patch*21+fracture*8;
  if(depth>width) return;
  const joint=(x*.054+y*.037+fracture*.72+chip*.12)%1;
  const facet=joint<.08?-27:joint<.18?17:joint>.78?-14:0;
  const ledge=depth-3*fracture;
  const cut=ledge<0?-23:ledge<1.6?18:ledge<4?-7:0;
  const relief=facet+grain*3+Math.floor(fracture*5)*7+cut;
  const moss=clamp((field(x/32,y/24,427)+chip*.29-.76)*4,0,1);
  const alpha=clamp((width-depth)/6,0,1);
  data[i]+=(53+relief+9*moss-data[i])*alpha;
  data[i+1]+=(73+relief+32*moss-data[i+1])*alpha;
  data[i+2]+=(81+relief-32*moss-data[i+2])*alpha;
}

// Rock ribs below the side walls. Overlap the three courses and taper their
// toes into the valley. Only paint below the walkable lip, behind the bridges.
function courtFlank(data,i,x,y,grain) {
  const dx=Math.abs(x-courtAxis);
  if(dx<lowerCourt.w/2-10 || dx>mainCourt.w/2+54 || y<upperCourt.y-18 || y>lowerCourt.y+lowerCourt.h+140) return;
  const fold=field(x/32,y/58,437),chip=field(x/8,y/11,438);
  const grit=field(x/3,y/4,439);
  const ridge=field((x+y*.12)/15,y/47,440);
  const width=11+fold*21+chip*7+ridge*8+grit*3;
  for(const court of [upperCourt,mainCourt,lowerCourt]) {
    const out=dx-court.w/2;
    if(out<-10 || out>width) continue;
    const top=court.y+12-23*ridge-6*grit;
    const fall=Math.max(0,y-court.y-court.h);
    const lip=width-out-Math.max(0,top-y)*1.5-fall*.22;
    if(lip<=0) continue;
    const alpha=clamp(Math.min(lip/2,(out+10)/14,(y-top+15)/9,1-fall/(57+ridge*74)),0,1);
    const seam=(x*.069+y*.008+ridge*.58+chip*.21+grit*.06)%1;
    const ledge=(y+x*.4+fold*33+chip*9+grit*3)%36;
    const light=(seam<.07?-28:seam<.17?17:seam<.48?5:seam>.77?-11:0)+
      (ledge<1?-18:ledge<2?9:0)+Math.floor(chip*5)*5+Math.floor(ridge*5)*6+
      grain*2-23-18*clamp(fall/65,0,1)+(lip<2?-17:lip<4?9:0);
    const moss=clamp((fold*.48+chip*.36+grit*.25-.57)*7,0,1)*clamp(1-fall/32,0,1);
    data[i]+=(46+light+15*moss-data[i])*alpha;
    data[i+1]+=(68+light+37*moss-data[i+1])*alpha;
    data[i+2]+=(81+light-20*moss-data[i+2])*alpha;
  }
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
    const biome=land.biomeAt(x,sourceY);
    const base=slate[biome];
    const summit=biome===1 && sourceY>=upperCourt.y && sourceY<ascentY(1450);
    const ascent=summit || (x>1301 && x<1919 && sourceY>ascentY(1260) && sourceY<ascentY(1850)) ||
      (sourceY>=ascentY(1850) && biome===0 && x>1250 && x<2150);
    let distance=drops[depth];
    if(ascent) {
      // Interpolate the crossing of the bank between consecutive depth samples.
      const near=depth?drops[depth-1]:0;
      const outside=Math.max(0,1.9*Math.max(0,depth-1)-land.marginAt(x,y-near));
      const inside=land.marginAt(x,sourceY)-depth*1.9;
      distance=near+(distance-near)*outside/(outside+inside);
    }
    const shelf=y+x*.19+fault.bend+wave+Math.sin((x+fault.notch)*.023)*10;
    const fracture=(shelf%33+33)%33, bed=(shelf%17+17)%17;
    const texture=(fracture<1.55?-11:fracture<3.4?7:bed<1.1?-5:0);
    const exposed=clamp(1-distance/96,0,1);
    const moss=dressed?0:exposed*clamp((weather[4]+7)/14,0,1)*(fault.edge>.12?1:.35);
    const erosion=clamp((distance-fault.talus*.7)/120,0,1);
    const strata=dressed?fault.shade*.69+texture*.61:fault.shade+texture;
    const relief=strata*(1-erosion*.40)+grain*1.8+(y-sourceY)*-.046;
    mist=clamp(distance/(fault.talus+163)+weather[3]*distance/219,0,1);
    if(ascent) {
      const chip=field(x/9,y/13,422);
      const fold=field(x/31,(y+x*.32)/27,423);
      const split=(x*.047+distance*.007+fold*.42+chip*.12)%1;
      const seam=split<.07?-29:split<.13?16:split<.44?7:split>.82?-16:0;
      const lip=distance-8*chip;
      const band=lip<4?-17:lip<7?18:bed<2?-9:0;
      const light=relief*.72+seam+band+Math.floor(fold*5)*7-18+
        Math.floor(field(x/4,y/22,424)*5)*4-8;
      const lichen=exposed*clamp((chip+fold*.4-.85)*5,0,1);
      r=48+light+lichen*12;
      g=70+light+lichen*30;
      b=78+light-lichen*14;
      // Upper cliffs stay exposed for longer before descending into cloud.
      const bankY=y-distance;
      const rise=clamp((ascentY(1850)-bankY)/490,0,1);
      const ravine=clamp(distance/(100+rise*118),0,1);
      const shadow=18*ravine+Math.max(0,10-distance);
      r-=shadow; g-=shadow; b-=shadow*.6;
      const fade=summit?1:clamp(Math.min(x-1250,2150-x,bankY-ascentY(1290))/65,0,1);
      r+=(base[0]+relief+moss*13-r)*(1-fade);
      g+=(base[1]+relief+moss*24-g)*(1-fade);
      b+=(base[2]+relief-moss*2-b)*(1-fade);
      mist+=(clamp(mist*.56+ravine*ravine*.56,0,1)-mist)*fade;
    } else {
      r=base[0]+relief+moss*13; g=base[1]+relief+moss*24; b=base[2]+relief-moss*2;
    }
  }
  data[i]=r+(weather[0]+grain*.42-r)*mist;
  data[i+1]=g+(weather[1]+grain*.42-g)*mist;
  data[i+2]=b+(weather[2]+grain*.42-b)*mist;
  courtFlank(data,i,x,y,grain);
}

export function drawRangeSurface(ctx,land,left,top,w,h,stepX=1,stepY=1) {
  const art=ctx.createImageData(w,h), data=art.data;
  const sample=sampleClimate(left,top,w,h,stepX,stepY), weather=new Float32Array(5);
  const cliff=sealCliff(land,field,left,top,w*stepX,h*stepY);
  const sword=swordCliff(land,field,left,top,w*stepX,h*stepY);
  const herbs=herbIslandCliff(land,left,top,w*stepX,h*stepY);
  const archive=archiveCliff(land,left,top,w*stepX,h*stepY);
  const tower=towerCliff(land,field,left,top,w*stepX,h*stepY);
  for(let row=0;row<h;row++) {
    const y=top+row*stepY, drift=y*.054+Math.sin(y*.028)*8, wave=Math.sin(y*.041)*4;
    for(let col=0;col<w;col++) {
      const x=left+col*stepX, margin=land.marginAt(x,y), i=(row*w+col)*4;
      const grain=(((x*739 ^ y*1531 ^ (x*y*71))>>>3)&7)*.52-1.82;
      sample(x,y,weather);
      if(margin>0) {
        if(sword && land.biomeAt(x,y)===2) sword.surface(data,i,x,y,margin,weather,grain);
        else if(herbs && land.biomeAt(x,y)===3) herbs.surface(data,i,x,y,margin,weather,grain);
        else if(archive && land.biomeAt(x,y)===4) archive.surface(data,i,x,y,margin,weather,grain);
        else paintMeadow(data,i,land,x,y,margin,weather,grain);
        if(cliff && margin<14 && land.biomeAt(x,y)===5) cliff.rim(data,i,x,y,margin,grain);
        if(onRidge(x,y)) {
          paintTerraces(data,i,x,y,margin,grain);
        }
        const foothill=y>ascentY(1850) && x>1250 && x<2150 && land.biomeAt(x,y)===0;
        const summit=y>=upperCourt.y && y<ascentY(1450) && land.biomeAt(x,y)===1;
        if(foothill) foothillSurface(data,i,x,y,margin,grain,clamp((y-ascentY(1850))/75,0,1));
        if(summit && y<ascentY(1380) && (margin<50 || y>mainCourt.y+mainCourt.h)) {
          foothillSurface(data,i,x,y,margin,grain,clamp((ascentY(1380)-y)/40,0,1));
        }
        if(margin<36 && (summit || onRidge(x,y) || foothill)) ascentRim(data,i,x,y,margin,grain);
        if(tower && margin<23) tower.rim(data,i,x,y,margin,grain);
      }
      else if(tower && tower.below(x,y)) tower.face(data,i,x,y,weather,grain);
      else if(cliff && y>=cliff.frontAt(x)) cliff.face(data,i,x,y,weather,grain);
      else if(!archive?.face(data,i,x,y,weather,grain) && !herbs?.face(data,i,x,y,weather,grain) && !sword?.face(data,i,x,y,weather,grain)) {
        paintEscarpment(data,i,land,x,y,weather,grain,drift,wave);
      }
      data[i+3]=255;
    }
  }
  if(cliff && stepX===1 && stepY===1) cliff.details(data,left,top,w,h);
  if(sword && stepX===1 && stepY===1) sword.details(data,left,top,w,h);
  if(herbs && stepX===1 && stepY===1) herbs.details(data,left,top,w,h);
  if(archive && stepX===1 && stepY===1) archive.details(data,left,top,w,h);
  if(tower && stepX===1 && stepY===1) tower.details(data,left,top,w,h);
  ctx.putImageData(art,0,0);
}
