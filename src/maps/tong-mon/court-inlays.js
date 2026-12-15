import {clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {drawCitadelCourtFloor} from './citadel-court-art.js';
import {courtAxis as axis,courtBanners,courtCrossings,courtLamps,courtStairs,citadelCourtMedallion,citadelFlights,forecourtY,
  gatePavilions,gateStairs,lowerCourt,ritual,skywalk} from './plaza-layout.js';
import {stairHalfWidthAt} from './island-layout.js';
import {stairPitch,stairRiserHeight} from './layout.js';
import {drawRitualPlatform} from './ritual-array.js';

const ink='#1d3742',gold='#dcb678',ivory='#ffedba',jade='#80e1c2';
const sides=[-1,1];
const lotusScale=1.55;

function gem(g,x,y,w,h) {
  diamond(g,x,y,w+1,h+1,ink);
  diamond(g,x,y,w,h,gold);
  diamond(g,x,y,w*.72,h*.72,'#265258');
  diamond(g,x,y,w*.42,h*.42,jade);
  diamond(g,x-1,y-.5,1,1.5,ivory);
}

// Inset cloud scroll. Keep the curls tangent where the two lobes meet.
function scroll(g,x,y,scale,flip=1) {
  g.save();
  g.translate(x,y);
  g.scale(scale,Math.abs(scale)*flip);
  g.beginPath();
  g.moveTo(0,0);
  g.bezierCurveTo(14,2,16,-12,31,-12);
  g.bezierCurveTo(48,-12,44,3,32,1);
  g.bezierCurveTo(24,0,29,-7,35,-5);
  g.moveTo(42,-7);
  g.bezierCurveTo(57,-13,58,0,48,0);
  g.bezierCurveTo(43,0,45,-5,49,-4);
  g.moveTo(12,0);
  g.bezierCurveTo(26,-8,23,11,46,5);
  g.bezierCurveTo(64,1,61,-6,73,-6);
  g.moveTo(27,9);
  g.quadraticCurveTo(43,14,63,3);
  for(const [w,c] of [[3.2,'#243e46a8'],[1.3,'#f0d496']]) {
    g.strokeStyle=c;
    g.lineWidth=w;
    g.stroke();
  }
  diamond(g,69,1,5,2,gold);
  g.restore();
}

function pathBorder(g,x,a,b) {
  pixel(g,x-6,a,12,b-a,'#223a45');
  pixel(g,x-5,a,10,b-a,'#927049');
  pixel(g,x-4,a,8,b-a,'#1c4951');
  pixel(g,x-1,a,2,b-a,'#548a7d');
  for(const side of sides) pixel(g,x+side*5,a,1,b-a,'#ebd395');
  const n=Math.max(1,Math.round((b-a)/42));
  for(let i=0;i<n;i++) {
    const y=a+(i+.5)*(b-a)/n;
    gem(g,x,y,6,8);
    for(const dir of sides) {
      outline(g,[[x-3,y+dir*7],[x,y+dir*12],[x+3,y+dir*7]],'#c0b77e',1,false);
    }
  }
}

function procession(g,top,bottom,r) {
  const shade=g.createLinearGradient(axis-r,0,axis+r,0);
  for(const [stop,color] of [[0,'#0e3138c4'],[.12,'#1456579e'],[.5,'#32746b75'],[.88,'#1456579e'],[1,'#0e3138c4']])
    shade.addColorStop(stop,color);
  pixel(g,axis-r,top,r*2,bottom-top,shade);
  for(const s of sides) {
    pathBorder(g,axis+s*r,top,bottom);
    for(const d of [-10,10,14]) pixel(g,axis+s*(r+d),top,1,bottom-top,d===10?'#604a3daf':'#ffe5aaba');
    for(const d of [0,1]) {
      const y=d?bottom-6:top+6;
      const offset=top===citadelFlights.at(-1).bottom && !d?10:0;
      scroll(g,axis+s*(r-8),y+offset,-s*.58,d?1:-1);
    }
  }
}

function lotusSeal(g) {
  g.save();
  g.translate(axis,forecourtY);
  g.scale(1,.57);
  // Recessed stone sectors bridge the lotus and the four avenues.
  wash(g,0,0,173,168,'#192d3aaa');
  ellipse(g,'#213a44',0,0,142,142);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32;
    arc(g,0,0,125,125,a+.006,a+TAU/32-.006,['#516866','#536561','#445c5e','#3e595c'][i%4],29);
    arc(g,0,0,137,137,a+.006,a+TAU/32-.006,'#adac87',1.5);
  }
  for(const r of [110,134,140]) arc(g,0,0,r,r,0,TAU,gold,1.5);
  for(let i=0;i<32;i++) {
    g.save();
    g.rotate(i*TAU/32);
    if(i%4===0) {
      polygon(g,ink,[[0,-149],[-16,-123],[0,-105],[16,-123]]);
      gem(g,0,-125,11,18);
    } else {
      outline(g,[[-9,-119],[0,-128],[9,-119]],'#223e45',4,false);
      outline(g,[[-9,-119],[0,-128],[9,-119]],'#debe7f',1.5,false);
      diamond(g,0,-118,3,4,i%2?gold:jade);
    }
    g.restore();
  }
  g.scale(lotusScale,lotusScale);
  wash(g,0,0,94,90,'#143a45e3');
  for(const [r,c] of [[69,ink],[67,'#a07b4f'],[65,'#183d4a'],[57,'#907456'],[55,'#236360'],[41,'#1a3947']])
    ellipse(g,c,0,0,r,r);
  for(const r of [66,57,53,40,37,19]) arc(g,0,0,r,r,0,TAU,r===37?jade:gold,1.25);
  for(let i=0;i<16;i++) {
    g.rotate(TAU/16);
    for(const u of [-5,5]) outline(g,[[u,59],[u,63]],'#a79d78',1.25,false);
    diamond(g,0,61,4,2.6,i%2?gold:jade);
    outline(g,[[-9,43],[0,51],[9,43]],'#d8bc7b',1.5,false);
    if(i%2) continue;
    g.beginPath();
    g.moveTo(0,12);
    g.bezierCurveTo(17,19,6,29,0,36);
    g.bezierCurveTo(-6,29,-17,19,0,12);
    g.fillStyle='#347f74';
    g.fill();
    g.strokeStyle=gold;
    g.lineWidth=1.4;
    g.stroke();
    diamond(g,0,24,3.3,8,jade);
    diamond(g,0,44,2,3,ivory);
  }
  ellipse(g,'#204658',0,0,16,16);
  gem(g,0,0,12,17);
  g.restore();
}

