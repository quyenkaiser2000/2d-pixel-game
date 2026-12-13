import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto';
import {swordImpact} from '../src/skills/sword-practice.js';
import {masteryThresholds} from '../src/skills/sword-study.js';

// Chỉ cần khóa ký cho các lần đánh chưa lưu trong phiên máy chủ này.
const key = randomBytes(32);
const credited = new WeakMap();
const cap = masteryThresholds.at(-1);

function sign(accountId, skill, xp) {
  return createHmac('sha256', key).update(JSON.stringify([String(accountId),skill,xp])).digest();
}

// Biên nhận ghi tổng điểm thực chiến, tách khỏi điểm tập. Gửi lại cùng biên nhận
// sau khi lưu, hoặc gửi bản lưu cũ sau khi vượt mốc, không thể cộng thêm lần nữa.
export function creditSwordHit(player, skill, cast, detail) {
  const hit = swordImpact(cast, detail);
  if (!hit) return;
  const message = {t:'sword-practice', skill, ...hit};
  if (player.accountId == null || !hit.points) return message;
  if (!credited.has(player)) credited.set(player, new Map());
  const totals = credited.get(player);
  const from = Math.max(totals.get(skill) ?? 0, player.sword?.confirmed?.[skill] ?? 0);
  const xp = Math.min(cap, from + hit.points);
  totals.set(skill, xp);
  message.proof = {xp, mac:sign(player.accountId, skill, xp).toString('hex')};
  return message;
}

export function pendingSwordXP(player, skill) {
  return Math.max(0, (credited.get(player)?.get(skill) ?? 0) - (player.sword?.confirmed?.[skill] ?? 0));
}

export function verifiedSwordXP(accountId, skill, proof) {
  if (accountId == null || !Number.isSafeInteger(proof?.xp) || proof.xp < 1 || proof.xp > cap ||
      typeof proof.mac !== 'string' || !/^[a-f0-9]{64}$/.test(proof.mac)) return 0;
  return timingSafeEqual(Buffer.from(proof.mac, 'hex'), sign(accountId, skill, proof.xp)) ? proof.xp : 0;
}
