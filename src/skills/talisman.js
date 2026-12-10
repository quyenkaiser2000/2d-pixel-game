import { directions } from '../characters/directions.js';
import { inSkillArea, validGroundAim } from './ground-aim.js';
import { createTalismanFx } from '../effects/talisman-fx.js';

export const talismanSkills = [
  {id:'truy-phu', name:'Truy Phù', icon:'truy-phu', aim:'instant', range:158, qiCost:2, cooldown:1.15,
    control:'Theo hướng nhìn hoặc mục tiêu quái đang khóa',
    description:'Phóng một lá phù. Kẻ địch trúng phù bị đánh dấu trong 5 giây.'},
  {id:'troi-anh-phu', name:'Trói Ảnh Phù', icon:'troi-anh-phu', aim:'ground', range:112,
    area:{shape:'circle',radius:25}, qiCost:5, cooldown:7,
    control:'Chọn tâm vùng tròn',
    description:'Đặt bẫy tồn tại 5 giây. Kẻ địch đầu tiên bước vào bị giữ chân 1 giây rồi chậm 2 giây.'},
  {id:'tam-tai-phu-tran', name:'Tam Tài Phù Trận', icon:'tam-tai-phu-tran', aim:'ground', range:123,
    area:{shape:'triangle',radius:45}, qiCost:8, cooldown:9,
    control:'Chọn tâm vùng tam giác',
    description:'Ba lá phù kết thành trận. Sau 0,65 giây, trận gây sát thương và tiêu dấu Truy Phù để tăng 50% sát thương.'},
  {id:'hoan-vi-phu', name:'Hoán Vị Phù', icon:'hoan-vi-phu', aim:'instant', qiCost:5, cooldown:13,
    control:'Nhấn lần nữa trong 6 giây để trở về',
    description:'Đặt phù tại chân. Trong 6 giây, thi triển lần nữa để trở về vị trí đã đặt, miễn phí chân khí.'}
];
export const talismanBook = {skillAt: slot => talismanSkills[slot - 1]};
export const returnTalisman = {...talismanSkills[3], id:'hoan-vi-tro-ve', name:'Về điểm đặt phù', qiCost:0, cooldown:0};

export function createTalismanCombat(hero, world, getTargets, getLock, {reducedEffects, onImpact = () => {}, strikeCast=(_cast,hit)=>hit()} = {}) {
  const fx = createTalismanFx(reducedEffects);
  let seed = 0;
  let casts = [], anchor;
  const marks = new Map();
  const point = () => ({x:hero.x, y:hero.y});
  const withinBounds = ({x,y}) => x >= 0 && y >= 0 && x < world.mapWidth && y < world.mapHeight;

  function cast(skill, center) {
    if (skill.aim === 'ground') {
      if (!validGroundAim(skill, hero, center, world)) return false;
      casts.push({skill, center, age:0, fired:false, seed:++seed});
    } else if (skill === returnTalisman) {
      if (!anchor || !world.canWalk(anchor.x, anchor.y)) return false;
      casts.push(
        {skill, center:point(), departure:true, age:0, end:.62, seed:++seed},
        {skill, center:anchor, age:0, end:.62, seed:++seed}
      );
      Object.assign(hero, {x:anchor.x, y:anchor.y});
      anchor = undefined;
    } else if (skill === talismanSkills[3]) {
      if (!world.canWalk(hero.x, hero.y)) return false;
      anchor = {...point(), time:6};
    } else {
      const target = getLock();
      const origin = point();
      const dx = target ? target.x - origin.x : 0, dy = target ? target.y - origin.y : 0;
      const distance = Math.hypot(dx, dy);
      const axis = distance && distance <= skill.range ? {x:dx / distance, y:dy / distance} : directions[hero.direction];
      casts.push({skill, center:origin, axis, distance:0, age:0, fired:false, seed:++seed});
    }
    return true;
  }

  function strike(spell,target,multiplier) {
    strikeCast(spell,()=>{
      if (target.hitDirect) target.hitDirect(multiplier);
      else target.hit(multiplier);
    });
  }

  function update(dt, active) {
    if (!active) {
      clear();
      return;
    }
    ageMarks(dt);
    if (!casts.length) return;
    const targets = casts.some(spell => !spell.fired && spell.skill !== returnTalisman) ? getTargets() : [];
    for (const spell of casts) {
      spell.age += dt;
      if (spell.fired || spell.skill === returnTalisman) continue;
      const {skill, center} = spell;
      if (spell.axis) {
        const next = Math.min(spell.distance + dt * 270, skill.range);
        const hits = targets.map(target => {
          const dx = target.x - center.x, dy = target.y - center.y;
          const along = dx * spell.axis.x + dy * spell.axis.y;
          return {target, along, across:Math.abs(dx * spell.axis.y - dy * spell.axis.x)};
        }).filter(({target, along, across}) => {
          const reach = target.radius ?? 12;
          return along >= 0 && along - reach <= next && along + reach >= spell.distance && across <= reach;
        }).sort((a,b) => a.along - b.along);
        const hit = hits[0]?.target;
        if (hit) {
          strike(spell,hit,.75);
          marks.set(hit.key, {time:5});
          spell.impactPoint = {x:hit.x, y:hit.y};
        }
        spell.distance = hit ? Math.max(spell.distance, Math.min(next, hits[0].along)) : next;
        spell.end = hit || next === skill.range || !withinBounds(projectilePoint(spell)) ? spell.age + (hit ? .38 : .17) : Infinity;
        spell.fired = Number.isFinite(spell.end);
        if (spell.fired) spell.impactAt = spell.age;
      } else if (skill.area.shape === 'circle') {
        const target = targets.find(candidate => inSkillArea(center, skill.area, candidate));
        if (target) {
          target.bind?.();
          strike(spell,target,.25);
          spell.impactPoint = {x:target.x, y:target.y};
          onImpact(2);
        }
        spell.fired = Boolean(target) || spell.age >= 5;
        if (spell.fired) spell.impactAt = spell.age;
        spell.end = spell.fired ? spell.age + (target ? .88 : .34) : Infinity;
      } else if (spell.age >= .65) {
        for (const target of targets) {
          if (!inSkillArea(center, skill.area, target)) continue;
          const multiplier=marks.delete(target.key) ? 2.1 : 1.4;
          strike(spell,target,multiplier);
        }
        spell.fired = true;
        spell.impactAt = spell.age;
        spell.end = spell.age + 1.02;
        onImpact(7);
      } else {
        spell.end = Infinity;
      }
    }
    casts = casts.filter(spell => spell.age < spell.end);
  }

  function ageMarks(dt) {
    if (anchor && (anchor.time -= dt) <= 0) anchor = undefined;
    for (const [key, mark] of marks) {
      mark.time -= dt;
      if (mark.time <= 0) marks.delete(key);
    }
  }

  function clear() {
    casts.length = 0;
    marks.clear();
    anchor = undefined;
  }

  function projectilePoint(spell) {
    return {x:spell.center.x + spell.axis.x * spell.distance, y:spell.center.y + spell.axis.y * spell.distance};
  }

  function draw(ctx, project, layer, aim) {
    if (!aim && !anchor && !casts.length && !marks.size) return;
    if (aim && layer === 'back') fx.drawAim(ctx, project, hero, aim, validGroundAim(aim.skill, hero, aim.center, world));
    fx.draw(ctx, project, layer, casts, anchor, layer === 'front' && marks.size ? getTargets() : [], marks);
  }

  return {cast, update, clear, draw, hasAnchor:() => Boolean(anchor)};
}
