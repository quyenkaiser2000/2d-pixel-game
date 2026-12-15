import {ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {herbGarden,roads,segments,stairs} from './layout.js';
import {ascentY} from './ascent-layout.js';
import {herbIslandBeds,libraryBeds,sealBeds,islandCompounds,islandCourts,islandPools,swordBeds} from './island-layout.js';
import {onHerbHallCourt} from './herb-hall-layout.js';

const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const vnoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),e=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;};
const swordConfig={area:{x:300,y:440,w:830,h:650},court:islandCompounds.sword.court,beds:swordBeds,
  surface:'meadow',seed:90417,edge:['#344e44','#517364','#648678','#9caf89'],moss:['#42645b','#5e8067'],
  extra:()=>false};
export const herbConfig={area:{x:230,y:1230,w:960,h:690},court:islandCourts.herb,beds:herbIslandBeds,
  surface:'herb',seed:51733,edge:['#4c6240','#6c854b','#809755','#bfce8e'],moss:['#5d7745','#7f9352'],
  extra:(x,y,pad)=>onHerbHallCourt(x,y,pad) || (x>herbGarden.x-pad && x<herbGarden.x+herbGarden.w+pad &&
    y>herbGarden.y-pad && y<herbGarden.y+herbGarden.h+pad)};
export const libraryConfig={area:{x:2960,y:180,w:900,h:760},court:islandCompounds.library.court,beds:libraryBeds,
  surface:'library',seed:72211,edge:['#51475d','#6a5f76','#7c6d83','#ad9cae'],moss:['#566674','#71828c'],
  extra:()=>false};
export const sealConfig={area:{x:2380,y:960,w:1000,h:820},court:islandCourts.seal,beds:sealBeds,
  surface:'seal',seed:33119,edge:['#414354','#555566','#626171','#968e9c'],moss:['#4c515e','#606570'],
  extra:()=>false};
export const mainConfig={area:{x:1150,y:ascentY(1340),w:1120,h:890},court:{x:-9999,y:-9999,rx:1,ry:1},beds:[],
  surface:'meadow',seed:61127,edge:['#3a5432','#5a7c44','#68884c','#b8d08a'],moss:['#4a6a3c','#6a8c4c'],
  extra:(x,y,pad)=>stairs.some(s=>Math.abs(x-s.x)<s.width/2+22+pad && y>s.top-14 && y<s.bottom+14)};
let area,court,beds,cfg;
const use=c=>{cfg=c;area=c.area;court=c.court;beds=c.beds;};
const inside=([x,y])=>x>area.x && x<area.x+area.w && y>area.y && y<area.y+area.h;
const nearCourt=(x,y,pad)=>Math.hypot((x-court.x)/(court.rx+pad),(y-court.y)/(court.ry+pad))<1;
const nearBed=(x,y,pad)=>beds.some(([bx,by,rx,ry])=>Math.hypot((x-bx)/(rx+pad),(y-by)/(ry+pad))<1);
const nearPool=(x,y,pad)=>islandPools.some(p=>Math.hypot((x-p.x)/(p.rx+pad),(y-p.y)/(p.ry+pad))<1) || cfg.extra(x,y,pad);

// Moss spreads around damp seams, leaving dry stretches of the lip exposed.
function bankMoss(ctx,x,y,depth) {
  const damp=vnoise(x/47+17,y/34);
  const seam=vnoise(x/9,y/13+12);
  const fleck=hash(x,y);
  const coverage=damp*.68+seam*.32+(fleck-.5)*.17;
  if(coverage<.59+depth*.014) return;
  const shade=coverage>.78?'#62865bd4':seam>.55?'#496548ce':'#354f41ab';
  pixel(ctx,x,y,2,2,shade);
  if(fleck>.94 && seam>.53) pixel(ctx,x,y,2,1,'#889967');
}

