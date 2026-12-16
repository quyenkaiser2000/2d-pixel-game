import {clamp} from '../../engine/pixels.js';
import {dab,groveSprite,rootFan,wood} from './grove-tree-art.js';

// Orchard sketches use height above the root flare. Each lateral starts
// at a joint of the leader and ends in a spray with its own breadth.
const forms={
  medicinalPlum:{
    leader:[[0,0,9],[-4,15,6],[5,34,5],[3,51,4],[17,68,3],[14,84,2],[28,98,.6]],
    back:[[2,-14,50,-17,78,23],[3,24,62,49,70,21],[4,21,82,6,92,20]],
    front:[[2,24,42,37,56,20],[3,-24,58,-38,66,24],[4,34,73,43,85,17],[5,8,89,-5,86,16]],
    crown:22,aspect:.57
  },
  magnolia:{
    leader:[[0,0,8],[4,17,5],[-4,39,4.6],[-2,53,3],[-13,70,2.4],[-10,88,1.5],[-17,103,.7]],
    back:[[1,16,36,34,61,19],[3,12,68,16,89,19],[4,-28,74,-37,84,16]],
    front:[[2,-23,45,-39,58,19],[2,8,55,24,69,21],[3,-19,64,-11,78,17],[5,3,86,4,99,14]],
    crown:18,aspect:.71
  },
  wisteria:{
    leader:[[0,0,10],[-6,19,7],[1,34,5.6],[-5,49,5],[6,67,3.8],[27,81,2],[42,86,.7]],
    back:[[2,-22,46,-46,64,22],[4,1,79,-15,90,23],[4,25,71,53,67,19]],
    front:[[3,-26,64,-34,73,25],[4,19,71,34,67,23],[4,5,78,-9,72,18],[5,13,89,9,97,23]],
    crown:21,aspect:.45
  },
  jade:{
    leader:[[0,0,10],[6,17,7],[-4,29,6],[-8,46,5],[8,61,4],[5,77,3],[15,91,2],[9,107,1]],
    back:[[2,-27,34,-48,40,18],[3,13,56,39,53,17],[4,-6,72,-27,73,18],[6,29,97,35,96,13]],
    front:[[2,15,39,32,38,20],[3,-23,57,-39,54,24],[4,26,74,42,70,20],[5,-5,86,-19,90,16],[6,2,98,5,98,14]],
    crown:19,aspect:.35
  },
  fern:{
    leader:[[0,0,7],[-3,11,4],[1,21,3],[9,34,2],[7,46,1],[8,54,.5]],
    back:[[1,-17,24,-19,37,17],[2,3,39,-6,51,15]],
    front:[[1,16,17,27,29,15],[2,-13,24,-24,25,17],[3,-2,32,-4,38,17]],
    crown:16,aspect:.72
  }
};
const jade=['#142c31','#193e3c','#205448','#327562','#539877','#85bb85','#bbe196'];
const leaves={
  jade,
  wisteria:['#1c2c3c','#203d46','#285652','#337568','#5a9772','#91bb86','#cbdf9b'],
  fern:['#1a302e','#274836','#3c653c','#598842','#80a452','#aac371','#e5de94'],
  magnolia:['#132e30','#204538','#34664b','#598553','#87a958','#b8c970','#f4efa3'],
  medicinalPlum:['#382637','#613449','#92445c','#c86379','#e18b99','#ffb9b5','#ffe6d0']
};
const tassel=['#312949','#50386e','#735197','#a275c6','#cda0e9','#ebc5ff','#fff3ff'];

function raceme(g,x,y,length,rand,rear) {
  const phase=rand()*6,drift=rand()*5-2.5;
  for(let i=0;i<length;i+=1) {
    const t=i/length,u=x+Math.sin(t*3+phase)*1.3+drift*t,v=y-i;
    const width=(1-t*t)*(2.5+rand()*1.7)+.65;
    const light=(rear?0:1)+Math.floor(t*1.6+rand()*.92);
    dab(g,u-width*.58,v-1,width,2,tassel[light]);
    const dx=i%2===0?-width*.64:width*.04;
    dab(g,u+dx,v-1,width*.59,1.5,tassel[light+1]);
    if(i%3!==0) dab(g,u+dx-.5,v,1.5,1,tassel[light+2]);
    if(rand()<.35) dab(g,u+dx-.5,v+1,1,1,tassel[light+3]);
  }
}

