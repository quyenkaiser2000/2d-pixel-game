import {clamp,ellipse} from '../engine/pixels.js';
import {dab,layeredTreeSprite} from '../maps/tong-mon/grove-tree-art.js';

// Local x points over the cliff. Reserve the inside of the lower trunk
// for the lamps and bridge. Each branch has a joint, bend, tip and span.
const forms={
  cascade:{
    breadth:236,height:153,
    stem:[[0,0,11],[-4,13,8],[6,27,7],[21,37,6],[23,49,5.4],[16,64,4.8],
      [24,76,4],[44,83,3.2],[50,92,2.6],[46,106,1.8],[56,117,.6]],
    back:[[2,6,42,4,53,15],[4,46,55,64,50,18],[6,13,84,0,88,14],[8,71,99,76,107,15]],
    front:[[3,42,37,65,30,24],[5,9,68,0,66,17],[7,62,76,77,81,24],[9,31,101,14,105,21]],
    crown:26
  },
  crest:{
    breadth:224,height:158,
    stem:[[0,0,10],[8,13,8],[5,29,6.5],[12,42,6],[30,50,5.4],[39,63,4.7],
      [32,76,4],[36,89,3],[54,101,2.6],[57,113,1.6],[51,121,.6]],
    back:[[2,23,39,47,36,18],[4,20,63,11,69,14],[6,53,85,70,86,17],[8,43,108,24,111,16]],
    front:[[3,2,48,1,53,17],[5,59,63,75,58,23],[7,16,91,2,83,21],[8,64,98,77,99,19]],
    crown:23
  },
  canopy:{
    breadth:216,height:183,
    stem:[[0,0,11],[5,16,8.4],[0,32,7],[4,44,6],[21,59,5.6],[25,73,4.6],
      [18,87,4],[22,102,3.2],[36,116,2.5],[38,130,1.3],[32,138,.5]],
    back:[[3,3,62,-6,81,16],[5,46,83,62,97,21],[6,9,108,0,119,18],[8,59,123,71,117,17]],
    front:[[3,29,51,55,63,24],[4,10,76,3,69,18],[5,38,81,49,86,17],
      [6,14,97,2,96,21],[7,33,105,52,111,20],[8,20,119,8,126,19]],
    crown:25
  },
  fan:{
    breadth:204,height:175,
    stem:[[0,0,9],[-4,17,7],[1,31,6],[14,46,5.7],[12,62,5],[7,75,4],
      [15,89,3.3],[30,99,2.5],[32,116,1.5],[26,129,.6]],
    back:[[2,-10,53,-34,72,18],[4,43,71,63,77,23],[6,10,106,-12,113,17]],
    front:[[3,40,51,53,57,20],[4,-6,75,-27,86,22],[5,20,84,36,79,18],
      [6,-4,98,-23,100,16],[7,45,112,61,109,22]],
    crown:24
  },
  sapling:{
    breadth:150,height:138,
    stem:[[0,0,8],[4,17,6],[-2,33,5],[3,46,4],[15,59,3.2],[10,75,2.3],[17,90,.8]],
    back:[[2,12,41,32,39,17],[4,-6,64,-23,69,13]],
    front:[[1,0,27,-23,30,16],[3,-12,50,-28,54,20],[4,32,63,43,61,15],[5,1,75,-7,82,12]],
    crown:20
  },
  sprout:{
    breadth:148,height:156,
    stem:[[0,0,8],[-2,16,6],[6,36,4.7],[9,58,4],[-2,74,3.5],[1,92,2],[15,114,.7]],
    back:[[2,19,58,36,69,17],[4,-20,89,-31,86,15]],
    front:[[2,-7,54,-29,56,18],[3,-5,72,-24,69,13],[4,20,87,37,88,18],[5,-9,94,-14,105,14]],
    crown:21
  }
};

const bark=['#13232a','#30282b','#513934','#80563c','#b5804e','#e8be78'];
const needles=['#102730','#14393c','#15514c','#1d6b5d','#328e72','#63b389','#a4d397','#e4e7a7'];
const amber=['#362537','#5c3130','#8a4325','#b96524','#e6922a','#fdbc42','#ffdf79','#fff4b9'];

// A dark lower shelf supports a row of broken sunlit tufts. The pines
// end in upward needles, the golden crowns in paired fan-shaped leaves.
function spray(g,{needle:pine,aspect},{x,y,r},rear,rand) {
  const shades=pine?needles:amber,depth=r*aspect,tilt=(rand()-.5)*.54;
  const tufts=[];
  for(let i=0;i<8;i++) {
    const u=(i%4-1.5)*.47+(rand()-.5)*.24;
    const v=(i<4?-.28:.41)+tilt*u-.48*u*u+(rand()-.5)*.43;
    const w=r*(.37+rand()*.19)*(1-.2*Math.abs(u)),h=depth*(.53+rand()*.27);
    const a=x+u*r,b=y+v*depth;
    const light=(rear?0:1)+(u<.2?1:0)+(i<4?0:2);
    ellipse(g,shades[0],a,b-.85,w,h);
    tufts.push({a,b,w,h,light});
  }
  for(const {a,b,w,h,light} of tufts) {
    ellipse(g,shades[light],a,b,w*.96,h*.92);
    ellipse(g,shades[light+1],a-w*.12,b+h*.26,w*.78,h*.67);
    const n=Math.ceil(w*(pine?2.35:2.9));
    for(let j=0;j<n;j++) {
      const d=Math.sqrt((j+1)/n),u=d*Math.sin(2.4*j),v=d*Math.cos(2.4*j);
      const k=clamp(Math.floor(light+1.4*v-.67*u+rand()*2.25),1,6);
      const px=a+w*u,py=b+h*v,s=u>0?1:-1;
      if(pine) {
        const len=1.5+rand()*2.6;
        const left=s<0?px-len:px;
        dab(g,left,py-1,len+1,1.5,shades[k-1]);
        dab(g,left+s,py,len,1.5,shades[k]);
        dab(g,left+s*2,py+1,len*.71,1,shades[k+1]);
        if(j%3===1) dab(g,px,py,1,2.5,shades[k]);
      } else {
        dab(g,px-.5,py-2,1.5,2.5,shades[k-1]);
        dab(g,px-1.5,py-.5,3.5,1.5,shades[k]);
        dab(g,px-1.5,py+.5,1.5,1.5,shades[k+1]);
        dab(g,px+.5,py+1,1.5,1,shades[k]);
      }
    }
  }
}

export function towerTreeSprite(tree) {
  const needle=tree.kind==='pine';
  return layeredTreeSprite(tree,{...forms[tree.form],needle,bark,spray,aspect:needle?.32:.58,
    pruned:true,lift:needle?-3:2,stone:['#172c31','#375350','#809b79']});
}
