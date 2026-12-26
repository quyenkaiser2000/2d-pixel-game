import {leavePool,claimRetreat,poolLeft,practiceSpan,remaining} from '../src/characters/offline-retreat.js';
import {restorePlayer, snapshotPlayer} from '../src/characters/player-save.js';
import {barSeconds,advancePreview,advanceFromPractice, allCultivationRootsFull, cultivationRootCount, cultivationRootProgress, practiceAdvancePlan,
  selectCultivationElement, startCultivationStone} from '../src/characters/intro-cultivation.js';
import {canCultivateTier, canFinishCultivationTraining, canStartAlchemyTraining, featureUnlocked} from '../src/quests/chapter-one.js';
import {mortalTier} from '../src/characters/cultivation-tiers.js';
import {carvePattern, daoBarId, recarveCost} from '../src/characters/dao-co.js';
import {settleFusion, startFusion} from '../src/characters/dao-fusion.js';
import {raiseRootGrade, rootGradeMercy, rootGradeName, rootGradeQuote} from '../src/characters/root-grade.js';
import {insideSpiritPool} from '../src/maps/cultivation-retreat.js';
import {handleOrder} from '../src/characters/alchemy-service.js';
import {nearDanElder} from '../src/maps/tong-mon/layout.js';
import {learnAlchemy, manageFurnace, promoteAlchemist, brewMessage, brewPill, gatherAlchemyHerb, herbHarvestCooldown, pillCount} from '../src/characters/alchemy.js';
import {awakenConvergence, getSpiritRoot, unlockSpiritRoot} from '../src/characters/spirit-roots.js';
import {herbs, interactionRadius, spiritStone} from '../src/maps/tong-mon/layout.js';
import {drawEncounters, encounterDraw} from '../src/quests/encounters.js';

const leaseMs = 45_000;
export const isPlayTab = value => typeof value==='string' && /^[a-f0-9-]{36}$/.test(value);
export const ownsPlay = (state, hash, tab, now) => state?.hash===hash && state.tab===tab && now-state.seen<leaseMs;

// Thao tác làm đổi nhân vật nên tăng số hiệu bản lưu. Hai kho SQLite và Postgres dùng chung danh sách này.
export const progressActions = new Set(['boost','advance','brew','alchemy-order','alchemy-study','furnace','alchemist-exam','gather',
  'select-root','select-primary-root','awaken-root','unlock-root','fuse-root','carve-pattern','raise-root','awaken-convergence']);
// Chỉ các thao tác này được ghi thêm Linh căn mới vào kho.
export const newRootActions = new Set(['awaken-root','unlock-root','fuse-root']);

