// Per fighter, never persisted. Timestamps use the caller's millisecond clock.
// A cast object is the unit of accounting even for attacks hitting many times.
const dash = new Set(['tang-phong-bo', 'phong-loi-bo-kiem']);
const execute = new Set(['luu-tinh-kiem', 'nhat-kiem-cach-the', 'kinh-hong-nhat-thuan']);
const flying = new Set(['ngu-kiem-phi-hong', 'linh-kiem-ho-than', 'tam-tai-phi-kiem', 'truy-tinh-kiem', 'thien-ha-dao-quyen', 'van-kiem-quy-tong',
  'kiem-quang-phan-hoa', 'ban-menh-phi-kiem']);
// Kiếm Cương Bất Hoại: phần Máu tối đa làm khiên và phần phản lại của lượng đã đỡ.
const aegis = Object.freeze({pool:.3, reflect:.4});
const guards = new Set(['ban-thach-kiem-the', 'thuy-kinh-hoi-phong', 'kiem-cuong-bat-hoai']);
export const isDaoGuard = id => guards.has(id);
const counter = new Set(['kim-cuong-tran-kiem', 'thien-kiem-tram']);
const equipped = (opts, id) => opts.equipped?.(id) === true;

export const daoRangeScale = opts => equipped(opts, 'kiem-hai-vo-bien') ? 1.15 : 1;

export function createDaoState() {
  return {
    dao:null, stacks:0, marks:new Map(), casts:[], impacts:new WeakMap(),
    guard:null, shield:0, shieldUntil:0, shieldReady:0, nextHurt:0,
    critUntil:0, counterUntil:0
  };
}

export function targetId(target) {
  const id = target?.id ?? target?.target?.id ?? target?.key;
  if (typeof id === 'string' || Number.isFinite(id)) return id;
  // The solo wolf's key is a server object. Never expose this object in packets.
  return target?.hitWolf ? 'wolf' : null;
}

function expire(state, now) {
  if (state.shieldUntil <= now) state.shield = 0;
  if (state.guard?.until <= now) state.guard = null;
  for (const [id, mark] of state.marks) if (mark.until <= now) state.marks.delete(id);
}

export function syncDao(state, opts) {
  const dao = opts.level >= 1 ? opts.dao ?? null : null;
  if (state.dao !== dao) {
    // Swapping a preset cannot carry buffs or pending sword rain to the next school,
    // or reset the emergency shield cooldown.
    Object.assign(state, createDaoState(), {dao, shieldReady:state.shieldReady});
  }
  expire(state, opts.now);
}

export function daoStatus(state, now) {
  expire(state, now);
  const marks = Array.from(state.marks, ([id,mark]) => ({id,...mark}));
  return {dao:state.dao, stacks:state.stacks, marks, shield:state.shield,
    defense:state.guard?.id ?? null, until:state.guard?.until ?? 0};
}

export function daoActive(state, now) {
  return Boolean(state.casts.length || state.guard?.until > now || state.shieldUntil > now || state.marks.size);
}

export function releaseDaoGuard(state, now) {
  if (state.guard?.id !== 'ban-thach-kiem-the' || state.guard.until <= now) return false;
  state.guard = null;
  return true;
}

function gain(state, amount) {
  state.stacks = Math.min(5, state.stacks + amount);
}

function condense(state, opts, impact, result) {
  const {id, now, cast, target} = opts;
  if (impact.targets.size === 1) {
    if (state.stacks === 5) {
      state.stacks = 0;
      result.rain = true;
      if (equipped(opts, 'khi-quan-truong-hong')) result.refundQi = 7;
      const origin = {x:target.x, y:target.y};
      if (Number.isFinite(origin.x) && Number.isFinite(origin.y)) {
        state.casts.push({id, swordId:id, rain:true, source:cast, at:now, until:now + 180,
          origin, aim:origin, radius:65 * daoRangeScale(opts), index:0});
      }
    } else gain(state, 1);
  }
  if (impact.targets.size === 2 && flying.has(id) && equipped(opts, 'van-kiem-dong-nguyen')) gain(state, 1);
  if (impact.targets.size === 3 && opts.level >= 2) gain(state, 1);
}

function shadow(state, opts, impact, result, key) {
  const {id, cast, now} = opts;
  const mark = state.marks.get(key);
  if (dash.has(id) && !cast.chain) {
    // A Phong Lôi traversal has three independent steps. Arcs never add marks.
    const step = id === 'phong-loi-bo-kiem' ? cast.index : 0;
    impact.steps ??= new Map();
    if (impact.steps.has(key) && impact.steps.get(key) === step) return;
    impact.steps.set(key, step);
    const count = Math.min(3, (mark?.count ?? 0) + 1);
    state.marks.set(key, {count, until:now + 5000});
    if (count === 3 && mark?.count !== 3 && !impact.reduced && equipped(opts, 'tan-anh-hoi-phong')) {
      impact.reduced = true;
      result.reduceDashMs = 1500;
    }
  }
  if (!mark || !execute.has(id)) return;
  if (id === 'luu-tinh-kiem' && cast.index !== undefined && cast.index !== 2) return;
  state.marks.delete(key);
  result.marks = mark.count;
  result.multiplier *= 1 + mark.count * .1;
  if (mark.count < 3) return;
  if (opts.level >= 2) result.critical = true;
}

