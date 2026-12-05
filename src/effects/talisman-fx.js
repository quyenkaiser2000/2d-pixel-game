import { areaVertices, traceSkillArea } from '../skills/ground-aim.js';
import { Painter, TAU, WHITE, clamp, createCompositor, createFrame, ease, ramp, seg } from './pixel-fx/painter.js';
import { GOLD, sparks } from './pixel-fx/sword-art.js';

const jade = ramp(['#102b2b', '#164b44', '#23826b', '#42ad83', '#7edcaa', '#b8ffd0', '#efffec']);
const violet = ramp(['#211937', '#402c65', '#664498', '#8e68d1', '#b49aef', '#e0ceff', '#fbf3ff']);
const paper = [[-8,-4],[4,-4],[9,-1],[8,4],[-7,4],[-9,1]];
const shadowPaper = [[-9,-5],[5,-5],[10,-2],[9,5],[-8,5],[-10,2]];
const rune = [[-4,0],[-1,0],[-1,-2],[2,-2],[2,1],[5,1],[5,-1]];
const diamondShape = [[0,-6],[4,0],[0,6],[-4,0]];

function path(p, points, color, alpha = 1) {
  for (let i = 1; i < points.length; i++) {
    p.line(points[i-1][0], points[i-1][1], points[i][0], points[i][1], color, alpha);
  }
}

function seal(p, x, y, angle, colors, alpha = 1) {
  p.place(x, y, false, angle);
  p.poly(shadowPaper, colors[0], alpha);
  p.poly(paper, colors[5], alpha);
  p.poly([[4,-4],[9,-1],[4,0]], colors[3], alpha);
  p.line(-7, 3, 7, 3, colors[3], alpha);
  path(p, rune, colors[1], alpha);
  p.light(4, -2, colors[6], .65 * alpha);
}

function flare(p, x, y, size, alpha, colors) {
  if (alpha <= 0) return;
  p.poly([[x-size,y],[x-2,y-2],[x,y-size*.65],[x+2,y-2],[x+size,y],[x+2,y+2],[x,y+size*.65],[x-2,y+2]], colors[4], alpha);
  p.line(x-size*.72, y, x+size*.72, y, colors[6], alpha);
  p.line(x, y-size*.44, x, y+size*.44, WHITE, alpha);
  p.glow(x, y, size, colors[4], alpha * .45);
}

