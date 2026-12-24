import {id,title,spawn,mapWidth,mapHeight,createIsland} from './layout.js';
import {worldBossSchedule} from '../bac-minh/boss-schedule.js';

export const tideId=id;
export const gatheringMs=5*60_000, battleMs=20*60_000, resetMs=60_000;
// Mỗi khung giờ là một trận, theo giờ Việt Nam. Thưởng mỗi ngày bằng số khung giờ.
export const tideWindows=[{hour:12,minute:0},{hour:19,minute:30}]
  .map(start=>({...start,minutes:(gatheringMs+battleMs)/60_000}));
export const tideSchedule=(now=Date.now())=>worldBossSchedule(now,tideWindows);
export const tideRespawnMs=5000, tideProtectionMs=3000;
export const rallySpawn={map:tideId,x:spawn[0],y:spawn[1]};
let walk;
// The server hands over its stored survey, so nobody waits for the island to be built.
export const useGround=canWalk=>{walk=canWalk;};
export const battlefield={
  spawn,mapWidth,mapHeight,arena:()=>false,
  boss:{id:'uyen-lord',name:title},
  canWalk:(x,y)=>(walk??=createIsland().canWalk)(x,y)
};
