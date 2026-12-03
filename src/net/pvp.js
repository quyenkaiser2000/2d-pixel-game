import { createRemoteRenderer, presence } from './presence.js';
import { techniques } from '../skills/sword-combo.js';
import { directionReach } from '../characters/directions.js';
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

  function hitPlayers(technique, axis) {
    if (!others || presence.me()?.ko || safeMaps.has(presence.map())) return false;
    const targets = others.inReach(hero, axis, technique, directionReach(axis));
    for (const {id} of targets) presence.sendHit(id, techniques.indexOf(technique));
    return targets.length > 0;
  }

  const offHit = presence.onHit(event => {
    if (!others) return;
    const victim = others.actor(event.v);          // không có trong danh sách người khác => chính mình
    if (event.dodge) {                             // đang lướt: né được, không mất máu
      hud.showStatus(victim ? `${event.vn} lướt né được đòn` : `Lướt né đòn của ${event.an}`);
      return;
    }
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
      others.draw(other => other.y <= hero.y);
      if (fadeLocal && presence.me()?.ko) {
        ctx.save(); ctx.globalAlpha *= .35; localRenderer.drawHero(...args); ctx.restore();
      } else localRenderer.drawHero(...args);
      others.draw(other => other.y > hero.y);
    }};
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
  }

  function hurt(damage, source) {
    if (!(damage > 0) || !presence.me()) return;
    presence.sendHurt(damage, source);
    holdUntil = performance.now() + 500;
  }

  return {hitPlayers, attach, update, hurt,
    knockedOut:() => Boolean(presence.me()?.ko),
    online:() => Boolean(presence.me()),
    dispose:() => offHit()};
}
