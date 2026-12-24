import {activeArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';
import {drawIceWard,loadIceMirrorArt,mirrorId} from './ice-mirror-fx.js';
import {createTreasureArt,ease,span} from './treasure-art.js';

/* Huyền Kim Chung. Hình vẽ tay trong assets/effects/phap-bao: thân chuông, hoa văn khắc dần, chuông ánh sáng, vỡ, sóng âm.
   Lúc bấm: chuông úp xuống, khắc hoa văn, sóng âm lan ra. Sau đó chuông ánh sáng ở lại quanh người đúng bằng thời gian còn khiên. */
export const bellId='huyen-chung';
// Neo ở tâm đáy chuông, đặt trùng chỗ chân nhân vật.
const art=createTreasureArt('chung',{than:[192,224,8,96,186],van:[192,224,8,96,186],khien:[192,224,8,96,186],
  vo:[288,256,12,144,200],am:[512,368,2,256,184]});
export const loadBellArt=art.load;
const size=.78, land=.28, shieldAt=.62;
export const shieldSeconds=5;
const cell=(g,name,frame,opacity,scale=size,lift=0)=>art.cell(g,name,frame,opacity,scale,{lift});
export const wardScale=level=>.80+.04*Math.max(1,Math.min(maxArtifactLevel,level));

// Bốn khung giữ cùng tâm sóng, chỉ thay đổi ánh sao. Vành sóng nở liên tục từ miệng chuông.
function drawResonance(g,elapsed,preview) {
  for (let i=0;i<2;i++) {
    const u=(elapsed-i*.2)/.8;
    if (u<0 || u>=1) continue;
    const radius=.24+(preview ? .36 : .56)*(1-(1-u)**1.6);
    const strength=(i===0 ? 1 : .79)*(1-ease(span(u,.45,1)));
    cell(g,'am',Math.floor(u*12)%4,strength,radius);
  }
}

/* Nhìn từ trên xuống nên chuông úp kín tới vành dưới, người ở bên trong: cả chuông vẽ sau khi vẽ người, úp xong thì thân
   trong dần. front: false vẽ trước khi vẽ người (chỉ có sóng âm trên đất), true vẽ sau. */
function drawBell(g,t,front,{beat,shown=1,swell=size,lift=0,pulse=0,flash=0,reduced,preview=false}) {
  const fall=reduced ? 1 : span(t,0,land)**2, after=t-land;
  const high=lift+(preview ? 82 : 230)*(1-fall), solid=reduced ? 0 : 1-ease(span(t,land+.14,shieldAt+.12)), calm=1-solid;
  if (!front) {
    if (!reduced) drawResonance(g,after,preview);
    return;
  }
  g.save();
  // Chạm đất thì ngân: thân chuông rung nhẹ rồi lặng.
  if (after>0 && after<1.2 && !reduced) g.rotate(Math.sin(after*34)*.035*Math.exp(-after*4.5));
  if (after<0 && !reduced) for (const [step,opacity] of [[64,.18],[32,.36]]) cell(g,'than',beat,opacity,swell,high+step*fall);
  cell(g,'than',beat,shown*(solid+calm*(.13+.03*pulse)),swell,high);
  if (after>=0) {
    const cut=reduced ? 7 : Math.min(7,Math.floor(after/.055));
    cell(g,'van',cut,solid,swell,high);
    g.globalCompositeOperation='lighter';
    cell(g,'van',cut,shown*solid*.8,swell,high);
    if (after<.12 && !reduced) cell(g,'than',beat,.27*(1-after/.12),swell,high);
    g.globalCompositeOperation='source-over';
  }
  cell(g,'khien',beat,calm*shown*(.85+.15*pulse),swell,high);
  if (flash>0) {
    g.globalCompositeOperation='lighter';
    cell(g,'khien',beat,flash,swell,high);
    g.globalCompositeOperation='source-over';
  }
  g.restore();
}

// Trong trận, chuông do drawBellWard vẽ theo khiên thật. Ở đây chỉ vẽ cho màn xem trước.
export function drawBellCast(g,t,{reduced,alone}) {
  if (!alone) return;
  g.imageSmoothingEnabled=false;
  // Chừa chỗ cho mép dưới của cả hai đợt sóng trong khung Xem chiêu.
  g.translate(0,-36);
  g.scale(.75,.75);
  for (const front of [false,true]) drawBell(g,t,front,{beat:reduced ? 0 : Math.floor(t*9)%8,reduced,preview:true});
}

// Lượng khiên đang còn: người khác lấy từ máy chủ, mình lấy từ trạng thái pháp bảo.
const wardOf=hero=>hero.artifactWard ?? hero.artifactStatus?.[1] ?? 0;

export function trackBellWard(hero,now) {
  const ward=hero.wardFx ??= {amount:0,since:-Infinity,hit:-Infinity,end:-Infinity,broke:false};
  const amount=wardOf(hero);
  if (amount>0 && !(ward.amount>0)) Object.assign(ward,{since:now,hit:-Infinity,end:-Infinity});
  else if (amount>0 && amount<ward.amount) ward.hit=now;
  // Hết trước hạn là bị phá, còn lại là hết giờ.
  else if (!(amount>0) && ward.amount>0) Object.assign(ward,{end:now,broke:now-ward.since<shieldSeconds-.4});
  ward.amount=amount;
  return ward;
}

// Khiên của Huyền Kim Chung và Băng Tâm Kính. Gọi hai lần, trước và sau khi vẽ người. Gốc toạ độ x, y ở chân nhân vật.
export function drawBellWard(g,hero,x,y,now,reduced,front) {
  const treasure=activeArtifact(hero.player?.equipment);
  const ice=treasure?.id===mirrorId;
  if (!ice && treasure?.id!==bellId) { hero.wardFx=undefined; return; }
  if (ice) loadIceMirrorArt(); else loadBellArt();
  const ward=trackBellWard(hero,now), held=now-ward.since, gone=now-ward.end;
  const active=ward.amount>0;
  if (!active && !(gone<.8) || ice && !front) return;
  const scale=wardScale(treasure.level), beat=reduced ? 0 : Math.floor(now*9)%8;
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.imageSmoothingEnabled=false;
  if (ice) drawIceWard(g,ward,now,{reduced,held,gone,seconds:shieldSeconds});
  else if (active) {
    // Sắp hết giờ thì nhấp nháy.
    const waning=reduced ? 0 : span(held,shieldSeconds-.9,shieldSeconds-.6)*(.35+.35*Math.sin(now*22));
    const hit=reduced ? 1 : span(now-ward.hit,0,.26), swell=size*(1+.05*(1-hit));
    drawBell(g,held,front,{beat,shown:1-waning,swell,flash:held>land ? 1-hit : 0,pulse:reduced ? 0 : .5+.5*Math.sin(now*3),reduced});
  } else if (ward.broke && !reduced) {
    // Vết nứt chạy trên thân trước, lúc vỡ tung thì lóe sau lưng để vẫn thấy người.
    const frame=Math.min(11,Math.floor(gone/.065));
    if (front===frame<3) cell(g,'vo',frame,1);
  } else {
    const fade=span(gone,0,.35);
    drawBell(g,shieldSeconds,front,{beat,shown:1-fade,lift:14*fade,reduced});
  }
  g.restore();
}
