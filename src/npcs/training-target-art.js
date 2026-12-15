import { canvas, detailLine, ellipse, pixel, polygon } from '../engine/pixels.js';

const trims = {
  sect:    ['#204d47','#387663','#80b890','#acdfac'],
  sword:   ['#152548','#345399','#90b6ff','#79dcff'],
  bamboo:  ['#47482b','#747748','#b0b276','#e1d79c'],
  snow:    ['#253e56','#456785','#8daec8','#cbeaf3'],
  desert:  ['#62362d','#a45139','#df8a5e','#f4ba7a'],
  coastal: ['#213f50','#356978','#73b5b8','#ace6de']
};
const sprites = new Map();
const shoulder = [[-18,-30],[-17,-36],[-13,-38],[-7,-38],[-8,-42],[-6,-47],
  [-3,-50],[4,-50],[8,-46],[9,-42],[7,-38],[14,-38],[18,-34],[18,-28],
  [15,-25],[10,-25],[8,-21],[5,-19],[-6,-19],[-10,-22],[-12,-26],[-15,-27]];

function targetSprite(theme) {
  if (sprites.has(theme)) return sprites.get(theme);
  const [dark,dyed,bright,jade] = trims[theme];
  const art = canvas(44,53);
  const g = art.getContext('2d');
  g.translate(22,52);

  // Wood grain shows between the rope bands and under the padded shoulders.
  polygon(g,'#332d31',[[-5,0],[-5,-25],[6,-25],[5,-8],[5,0]]);
  polygon(g,'#805437',[[-3,0],[-3,-24],[4,-24],[3,-5],[4,0]]);
  detailLine(g,-2,-20,-2,-3,'#be8b55');
  detailLine(g,1,-16,1,-5,'#553a31');
  pixel(g,-5,-14,10,3,'#3f4541');
  pixel(g,-4,-14,7,1,'#a5a28b');

  polygon(g,'#352d33',shoulder);
  polygon(g,'#825735',[[-16,-30],[-15,-35],[-11,-37],[12,-37],[16,-34],[16,-29],
    [14,-27],[9,-27],[7,-22],[4,-20],[-5,-20],[-9,-23],[-10,-28],[-14,-28]]);
  polygon(g,'#b27f49',[[-15,-33],[-12,-36],[13,-36],[15,-33],[10,-31],[-10,-31],[-13,-30]]);
  detailLine(g,-14,-34,-9,-34,'#e0b273');
  detailLine(g,10,-34,14,-33,'#d2a268');
  detailLine(g,-13,-30,-10,-30,'#60442e');
  detailLine(g,11,-29,15,-30,'#60442e');
  for (const x of [-15,-12,11,14]) {
    detailLine(g,x+1,-36,x,-29,'#dab27b',1);
    pixel(g,x,-31,1,1,'#f0ce92');
  }

  polygon(g,'#a87542',[[-7,-42],[-5,-47],[-2,-49],[4,-49],[7,-46],[7,-41],[4,-38],[-4,-38]]);
  polygon(g,'#d8ac69',[[-6,-43],[-4,-47],[1,-48],[5,-46],[3,-43],[-4,-42]]);
  detailLine(g,-4,-46,-1,-47,'#f0d393');
  pixel(g,4,-44,2,5,'#724832');
  polygon(g,dark,[[-7,-42],[7,-42],[7,-39],[4,-37],[-4,-37],[-7,-39]]);
  pixel(g,-6,-42,12,1,bright);
  pixel(g,-1,-41,3,2,'#e9c783');

  polygon(g,dark,[[-11,-34],[-6,-37],[7,-37],[11,-34],[11,-27],[6,-20],[-6,-20],[-10,-25]]);
  polygon(g,dyed,[[-10,-33],[-6,-36],[6,-36],[10,-33],[9,-27],[5,-22],[-5,-22],[-9,-26]]);
  detailLine(g,-8,-33,-5,-35,bright);
  detailLine(g,-8,-27,-6,-24,bright);
  pixel(g,7,-34,2,1,bright);
  polygon(g,'#553c33',[[0,-37],[7,-34],[9,-29],[6,-24],[0,-21],[-6,-24],[-9,-30],[-6,-35]]);
  polygon(g,'#bb935f',[[0,-36],[6,-33],[7,-29],[5,-25],[0,-23],[-5,-25],[-7,-30],[-5,-34]]);
  detailLine(g,-5,-32,-1,-35,'#f0cf8a');
  detailLine(g,2,-25,5,-27,'#88603b');
  polygon(g,dark,[[0,-34],[5,-30],[0,-25],[-5,-30]]);
  polygon(g,jade,[[0,-33],[4,-30],[0,-26],[-4,-30]]);
  polygon(g,dyed,[[0,-30],[4,-30],[0,-26],[-3,-29]]);
  pixel(g,-1,-31,2,1,'#fff0bc');

  // The knot sits over the right shoulder, with the split ends in front of the frame.
  polygon(g,dark,[[11,-32],[15,-31],[14,-25],[15,-20],[12,-22],[10,-20],[10,-27]]);
  polygon(g,dyed,[[12,-32],[14,-31],[13,-25],[14,-22],[12,-24],[11,-22],[11,-28]]);
  pixel(g,11,-32,3,1,bright);
  sprites.set(theme,art);
  return art;
}