// Damage multiplier already includes critical scaling. Call only after checking
// invulnerability and collision. Generated rain and reflections cannot proc again.
export function daoImpact(state, opts) {
  const {cast, id, target, now} = opts;
  const result = {multiplier:opts.multiplier, critical:false, rain:false, refundQi:0, reduceDashMs:0, marks:0};
  if (!cast || typeof cast !== 'object' || cast.rain || opts.reflected || !(opts.multiplier > 0)) return result;
  syncDao(state, opts);
  const key = targetId(target);
  if (key === null) return result;
  let impact = state.impacts.get(cast);
  const first = !impact;
  if (first) {
    impact = {targets:new Set(), scale:1};
    state.impacts.set(cast, impact);
  }
  const fresh = !impact.targets.has(key);
  impact.targets.add(key);

  if (state.dao === 'khi' && fresh) condense(state, opts, impact, result);
  if (state.dao === 'anh') shadow(state, opts, impact, result, key);
  if (dash.has(id) && !cast.chain && equipped(opts, 'anh-bo-vo-tung')) state.critUntil = now + 2000;
  if (state.dao === 'cuong' && first && counter.has(id)) {
    impact.scale += state.stacks * .1;
    state.stacks = 0;
  }
  result.multiplier *= impact.scale;
  if (state.counterUntil > now && equipped(opts, 'ta-luc-da-luc')) {
    result.multiplier *= 1.25;
    state.counterUntil = 0;
  }
  const hp = target.hp ?? target.target?.health?.hp;
  const maxHp = target.maxHp ?? target.target?.stats?.maxHp;
  if (hp > 0 && hp < maxHp * .3 && equipped(opts, 'nhat-kich-tat-sat')) result.multiplier *= 1.15;
  // One chance per cast, even for volleys. A confirmed boss break takes precedence.
  const proc = first && state.critUntil > now && equipped(opts, 'anh-bo-vo-tung') &&
    (opts.random ?? Math.random)() < .2;
  result.critical = !opts.noCrit && Boolean(result.critical || opts.critical || proc || id === 'kinh-hong-nhat-thuan');
  if (result.critical) result.multiplier *= 1.5;
  return result;
}

export function daoDefense(state, opts) {
  syncDao(state, opts);
  const {now, hp, maxHp, reflected} = opts;
  let damage = Math.max(0, Math.round(opts.damage ?? 0));
  let reflect = 0, cast = null;
  const guard = state.guard;
  if (opts.blocked) damage = 0;
  else if (!reflected && guard && damage > 0) {
    if (guard.id === 'thuy-kinh-hoi-phong' && opts.projectile) {
      reflect = damage;
      damage = 0;
      state.guard = null;
      cast = guard;
    } else if (guard.id === 'ban-thach-kiem-the') {
      const reduction = Math.round(damage * .4);
      damage -= reduction;
      reflect = Math.floor(reduction / 2);
      if (reduction && !guard.triggered) cast = guard;
    } else if (guard.id === 'kiem-cuong-bat-hoai') {
      guard.pool ??= Math.round(maxHp * aegis.pool);
      const taken = Math.min(guard.pool, damage);
      guard.pool -= taken;
      damage -= taken;
      reflect = Math.floor(taken * aegis.reflect);
      if (taken && !guard.triggered) cast = guard;
      if (!guard.pool) state.guard = null;
    }
    if (cast) cast.triggered = true;
  }
  const defended = !reflected && (opts.blocked || cast);
  if (defended && equipped(opts, 'ta-luc-da-luc')) state.counterUntil = now + 4000;
  if (state.dao === 'cuong') {
    if (equipped(opts, 'kim-cuong-kiem-cot')) damage = Math.round(damage * (1 - state.stacks * .03));
    if (defended) {
      const since = cast?.at ?? opts.guardSince;
      gain(state, opts.level >= 2 && now >= since && now - since <= 400 ? 3 : 2);
    } else if (!reflected && damage > 0 && now >= state.nextHurt && !guard?.triggered) {
      gain(state, 1);
      state.nextHurt = now + 1000;
    }
  }
  const absorbed = Math.min(state.shield, damage);
  state.shield -= absorbed;
  damage -= absorbed;
  if (damage > 0 && hp > damage && hp - damage < maxHp * .3 && now >= state.shieldReady &&
      equipped(opts, 'bat-dong-kiem-tam')) {
    state.shield = Math.ceil(maxHp * .15);
    state.shieldUntil = now + 5000;
    state.shieldReady = now + 30000;
  }
  return {damage, reflect, blocked:!!opts.blocked || (opts.damage > 0 && damage === 0), cast};
}
