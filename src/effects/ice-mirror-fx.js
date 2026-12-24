import {spellFrame} from './lotus-fx.js';
import {createTreasureArt,ease,span} from './treasure-art.js';

/* Băng Tâm Kính: kính vỡ trên đầu mục tiêu, hoa băng bùng lên quanh chân. Người dùng được khiên băng 5 giây. */
export const mirrorId='bang-kinh';
const art=createTreasureArt('bk',{guong:[128,128,8,64,64],vo:[240,240,5,120,108],phep:[360,300,6,180,202],
  khien:[154,179,8,77,149],tan:[250,230,5,125,179]});
export const loadIceMirrorArt=art.load;
const crack=.26, bloom=.36, full=.8, fade=1.08, height=118;

export function drawIceMirror(g,t,{reduced,layer}) {
  g.imageSmoothingEnabled=false;
  if (layer!=='air') {
    const frame=reduced ? 11 : spellFrame(t,bloom,full,fade);
    if (frame>=0) art.cell(g,'phep',frame,1,.88);
    if (t>=full && t<full+.18 && !reduced) {
      g.globalCompositeOperation='lighter';
      art.cell(g,'phep',11,.6*(1-(t-full)/.18),.88);
      g.globalCompositeOperation='source-over';
    }
  }
  if (layer==='ground' || reduced) return;
  if (t<crack) art.cell(g,'guong',Math.floor(t*30)%8,1,.4+.42*ease(span(t,0,.16)),{lift:height});
  else if (t<crack+.6) art.cell(g,'vo',Math.min(9,Math.floor((t-crack)/.06)),1,.82,{lift:height});
}

// Khiên băng quanh người, vẽ sau khi vẽ người. ward do trackWard ghi lại.
export function drawIceWard(g,ward,now,{reduced,held,gone,seconds}) {
  g.imageSmoothingEnabled=false;
  if (ward.amount>0) {
    // Mảnh băng bay về ghép thành khiên.
    if (held<.3 && !reduced) return art.cell(g,'tan',Math.max(2,9-Math.floor(held/.0375)),.9,1);
    const waning=reduced ? 0 : span(held,seconds-.9,seconds-.6)*(.35+.35*Math.sin(now*22));
    const hit=reduced ? 1 : span(now-ward.hit,0,.26), beat=reduced ? 0 : Math.floor(now*7)%16;
    const frame=beat<8 ? beat : 0, swell=1+.05*(1-hit);
    art.cell(g,'khien',frame,1-waning,swell);
    if (hit<1) {
      g.globalCompositeOperation='lighter';
      art.cell(g,'khien',frame,1-hit,swell);
      g.globalCompositeOperation='source-over';
    }
  } else if (ward.broke && !reduced) art.cell(g,'tan',Math.min(9,Math.floor(gone/.065)),1,1);
  else art.cell(g,'khien',0,1-span(gone,0,.35),1,{lift:14*span(gone,0,.35)});
}
