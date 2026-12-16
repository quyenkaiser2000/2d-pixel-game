import { meditationHpFractionPerSecond } from '../net/pvp-rules.js';
import { spiritRootModifiers } from '../characters/spirit-root-passives.js';
import { foundationMeditationScale } from './foundation-skills.js';

const qiPerSecond = 15;
const combatWaitMs = 5000;
const lastCombat = new WeakMap();

export const meditationCombatWait = combatWaitMs / 1000;

export function createMeditation(hero,{canAct,send,showStatus,idleTitle,now=()=>performance.now(),
  spiritRoots=()=>hero.player.spiritRoots}) {
  let request;
  let waitingTime=0;
  let online = false;

  function stop(notify=true) {
    if (!hero.meditating) return false;
    hero.meditating=false;
    if (notify && online) send(false);
    request=undefined;
    waitingTime=0;
    online=false;
    showStatus(idleTitle());
    return true;
  }

  // Số giây còn lại trước khi được ngồi thiền sau lần giao tranh gần nhất.
  function remaining() {
    return Math.max(0,combatWaitMs-(now()-(lastCombat.get(hero.player) ?? -Infinity)))/1000;
  }

  function start() {
    if (!canAct() || hero.hp<=0) return false;
    const wait=remaining()*1000;
    if (wait>0) {
      showStatus(`Có thể ngồi thiền sau ${Math.ceil(wait/1000)} giây`);
      return false;
    }
    const sent=send(true);
    if (sent===false) {
      showStatus('Chưa kết nối máy chủ để ngồi thiền');
      return false;
    }
    request=sent;
    waitingTime=0;
    online=sent!==undefined;
    hero.meditating=true;
    hero.meditationAge=0;
    hero.direction=2;
    hero.stride=0;
    showStatus('Đang ngồi thiền · V để dừng');
    return true;
  }

  function acknowledge(active, sequence, wait) {
    if (!online) return;
    if (sequence===null) {
      stop(false);
      return;
    }
    if (sequence!==request) return;
    if (sequence!==undefined) {
      request=undefined;
      if (active) recoverQi(waitingTime);
      waitingTime=0;
    }
    if (active===false) {
      stop(false);
      if (sequence!==undefined) showStatus(wait>0
        ? `Có thể ngồi thiền sau ${Math.ceil(wait/1000)} giây`
        : 'Chưa thể ngồi thiền lúc này');
    }
  }

  function recoverQi(dt) {
    hero.qi=Math.min(hero.player.stats.maxQi,hero.qi+qiPerSecond*foundationMeditationScale(hero.player)*dt);
  }

  function update(dt) {
    if (!hero.meditating) return;
    if (!canAct() || hero.hp<=0) {
      stop();
      return;
    }
    hero.meditationAge+=dt;
    if (!online) {
      const {maxHp}=hero.player.stats;
      const {healingBonus}=spiritRootModifiers(spiritRoots());
      hero.hp=Math.min(maxHp,hero.hp+maxHp*meditationHpFractionPerSecond*(1+healingBonus)*dt);
    }
    // A suspended tab can process its elapsed time before receiving the server response.
    if (request===undefined) recoverQi(dt);
    else waitingTime+=dt;
  }

  function markCombat() {
    lastCombat.set(hero.player,now());
    stop();
  }

  return {start,stop,update,acknowledge,markCombat,remaining, ready:()=>hero.meditating && request===undefined};
}