function blossom(g,x,y,s,plum,lit) {
  const shade=plum?'#aa475f':'#88705b',petal=plum?'#ffb5b4':'#efe1b5';
  const light=lit?(plum?'#fff0dc':'#fffdee'):petal;
  dab(g,x-2*s,y-s,4*s,2*s,shade);
  dab(g,x-s,y-1.9*s,2*s,4*s,petal);
  dab(g,x-2.4*s,y,4.8*s,1.4*s,petal);
  dab(g,x-1.8*s,y-1.3*s,1.2*s,1.4*s,light);
  dab(g,x+.7*s,y-s,1.2*s,1.3*s,light);
  dab(g,x-2*s,y+.6*s,1.4*s,s,light);
  dab(g,x-.8*s,y+s,1.3*s,1.5*s,light);
  dab(g,x+.9*s,y+s,1.3*s,s,light);
  dab(g,x-.65*s,y-.4*s,1.4*s,1.3*s,'#bd6a33');
  dab(g,x-s,y,1.2*s,s,'#ffe483');
}

// Broken sprays rather than a stroke around the whole crown. Each tuft
// gets a shaded underside, a plane of leaves and a few sunlit edges.
function tuft(g,kind,x,y,rx,ry,light,rand) {
  const pine=kind==='jade',plum=kind==='medicinalPlum';
  const colors=kind==='wisteria' && light<=1?tassel:leaves[kind];
  for(let i=0;i<3;i++) {
    const w=rx*(.95-i*.14),h=ry*(.78-i*.15);
    g.fillStyle=colors[clamp(light+i-1,0,5)];
    g.beginPath();
    g.ellipse(x-rx*i*.10,y+ry*(i*.27-.15),w,h,0,0,Math.PI*2);
    g.fill();
  }
  const count=Math.ceil(rx*(pine?2:2.6));
  for(let i=0;i<count;i++) {
    const a=i*2.4,d=Math.sqrt((i+1)/count),dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    const px=x+rx*dx,py=y+ry*dy;
    const lit=clamp(Math.floor(light+1.1+1.45*dy-.63*dx+rand()*1.4),1,5);
    const dir=dx>0?1:-1,s=1+rand()*(pine?2:1.4);
    const u=px+(dir<0?-s:0);
    dab(g,u,py-1,s+.5,1.5,colors[lit-1]);
    dab(g,u+dir*.6,py,s,1,colors[lit]);
    dab(g,u+dir*s*.72,py+(pine?1:dy<-.25?-1:1),s*.7,1,colors[lit+(dy>0?1:0)]);
    if(!pine && i%3===0) dab(g,u-.5,py+.5,1,1.5,colors[lit+1]);
  }
  if(plum || kind==='magnolia') {
    for(let i=0;i<rx*(plum?.28:.20);i++) {
      const u=x+(rand()-.5)*rx*1.67,v=y+(rand()-.32)*ry*1.42;
      if(light>0 && (i===0 || rand()<.34)) blossom(g,u,v,(plum?.58:.86)+rand()*.43,plum,light>1);
      else dab(g,u,v,2,1.5,plum?'#f3848d':'#e8d897');
    }
  } else if(kind==='fern' && light>0 && rand()<.66) {
    for(let j=0;j<3;j++) {
      const u=x+j*2.6-3,v=y-ry*.64-rand()*3;
      dab(g,u,v,2.5,3,'#702e2a');
      dab(g,u-.5,v+1,2.5,2,j%2?'#f68631':'#de432c');
      dab(g,u,v+2,1,1,'#ffdf87');
    }
  }
}

function spray(g,kind,x,y,r,rear,rand) {
  const h=r*forms[kind].aspect,tilt=(rand()-.5)*h*.52;
  if(kind==='wisteria') {
    const count=Math.ceil(r*.36);
    for(let i=0;i<count;i++) {
      const t=(i+rand()*.65)/count*1.84-.89;
      raceme(g,x+t*r,y+t*tilt,r*(.59+rand()*1.54)*(1-.43*t*t),rand,rear);
    }
  }
  for(const [u,v,size] of [[.33,-.34,.62],[-.36,-.42,.56],[.72,.05,.38],[-.71,.06,.43],
    [.34,.43,.48],[-.08,.70,.45],[-.4,.28,.49],[.07,.06,.45]]) {
    const scale=size*(rand()*.36+.86);
    const px=x+(u+(rand()-.5)*.28)*r,py=y+(v+(rand()-.5)*.38)*h+tilt*u;
    const light=(rear?0:1)+(v>0?1:0)+(v>.2 && u<.2?1:0);
    tuft(g,kind,px,py,r*scale,h*scale*1.32,light,rand);
  }
}