function trace(ctx, project, center, area, fill, edge, width = 1.2) {
  traceSkillArea(ctx, project, center, area);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawAim(ctx, project, caster, {skill, center}, valid) {
  ctx.save();
  traceSkillArea(ctx, project, caster, {shape:'circle',radius:skill.range});
  ctx.setLineDash([4,5]);
  ctx.strokeStyle = '#14313bc0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#a5ddd5e8';
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.setLineDash([]);
  const edge = valid ? '#ffde8d' : '#ff8375';
  trace(ctx, project, center, skill.area, valid ? '#efbb4730' : '#e84b433b', edge, 1.6);
  const [x, y] = project(center.x, center.y);
  ctx.fillStyle = edge;
  ctx.fillRect(x - 5, y, 11, 1);
  ctx.fillRect(x, y - 5, 1, 11);
  ctx.restore();
}

function flight(p, project, spell, [x, y], reduced) {
  const {axis, center, distance, fired, age, impactAt, impactPoint, seed} = spell;
  if (fired) {
    const t = age - impactAt, strength = 1 - seg(t, .02, .2);
    const [hitX, hitY] = impactPoint ? project(impactPoint.x, impactPoint.y, 14) : [x, y];
    p.place(hitX, hitY);
    if (impactPoint) {
      flare(p, 0, 0, 13 + 12 * ease.outQuad(seg(t, 0, .13)), strength, GOLD);
      sparks(p, seed, reduced ? 5 : 13, 0, 0, t, {colors:GOLD,speed:[52,145],life:[.14,.36]});
    } else {
      flare(p, 0, 0, 9, strength * .55, GOLD);
    }
    return;
  }
  const [tailX, tailY] = project(center.x + axis.x * Math.max(0,distance - 40), center.y + axis.y * Math.max(0,distance - 40), 12);
  const angle = Math.atan2(y - tailY, x - tailX);
  p.place(x, y, false, angle);
  const length = Math.min(42, distance);
  p.poly([[-length,1],[-8,-5],[5,-2],[13,0],[3,3],[-12,3]], GOLD[2], .8);
  p.poly([[-length,0],[-11,-2],[8,-1],[13,0],[2,1],[-13,2]], GOLD[5], .95);
  p.glowLine(-length, 0, 7, 0, 6, GOLD[4], .4);
  for (let i = 1; i <= (reduced ? 3 : 7); i++) {
    const d = i * 5 + (age * 42) % 5;
    if (d < length) p.dot(-d, Math.sin(i * 11 + age * 17) * (2 + i * .55), GOLD[4], 1 - i / 9);
  }
  seal(p, x, y, angle, GOLD);
  p.place(x, y, false, angle);
  flare(p, 9, 0, 5, .67, GOLD);
}

function chain(p, from, to, progress, alpha) {
  const [x, y] = from, dx = to[0] - x, dy = to[1] - y;
  const links = Math.ceil(Math.hypot(dx, dy) / 6);
  const angle = Math.atan2(dy, dx);
  for (let i = 1; i <= links * progress; i++) {
    const t = i / links;
    p.place(x + dx * t, y + dy * t + Math.sin(t * Math.PI) * 8, false, angle);
    p.poly([[-4,0],[-2,-3],[2,-3],[4,0],[2,3],[-2,3]], jade[0], alpha);
    path(p, [[-3,0],[-1,-2],[2,-2],[3,0],[1,2],[-2,2],[-3,0]], jade[i % 2 ? 5 : 4], alpha);
    p.light(2, -1, jade[5], .48 * alpha);
  }
}

const trapSites = Array.from({length:8}, (_, i) => [Math.cos(i * TAU / 8), Math.sin(i * TAU / 8)]);

function trap(p, project, spell, [x, y], layer, reduced) {
  const {center, skill, age, fired, impactAt, impactPoint, seed} = spell;
  const t = fired ? age - impactAt : 0;
  const expired = fired && !impactPoint;
  const alpha = expired ? 1 - seg(t, 0, .34) : 1 - seg(t, .48, .88);
  const spread = ease.outCubic(seg(age, 0, .18));
  if (layer === 'back') {
    p.place(x, y);
    for (const [dx, dy] of trapSites) {
      const [sx, sy] = project(center.x + dx * skill.area.radius * spread, center.y + dy * skill.area.radius * spread);
      p.place(sx, sy, false, Math.atan2(dy, dx));
      p.poly(diamondShape, jade[1], alpha);
      p.line(0, -4, 0, 4, jade[5], alpha);
      p.line(-2, 0, 2, 0, jade[4], alpha);
    }
    return;
  }
  if (!impactPoint) {
    seal(p, x, y - 9 - 18 * (1 - spread) + Math.sin(age * 6) * 2, -.18, jade, alpha);
    return;
  }
  const binding = project(impactPoint.x, impactPoint.y, 16);
  const rush = ease.outCubic(seg(t, 0, .14));
  for (let i = 0; i < trapSites.length; i += 2) {
    const [dx, dy] = trapSites[i];
    chain(p, project(center.x + dx * 22, center.y + dy * 22), binding, rush, alpha);
  }
  p.place(...binding);
  flare(p, 0, 0, 18, (1 - seg(t, .025, .22)) * .85, jade);
  sparks(p, seed, reduced ? 4 : 13, 0, 0, t, {colors:jade,speed:[60,125],life:[.17,.45]});
}

function corners(p, sites, x, y, strength, spread, color, width) {
  const points = sites.map(([sx,sy]) => [(sx-x)*spread,(sy-y)*spread]);
  p.place(x, y);
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[(i+1)%points.length];
    p.beam(ax, ay, bx, by, width + 2, GOLD[1], strength);
    p.beam(ax, ay, bx, by, width, color, strength);
  }
}

