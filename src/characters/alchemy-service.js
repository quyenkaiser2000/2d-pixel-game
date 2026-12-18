import {canCultivateTier,canStartAlchemyTraining} from '../quests/chapter-one.js';
import {bestPillQuality,effectText,pillEffects,takePills} from './alchemy.js';
import {formulas,orderView} from './alchemy-orders.js';

export function canUseFormula(player,item) {
  const practice=player.cultivation.initiation;
  return item.effect==='pool' ? canCultivateTier(player) && player.cultivation.progress<1 && !practice.stoneTime :
    !practice.alchemy.orders?.buff;
}

export function handleOrder(player,command,now,near) {
  if (!command || !player.cultivation.initiation.learned || !canStartAlchemyTraining(player)) return false;
  const {action,id,day}=command;
  const practice=player.cultivation.initiation, a=practice.alchemy;
  const view=orderView(player,now);
  const state=a.orders??{merit:0,known:[]};
  const item=formulas.find(f=>f.id===id);
  if (action==='use') {
    if (!item || !canUseFormula(player,item)) return false;
    const grade=bestPillQuality(player,id);
    if (!grade || grade!==command.grade) return false;
    takePills(player,id,1);
    a.pills[id]--;
    if (item.effect==='pool') practice.stoneTime=pillEffects.pool[grade];
    else Object.assign(state,{buff:item.effect,grade});
    a.orders=state;
    return effectText(item.effect,grade);
  }
  if (!near || day!==view.day) return false;
  if (action==='accept' && !view.accepted) {
    state.day=day;
    for (const job of view.jobs) state[job.id]=0;
    a.orders=state;
    return 'Đã nhận dược vụ. Hãy quay lại trước 0 giờ để lĩnh thưởng.';
  }
  if (action==='claim') {
    const job=view.jobs.find(t=>t.id===id);
    if (!job || job.progress!==job.goal || !Number.isSafeInteger(state.merit+job.reward)) return false;
    state[id]=-1;
    state.merit+=job.reward;
    return 'Đã nhận '+job.reward+' cống hiến.';
  }
  if (action==='learn' && item && !state.known.includes(id) && state.merit>=item.price) {
    state.merit-=item.price;
    state.known.push(id);
    return 'Đã học '+item.name+' · Có thể luyện tại Đan Phòng.';
  }
  return false;
}