export function applyPlayAction(previous, saved, {accountId,hash,tab,action,now,health,confirmedAt,details={},roll=Math.random}) {
  const state = previous && typeof previous==='object' && !Array.isArray(previous) ? {...previous} : undefined;
  const current = ownsPlay(state, hash, tab, now);
  const releasing = ['release','disconnect'].includes(action) && state?.hash===hash && state.tab===tab;
  const claim = action==='claim' || action==='takeover';
  const expired = state && now-state.seen>=leaseMs;
  if (claim && state && !expired && !current && action!=='takeover') return {status:423};
  if (!claim && !current && !releasing && action!=='revoke') return {status:423};
  if (action==='revoke' && state?.hash!==hash) return {status:200};

  const {player,location:savedLocation}=restorePlayer(saved.progress);
  // Ưu tiên vị trí máy chủ đang thấy qua kết nối trực tiếp; bản lưu chỉ là dự phòng.
  const live = details.live;
  const location = live && typeof live.map === 'string' && Number.isFinite(live.x) && Number.isFinite(live.y)
    ? {map:live.map, x:live.x, y:live.y} : savedLocation;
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
  // Phiên vận công mở trước khi có Đạo Cơ còn ghi tên Linh căn cũ: tính vào thanh đang chọn.
  if (active && state.element) selectCultivationElement(player,state.element);
  const edits = ['fuse-root','carve-pattern','raise-root','boost','brew','alchemy-order','alchemy-study','furnace','alchemist-exam','gather','select-root','awaken-root','unlock-root'].includes(action);
  // Old sessions accrued at the single-root rate. Settle that time before changing their rate.
  const priorRootCount = active ? state.rateRootCount ?? 1 : rootCount;
  const rateChanged = active && priorRootCount !== rootCount;
  const span=active ? practiceSpan(player,state.started,Math.max(state.started,until),state.inPool ?? true) : undefined;
  const gained=span?.gained ?? false;
  // Vừa dùng hết 3 giờ trong ngày: chốt tu vi, đóng lượt và giữ kết quả tới khi màn hình hỏi.
  const spent=active && (state.inPool ?? true) && player.cultivation.progress<1 && poolLeft(player,until)===0;
  if (spent) state.poolDone={element:initiation.element,from:state.from ?? original,to:player.cultivation.progress};
  const commitGain=active && (spent || rateChanged || expired || interrupted || (edits || ['stop','release','revoke','disconnect','advance'].includes(action)) ||
    player.cultivation.progress===1);
  let changed=commitGain && gained;
  const leaving=expired || releasing || action==='revoke';
  // Hết giờ online thì không ngồi vận công được nữa, nên chỉ cần thoát lúc đứng trong nước là vẫn được tu offline.
  const mayRetreat=active ? state.inPool : inPool && poolLeft(player,end)===0;
  if (state && leaving && !interrupted && mayRetreat && leavePool(player,end)) changed=true;
  // A release can follow a socket disconnect. Consume the marker only on return.
  const staying=claim || (current && !leaving);
  const offline=staying ? claimRetreat(player,now) : undefined;
  if (offline) changed=true;
  // Thanh dung hợp vừa đầy thì hành đó nhập vào Đạo Cơ ngay.
  const fused=commitGain || offline ? settleFusion(player) : undefined;
  if (fused) changed=true;
  // Số giây vận công vừa được chốt, để Nhật Vụ tính việc Tĩnh tu.
  const practiced=commitGain && gained ? Math.floor((spent ? span.ms : Math.max(0,until-state.started))/1000) : 0;
  if (commitGain) delete state.started;
  if (spent || expired || interrupted || ['stop','release','revoke','disconnect','advance'].includes(action) || player.cultivation.progress===1 || fused) active=false;
  const poolClosed=starting && !active && inPool && player.cultivation.progress<1 && poolLeft(player,now)===0;
  if (starting && !poolClosed && canAct && canCultivateTier(player) && player.cultivation.progress<1 && !active) {
    active=true;
    state.started=now;
    state.from=player.cultivation.progress;
    state.inPool=inPool;
    state.element=initiation.element;
    state.rateRootCount=rootCount;
  } else if (active && rateChanged) {
    state.started=now;
    state.rateRootCount=rootCount;
  }
  let reason, gathered, brewed, raised, applied = false;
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
  if (action==='alchemy-order') {
    const result=canAct && handleOrder(player,details.order,now,nearDanElder(location?.map,location));
    applied=Boolean(result);
    reason=result || (canAct?'Kiểm tra vị trí, điều kiện và dược vụ hôm nay.':'Hãy kết thúc giao tranh trước.');
  }
  if (action==='alchemy-study') {
    const result=canAct && canStartAlchemyTraining(player) && learnAlchemy(player,details.study);
    applied=Boolean(result);
    reason=result || (canAct?'Chưa đủ điều kiện hoặc lựa chọn đã thay đổi.':'Hãy kết thúc giao tranh trước.');
  }
  if (action==='furnace') {
    const command=details.furnace;
    const message=canAct && canStartAlchemyTraining(player) && command && manageFurnace(player,command);
    applied=Boolean(message);
    reason=message || (!canAct ? 'Hãy kết thúc giao tranh trước.' : 'Kiểm tra lại đan lô và nguyên liệu.');
  }
  if (action==='alchemist-exam') {
    const rank=canAct && canStartAlchemyTraining(player) && promoteAlchemist(player,details.count);
    applied=Boolean(rank);
    reason=rank ? 'Thăng phẩm thành công · '+rank : !canAct ? 'Hãy kết thúc giao tranh trước.' : 'Chưa đủ điều kiện thăng phẩm.';
  }
  if (action==='brew') {
    brewed = canAct && canStartAlchemyTraining(player) ? brewPill(player, details.recipe, roll,now) : false;
    applied = Boolean(brewed);
    reason = applied ? brewMessage(brewed) : 'Chưa thể luyện đan. Hãy kiểm tra nguyên liệu và trạng thái giao tranh.';
  }
  if (action==='gather') {
    const ready = canStartAlchemyTraining(player);
    const nearHerb = location?.map === 'tong-mon' && herbs.some(({x,y}) => Math.hypot(location.x-x,location.y-y) <= 38);
    const wait = Math.ceil((initiation.alchemy?.lastHarvest + herbHarvestCooldown - now) / 1000);
    const before=initiation.alchemy.materials.herb;
    applied = canAct && ready && nearHerb && gatherAlchemyHerb(player,now);
    if(applied) gathered=initiation.alchemy.materials.herb-before;
    reason = applied ? `Đã hái ${gathered} Linh thảo.`
      : !ready ? 'Hoàn tất bài rèn và kiểm tra Phòng ngự trước.'
      : !nearHerb ? 'Hãy đứng cạnh luống linh thảo tại Linh Dược Các, Tông Môn.'
      : !canAct ? 'Hãy đợi hết trạng thái giao tranh.'
      : wait > 0 ? `Linh thảo đang mọc lại, chờ ${wait} giây.` : 'Chưa thể hái Linh thảo.';
  }
  if (action==='awaken-root') {
    applied = canAct && !player.spiritRoots.awakened && !!getSpiritRoot(details.element) &&
      location.map === 'tong-mon' && player.journeys['tong-mon']?.shownStone &&
      Math.hypot(location.x-spiritStone.x,location.y-spiritStone.y) <= 45;
    if (applied) player.awakenSpiritRoots(details.element);
    reason = applied ? 'Thức tỉnh Linh căn thành công.' : 'Hãy chọn Linh căn ở Đá Thử Linh.';
  }
  if (action==='unlock-root') {
    applied = canAct && !active && featureUnlocked(player,'root-unlock') && unlockSpiritRoot(player,details.element);
    reason = applied ? 'Đã mở Linh căn mới.' : !featureUnlocked(player,'root-unlock') ? 'Mở thêm Linh căn từ Luyện Khí tầng 1.' : 'Chưa thể mở Linh căn. Kiểm tra Mảnh Linh Căn và trạng thái giao tranh.';
  }
  if (action==='fuse-root') {
    applied = canAct && !active && startFusion(player,details.element);
    reason = applied ? 'Bắt đầu dung hợp hành mới. Vận công trong Linh Trì để đầy thanh dung hợp.'
      : active ? 'Hãy dừng vận công trước.' : 'Chưa thể dung hợp. Kiểm tra Mảnh Linh Căn, đan của đúng hành và trạng thái giao tranh.';
  }
  if (action==='carve-pattern') {
    applied = canAct && carvePattern(player,details.pattern,details.index);
    reason = applied ? 'Đã khắc Đạo Văn.' : details.index===undefined ? 'Chưa có Đạo Văn mới để khắc.'
      : `Khắc lại cần ${recarveCost.fragments} Mảnh Linh Căn và ${recarveCost.stones} Linh thạch.`;
  }
  if (action==='raise-root') {
    raised = canAct && raiseRootGrade(player,details.element,roll);
    applied = Boolean(raised);
    const root = getSpiritRoot(details.element);
    reason = raised==='raised' ? `Linh căn ${root.name} đã lên bậc ${rootGradeName(player,root.id)}.`
      : raised ? `Nâng bậc Linh căn ${root.name} thất bại · Mất nguyên liệu, bậc giữ nguyên · Lần sau +${rootGradeMercy*100}% tỷ lệ.`
      : !canAct ? 'Hãy đợi hết trạng thái giao tranh.'
      : rootGradeQuote(player,details.element) ? 'Chưa nâng bậc được. Kiểm tra tầng Trúc Cơ, Tinh cùng hành và Mảnh Linh Căn.' : 'Chỉ nâng bậc hành đã có, từ Trúc Cơ.';
  }
  if (action==='awaken-convergence') {
    applied = canAct && !active && awakenConvergence(player);
    if (!applied) reason = 'Cần đủ năm Linh căn đã nhập trọn, dừng vận công và kết thúc giao tranh.';
  }
  changed ||= applied;
  if (edits && active) state.started=now;
  let advanced = false, outcome, preview;
  const plan = action === 'advance' ? practiceAdvancePlan(player) : undefined;
  if (action === 'advance') {
    if (player.tier === mortalTier && !inPool) reason = 'Hãy xuống vùng nước Linh Trì để lên Luyện Khí tầng 1.';
    else if (Number(health?.deadUntil) > now) reason = 'Hãy hồi sinh trước khi tiến tầng.';
    else if (!canAct) reason = 'Hãy đợi hết trạng thái giao tranh.';
    else if (!plan) reason = 'Đã đạt cảnh giới cao nhất hiện tại.';
    else if (plan.kind === 'root' && cultivationRootProgress(player, plan.element) !== 1) reason = 'Cần đầy 100% Tu vi ở Linh căn đang chọn.';
    else if (plan.kind === 'layer' && cultivationRootProgress(player, daoBarId) !== 1) reason = 'Cần đầy 100% Tu vi.';
    else if (plan.heart && !plan.heartCleared) reason = 'Hãy thắng Tâm Ma trước khi đột phá cửa ải này.';
    else if (plan.falseCore && !inPool) reason = 'Hãy xuống vùng nước Linh Trì để ngưng Giả Đan.';
    else if (plan.kind === 'foundation' && !allCultivationRootsFull(player)) reason = 'Mọi Linh căn phải đạt tầng 9 và đầy 100% Tu vi mới đột phá Trúc Cơ.';
    else if (plan.kind === 'foundation' && !inPool) reason = 'Hãy xuống vùng nước Linh Trì để đột phá Trúc Cơ.';
    else if (!canCultivateTier(player) || !canFinishCultivationTraining(player)) reason = 'Hãy hoàn thành bài nhập môn trước khi tiến tầng.';
    else if (pillCount(player,plan.pill.id) < plan.cost) reason = `Cần ${plan.cost} ${plan.pill.name} để tiến cảnh.`;
    else {
      preview=advancePreview(player,plan,details.choice,details.protect===true);
      outcome = advanceFromPractice({player,hp:player.stats.maxHp,qi:player.stats.maxQi,stamina:player.stats.maxStamina},inPool,
        {protect:details.protect === true, roll,choice:details.choice});
      advanced = outcome === 'advanced' || outcome === 'breakthrough';
      if (!outcome) reason='Linh căn hoặc đan đã thay đổi. Hãy chọn lại.';
      if (outcome==='root-failed') reason='Tiến tầng thất bại · Còn 90% tu vi · Lần sau +5% tỷ lệ thành công.';
      if (outcome==='layer-failed') reason = preview.guardQuality ? 'Ngưng Giả Đan thất bại. Hộ Mạch Đan đã giữ nguyên Tu vi · Lần sau +5% tỷ lệ thành công.'
        : `${plan.falseCore ? 'Ngưng Giả Đan' : 'Tiến tầng'} thất bại · Tu vi còn ${Math.round(cultivationRootProgress(player,daoBarId)*100)}% · Lần sau +5% tỷ lệ thành công.`;
      if (outcome === 'breakthrough-failed') reason = preview.guardQuality
        ? 'Đột phá Trúc Cơ thất bại. Hộ Mạch Đan đã giữ nguyên Tu vi.'
        : `Đột phá Trúc Cơ thất bại. Mọi Linh căn còn ${Math.round(cultivationRootProgress(player) * 100)}% Tu vi tầng 9.`;
    }
    changed ||= Boolean(outcome);
  }

  // Cơ duyên của ngày: rút lúc vào game, hoặc ở lần đồng bộ đầu tiên sau 0 giờ.
  if (staying && accountId!==undefined && drawEncounters(player,accountId,now)) changed=true;
  // Nhịp kiểm tra của máy chủ không tới được màn hình, nên chỉ giao kết quả cho lệnh do trang gửi.
  let poolDone;
  if (state?.poolDone && !['pulse','disconnect','release','revoke'].includes(action)) {
    ({poolDone}=state);
    delete state.poolDone;
  }
  const keep=!['release','revoke'].includes(action);
  const next = keep ? {...state,hash,tab,seen:action==='disconnect'?end:now} : null;
  const progress=changed?snapshotPlayer(player,location):undefined;
  return {status:200,state:next,progress,practiced,...(gathered?{gathered}:{}),view:{
    at:now, active, offlineMs:offline?.ms, offline, offlineRemaining:remaining(player,now), poolRemaining:poolLeft(player,now), ...(poolDone && {poolDone}), ...(poolClosed && {poolClosed}), spiritRoots:player.spiritRoots, element:initiation.element,
    roots:initiation.rootProgress, rootCount:cultivationRootCount(player), rootTiers:initiation.rootTiers, rootFragments:initiation.rootFragments,
    rootFailures:initiation.rootFailures??{}, foundationFailures:initiation.foundationFailures ?? 0, tierId:player.tier.id, barSeconds:barSeconds(player), daoCo:initiation.daoCo ?? null, rootGrades:initiation.rootGrades ?? null, ...(fused && {fused}),
    encounters:encounterDraw(player) ?? null, alchemy:initiation.alchemy, pills:player.cultivation.breakthroughPills, inPool:active ? state.inPool ?? true : false,
    progress:player.cultivation.progress, practiced:initiation.practiced, stoneTime:initiation.stoneTime,
    ...(edits || action==='advance' || action==='awaken-convergence'?{changed:action==='advance'?advanced:applied,
      balance:player.currency.linhThach}:{}),
    ...(brewed?{brew:brewed}:{}), ...(raised?{raised}:{}),
    ...(action==='select-primary-root'?{changed:applied,primaryId:player.spiritRoots.primaryId}:{}),
    ...(action==='advance'?{tier:player.tier.id,catchUp:false,breakthroughCount:player.cultivation.breakthroughCount,
      ...(outcome?{outcome,preview}:{}),foundationFailures:initiation.foundationFailures ?? 0}:{}),
    ...(reason ? {reason} : {}),
    ...(starting && !active?{reason:original===1?'Tu vi tầng này đã đầy.':poolClosed?'Hôm nay đã tu đủ 3 giờ trong Linh Trì. 0 giờ đặt lại.':'Cần học Pháp quyết vận công và dừng giao tranh trước khi bắt đầu.'}:{})
  }};
}