function formation(p, project, spell, [x, y], layer, reduced) {
  const {center, skill, age, fired, impactAt, seed} = spell;
  const sites = areaVertices(center, skill.area).map(point => project(point.x, point.y));
  const gather = ease.outCubic(seg(age, 0, .36));
  if (!fired) {
    const tension = 1 - .62 * seg(age, .55, .64);
    if (layer === 'back') {
      corners(p, sites, x, y, .8 * gather * tension, 1, GOLD[4], 1.5);
      p.place(x, y);
      p.poly(diamondShape, GOLD[2], tension);
      p.light(0, 0, GOLD[6], tension);
    } else {
      for (let i = 0; i < sites.length; i++) {
        const [sx, sy] = sites[i];
        const drop = ease.inCubic(seg(age, .46, .65));
        const lift = (11 + 40 * gather) * (1 - drop);
        const aerialX = sx + (x - sx) * drop;
        const aerialY = sy + (y - sy) * drop - lift;
        p.place(aerialX, aerialY);
        p.glow(0, 0, 13, GOLD[4], tension * .37);
        if (age < .55) p.line(0, 6, sx - aerialX, sy - aerialY, GOLD[3], .58 * gather);
        seal(p, aerialX, aerialY, Math.PI / 2 + (i-1) * .26, GOLD, tension);
      }
    }
    return;
  }
  const t = age - impactAt;
  if (layer === 'back') {
    const cooling = 1 - seg(t, .28, .98);
    const shock = ease.outCubic(seg(t, 0, .43));
    corners(p, sites, x, y, cooling, 1, t < .13 ? GOLD[5] : GOLD[2], 2);
    if (t < .43) corners(p, sites, x, y, 1 - shock, 1 + .5 * shock, GOLD[5], 2);
    p.place(x, y);
    for (const [sx, sy] of sites) {
      const dx = sx - x, dy = sy - y;
      const points = [[0,0],[dx*.29-3,dy*.25],[dx*.43+3,dy*.49],[dx*.69-2,dy*.65],[dx*.9,dy*.92]];
      path(p, points, GOLD[1], cooling);
      path(p, points, t < .2 ? GOLD[6] : GOLD[3], cooling * (1 - seg(t, .2, .65)));
      p.glow(dx*.43+3, dy*.49, 8, GOLD[4], .32 * cooling);
    }
    return;
  }
  p.place(x, y);
  const lift = ease.outCubic(seg(t, 0, .085));
  const burn = 1 - seg(t, .055, .34);
  const height = lift * (reduced ? 62 : 96);
  if (burn > 0) {
    for (let i = 0; i < sites.length; i++) {
      const [sx, sy] = sites[i], dx = sx-x, dy = sy-y;
      p.poly([[dx-5,dy],[dx+6,dy],[dx* .53+3,dy-height*.63],[dx* .63-3,dy-height*.54]], GOLD[3], burn);
      p.line(dx, dy, dx*.56, dy-height*.61, GOLD[5], burn);
    }
    p.poly([[-17,0],[16,1],[8,-height*.6],[2,-height],[-5,-height*.7]], GOLD[2], burn);
    p.poly([[-10,1],[10,0],[4,-height*.71],[.5,-height],[-3,-height*.69]], GOLD[5], burn);
    p.poly([[-4,0],[5,0],[1,-height*.85],[-2,-height*.64]], WHITE, burn);
    p.glowLine(0, 0, 0, -height*.7, 13, GOLD[4], .65 * burn);
    flare(p, 0, -3, 23 + 12 * lift, (1 - seg(t, 0, .16)) * (reduced ? .65 : 1), GOLD);
  }
  sparks(p, seed, reduced ? 11 : 35, 0, -4, t, {colors:GOLD,speed:[82,210],life:[.22,.63],gravity:140});
  for (let i = 0; i < (reduced ? 5 : 12); i++) {
    const a = i * 2.39996 + seed, d = ease.outQuad(seg(t, 0, .85)) * (18 + 5 * (i % 5));
    const px = Math.cos(a)*d, py = Math.sin(a)*d - Math.sin(seg(t, 0, 1) * Math.PI) * (20 + (i % 4) * 10);
    const fade = 1 - seg(t, .55, 1);
    p.place(x+px, y+py, false, a + t * (i % 2 ? -5 : 5));
    p.poly([[0,-3],[3,-1],[1,3],[-2,1]], GOLD[3+i%3], fade);
    p.line(0, -2, 0, 2, GOLD[5], fade);
  }
}

function recall(p, spell, [x, y], layer, reduced) {
  const {age, seed, departure} = spell;
  const lift = departure ? 1 - ease.inCubic(seg(age, 0, .22)) : 1 - ease.outCubic(seg(age, .02, .31));
  const opening = ease.outCubic(seg(age, 0, .16));
  const fade = 1 - seg(age, .22, .56);
  if (layer === 'back') {
    p.place(x, y);
    p.poly([[0,-11*opening],[21*opening,0],[0,11*opening],[-21*opening,0]], violet[0], fade * .9);
    path(p, [[0,-11*opening],[21*opening,0],[0,11*opening],[-21*opening,0],[0,-11*opening]], violet[5], fade);
    return;
  }
  p.place(x, y);
  for (const side of [-1,1]) {
    const w = side * (4 + 13 * opening);
    const h = 18 + 33 * lift;
    p.poly([[0,0],[w,-5],[w*.74,-h*.53],[w*.4,-h]], violet[2], fade);
    path(p, [[0,0],[w,-5],[w*.74,-h*.53],[w*.4,-h]], violet[5], fade);
  }
  p.glow(0, -16, 19, violet[4], .5 * fade);
  const pulse = 1 - seg(age, .03, .22);
  if (pulse > 0) {
    const top = -18 - lift * 41, bend = departure ? 6 : -6;
    p.poly([[0,2],[-6,-10],[bend,-31],[0,top],[9,-29],[4,-9]], violet[3], pulse);
    path(p, [[0,0],[-3,-11],[bend,-31],[0,top]], violet[6], pulse);
  }
  flare(p, 0, departure ? -28 : -6, 22, pulse * .84, violet);
  sparks(p, seed, reduced ? 5 : 16, 0, departure ? -29 : -8, age, {colors:violet,speed:[42,105],life:[.24,.55],gravity:65});
  for (let i = 0; i < (reduced ? 3 : 6); i++) {
    const a = i * TAU / 6 + age * (departure ? -5 : 4);
    const r = departure ? 4 + opening * 23 : 30 - opening * 22;
    p.place(x + Math.cos(a) * r, y + Math.sin(a) * r * .38 - age * (departure ? 83 : 36), false, a);
    p.poly([[0,-4],[2,-2],[1,4],[-2,2]], violet[i % 2 ? 5 : 4], fade);
  }
}

