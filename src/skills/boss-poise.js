// Break requires sustained pressure. A single heavy hit cannot skip a boss phase.
export function guardFor(maxHp) {
  const guard=Math.ceil(maxHp*.18);
  return {guard,poise:guard};
}

export function drainGuard(actor,damage) {
  if (!actor.guard || !actor.poise || damage<=0 || !actor.hp) return false;
  actor.poise=Math.max(0,actor.poise-Math.min(damage,Math.ceil(actor.guard/6)));
  return actor.poise===0;
}