function stairs(g,stair) {
  if(citadelFlights.includes(stair)) return;
  const {x,top,bottom,width}=stair,central=x===axis;
  const pitch=stairPitch(stair),rows=Math.round((bottom-top)/pitch);
  for(let i=0;i<rows;i++) {
    const y=top+Math.round(i*pitch),end=top+Math.round((i+1)*pitch);
    const nose=end-stairRiserHeight(end-y),half=stairHalfWidthAt(stair,nose);
    const run=Math.min(38,half*.52);
    if(central) {
      pixel(g,x-run,y,run*2,nose-y,'#1c605e89');
      pixel(g,x-run,nose,run*2,end-nose,'#0c364693');
      pixel(g,x-run,nose-1,run*2,1,'#a9d8bb');
      diamond(g,x,y+(nose-y)*.5,5,2,'#e7d298c4');
    }
    for(const s of sides) {
      const px=x+s*(half-7);
      pixel(g,px-3,y,6,end-y,'#1b3d49c8');
      pixel(g,px,y,1,nose-y,gold);
      pixel(g,px-3,nose-1,6,1,'#ebd696');
      if(central) {
        pixel(g,x+s*run-1,y,3,end-y,'#183942');
        pixel(g,x+s*run,y,1,nose-y,gold);
      }
    }
  }
  if(stair.painted) return;
  for(const s of sides) {
    const px=x+s*(width/2+5);
    for(const y of [top+1,bottom-10]) gem(g,px,y,5,7);
  }
}

// Bronze keylines guide turns into the galleries and bridge mouths.
function lane(g,x1,x2,y,ry) {
  const mid=(x1+x2)/2,half=(x2-x1)/2;
  polygon(g,'#27545539',beveled(mid,y,half,ry,9));
  for(const d of sides) {
    const v=y+d*ry;
    const line=[[x1,v-d*9],[x1+12,v],[x2-12,v],[x2,v-d*9]];
    outline(g,line,'#27474e95',4,false);
    outline(g,line,'#f4d394bf',1,false);
    for(const x of [x1+14,x2-14]) diamond(g,x,v,4,2.5,gold);
  }
  gem(g,mid,y,12,7);
  for(const d of sides) scroll(g,mid+d*12,y,d*Math.min(.8,(half-20)/76));
}

