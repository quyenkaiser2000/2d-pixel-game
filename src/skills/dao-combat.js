import {directions} from '../characters/directions.js';
import {daoSkills} from './dao-catalog.js';
import {daoRangeScale, syncDao, targetId} from './dao-modifiers.js';

export {createDaoState, daoActive, daoDefense, daoImpact, daoRangeScale,
  daoStatus, releaseDaoGuard} from './dao-modifiers.js';

// One timeline for training, local enemies, and the presence server. A cast holds
// coordinates and actor ids only. Hit tests always use the latest target samples.
const skills = new Map(daoSkills.map(skill => [skill.id, skill]));
function timeline(id, type, duration, pulses = [], lane) {
  const {range} = skills.get(id).effect;
  return [id, Object.freeze({type, range, duration, pulses:Object.freeze(pulses), lane})];
}

const profiles = new Map([
  timeline('tam-tai-phi-kiem', 'self', 6000, [180, 2180, 4180]),
  timeline('truy-tinh-kiem', 'target', 1040, [180, 480, 780, 1040]),
  timeline('thien-ha-dao-quyen', 'direction', 5000, Array.from({length:10}, (_, i) => 350 + i * 500), 36),
  timeline('luu-tinh-kiem', 'direction', 380, [110, 240, 380], 15),
  timeline('phong-loi-bo-kiem', 'direction', 470, [70, 270, 470], 18),
  timeline('kinh-hong-nhat-thuan', 'target', 140, [140]),
  timeline('ban-thach-kiem-the', 'self', 2000),
  timeline('thuy-kinh-hoi-phong', 'self', 600),
  timeline('kim-cuong-tran-kiem', 'self', 450, [450])
]);
const rain = {pulses:[180]};

export const isDaoSkill = id => skills.has(id);
export const daoAim = id => profiles.get(id);

export function canCastDao(id, opts) {
  const skill = skills.get(id);
  return !!skill && (skill.daoLevel < 3 || (opts.dao === skill.dao && opts.level >= 3));
}

const finite = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
const copy = p => ({x:p.x, y:p.y});
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const advance = (p, axis, length) => ({x:p.x + axis.x * length, y:p.y + axis.y * length});
const radius = target => Number.isFinite(target.radius) ? Math.max(0, target.radius) : 0;
// Boss lock points lie on the near edge. Test areas against the true center so
// the same hit radius isn't added twice.
const centerOf = t => Number.isFinite(t.aimX) && Number.isFinite(t.aimY) ? {x:t.aimX, y:t.aimY} : t;

function direction(from, to) {
  const length = distance(from, to);
  if (!length) return {x:1, y:0};
  return {x:(to.x - from.x)/length, y:(to.y - from.y)/length};
}

function samples(opts, cast) {
  const targets = typeof opts.targets === 'function' ? opts.targets(cast) : opts.targets;
  return Array.from(targets ?? []).filter(t => finite(t) && targetId(t) != null &&
    !t.ko && !t.protected && !(t.hp <= 0));
}

function nearest(targets, center, range, id) {
  let selected;
  for (const t of targets) {
    if (id != null && id !== targetId(t)) continue;
    const d = distance(center, t);
    if (d <= range && (!selected || d < range)) {
      range = d;
      selected = t;
    }
  }
  return selected;
}

export function startDaoCast(state, opts) {
  const {id, form, now, origin, aim} = opts;
  if (!canCastDao(id, opts) || !Number.isFinite(now) || !finite(origin) || (aim != null && !finite(aim))) return null;
  syncDao(state, opts);
  const profile = daoAim(id);
  const cast = {id, swordId:id, form, at:now, until:now + profile.duration, index:0,
    origin:copy(origin), aim:copy(origin), targetId:null, axis:{x:1, y:0}};
  if (profile.type === 'target') {
    const target = nearest(samples(opts, cast), origin, profile.range, opts.targetId);
    if (!target) return null;
    cast.targetId = targetId(target);
    cast.generation = target.generation;
    cast.aim = copy(target);
    cast.axis = direction(origin, target);
  } else if (profile.type === 'direction') {
    if (aim) {
      const length = distance(origin, aim);
      if (!Number.isFinite(length) || length <= 0) return null;
      cast.axis = direction(origin, aim);
    }
    cast.aim = advance(origin, cast.axis, profile.range);
  }
  if (!profile.pulses.length) state.guard = cast;
  else state.casts.push(cast);
  return cast;
}

