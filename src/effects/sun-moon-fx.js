import {createTreasureArt,ease,span} from './treasure-art.js';

const art=createTreasureArt('nn',{nhat:[160,160,8,80,80],nguyet:[160,160,8,80,80],thuc:[224,224,10,112,112],
  cot:[192,448,8,96,416],dat:[480,307,4,240,153]});
export const loadSunMoonArt=art.load;
const high=130, merge=.36, strike=.5;

/* Nhật Nguyệt Đồng Huy: trận đồ vẽ dần trên đất, nhật và nguyệt xoay vào nhau thành nhật thực rồi giáng cột sáng. */
export function drawSunMoon(g,t,{reduced,layer}) {
  g.imageSmoothingEnabled=false;
  const beat=Math.floor(t*12)%8;
  if (layer!=='air') {
    art.cell(g,'dat',reduced ? 7 : Math.min(7,Math.floor(t/.06)),1-ease(span(t,1.15,1.55)),.6);
    if (t>=strike && t<strike+.3 && !reduced) {
      // Cột sáng chạm đất thì trận đồ bừng lên.
      g.globalCompositeOperation='lighter';
      art.cell(g,'dat',7,1-(t-strike)/.3,.6*(1+.12*(t-strike)/.3));
      g.globalCompositeOperation='source-over';
    }
  }
  if (layer==='ground') return;
  if (reduced) return art.cell(g,'thuc',6,1,.72,{lift:high});
  if (t<merge+.08) {
    // Hai luân bay nửa vòng quanh nhau rồi nhập một.
    const u=ease(span(t,0,merge)), reach=96*(1-u), angle=Math.PI*(1.15*u), shown=span(t,0,.08)*(1-span(t,merge-.03,merge+.08));
    for (const [name,side] of [['nguyet',1],['nhat',-1]]) {
      const x=side*Math.cos(angle)*reach, y=side*Math.sin(angle)*reach*.5;
      for (const [back,opacity] of [[.12,.18],[.06,.34]]) {
        const v=Math.max(0,u-back), r=96*(1-v), a=Math.PI*1.15*v;
        art.cell(g,name,beat,shown*opacity,.6,{x:side*Math.cos(a)*r,lift:high-side*Math.sin(a)*r*.5});
      }
      art.cell(g,name,beat,shown,.6,{x,lift:high-y});
    }
  }
  if (t>=strike) {
    const frame=Math.floor((t-strike)/.075);
    // Cột sáng nối từ nhật thực xuống đất.
    if (frame<8) art.cell(g,'cot',frame,1,.62,{tall:high/.62});
  }
  if (t>=merge-.04) {
    const u=t-merge+.04, frame=u<.12 ? Math.floor(u/.04) : 3+Math.floor((u-.12)/.12);
    if (frame<10) art.cell(g,'thuc',frame,1,.72,{lift:high});
  }
}