function shoot(g,kind,x,y,side,rand) {
  const length=8+rand()*7,dy=rand()*8-2;
  const u=x+side*length,v=y+dy;
  wood(g,[[x,y,1.1],[x+side*length*.44,y+dy*.4-.9,.7],[u,v,.25]]);
  for(let i=0;i<7;i++) {
    const t=(i+1)/7,px=x+side*t*length,py=y+t*dy-.7;
    const y2=py+(i%2===0?1:-1)*(1+rand()*2);
    dab(g,px,Math.min(py,y2),.5,Math.abs(y2-py)+.5,jade[2]);
    dab(g,px-1,y2,3,1.5,jade[3]);
    dab(g,px-1+side,y2+.75,2.5,1,jade[4]);
    if(i%3===1 && kind==='medicinalPlum') blossom(g,px,y2+1,.78,true,true);
  }
  return [u,v];
}

function orchard(g,kind,sign,rand) {
  const pads=[];
  const form=forms[kind],pine=kind==='jade';
  const lean=(rand()-.5)*.18;
  const vary=(x,y)=>[x*sign+lean*y+(rand()-.5)*6,y+(rand()-.5)*6];
  const stem=form.leader.map(([x,y,r])=>y?[...vary(x,y),r]:[0,0,r]);
  function branches(limbs,rear) {
    const sprays=[];
    for(const [index,ex,ey,tx,ty,r] of limbs) {
      const [x,y,base]=stem[index], [u,v]=vary(ex,ey);
      const [a,b]=vary(tx*(.89+rand()*.23),ty+(rand()-.5)*9);
      const radius=base*(rear?.61:.78);
      const dir=Math.sign(a-x);
      const shoulder=[u+(a-u)*.56,v+(b-v)*.42+(pine?-2:3),radius*.43];
      const [px,py]=stem[index-1];
      wood(g,[[x+(px-x)*.32,y+(py-y)*.32,.25],[x+dir*base*.46,y,radius],
        [x+(u-x)*.41,y+(v-y)*.48,radius*.84],
        [u,v,radius*.66],shoulder,[a,b,.42]],rear);
      // One fork fills the space under the leader, the other reaches
      // past the main pad, breaking the silhouette into uneven tiers.
      const fx=u-dir*(4+rand()*7),fy=v+(pine?7:10)+rand()*9;
      wood(g,[[u,v,radius*.49],[u-dir*4,v+(fy-v)*.39,radius*.34],[fx,fy,.35]],rear);
      const bx=a+dir*(4+rand()*6),by=b+(rand()-.35)*r;
      wood(g,[shoulder,[a,b+(by-b)*.66,.61],[bx,by,.32]],rear);
      if(!rear && kind!=='fern') shoot(g,kind,u,v,dir,rand);
      sprays.push([fx,fy,r*.53],[bx,by,r*.51],[a,b,r*(.74+rand()*.31)]);
    }
    if(!rear) sprays.push([...stem.at(-1).slice(0,2),form.crown]);
    for(const [x,y,r] of sprays.sort((a,b)=>b[1]-a[1])) {
      spray(g,kind,x,y,r,rear,rand);
      pads.push({x,y,r});
    }
  }
  branches(form.back,true);
  wood(g,stem);
  rootFan(g,stem,rand);
  branches(form.front,false);
  // New shoots prefer the light at the first exposed fork.
  if(kind==='medicinalPlum' || kind==='wisteria') {
    const [x,y]=stem[2];
    const [u,v]=shoot(g,kind,x,y,-sign,rand);
    tuft(g,kind,u,v+1,6,3.5,1,rand);
  }
  return {pads,stem};
}

export function herbTreeSprite(tree) {
  const {kind,age,crownSize,widthScale,direction}=tree;
  const scale=crownSize*(age==='ancient'?1.22:age==='young'?.83:1);
  const breadth=kind==='fern'?112:188,height=kind==='fern'?94:154;
  return groveSprite(tree,{breadth,height,scale,widthScale,aspect:forms[kind].aspect,
    paint:(g,rand)=>orchard(g,kind,direction,rand)});
}