function palace(g) {
  const {y}=citadelCourtMedallion;
  for(const s of sides) {
    const inner=axis+s*109,outer=axis+s*476;
    const frame=beveled((inner+outer)/2,665,181,94,19);
    outline(g,frame,'#213c4777',4);
    outline(g,frame,'#e1c88dbb');
    lane(g,axis+(s<0?-222:138),axis+(s<0?-138:222),y,20);
    for(const h of [604,725]) {
      const x=axis+s*173;
      g.save();
      g.globalAlpha=.72;
      scroll(g,x-s*3,h,-s*.73);
      scroll(g,x+s*3,h,s*.73);
      gem(g,x,h,7,4);
      g.restore();
    }
    wash(g,axis+s*278,742,112,36,'#162e40bb');
    wash(g,axis+s*296,558,205,27,'#0e2435b7');
  }
  lane(g,2100,skywalk.west.x+21,skywalk.y,21);
  procession(g,586,746,76);
  for(const dy of [-55,55]) {
    gem(g,axis,y+dy,10,6);
    for(const s of sides) scroll(g,axis+s*11,y+dy,s*.65,Math.sign(dy));
  }
  drawCitadelCourtFloor(g);
  for(const stair of courtStairs) if(stair.top<=788) stairs(g,stair);
}

function middle(g) {
  lane(g,1182,1436,913,22);
  lane(g,1203,1436,1097,18);
  lane(g,1964,2195,1100,18);
  procession(g,859,1120,65);
  const {x,y}=ritual;
  for(const s of sides) {
    const px=x+s*102;
    pathBorder(g,px,864,1082);
    for(const d of sides) {
      const link=[[px,y+5+d*71],[px-s*13,y+5+d*71],[x+s*57,y+5+d*53]];
      outline(g,link,ink,5,false);
      outline(g,link,gold,1.2,false);
    }
  }
  for(const v of [889,1064]) {
    for(const d of sides) scroll(g,x+d*9,v,d*.65,v<y?-1:1);
    gem(g,x,v,10,5);
  }
  drawRitualPlatform(g);
}

function forecourtWing(g,side) {
  const reach=lowerCourt.w/2-49,mid=(reach+112)/2;
  g.save();
  g.translate(axis,forecourtY);
  g.scale(side,1);
  // A broad stone field with a low-contrast key fret leaves room for players.
  const frame=beveled(mid,141,reach-mid,95,27);
  polygon(g,'#24605d19',frame);
  outline(g,frame,'#203a4299',5);
  outline(g,frame,'#cfb67f',1);
  outline(g,beveled(mid,141,reach-mid-9,86,22),'#2b555593',1.5);
  for(const s of sides) {
    for(const d of sides) {
      const x=mid+s*(reach-mid-18),y=141+d*77;
      const step=[[0,-29],[0,-11],[-11,0],[-27,0],[-27,-9],[-18,-9],[-18,-17],[-31,-17]]
        .map(([u,v])=>[x+s*u,y+d*v]);
      outline(g,step,'#244245a6',4,false);
      outline(g,step,'#dec588',1,false);
      gem(g,x-s*7,y-d*7,4,3);
    }
    const y=141+s*90;
    for(const d of sides) scroll(g,mid+d*9,y,d*.84,-s);
    gem(g,mid,y,10,6);
  }
  // The crossing runs below the pavilions and through the lotus centre.
  lane(g,130,reach,0,22);
  g.restore();
}

export function drawForecourt(g) {
  for(const {x,y} of gatePavilions) {
    wash(g,x,y-26,96,41,'#102c3a9c');
    for(const s of sides) scroll(g,x+s*10,y+16,s*.63);
    gem(g,x,y+16,9,5);
  }
  for(const s of sides) forecourtWing(g,s);
  // Flush bronze sockets sit below the poles, clear of their walkable edges.
  for(const {type,x,y} of [...courtBanners,...courtLamps]) {
    if(y<lowerCourt.y+50 || y>=gateStairs.top) continue;
    const r=type==='court-banner'?27:19;
    const base=beveled(x,y,r,r*.5,r*.29);
    wash(g,x+2,y+2,r+11,r*.7,'#0e2038bd');
    polygon(g,'#27474d',base);
    outline(g,base,'#bd9e68',1.3);
    polygon(g,'#56716a',beveled(x,y,r-4,r*.5-2,r*.23));
    outline(g,beveled(x,y,r-7,r*.5-4,r*.19),ink,1.5);
    for(const d of sides) diamond(g,x+d*(r-3),y,4,2,gold);
  }
  const [tx,ty]=courtCrossings.tower;
  for(const s of sides) pathBorder(g,tx+s*23,forecourtY+241,ty+10);
  procession(g,1180,gateStairs.top,64);
  for(const y of [1222,forecourtY+153]) {
    for(const s of sides) scroll(g,axis+s*10,y,s*.63);
    gem(g,axis,y,10,7);
  }
  lotusSeal(g);
  for(const stair of courtStairs) if(stair.top>=1120) stairs(g,stair);
}

