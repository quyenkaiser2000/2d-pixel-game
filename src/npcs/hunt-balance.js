import {qiRefiningTiers} from '../characters/cultivation-tiers.js';

const levelByMap={'rung-tuyet':1,'khe-truc':2,'lien-vu':4,'sa-mac':5,'dung-nham':7,'vong-trieu':8};

// Use the local tier, not the strongest visitor. Keep authored first encounters intact.
export function huntStats(base,kills,index) {
  const level=base.suggestedTier?9:base.level??levelByMap[base.area]??1;
  const stats=qiRefiningTiers[level-1].stats;
  const mutant=!base.elite && kills>0 && (kills+index)%3===0;
  if (!mutant) return {...base,level,mutant};
  return {...base,level,mutant,
    hp:base.hp+Math.ceil(Math.min(base.hp*.45,stats.maxHp*.3)),
    attack:base.attack+Math.ceil(Math.min(base.attack*.25,stats.attack*.18)),
    defense:base.defense+Math.ceil(stats.defense*.25)};
}

export function drawHuntMark(ctx,x,y,mutant,elite) {
  if (!mutant && !elite) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle='#221d36';
  ctx.fillRect(-5,-5,10,10);
  ctx.fillStyle=mutant?'#f39cff':'#ffe18e';
  if (mutant) {
    ctx.rotate(Math.PI/4);
    ctx.fillRect(-3,-3,6,6);
    ctx.fillStyle='#542660';
    ctx.fillRect(-1,-1,2,2);
  } else {
    ctx.fillRect(-4,0,8,3);
    for (const i of [-4,-1,2]) ctx.fillRect(i,-3,2,4);
  }
  ctx.restore();
}