function anchorSeal(p, anchor, [x, y], layer) {
  p.place(x,y);
  const open = ease.outCubic(seg(6-anchor.time, 0, .22));
  const fade = seg(anchor.time, 0, .35);
  if (layer === 'back') {
    p.ellipse(0, 0, 17*open, 8*open, violet[0], fade * .68);
    path(p, [[0,-8*open],[17*open,0],[0,8*open],[-17*open,0],[0,-8*open]], violet[4], fade);
  } else {
    seal(p, x, y-12-Math.sin(anchor.time*6)*2, -Math.PI/2, violet, fade);
    p.place(x, y-11);
    p.glow(0, 0, 12, violet[4], fade * .23);
  }
}

export function createTalismanFx(reducedEffects = {}) {
  function createSurface(width, height, headroom) {
    const blit = createCompositor();
    let frame, painter;

    return (ctx, [x, y], drawEffect) => {
      if (!frame) {
        frame = createFrame(width, height);
        painter = new Painter(frame);
      }
      frame.ox = Math.floor(x) - width / 2;
      frame.oy = Math.floor(y) - headroom;
      frame.color.fill(0);
      frame.light.fill(0);
      drawEffect(painter.reset());
      blit(ctx, frame, reducedEffects.matches ? .43 : .72);
    };
  }

  const paintCompact = createSurface(144, 126, 89);
  const paintFormation = createSurface(224, 208, 138);
  const paintMark = createSurface(24, 24, 12);

  function draw(ctx, project, layer, casts, anchor, targets, marks) {
    const reduced = Boolean(reducedEffects.matches);
    for (const spell of casts) {
      const {axis, center, distance, skill} = spell;
      if (axis && layer === 'back') continue;
      const ground = axis
        ? project(center.x + axis.x * distance, center.y + axis.y * distance, 14)
        : project(center.x, center.y);
      if (layer === 'back' && skill.area) {
        const t = spell.fired ? spell.age - spell.impactAt : 0;
        const isFormation = skill.area.shape === 'triangle';
        const opacity = spell.fired ? 1 - seg(t, .14, spell.impactPoint || isFormation ? .94 : .34)
          : ease.outCubic(seg(spell.age, 0, .18));
        ctx.save();
        ctx.globalAlpha *= opacity;
        const tone = isFormation ? ['#50301148','#d8a64e88'] : ['#14382f49','#8ee6b37a'];
        trace(ctx, project, center, skill.area, tone[0], tone[1]);
        ctx.restore();
      }
      const paint = skill.area?.shape === 'triangle' ? paintFormation : paintCompact;
      paint(ctx, ground, p => {
        if (axis) flight(p, project, spell, ground, reduced);
        else if (!skill.area) recall(p, spell, ground, layer, reduced);
        else if (skill.area.shape === 'triangle') formation(p, project, spell, ground, layer, reduced);
        else trap(p, project, spell, ground, layer, reduced);
      });
    }
    if (anchor) {
      const ground = project(anchor.x, anchor.y);
      paintCompact(ctx, ground, p => anchorSeal(p, anchor, ground, layer));
    }
    for (const target of targets) {
      const mark = marks.get(target.key);
      if (!mark) continue;
      const point = project(target.x, target.y, 29);
      paintMark(ctx, point, p => {
        const [x, y] = point;
        const alpha = seg(mark.time, 0, .28);
        p.place(x, y);
        p.poly(diamondShape, GOLD[1], alpha);
        p.line(0, -4, 0, 4, GOLD[5], alpha);
        p.line(-2, 0, 2, 0, GOLD[5], alpha);
        p.glow(0, 0, 8, GOLD[4], .27 * alpha);
      });
    }
  }

  return {drawAim, draw};
}
