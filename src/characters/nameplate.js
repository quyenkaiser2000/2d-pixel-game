import {drawTowerTitle} from '../ui/tower-title.js';
import {gameFont} from '../engine/game-font.js';
import {drawHuntFrame,drawHuntTitle,hasHuntNameplate,huntFrameHalfHeight} from '../effects/hunt-appearance.js';

const colors = {
  common:'#91ffc0', rare:'#9ff8ff', epic:'#dda1ff', legendary:'#ffa564',
  mythic:'#ffe38b', limited:'#a4caff'
};
const frames = new Map();
const titleArea = .46;
const titleFontSize = 6.5;

function frameFor(rarity) {
  if (!Object.hasOwn(colors, rarity)) return;
  if (!frames.has(rarity)) {
    const image = new Image();
    image.src = new URL(`../../assets/ui/achievements/${rarity}.webp`, import.meta.url).href;
    frames.set(rarity, image);
  }
  return frames.get(rarity);
}

function overheadFor(skin,local) {
  return (skin==='thanh-lien' ? 79 : skin && skin !== 'default' ? 55 : 49) + (local ? 5 : 0);
}

// Reserve the player's own plate first. Move only overlapping plates, keeping
// their complete artwork and using the same anchor for drawing and hit tests.
export function placeNameplate(ctx, placed, hero, x, y, local=false) {
  const overhead=overheadFor(hero.skin,local);
  const titled=hero.towerTitle || hero.achievement;
  let half=62;
  if (!titled) {
    ctx.save();
    ctx.font=gameFont(8);
    const nameWidth=Math.min(102,ctx.measureText(hero.name || '').width);
    ctx.font=gameFont(6,600);
    const realmWidth=Math.min(102,ctx.measureText(hero.realm || '').width);
    ctx.restore();
    half=Math.ceil(Math.max(16,realmWidth/2,nameWidth/2+(hero.frame?16:0)))+3;
  }
  const height=(hero.frame?30:15)+(titled?31:0);
  const bottom=y-overhead+10;
  const free=(cx,cy)=>!placed.some(b=>cy>b.top && cy-10-height<b.bottom && Math.abs(cx-b.x)<half+b.half);
  let cx=x, cy=bottom;
  if (!free(cx,cy)) {
    const {a,e,f,d}=ctx.getTransform();
    const left=half-e/a, right=(ctx.canvas.width-e)/a-half;
    const verticalCost=3; // Prefer side-by-side plates over stacking beneath the map banner.
    let best=Infinity;
    function tryPlace(px,py) {
      const score=Math.hypot(px-x,(py-bottom)*verticalCost);
      if (score<best && px>=left && px<=right && (py-10-height)*d+f>=0 && free(px,py)) {
        cx=px; cy=py; best=score;
      }
    }
    // Search the adjacent gaps on this row and above each occupied row.
    const rows=new Set([bottom]);
    for (const b of placed) if (b.top<bottom) rows.add(b.top);
    for (const row of rows) {
      if ((bottom-row)*verticalCost>=best) continue;
      tryPlace(x,row);
      for (const b of placed) {
        if (row<=b.top || row-10-height>=b.bottom) continue;
        tryPlace(b.x+b.half+half,row);
        tryPlace(b.x-b.half-half,row);
      }
    }
    // When the space above is full, use free columns beside the characters.
    if (!Number.isFinite(best)) {
      const floor=(ctx.canvas.height-f)/d;
      for (const b of placed) {
        const row=b.bottom+10+height;
        if (row<=floor) {
          tryPlace(b.x+b.half+half,row);
          tryPlace(b.x-b.half-half,row);
        }
      }
    }
  }
  placed.push({x:cx,half,top:cy-10-height,bottom:cy});
  return [cx,cy+overhead-10];
}

export function drawNameplate(ctx, hero, x, y, {local, showHealth, reducedEffects, now}) {
  const {achievement, frame, name, realm, skin, hp, maxHp} = hero;
  if (!name) return;
  const overhead = overheadFor(skin,local);
  const framed = frame;
  const nameY = framed ? -10 - huntFrameHalfHeight : -9;
  const titleBottom = framed ? nameY - huntFrameHalfHeight - 2 : -14;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - overhead));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0a141c';
  ctx.font = gameFont(8);
  ctx.fillStyle = local ? '#c6f5d8' : '#fff0c9';
  if (framed) {
    const width=Math.min(106,ctx.measureText(name).width+18);
    drawHuntFrame(ctx,frame,width,nameY,reducedEffects?0:now);
  }
  ctx.strokeText(name, 0, nameY, 102);
  ctx.fillText(name, 0, nameY, 102);
  if (realm) {
    ctx.font = gameFont(6, 600);
    ctx.fillStyle = '#b8dacd';
    ctx.strokeText(realm, 0, -1, 102);
    ctx.fillText(realm, 0, -1, 102);
  }
  if (showHealth && maxHp) {
    const fill = Math.max(0, Math.min(1, hp / maxHp));
    ctx.fillStyle = '#10181dcc'; ctx.fillRect(-14, 4, 28, 4);
    ctx.fillStyle = fill > .35 ? '#d9534a' : '#ff8a3a'; ctx.fillRect(-13, 5, Math.round(26 * fill), 2);
  }
  if (hero.towerTitle) {
    drawTowerTitle(ctx,0,titleBottom-9,hero.towerTitle,reducedEffects?0:now);
  } else if (achievement) {
    const customTitle=hasHuntNameplate(achievement);
    if (customTitle) drawHuntTitle(ctx,achievement,framed ? titleBottom - 8 : -28,reducedEffects?0:now);
    const image = customTitle ? undefined : frameFor(achievement.rarity);
    if (image?.complete && image.naturalWidth) {
      ctx.font = gameFont(titleFontSize);
      const text = ctx.measureText(achievement.name);
      const inkWidth = 2 * Math.max(text.actualBoundingBoxLeft, text.actualBoundingBoxRight, text.width / 2);
      const width = Math.max(82, Math.min(118, (inkWidth + 2) / titleArea));
      const height = width / 4;
      const top = titleBottom - height;
      ctx.drawImage(image, -width / 2, top, width, height);
      const scale = Math.min(1, (width * titleArea - 2) / inkWidth);
      ctx.font = gameFont(titleFontSize * scale);
      ctx.fillStyle = '#fff2cd';
      ctx.fillText(achievement.name, 0, top + height * .60, width * titleArea - 2);
      if (!reducedEffects) {
        const pulse = Math.max(0, Math.sin(now * 2.5)) ** 3;
        ctx.globalAlpha *= pulse;
        ctx.fillStyle = colors[achievement.rarity];
        const lift = pulse * 2;
        for (const side of [-1, 1]) {
          const tip = Math.round(side * width * .41);
          ctx.fillRect(tip - 1, top + height * .48 - lift, 3, 1);
          ctx.fillRect(tip, top + height * .48 - 1 - lift, 1, 3);
        }
      }
    }
  }
  ctx.restore();
}
