import {createTreasureArt,ease,span} from './treasure-art.js';

const art=createTreasureArt('tl',{bau:[128,128,8,64,118],phep:[360,300,6,180,202]});
export const loadLotusArt=art.load;
const bloom=.24, full=.74, fade=1.06;

/* Khung của tấm phép: 0-11 nét chạy dần, 12-16 sáng chạy dọc nét, 17-23 tan thành đốm bay lên. */
export function spellFrame(t,start,done,end) {
  if (t<start) return -1;
  if (t<done) return Math.min(11,Math.floor((t-start)/(done-start)*12));
  if (t<end) return 12+Math.floor((t-done)/.065)%5;
  return Math.min(23,17+Math.floor((t-end)/.072));
}

/* Thanh Liên Tái Sinh: đài sen ngọc hạ xuống chân, tan thành ánh sáng, nét sáng vẽ dần đóa sen lớn quanh người.
   Tất cả vẽ trước mọi nhân vật nên không che người. */
export function drawLotus(g,t,{reduced,layer}) {
  g.imageSmoothingEnabled=false;
  if (layer==='air') return;
  const frame=reduced ? 11 : spellFrame(t,bloom,full,fade);
  if (frame>=0) art.cell(g,'phep',frame,1,.88);
  const burst=1-span(t,full,full+.2);
  if (t>=full && burst>0 && !reduced) {
    g.globalCompositeOperation='lighter';
    art.cell(g,'phep',11,burst*.7,.88);
    g.globalCompositeOperation='source-over';
  }
  if (reduced || t>=bloom+.16) return;
  const fall=ease(span(t,.06,bloom)), gone=span(t,bloom,bloom+.16), lift=128*(1-fall);
  art.cell(g,'bau',Math.floor(t*26)%8,1-gone,.62+.1*gone,{lift});
  if (gone>0) {
    g.globalCompositeOperation='lighter';
    art.cell(g,'bau',0,(1-gone)*.8,.62+.16*gone,{lift});
    g.globalCompositeOperation='source-over';
  }
}
