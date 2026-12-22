export function validGroundAim(skill, caster, point, world) {
  return Boolean(point && point.x >= 0 && point.y >= 0 &&
    point.x < world.mapWidth && point.y < world.mapHeight &&
    Math.hypot(point.x - caster.x, point.y - caster.y) <= skill.range);
}

export function groundPoint(world, {x, y}) {
  return world.groundPointAt?.(x, y) ?? {x, y};
}

export function areaVertices(center, {shape, radius, tilt = 1}) {
  const count = shape === 'triangle' ? 3 : 64;
  return Array.from({length:count}, (_, index) => {
    const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
    return {x:center.x + Math.cos(angle) * radius, y:center.y + Math.sin(angle) * radius * tilt};
  });
}

export function inSkillArea(center, area, point) {
  if (area.shape === 'circle') return Math.hypot(point.x - center.x, (point.y - center.y) / (area.tilt ?? 1)) <= area.radius;
  const vertices = areaVertices(center, area);
  return vertices.every(({x, y}, index) => {
    const next = vertices[(index + 1) % vertices.length];
    return (next.x - x) * (point.y - y) - (next.y - y) * (point.x - x) >= -1e-8;
  });
}

export function traceSkillArea(ctx, project, center, area) {
  ctx.beginPath();
  for (const [index, {x, y}] of areaVertices(center, area).entries()) {
    const [px, py] = project(x, y);
    if (index) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
}
