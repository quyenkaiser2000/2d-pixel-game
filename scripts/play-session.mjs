import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {advanceFromPractice, practiceCultivation, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {canCultivateTier, canFinishCultivationTraining} from '../src/quests/chapter-one.js';
import {foundationTier, mortalTier, perfectedTier} from '../src/characters/cultivation-tiers.js';
import {insideSpiritPool} from '../src/maps/cultivation-retreat.js';

const leaseMs = 45_000;
export const isPlayTab = value => typeof value==='string' && /^[a-f0-9-]{36}$/.test(value);
export const ownsPlay = (state, hash, tab, now) => state?.hash===hash && state.tab===tab && now-state.seen<leaseMs;

export function applyPlayAction(previous, saved, {hash,tab,action,now,health,confirmedAt}) {
  const state = previous && typeof previous==='object' && !Array.isArray(previous) ? {...previous} : undefined;
  const current = ownsPlay(state, hash, tab, now);
  const releasing = ['release','disconnect'].includes(action) && state?.hash===hash && state.tab===tab;
  const claim = action==='claim' || action==='takeover';
  const expired = state && now-state.seen>=leaseMs;
  if (claim && state && !expired && !current && action!=='takeover') return {status:423};
  if (!claim && !current && !releasing && action!=='revoke') return {status:423};
  if (action==='revoke' && state?.hash!==hash) return {status:200};

  const {player,location}=restorePlayer(saved.progress);
  const original=player.cultivation.progress;
  const {initiation}=player.cultivation;
  const starting=action==='start';
  const inPool=insideSpiritPool(location?.map,location?.x,location?.y);
  const canAct=Boolean(location) && !(Number(health?.deadUntil)>now) && !(Number(health?.lastCombatAt)+5000>now);
  let active=Boolean(state?.started!==undefined && state);
  const lastSeen=state ? Math.max(state.seen,Math.min(now,confirmedAt ?? state.seen)) : now;
  const end=expired ? state.seen : action==='disconnect' ? lastSeen : now;
  const combatAt = Number(health?.lastCombatAt);
  const interrupted = active && combatAt > state.started && combatAt <= now;
  const until = interrupted ? Math.min(end,combatAt) : end;
  const gained=active && practiceCultivation(player,Math.max(0,until-state.started)/1000,state.inPool ?? true);
  const commitGain=active && (expired || interrupted || ['stop','release','revoke','disconnect','boost','advance'].includes(action) ||
    player.cultivation.progress===1);
  let changed=commitGain && gained;
  if (commitGain) delete state.started;
  if (expired || interrupted || ['stop','release','revoke','disconnect','advance'].includes(action) || player.cultivation.progress===1) active=false;
  if (starting && canAct && canCultivateTier(player) && player.cultivation.progress<1 && !active) {
    active=true;
    state.started=now;
    state.inPool=inPool;
  }
  if (action==='boost' && active && state.inPool && startCultivationStone(player)) changed=true;
  if (action==='boost' && active) state.started=now;
  let advanceReason;
  if (action === 'advance') {
    if (player.tier === mortalTier && !inPool) advanceReason = 'Hãy xuống vùng nước Linh Trì để lên Luyện Khí tầng 1.';
    else if (Number(health?.deadUntil) > now) advanceReason = 'Hãy hồi sinh trước khi tiến tầng.';
    else if (!canAct) advanceReason = 'Hãy đợi hết trạng thái giao tranh.';
    else if (player.tier === foundationTier) advanceReason = 'Đã đạt cảnh giới cao nhất hiện tại.';
    else if (player.cultivation.progress < 1) advanceReason = 'Cần đầy Tu vi để tiến tầng.';
    else if (!canCultivateTier(player) || !canFinishCultivationTraining(player)) advanceReason = 'Hãy hoàn thành nhiệm vụ chính của tầng hiện tại.';
    else if (player.tier === perfectedTier && player.cultivation.breakthroughPills < 1) advanceReason = 'Cần một Trúc Cơ Đan để đột phá.';
    else changed = advanceFromPractice({player,hp:player.stats.maxHp,qi:player.stats.maxQi,stamina:player.stats.maxStamina},inPool) || changed;
  }

  const keep=!['release','revoke'].includes(action);
  const next = keep ? {...state,hash,tab,seen:action==='disconnect'?end:now} : null;
  const progress=changed?snapshotPlayer(player,location):undefined;
  return {status:200,state:next,progress,view:{
    at:now, active, inPool:active ? state.inPool ?? true : false, progress:player.cultivation.progress, practiced:initiation.practiced, stoneTime:initiation.stoneTime,
    ...(action==='boost'||action==='advance'?{changed:action==='advance'?player.tier.id!==saved.progress?.tier:changed,
      balance:player.currency.linhThach}:{}),
    ...(action==='advance'?{tier:player.tier.id,breakthroughCount:player.cultivation.breakthroughCount,
      pills:player.cultivation.breakthroughPills,reason:advanceReason}:{}),
    ...(starting && !active?{reason:original===1?'Tu vi tầng này đã đầy.':'Cần học Pháp quyết vận công và dừng giao tranh trước khi bắt đầu.'}:{})
  }};
}

// Progress fields updated by the server survive an autosave captured during practice.
export function protectCultivation(saved, incoming) {
  if (!saved) return {...incoming,tier:'pham-nhan',cultivation:{...incoming.cultivation,progress:0,breakthroughCount:0},
    journeys:{...incoming.journeys,'tu-luyen':undefined}};
  const practice=saved.journeys?.['tu-luyen'];
  const {cultivation}=incoming;
  return {...incoming,tier:saved.tier,cultivation:{
    ...cultivation,progress:saved.cultivation.progress,breakthroughCount:saved.cultivation.breakthroughCount,
    initiation:{...cultivation?.initiation,stoneTime:practice?.stoneTime ?? 0,practiced:Boolean(practice?.practiced)}
  }};
}
