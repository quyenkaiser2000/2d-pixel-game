// Equipment icons and the character sheet share the same sword artwork.
// Points are measured along and across the blade, relative to the grip.
const color = hex => hex.match(/../g).map(h=>Number.parseInt(h,16));
const ink=color('100f25'), pewter=color('403145'), white=color('fffef2');
const bronze=color('844024'), gold=color('efa642'), sun=color('fff2a6');
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
export const swordProfiles = {
  pine:   [[9,4],[15,4],[18,3],[52,3],[64,0]],
  wind:   [[9,5],[18,4],[23,2],[46,3],[53,2],[64,0]],
  fang:   [[8,3],[16,6],[19,4],[21,5],[25,3],[44,4],[57,3],[64,0]],
  frost:  [[8,4],[17,6],[24,3],[38,3],[49,4],[64,0]],
  lotus:  [[9,3],[16,6],[24,3],[42,2],[51,4],[64,0]],
  wave:   [[8,4],[18,5],[25,3],[33,4],[42,3],[55,3],[64,0]],
  dune:   [[9,6],[15,7],[22,6],[26,4],[29,5],[51,5],[57,4],[64,0]],
  bamboo: [[8,4],[19,3],[21,4],[23,3],[37,3],[39,4],[41,3],[54,3],[64,0]],
  ice:    [[8,4],[16,7],[21,4],[26,5],[29,3],[44,3],[52,5],[64,0]],
  flame:  [[8,7],[17,6],[21,4],[24,6],[31,3],[35,5],[43,3],[46,4],[64,0]],
  moon:   [[9,4],[16,6],[23,4],[34,3],[46,4],[55,3],[64,0]],
  tide:   [[8,5],[16,7],[20,5],[32,4],[47,5],[55,3],[64,0]],
  storm:  [[8,4],[17,7],[23,3],[30,5],[37,3],[42,4],[47,2],[56,3],[64,0]],
  sun:    [[8,5],[16,8],[23,5],[28,4],[36,5],[44,4],[52,5],[64,0]],
  thunder:[[8,5],[16,8],[21,4],[27,6],[31,3],[38,5],[42,3],[49,5],[53,2],[64,0]],
  tomb:   [[8,5],[15,7],[20,6],[25,6],[26,4],[28,6],[41,6],[42,5],[44,6],[55,5],[64,0]],
  origin: [[8,4],[17,7],[23,4],[33,3],[45,4],[54,3],[64,0]]
};

// Năm hành khảm dọc thân Kiếm Hỗn Nguyên: Kim, Mộc, Thủy, Hỏa, Thổ.
const fiveGems=['ffd75e','5ce08a','4fb8ff','ff6a4a','d99a4e'].map(color);

export function swordPalette({bladeColors, light, motif}) {
  const [dark,mid,edge]=bladeColors;
  // Existing icons encode a zero red channel followed by the middle four
  // digits of the #rrggbb light. Keep the gem distinct from the aura.
  const fine=['thunder','tomb','origin'].includes(motif);
  const gem=fine ? color(light.slice(1)) : [0,...color(light.slice(2,6))];
  const silver=['fang','wave','frost','ice','storm','tomb'].includes(motif);
  const base=silver ? pewter : bronze, metal=silver ? color('9abad8') : gold;
  const gleam=silver ? white : sun;
  const shadow=mix(dark,ink,.55), bright=mix(mid,edge,.52);
  const deep=['dune','flame','tide','thunder'].includes(motif);
  return {dark,mid,edge,gem,base,metal,gleam,shadow,bright,ink,gold,white,deep};
}

