import {ascentShelves,ascentY} from './ascent-layout.js';
import {dab,layeredTreeSprite} from './grove-tree-art.js';

// Height above the roots. Each side branch forks off a joint of the stem,
// bends at its elbow and ends in an upturned spray of needles.
const pine={
  needle:true,aspect:.34,stone:['#18272b','#405449','#839870'],
  shades:['#102832','#103c3a','#1b5247','#256c53','#428c63','#77b379','#b3d18b','#ede6a1'],
  bark:['#1b2229','#392e32','#503830','#78503a','#a67a4e','#e1be7b']
};
const forms={
  // Windswept leaders lean out from the ledge. Lower branches turn back
  // into the lee, leaving a gap between the successive planes of needles.
  ledge:{
    ...pine,breadth:254,height:152,
    stem:[[0,0,12],[-5,13,9],[3,26,7],[25,37,6],[29,48,5.4],[19,61,5],
      [25,72,4.4],[43,79,3.4],[57,82,2.8],[66,97,2],[62,106,1.5],[74,113,.5]],
    back:[[2,-8,43,-25,48,17],[4,49,59,72,55,19],[6,17,86,-7,89,19],[8,78,86,91,94,14]],
    front:[[3,41,38,61,33,26],[5,0,65,-29,63,25],[7,57,73,82,71,24],[9,45,101,29,102,21]],
    crown:27
  },
  // Low on the exposed shelves, one long arm curls down over the cliff.
  // The return shoots stay above the root and clear of the trail markers.
  cascade:{
    ...pine,breadth:236,height:128,aspect:.36,
    stem:[[0,0,12],[-3,12,9],[5,24,7],[22,31,6.4],[31,44,5.3],
      [28,54,4.9],[34,67,4],[51,72,3.1],[59,84,2.2],[55,95,.7]],
    back:[[2,0,41,12,51,15],[5,46,63,69,58,18],[7,68,80,80,75,13]],
    front:[[3,49,29,75,22,25],[4,46,46,60,39,16],[6,19,68,12,75,18],[8,50,87,31,92,14]],
    crown:22
  },
  cloud:{
    ...pine,breadth:214,height:158,
    stem:[[0,0,10],[6,13,7.6],[-2,28,6.8],[0,42,5.9],[16,55,5],[20,67,4.3],
      [11,78,3.8],[14,91,3.1],[34,101,2.2],[37,113,1.6],[30,124,.6]],
    back:[[2,-19,39,-32,42,18],[3,23,51,46,48,21],[5,37,75,51,83,15],[7,-2,98,-22,98,15]],
    front:[[2,18,35,34,33,21],[4,-6,64,-31,61,21],[6,32,85,55,74,21],[7,3,97,-10,88,13],[8,55,107,64,102,16]],
    crown:24
  },
  spire:{
    ...pine,breadth:206,height:188,aspect:.39,
    stem:[[0,0,12],[6,18,8],[0,36,7.2],[-6,48,6],[0,62,5.6],[17,73,5],
      [22,89,4.4],[12,103,3.6],[17,113,3],[33,125,2.6],[35,138,1.6],[29,148,.6]],
    back:[[2,21,54,43,58,18],[4,-22,83,-29,89,17],[6,46,94,62,90,18],[8,-6,124,-21,124,15]],
    front:[[3,-24,51,-46,46,23],[5,37,73,58,65,25],[6,-6,92,-35,84,23],[7,25,107,49,104,19],
      [8,1,118,-19,110,18],[9,49,129,61,125,18]],
    crown:24
  },
  osmanthus:{
    breadth:188,height:155,aspect:.56,flower:goldenFlower,stone:pine.stone,
    shades:['#202d31','#284538','#3e603d','#5a8047','#889c51','#b6bd63','#e4cd79','#ffeb99'],
    stem:[[0,0,8],[-4,12,5.8],[3,28,5.1],[2,44,4],[13,57,3.6],[25,70,2.7],
      [21,84,2.1],[26,96,1.5],[39,106,.55]],
    back:[[2,-16,43,-30,66,20],[4,6,76,-12,89,17],[5,42,81,55,80,20]],
    front:[[2,25,45,42,51,23],[3,-20,55,-42,51,21],[4,-8,67,-23,71,18],
      [5,30,85,44,77,17],[6,6,94,-3,97,17]],
    crown:23
  }
};

function goldenFlower(g,x,y,s,lit) {
  dab(g,x-2*s,y-s,4*s,2*s,'#b07836');
  for(const [dx,dy] of [[-1.8,0],[-.5,1],[.7,.2],[-.6,-1.3]]) {
    dab(g,x+dx*s,y+dy*s,1.5*s,1.5*s,lit?'#fffde8':'#ffe6ad');
  }
  dab(g,x-.5*s,y,1.1*s,s,'#fdac39');
}

function planting(x,y,form,size,lean) {
  const flower=form==='osmanthus';
  return {x,y,type:'tree',kind:flower?form:'pine',form,size,lean,
    age:size>.85?'ancient':size<.5?'young':'mature',
    footprint:{rx:(flower?7:10)*size,ry:6*size}};
}

const ridge=ascentShelves.filter(([,,,,scale])=>scale).map(([x,y,,,scale,form])=>
  planting(x,y,form,Math.abs(scale),Math.sign(scale)));

// Leave the centre of the court, both side paths and the southern sign clear.
const foothills=[
  [1461,1944,'cloud',.67,-1],[1365,2052,'ledge',.96,-1],
  [1434,2026,'osmanthus',.58,-1],[1480,2144,'spire',.73,-1],[1556,2161,'cloud',.39,-1],
  [1998,1944,'spire',.81,1],[1940,1992,'osmanthus',.55,1],[2041,2012,'cascade',.48,1],
  [1928,2120,'ledge',.84,1],[1833,2155,'osmanthus',.49,1]
].map(([x,y,...shape])=>planting(x,ascentY(y),...shape));

export const ascentTrees=[...ridge,...foothills];

export function ascentGroves() {
  return ascentTrees.map(tree=>({...tree,...layeredTreeSprite(tree,forms[tree.form])}));
}
