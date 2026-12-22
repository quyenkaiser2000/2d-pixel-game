// One pending command, replaced only by a newer eligible input. Recheck
// resources and targets at execution rather than reserving qi or a cooldown.
export function createSwordActionBuffer(combat, active, clock = () => performance.now()) {
  let pending;
  function clear() {
    if (pending?.action==='rift-slash') combat.cancelRiftCharge?.();
    pending=undefined;
  }
  return {
    get action() { return pending?.action; },
    queue(action, cast, cooldown=0, explicitAim) {
      if (explicitAim && (!explicitAim.valid || explicitAim.action!==action)) return false;
      const window = active() ? combat.swordActionBuffer(action,cooldown) : 0;
      if (!window) return false;
      // An explicit cast already captured its own target/axis. Looking up Q
      // again here would invalidate it if the player changes locks.
      const aim = explicitAim || action==='jump' || action==='sword-guard' || action==='guardian-sword'
        ? undefined : combat.captureSwordAim?.();
      if (pending?.action!==action) clear();
      pending = {action, cast, aim, expires:clock() + window * 1000};
      return true;
    },
    flush() {
      if (!pending) return;
      if (!active() || clock() >= pending.expires) return clear();
      const {cast,aim}=pending;
      if (aim ? combat.withSwordAim(aim,cast) : cast()) pending = undefined;
    },
    clear
  };
}

// All maps, including the standalone snow encounter, share the same controls.
export function createSwordControls(combat,hero,autoRun,pvp,input,hud) {
  const ready = () => !pvp.knockedOut() && hero.hp>0 && !hero.stunned &&
    !hero.bodyStance && !hero.talismanStance && !input.isBlocked?.();
  const swordActions=createSwordActionBuffer(combat,ready);
  const cancelRun=()=>autoRun.cancel(hero);
  const cast = (perform,interrupt=false) => aim => {
    // castSkill also accepts these callbacks directly and passes the catalog entry.
    if (pvp.knockedOut() || !perform(aim?.kind==='active' ? undefined : aim)) return false;
    if (interrupt || !autoRun.manual) cancelRun();
    return true;
  };
  function jump() {
    if (!combat.requestJump()) return false;
    cancelRun();
    hud.onTrainingAction?.('lesson-jump');
    return true;
  }
  function clearInputs() {
    swordActions.clear();
    combat.clearQueuedInputs();
  }
  return {
    swordActions, clearInputs,
    previewSwordAim:combat.previewSwordAim, quickSwordAim:combat.quickSwordAim, lockedPlayerPoint:combat.lockedPlayerPoint, showOutOfReach:combat.showOutOfReach,
    queuedAction() {
      if (swordActions.action) return swordActions.action;
      if (combat.dash.requested) return 'dash';
      return combat.attackQueued() ? 'basic-attack' : undefined;
    },
    // Bound collision and action transitions even when the display drops frames.
    advanceCombat(dt) {
      const sword=!hero.bodyStance && !hero.talismanStance;
      // A nominal 60 Hz browser frame can be rounded to 16.7 ms.
      const steps=sword ? Math.max(1,Math.ceil(dt/.017))
        : pvp.active() ? Math.max(1,Math.ceil(dt*60)) : 1;
      for (let i=0;i<steps;i++) {
        combat.update(dt/steps);
        swordActions.flush();
      }
    },
    nearbyPlayers:pvp.hasPvpOpponent,
    attack:cast(combat.attack),
    castSwordGuard:combat.castSwordGuard,
    castGuardianSword:combat.castGuardianSword,
    castSwordDomain:cast(combat.castSwordDomain),
    castHeavenBlade:cast(combat.castHeavenBlade),
    castGoldenWolf:cast(combat.castGoldenWolf),
    castHeavenSword:cast(combat.castHeavenSword),
    castMoonSword:cast(combat.castMoonSword),
    castSwordLunge:cast(combat.castSwordLunge,true),
    beginRiftCharge() {
      if (!ready()) return false;
      if (swordActions.action==='rift-slash') swordActions.clear();
      return combat.beginRiftCharge();
    },
    cancelRiftCharge:combat.cancelRiftCharge,
    daoStatus:combat.daoStatus,
    releaseDao:combat.releaseDao,
    castDao(action,aim) {
      return cast(target=>combat.castDao(action,target),
        action==='phong-loi-bo-kiem' || action==='kinh-hong-nhat-thuan')(aim);
    },
    castSwordArt(action,aim,empowered=false) {
      return cast(target=>combat.castSwordArt(action,target,empowered),action==='rift-slash')(aim);
    },
    castFlyingSword:cast(combat.castFlyingSword),
    dash(){
      if (!combat.requestDash()) return;
      swordActions.clear();
      cancelRun();
    },
    jump(){
      if (jump()) swordActions.clear();
      else if (hero.jumpProgress===undefined) swordActions.queue('jump',jump);
    }
  };
}
