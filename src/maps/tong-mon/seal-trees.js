import {clamp,ellipse} from '../../engine/pixels.js';
import {dab,layeredTreeSprite} from './grove-tree-art.js';

// Heights rise from the root. Laterals join a numbered node of the leader
// and have two bends, the first carrying an upright secondary shoot.
const pine={
  aspect:.31,crown:21,
  stem:[[0,0,11],[-5,13,7.5],[3,26,6.7],[15,37,5.8],[12,51,5],[-1,62,4.5],
    [6,76,3.9],[22,81,3.3],[28,92,2.6],[24,103,2],[38,114,.6]],
  back:[[2,-16,39,-34,43,17],[4,28,61,45,58,15],[6,-8,86,-27,87,15],[8,40,100,53,96,13]],
  front:[[3,31,36,53,42,21],[5,-24,62,-39,67,20],[7,36,75,51,79,21],[8,11,94,-6,100,17]]
};
// On the exposed southern ledge the leader is bowed over the drop.
const bentPine={
  aspect:.31,crown:22,
  stem:[[0,0,12],[6,15,8],[1,27,6.7],[-8,39,6],[-3,51,5.2],[17,61,4.5],
    [25,74,4],[19,83,3.2],[25,90,2.5],[44,94,1.8],[49,99,.6]],
  back:[[2,21,40,41,39,19],[4,-18,66,-36,70,17],[6,40,81,53,84,16],[8,13,96,-1,98,16]],
  front:[[3,-27,43,-44,48,18],[5,36,59,54,62,22],[7,-2,79,-18,84,21],[8,39,92,52,91,15]]
};
const maple={
  aspect:.54,crown:23,
  stem:[[0,0,10],[5,15,6.6],[-4,32,5.6],[-2,47,4.9],[15,61,4],[22,76,3],[16,90,2.1],[27,105,.6]],
  back:[[2,13,45,19,65,20],[3,-13,68,-31,81,18],[4,38,74,50,84,17],[5,7,92,-10,99,18]],
  front:[[2,-18,43,-33,56,17],[3,-15,57,-16,69,18],[4,34,58,51,55,21],
    [5,8,78,0,82,16],[6,34,92,41,93,17]]
};
const mist={
  aspect:.41,crown:20,
  stem:[[0,0,8],[-4,16,5.8],[6,30,4.6],[10,44,4],[3,62,3.4],[8,76,2.7],
    [22,88,2],[25,100,1.5],[17,111,.5]],
  back:[[2,-11,43,-26,48,16],[4,20,69,41,70,17],[5,-6,88,-25,94,15]],
  front:[[3,26,51,46,47,18],[4,-19,65,-39,62,21],[5,-2,76,-22,78,15],[6,40,94,49,89,18]]
};
const leaves={
  pine:['#111e32','#132f3b','#16434a','#16615a','#368574','#60a18c','#92c4a2','#cde5b3'],
  maple:['#261628','#471a34','#762034','#a02639','#cb3c3b','#e96343','#fc9255','#ffd288'],
  mist:['#191b36','#29284c','#3e4169','#565888','#767aad','#a3a8d7','#cacefb','#e9f6ff']
};
const driftwood=['#171929','#2c2232','#493139','#785148','#ac795b','#e9b781'];
const paleWood=['#191c33','#2a2a44','#423d55','#69617a','#a192a0','#d6c6c5'];

// Build an uneven shelf from interlocking sprays. Dark lower shoots hang
// below their neighbours, leaving room for reflected light along the tips.
function foliage(g,{kind,aspect},pad,rear,rand) {
  const {x,y,r}=pad,c=leaves[kind],h=r*aspect;
  const tilt=(rand()-.5)*.68,needle=kind==='pine';
  for(const [u,v,s] of [[-.28,-.41,.58],[.43,-.31,.52],[-.76,.06,.36],[.75,.15,.33],
    [.32,.39,.47],[-.4,.32,.46],[-.03,.66,.4]]) {
    const a=x+(u+.21*(rand()-.5))*r,b=y+(v+u*tilt+.32*(rand()-.5))*h;
    const w=s*r*(.84+rand()*.27),d=s*h*(1.04+rand()*.52);
    const shade=(rear?0:1)+(v>0?1:0)+(u<.05 && v>.1?1:0);
    ellipse(g,c[shade],a,b-1,w,d);
    ellipse(g,c[shade+1],a-.5,b+d*.17,w*.94,d*.78);
    ellipse(g,c[shade+2],a-w*.16,b+d*.46,w*.71,d*.51);
    const count=Math.ceil(w*2.75);
    for(let i=0;i<count;i++) {
      const t=i*2.4,dist=Math.sqrt((i+1)/count);
      const dx=Math.cos(t)*dist,dy=Math.sin(t)*dist;
      const px=a+dx*w,py=b+dy*d;
      const lit=clamp(shade+Math.floor(1.2+dy*1.7-dx*.71+rand()*1.4),1,6);
      const side=dx<0?-1:1;
      if(needle) {
        const len=1.5+rand()*2.7,left=px+(side<0?-len:0);
        dab(g,left,py-1,len+.5,1.5,c[lit-1]);
        dab(g,left+side,py,len,1,c[lit]);
        dab(g,left+side*2,py+1,len*.81,.9,c[lit+1]);
        if(i%3===0) dab(g,px+side,py+.5,.9,2.1,c[lit]);
      } else if(kind==='maple') {
        dab(g,px-1.5,py-1,3,2,c[lit-1]);
        dab(g,px-1.5,py,3,1,c[lit]);
        dab(g,px-.7,py,1.5,2.4,c[lit]);
        dab(g,px-1.5,py+1,1,1,c[lit+1]);
        if(i%4===0) dab(g,px+1,py+1,1,1.5,c[lit+1]);
      } else {
        const drop=dy<-.48?2+rand()*4:1.5;
        dab(g,px,py-drop,1.5,drop+1,c[lit-1]);
        dab(g,px-.5,py-drop*.58,1.5,drop*.63+1,c[lit]);
        dab(g,px-.5,py+1,1.5,1,c[lit+1]);
      }
    }
  }
}

export function sealTreeSprite(site) {
  const {kind}=site;
  const form=kind==='maple'?maple:kind==='mist'?mist:site.y>1500?bentPine:pine;
  return layeredTreeSprite(site,{...form,kind,breadth:186,height:150,spray:foliage,
    bark:kind==='mist'?paleWood:driftwood,stone:['#201e31','#494760','#837a89'],lift:kind==='maple'?3:-3});
}
