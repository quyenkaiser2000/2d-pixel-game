import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {advanceFromPractice, allCultivationRootsFull, cultivationRootCount, practiceCultivation, selectCultivationElement, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {canCultivateTier, canFinishCultivationTraining, canStartAlchemyTraining} from '../src/quests/chapter-one.js';
import {foundationTier, mortalTier} from '../src/characters/cultivation-tiers.js';
import {insideSpiritPool} from '../src/maps/cultivation-retreat.js';
import {brewPill, gatherAlchemyHerb, pillCount, requiredPill} from '../src/characters/alchemy.js';
import {herbs, interactionRadius, spiritStone} from '../src/maps/tong-mon/layout.js';

const leaseMs = 45_000;
export const isPlayTab = value => typeof value==='string' && /^[a-f0-9-]{36}$/.test(value);
export const ownsPlay = (state, hash, tab, now) => state?.hash===hash && state.tab===tab && now-state.seen<leaseMs;

export function applyPlayAction(previous, saved, {hash,tab,action,now,health,confirmedAt,details={}}) {
  const state = previous && typeof previous==='object' && !Array.isArray(previous) ? {...previous} : undefined;
  const current = ownsPlay(state, hash, tab, now);
  const releasing = ['release','disconnect'].includes(action) && state?.hash===hash && state.tab===tab;
  const claim = action==='claim' || action==='takeover';
  const expired = state && now-state.seen>=leaseMs;
  if (claim && state && !expired && !current && action!=='takeover') return {status:423};
  if (!claim && !current && !releasing && action!=='revoke') return {status:423};
  if (action==='revoke' && state?.hash!==hash) return {status:200};

  const {player,location}=restorePlayer(saved.progress);
  const rootCount = cultivationRootCount(player);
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
  if (active && state.element) selectCultivationElement(player,state.element);
  const edits = ['boost','brew','gather','select-root'].includes(action);
  // Old sessions accrued at the single-root rate. Settle that time before changing their rate.
  const priorRootCount = active ? state.rateRootCount ?? 1 : rootCount;
  const rateChanged = active && priorRootCount !== rootCount;
  const gained=active && practiceCultivation(player,Math.max(0,until-state.started)/1000,state.inPool ?? true,priorRootCount);
  const commitGain=active && (rateChanged || expired || interrupted || (edits || ['stop','release','revoke','disconnect','advance'].includes(action)) ||
    player.cultivation.progress===1);
  let changed=commitGain && gained;
  if (commitGain) delete state.started;
  if (expired || interrupted || ['stop','release','revoke','disconnect','advance'].includes(action) || player.cultivation.progress===1) active=false;
  if (starting && canAct && canCultivateTier(player) && player.cultivation.progress<1 && !active) {
    active=true;
    state.started=now;
    state.inPool=inPool;
    state.element=initiation.element;
    state.rateRootCount=rootCount;
  } else if (active && rateChanged) {
    state.started=now;
    state.rateRootCount=rootCount;
  }
  let reason, applied = false;
  if (action==='boost') {
    applied = active && state.inPool && startCultivationStone(player, details.count ?? 1);
    if (!applied) reason = 'Cần đang vận công trong Linh Trì và đủ Linh thạch.';
  }
  if (action==='select-root') {
    applied = !active && typeof details.element === 'string' && selectCultivationElement(player, details.element);
    if (!applied) reason = 'Dừng vận công và chọn một Linh căn đã thức tỉnh.';
  }
  if (action==='select-primary-root') {
    const atStone = location?.map === 'tong-mon' && Math.hypot(location.x-spiritStone.x,location.y-spiritStone.y)<interactionRadius;
    applied = !active && canAct && atStone && player.selectPrimarySpiritRoot(details.element);
    if (!applied) reason = 'Đến cạnh Đá Thử Linh, kết thúc giao tranh và chọn một phụ căn đã thức tỉnh.';
  }
  if (action==='brew') {
    applied = canAct && canStartAlchemyTraining(player) && brewPill(player, details.recipe);
    reason = applied ? 'Luyện đan thành công.' : 'Chưa thể luyện đan. Hãy kiểm tra nguyên liệu và trạng thái giao tranh.';
  }
  if (action==='gather') {
    applied = canAct && canStartAlchemyTraining(player) && location.map === 'tong-mon' &&
      herbs.some(({x,y}) => Math.hypot(location.x-x,location.y-y) <= 35) && gatherAlchemyHerb(player,now);
    reason = applied ? 'Đã hái 1 Linh thảo.' : 'Hãy đến bên luống linh thảo hoặc chờ cây mọc lại.';
  }
  changed ||= applied;
  if (edits && active) state.started=now;
  if (action === 'advance') {
    if (player.tier === mortalTier && !inPool) reason = 'Hãy xuống vùng nước Linh Trì để lên Luyện Khí tầng 1.';
    else if (Number(health?.deadUntil) > now) reason = 'Hãy hồi sinh trước khi tiến tầng.';
    else if (!canAct) reason = 'Hãy đợi hết trạng thái giao tranh.';
    else if (player.tier === foundationTier) reason = 'Đã đạt cảnh giới cao nhất hiện tại.';
    else if (player.tier !== mortalTier && !allCultivationRootsFull(player)) reason = 'Cần đầy 100% Tu vi ở tất cả Linh căn.';
    else if (!canCultivateTier(player) || !canFinishCultivationTraining(player)) reason = 'Hãy hoàn thành bài nhập môn trước khi tiến tầng.';
    else if (pillCount(player, requiredPill(player.tier).id) < 1) reason = `Cần 1 ${requiredPill(player.tier).name} để tiến cảnh.`;
    else changed = advanceFromPractice({player,hp:player.stats.maxHp,qi:player.stats.maxQi,stamina:player.stats.maxStamina},inPool) || changed;
  }

  const keep=!['release','revoke'].includes(action);
  const next = keep ? {...state,hash,tab,seen:action==='disconnect'?end:now} : null;
  const progress=changed?snapshotPlayer(player,location):undefined;
  return {status:200,state:next,progress,view:{
    at:now, active, element:initiation.element, roots:initiation.rootProgress, rootCount:cultivationRootCount(player),
    alchemy:initiation.alchemy, pills:player.cultivation.breakthroughPills, inPool:active ? state.inPool ?? true : false,
    progress:player.cultivation.progress, practiced:initiation.practiced, stoneTime:initiation.stoneTime,
    ...(edits || action==='advance'?{changed:action==='advance'?player.tier.id!==saved.progress?.tier:applied,
      balance:player.currency.linhThach}:{}),
    ...(action==='select-primary-root'?{changed:applied,primaryId:player.spiritRoots.primaryId}:{}),
    ...(action==='advance'?{tier:player.tier.id,breakthroughCount:player.cultivation.breakthroughCount,
      }:{}),
    ...(reason ? {reason} : {}),
    ...(starting && !active?{reason:original===1?'Tu vi tầng này đã đầy.':'Cần học Pháp quyết vận công và dừng giao tranh trước khi bắt đầu.'}:{})
  }};
}

// Progress fields updated by the server survive an autosave captured during practice.
export function protectCultivation(saved, incoming) {
  if (!saved) return {...incoming,tier:'pham-nhan',cultivation:{...incoming.cultivation,progress:0,breakthroughCount:0,breakthroughPills:0,
    initiation:{...incoming.cultivation?.initiation,rootProgress:undefined,alchemy:undefined,stoneTime:0}},
    journeys:{...incoming.journeys,'tu-luyen':undefined}};
  const practice=saved.cultivation?.initiation ?? saved.journeys?.['tu-luyen'];
  const {cultivation}=incoming;
  const completedRootLesson = saved.journeys?.['chuong-1']?.flags?.includes('lesson-channel-root');
  const selected = completedRootLesson || saved.tier !== mortalTier.id ? practice?.element : cultivation?.initiation?.element;
  return {...incoming,tier:saved.tier,cultivation:{
    ...cultivation,progress:saved.cultivation.progress,breakthroughCount:saved.cultivation.breakthroughCount,
    breakthroughPills:saved.cultivation.breakthroughPills,
    initiation:{...cultivation?.initiation,element:selected ?? practice?.element,rootProgress:practice?.rootProgress, alchemy:practice?.alchemy,
      stoneTime:practice?.stoneTime ?? 0,practiced:Boolean(practice?.practiced)}
  }};
}
