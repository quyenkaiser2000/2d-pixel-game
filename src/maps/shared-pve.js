import {iceVeinMapId,isBossRoom,mapWidth as iceWidth,mapHeight as iceHeight,canWalk as iceWalk,spawn as iceSpawn} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';
import {seaMapId,mapWidth as seaWidth,mapHeight as seaHeight,canWalk as seaWalk,spawn as seaSpawn} from './bac-minh/layout.js';
import {inKunWaters,kunBoss} from './bac-minh/boss-rules.js';

export const sharedPveMaps = new Map([
  [iceVeinMapId,{boss:iceBoss,arena:isBossRoom,canWalk:iceWalk,spawn:iceSpawn,mapWidth:iceWidth,mapHeight:iceHeight}],
  [seaMapId,{boss:kunBoss,arena:inKunWaters,canWalk:seaWalk,spawn:seaSpawn,mapWidth:seaWidth,mapHeight:seaHeight}]
]);
