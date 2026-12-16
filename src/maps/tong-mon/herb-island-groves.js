import {herbTreeSprite} from './herb-tree-art.js';
import {placeRock,rockProfile} from './rock-art.js';

// Behind the hall the taller canopies frame its wings. Around the trail
// and spring the smaller trees leave room to see the character and signs.
// Keep each root's original collision size independent of crown growth.
const trees=[
  [548,1296,'magnolia','mature',.75,.83,1.08,-1],[631,1311,'jade','ancient',.94,.93,.88,1],
  [679,1345,'medicinalPlum','young',.64,.61,.82,-1],[849,1335,'medicinalPlum','ancient',.97,.98,1.01,1],
  [984,1351,'fern','mature',.71,.94,.92,-1],[1088,1431,'magnolia','mature',.84,.86,1.08,-1],
  [1122,1471,'jade','young',.55,.55,.88,1],[239,1549,'jade','ancient',.83,.77,.80,-1],
  [276,1533,'medicinalPlum','mature',.75,.81,1.03,1],[242,1638,'fern','young',.57,.65,.91,-1],
  [279,1710,'wisteria','mature',.76,.86,1.01,-1],[389,1799,'magnolia','mature',.71,.70,.83,-1],
  [337,1766,'medicinalPlum','mature',.65,.68,.98,-1],[476,1719,'fern','young',.50,.60,.94,-1],
  [449,1830,'fern','young',.47,.65,1.10,-1],[779,1873,'fern','young',.54,.69,.94,1],
  [830,1871,'medicinalPlum','mature',.58,.61,.94,1],[1022,1463,'jade','mature',.73,.68,.96,-1],
  [1114,1670,'wisteria','mature',.72,.78,1.04,1],[1126,1625,'magnolia','young',.55,.55,1.01,-1]
].map(([x,y,kind,age,size,crownSize,widthScale,direction])=>({
  type:'tree',x,y,kind,age,size,crownSize,widthScale,direction,footprint:{rx:8.4*size,ry:5.4*size}
}));

const rocks=[
  [587,1312,.58,0],[930,1314,.44,1],[999,1340,.74,2],[1108,1452,.46,4],
  [234,1500,.52,4],[297,1544,.49,1],[244,1585,.58,0],[262,1701,.42,4],
  [465,1704,.48,4],[404,1819,.31,2],[511,1840,.52,0],[657,1865,.65,2],
  [740,1862,.46,5],[700,1885,.42,1],[801,1857,.40,4],[1098,1683,.45,2]
].map(([x,y,size,variant])=>{
  const {rx,ry}=rockProfile(3,variant).footprint;
  return {type:'rock',x,y,size,variant,footprint:{rx:rx*size,ry:ry*size}};
});

export const herbGroveObstacles=[...trees,...rocks];

export function herbGroves(models) {
  return [
    ...trees.map(tree=>({...tree,...herbTreeSprite(tree)})),
    ...rocks.map(({x,y,size,variant})=>placeRock(models[variant],x,y,size))
  ];
}
