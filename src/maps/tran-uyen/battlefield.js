import {watchFlights} from './steps.js';
import {createMountainAir} from '../../effects/mountain-air.js';
import {graphics} from '../../engine/graphics.js';
import {createCloudSea} from '../tong-mon/cloud-sea.js';
import {drawStaticSprite} from '../tong-mon/static-sprite.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {axis,lanes,sides,standards} from './layout.js';
import {tones} from './relief.js';
import {wash,arc,TAU,diamond,outline} from '../tong-mon/inlay-art.js';
import {ellipse,polygon,pixel} from '../../engine/pixels.js';
import {stair} from '../tong-mon/tran-uyen-art.js';

const ink='#151227',gold='#deb37c';
const stroke=(g,p,color,w)=>outline(g,p,color,w,false);

// Inlaid into the floor. All three designs share the same ground pitch
// and remain flat, leaving the full combat footprint between the stairs.
export function sigil(g,x,y,r,side){
  const tint=tones[side+1];
  g.save();g.translate(x,y);g.scale(r/80,r/130);
  wash(g,0,0,110,110,tint+'57');
  ellipse(g,'#161329ec',0,0,80,80);
  for(const [radius,c,w] of [[80,ink,6],[80,gold,1.5],[75,'#726887',2],[63,gold,1.6],[60,ink,2],[54,tint+'a5',1]])
    arc(g,0,0,radius,radius,0,TAU,c,w);
  for(let i=0;i<16;i++){
    g.save();g.rotate(i*TAU/16);
    const rays=[[79,0],[69,6],[i%2?60:47,0],[69,-6]];
    polygon(g,i%2?'#473a55':'#856147',rays);outline(g,rays,gold,1);
    diamond(g,69,0,4,3,i%2?ink:tint);
    if(!(i%2)){
      g.rotate(TAU/32);
      for(const a of [66,70,74])stroke(g,[[a,-5],[a,5]],'#bf966c',1.5);
    }
    g.restore();
  }
  wash(g,0,0,53,53,tint+'72');
  if(side<0){
    g.rotate(-.58);
    g.beginPath();g.arc(0,0,39,.99,TAU-.99);
    g.arc(19,0,32.7,-1.51,1.51,true);
    g.closePath();g.fillStyle=tint;g.fill();g.strokeStyle='#e3ffff';g.lineWidth=2;g.stroke();
    diamond(g,16,0,7,16,'#dcffff');
  }else if(side>0){
    for(let i=0;i<12;i++){
      g.rotate(TAU/12);
      polygon(g,i%2?tint:gold,[[22,-4],[i%2?42:34,-3],[23,5]]);
    }
    ellipse(g,tint,0,0,19,19);ellipse(g,'#fff4bb',0,0,14,14);
  }else{
    for(const s of sides){
      stroke(g,[[-42,0],[-16,s*17],[0,s*19],[16,s*17],[42,0]],tint,3);
      stroke(g,[[-32,0],[0,s*38],[32,0]],gold,2);
    }
    diamond(g,0,0,14,29,tint);diamond(g,0,0,7,21,ink);diamond(g,0,0,2,12,'#fff4e8');
  }
  g.restore();
}

export function bastion(g,x,side){
  const tint=tones[side+1];
  for(const flight of watchFlights(x))stair(g,flight);
  for(const s of sides){
    const u=x+s*170;
    // Stone aprons connect the pavilions to the sentry court.
    for(let i=0;i<6;i++){
      const v=x+s*235;
      pixel(g,Math.min(v,v+s*25),411+i*8,25,8,ink);
      pixel(g,Math.min(v,v+s*25),411+i*8,25,6,'#635e74');
    }
    for(const h of [-1,1]){
      const d=415+104*h;
      for(const j of [0,6,10]){
        const points=[[x+s*79,415+h*(119-j)],[x+s*(181-j),415+h*(119-j)],
          [x+s*(211-j),415+h*(89-j)],[x+s*(211-j),415+h*24]];
        stroke(g,points,ink,4);stroke(g,points,j===6?tint:gold,1);
      }
      wash(g,u,d,65,25,tint+'4d');
    }
    for(const i of [-1,1]){
      const motif=[[x+s*68,415],[x+s*115,415+i*29],[x+s*183,415+i*15],[x+s*202,415],[x+s*156,415+i*8],[x+s*109,415+i*16]];
      polygon(g,'#30293f',motif);outline(g,motif,'#b89675',1);
    }
    for(const [d,r] of [[119,10],[154,7],[175,4]]){
      diamond(g,x+s*d,415,r+3,r*.78,ink);
      diamond(g,x+s*d,415,r,r*.6,tint);
    }
  }
  sigil(g,x,415,100,side);
}

export function battlefieldAir(land){
  const shafts=[],banks=[],lights=[],wisps=[];
  for(const {x,side} of lanes){
    const tint=['ice','lilac','peach'][side+1];
    banks.push([x,-1180,670,86,2,.17],[x,-458,560,81,2,.12],[x,61,680,120,0,.13]);
    lights.push([x,-1100,185,88,tint,.31],[x,-790,145,90,tint,.1],[x,415,228,131,tint,.1]);
    shafts.push([x+128,535,147,570,tint,.36,.44],[x-120,-750,129,620,tint,.28,-.38]);
    for(const s of sides){
      wisps.push([x+s*157,-867,106,100,tint,18],[x+s*101,-10,65,148,tint,13]);
      lights.push([x+s*310,445,84,54,'dawn',.23]);
    }
  }
  banks.push([axis,1060,1090,88,2,.10],[axis,1770,840,76,0,.17]);
  lights.push([axis,1374,209,156,'ice',.24],[axis+302,1492,156,85,'peach',.28]);
  shafts.push([axis-144,1580,195,708,'ice',.45,.51]);
  for(const side of sides){
    const tint=side===1?'peach':'ice';
    shafts.push([axis+side*734,917,176,716,tint,.52,.45],[axis+side*1114,321,111,589,tint,.45,.39]);
    banks.push([axis+side*805,765,703,89,2,.11]);
    lights.push([axis+side*830,819,215,116,tint,.22]);
  }
  for(const {x,y,kind,seed} of land.rifts.vents){
    if(seed%17<1)lights.push([x,y,86,51,['ice','lilac','peach'][kind],.3]);
  }
  for(const {kind,x,y} of standards){
    if(kind==='lamp')lights.push([x,y,60,32,'ice',.28]);
  }
  for(const [i,b] of land.crossings.entries()){
    for(const rail of b.rails)for(let j=0;j<=4;j++){
      const [x,y]=bridgeOffset(b.along(rail.first+(rail.last-rail.first)*j/4),rail.lateral);
      lights.push([x,y,49,24,['ice','lilac','peach'][i],j%2 ? .21 : .33]);
    }
  }
  const air=createMountainAir({seed:7381,ambient:.085,shafts,banks,lights,wisps,drawPool:drawStaticSprite});
  const sea=createCloudSea(land);
  return {...air,drawGround(g,b,sky){
    air.drawGround(g,b,sky);
    if(graphics.sea)sea(g,b,sky);
    air.drawWisps(g,b,sky);
  }};
}
