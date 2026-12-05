import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {advanceFromPractice, practiceCultivation, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {canCultivateTier, canFinishCultivationTraining} from '../src/quests/chapter-one.js';
import {foundationTier, perfectedTier} from '../src/characters/cultivation-tiers.js';
import {quietSeat, interactionRadius} from '../src/maps/tong-mon/layout.js';
import {waterAt} from '../src/maps/tieu-vu/layout.js';
import {retreatMapId} from '../src/maps/cultivation-retreat.js';

const leaseMs = 45_000;
export const isPlayTab = value => typeof value==='string' && /^[a-f0-9-]{36}$/.test(value);
export const ownsPlay = (state, hash, tab, now) => state?.hash===hash && state.tab===tab && now-state.seen<leaseMs;

function atSeat(location) {
  if (!Number.isFinite(location?.x) || !Number.isFinite(location.y)) return false;
  if (location.map==='tong-mon') return Math.hypot(location.x-quietSeat.x,location.y-quietSeat.y)<interactionRadius;
  return location.map===retreatMapId && waterAt(location.x,location.y);
}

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
  const validSeat=atSeat(location) && !(Number(health?.deadUntil)>now) && !(Number(health?.lastCombatAt)+5000>now);
  let active=Boolean(state?.started!==undefined && state);
  const lastSeen=state ? Math.max(state.seen,Math.min(now,confirmedAt ?? state.seen)) : now;
  const end=expired ? state.seen : action==='disconnect' ? lastSeen : now;
  const gained=active && practiceCultivation(player,Math.max(0,end-state.started)/1000);
  const commitGain=active && (expired || ['stop','release','revoke','disconnect','boost','advance'].includes(action) ||
    player.cultivation.progress===1);
  let changed=commitGain && gained;
  if (commitGain) delete state.started;
  if (expired || ['stop','release','revoke','disconnect','advance'].includes(action) || player.cultivation.progress===1) active=false;
  if (starting && validSeat && canCultivateTier(player) && player.cultivation.progress<1 && !active) {
    active=true;
    state.started=now;
  }
  if (action==='boost' && active && startCultivationStone(player)) changed=true;
  if (action==='boost' && active) state.started=now;
  let advanceReason;
  if (action === 'advance') {
    if (!atSeat(location)) advanceReason = 'Hãy đến chỗ tĩnh tu để tiến tầng.';
    else if (Number(health?.deadUntil) > now) advanceReason = 'Hãy hồi sinh trước khi tiến tầng.';
    else if (!validSeat) advanceReason = 'Hãy đợi hết trạng thái giao tranh.';
    else if (player.tier === foundationTier) advanceReason = 'Đã đạt cảnh giới cao nhất hiện tại.';
    else if (player.cultivation.progress < 1) advanceReason = 'Cần đầy Tu vi để tiến tầng.';
    else if (!canCultivateTier(player) || !canFinishCultivationTraining(player)) advanceReason = 'Hãy hoàn thành nhiệm vụ chính của tầng hiện tại.';
    else if (player.tier === perfectedTier && player.cultivation.breakthroughPills < 1) advanceReason = 'Cần một Trúc Cơ Đan để đột phá.';
    else changed = advanceFromPractice({player,hp:player.stats.maxHp,qi:player.stats.maxQi,stamina:player.stats.maxStamina}) || changed;
  }

  const keep=!['release','revoke'].includes(action);
  const next = keep ? {...state,hash,tab,seen:action==='disconnect'?end:now} : null;
  const progress=changed?snapshotPlayer(player,location):undefined;
  return {status:200,state:next,progress,view:{
    at:now, active, progress:player.cultivation.progress, practiced:initiation.practiced, stoneTime:initiation.stoneTime,
    ...(action==='boost'||action==='advance'?{changed:action==='advance'?player.tier.id!==saved.progress?.tier:changed,
      balance:player.currency.linhThach}:{}),
    ...(action==='advance'?{tier:player.tier.id,breakthroughCount:player.cultivation.breakthroughCount,
      pills:player.cultivation.breakthroughPills,reason:advanceReason}:{}),
    ...(starting && !active?{reason:original===1?'Tu vi tầng này đã đầy.':'Chưa đủ điều kiện vận công tại đây.'}:{})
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
