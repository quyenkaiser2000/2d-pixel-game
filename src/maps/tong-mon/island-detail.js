import {detailLine,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {roads,segments} from './layout.js';
import {herbIslandBeds,libraryBeds,sealBeds,islandCompounds,islandCourts,islandPools,swordBeds} from './island-layout.js';
import {herbGarden,stairs} from './layout.js';

const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const vnoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),e=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+e)*u*v;};
const swordConfig={area:{x:300,y:440,w:830,h:650},court:islandCompounds.sword.court,beds:swordBeds,
  surface:'meadow',seed:90417,edge:['#2f5646','#4f8062','#5d9068','#a3c37e'],moss:['#3f6a4a','#5e8f58'],
  shades:[['#3d6a4c','#5d9a62','#9ccb7a'],['#44724f','#6aa468','#b2d684'],['#376148','#559260','#8fc277']],extra:()=>false};
export const herbConfig={area:{x:230,y:1230,w:960,h:690},court:islandCourts.herb,beds:herbIslandBeds,
  surface:'herb',seed:51733,edge:['#4a6234','#6f8c45','#7f9a4c','#c9d58a'],moss:['#5b7a3a','#7f9d4c'],
  shades:[['#5a7838','#7f9e48','#b7c86c'],['#62803c','#8aa950','#c6d47a'],['#557334','#78963f','#abc062']],
  extra:(x,y,pad)=>x>herbGarden.x-pad && x<herbGarden.x+herbGarden.w+pad && y>herbGarden.y-pad && y<herbGarden.y+herbGarden.h+pad};
export const libraryConfig={area:{x:2960,y:180,w:900,h:760},court:islandCompounds.library.court,beds:libraryBeds,
  surface:'library',seed:72211,edge:['#4a4064','#6c6090','#7a6e9c','#c4b8e0'],moss:['#5c6a7a','#7a8898'],
  shades:[['#5f5a78','#7f7aa0','#b3aed0'],['#56607a','#7a87a0','#aab8c8'],['#665a80','#8a7ca6','#c0b2d8']],extra:()=>false};
export const sealConfig={area:{x:2480,y:1000,w:860,h:760},court:islandCourts.seal,beds:sealBeds,
  surface:'seal',seed:33119,edge:['#414354','#555566','#626171','#968e9c'],moss:['#4c515e','#606570'],
  shades:[['#4c4a58','#666274','#93909d'],['#4c5153','#666b60','#95917f'],['#58565c','#716e6e','#999183']],extra:()=>false};
export const mainConfig={area:{x:1150,y:1340,w:1120,h:760},court:{x:-9999,y:-9999,rx:1,ry:1},beds:[],
  surface:'meadow',seed:61127,edge:['#3a5432','#5a7c44','#68884c','#b8d08a'],moss:['#4a6a3c','#6a8c4c'],
  shades:[['#4c6e3e','#6f9450','#a8c878'],['#547644','#7a9e58','#b6d284'],['#46683a','#68904a','#9cc06e']],
  extra:(x,y,pad)=>stairs.some(s=>Math.abs(x-s.x)<s.width/2+22+pad && y>s.top-14 && y<s.bottom+14)};
let area,court,beds,cfg;
const use=c=>{cfg=c;area=c.area;court=c.court;beds=c.beds;};
const inside=([x,y])=>x>area.x && x<area.x+area.w && y>area.y && y<area.y+area.h;
const nearCourt=(x,y,pad)=>Math.hypot((x-court.x)/(court.rx+pad),(y-court.y)/(court.ry+pad))<1;
const nearBed=(x,y,pad)=>beds.some(([bx,by,rx,ry])=>Math.hypot((x-bx)/(rx+pad),(y-by)/(ry+pad))<1);
const nearPool=(x,y,pad)=>islandPools.some(p=>Math.hypot((x-p.x)/(p.rx+pad),(y-p.y)/(p.ry+pad))<1) || cfg.extra(x,y,pad);