/* Viền cỏ và mặt vách của các đảo. */
export function drawSwordGround(ctx,land,config=swordConfig) {
  use(config);
  const random=randomFrom(cfg.seed);
  // bờ cỏ: viền sáng + vệt tối sát mép vách
  for(let y=area.y;y<area.y+area.h;y+=2) for(let x=area.x;x<area.x+area.w;x+=2) {
    const m=land.marginAt(x,y);
    if(m<=0) continue;
    if(config===mainConfig) {
      if(m<17) bankMoss(ctx,x,y,m);
      continue;
    }
    if(m>7) continue;
    if(m<2.4) pixel(ctx,x,y,2,2,cfg.edge[0]);
    else if(m<4.2) pixel(ctx,x,y,2,2,random()<.55?cfg.edge[1]:cfg.edge[2]);
    else if(random()<.35) pixel(ctx,x,y,2,1,cfg.edge[3]);
  }
  // vách đá: mảng sáng/tối theo khối, nứt dọc mảnh, gờ ngang lệch, rêu ở mép trên
  for(let y=area.y;y<area.y+area.h+110;y+=2) for(let x=area.x;x<area.x+area.w;x+=2) {
    if(land.marginAt(x,y)>0 || land.marginAt(x,y-40)<=0) continue;
    if(config===mainConfig) {
      const drop=4+vnoise(x/6,y/38)*22;
      if(land.marginAt(x,y-drop)>0) bankMoss(ctx,x,y,-land.marginAt(x,y)*1.5);
    } else if(land.marginAt(x,y-6)>0) {pixel(ctx,x,y,2,2,hash(x,y)<.5?cfg.moss[0]:cfg.moss[1]);continue;}
    const block=vnoise(x*.035,y*.06), crack=vnoise(x*.42+y*.03,y*.045), ledge=vnoise(x*.02,y*.3), fine=hash(x,y);
    if(block>.62) pixel(ctx,x,y,2,2,'#c4d0cb26');
    else if(block<.36) pixel(ctx,x,y,2,2,'#1c2b3030');
    if(crack<.1) pixel(ctx,x,y,2,2,'#1f2c31aa');
    else if(crack<.17) pixel(ctx,x+1,y,1,2,'#b8c7c344');
    if(ledge>.78 && fine<.5) pixel(ctx,x,y,2,1,'#c9d6d055');
    else if(ledge>.78) pixel(ctx,x,y+1,2,1,'#1c2b3040');
    if(fine>.995) pixel(ctx,x,y,4,2,'#5f8a66b0');
  }
}

/* Đường mòn: viền sỏi hai bên, vệt mòn giữa đường, đốm đá lát. Vẽ sau sân. */
export function drawSwordPaths(ctx,land,config=swordConfig) {
  use(config);
  for(const road of roads) {
    if(road.stone || (road.surface ?? 'meadow')!==cfg.surface || !road.points.some(inside)) continue;
    const dry=cfg.surface==='seal', gravel=dry?['#686773','#85818d','#757481']:['#9a9482','#b1ab95','#8b8878'];
    const random=randomFrom(Math.round(road.points[0][0]*13+road.points[0][1]*7));
    for(const seg of segments(road.points)) {
      const {ax,ay,dx,dy,length}=seg, ux=dx/length,uy=dy/length,nx=-uy,ny=ux;
      for(let t=0;t<length;t+=3) {
        for(const side of [-1,1]) {
          const off=side*(road.width+1+(random()-.5)*2.4);
          const px=ax+ux*t+nx*off,py=ay+uy*t+ny*off;
          if(land.marginAt(px,py)<4 || land.onRoad(px,py,-3) || (dry && land.nearBridge(px,py)) ||
              nearCourt(px,py,8) || nearPool(px,py,6) || nearBed(px,py,5)) continue;
          if(random()<.5) {
            const r=1.4+random()*1.8;
            ellipse(ctx,'#4b5a4d66',px+1,py+1.3,r+.6,r*.6);
            ellipse(ctx,gravel[Math.floor(random()*3)],px,py,r,r*.72);
            pixel(ctx,px-r*.4,py-r*.4,Math.max(1,r*.7),1,dry?'#a6a0a9':'#e1dcc4');
          }
        }
        if(random()<.22) {   // vệt mòn sáng giữa đường
          const off=(random()-.5)*road.width*1.1;
          const px=ax+ux*t+nx*off,py=ay+uy*t+ny*off;
          if(land.marginAt(px,py)<4 || nearCourt(px,py,8) || nearPool(px,py,6) || nearBed(px,py,5)) continue;
          const w=2+random()*3,worn=random()<.6;
          pixel(ctx,px,py,w,1,dry?(worn?'#a49eaa':'#77727c'):(worn?'#c3c8ad':'#8f9a82'));
        }
      }
    }
  }
}

/* Bậc thềm nối lối đá ở cổng nam với đường mòn: gạch cùng kiểu sân, có mép và bóng. */
export function drawSwordLanding(ctx,c=islandCompounds.sword.court,tiles=['#a2aaaa','#afb5ac','#959f9d','#a8aeaa']) {
  const {x,y:cy,ry}=c, top=cy+ry+13;
  for(let step=0;step<3;step++) {
    const w=74+step*14, y=top+step*8, left=x-w/2;
    pixel(ctx,left-2,y+7,w+4,3,'#4b5a4d66');
    pixel(ctx,left-1,y-1,w+2,9,'#bbc0ad');
    pixel(ctx,left,y,w,8,'#707f78');
    for(let px=left+(step%2?-12:0);px<left+w;px+=24) {
      const a=Math.max(left,px+1),b=Math.min(left+w,px+23);
      if(b<=a) continue;
      pixel(ctx,a,y,b-a,7,tiles[(Math.floor(px/24)+step)%4]);
      pixel(ctx,a,y,b-a,1,'#fff8d969');
      pixel(ctx,a,y+7,b-a,1,'#2d4f5a55');
    }
  }
}
