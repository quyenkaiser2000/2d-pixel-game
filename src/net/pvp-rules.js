import {seaMapId} from '../maps/bac-minh/layout.js';
import {iceVeinMapId} from '../maps/dong-bang-mach/layout.js';
import {lavaMapId} from '../maps/dung-nham/layout.js';
// Luật PvP dùng chung cho server và client.
import { retreatMapId } from '../maps/cultivation-retreat.js';
import { traceWalk } from '../engine/walk-collision.js';

import {trials} from '../maps/trials.js';
export const safeMaps = new Set(['tran-uyen-thu-trieu',...trials.map(t=>t.id),'tong-mon', retreatMapId, iceVeinMapId, seaMapId, lavaMapId]); // vùng an toàn: không PK
export const respawnPoint = {map:'tong-mon', x:1700, y:1095};   // giữa quảng trường Tông Môn, trước tế đàn
export const respawnSeconds = 3;
export const comboKnockdownMs = 400;
export const knockdownRecoveryMs = 100;
export const dashDodgeSeconds = .225;                   // đang lướt (bằng thời gian lướt trong combat.js) thì né được đòn PK

// Điểm dừng của cú lướt (cùng quãng đường và đường cong với combat.js), từ trạng thái gửi lên mạng.
export const dashDistance = axis => 65 - 16 * axis.y * axis.y;
export function dashProgress(age) {
  const t = Math.min(1, Math.max(0, age / dashDodgeSeconds));
  return t * t * (3 - 2 * t);
}
export function dashLanding(x, y, axis, age, canWalk) {
  const left = dashDistance(axis) * (1 - dashProgress(age));
  const dx = axis.x * left, dy = axis.y * left;
  return canWalk ? traceWalk(canWalk, x, y, dx, dy) : {x:x + dx, y:y + dy};
}

export const pvpMeleeContactRadius = 4;

// Điểm (x, y) có nằm trong vùng chém của chiêu không (cùng công thức với cọc tập); slack bù độ trễ mạng.
export function inStrikeArea(from, axis, technique, x, y, slack = 0) {
  const dx = x - from.x, dy = y - from.y;
  const forward = dx * axis.x + dy * axis.y, sideways = dx * axis.lx + dy * axis.ly;
  const reach = technique.reach * (1 - .2 * axis.y * axis.y);
  return forward >= 3 - slack && forward <= reach + slack && Math.abs(sideways) <= technique.lane + slack;
}

// Ngồi thiền hồi 10% máu tối đa mỗi giây.
export const meditationHpFractionPerSecond = .1;

// Điểm nằm trong vùng đánh trúng (tâm, bán kính) gần người ra chiêu nhất; chiêu khoá nhắm vào đây để vừa tầm vừa trúng.
export function nearestInArea(from, center, radius) {
  const distance = Math.hypot(center.x - from.x, center.y - from.y), inside = radius * .9;
  const ratio = distance > inside ? (distance - inside) / distance : 0;
  return {x:from.x + (center.x - from.x) * ratio, y:from.y + (center.y - from.y) * ratio};
}

// Chiêu tính trúng theo điểm: lấy mẫu cả vùng đánh trúng (điểm gần nhất, tâm, hai vành) để chiêu chạm tới vùng ở đâu cũng trúng.
export function areaSamples(from, center, radius) {
  const points = [nearestInArea(from, center, radius), {x:center.x, y:center.y}];
  for (const scale of [.9,.5]) for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    points.push({x:center.x + Math.cos(angle) * radius * scale, y:center.y + Math.sin(angle) * radius * scale});
  }
  return points;
}
