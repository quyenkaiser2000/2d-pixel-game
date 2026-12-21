import {id,title,spawn,mapWidth,mapHeight,createIsland} from './layout.js';

export const tideId=id;
export const gatheringMs=5*60_000, battleMs=20*60_000, resetMs=60_000;
export const tideRespawnMs=5000, tideProtectionMs=3000;
export const rallySpawn={map:tideId,x:spawn[0],y:spawn[1]};
let island;
export const battlefield={
  spawn,mapWidth,mapHeight,arena:()=>false,
  boss:{id:'uyen-lord',name:title},
  canWalk:(x,y)=>(island??=createIsland()).canWalk(x,y)
};
