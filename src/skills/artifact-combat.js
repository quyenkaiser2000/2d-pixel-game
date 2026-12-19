import {getArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';
import {calculateHitDamage} from './combat-stats.js';

// Values are percentages. The player-facing copy and the simulation use the
// same rank curves. In PvP only the treasure's contribution is reduced.
const skills={
  'thanh-lien':{name:'Thanh Liên Tái Sinh',passive:'Liên Hoa Dưỡng Mạch',seconds:12,
    tune:l=>({heal:6+l,regen:1+Math.floor(l/2)}),
    active:s=>'Sen nở, hồi ngay '+s.heal+'% máu tối đa.',
    innate:s=>'Mỗi 4 lần đánh trúng hồi '+s.regen+'% máu tối đa.'},
  'huyen-chung':{name:'Kim Chung Hộ Thể',passive:'Bất Động Tâm',seconds:14,
    tune:l=>({ward:11+l*2,guard:4+l}),
    active:s=>'Dựng khiên bằng '+s.ward+'% máu tối đa trong 5 giây.',
    innate:s=>'Giảm '+s.guard+'% sát thương nhận vào.'},
  'xich-ho-lo':{name:'Ly Hỏa Du Long',passive:'Tàn Hỏa',seconds:12,
    tune:l=>({power:80+l*15,ember:15+5*l,execute:7+l*2}),
    active:s=>'Hỏa long đánh thêm '+s.power+'% công. 3 đòn kế trong 5 giây thêm '+s.ember+'% công mỗi đòn.',
    innate:s=>'Tăng '+s.execute+'% sát thương lên mục tiêu dưới 40% máu.'},
  'bang-kinh':{name:'Băng Phách Kính Trận',passive:'Hàn Ngọc',seconds:13,
    tune:l=>({power:90+l*18,ward:6+l*2,guard:10+l*2}),
    active:s=>'Kính vỡ, đánh thêm '+s.power+'% công và tạo khiên '+s.ward+'% máu tối đa trong 5 giây.',
    innate:s=>'Khi dưới 50% máu, giảm '+s.guard+'% sát thương nhận vào.'},
  'loi-an':{name:'Cửu Tiêu Lôi Phạt',passive:'Dẫn Lôi',seconds:11,
    tune:l=>({power:165+l*25,third:20+5*l}),
    active:s=>'Gọi thiên lôi giáng xuống mục tiêu, đánh thêm '+s.power+'% công.',
    innate:s=>'Mỗi lần đánh trúng thứ 3 gây thêm '+s.third+'% công.'},
  'nhat-nguyet':{name:'Nhật Nguyệt Đồng Huy',passive:'Âm Dương Luân Chuyển',seconds:12,
    tune:l=>({power:180+l*30,heal:5+l,sun:12+l*2,moon:6+l}),
    active:s=>'Song luân hợp nhất, đánh thêm '+s.power+'% công và hồi '+s.heal+'% máu tối đa.',
    innate:s=>'Đòn lẻ tăng '+s.sun+'% sát thương. Đòn chẵn hút '+s.moon+'% sát thương gây ra thành máu.'}
};
const valid=(id,level)=>getArtifact(id) && Number.isInteger(level) && level>=1 && level<=maxArtifactLevel;
const cooldown=(skill,level)=>skill.seconds-(level-1)*.5;
// An armed strike waits this long for a confirmed hit, then fades without
// spending the cooldown.
export const artifactArmMs=5000;
export const artifactSkillKey='9';
// Treasures without bonus damage act on their owner at once. The others
// empower the next confirmed hit.
const instant=id=>!skills[id].tune(1).power;

export function artifactSkill(id,level=1) {
  if (!valid(id,level)) return;
  const skill=skills[id], values=skill.tune(level);
  return {name:skill.name,passive:skill.passive,cooldown:cooldown(skill,level),instant:instant(id),
    description:skill.active(values),passiveDescription:skill.innate(values)};
}

// Keep the lockout across swaps. Never carry a shield, charge or an
// alternating strike from a previous treasure into a different one.
export function syncArtifactState(state,pair) {
  const id=pair?.[0];
  if (id!==state.id) {
    state.id=id;
    state.hits=state.shield=state.embers=0;
    state.shieldUntil=state.emberUntil=state.armedUntil=0;
  }
}

function release(state,id,level,now,health,stats,scale) {
  const skill=skills[id], s=skill.tune(level);
  const hpAmount=percent=>Math.round(stats.maxHp*percent*scale/100);
  state.readyAt=now+1000*cooldown(skill,level);
  state.armedUntil=0;
  let recovery=0, shield=0;
  if (s.heal) recovery+=hpAmount(s.heal);
  if (s.ward) {
    shield=state.shield=hpAmount(s.ward);
    state.shieldUntil=now+5000;
  }
  if (s.ember) {
    state.embers=3;
    state.emberUntil=now+5000;
  }
  return {recovery,shield};
}

// The treasure's skill is manual (slot 9). Self-only skills resolve at once.
// Damage skills arm the next confirmed hit within artifactArmMs.
export function artifactActivate(state,pair,now,health,stats,pvp=false) {
  syncArtifactState(state,pair);
  if (!valid(pair?.[0],pair?.[1])) return {status:'none'};
  if (!(health.hp>0)) return {status:'down'};
  const remaining=Math.max(0,(state.readyAt??0)-now);
  if (remaining) return {status:'cooldown',remaining};
  if (state.armedUntil>now) return {status:'armed'};
  const [id,level]=pair;
  if (!instant(id)) {
    state.armedUntil=now+artifactArmMs;
    return {status:'armed'};
  }
  const {recovery,shield}=release(state,id,level,now,health,stats,pvp ? .5 : 1);
  const heal=Math.min(Math.max(0,stats.maxHp-health.hp),recovery);
  if (heal>0) health.hp+=heal;
  return {status:'cast',cast:{id,level,heal,shield,extra:0}};
}

export function artifactGuard(state,pair,now,health,stats,raw,pvp=false) {
  syncArtifactState(state,pair);
  if (!(raw>0) || !valid(pair?.[0],pair?.[1])) return raw;
  const [id,level]=pair;
  const guard=id==='huyen-chung' || (id==='bang-kinh' && health.hp<stats.maxHp*.5);
  const reduction=guard ? skills[id].tune(level).guard*(pvp ? .5 : 1) : 0;
  let damage=reduction ? Math.max(1,Math.round(raw*(1-reduction/100))) : raw;
  if (state.shield>0 && now<state.shieldUntil) {
    const absorbed=Math.min(state.shield,damage);
    state.shield-=absorbed;
    damage-=absorbed;
  }
  return damage;
}

// Called once per confirmed hit, before HP is deducted from the target.
// Burning ticks and the treasure's bonus damage don't re-enter this path.
export function artifactHit(state,pair,now,health,stats,target,raw,pvp=false) {
  syncArtifactState(state,pair);
  if (!valid(pair?.[0],pair?.[1]) || !(raw>0) || !(health.hp>0) || !(target.hp>0)) return {damage:target.mitigate?.(raw)??raw};
  const [id,level]=pair;
  const skill=skills[id], s=skill.tune(level);
  const scale=pvp ? .5 : 1;
  const ready=state.armedUntil>now && now>=(state.readyAt??0);
  const hpAmount=percent=>Math.round(stats.maxHp*percent*scale/100);
  const bonus=percent=>calculateHitDamage(percent*scale/100,stats.attack,target.defense??0,{defenderRoots:target.spiritRoots});
  let damage=raw, recovery=0, shield=0;
  state.hits++;
  if (id==='thanh-lien' && state.hits%4===0) recovery+=hpAmount(s.regen);
  if (id==='xich-ho-lo') {
    if (target.hp<target.maxHp*.4) damage+=Math.round(raw*s.execute*scale/100);
    if (state.embers>0 && now<state.emberUntil) {
      damage+=bonus(s.ember);
      state.embers--;
    }
  }
  if (id==='loi-an' && state.hits%3===0) damage+=bonus(s.third);
  if (id==='nhat-nguyet' && state.hits%2) damage+=Math.round(raw*s.sun*scale/100);
  if (ready) {
    if (s.power) damage+=bonus(s.power);
    const released=release(state,id,level,now,health,stats,scale);
    recovery+=released.recovery;
    shield=released.shield;
  }
  // Only damage that reached HP can drain life. Resolve shields once, after bonuses.
  const extra=damage-raw;
  if (target.mitigate) damage=target.mitigate(damage);
  if (id==='nhat-nguyet' && state.hits%2===0) {
    recovery+=Math.round(Math.min(target.hp,damage)*s.moon*scale/100);
  }
  const heal=Math.min(Math.max(0,stats.maxHp-health.hp),recovery);
  if (heal>0) health.hp+=heal;
  return {damage,heal,cast:ready?{id,level,heal,shield,extra}:undefined};
}

// A transient status for the local player's portrait. Never store it in saves.
// [cooldown ms, shield, armed ms]
export function artifactStatus(state,now) {
  if (!state) return;
  const remaining=Math.max(0,(state.readyAt??0)-now);
  const shield=state.shieldUntil>now ? state.shield : 0;
  const armed=Math.max(0,(state.armedUntil??0)-now);
  if (remaining || shield || armed) return armed ? [remaining,shield,armed] : [remaining,shield];
}
