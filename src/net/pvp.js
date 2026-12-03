import { createRemoteRenderer, presence } from './presence.js';
import { techniques } from '../skills/sword-combo.js';
import { directionFromVector, directionReach } from '../characters/directions.js';
import { formatNumber } from '../ui/hud.js';
import { safeMaps } from './pvp-rules.js';

/* Gắn PvP vào vòng lặp của một map. Map nào cũng chỉ cần:
   - hitPlayers(technique, axis) trong hitEnemy của combat
   - attach(combat, localRenderer) để có renderer vẽ kèm người khác
   - update(now, dt) mỗi khung hình (trước khi vẽ)
   - knockedOut() để chặn điều khiển khi đang gục
   - hurt(damage) khi quái đánh trúng mình (máu do server giữ)
   - dispose() khi rời map
   Gục ở đâu cũng được truyền tống về quảng trường Tông Môn (main.js nghe presence.onRespawn). */
export function createPvp({ctx, atlases, effects, hero, hud, renderOptions = {}, fadeLocal = true}) {
  let others, combat, wasKo = false, announced = false, holdUntil = 0;
  let lockedId = null, shownLock = false;
  const lockRange = 280, releaseRange = 420;
  const safe = () => safeMaps.has(presence.map());

  function hitPlayers(technique, axis) {
    if (!others || presence.me()?.ko || safeMaps.has(presence.map())) return false;
    const targets = others.inReach(hero, axis, technique, directionReach(axis));
    for (const {id} of targets) presence.sendHit(id, techniques.indexOf(technique));
    return targets.length > 0;
  }

  const offHit = presence.onHit(event => {
    if (!others) return;
    const victim = others.actor(event.v);          // không có trong danh sách người khác => chính mình
    const at = victim ?? hero;
    effects.burst(at.x, at.y, 25, combat.fight.direction, techniques[event.i]?.hit.particles ?? 10, false);
    if (!victim) {
      hero.hp = event.hp;
      if (event.ko) announced = true;
      hud.showStatus(event.ko ? `Bị ${event.an} hạ gục` : `${event.an} chém trúng bạn −${event.dmg}`);
    } else if (event.ko) hud.showStatus(`${event.an} đã hạ gục ${event.vn}`);
  });

  // Người chơi khác vẽ cùng lúc với nhân vật mình: ai đứng trên (y nhỏ hơn) thì vẽ trước.
  function attach(nextCombat, localRenderer) {
    combat = nextCombat;
    others = createRemoteRenderer(ctx, atlases, effects, combat.dashDuration, renderOptions);
    return {...localRenderer, drawHero(...args) {
      others.draw(other => other.y <= hero.y, lockedId);
      if (fadeLocal && presence.me()?.ko) {
        ctx.save(); ctx.globalAlpha *= .35; localRenderer.drawHero(...args); ctx.restore();
      } else localRenderer.drawHero(...args);
      others.draw(other => other.y > hero.y, lockedId);
    }};
  }

  /* Q: khoá người chơi gần nhất, bấm tiếp thì đổi sang người kế, hết thì bỏ khoá.
     extra: mục tiêu khác cùng vòng xoay (sói ở Rừng Tuyết) {available(), locked(), lock(on)}.
     Ở Tông Môn vẫn khoá được để xem thông tin, chỉ không PK. */
  function cycleTarget(extra) {
    const order = others.near(hero.x, hero.y, lockRange).map(entry => entry.id);
    if (extra?.available() || extra?.locked()) order.push('extra');
    const current = lockedId ?? (extra?.locked() ? 'extra' : null);
    const next = order[order.indexOf(current) + 1] ?? null;
    lockedId = next && next !== 'extra' ? next : null;
    extra?.lock(next === 'extra');
    if (!order.length) hud.showStatus('Không có ai ở gần để khoá');
    showLock();
  }

  function lockedHero() {
    return lockedId ? others?.actor(lockedId) : undefined;
  }

  function showLock() {
    const target = lockedHero();
    if (!target) {
      if (shownLock) hud.showTarget(null);
      shownLock = false;
      return;
    }
    shownLock = true;
    hud.showTarget({name:target.name ?? 'Khách', hp:target.hp ?? 0, maxHp:target.maxHp ?? 1, locked:true,
      detail:`${target.realm ?? ''} · Chiến lực ${formatNumber(target.power ?? 0)}`,
      message:safe() ? 'Tông Môn cấm giao đấu' : ''});
  }

  // Đã khoá thì chém tự quay về phía người đó (không áp dụng ở vùng an toàn).
  function targetDirection() {
    const target = lockedHero();
    if (!target || safe()) return 0;
    return directionFromVector(target.x - hero.x, target.y - hero.y);
  }

  function update(now, dt) {
    const me = presence.me();
    if (me) {
      if (now >= holdUntil) hero.hp = me.h;        // vừa bị quái cắn thì chờ server xác nhận rồi mới đồng bộ
      if (me.ko && !wasKo && !announced) hud.showStatus('Bạn đã gục');
      if (!me.ko) announced = false;
      wasKo = Boolean(me.ko);
    }
    presence.publish(hero, combat, now);
    others.update(dt, now);
    if (lockedId) {
      const target = lockedHero();
      if (!target || target.ko || Math.hypot(target.x - hero.x, target.y - hero.y) > releaseRange) lockedId = null;
    }
    showLock();
  }

  function hurt(damage, source) {
    if (!(damage > 0) || !presence.me()) return;
    presence.sendHurt(damage, source);
    holdUntil = performance.now() + 500;
  }

  return {hitPlayers, attach, update, hurt, cycleTarget, targetDirection,
    lockingPlayer:() => Boolean(lockedHero()),
    knockedOut:() => Boolean(presence.me()?.ko),
    online:() => Boolean(presence.me()),
    dispose:() => offHit()};
}