function channelLight(g,t,offset,top,bottom) {
  g.save();
  const alpha=g.globalAlpha;
  for(const s of sides) {
    const age=(t*.16+(s>0?.35:.79))%1;
    const x=axis+s*offset,y=bottom-age*(bottom-top);
    g.globalAlpha=alpha*Math.sin(Math.PI*age)**2;
    wash(g,x,y,12,23,'#5bffe779');
    diamond(g,x,y,1.6,10,'#c3ffe0');
    diamond(g,x,y,3.2,2,ivory);
    for(let i=1;i<5;i++) {
      const dx=Math.sin(t*1.6+i*2.4)*i*1.3;
      diamond(g,x+dx,y+4*i,1,1.5,'#acffdf');
    }
  }
  g.restore();
}

function summitLight(g,t) {
  channelLight(g,t,76,594,736);
  const {x,y}=citadelCourtMedallion;
  for(const s of sides) {
    const phase=t*.75+s*1.8;
    const u=x+s*16+Math.sin(phase)*12;
    wash(g,u,y+2,29,12,'#73ffe338');
    for(let i=0;i<5;i++) {
      const age=(t*.19+i*.27+s*.08+1)%1;
      const size=Math.sin(age*Math.PI);
      diamond(g,u+s*i*4,y+15-age*31,size*.85,size*1.6,'#dbffdf');
    }
  }
}

function sealLight(g,t) {
  channelLight(g,t,64,1186,forecourtY-77);
  channelLight(g,t,64,forecourtY+77,gateStairs.top-8);
  g.save();
  g.translate(axis,forecourtY);
  g.scale(lotusScale,lotusScale);
  wash(g,0,0,45,25,'#69ffd66a');
  for(let i=0;i<4;i++) {
    const a=t*.37+i*TAU/4;
    arc(g,0,0,53,30,a-.53,a,'#93fddda1',1.6);
    diamond(g,Math.cos(a)*53,Math.sin(a)*30,2.7,1.6,'#ecffe5');
  }
  g.restore();
}

// The engraving lights only on the tread under the player's feet, even when
// the risers are rounded to different heights on a tapered stair.
export function drawStepLight(g,hero,stair,{top,end,nose}) {
  if(hero.jumpHeight || hero.mounted) return;
  const {x}=stair;
  const a=clamp(Math.sin(Math.PI*(hero.y-top)/(end-top)),0,1);
  g.save();
  g.globalAlpha*=a;
  const half=stairHalfWidthAt(stair,nose)-7;
  for(const side of sides) {
    const u=x+side*half;
    wash(g,u,nose-1,16,7,'#62ffe991');
    diamond(g,u,nose-1,3+a,2,'#efffcf');
  }
  const left=Math.max(x-half,hero.x-26),right=Math.min(x+half,hero.x+26);
  const shine=g.createLinearGradient(left,0,right,0);
  shine.addColorStop(0,'#afffe000');
  shine.addColorStop(.5,'#dcffd8');
  shine.addColorStop(1,'#afffe000');
  pixel(g,left,nose-1,right-left,1,shine);
  g.restore();
}

// Only the central aisle glows. Include the 12×23 light halos, their trails
// and the full span of the rotating lotus in the forecourt.
function lightStrip(halfWidth,top,bottom) {
  return {x:axis-halfWidth,y:top-28,w:halfWidth*2,h:bottom-top+56};
}

export const courtInlays=[
  {bounds:{x:1194,y:423,w:1012,h:438},paint:palace,scale:2,
    motion:summitLight,motionBounds:lightStrip(96,594,736)},
  {bounds:{x:1176,y:855,w:1026,h:270},paint:middle,scale:2,
    motion:(g,t)=>channelLight(g,t,102,875,1068),motionBounds:lightStrip(120,875,1068)},
  {bounds:{...lowerCourt,y:lowerCourt.y-18,h:lowerCourt.h+29},paint:drawForecourt,scale:2,
    motion:sealLight,motionBounds:lightStrip(96,1186,gateStairs.top-8)}
];