// Sort by distance along the lane. A large monster can have multiple samples,
// including one outside the lane: only deduplicate AFTER intersection testing.
function inLane(targets, start, axis, length, width) {
  const hits = new Map();
  for (const target of targets) {
    const center = centerOf(target);
    const x = center.x - start.x, y = center.y - start.y;
    const along = x * axis.x + y * axis.y;
    const across = Math.abs(x * axis.y - y * axis.x);
    const outsideX = Math.max(-along, along - length, 0);
    const outsideY = Math.max(across - width, 0);
    if (outsideX ** 2 + outsideY ** 2 > radius(target) ** 2) continue;
    const key = targetId(target);
    if (!hits.has(key) || hits.get(key).along > along) hits.set(key, {target, along});
  }
  return Array.from(hits.values()).sort((a, b) => a.along - b.along).map(hit => hit.target);
}

function around(targets, center, range, hit) {
  const seen = new Set();
  for (const target of targets) {
    const id = targetId(target);
    if (seen.has(id) || distance(center, centerOf(target)) > range + radius(target)) continue;
    seen.add(id);
    hit(target);
  }
}

function step(cast, opts, from, targets, width, hit) {
  const to = opts.move?.(advance(from, cast.axis, 56), cast);
  if (!finite(to) || distance(to, from) < 1) return from;
  const line = inLane(targets, from, direction(from, to), distance(from, to), width);
  const direct = new Set(line.map(targetId));
  let arc, reach = 64;
  for (const target of line) {
    if (!hit(target)) continue;
    for (const other of targets) {
      if (direct.has(targetId(other))) continue;
      const d = distance(target, other);
      if (d <= reach) {
        arc = other;
        reach = d;
      }
    }
  }
  if (arc) {
    cast.chain = true;
    hit(arc, 1);
    cast.chain = false;
  }
  return copy(to);
}

function pulse(cast, opts, from, profile) {
  const {id, axis, index, origin} = cast;
  const targets = samples(opts, cast);
  const scale = daoRangeScale(opts);
  const hit = (target, stage = 0) => {
    const multiplier = cast.rain ? 1 : skills.get(id).damageStages[stage].damageMultiplier;
    return opts.hit({cast, target, multiplier,
      critical:!cast.rain && id === 'kinh-hong-nhat-thuan',
      push:!cast.rain && id === 'thien-ha-dao-quyen' ? 8 : 0,
      dx:axis?.x ?? 0, dy:axis?.y ?? 0}) !== false;
  };

  if (cast.rain) {
    around(targets, origin, cast.radius, hit);
    return from;
  }
  const {lane, range} = profile;
  switch (id) {
    case 'tam-tai-phi-kiem': {
      const target = nearest(targets, from, range * scale);
      if (target) hit(target);
      break;
    }
    case 'truy-tinh-kiem': {
      const target = nearest(targets, from, range, cast.targetId);
      if (!target || target.generation !== cast.generation) break;
      if (index < 3) {
        if (hit(target)) cast.landed = (cast.landed ?? 0) + 1;
      } else if (cast.landed === 3) hit(target, 1);
      break;
    }
    case 'thien-ha-dao-quyen':
      // Move the lane with the caster, preserving the axis captured at cast time.
      for (const target of inLane(targets, from, axis, range, lane * scale)) hit(target);
      break;
    case 'luu-tinh-kiem':
      for (const target of inLane(targets, from, axis, range, lane * scale)) {
        hit(target);
        if (index < 2) break;
      }
      break;
    case 'phong-loi-bo-kiem':
      return step(cast, opts, from, targets, lane * scale, hit);
    case 'kinh-hong-nhat-thuan': {
      const target = nearest(targets, from, range, cast.targetId);
      if (!target || target.generation !== cast.generation) break;
      // A player has an explicit facing. For targets without one (e.g. posts)
      // cross to the far side along the incoming line.
      const facing = directions[target.direction ?? target.victim?.state?.d];
      const behind = finite(facing) ? advance(target, facing, -18) : advance(target, direction(from, target), 18);
      const to = opts.move?.(behind, cast);
      if (!finite(to)) break;
      // Movement is clipped by terrain and control effects on the host.
      if (distance(to, centerOf(target)) <= 24 + radius(target)) hit(target);
      return copy(to);
    }
    case 'kim-cuong-tran-kiem':
      around(targets, from, range * scale, hit);
      break;
  }
  return from;
}

export function tickDao(state, opts) {
  syncDao(state, opts);
  let from = finite(opts.origin) ? copy(opts.origin) : null;
  // Snapshot the queue: daoImpact may enqueue rain during a hit.
  for (const cast of state.casts.splice(0)) {
    const profile = cast.rain ? rain : daoAim(cast.id);
    while (cast.index < profile.pulses.length && cast.at + profile.pulses[cast.index] <= opts.now) {
      from = pulse(cast, opts, from ?? cast.origin, profile);
      cast.index++;
    }
    if (cast.until > opts.now) state.casts.push(cast);
  }
}
