import {tideId,battlefield} from './tran-uyen/event.js';
import {iceVeinMapId,isBossRoom,mapWidth as iceWidth,mapHeight as iceHeight,canWalk as iceWalk,spawn as iceSpawn} from './dong-bang-mach/layout.js';
import {iceBoss} from './dong-bang-mach/boss-rules.js';
import {seaMapId,mapWidth as seaWidth,mapHeight as seaHeight,canWalk as seaWalk,spawn as seaSpawn} from './bac-minh/layout.js';
import {inKunWaters,kunBoss} from './bac-minh/boss-rules.js';

import {trials,geography} from './trials.js';
export const sharedPveMaps = new Map([
  [tideId,battlefield],
  ...trials.map(t=>[t.id,{boss:{name:t.boss,id:t.id+'-boss'},arena:()=>false,
    resolveStep:geography(t.id).resolveStep,
    canWalk:(x,y)=>geography(t.id).canWalk(x,y,true),spawn:geography(t.id).spawn,mapWidth:geography(t.id).mapWidth,mapHeight:geography(t.id).mapHeight}]),
  [iceVeinMapId,{boss:iceBoss,arena:isBossRoom,canWalk:iceWalk,spawn:iceSpawn,mapWidth:iceWidth,mapHeight:iceHeight}],
  [seaMapId,{boss:kunBoss,arena:inKunWaters,canWalk:seaWalk,spawn:seaSpawn,mapWidth:seaWidth,mapHeight:seaHeight}]
]);
