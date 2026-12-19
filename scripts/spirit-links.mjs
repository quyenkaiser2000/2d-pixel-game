import {linkType} from '../src/characters/spirit-links.js';

// The same cast can touch several targets. Only its first confirmed contact earns a reaction.
const used=new WeakSet();
export function linkedStrike(player,cast,target,now,multiplier,pvp=false) {
  const link=player.spiritLink;
  const type=linkType(cast);
  if (!link?.enabled || type<0 || !(multiplier>0) || !Number.isFinite(now) || used.has(cast)) return multiplier;
  used.add(cast);
  const state=player.linkState??={ready:0};
  if (now<state.ready) return multiplier;
  if (state.owner!==link.id) {
    state.shield=0;
    state.shieldUntil=0;
  }
  if (state.owner!==link.id || now>=state.until) state.stacks=0;
  state.owner=link.id;
  state.until=now+4500;
  state.ready=now+(type===0?300:1200)*(link.suit===2 ? .8 : 1);
  const factor=(1+link.rank*.025+link.insight/1000)*(pvp ? .5:1);
  const stacks=state.stacks;
  state.stacks=type===0?Math.min(2,stacks+1):0;
  let bonus=0;
  if (link.kind==='tiger') bonus=[.03,.06+stacks*.04,.09,.06][type];
  if (link.kind==='crane') {
    bonus=[.045,.07,.05,.06][type];
    if (type && !pvp) (player.daoProcs??=[]).push({reduceDashMs:150,x:target.x,y:target.y,targetId:target.id});
  }
  if (link.kind==='deer') {
    if (type===2 && player.health?.hp>0) player.health.hp=Math.min(player.stats.maxHp,player.health.hp+player.stats.maxHp*.015*factor);
    else (player.daoProcs??=[]).push({refundQi:type===1?2:1,x:target.x,y:target.y,targetId:target.id});
  }
  if (link.kind==='kun') {
    bonus=[.02,.03+stacks*.05,.055,.04][type];
    if (type>=2) {
      state.shield=player.stats.maxHp*.02*factor;
      state.shieldUntil=now+4500;
    }
  }
  if (type>0) {
    if (link.suit===0) bonus+=.05;
    if (link.suit===1) {
      state.shield=player.stats.maxHp*(.04+(link.kind==='kun'&&type>=2 ? .02 : 0))*factor;
      state.shieldUntil=now+4500;
    }
    if (link.suit===2 && !pvp) (player.daoProcs??=[]).push({reduceDashMs:200,x:target.x,y:target.y,targetId:target.id});
    if (link.suit===3 && player.health?.hp>0) player.health.hp=Math.min(player.stats.maxHp,player.health.hp+player.stats.maxHp*.02*factor);
  }
  const focus=link.kind==='deer'?player.state:target;
  if (Number.isFinite(focus?.x) && Number.isFinite(focus?.y)) {
    (player.daoProcs??=[]).push({linkPulse:{kind:link.kind,path:link.path,x:focus.x,y:focus.y}});
  }
  return multiplier*(1+bonus*factor);
}
