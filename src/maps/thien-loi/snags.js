import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {dab,wood} from '../tong-mon/grove-tree-art.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const coal=['#0b1020','#17182a','#2c263a','#514051','#897184','#bea6a0'];
const umber=['#0c1223','#1d1e32','#342a39','#5f444b','#947166','#ccb397'];
const moss=['#142632','#23504f','#387063','#779995'];
const stroke=(g,p,c,w)=>outline(g,p,c,w,false);

// The first number on a bough is its joint on the trunk. Each leader
// terminates in a torn stump, while the surviving side limbs taper freely.
const snags=[
  {
    trunk:[[0,0,17],[-6,19,14],[-3,36,13],[12,50,11],[17,68,10],[11,87,9],[-6,104,8],[-7,121,6]],
    limbs:[
      [2,[-25,43,7],[-34,55,5],[-33,74,3],[-51,88,1.6],[-47,103,.3]],
      [4,[33,78,6],[51,78,4],[61,85,2],[64,99,.4]],
      [5,[20,102,5],[32,110,4],[36,129,2],[48,138,.4]],
      [3,[-10,57,6],[-19,77,4],[-14,92,2],[-22,108,.4]]
    ]
  },{
    trunk:[[0,0,18],[6,16,15],[21,32,13],[19,47,12],[2,58,10],[-15,63,9],[-28,79,7],[-26,93,6]],
    limbs:[
      [2,[43,38,7],[56,54,4],[55,70,2],[67,79,.3]],
      [4,[6,76,7],[24,87,5],[27,100,2],[44,109,1.4],[50,124,.3]],
      [5,[-34,57,6],[-58,64,4],[-59,78,2],[-72,85,.4]],
      [6,[-47,91,4],[-50,110,3],[-46,120,1.5],[-55,134,.4]]
    ]
  },{
    trunk:[[0,0,20],[-9,19,16],[-8,37,14],[5,51,13],[24,58,10],[31,75,8],[30,92,6]],
    limbs:[
      [2,[-23,52,9],[-40,60,7],[-43,82,5],[-37,95,3],[-39,114,.4]],
      [4,[46,58,6],[63,69,3],[65,85,1.6],[73,96,.3]],
      [5,[24,89,4],[8,95,3],[-1,105,1.8],[3,122,.3]],
      [3,[-14,51,6],[-25,43,4],[-53,45,2],[-67,54,.3]]
    ]
  },{
    trunk:[[0,0,17],[9,20,14],[10,40,12],[0,50,11],[-7,65,10],[-5,87,9],[7,110,8],[21,117,7],[23,135,6]],
    limbs:[
      [2,[36,51,7],[43,66,4],[54,68,2.5],[66,82,.4]],
      [4,[-22,79,6],[-43,87,4],[-47,100,2],[-42,115,.3]],
      [5,[13,88,5],[30,84,3],[43,95,1.8],[44,111,.4]],
      [6,[-7,122,5],[-18,125,3],[-19,139,1.5],[-32,148,.3]]
    ]
  },{
    trunk:[[0,0,19],[-8,16,16],[-22,31,14],[-24,46,12],[-11,62,11],[13,69,10],[21,83,8],[17,103,7],[6,112,5]],
    limbs:[
      [3,[-45,52,7],[-53,69,5],[-67,78,3],[-68,92,.35]],
      [4,[-21,82,7],[-17,98,4],[-26,110,3],[-42,117,1.5],[-46,132,.35]],
      [6,[39,93,6],[47,115,4],[58,120,2],[70,137,.4]],
      [5,[31,63,6],[49,66,4],[57,58,2],[69,54,.35]]
    ]
  }
];

// Broken growth continues in the local direction of a limb. Pale tips
// pick out just the side of each splinter facing the sky.
function splinters(g,stem,bark,rand){
  const [x,y,r]=stem.at(-1),[a,b]=stem.at(-2);
  const length=Math.hypot(x-a,y-b),u=(x-a)/length,v=(y-b)/length;
  const at=(s,h)=>[x+r*s*v+h*u,y-r*s*u+h*v];
  const shard=[at(-1,-1),at(-.91,5+rand()*8),at(-.52,2),at(-.28,11+rand()*8),
    at(.07,3),at(.54,rand()*11+6),at(.56,0),at(.94,5+rand()*3),at(1,-1)];
  polygon(g,bark[1],shard);stroke(g,shard,bark[0],1.65);
  polygon(g,bark[4],[shard[0],shard[1],shard[2],at(-.43,-8)]);
  polygon(g,bark[3],[shard[2],shard[3],shard[4],at(-.18,-11)]);
  stroke(g,shard.slice(2,4),bark[5],1.2);
  stroke(g,[shard[5],at(.19,-4),at(.25,-9)],bark[4],1);
}

