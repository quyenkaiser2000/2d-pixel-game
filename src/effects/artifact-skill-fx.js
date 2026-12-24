import {maxArtifactLevel} from '../characters/artifact-catalog.js';
import {drawBellCast,loadBellArt} from './bell-fx.js';
import {drawGourd,loadGourdArt} from './gourd-fx.js';
import {drawIceMirror,loadIceMirrorArt} from './ice-mirror-fx.js';
import {drawLotus,loadLotusArt} from './lotus-fx.js';
import {drawSunMoon,loadSunMoonArt} from './sun-moon-fx.js';
import {drawThunderSeal,loadThunderSealArt} from './thunder-seal-fx.js';

const span=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));

const spells=new Map([
  ['thanh-lien',drawLotus], ['huyen-chung',drawBellCast], ['xich-ho-lo',drawGourd],
  ['bang-kinh',drawIceMirror], ['loi-an',drawThunderSeal], ['nhat-nguyet',drawSunMoon]
]);
// Món vẽ bằng hình: tải trước khi mang, và tách phần nằm trên đất để vẽ dưới chân mọi người.
const loaders=new Map([['thanh-lien',loadLotusArt],['xich-ho-lo',loadGourdArt],['bang-kinh',loadIceMirrorArt],
  ['huyen-chung',loadBellArt],['loi-an',loadThunderSealArt],['nhat-nguyet',loadSunMoonArt]]);
const grounded=new Set(['thanh-lien','xich-ho-lo','bang-kinh','loi-an','nhat-nguyet']);
export const loadArtifactArt=id=>loaders.get(id)?.();

// All coordinates are projected foot positions. No timers or random samples: a late network frame can start directly in the current pose.
export function drawArtifactSkill(ctx,{id,level=1,x,y,tx=x,ty=y,age,alone},reduced=false,layer) {
  const draw=spells.get(id);
  if (!draw || layer==='ground' && !grounded.has(id) || !(age>=0 && age<1.6) || ![x,y,tx,ty].every(Number.isFinite)) return;
  const rank=Number.isInteger(level) ? Math.max(1,Math.min(maxArtifactLevel,level)) : 1;
  const scale=.80+.04*rank;
  const self=draw===drawLotus || draw===drawBellCast;
  ctx.save();
  ctx.translate(self?x:tx,self?y:ty);
  ctx.scale(scale,scale);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.globalAlpha*=span(age,0,.13)*(1-span(age,1.02,1.6))*(reduced ? .72:1);
  draw(ctx,reduced ? .68:age,{level:rank,reduced,alone,layer,sx:(x-tx)/scale,sy:(y-ty)/scale});
  ctx.restore();
}
