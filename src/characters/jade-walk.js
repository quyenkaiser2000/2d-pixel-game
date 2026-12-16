import {directions} from './directions.js';

const viewsByDirection = {2:0,3:1,1:2,4:3,'-2':4,'-3':3,'-1':2,'-4':1};
// Source rows have different baselines. Align the hips laterally and planted foot vertically.
const femaleRows = [
 [7,[296,296,296,296],[148,404,659,916]],
 [312,[606,599,603,598],[151,405,666,920]],
 [618,[900,902,897,902],[144,401,662,917]],
 [925,[1206,1203,1203,1203],[147,400,655,915]],
 [1231,[1519,1517,1519,1517],[147,402,664,917]]
];
const maleRows = [
 [7,[304,303,303,302],[144,400,656,912]],
 [313,[607,607,606,606],[144,400,656,912]],
 [619,[902,905,900,905],[144,400,656,912]],
 [922,[1209,1208,1206,1208],[144,400,656,912]],
 [1231,[1525,1521,1525,1522],[144,400,656,912]]
];

export function drawJadeWalk(ctx, hero, atlases) {
  const female=hero.player.appearance==='female';
  const preview=female ? atlases.jadeFemale : atlases.jadeMale;
  const steps=female ? atlases.jadeFemaleWalk : atlases.jadeMaleWalk;
  const stepRows=female ? femaleRows : maleRows;
  const direction=hero.moveDirection || hero.direction;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
  if (!hero.stride) {
    if (directions[hero.direction].x<0) ctx.scale(-1,1);
    ctx.drawImage(preview,-18,-46,31.33,47);
  } else {
    const col=Math.floor(hero.stride/14)%4;
    const [top,feet,centers]=stepRows[viewsByDirection[direction]];
    const scale=46/(feet[col]-top);
    if (directions[direction].x<0) ctx.scale(-1,1);
    ctx.scale(scale,scale);
    ctx.drawImage(steps,col*256,top-4,256,feet[col]-top+8,
      col*256-centers[col],top-4-feet[col]+(col%2?0:5),256,feet[col]-top+8);
  }
  ctx.restore();
}