function twig(g,limb,rear,bark,rand){
  wood(g,limb,rear,bark);
  for(let i=1;i<limb.length-1;i++){
    const [x,y,r]=limb[i],[u,v]=limb[i+1];
    const sign=u>x?1:-1;
    const spread=Math.abs(v-y)>Math.abs(u-x)?sign*13:-sign*4;
    const w=spread+(rand()-.5)*14,h=12+rand()*11;
    const split=[x+w*.43,y+h*.48];
    const tip=[x+w,y+h],elbow=[x+w*.89-sign*2,y+h*.74];
    polygon(g,bark[0],[[x-r*.31,y],[x+r*.31,y],[split[0]+1,split[1]],elbow,tip,[split[0]-1,split[1]]]);
    stroke(g,[[x,y],split,elbow,tip],bark[0],1.25);
    stroke(g,[[x,y],split,elbow],bark[rear?2:4],.72);
    if(rand()<.64)stroke(g,[split,[x+w*.4-sign*6,y+h*.77],[x+w*.47-sign*8,y+h*.97]],bark[1],1.1);
  }
}

function charredBark(g,stem,variant,bark,rand){
  const i=variant===4?3:2;
  const [x,y,r]=stem[i],[u,v]=stem[i-1],[a,b]=stem[i+1];
  g.save();g.translate(x,y);g.rotate(Math.atan2(u-a,b-v));
  if(variant%2===0){
    // Torn lip of a hollow, with blackened inner walls and a lit lower edge.
    const lip=[[-.19,-.78],[-.43,-.44],[-.36,.16],[-.22,.33],[-.11,1.16],
      [.04,.56],[.22,.76],[.32,.14],[.24,-.14],[.27,-.24],[-.08,-.52],[-.06,-.93]];
    const shell=lip.map(([p,q])=>[r*p,r*q*(.63+.4*rand())]);
    stroke(g,shell.slice(0,4),bark[4],2);
    polygon(g,bark[0],shell);
    polygon(g,bark[1],[[-r*.32,r*.14],[.3,r*.51],[-r*.12,-r*.45]]);
  }else{
    // Older wounds have shed long plates of bark, exposing pale sapwood.
    for(const s of [-.34,.16]){
      const dx=s*r;
      const peel=[[dx,-r*.74],[dx-1,r*.14],[dx+1,r*.31],[dx+2,r*.83],
        [dx+3,r*.2],[dx+2,-r*.34]];
      polygon(g,bark[1],peel);
      stroke(g,peel.slice(0,4),bark[4],1.35);
      stroke(g,peel.slice(1,3),bark[5],1);
    }
  }
  g.restore();
}

function lichen(g,x,y,r,rand){
  for(let i=0;i<12;i++){
    const dx=(rand()-.5)*r*2,dy=rand()*.42*r-Math.abs(dx)*.28;
    const w=1+rand()*3;
    dab(g,x+dx,y+dy-1,w,2,moss[0]);
    dab(g,x+dx-.5,y+dy,w,1.5,moss[1+i%2]);
    if(i%3===0)dab(g,x+dx,y+dy+1,1.5,1,moss[3]);
  }
}

export function buildSnag(variant,side){
  const form=snags[variant],bark=variant%2?umber:coal;
  const mirror=([x,y,r])=>[x*side,y,r];
  const stem=form.trunk.map(mirror);
  const limbs=form.limbs.map(([joint,...points])=>{
    const [x,y,r]=stem[joint];
    return [[x,y,r*.69],...points.map(mirror)];
  });
  const branches=limbs.map((limb,i)=>[
    ...stem.slice(0,form.limbs[i][0]),...limb
  ].map(([x,y])=>[x,y]));
  const shadow=smallSprite(166,27,64,g=>{
    wash(g,4,0,56,18,'#090e21eb');
    ellipse(g,'#0e1321a7',2,0,36,8);
    for(const path of [stem,...limbs]){
      const shade=path.map(([x,y])=>[x*.59+y*.2,y*.28]);
      stroke(g,shade,'#1114285e',path===stem?11:4);
    }
  },{density:1});
  const body=smallSprite(194,21,160,g=>{
    const rand=randomFrom(1957+variant*3931);
    g.lineJoin='round';
    for(const i of [0,2])twig(g,limbs[i],true,bark,rand);
    wood(g,stem,false,bark);
    splinters(g,stem,bark,rand);
    for(const i of [1,3])twig(g,limbs[i],false,bark,rand);
    charredBark(g,stem,variant,bark,rand);
    for(const [u,v,w] of [[-48,2,6],[39,4,7],[-23,-10,8],[24,-9,7],[4,-14,6]]){
      const dx=u*side*(.75+rand()*.42);
      const bend=(rand()-.5)*10;
      wood(g,[[stem[1][0],stem[1][1]+4,.65],[stem[1][0]*.4+dx*.21,10,w],
        [dx*.44+bend,6+v*.4,w*.76],[dx*.67,v+rand()*5,w*.48],[dx*.86,v-1,w*.31],[dx,v,.23]],false,bark);
      if(rand()<.54)lichen(g,dx*.81,v-1,7,rand);
    }
    if(variant%2===1)lichen(g,-4,-3,10,rand);
    for(const limb of limbs.slice(0,2)){
      const [u,v]=limb[1];
      lichen(g,u-2,v+2,3.5,rand);
    }
  },{density:2});
  return {body,shadow,branches};
}