// Progress fields updated by the server survive an autosave captured during practice.
export function protectCultivation(saved, incoming) {
  if (!saved) return {...incoming,spiritRoots:undefined,tier:'pham-nhan',cultivation:{...incoming.cultivation,progress:0,breakthroughCount:0,breakthroughPills:0,
    initiation:{...incoming.cultivation?.initiation,rootProgress:undefined,rootTiers:undefined,rootFragments:undefined,rootFailures:undefined,foundationFailures:undefined,daoCo:undefined,rootGrades:undefined,alchemy:undefined,stoneTime:0}},
    journeys:{...incoming.journeys,realm:undefined,'tu-luyen':undefined}};
  const practice=saved.cultivation?.initiation ?? saved.journeys?.['tu-luyen'];
  const {cultivation}=incoming;
  const completedRootLesson = saved.journeys?.['chuong-1']?.flags?.includes('lesson-channel-root');
  const selected = completedRootLesson || saved.tier !== mortalTier.id ? practice?.element : cultivation?.initiation?.element;
  return {...incoming,journeys:{...incoming.journeys,realm:restorePlayer(saved).player.journeys.realm},spiritRoots:saved.spiritRoots,tier:saved.tier,cultivation:{
    ...cultivation,progress:saved.cultivation.progress,breakthroughCount:saved.cultivation.breakthroughCount,
    breakthroughPills:saved.cultivation.breakthroughPills,
    initiation:{...cultivation?.initiation,learned:practice?.learned === true || cultivation?.initiation?.learned === true,
      element:selected ?? practice?.element,rootProgress:practice?.rootProgress,rootTiers:practice?.rootTiers,rootFragments:practice?.rootFragments, alchemy:practice?.alchemy,
      daoCo:practice?.daoCo,rootGrades:practice?.rootGrades,rootFailures:practice?.rootFailures,foundationFailures:practice?.foundationFailures,
      stoneTime:practice?.stoneTime ?? 0,practiced:Boolean(practice?.practiced)}
  }};
}
