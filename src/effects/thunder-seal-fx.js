import {createTreasureArt,ease,span} from './treasure-art.js';

const art=createTreasureArt('la',{an:[192,224,8,96,190],dau:[480,307,4,240,153],set:[256,448,10,128,420],no:[320,224,10,160,170]});
export const loadThunderSealArt=art.load;
const land=.22, rise=.46, bolt=.56;

/* Cửu Tiêu Lôi Phạt: ấn khổng lồ đập xuống, nhấc lên để lại dấu khắc dần trên đất, sét đánh trúng dấu. */
export function drawThunderSeal(g,t,{reduced,layer}) {
  g.imageSmoothingEnabled=false;
  if (layer!=='air' && (t>=land || reduced)) {
    art.cell(g,'dau',reduced ? 7 : Math.min(7,Math.floor((t-land)/.05)),1-ease(span(t,1.2,1.55)),.56);
    if (t>=bolt && t<bolt+.35 && !reduced) {
      g.globalCompositeOperation='lighter';
      art.cell(g,'dau',7,1-(t-bolt)/.35,.56);
      g.globalCompositeOperation='source-over';
    }
  }
  if (layer==='ground') return;
  if (reduced) return art.cell(g,'set',2,1,.55);
  const beat=Math.floor(t*14)%8;
  if (t<rise+.26) {
    const fall=span(t,0,land)**2, gone=ease(span(t,rise,rise+.26)), lift=270*(1-fall)+70*gone;
    if (t<land) for (const [step,opacity] of [[72,.2],[36,.4]]) art.cell(g,'an',beat,opacity,.72,{lift:lift+step*fall});
    // Chạm đất thì nẩy nhẹ một cái.
    const jolt=t>land ? Math.sin((t-land)*46)*3*Math.exp(-(t-land)*12) : 0;
    art.cell(g,'an',beat,1-gone,.72,{lift:lift+Math.abs(jolt)});
    if (t>=land && t<land+.09) {
      g.globalCompositeOperation='lighter';
      art.cell(g,'an',beat,.8*(1-(t-land)/.09),.72,{lift});
      g.globalCompositeOperation='source-over';
    }
  }
  const crash=Math.floor((t-land)/.065), flash=Math.floor((t-bolt)/.06);
  if (crash>=0 && crash<10) art.cell(g,'no',crash,1,.95);
  if (flash>=0 && flash<10) art.cell(g,'set',flash,1,.62);
}
