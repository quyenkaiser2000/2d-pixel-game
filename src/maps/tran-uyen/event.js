import {id,title,spawn,mapWidth,mapHeight,createIsland} from './layout.js';

export const tideId=id;
export const gatheringMs=5*60_000, battleMs=20*60_000, resetMs=60_000;
let island;
export const battlefield={
  spawn,mapWidth,mapHeight,arena:()=>false,
  boss:{id:'uyen-lord',name:title},
  canWalk:(x,y)=>(island??=createIsland()).canWalk(x,y)
};
