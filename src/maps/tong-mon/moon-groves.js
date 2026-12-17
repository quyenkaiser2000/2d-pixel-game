import {dab,layeredTreeSprite} from './grove-tree-art.js';
import {moonGroves} from './moon-layout.js';

const stone=['#1c293e','#495976','#869caa'];
const bark=['#141a2b','#302835','#443747','#765965','#b08987','#e2b797'];

function blossom(g,x,y,s,lit) {
  dab(g,x-2*s,y-s,4*s,2*s,'#8977af');
  for(const [dx,dy] of [[-1.8,0],[-.5,1.4],[.8,.2],[-.6,-1.2]]) {
    dab(g,x+dx*s,y+dy*s,1.6*s,1.4*s,lit?'#fffff5':'#dfdefe');
  }
  dab(g,x-.5*s,y,1.1*s,s,'#ffcc86');
}

const forms={
  // Long, descending boughs on the windward bank.
  mist:{
    stone,bark,needle:true,breadth:246,height:145,aspect:.38,
    shades:['#161e35','#163345','#1d4a5c','#296273','#438691','#71aea9','#98d4c9','#d9eee0'],
    stem:[[0,0,11],[-6,17,9],[2,29,7],[17,37,6],[32,53,5.4],[28,67,4.8],[33,79,4],
      [52,89,3],[57,102,2],[66,109,.5]],
    back:[[2,-11,43,-31,41,18],[3,36,44,50,39,19],[5,12,79,-12,78,17],[7,77,97,85,92,13]],
    front:[[3,54,24,78,30,25],[4,2,61,-23,57,21],[5,57,68,72,62,24],[6,22,88,11,89,15],
      [7,46,101,39,99,16]],crown:24
  },
  plum:{
    stone,bark,breadth:211,height:165,aspect:.55,flower:blossom,
    shades:['#24203e','#423e70','#5f5e95','#717db0','#9ca5cf','#bdcde7','#e0edfb','#fff8ea'],
    stem:[[0,0,9],[-5,14,6.8],[2,30,5.9],[19,46,4.8],[23,59,4.2],[19,71,3.8],
      [31,89,2.7],[46,98,2.3],[48,111,1.6],[59,120,.6]],
    back:[[2,-16,51,-37,59,18],[3,45,59,65,55,18],[5,1,97,-13,100,18],[6,54,88,68,96,16]],
    front:[[2,0,51,-24,46,20],[3,44,46,56,39,19],[4,-5,74,-35,78,20],
      [5,40,79,52,69,21],[6,15,88,1,83,19],[7,25,106,22,113,17]],crown:22
  }
};

export function moonGarden() {
  return moonGroves.map(tree=>({...tree,...layeredTreeSprite(tree,forms[tree.form])}));
}