export function paintSwordDetails({motif,bladeLength}, palette, {line,poly,jewel}) {
  const {dark,mid,edge,gem,base,metal,gleam,shadow,bright,gold,white} = palette;
  // Inlaid runes along the blade.
  line(dark,11,0,21,-2,32,0,20,2,11,0);
  line(metal,11,0,19,-2,28,0,19,2,11,0);
  line(gem,14,0,40,0);
  if(motif==='storm') line(white,16,1,33,-2,30,2,46,-1,44,1,58,0);
  if(motif==='flame') line(gem,16,-3,25,2,30,0,34,2,43,-1,47,1,59,0);
  if(motif==='bamboo') for(const u of [21,39]) line(gleam,u,-3,u,3);
  if(motif==='thunder') line(gem,18,-2,27,3,31,-1,38,3,43,-2,50,1,61,0);
  // Vết mẻ của thanh kiếm đã chôn ngàn năm, còn linh quang chạy trong kẽ nứt.
  if(motif==='tomb') {line(shadow,30,4,34,1,33,-1,38,-4);line(gem,46,3,49,0,48,-2,52,-3);}
  if(motif==='origin') fiveGems.forEach((stone,i)=>{ const u=24+i*7; poly(stone,u-2.4,0,u,-1.8,u+2.4,0,u,1.8); line(white,u-1,-.7,u,-.7); });
  else if(bladeLength>=23) {
    jewel(21,0,3,gem);
    line(gleam,42,0,47,-2,51,0,47,2,42,0);
    line(white,46,0,57,0);
  }
  // Wrapped handle and faceted counterweight.
  poly(shadow,-13,-2,9,-2,9,2,-13,2);
  line(base,-10,1,8,1);
  for(let u=-8;u<6;u+=4) line(metal,u,-1.7,u+2,1.7);
  line(gleam,-10,-2,5,-2);
  jewel(-11,0,4,gem);
  for(const s of [-1,1]) {
    const wing=(c,...p)=>poly(c,...p.map((n,i)=>i%2?s*n:n));
    const trace=(c,...p)=>line(c,...p.map((n,i)=>i%2?s*n:n));
    switch(motif) {
      case 'sun':
        for(const [u,v] of [[1,13],[8,18],[19,16],[28,11]]) {
          wing(base,6,4,u,v,17,5);trace(gleam,7,4,u,v);
        }
        wing(metal,3,5,11,14,22,6,13,9);
        trace(white,5,6,11,13,20,7);
        break;
      case 'moon':
        wing(metal,18,4,21,11,17,16,9,17,2,12,8,14,15,13,18,10);
        trace(gleam,2,12,9,17,16,16,21,10);
        wing(bright,9,4,15,8,12,12,11,8);
        break;
      case 'wave': case 'tide':
        wing(dark,4,4,3,13,9,10,19,15,29,11,17,10,12,5);
        wing(bright,5,5,4,12,10,8,20,14,26,12,17,11,11,6);
        trace(edge,4,12,10,8,19,14,25,12);
        if(motif==='tide') trace(gold,9,12,15,17,22,16,32,9);
        break;
      case 'bamboo':
        wing(dark,4,3,1,14,6,11,10,4,15,11,25,14,17,6);
        wing(mid,4,4,2,13,8,5,16,9,22,12,16,5);
        trace(gem,2,13,7,5,15,7,23,13);
        trace(gleam,11,4,18,3,25,5);
        break;
      case 'lotus': case 'wind':
        wing(dark,4,2,2,9,6,14,10,7,13,10,23,8,18,4);
        wing(bright,5,3,5,12,9,6,19,8,15,5);
        trace(edge,5,12,9,5,22,8);
        if(motif==='lotus') wing(gem,10,7,11,13,15,16,15,11);
        break;
      case 'thunder':
        wing(dark,1,8,7,6,8,18,15,10,17,18,31,7,17,7,9,2);
        wing(mid,3,8,8,5,10,16,15,8,18,15,27,7,15,6,9,3);
        trace(gem,3,8,9,5,10,16,16,8,18,16,29,7);
        trace(white,9,6,11,12);
        break;
      case 'tomb':
        // Mỗi bên chắn tay là một lưỡi kiếm cụt.
        wing(shadow,5,4,4,17,7,20,10,17,11,4);
        wing(bright,6,5,6,16,7,18,8,16,9,5);
        wing(dark,12,5,13,12,25,8,21,5);
        trace(edge,7,6,7,17);
        trace(gem,14,10,22,7);
        break;
      case 'origin':
        // Hai vòng Hỗn Nguyên ôm lấy ngọc chuôi.
        wing(gold,4,5,2,11,6,15,12,15,17,11,14,11,10,12,7,11,7,6);
        trace(gleam,4,6,3,11,7,14,12,14,16,11);
        wing(dark,14,5,18,11,27,14,34,11,27,10,22,5);
        wing(bright,15,5,20,10,27,12,31,11,25,9,20,5);
        trace(white,17,7,21,11,28,12);
        break;
      case 'storm': case 'flame':
        wing(dark,1,9,8,6,10,16,16,11,14,15,29,8,16,8,8,2);
        wing(mid,3,9,9,5,11,14,16,10,25,9,14,8,9,3);
        trace(gem,3,9,10,5,11,13,16,9,26,9);
        if(motif==='flame') wing(metal,15,6,26,8,34,6,23,5);
        break;
      case 'fang':
        wing(base,5,4,4,11,8,14,7,8,14,10,21,5);
        wing(edge,6,5,5,10,7,13,7,7,13,8,17,5);
        trace(metal,10,5,13,6,21,4);
        break;
      case 'ice': case 'frost':
        wing(dark,4,4,6,12,12,16,11,10,20,10,24,7,12,5);
        wing(bright,5,5,7,11,11,14,10,8,22,8);
        trace(white,5,5,10,8,11,14);
        if(motif==='ice') {
          wing(mid,12,6,15,15,18,8,30,12,23,6);
          trace(edge,15,14,16,7,28,11);
        }
        break;
      case 'dune':
        wing(base,4,4,1,14,8,12,13,15,22,9,12,11,10,4);
        trace(gold,2,13,8,10,13,13,22,9);
        break;
    }
    wing(shadow,3,0,5,9,10,11,8,8,16,4,19,0);
    wing(base,4,0,6,8,9,10,8,6,14,4,17,0);
    trace(metal,6,9,7,5,15,3,18,0);
    trace(gleam,3,0,5,6,8,10);
    if(bladeLength>21) jewel(8,9*s,2,gem);
  }
  jewel(8,0,bladeLength>22?6:5,gem);
}
