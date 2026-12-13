import {swordFormReward, swordUltimate} from './sword-forms.js';

export const swordIntentMax = 100;
const meters = new WeakMap();
const serverOwned = new WeakSet();

export function useOnlineSwordIntent(player) {
  serverOwned.add(player);
}

// Each flag is emitted once per cast by swordImpact, including late hits of a multi-wave art.
export function swordIntentGain(archive, event) {
  if (event.empowered) return 0;
  const normal = event.skill === 'kiem-khi' ? 6 : event.skill === 'kiem-khi-ho-the' ? 20 : 12;
  return (event.first ? normal : 0) + (event.finisher ? 12 : 0) +
    (event.precision ? 6 : 0) + (event.multiple ? 4 : 0) +
    (swordFormReward(archive, event, 'focus')?.reward ?? 0);
}

// The meter belongs to one play session. Never save it in a loadout or copy it to a test build.
export function swordIntent(player) {
  return meters.get(player?.skillBook) ?? 0;
}

export function syncSwordIntent(player, value) {
  if (player?.classId !== 'kiem-tu' || !player.skillBook || !Number.isSafeInteger(value)) return;
  meters.set(player.skillBook, Math.max(0, Math.min(swordIntentMax, value)));
}

export function gainSwordIntent(player, event) {
  // Online, posts still award mastery but only confirmed combat fills the meter.
  if (serverOwned.has(player) && !Number.isSafeInteger(event.intent)) return false;
  const before = swordIntent(player);
  const next = event.intent ?? (before + swordIntentGain(player.skillBook.sword, event));
  syncSwordIntent(player, next);
  return before < swordIntentMax && swordIntent(player) === swordIntentMax;
}

// A queued action spends only when the simulation accepts it. Auto never requests an ultimate.
export function castWithSwordIntent(player, skill, manual, perform) {
  const powered = Boolean(manual && swordUltimate(skill.id) && swordIntent(player) === swordIntentMax);
  if (!perform(powered)) return false;
  if (powered) syncSwordIntent(player, 0);
  return true;
}
