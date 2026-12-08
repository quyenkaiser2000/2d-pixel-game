import {iceVeinMapId,isBossRoom,canWalk as iceWalk,spawn as iceSpawn} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';
import {seaMapId,canWalk as seaWalk,spawn as seaSpawn} from './bac-minh/layout.js';
import {inKunWaters,kunBoss} from './bac-minh/boss-rules.js';

export const sharedPveMaps = new Map([
  [iceVeinMapId,{boss:iceBoss,arena:isBossRoom,canWalk:iceWalk,spawn:iceSpawn}],
  [seaMapId,{boss:kunBoss,arena:inKunWaters,canWalk:seaWalk,spawn:seaSpawn}]
]);