function drawBase(ctx,x,y) {
  ellipse(ctx,'#2628355c',x+3,y+2,16,5);
  polygon(ctx,'#373c41',[[x-10,y-3],[x-6,y-6],[x+7,y-6],[x+11,y-3],[x+10,y+2],[x+6,y+4],[x-7,y+4],[x-11,y+1]]);
  polygon(ctx,'#a09b87',[[x-9,y-2],[x-5,y-5],[x+6,y-5],[x+10,y-2],[x+6,y],[x-6,y]]);
  polygon(ctx,'#6c6e69',[[x-9,y],[x-6,y+1],[x+7,y+1],[x+10,y-1],[x+9,y+2],[x+6,y+3],[x-7,y+3]]);
  pixel(ctx,x-4,y-4,8,4,'#4b4943');
  pixel(ctx,x-6,y+1,4,1,'#b6b09a');
  pixel(ctx,x+5,y,2,1,'#837357');
}

function drawContact(ctx, hit, reduced) {
  const {age,heavy,dx,dy,x,y} = hit;
  const flashLife = heavy ? .115 : .085;
  if (age < flashLife) {
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    const fade = 1-age/flashLife;
    ctx.globalAlpha *= fade*(reduced ? .62 : 1);
    if (reduced) {
      polygon(ctx,'#ffe3a1',[[0,-4],[4,0],[0,4],[-4,0]]);
    } else {
      const stretch = (heavy ? 1.28 : 1)*(.78+.22*fade);
      const angle = Math.atan2(dy*.72,dx);
      ctx.rotate(angle);
      ctx.scale(stretch,stretch);
      polygon(ctx,'#dc88475c',[[-11,0],[-4,-4],[0,-10],[4,-5],[20,0],[4,5],[0,10],[-4,4]]);
      polygon(ctx,'#ffcf79',[[-9,1],[-3,-2],[0,-8],[2,-2],[17,0],[3,2],[0,7],[-2,3]]);
      polygon(ctx,'#fff6d6',[[-5,0],[-1,-1],[0,-5],[1,-1],[11,0],[1,1],[0,4],[-1,1]]);
    }
    ctx.restore();
  }
  if (reduced) return;

  const opacity = ctx.globalAlpha;
  if (heavy && age > .045 && age < .26) {
    const drift = (age-.045)*46;
    ctx.globalAlpha = opacity*.25*(1-age/.26);
    for (const offset of [-4,0,5]) {
      ellipse(ctx,'#c6aa87',x+dx*drift+offset,y+dy*drift*.5-Math.abs(offset)*.4,3+drift*.35,2+drift*.15);
    }
  }
  for (const {vx,vy,lift,life,spark} of hit.chips) {
    if (age >= life) continue;
    const px = x+vx*age;
    const py = y+(vy-lift)*age+170*age*age;
    ctx.globalAlpha = opacity*Math.min(1,2*(1-age/life));
    if (spark) {
      const trail = Math.min(age,.045)*(1-age/life);
      detailLine(ctx,px,py,px-vx*trail,py-(vy-lift+340*age)*trail,age < .08 ? '#fff0bb' : '#efab54');
    } else {
      pixel(ctx,px,py,2,1,'#b9824d');
      if (age < .18) pixel(ctx,px+1,py-1,1,1,'#e7b675');
    }
  }
  ctx.globalAlpha = opacity;
}

export function drawTarget(ctx, item, reduced = false) {
  const x = Math.round(item.x), y = Math.round(item.y);
  const hit = item.impacts?.at(-1);
  drawBase(ctx,x,y);
  ctx.save();
  ctx.translate(x,y);
  ctx.imageSmoothingEnabled = false;
  if (item.targeted) {
    ctx.strokeStyle = '#392b2d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0,1,16,6,0,0,Math.PI*2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.save();
  if (hit && !reduced && hit.age < .29) {
    const t = hit.age/.29;
    const give = Math.sin(t*9+.65)*(1-t)**2*(hit.heavy ? 1 : .7);
    ctx.rotate(give*hit.dx*.12);
    ctx.scale(1,1+give*hit.dy*.052);
  }
  ctx.drawImage(targetSprite(item.theme ?? 'sect'),-22,-52);
  ctx.restore();
  for (const impact of item.impacts ?? []) drawContact(ctx,impact,reduced);
  ctx.restore();
}

export function drawTrainingDamage(ctx, targets, reduced) {
  ctx.save();
  const opacity = ctx.globalAlpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const {x,y,damageLabels} of targets) {
    if (!damageLabels?.length) continue;
    for (const {amount,critical,age,life,slot} of damageLabels) {
      const rise = reduced ? 0 : 9 * Math.min(1,age / .5);
      const px = Math.round(x + (slot % 2 ? 24 : -24));
      const py = Math.round(y - 60 - Math.floor(slot / 2) * 24 - rise);
      const size = critical ? 18 + (reduced ? 0 : 2 * Math.max(0,1-age/.14)) : 12;
      ctx.globalAlpha = opacity * Math.min(1,(life-age)/.23);
      ctx.font = `700 ${Math.round(size)}px Consolas, monospace`;
      ctx.lineWidth = critical ? 3.5 : 2.5;
      ctx.strokeStyle = critical ? '#3b2019' : '#20262c';
      ctx.fillStyle = critical ? '#ffd25a' : '#fff5df';
      ctx.strokeText(String(amount),px,py);
      ctx.fillText(String(amount),px,py);
    }
  }
  ctx.restore();
}
