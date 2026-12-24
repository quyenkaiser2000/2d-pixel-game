import {renderEnemies} from '../maps/tran-uyen/enemy-motion.js';
import {tideId} from '../maps/tran-uyen/event.js';
import {roster as tideRoster} from '../maps/tran-uyen/enemies.js';
import {socialScene} from '../ui/social-scene.js';
import {drawReadout,recordImpact} from '../effects/battle-readout.js';
import {createArtifactEffects} from '../effects/artifact-casts.js';
import {kheDrillMap,kheDrillTarget} from '../maps/khe-truc-drill.js';
import {drawKheDrill} from '../maps/render-khe-drill.js';
import {equippedHuntLook} from '../characters/hunt-cosmetics.js';
import {itemPoints,kheDrillHarvest,nearbyItemPoints} from '../maps/harvest-sites.js';
import {geography} from '../maps/trials.js';
import {huntSpecies} from '../maps/regional-hunts.js';
import {createHuntRenderer} from '../maps/render-regional-hunts.js';
import {chooseAutoTarget} from '../engine/auto-combat.js';
import {drawConvergence,syncPlayerElements} from '../effects/five-elements-fx.js';
import {convergence} from '../skills/five-elements.js';
import {swordSweepSkill} from '../skills/sword-sweep.js';
import {swordArts} from '../skills/sword-arts.js';
import {hasFoundation} from '../skills/foundation-skills.js';
import {mountNameplateHeight} from '../characters/con-swim.js';
import {bossLock} from './boss-lock.js';
import { createRemoteRenderer, presence } from './presence.js';
import { techniques } from '../skills/sword-combo.js';
import { directionFromVector, directions } from '../characters/directions.js';
import { formatNumber } from '../ui/hud.js';
import { safeMaps, knockdownRecoveryMs, nearestInArea, pvpMeleeContactRadius } from './pvp-rules.js';
import { heavenSwordSkill } from '../skills/heaven-sword.js';
import { guardianSwordSkill } from '../skills/guardian-sword.js';
import { phaPhongKiemSkill } from '../skills/pha-phong-kiem.js';
import { swordGuardEffect } from '../skills/sword-guard.js';
import {drawNameplate,nameplateBounds} from '../characters/nameplate.js';
import {heardHit,playCombatCue} from '../effects/combat-sound.js';
import {music} from '../engine/music.js';
import {kickCamera} from '../effects/camera-kick.js';
import {graphics} from '../engine/graphics.js';
import {recoilActor,showDodge,swordFighter,swordKick} from '../effects/sword-response.js';
import {arenaMap} from './arena-motion.js';
import {sharedPveMaps} from '../maps/shared-pve.js';
import {iceRitualCue} from '../maps/dong-bang-mach/boss-rules.js';
import {iceVeinMapId} from '../maps/dong-bang-mach/layout.js';
import {iceBatIds, iceBatName, inIceBatCamp} from '../maps/dong-bang-mach/bat-rules.js';
import {trainingTargetKey} from '../npcs/training-target.js';
import {craneCaptureRange,craneSites,wildCraneSite} from '../characters/crane.js';
import {groundBySite,groundByKind,groundBranches} from '../characters/mount-stable.js';
const wildMountSite=id=>wildCraneSite(id)??groundBranches.find(branch=>branch.wildSite(id))?.wildSite(id);

const iceBossWarnings={bite:'Sắp cắn',swipe:'Sắp vồ',charge:'Sắp lao tới',leap:'Sắp nhảy bổ'};

/* Gắn PvP vào vòng lặp của một map. Map nào cũng chỉ cần:
   - hitPlayers(technique, axis) trong hitEnemy của combat
   - attach(combat, localRenderer) để có renderer vẽ kèm người khác
   - update(now, dt) mỗi khung hình (trước khi vẽ)
   - knockedOut() để chặn điều khiển khi đang gục
   - hurt(damage) khi quái đánh trúng mình (máu do server giữ)
   - dispose() khi rời map
   Gục ở đâu cũng được truyền tống về quảng trường Tông Môn (main.js nghe presence.onRespawn). */
