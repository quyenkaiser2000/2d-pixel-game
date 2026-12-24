import {spellFrame} from './lotus-fx.js';
import {createTreasureArt,ease,span} from './treasure-art.js';

/* Băng Tâm Kính: kính vỡ trên đầu mục tiêu, hoa băng bùng lên quanh chân. Người dùng được khiên băng 5 giây. */
export const mirrorId='bang-kinh';
const art=createTreasureArt('bk',{guong:[128,128,8,64,64],vo:[240,240,5,120,108],phep:[360,300,6,180,202],
  khien:[154,179,8,77,149],nut:[154,179,5,77,149],tan:[250,230,5,125,179]});
export const loadIceMirrorArt=art.load;
export const readyIceMirrorArt=art.ready;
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

// Cùng tỉ lệ và điểm neo ở chân cho vòm, vết nứt và các mảnh vỡ.
const wardSize=.75, splitTime=.16;
export const iceFade=.35;
export function drawIceWard(g,ward,now,{reduced,held,gone,seconds}) {
  g.imageSmoothingEnabled=false;
  const active=ward.amount>0, breaking=!active && ward.broke && !reduced;
  if (!active && !breaking) {
    const fade=span(gone,0,iceFade);
    return art.cell(g,'khien',0,1-fade,wardSize,{lift:reduced ? 0 : 10*fade});
  }
  // Hai khung đầu của tấm mảnh vỡ là vòm cũ. Chỉ dùng các mảnh đã tách rời.
  if (breaking && gone>=splitTime) {
    const frame=2+Math.floor((gone-splitTime)/.075);
    if (frame<10) art.cell(g,'tan',frame,1,wardSize);
    return;
  }
  const impact=reduced ? Infinity : breaking ? gone : now-ward.hit;
  if (held<.3 && !reduced && impact>held) {
    return art.cell(g,'tan',9-Math.floor(held/.0375),.9,wardSize);
  }
  const beat=reduced ? 0 : Math.floor(held*9)%16;
  const frame=beat<8 ? beat : 0;
  const waning=reduced || breaking ? 0 : span(held,seconds-.9,seconds)*(.18+.15*Math.sin(held*15));
  art.cell(g,'khien',frame,1-waning,wardSize);
  if (impact<.2) {
    g.globalCompositeOperation='lighter';
    art.cell(g,'khien',frame,.92*(1-impact/.2),wardSize);
    g.globalCompositeOperation='source-over';
  }
  if (impact<.72) {
    // Lúc cạn khiên, kéo vết nứt tới tận mép trước khi vỡ. Đòn nhẹ chỉ nứt một phần rồi liền lại.
    const cut=Math.min(breaking ? 4 : 2,Math.floor(impact/.025));
    art.cell(g,'nut',cut,breaking ? 1 : .92*(1-span(impact,.16,.72)),wardSize);
  }
}
