import { clamp } from './pixels.js';
import { createSwordsman } from '../characters/swordsman.js';
import { createSwordsmanRenderer } from '../characters/render-swordsman.js';
import { createSwordEffects } from '../effects/sword-environment.js';
import { createCombat } from '../skills/combat.js';
import { createAutoRun } from './walking-route.js';
import { createRemoteRenderer, presence } from '../net/presence.js';
import { techniques } from '../skills/sword-combo.js';
import { directionReach } from '../characters/directions.js';

export function createGame(ctx, world, atlases, input, hud, reducedEffects, player) {
  const autoRun=createAutoRun(world);
  const character = createSwordsman(world.spawn, world.canWalk, world.leavesFootprint, input,
    undefined, player, world.movementSpeedAt, autoRun, world.slideAlong);
  const {hero} = character;
  const idleTitle = () => world.zoneAt?.(hero.x, hero.y) ?? world.title;
  const effects = createSwordEffects(ctx, world, hero, reducedEffects);
  let others;
  // PvP: chiêu chém trúng người chơi khác thì báo server; server kiểm tra và trừ máu.
  const hitEnemy = (technique, axis) => {
    if (!others || presence.me()?.ko) return false;
    const targets = others.inReach(hero, axis, technique, directionReach(axis));
    for (const {id} of targets) presence.sendHit(id, techniques.indexOf(technique));
    return targets.length > 0;
  };
  const combat = createCombat(character, world, input, effects, hud, {idleTitle, hitEnemy});
  const localRenderer = createSwordsmanRenderer(ctx, atlases, hero, combat, effects);
  others = createRemoteRenderer(ctx, atlases, effects, combat.dashDuration);
  let wasKo = false;
  const offHit = presence.onHit(event => {
    const victim = others.actor(event.v);          // không có trong danh sách người khác => chính mình
    const at = victim ?? hero;
    effects.burst(at.x, at.y, 25, combat.fight.direction, techniques[event.i]?.hit.particles ?? 10, false);
    if (!victim) {
      hero.hp = event.hp;
      hud.showStatus(event.ko ? `Bị ${event.an} hạ gục · hồi sinh sau 3 giây` : `${event.an} chém trúng bạn −${event.dmg}`);
    } else if (event.ko) hud.showStatus(`${event.an} đã hạ gục ${event.vn}`);
  });
  // Người chơi khác được vẽ cùng lúc với nhân vật mình (map đã đặt sẵn camera): ai đứng trên thì vẽ trước.
  const renderer = {...localRenderer, drawHero(lift) {
    others.draw(other => other.y <= hero.y);
    if (presence.me()?.ko) {
      ctx.save(); ctx.globalAlpha *= .35; localRenderer.drawHero(lift); ctx.restore();
    } else localRenderer.drawHero(lift);
    others.draw(other => other.y > hero.y);
  }};
  const draw = world.createRenderer(character, renderer, effects);
  const activities = world.createActivities?.(character, hud, combat);

  let last, displayedZone;
  function advance(dt) {
    if (presence.me()?.ko) return;                 // đang gục: đứng yên chờ hồi sinh
    combat.update(dt);
    activities?.update(dt);
  }

  function frame(now, resumed = false) {
    const dt = resumed || last === undefined ? 0 : clamp((now-last)/1000, 0, .05);
    last = now;
    advance(dt);
    if (world.zoneAt && !combat.dash.active && combat.fight.index < 0) {
      const zone = idleTitle();
      if (zone !== displayedZone) {
        displayedZone = zone;
        hud.showStatus(zone);
      }
    }
    const me = presence.me();
    if (me) {
      hero.hp = me.h;
      if (wasKo && !me.ko) {                       // hồi sinh: về điểm xuất phát của map
        [hero.x, hero.y] = world.spawn;
        hud.showStatus(idleTitle());
      }
      wasKo = Boolean(me.ko);
    }
    combat.updateHUD();
    presence.publish(hero, combat, now);
    others.update(dt, now);
    draw(dt, now / 1000);
  }

  function start() {
    displayedZone = idleTitle();
    hud.showStatus(displayedZone);
    combat.updateHUD();
    activities?.update(0);
    draw(0, 0);
  }

  function blur() {
    combat.dash.requested = 0;
    combat.dash.attacks.length = 0;
  }

  const cancelRun=()=>autoRun.cancel(hero);
  return {world, start, frame, advance, blur, cancelRun,
    restorePosition(x,y){ if(x>=0 && y>=0 && x<world.mapWidth && y<world.mapHeight && world.canWalk(x,y)) Object.assign(hero,{x,y}); },
    goTo:(x,y)=>autoRun.goTo(hero,x,y),
    attack(){ cancelRun(); combat.attack(); },
    dash(){ cancelRun(); combat.requestDash(); },
    interact: activities?.interact,
    dispose(){ cancelRun(); offHit(); world.dispose?.(); }};
}