export function createPvp({ctx, atlases, effects, hero, hud, renderOptions = {}, fadeLocal = true, canWalk,
  canSee = () => true, walkIntent, trainingPosts = [], canLockTraining = () => true, wildCranes}) {
  let others, combat, wasKo = false, announced = false;
  let lockedId = null, shownLock = false, viewMatrix = null;
  let lastGuardianLock = null, idleLock = false;
  const lockRange = 280, releaseRange = 420;
  // Đang giao đấu với người: giữ khóa xa hơn, và đợi một lúc khi họ vừa ra quá xa hoặc mạng rớt một nhịp.
  const playerReleaseRange = 600, playerLockGraceMs = 3000;
  let lockLostAt;
  const batLockRange = 460, batReleaseRange = 600;
  const trainingLocks = new Map();
  trainingPosts.forEach((post,index) => {
    if (post.type === 'target') trainingLocks.set(trainingTargetKey(index),post);
  });
  const safe = () => safeMaps.has(presence.map());
  const worldEncounter = () => sharedPveMaps.get(presence.map());
  const bossRules = () => worldEncounter()?.boss;
  const isBossLock = key => Boolean(key && key===bossRules()?.id);
  const isBatLock = key => presence.map()===iceVeinMapId && iceBatIds.includes(key);
  const isHuntLock=key=>typeof key==='string' && (key.startsWith('uyen:')||huntSpecies.has(key.split(':')[0]));
  const isPveLock = key => isBossLock(key) || isBatLock(key) || isHuntLock(key);
  const bossRange = () => Math.max(releaseRange,bossRules()?.lockRange ?? 0);
  const arena = () => presence.map() === arenaMap && Boolean(presence.me());

  function setLock(id, fromIdle = false) {
    idleLock = fromIdle;
    lockLostAt = undefined;
    if (lockedId === id) return;
    const previous = trainingLocks.get(lockedId);
    if (previous) previous.targeted = false;
    lockedId = id;
    const post = trainingLocks.get(id);
    if (post) post.targeted = true;
  }

  function trainingTargetAvailable(post, range) {
    return hero.hp > 0 && !presence.me()?.ko && canLockTraining() && canSee(post.x,post.y) &&
      Math.hypot(post.x-hero.x,post.y-hero.y) <= range;
  }

  function lockedTrainingTarget() {
    const post = trainingLocks.get(lockedId);
    return post && trainingTargetAvailable(post,releaseRange) ? post : undefined;
  }

  function nearbyWildCranes(range=releaseRange) {
    if (!wildCranes || hero.hp<=0 || presence.me()?.ko) return [];
    return [...wildCranes()].filter(crane=>crane.onScreen!==false && canSee(crane.x,crane.y) &&
      Math.hypot(crane.x-hero.x,crane.y-hero.y)<=range);
  }

  function lockedWildCrane() {
    return wildMountSite(lockedId) ? nearbyWildCranes().find(crane=>crane.id===lockedId)?.id : undefined;
  }

  function lockWildCraneAt(x,y,beforeLock) {
    const hits=nearbyWildCranes().filter(crane=>{
      const hit=crane.hitBox;
      return hit && x>=hit.x-6 && x<=hit.x+hit.w+6 && y>=hit.y-6 && y<=hit.y+hit.h+6;
    });
    // The lowest bird is drawn last wherever the flock overlaps on screen.
    const target=hits.reduce((front,crane)=>!front || crane.y>=front.y ? crane : front,undefined);
    if (!target) {
      if (wildMountSite(lockedId)) { setLock(null); showLock(); }
      return false;
    }
    beforeLock?.();
    setLock(target.id);
    showLock();
    return true;
  }

  function guardianNetworkTarget() {
    return trainingLocks.has(lockedId) || wildMountSite(lockedId) || (safe() && !isPveLock(lockedId)) ? null : lockedId;
  }

  function publishAction() {
    presence.publish(hero,combat,performance.now(),true,walkIntent?.());
  }

  function announcePveCast(skill, point, lock) {
    publishAction();
    const pveLock=isBatLock(lockedId) ? lockedId : lock ?? (isBossLock(lockedId) ? true : undefined);
    presence.sendPveCast(skill, point, pveLock);
  }

  function hitWolf(technique) {
    publishAction();
    presence.sendHit('wolf',techniques.indexOf(technique));
  }

  function hitPlayers(technique,axis,huntOnly) {
    if (!others || presence.me()?.ko || (safe() && !worldEncounter() && !presence.hunts().length)) return false;
    publishAction();
    presence.sendMelee(huntOnly);
    // Chỉ dùng phản hồi va chạm sau khi server báo trúng.
    return false;
  }

  // Ngự Kiếm Phi Hồng: người chơi khác là mục tiêu của phi kiếm; sát thương và kiếm trận do máy chủ tính.
  // Project from the cast origin like the server. Walking during a volley
  // must not drag marks along a large boss or shift them for other viewers.
  function flightTarget(origin, key, target, radius=target.radius ?? 0) {
    // The reticle follows the creature. Range and damage use its nearest edge.
    return {key,...(target.crossWater && {crossWater:target.crossWater}),...nearestInArea(origin,target,radius),radius,aimX:target.x,aimY:target.y};
  }

  function flyingSwordTargets(origin=hero,includePlayers=false) {
    const boss=nearbyWorldBoss();
    if (boss) return [flightTarget(origin,bossRules().id,boss,bossRules().hitRadius)];
    const mobs=nearbyBats().concat(nearbyHunts()).map(mob=>flightTarget(origin,mob.id,mob));
    if ((mobs.length && !includePlayers) || !others || presence.me()?.ko || safe()) return mobs;
    const players=others.near(hero.x, hero.y, 320).map(({id, hero:other}) => ({key:`p:${id}`, x:other.x, y:other.y - 2, radius:12,
      direction:other.direction, hp:other.hp, protected:other.protected || !canSee(other.x,other.y),
      hit(multiplier, explosion, blade, cast, point) {
        if (!cast?.serverId) return;
        if (explosion) presence.sendFlyingSwordBlast(cast.serverId, point, id);
        else presence.sendFlyingSwordHit(cast.serverId, blade.index, id);
      }}));
    return mobs.length ? mobs.concat(players) : players;
  }

  function flyingSwordLock(direction) {
    if (direction && idleLock) setLock(null);
    const post = lockedTrainingTarget();
    if (post) return {key:lockedId,x:post.x,y:post.y-2};
    const target = lockedHero();
    if (target && isPveLock(lockedId)) {
      // Boss rất to: kiểm tầm theo điểm gần nhất trong vùng đánh trúng, không phải tâm thân.
      const radius=isBossLock(lockedId) ? bossRules().hitRadius : target.radius;
      return {key:lockedId, ...nearestInArea(hero,target,radius ?? 0)};
    }
    if (!safe() && target && !target.ko && !target.protected) {
      return {key:`p:${lockedId}`, x:target.x, y:target.y - 2};
    }
  }

  function announceFlyingSword(cast) {
    publishAction();
    return presence.sendFlyingSwordCast(cast, isPveLock(cast.targetKey)?cast.targetKey:lockedId && cast.targetKey === `p:${lockedId}` ? lockedId
      : cast.targetKey?.startsWith('p:') ? cast.targetKey.slice(2) : cast.targetKey === 'wolf' ? 'wolf' : null);
  }

  const offMoonSword = presence.onMoonSword(({x,y}) => combat?.addRemoteMoonSword(x,y));
  const artifactEffects=createArtifactEffects(hero,canSee);
  const offArtifact=presence.onArtifactSkill(event=>artifactEffects.add(event,event.a===presence.me()?.id));
  const offSwordSweep = presence.onSwordSweep(event => combat?.syncSwordSweep(event,event.a === presence.me()?.id));
  const offDao = presence.onDao(event => combat?.syncDao(event,event.a === presence.me()?.id));
  const offSwordArt = presence.onSwordArt(event => combat?.syncSwordArt(event,event.a === presence.me()?.id));
  const offHeavenSword = presence.onHeavenSword(({x,y,seed,rank}) => combat?.addRemoteHeavenSword(x,y,seed,rank));
  const offGuardianSword = presence.onGuardianSword(({phase,a,b,x,y,d,rank,mine,target,targetMine}) => {
    if (!combat || !others) return;
    if (phase === 'start') {
      const report = {x,y,direction:d};
      combat.addRemoteGuardianSword(a,() => others.actor(a) ?? report,rank);
    } else if (phase === 'launch') {
      const follow = () => {
        const actor = isBossLock(target) ? nearbyWorldBoss() : isBatLock(target) ? liveBat(target) :
          targetMine ? hero : others.actor(target);
        if (actor && !actor.ko && actor.hp > 0) return {x:actor.x,y:actor.y};
      };
      if (mine) combat.launchLocalGuardianSword(b,x,y,follow);
      else combat.launchRemoteGuardianSword(a,b,x,y,follow);
    } else if (phase === 'end') combat.removeRemoteGuardianSword(a);
  });
  const offFlyingSword = presence.onFlyingSword(event => {
    if (!combat || !others) return;
    const target = () => {
      if (isBossLock(event.tg)) {
        const boss=presence.worldBoss();
        const {focus,hitRadius,id}=bossRules();
        return boss?.hp ? flightTarget(event,id,focus??boss,hitRadius) : undefined;
      }
      if (isBatLock(event.tg) || isHuntLock(event.tg)) {
        const mob=isBatLock(event.tg) ? liveBat(event.tg) : presence.hunts().find(mob=>mob.id===event.tg && mob.hp>0);
        return mob && flightTarget(event,mob.id,mob);
      }
      if (event.mine) return {key:'me', x:hero.x, y:hero.y - 2, radius:12};
      const other = event.tg ? others.actor(event.tg) : undefined;
      return other ? {key:`p:${event.tg}`, x:other.x, y:other.y - 2, radius:12} : undefined;
    };
    combat.addRemoteFlyingSword({id:event.c, x:event.x, y:event.y, direction:event.d, target,caster:event.a,pvp:event.pvp});
  });

  const offSwordDomain = presence.onSwordDomain(event => {
    combat?.addRemoteSwordDomain({id:event.c, x:event.x, y:event.y,pvp:event.pvp,scale:Number.isFinite(event.sc) ? event.sc : undefined});
  });
  const offHeavenBlade = presence.onHeavenBlade(event => {
    if (event.t === 'tkc-result') {
      const caster = event.a === presence.me()?.id ? undefined : event.a;
      combat?.settleHeavenBlade(event.c,event.result,caster);
      return;
    }
    const cast = {id:event.c, x:event.x, y:event.y, pvp:event.pvp, caster:event.a,
      aim:{x:event.ax / 1000, y:event.ay / 1000}, startAt:event.at};
    if (event.a === presence.me()?.id) combat?.syncHeavenBlade(cast);
    else combat?.addRemoteHeavenBlade(cast);
  });
  // Máy chủ báo mình dính Kiếm Vực: choáng rồi chậm.
  const offStatus = presence.onStatus(event => {
    if (event.wolfDodge) {
      const perfect=event.wolfDodge==='perfect';
      hero.combatTip={text:perfect?'Né hoàn hảo':'Né',at:performance.now()};
      effects.accent?.(hero.x,hero.y,15,hero.direction,perfect?'perfect':'dodge');
      playCombatCue(perfect?'sword-perfect':'sword-dodge');
      return;
    }
    if (event.worldBossResult?.result==='block') {
      hero.combatTip={text:'Đỡ đòn',at:performance.now()};
      playCombatCue('sword-guard');
    }
    if (event.cleanseSlow) {
      combat?.clearSlow();
      return;
    }
    if (event.iceBatHit) {
      combat?.dismount(true);
      combat?.stopMeditation(false);
      hud.showStatus(`Trúng đòn ${iceBatName} · Chảy máu`);
      return;
    }
    if (event.worldBossResult) {
      const {result,damage}=event.worldBossResult;
      if (result==='hit') {
        combat?.dismount(true);
        combat?.stopMeditation(false);
        const source=bossRules()?.focus ?? presence.worldBoss();
        const direction=recoilActor(hero,source,performance.now(),true);
        if (direction) swordKick(effects,'hurt',direction,1.9);
        effects.burst(hero.x,hero.y,25,direction || hero.direction,12,false,true,'hurt');
        hud.showStatus(`${bossRules()?.name ?? "Boss"} đánh trúng −${damage} Máu`);
      } else if (result==='block') hud.showStatus(`Đã đỡ đòn của ${bossRules()?.name ?? "Boss"}`);
      else if (result==='dodge') {
        showDodge(hero,combat?.dash,effects);
        hud.showStatus(`Đã né đòn của ${bossRules()?.name ?? "Boss"}`);
      }
      return;
    }
    if (event.dodged) {
      if (swordFighter(hero)) showDodge(hero,combat?.dash,effects);
      else playCombatCue('sword-dodge');
      hud.showStatus('Đã lướt qua nhịp khóa của Kiếm Vực');
    } else combat?.applyStatus({stun:event.down ? 0 : event.stun / 1000, slow:event.slow / 1000, fraction:event.fraction});
  });

  // Hộ thể vỡ: của mình hay của người khác cùng map.
  const offGuard = presence.onGuard(event => {
    if (!event.broke || !combat || !others) return;
    const me = presence.me();
    const other = others.actor(event.a), from = {x:event.fx, y:event.fy};
    const ownGuard = me?.id ? event.a === me.id : !other;
    if (ownGuard || other) combat.guardBroken(ownGuard ? hero : other, from);
    if (ownGuard) hud.showStatus(`Hộ thể đỡ được chiêu của ${event.an}`);
    else if (event.by === me?.id) hud.showStatus('Đối thủ đã đỡ chiêu');
  });
  const offMeleeResult = presence.onMeleeResult(({result,i,skill,at}) => {
    if (!combat || !others || hero.hp <= 0) return;
    const technique = techniques[i];
    if (result === 'dodge') {
      const sword=swordFighter(hero);
      const perfect=sword && showDodge(hero,combat.dash,effects,at);
      if (!sword) playCombatCue('sword-dodge');
      if (arena()) {
        if (!hero.pvpReaction?.down || hero.pvpReaction.until <= performance.now()) {
          hero.pvpReaction = {until:performance.now()+210, type:'dodge'};
        }
        const action=skill==='tk' ? 'Thiên Kiếm Trảm' : 'Kiếm Khí';
        hud.showStatus(perfect ? 'Né sát nhịp · '+action : 'Đã lướt né '+action);
      } else if (combat.dash.active) hud.showStatus('Đã lướt né đòn');
    } else if (result === 'miss' && technique && combat.fight.index === i && !combat.dash.active &&
        others.near(hero.x,hero.y,technique.reach+70).length) {
      hud.showStatus(`${technique.name} · Trượt`);
    }
  });
  function remoteGuards() {
    if (!others) return [];
    const guards = [], now = performance.now() / 1000;
    for (const [id, {state, receivedAt}] of presence.remotes()) {
      if (!state?.gd || (!arena() && socialScene.allies.has(id))) continue;
      const actor = others.actor(id);
      if (!actor || actor.ko) continue;
      // Máy chủ phiên bản cũ chỉ gửi cờ hộ thể đang bật.
      const until = Number.isFinite(state.gr) ? (receivedAt + state.gr) / 1000 : now + swordGuardEffect.duration / 2;
      if (until > now) guards.push({x:actor.x,y:actor.y,direction:actor.direction,jumpHeight:actor.jumpHeight ?? 0,until});
    }
    return guards;
  }

  function remoteStunned() {
    if (!others) return [];
    const list = [];
    for (const [id, remote] of presence.remotes()) if (remote.state?.sn) { const actor = others.actor(id); if (actor && !actor.ko) list.push(actor); }
    return list;
  }

  /* Tiếng một cú PK: to nặng theo phần máu mất. Mình trúng thì thêm tiếng dội vào người, hạ gục có tiếng riêng.
     Người ngoài đánh nhau gần đó vẫn nghe nhỏ, theo khoảng cách. */
  function soundOfHit(event,ownHit,mine,at,{heavy,pulse,swept}) {
    const share=event.mh>0 ? event.dmg/event.mh : 0, near=ownHit || mine, place=near ? undefined : at;
    if (near) music.duel();
    if (event.ko) {
      playCombatCue(ownHit ? 'knocked-out' : 'knock-out',place && {...place,gain:.6});
      if (near) return;
    }
    if (pulse && !(ownHit && share>.03)) return;
    // Chiêu lớn đã nổ ngay lúc trúng, tin xác nhận tới sau không kêu thêm một nhát nhỏ.
    if (!swept && !pulse && !(mine && heardHit(.3))) {
      const kind=event.critical ? 'sword-critical' : heavy || share>.14 ? 'sword-heavy' : 'sword-hit';
      playCombatCue(kind,{...place,gain:(near ? 1 : .55)*(.85+Math.min(.45,share*1.8)),rate:share>.22 ? .88 : 1});
    }
    if (ownHit) playCombatCue('hurt',{gain:.7+Math.min(.55,share*2.4),rate:heavy ? .85 : 1});
  }

  const offHit = presence.onHit(event => {
    if (!others) return;
    const me = presence.me();
    const victim = others.actor(event.v);
    const ownHit = me?.id ? event.v === me.id : !victim;
    const actor = ownHit ? hero : victim;
    const at = Number.isFinite(event.x) && Number.isFinite(event.y) ? event : actor;
    const technique = techniques[event.i];
    const swept = event.s === 'sword-sweep';
    const art = swordArts[event.s];
    const contact = technique || event.s === 'sword-lunge' || event.s === 'tk' || swept || art;
    const heavy = Boolean(art && event.b==='x' || swept || event.down || technique?.afterimage || event.s === 'tk' || event.s === 'sword-lunge' ||
      ((event.s === 'fs' || event.s === 'kv') && event.b === 'x'));
    const pulse = (art || event.b === 'chay' || event.s === 'fs' || event.s === 'kv') && !heavy;
    soundOfHit(event,ownHit,event.a === me?.id,at,{heavy,pulse,swept});
    // Đòn thường mà mất nhiều máu, hay chí mạng, thì nhìn cũng phải nặng.
    const share = event.mh>0 ? event.dmg/event.mh : 0, weighty = heavy || !pulse && (Boolean(event.critical) || share>.14);
    const attacker = event.a === me?.id ? hero : others.actor(event.a);
    const fromAttacker = attacker && at ? directionFromVector(at.x-attacker.x, at.y-attacker.y) : undefined;
    const direction = event.d || fromAttacker || attacker?.direction || combat.fight.direction || 2;
    if (event.a===me?.id) {
      recordImpact(hero,performance.now(),event.dmg,event.critical,weighty);
      if (technique) hero.strikeHold=performance.now()+(weighty ? 75 : 40);
    }
    if (actor) {
      const now = performance.now();
      const existingDown = actor.pvpReaction?.down && actor.pvpReaction.until > now;
      if (existingDown && !event.down) actor.pvpReaction.flashAt = now;
      else {
        const down = event.down || 0;
        actor.pvpReaction = {
          type:'hit', axis:directions[direction] ?? directions[2], at:now, flashAt:now,
          until: now + (down ? down + knockdownRecoveryMs : weighty ? 265 : pulse ? 112 : 185),
          down, heavy:weighty, pulse
        };
      }
    }
    if (at) {
      const dx=attacker ? at.x-attacker.x : 0, dy=attacker ? at.y-attacker.y : 0, length=Math.hypot(dx,dy);
      effects.burst(at.x, at.y, 25, direction, technique?.hit.particles ?? (pulse ? 4 : 10), false, weighty,
        ownHit ? 'hurt' : event.critical ? 'critical' : undefined, length>6 ? {x:dx/length,y:dy/length} : undefined);
    }
    if (!pulse && (ownHit || event.a === me?.id) && !effects.reducedEffects.matches) {
      const {impact} = effects;
      if (swordFighter(hero)) {
        const kind=technique?.id ?? (event.s==='fs' ? 'flying-blast' : event.s==='kv' ? 'domain-blast'
          : event.s==='tk' ? 'heaven-blade' : event.s ?? 'hurt');
        swordKick(effects,kind,direction,(ownHit ? 1.15 : .9)*(event.ko ? 1.7 : .9+Math.min(.7,share*2.2)));
        // Điện thoại Android rung tay theo cú nặng, cùng công tắc với Rung màn hình.
        if (ownHit && graphics.shake && (weighty || event.ko)) globalThis.navigator?.vibrate?.(event.ko ? [45,40,90] : 28);
      } else {
        Object.assign(impact, {age:0, life:.16, direction, sword:false, force:Math.max(technique?.hit.shake ?? (heavy ? 3 : 1), impact.force * .5)});
      }
    }
    if (ownHit) {
      combat.dismount(true);
      combat.stopMeditation(false);
      hero.hp = event.hp;
      if (event.down) combat.applyKnockdown(event.down / 1000);
      if (event.ko) announced = true;
      const verb = art ? `${art.name} của` : swept ? `${swordSweepSkill.name} của` : event.s === 'guardian-sword' ? `${guardianSwordSkill.name} của`
        : event.s === 'heaven-sword' ? `${heavenSwordSkill.name} của`
        : event.s === 'sword-lunge' ? `${phaPhongKiemSkill.name} của`
        : event.s === 'fs' ? (event.b === 'x' ? 'Kiếm trận của' : 'Phi kiếm của')
        : event.s === 'kv' ? 'Kiếm Vực của' : event.s === 'tk' ? 'Thiên Kiếm Trảm của'
        : event.s === 'ngu-hanh' ? (event.b === 'chay' ? 'Hỏa hành của' : 'Ngũ Hành Quy Nguyên của') : '';
      if (event.ko) hud.showStatus(`Bị ${event.an} hạ gục`);
      else if (event.artifactAbsorbed) hud.showStatus(artifactShieldHit(event));
      else if (event.craneAbsorbed) hud.showStatus(craneShieldHit(event));
      else hud.showStatus(verb ? `${verb} ${event.an} trúng bạn −${event.dmg}` : `${event.an} chém trúng bạn −${event.dmg}`);
    } else if (event.ko) hud.showStatus(`${event.an} đã hạ gục ${event.vn}`);
    else if (event.a===me?.id && event.artifactAbsorbed) hud.showStatus(artifactShieldHit(event));
    else if (event.a===me?.id && event.craneAbsorbed) hud.showStatus(craneShieldHit(event));
    else if (arena() && event.a === me?.id && contact) {
      hud.showStatus(`${technique?.name ?? art?.name ?? (swept ? swordSweepSkill.name : event.s === 'tk' ? 'Thiên Kiếm Trảm' : phaPhongKiemSkill.name)} · Trúng −${event.dmg}`);
    }
  });

  function artifactShieldHit(event) {
    return 'Pháp bảo của '+event.vn+' đỡ '+event.artifactAbsorbed+
      (event.craneAbsorbed?' · Vũ Hộ đỡ '+event.craneAbsorbed:'')+(event.dmg?' · −'+event.dmg+' máu':'');
  }

  function craneShieldHit(event) {
    return `Vũ Hộ của ${event.vn} đỡ ${event.craneAbsorbed}` + (event.dmg ? ` · −${event.dmg} máu` : '');
  }

  const offMeditation=presence.onMeditation((active,sequence,wait) => combat?.acknowledgeMeditation(active,sequence,wait));

  // Người chơi khác vẽ cùng lúc với nhân vật mình: ai đứng trên (y nhỏ hơn) thì vẽ trước.
  const drawHunts=createHuntRenderer(ctx,hero,effects?.reducedEffects);
  function attach(nextCombat, localRenderer) {
    combat = nextCombat;
    others = createRemoteRenderer(ctx, atlases, effects, combat.dashDuration, renderOptions,
      () => !safe() && Boolean(presence.me()), combat.remoteCasterPose);
    const visible=other=>canSee(other.x,other.y);
    const project = renderOptions.project ?? ((x, y, height = 0) => [x, y - height]);
    let layered=false;
    // Each map paints this layer before hunts, remote actors and the local hero.
    return {...localRenderer,
      get invasion(){return presence.tide();},
      get enemies(){
        return renderEnemies(presence.tide(),lockedId,performance.now());
      },drawDashGhosts(depthLayers) {
      combat.drawSwordGround(ctx,project);
      artifactEffects.draw(ctx,project,performance.now(),effects.reducedEffects.matches,id=>others.actor(id),'ground');
      const hunts=presence.map()===tideId?[]:presence.hunts().filter(visible),now=performance.now();
      // Party members can stand at different heights on opposite banks.
      // Sort their feet with the scenery and leave labels above all bodies.
      layered=Boolean(depthLayers && renderOptions.project);
      if(layered){
        others.draw(visible,lockedId,socialScene.selected,depthLayers);
        depthLayers.push({y:Infinity,draw:()=>drawLabels(now)});
      }
      if(depthLayers) {
        // In the forest a creature can cross in front of a tree or behind a gate.
        for(const hunt of hunts) {
          depthLayers.push({x:hunt.x,y:hunt.y,draw:()=>drawHunts([hunt],project,lockedId,now)});
        }
      } else drawHunts(hunts,project,lockedId,now);
      if (presence.me()) {
        const found=nearbyItemPoints(presence.map(),hero).filter(site=>!craneSites.includes(site) && !groundBySite(site));
        // Bản đồ có việc riêng cho phím E (Linh Trì: Tu Vi) có thể bớt điểm hoặc buộc hiện bảng chọn.
        const prompt=hud?.itemPointPrompt?.(found) ?? {points:found,choice:found.length>1};
        const nearby=prompt.points;
        if (presence.map()===kheDrillMap) drawKheDrill(ctx,project,presence.me().kheDrill);
        for (const site of itemPoints) {
          if (site===kheDrillHarvest || craneSites.includes(site) || groundBySite(site) || site.map!==presence.map() || !canSee(site.x,site.y) || Math.hypot(site.x-hero.x,site.y-hero.y)>520) continue;
          const [x,y]=project(site.x,site.y);
          ctx.save();
          ctx.translate(Math.round(x),Math.round(y));
          ctx.fillStyle='#e9ca76';
          ctx.fillRect(-2,-4,4,4);
          ctx.fillStyle='#ffecc2';
          ctx.fillRect(-1,-5,2,6);
          if (site===nearby[0]) {
            ctx.textAlign='center'; ctx.font='bold 11px system-ui'; ctx.strokeStyle='#13232e'; ctx.lineWidth=3;
            const label='E · '+(prompt.choice?'Chọn điểm tương tác':site.name);
            ctx.strokeText(label,0,-12); ctx.fillText(label,0,-12);
          }
          ctx.restore();
        }
      }
      others.drawDashGhosts(visible);
      localRenderer.drawDashGhosts();
    }, drawHero(...args) {
      viewMatrix = ctx.getTransform();             // ma trận thế giới -> canvas, để đổi vị trí chuột ra toạ độ map
      const drawAt=performance.now();
      drawDestination(drawAt / 1000);
      drawConvergence(ctx,hero,project,drawAt / 1000,effects.reducedEffects.matches,()=>{
        if (effects.reducedEffects.matches) return;
        Object.assign(effects.impact,{age:0,life:.24,direction:hero.direction,force:5,sword:false});
      });
      bossLock.active=isBossLock(lockedId) && Boolean(presence.worldBoss()?.hp);
      bossLock.targetId=isBatLock(lockedId) ? lockedId : null;
      if(!layered)others.draw(other => other.y <= hero.y && visible(other), lockedId, socialScene.selected);
      if (fadeLocal && presence.me()?.ko) {
        ctx.save(); ctx.globalAlpha *= .35; localRenderer.drawHero(...args); ctx.restore();
      } else localRenderer.drawHero(...args);
      if(layered)return;
      others.draw(other => other.y > hero.y && visible(other), lockedId, socialScene.selected);
      drawLabels(drawAt);
    }};
    function drawLabels(drawAt){
      artifactEffects.draw(ctx,project,drawAt,effects.reducedEffects.matches,id=>others.actor(id),'air');
      const now = performance.now() / 1000;
      const reducedEffects = effects.reducedEffects.matches;
      const showHealth = !safe();
      const [x, y] = project(hero.x, hero.y, combat.spiritCasterPose()?.nameplateLift ?? mountNameplateHeight(hero));
      const [footX,footY]=project(hero.x,hero.y,0);
      drawReadout(ctx,hero,footX,footY,drawAt,reducedEffects);
      socialScene.begin(ctx,x,y);
      const {name,tier,skin,stats}=hero.player;
      const self={name,mounted:hero.mounted,realm:tier.label,skin,towerTitle:hero.player.tower?.equipped?.title,
        achievement:equippedHuntLook(hero.player,'title')??presence.me()?.achievement,
        frame:equippedHuntLook(hero.player,'frame'),hp:hero.hp,maxHp:stats.maxHp};
      for (const {hero:other,castingPose} of others.actors()) {
        if (!visible(other)) continue;
        const [otherX, otherY] = project(other.x, other.y, castingPose?.nameplateLift ?? mountNameplateHeight(other));
        socialScene.actor(ctx,otherX,otherY,other.actorId);
        const ally=!arena() && socialScene.allies.has(other.actorId);
        const peer={...other,name:ally?'◆ '+other.name:other.name,skin:other.player.skin,
          towerTitle:other.player.tower?.equipped?.title,achievement:equippedHuntLook(other.player,'title')??other.achievement,
          frame:equippedHuntLook(other.player,'frame')};
        socialScene.label(ctx,nameplateBounds(ctx,peer,otherX,otherY),other.actorId);
        drawNameplate(ctx,peer,otherX,otherY,{showHealth:showHealth || ally,reducedEffects,now});
      }
      if (!hero.cultivationRite) drawNameplate(ctx,self,x,y,{local:true,showHealth:true,reducedEffects,now});
    }
  }

  // Dấu chân đích khi chạy tới chỗ bấm chuột phải (hoặc chọn trên bản đồ).
  function drawDestination(now) {
    const target = hero.destination;
    if (!target) return;
    const [x, y] = (renderOptions.project ?? ((px, py) => [px, py]))(target.x, target.y);
    const pulse = 1 + .15 * Math.sin(now * 7);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#a0e8d1cc';
    ctx.beginPath(); ctx.ellipse(0, 0, 9 * pulse, 3.5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#a0e8d1aa';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(4, -7); ctx.lineTo(0, -2); ctx.lineTo(-4, -7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Điểm trên canvas (pixel thật của canvas) -> toạ độ trong map.
  function toWorld(px, py) {
    if (!viewMatrix) return null;
    const point = viewMatrix.inverse().transformPoint(new DOMPoint(px, py));
    return {x:point.x, y:point.y};
  }

  function lockTrainingAt(x,y,beforeLock) {
    for (const [key,post] of trainingLocks) {
      const lift = post.y-y;
      const halfWidth = lift >= 18 && lift <= 39 ? 21 : lift >= 39 ? 11 : 12;
      if (lift < -6 || lift > 53 || Math.abs(post.x-x) > halfWidth || !trainingTargetAvailable(post,lockRange)) continue;
      beforeLock?.();
      setLock(key);
      showLock();
      return true;
    }
    return false;
  }

  // Chuột trái bấm trúng mục tiêu thì khoá mục tiêu đó.
  function lockAt(x, y) {
    if (lockWildCraneAt(x,y)) return true;
    const boss=nearbyWorldBoss();
    if (boss) {
      const {hitRadius,bodyHalfLength}=bossRules();
      const worldX=presence.worldBoss().x;
      const pickX=bodyHalfLength?Math.max(worldX-bodyHalfLength,Math.min(worldX+bodyHalfLength,x)):boss.x;
      const pickY=presence.map()===iceVeinMapId && renderOptions.project
        ? renderOptions.project(boss.x,boss.y)[1]-(boss.lift??0) : boss.y;
      if (Math.hypot(pickX-x,pickY-55-y)<Math.max(108,hitRadius)) {
        setLock(bossRules().id);
        showLock();
        return true;
      }
    }
    // Mouse picks are in projected space. Only ground navigation reverses the lift.
    const projectHunt=['van-moc','xich-diem','thien-loi','kiem-trung',iceVeinMapId].includes(presence.map()) && renderOptions.project;
    const bat=nearbyBats(batLockRange).concat(nearbyHunts()).find(bat=>{
      const [px,py]=projectHunt ? projectHunt(bat.x,bat.y) : [bat.x,bat.y];
      // Boss cao hơn nhân vật nhiều: bấm vào thân cũng khóa được, không chỉ dưới chân.
      const rise=huntSpecies.get(bat.species)?.rank==='boss' ? Math.max(0,Math.min(150,py-y)) : 0;
      return Math.hypot(px-x,py-(bat.lift ?? 0)-rise-y)<=Math.max(30,bat.radius);
    });
    if (bat) {
      setLock(bat.id);
      showLock();
      return true;
    }
    if (lockTrainingAt(x,y)) return true;
    const hit = others?.near(x, y + 20, 26, renderOptions.project)[0];      // thân nhân vật nằm khoảng 20 đơn vị trên chân
    if (!hit) return false;
    setLock(hit.id);
    showLock();
    return true;
  }

  /* Q: đi qua các mục tiêu gần, hết danh sách thì bỏ khoá.
     extra: mục tiêu khác cùng vòng xoay (sói ở Rừng Tuyết) {available(), locked(), lock(on)}.
     Ở Tông Môn vẫn khoá được để xem thông tin, chỉ không PK. */
  let wildOrder=[];
  function cycleTarget(extra) {
    const order = (others?.near(hero.x, hero.y, lockRange) ?? []).map(entry => entry.id);
    order.unshift(...nearbyBats(batLockRange).concat(nearbyHunts()).map(target=>target.id));
    if (nearbyWorldBoss()) order.unshift(bossRules().id);
    // Keep a stable cycle while animals move. Start each cycle with the closest one.
    const wild=nearbyWildCranes(lockRange);
    const distance=animal=>Math.hypot(animal.x-hero.x,animal.y-hero.y);
    const ids=wild.sort((a,b)=>distance(a)-distance(b)).map(animal=>animal.id);
    wildOrder=ids.includes(lockedId) && wildOrder.includes(lockedId)
      ? [...wildOrder.filter(id=>ids.includes(id)),...ids.filter(id=>!wildOrder.includes(id))]
      : ids;
    order.unshift(...wildOrder);
    if (extra?.available() || extra?.locked()) order.push('extra');
    const nearbyPosts = [...trainingLocks].filter(([,post]) => trainingTargetAvailable(post,lockRange));
    nearbyPosts.sort(([,a],[,b]) => Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));
    for (const [key] of nearbyPosts) order.push(key);
    const current = lockedId ?? (extra?.locked() ? 'extra' : null);
    const next = order[order.indexOf(current) + 1] ?? null;
    setLock(next !== 'extra' ? next : null);
    extra?.lock(next === 'extra');
    if (!order.length) hud.showStatus('Không có ai ở gần để khoá');
    showLock();
  }

  function lockedHero() {
    if (trainingLocks.has(lockedId) || wildMountSite(lockedId)) return;
    if (isBossLock(lockedId)) return nearbyWorldBoss();
    if (isBatLock(lockedId)) return nearbyBats().find(bat=>bat.id===lockedId);
    if (isHuntLock(lockedId)) return nearbyHunts().find(mob=>mob.id===lockedId);
    return lockedId && (arena() || !socialScene.allies.has(lockedId)) ? others?.actor(lockedId) : undefined;
  }

  function isPlayerLock() {
    return Boolean(lockedId) && !trainingLocks.has(lockedId) && !wildMountSite(lockedId) && !isPveLock(lockedId) &&
      (arena() || !socialScene.allies.has(lockedId));
  }

  function nearbyWorldBoss() {
    const boss=presence.worldBoss();
    if (!boss?.hp || presence.me()?.ko || !worldEncounter()?.arena(hero.x,hero.y)) return;
    const focus=bossRules().focus ?? boss;
    if (Math.hypot(focus.x-hero.x,focus.y-hero.y)<=bossRange()) return {...boss,...focus};
  }

  function liveBat(id) {
    return presence.iceBats().find(bat=>bat.id===id && bat.hp>0);
  }

  function nearbyBats(range=batReleaseRange) {
    if (presence.map()!==iceVeinMapId || presence.me()?.ko || !inIceBatCamp(hero.x,hero.y)) return [];
    return presence.iceBats().filter(bat=>bat.hp>0 && canSee(bat.x,bat.y) &&
      Math.hypot(bat.x-hero.x,bat.y-hero.y)<=range).sort((a,b)=>
      Math.hypot(a.x-hero.x,a.y-hero.y)-Math.hypot(b.x-hero.x,b.y-hero.y));
  }

  function nearbyHunts(policy) {
    if (!presence.me() || presence.me().ko) return [];
    return presence.hunts().filter(mob=>mob.hp>0 && canSee(mob.x,mob.y) &&
      (policy || Math.hypot(mob.x-hero.x,mob.y-hero.y)<=releaseRange)).map(mob=>({...mob,huntTarget:true,crossWater:mob.swimming?geography(presence.map()).waterAt:undefined,elite:huntSpecies.get(mob.species)?.elite}));
  }

  function canAutoCombat() {
    return Boolean(worldEncounter() || nearbyHunts().length || presence.me() && !safe());
  }

  function autoCandidates(policy) {
    const targets=nearbyBats(batLockRange).concat(nearbyHunts(policy));
    const boss=nearbyWorldBoss();
    if (boss) targets.push({...boss,id:bossRules().id,radius:bossRules().hitRadius});
    if (presence.me() && !safe()) {
      for (const {id,hero:target} of others?.near(hero.x,hero.y,lockRange) ?? []) {
        if (canSee(target.x,target.y)) {
          const {x,y,hp,ko,protected:spawnProtected}=target;
          targets.push({id,x,y,hp,ko,radius:pvpMeleeContactRadius,protected:spawnProtected,playerTarget:true});
        }
      }
    }
    return targets;
  }

  function lockAutoTarget(target) {
    setLock(target.id);
  }

  function autoTarget(preferred,excluded,policy) {
    const target=chooseAutoTarget(hero,autoCandidates(policy),preferred,excluded,policy);
    if (target) lockAutoTarget(target);
    return target;
  }

  function acquireBasicAttackTarget(direction) {
    // Keep the stationary cave targeting shortcut, but let movement and aimed
    // attacks steer freely. Q, clicks and Auto handoffs keep their explicit lock.
    if (direction || hero.stride) {
      if (idleLock) setLock(null);
      return;
    }
    const defending=presence.map()===tideId;
    if (!defending && presence.map()!==iceVeinMapId) return;
    if (presence.me()?.ko || lockedTrainingTarget() || lockedWildCrane()) return;
    if (lockedHero() && (!safe() || isPveLock(lockedId))) return;
    const distance=m=>Math.hypot(m.x-hero.x,m.y-hero.y)-m.radius;
    const nearest=defending ? nearbyHunts().filter(m=>distance(m)<=100).sort((a,b)=>distance(a)-distance(b))[0]
      : nearbyBats(batLockRange)[0] ?? nearbyHunts().sort((a,b)=>distance(a)-distance(b)).find(m=>distance(m)<=100);
    const id=nearest?.id ?? (nearbyWorldBoss() ? bossRules().id : null);
    if (!id) return;
    setLock(id,true);
    showLock();
  }

  function showLock() {
    const wild=wildMountSite(lockedId) && nearbyWildCranes().find(crane=>crane.id===lockedId);
    if (wild) {
      shownLock=true;
      const nearby=Math.hypot(wild.x-hero.x,wild.y-hero.y)<=craneCaptureRange;
      const detail=wild.busy?'Đang được thuần hóa':nearby?'Trong tầm thuần hóa':'Đến gần để thuần hóa';
      hud.showTarget({name:groundByKind(wild.kind)?.names[0]??'Dã Hạc',locked:true,detail});
      return;
    }
    if (lockedTrainingTarget()) {
      shownLock = true;
      hud.showTarget({name:'Hình nộm luyện công',locked:true,detail:'0 Phòng ngự'});
      return;
    }
    const target = lockedHero();
    const boss=presence.worldBoss();
    if (boss && worldEncounter()?.arena(hero.x,hero.y)) {
      shownLock=true;
      const rules=bossRules(), kind=boss.attack?.kind;
      const detail=boss.phase==='windup' ? rules[kind]?.name ?? iceBossWarnings[kind] : boss.phase==='pounce' ? 'Đang nhảy bổ' :
        boss.phase==='attack' ? rules[kind]?.name : boss.phase==='recovery' && kind!=='bite' ? 'Đang hồi thế' :
          boss.phase==='defeated' ? (boss.mode!=null?'Đã vượt bí cảnh':`Hồi sinh sau ${Math.ceil(boss.respawnMs/1000)} giây`) : '';
      const broken=boss.phase==='broken';
      const danger=boss.phase==='windup';
      const hunt=boss.guard && boss.hp ? {
        variant:rules.name,profile:{guard:boss.guard,color:'#ffda99'},poise:boss.poise,
        cue:iceRitualCue(boss,hero) ?? (broken ? ['break','Phá thế · Bạo kích',1-boss.phaseAgeMs/2000] :
          [danger?'danger':'move',detail || (boss.enraged?'Cuồng nộ':'Đang giao chiến'),danger?boss.phaseAgeMs/Math.max(1,boss.attack?.windupMs??(boss.phaseAgeMs+(boss.windupMs??0))):0])
      } : undefined;
      hud.showTarget({hunt,name:rules.name,rank:'boss',stage:boss.stage,hp:boss.hp,maxHp:boss.maxHp??rules.maxHp,visible:true,
        locked:isBossLock(lockedId),detail:hunt?'':detail,focusName:boss.target});
      return;
    }
    const bat=(isBatLock(lockedId) ? target : undefined) ?? nearbyBats(batLockRange)[0];
    if (bat) {
      shownLock=true;
      const detail=bat.phase==='bite-windup' ? 'Sắp cắn' : bat.phase==='bite' ? 'Đang cắn' :
        bat.phase==='windup' ? 'Sắp lao bổ' : bat.phase==='dive' ? 'Đang lao bổ' : '';
      hud.showTarget({name:iceBatName,rank:'elite',hp:bat.hp,maxHp:bat.maxHp,
        visible:true,locked:lockedId===bat.id,detail});
      return;
    }
    if (target?.huntTarget) {
      if(presence.map()===tideId){
        const spec=tideRoster[target.kind];
        shownLock=true;
        hud.showTarget({name:spec.name,rank:spec.boss?'boss':spec.elite?'elite':undefined,
          hp:target.hp,maxHp:target.maxHp,visible:true,locked:true,
          detail:target.state==='cast'?target.skill:spec.boss?'Giai đoạn '+target.phase:''});
        return;
      }
      const species=huntSpecies.get(target.species);
      const strike=species.attacks[target.attack?.index];
      const warning=target.phase==='windup' && strike;
      const recovering=target.phase==='recovery' && strike;
      const hunt=warning || recovering ? {
        variant:'regional',profile:{label:warning?'Né':'Hồi thế',color:'#ffda99'},
        cue:warning ? ['danger',strike.name,1-target.attack.remaining/(target.attack.duration??strike.windup)]
          : ['open',strike.linger?'Coi chừng dư chấn':'Phản công',target.attack.remaining/(target.attack.duration??strike.recovery)]
      } : undefined;
      shownLock=true;
      hud.showTarget({name:species.name+(target.mutant?' Biến Dị':''),rank:species.rank==='boss'?'boss':species.elite?'elite':undefined,hp:target.hp,maxHp:target.maxHp,
        visible:true,locked:true,hunt,detail:hunt?'':
          hasFoundation(hero.player,'linh-muc-thuat')?`Tấn công ${target.attackPower??species.attack} · Phòng ngự ${target.defense??species.defense}`:''});
      return;
    }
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
    if (presence.map()===kheDrillMap && presence.me()?.kheDrill?.phase==='counter') {
      return directionFromVector(kheDrillTarget.x-hero.x,kheDrillTarget.y-hero.y);
    }
    const post = lockedTrainingTarget();
    if (post) return directionFromVector(post.x-hero.x,post.y-hero.y);
    const target = lockedHero();
    if (!target || target.ko || target.protected || (safe() && !isPveLock(lockedId))) return 0;
    return directionFromVector(target.x - hero.x, target.y - hero.y);
  }

  function update(now, dt) {
    const me = presence.me();
    if (me?.impact && me.impact.at!==hero.lastServerHit) {
      hero.lastServerHit=me.impact.at;
      hero.lastImpact={...me.impact,at:performance.now()};
      // Chí mạng lên quái: máy chủ báo về mới biết, rung thêm một nhịp cho đáng.
      if (me.impact.critical) kickCamera(directions[hero.direction],3.4,.22,{rough:.4,reduced:effects.reducedEffects.matches});
    }
    if (presence.hasPlaySession()) hero.artifactStatus=me?.artifactStatus;
    hero.lootSpeedBoost=me?.lootSpeed===true;
    hero.craneRate=me?.craneRate??(me?.craneBoost?1.15:1);
    hero.deerBoost=me?.deerBoost??1;
    hero.tigerBoost=me?.tigerBoost??1;
    hero.kunCompanion=me?.kc;
    hero.tigerCompanion=me?.tc;
    hero.craneSlow=me?.craneSlow===true;
    hero.spiritPet=me?.spiritPet;
    hero.craneCompanion=me?.hc;
    hero.deerCompanion=me?.lc;
    hero.craneEscort=me?.he;
    hero.craneRibbon=me?.hw;
    syncPlayerElements(hero,me,now);
    if (me?.ngQi) {
      const [at,ticks]=me.ngQi;
      const previous=hero.ngQiAt===at?hero.ngQiTicks:0;
      if (ticks>previous) {
        hero.qi=Math.min(hero.player.stats.maxQi,hero.qi+(ticks-previous)*convergence.qi);
      }
      hero.ngQiAt=at;
      hero.ngQiTicks=ticks;
    }
    if (me) {
      hero.hp = me.h;
      if (me.ko && !wasKo && !announced) hud.showStatus('Bạn đã gục');
      if (!me.ko) announced = false;
      if (me.ko) combat.dismount();
      wasKo = Boolean(me.ko);
    }
    presence.reconcileArena(hero, canWalk, dt);
    presence.publish(hero,combat,now,false,walkIntent?.());
    others.update(dt, now);
    if (idleLock && hero.stride) setLock(null);
    if (lockedId) {
      const target = lockedTrainingTarget() ?? (wildMountSite(lockedId)
        ? nearbyWildCranes().find(crane=>crane.id===lockedId) : lockedHero());
      const person=isPlayerLock();
      const limit=isBossLock(lockedId) ? bossRange() : isBatLock(lockedId) ? batReleaseRange : person ? playerReleaseRange : releaseRange;
      if (target && !target.ko && Math.hypot(target.x - hero.x, target.y - hero.y) <= limit) lockLostAt=undefined;
      else if (!person || target?.ko || me?.ko || now-(lockLostAt??=now) >= playerLockGraceMs) setLock(null);
    }
    showLock();
    const guardianLock = guardianNetworkTarget();
    if (guardianLock !== lastGuardianLock) {
      lastGuardianLock = guardianLock;
      presence.sendGuardianSword('target',guardianLock);
    }
  }

  function hurt() {}

  return {showArtifact:event=>artifactEffects.add(event,true),
    // Hidden-tab catch-up: one position packet per short walking step, sent at once.
    publishMovement:now=>presence.publish(hero,combat,now,true,walkIntent?.()),
    hitPlayers, hitWolf, announcePveCast, attach, update, hurt, cycleTarget, acquireBasicAttackTarget, targetDirection, toWorld, lockAt,
    lockTrainingAt, lockedTrainingTarget, lockWildCraneAt, lockedWildCrane,
    canAutoCombat, autoTarget, autoCandidates, lockAutoTarget, lockedTargetId:()=>lockedId,
    flyingSwordTargets, flyingSwordLock, announceFlyingSword,
    announceMoonSword() {
      publishAction();
      presence.sendMoonSword();
    },
    announceSwordLunge(direction, axis, manual) {
      publishAction();
      if (direction !== null) presence.sendSwordLunge(direction,axis,manual);
    },
    announceDash() {
      if (presence.serverMotion() && combat.dash.active && combat.dash.age===0) {
        presence.sendMotionAction('dash',combat.dash.direction);
      } else if (!safe()) publishAction();
    },
    announceJump:direction=>presence.sendMotionAction('jump',direction),
    serverMotion:presence.serverMotion,
    // The server ignores spell requests outside the boss room and bat camp.
    // Avoid predicting a lunge or channel there and spending qi on a rejected cast.
    inSwordCastZone:()=>!presence.serverMotion() || worldEncounter().arena(hero.x,hero.y) ||
      (presence.map()===iceVeinMapId && inIceBatCamp(hero.x,hero.y)) || presence.hunts().length>0,
    announceSwordSweep(cast) {
      publishAction();
      return presence.sendSwordSweep(cast);
    },
    beginRiftCharge() {
      publishAction();
      presence.sendRiftCharge('begin');
    },
    swordArtVictim() {
      const me=presence.me();
      return Boolean(me && !safe() && !me.ko && !me.safe);
    },
    cancelRiftCharge:()=>presence.sendRiftCharge('cancel'),
    daoActor:id=>id===presence.me()?.id ? hero : others?.actor(id),
    announceDao(cast) {
      publishAction();
      return presence.sendDao(cast);
    },
    announceSwordArt(cast) {
      publishAction();
      return presence.sendSwordArt(cast);
    },
    announceHeavenSword(cast) {
      publishAction();
      presence.sendHeavenSword(cast);
    },
    announceGuardianSword() {
      publishAction();
      presence.sendGuardianSword('start',guardianNetworkTarget());
    },
    guardianPlayerLocked:() => Boolean(!safe() && guardianNetworkTarget()),
    announceSwordDomain(cast) {
      publishAction();
      return presence.sendSwordDomain(cast);
    },
    announceGuard() {
      publishAction();
      return presence.sendGuard();
    },
    announceFoundation:skillId => presence.sendFoundation(skillId),
    announceHeavenBlade(cast) {
      publishAction();
      return presence.sendHeavenBlade(cast);
    },
    hasPvpOpponent:range => Boolean(!safe() && others?.near(hero.x,hero.y,range).length),
    remoteGuards, remoteStunned,
    meditate:presence.sendMeditation,
    unlockPlayer:() => { setLock(null); showLock(); },
    lockingPlayer:() => Boolean(lockedHero()),
    knockedOut:() => Boolean(presence.me()?.ko),
    online:() => Boolean(presence.me()),
    active:() => Boolean(presence.me() && !safe()),
    arena, arenaNow:presence.arenaNow,
    dispose() { setLock(null); bossLock.targetId=null; offHit(); offMeleeResult(); offMeditation(); offFlyingSword(); offSwordDomain(); offHeavenBlade(); offStatus(); offGuard();
      offMoonSword(); offArtifact(); offSwordSweep(); offDao(); offSwordArt(); offHeavenSword(); offGuardianSword(); }};
}
