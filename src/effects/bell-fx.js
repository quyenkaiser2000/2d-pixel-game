import {activeArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';

/* Huyền Kim Chung. Hình vẽ tay trong assets/effects/phap-bao: thân chuông, hoa văn khắc dần, chuông ánh sáng, vỡ, sóng âm.
   Lúc bấm: chuông úp xuống, khắc hoa văn, sóng âm lan ra. Sau đó chuông ánh sáng ở lại quanh người đúng bằng thời gian còn khiên. */
export const bellId='huyen-chung';
const sheets={than:[192,224,8],van:[192,224,8],khien:[192,224,8],vo:[288,256,12],am:[640,410,4]};
// Tâm miệng chuông trong từng ô, đặt trùng chỗ chân nhân vật.
const anchors={than:[96,186],van:[96,186],khien:[96,186],vo:[144,200],am:[320,205]};
const size=.78, land=.28, shieldAt=.62, shieldSeconds=5;
const images=new Map();
const span=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
const ease=t=>t*t*(3-2*t);

function sheet(name) {
  if (typeof Image==='undefined') return;
  if (!images.has(name)) {
    const image=new Image();
    image.src=new URL(`../../assets/effects/phap-bao/chung-${name}.webp`,import.meta.url).href;
    images.set(name,image);
  }
  return images.get(name);
}
export function loadBellArt() { for (const name in sheets) sheet(name); }

function cell(g,name,frame,opacity,scale=size,lift=0) {
  const image=sheet(name), [w,h,columns]=sheets[name], [ax,ay]=anchors[name];
  if (!(opacity>0) || !image?.complete || !image.naturalWidth) return;
  const alpha=g.globalAlpha;
  g.globalAlpha=alpha*Math.min(1,opacity);
  g.drawImage(image,frame%columns*w,Math.floor(frame/columns)*h,w,h,-ax*scale,-ay*scale-lift,w*scale,h*scale);
  g.globalAlpha=alpha;
}
const bellScale=level=>.80+.04*Math.max(1,Math.min(maxArtifactLevel,level));

// Gốc toạ độ ở chân người thi triển. alone: màn xem trước, không có khiên thật vẽ tiếp theo.
export function drawBellCast(g,t,{reduced,alone}) {
  g.imageSmoothingEnabled=false;
  if (reduced) {
    cell(g,'than',0,.55);
    cell(g,'van',7,1);
    return;
  }
  for (const start of [land,land+.2]) {
    const u=(t-start)/.8;
    if (u>=0 && u<1) cell(g,'am',Math.min(9,Math.floor(u*10)),1,.62);
  }
  const fall=span(t,0,land)**2, lift=230*(1-fall), after=t-land;
  const beat=Math.floor(t*12)%8, solid=1-ease(span(t,shieldAt,shieldAt+.4));
  g.save();
  // Chạm đất thì ngân: thân chuông rung nhẹ rồi lặng.
  if (after>0) g.rotate(Math.sin(after*34)*.035*Math.exp(-after*4.5));
  if (after<0) for (const [step,opacity] of [[64,.18],[32,.36]]) cell(g,'than',beat,opacity,size,lift+step*fall);
  cell(g,'than',beat,solid,size,lift);
  if (after>=0) {
    const cut=Math.min(7,Math.floor(after/.055)), shine=1-ease(span(t,1.05,1.4));
    cell(g,'van',cut,shine);
    g.globalCompositeOperation='lighter';
    cell(g,'van',cut,shine*.8*(1-span(after,.4,.75)));
    if (after<.12) cell(g,'than',beat,.7*(1-after/.12));
    g.globalCompositeOperation='source-over';
    if (alone) drawLightBell(g,Math.floor(t*9)%8,span(t,shieldAt,shieldAt+.25),size);
  }
  g.restore();
}

// Chuông ánh sáng: thân đồng mờ cho có khối, nét sáng chạy bên trên, vẫn thấy rõ người bên trong.
function drawLightBell(g,beat,opacity,scale,lift=0,pulse=0) {
  cell(g,'than',beat,opacity*(.25+.05*pulse),scale,lift);
  g.globalCompositeOperation='lighter';
  cell(g,'van',7,opacity*(.24+.16*pulse),scale,lift);
  g.globalCompositeOperation='source-over';
  cell(g,'khien',beat,opacity,scale,lift);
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

export function drawBellWard(g,hero,project,now,reduced) {
  const treasure=activeArtifact(hero.player?.equipment);
  if (treasure?.id!==bellId) { hero.wardFx=undefined; return; }
  loadBellArt();
  const ward=trackBellWard(hero,now), held=now-ward.since, gone=now-ward.end;
  const active=ward.amount>0;
  if (!active && !(gone<.8)) return;
  const [x,y]=project(hero.x,hero.y), scale=bellScale(treasure.level);
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.imageSmoothingEnabled=false;
  const beat=reduced ? 0 : Math.floor(now*9)%8;
  if (active) {
    // Sắp hết giờ thì nhấp nháy.
    const waning=reduced ? 0 : span(held,shieldSeconds-.9,shieldSeconds-.6)*(.35+.35*Math.sin(now*22));
    const shown=span(held,shieldAt,shieldAt+.25)*(1-waning), hit=reduced ? 1 : span(now-ward.hit,0,.26);
    drawLightBell(g,beat,shown,size*(1+.05*(1-hit)),0,reduced ? 0 : .5+.5*Math.sin(now*3));
    if (hit<1) {
      g.globalCompositeOperation='lighter';
      cell(g,'khien',beat,1-hit,size*(1+.05*(1-hit)));
      cell(g,'van',7,1-hit);
    }
  } else if (ward.broke && !reduced) cell(g,'vo',Math.min(11,Math.floor(gone/.065)),1);
  else drawLightBell(g,beat,1-span(gone,0,.35),size,14*span(gone,0,.35));
  g.restore();
}