/* Nền cỏ đảo Vấn Kiếm: mép bờ vách, cụm cỏ có khối, hoa dại thưa. Vẽ trước sân/hồ. */
export function drawSwordGround(ctx,land,config=swordConfig) {
  use(config);
  const random=randomFrom(cfg.seed);
  // bờ cỏ: viền sáng + vệt tối sát mép vách
  for(let y=area.y;y<area.y+area.h;y+=2) for(let x=area.x;x<area.x+area.w;x+=2) {
    const m=land.marginAt(x,y);
    if(m<=0 || m>7) continue;
    if(m<2.4) pixel(ctx,x,y,2,2,cfg.edge[0]);
    else if(m<4.2) pixel(ctx,x,y,2,2,random()<.55?cfg.edge[1]:cfg.edge[2]);
    else if(random()<.35) pixel(ctx,x,y,2,1,cfg.edge[3]);
  }
  // vách đá: mảng sáng/tối theo khối, nứt dọc mảnh, gờ ngang lệch, rêu ở mép trên
  for(let y=area.y;y<area.y+area.h+110;y+=2) for(let x=area.x;x<area.x+area.w;x+=2) {
    if(land.marginAt(x,y)>0 || land.marginAt(x,y-40)<=0) continue;
    if(land.marginAt(x,y-6)>0) {pixel(ctx,x,y,2,2,hash(x,y)<.5?cfg.moss[0]:cfg.moss[1]);continue;}
    const block=vnoise(x*.035,y*.06), crack=vnoise(x*.42+y*.03,y*.045), ledge=vnoise(x*.02,y*.3), fine=hash(x,y);
    if(block>.62) pixel(ctx,x,y,2,2,'#c4d0cb26');
    else if(block<.36) pixel(ctx,x,y,2,2,'#1c2b3030');
    if(crack<.1) pixel(ctx,x,y,2,2,'#1f2c31aa');
    else if(crack<.17) pixel(ctx,x+1,y,1,2,'#b8c7c344');
    if(ledge>.78 && fine<.5) pixel(ctx,x,y,2,1,'#c9d6d055');
    else if(ledge>.78) pixel(ctx,x,y+1,2,1,'#1c2b3040');
    if(fine>.995) pixel(ctx,x,y,4,2,'#5f8a66b0');
  }
  const shades=cfg.shades, dry=cfg.surface==='seal';
  for(let n=0;n<(dry?410:620);n++) {
    const x=area.x+random()*area.w,y=area.y+random()*area.h;
    if(land.marginAt(x,y)<10 || land.onRoad(x,y) || nearCourt(x,y,22) || nearPool(x,y,14) || nearBed(x,y,8)) continue;
    const tone=shades[n%3];
    ellipse(ctx,'#2a493a55',x,y+1,6.5,2);
    const blades=5+Math.floor(random()*4);
    for(let b=0;b<blades;b++) {
      const lean=(b-blades/2)*1.5+(random()-.5)*2,height=4+random()*5,bx=x+(b-blades/2)*1.2;
      detailLine(ctx,bx,y,bx+lean,y-height,tone[b%2]);
      pixel(ctx,bx+lean,y-height,1,1,tone[2]);
    }
    if(!dry && n%9===0) {        // hoa dại: thân, cánh bốn hướng, nhụy
      const fx=x+4+random()*6,fy=y-2,petal=['#f6f1e4','#f2d36f','#e8a9c0','#b9a8ea'][Math.floor(random()*4)];
      pixel(ctx,fx,fy,1,4,'#2f5a42');
      pixel(ctx,fx-1,fy-2,3,1,petal);pixel(ctx,fx,fy-3,1,3,petal);
      pixel(ctx,fx,fy-2,1,1,'#f3c64c');
    }
    if(n%(dry?6:13)===0) {       // đá nhỏ nằm trong cỏ
      ellipse(ctx,'#2a493a66',x+8,y+3,4.5,1.6);
      ellipse(ctx,dry?'#6f6c7a':'#7d8a85',x+8,y+1,3.6,2.2);
      ellipse(ctx,dry?'#9893a1':'#b4bfb6',x+7,y,2.2,1.2);
    }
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
          if(land.marginAt(px,py)<4 || nearCourt(px,py,8) || nearPool(px,py,6) || nearBed(px,py,5)) continue;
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
export function drawSwordLanding(ctx,c=islandCompounds.sword.court,tiles=['#b0b29d','#bdbea7','#a2a791','#b6b8a2']) {
  const {x,y:cy,ry}=c, top=cy+ry+14;
  for(let step=0;step<3;step++) {
    const w=74+step*14, y=top+step*8, left=x-w/2;
    pixel(ctx,left-2,y+7,w+4,3,'#4b5a4d66');
    pixel(ctx,left-1,y-1,w+2,9,'#e2d7a6');
    pixel(ctx,left,y,w,8,'#7d8574');
    for(let px=left+(step%2?-12:0);px<left+w;px+=24) {
      const a=Math.max(left,px+1),b=Math.min(left+w,px+23);
      if(b<=a) continue;
      pixel(ctx,a,y,b-a,7,tiles[(Math.floor(px/24)+step)%4]);
      pixel(ctx,a,y,b-a,1,'#fff8d969');
      pixel(ctx,a,y+7,b-a,1,'#2d4f5a55');
    }
  }
}
