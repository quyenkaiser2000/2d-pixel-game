import {createTreasureArt,ease,span} from './treasure-art.js';

const art=createTreasureArt('la',{
  an:[192,224,8,96,190], dau:[384,246,4,192,123],
  set:[180,400,6,90,392], no:[340,166,5,170,134]
});
export const loadThunderSealArt=art.load;
const land=.22, rise=.30, lifted=.49, strike=.56;

// Dấu triện lan từ tâm ra bốn ngọn lôi vân. Khi sét rút, nét trong tắt trước.
function drawImprint(g,t,reduced) {
  if (t<land && !reduced) return;
  if (reduced) return art.cell(g,'dau',7,.86,.62);
  let frame;
  if (t<strike) frame=Math.floor(6*span(t,land,strike));
  else if (t<.96) frame=6+Math.floor(4*span(t,strike,.96));
  else frame=10+Math.min(5,Math.floor((t-.96)/.085));
  art.cell(g,'dau',frame,1-ease(span(t,1.18,1.51)),.62);
}

function dropSeal(g,t,preview) {
  const fall=span(t,0,land)**2, lift=ease(span(t,rise,lifted));
  const height=(preview ? 58 : 216)*(1-fall)+lift*55;
  const beat=Math.floor(t*16)%8;
  if (t<land) art.cell(g,'an',beat,.24*fall,.56,{lift:height+24*fall});
  const bounce=t>land ? 4*Math.sin(Math.PI*span(t,land,rise)) : 0;
  art.cell(g,'an',beat,1-lift,.56,{lift:height+bounce});
}

// Hai nhịp chạm đất dùng chung tia lửa. Cú đóng ấn nhẹ hơn cú sét chính.
function sparks(g,elapsed,size,alpha) {
  const frame=Math.floor(elapsed/.046);
  if (frame>=0 && frame<10) art.cell(g,'no',frame,alpha,size);
}

function lightning(g,t,preview) {
  const elapsed=t-strike;
  if (elapsed<-.08 || elapsed>=.48) return;
  const stretch=preview ? .58 : 1;
  // Tia dẫn, cú đánh chính, một nhánh hồi quang rồi tắt tại cùng tọa độ.
  if (elapsed<0) {
    art.cell(g,'set',elapsed<-.04 ? 0 : 1,.72,.63,{stretch});
  } else {
    const frame=elapsed<.075 ? 2 : elapsed<.16 ? 3 : elapsed<.30 ? 4 : 5;
    const alpha=elapsed<.16 ? 1-.54*span(elapsed,.075,.16) : .86*(1-ease(span(elapsed,.20,.48)));
    art.cell(g,'set',frame,alpha,.63,{stretch});
    sparks(g,elapsed,.76,1);
  }
}

export function drawThunderSeal(g,t,{reduced,layer,alone}) {
  g.imageSmoothingEnabled=false;
  // Khung Xem chiêu chỉ rộng 240, cao 200 và còn 44 điểm dưới chân.
  if (alone) {
    g.translate(0,-22);
    g.scale(.82,.82);
  }
  if (layer!=='air') drawImprint(g,t,reduced);
  if (layer==='ground') return;
  if (reduced) return art.cell(g,'set',3,.85,.63,{stretch:alone ? .58 : 1});
  if (t<lifted) dropSeal(g,t,alone);
  sparks(g,t-land,.38,.7);
  lightning(g,t,alone);
}
