import {directions} from '../../characters/directions.js';
import {stairTreadAt} from '../tong-mon/layout.js';
import {sealNorthStair,sealTerraceStair,sealPlaza} from '../tong-mon/island-layout.js';
import {lanes,local,scale} from './layout.js';
import {gateFlight} from './gate.js';

export const watchFlights=x=>[
  {x,top:245,bottom:275,run:6,width:136,reverse:true},
  {x,top:555,bottom:585,run:6,width:136}
];
const offset=(stair,x,y)=>({...stair,x,top:stair.top+y,bottom:stair.bottom+y});
export const flights=[sealNorthStair,sealTerraceStair,...lanes.flatMap(({x,portal})=>[
  ...watchFlights(x),offset(gateFlight,x,portal.y),
  offset(sealNorthStair,x,-790-sealPlaza.y),
  {...sealTerraceStair,x,top:-790+sealPlaza.ry-1,bottom:-790+sealPlaza.ry+38}
])];

// Match the rounded tread boundaries used by the masonry painter.
// Only the moving pose lifts. The ground target and shadow stay planted.
export function stepLift(hero){
  if(!hero.stride||hero.mounted)return 0;
  const speed=Math.abs(directions[hero.moveDirection||hero.direction]?.y??0);
  if(!speed)return 0;
  const [x,y]=local(hero.x,hero.y);
  const stair=flights.find(s=>y>=s.top&&y<s.bottom&&Math.abs(x-s.x)<s.width/2);
  if(!stair)return 0;
  const {top,end,nose,riser}=stairTreadAt(stair,y);
  const distance=(y-nose)/(y<nose?nose-top:end-nose);
  return scale*riser*.56*speed*Math.cos(distance*Math.PI/2)**2;
}
