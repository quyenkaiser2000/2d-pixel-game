import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {bronze as brass,carve,gold,ink,line,pearl,sample,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {paintBoulder} from '../dong-bang-mach/frost-boulder.js';

const jade='#87fce3',bronze='#98573e',iron=['#243350','#3b526b','#182339','#486082','#849cb2'];
const tier=(g,w,d,b,h,m)=>stoneCourse(g,0,w,d,Math.min(w*.44,d*.75),b,h,m);
const seals=[jade,'#ffbb55','#abdef7','#a79ab4','#d0995a','#63babc'];
const metal=['#d9ffff','#6b716e','#98b6d1','#726e77','#aa9787','#8baba8'];

function clasp(g,x,y,r,c){
  ellipse(g,ink,x,y,r+1,r+1);
  ellipse(g,tint(g,x,y-r,x,y+r,pearl,gold,bronze),x,y,r,r);
  ellipse(g,'#172436',x,y,r*.73,r*.73);
  ellipse(g,c,x,y,r*.47,r*.47);
  ellipse(g,'#ffffffc4',x-1,y-1,r*.21,r*.21);
}
function quillon(g,v,c){
  const up=v%3;
  const wing=[
    [[0,-185],[10,-180],[21,-180],[30,-187],[28,-176],[23,-172],[12,-170],[0,-155]],
    [[0,-182],[14,-182],[25,-174],[31,-160],[15,-166],[8,-166],[0,-158]],
    [[0,-180],[16,-179],[28,-175],[32,-171],[26,-165],[20,-171],[9,-171],[0,-155]]
  ][up];
  const alloy=tint(g,0,-186,0,-156,pearl,'#936142','#4c3240',gold);
  mirrored(g,()=>{
    shape(g,wing,alloy,2.3);
    line(g,wing.slice(0,5),gold,1.45);
    line(g,wing.slice(1,3),pearl,1);
    line(g,[[7,-175],[15,-175],[21,-173]],ink,2.6);
    line(g,[[7,-175],[15,-175],[20,-174]],c,1.1);
    if(up===0)scroll(g,15,-173,.59);
  });
  clasp(g,0,-174,9,c);
  diamond(g,0,-161,2,4,gold);
}

// The bevels meet at a raised central spine. Nick only the edges of buried
// blades, reserving the clean pair for the moving swords in the barrier.
function jian(g,v,buried){
  const rand=randomFrom(9134+603*v);
  const w=[9,12,8,9,14,7][v],c=seals[v],glint=buried?metal[v]:'#e3fcff';
  const bell=v%3===1?4:0;
  const p=[[0,2],[-w*.72,-40],[-w,-145],[-w-bell,-156],[-w,-173],
    [w,-173],[w+bell,-156],[w,-145],[w*.72,-40]];
  shape(g,p,tint(g,0,-170,0,0,'#0c3346','#5b7185','#28415c','#233151','#33465d'),2.9);
  g.save();path(g,p);g.clip();
  polygon(g,tint(g,-w,0,0,0,glint,'#98adbb','#465973'),[[0,0],[-20,-40],[-20,-176],[0,-175]]);
  polygon(g,tint(g,0,0,w,0,'#4e5660','#243348',glint),[[0,0],[20,-40],[20,-176],[0,-175]]);
  line(g,[[0,-7],[0,-166]],glint,1.5);
  for(const y of [-142,-76,-43]){
    const h=rand()*26+6;
    polygon(g,'#e1fff638',[[-w,y],[w,y-h*.5],[w,y],[0,y+h*.4],[-w,y+h*.6]]);
    line(g,[[-w,y-3],[w,y-h*.5-3]],'#e4fffc64',1);
  }
  if(buried){
    for(let i=0;i<11;i++){
      const s=i%2?1:-1,y=-43-rand()*107,x=s*w;
      const notch=[[x,y],[x-s*(2+rand()*2),y+3],[x,y+7]];
      polygon(g,ink,notch);line(g,notch.slice(1),'#bdd5dc',.85);
    }
    for(let i=0;i<104;i++){
      const x=(rand()*2-1)*w,y=-rand()*154;
      pixel(g,x,y,rand()*2+1,rand()*2+1,i%3?'#0d162b79':'#9c4b2a94');
    }
  }
  g.restore();
  if(!buried||v%2===0){
    const r=w*.5;
    shape(g,[[0,-22],[-r,-116],[-r,-162],[0,-174],[r,-162],[r,-116]],'#112b42',1);
    line(g,[[0,-45],[0,-114]],c,1.25);
    for(let i=0;i<3;i++){
      const y=-125-i*10;
      line(g,[[-3,y],[0,y-4],[3,y],[0,y+4]],i===1?c:gold,1.25);
    }
  }
  shape(g,beveled(0,-201,5,25,2),tint(g,-5,0,5,0,ink,v%2?'#ac5840':'#386277',ink),2.5);
  for(let i=0;i<8;i++){
    const y=-184-i*5;
    line(g,[[-5,y],[5,y-4]],ink,2.8);
    line(g,[[-5,y],[5,y-4]],i%2?'#bf8160':'#875142',1.6);
  }
  for(const y of [-182,-220,-224]){
    line(g,[[-6,y],[6,y]],ink,4.3);
    line(g,[[-6,y],[6,y]],gold,2.2);
  }
  clasp(g,0,-230,7,c);
  quillon(g,v,c);
}

const floating=[0,1].map(v=>carve(78,242,6,g=>jian(g,v,false)));
export function blade(g,variant=0){
  floating[variant%2](g,0,0);
}

function ribbon(g,x,y,length,blue){
  const warp=t=>x+3+12*Math.sin(t*5)+18*t*t;
  const hem=s=>sample(22,t=>[warp(t)+s*(3+1.6*Math.sin(6*t)),y+length*t]);
  const left=hem(-1),right=hem(1);
  const hue=blue?'#377f7d':'#b72c28';
  shape(g,[...left,...right.slice().reverse()],tint(g,0,y,0,y+length,hue,'#351a31',hue,'#351a31',hue));
  line(g,left,blue?'#6aeddf':'#f8794d',1.35);
  clasp(g,x+3,y,3.5,gold);
}
function chips(g,x,y,r,n,rand){
  for(let i=0;i<n;i++){
    const u=x+r*(rand()*2-1),v=y+rand()*5,h=1+rand()*3;
    const p=[[u-h,v],[u-h*.4,v-h],[u+h*.65,v-h*.85],[u+h,v],[u,v+.8]];
    polygon(g,ink,p);
    polygon(g,i%2?'#445858':'#303b50',p.slice(0,4));
    line(g,p.slice(0,3),i%2?'#69796a':'#627687',.8);
  }
}

function great(g,v){
  const rand=randomFrom(861+v);
  tier(g,35,24,0,5,iron);
  tier(g,31,21,5,15,schist);
  tier(g,32,23,15,18,brass);
  tier(g,27,21,18,23,iron);
  mirrored(g,()=>{
    etch(g,[[1,0],[7,3],[13,3],[16,0],[13,-2],[10,0]]);
  });
  jewel(g,0,0,4,4.8,seals[v]);
  ellipse(g,ink,0,-22,13,4);
  g.save();g.translate(0,-14);
  g.rotate([0,.066,.112,.09,.04,.13][v]);
  g.scale(1.22,.82);
  jian(g,v,true);
  if(v%3!==2)ribbon(g,v%3?17:12,-174,84+21*(v%2),v===0);
  g.restore();
  chips(g,0,-19,13,16,rand);
  chips(g,21,6,13,8,rand);
  chips(g,-27,5,9,9,rand);
}

function sword(g,v){
  const rand=randomFrom(2446+v*331);
  const k=.185+rand()*.13;
  ellipse(g,'#111421cc',0,0,7,2.5);
  g.save();g.rotate(rand()*.46);
  g.scale(k*1.34,k);
  jian(g,v%6,true);
  if(v%3===1)ribbon(g,17,-174,115,v%2);
  g.restore();
  chips(g,0,-1,5,7,rand);
}
function cairn(g,v){
  const rand=randomFrom(3148+v*93);
  g.save();g.translate(1,-11);g.scale(1.33,.8);
  paintBoulder(g,v%2?2:0,v%3?'cavern':'garden');
  g.restore();
  for(let i=-4;i<=4;i++){
    const k=.235+.16*rand()+(4-Math.abs(i))*.035;
    const z=(i+v+6)%6;
    g.save();g.translate(i*12,-4-k*22);
    g.rotate(i*.12+(rand()-.5)*.34);
    g.scale(k*1.34,k);jian(g,z,true);
    if(Math.abs(i)===3 || !i)ribbon(g,18,-174,117,v%2);
    g.restore();
  }
  for(const i of [-2,-1,0,1,2]){
    g.save();g.translate(i*25,i%2?-1:4);g.rotate(i*.043);
    g.scale(.52,.37+rand()*.33);
    paintBoulder(g,Math.floor(rand()*6),i%2?'cavern':'garden');
    g.restore();
  }
  chips(g,0,6,67,52,rand);
}
function stele(g,v){
  const rand=randomFrom(4817+v);
  tier(g,28,21,1,5,iron);
  tier(g,25,19,5,11,schist);
  tier(g,27,20,11,14,iron);
  g.save();g.translate(0,-11);
  g.rotate(v*.021);
  const h=49+v*3;
  const lip=[[-17,-h+6],[-9,-h-1],[6,-h],[12,-h+5]];
  const top=[...lip,[17,-h+1],[12,-h-4],[-5,-h-6]];
  shape(g,top,schist[3]);
  shape(g,[lip[3],top[4],[19,-6],[14,0]],iron[2]);
  shape(g,[[-19,0],...lip,[14,0]],tint(g,-16,0,14,0,'#617688','#304657','#35455a'));
  line(g,lip,schist[4],1.1);
  const face=beveled(-2,-h*.45,10,h*.41,3);
  shape(g,face,'#182635');outline(g,face,'#97835d',1.2);
  // Two carved seal-script motifs on a recessed face, flanked by a pair of
  // countersunk rivets. They read in silhouette even on the smallest stones.
  for(let i=0;i<2;i++){
    const y=-h*.72+17*i;
    const p=[[-7,y],[-2,y-3],[4,y],[-2,y+3],[-7,y],[0,y+6],[-5,y+10]];
    line(g,p,ink,3);line(g,p,(v+i)%2?gold:'#6aafab',1.3);
    line(g,[[4,y+3],[4,y+11]],gold,1.2);
  }
  for(const x of [-15,11]){
    clasp(g,x,-h+10,1.5,gold);clasp(g,x,-6,1.5,gold);
  }
  line(g,[[-12,-h+3],[-9,-h+10],[-14,-h+15],[-12,-h+18]],ink,1.3);
  for(let i=0;i<80;i++)pixel(g,-16+rand()*27,-rand()*h,1+rand(),1,'#829c992e');
  g.restore();
  chips(g,-17,2,12,14,rand);
  for(let i=0;i<14;i++){
    const x=10+rand()*16,y=3+rand()*4;
    polygon(g,i%2?'#456755':'#719070',[[x,y],[x+rand()*7-2,y-rand()*14],[x+2,y]]);
  }
}

function lamp(g){
  tier(g,18,16,0,5,iron);tier(g,14,12,5,9,schist);
  tier(g,12,11,9,12,brass);tier(g,8,8,12,32,iron);
  mirrored(g,()=>line(g,[[4,-9],[4,-30]],gold,1));
  tier(g,12,10,32,35,brass);tier(g,17,14,35,40,schist);
  tier(g,15,12,40,43,iron);
  ellipse(g,ink,0,-42,12,4);ellipse(g,jade,0,-42,8,2.6);
  for(let i=0;i<3;i++){
    const p=s=>sample(12,t=>[3*Math.sin(5*t)*t+s*(8-2.4*i)*(1-t*t),-42-(24-i*4)*t]);
    polygon(g,['#17788b',jade,'#f4fff7'][i],p(1).concat(p(-1).reverse()));
  }
  wash(g,0,-54,24,27,'#53fbdf96');
  mirrored(g,()=>{
    line(g,[[12,-40],[12,-66]],ink,3.5);line(g,[[12,-40],[12,-66]],gold,1);
    const corner=[[0,-78],[9,-69],[18,-67],[23,-70],[21,-65],[14,-63],[0,-64]];
    shape(g,corner,tint(g,0,-78,0,-62,iron[2],iron[3],iron[1]));
    line(g,corner.slice(0,4),gold,1.7);scroll(g,16,-66,.62);
    line(g,[[4,-73],[4,-66]],ink);
  });
  clasp(g,0,-78,4.7,jade);
  jewel(g,0,-33,3,4.5,jade);
}
const monuments={great:[158,218,great],sword:[102,86,sword],cairn:[244,154,cairn],
  stele:[82,90,stele],lamp:[64,90,lamp]};
const cache=new Map();
export function relic(g,kind,variant=0){
  const v=kind==='lamp'?0:variant%(kind==='sword'?18:6),key=kind+v;
  if(!cache.has(key)){
    const [w,h,paint]=monuments[kind];
    cache.set(key,carve(w,h,20,ctx=>paint(ctx,v)));
  }
  cache.get(key)(g,0,0);
}

// Back layer only. Keep the targeting telegraph visible during a wind-up.
export function guardAura(g,species,size,hunt,t){
  if(!hunt.hp||hunt.phase==='windup')return;
  const boss=species.rank==='boss',mini=species.rank==='mini',hot=boss?hunt.hp*2<=hunt.maxHp:mini&&hunt.x<2400;
  const color=hot?'#ff9b42':'#76f3f4';
  g.save();
  g.translate(0,-size*.45);
  wash(g,0,0,size*.8,size*.65,'#07142add');
  if(boss||mini){
    const r=size*(boss?.47:.56);
    wash(g,0,0,r*1.35,r*1.35,color+'55');
    for(const [k,c] of [[1,ink],[.97,gold],[.91,color],[.83,bronze]])arc(g,0,0,r*k,r*k,0,TAU,c,2);
    for(let i=-3;i<=3;i++){
      g.save();
      g.rotate(i*.48+.06*Math.sin(t*1.5));
      g.translate(0,-r*(.8+.05*Math.sin(t*2+i)));
      const scale=r*(boss?.0031:.0026);
      g.scale(scale,-scale);blade(g,hot?1:0);
      g.restore();
    }
  }else{
    const tint={'tan-kiem-linh':'#5ef5e1','thiet-thi':'#ff9f52','kiem-giap-trung':'#aebefe','kiem-vu-nha':'#b989ff','kiem-no':'#ffbf60'}[species.skin]??color;
    wash(g,0,0,size*.72,size*.66,tint+'55');
    for(let i=0;i<3;i++){
      const a=i*TAU/3+t;
      diamond(g,Math.cos(a)*size*.54,Math.sin(a)*size*.36,2,5,tint);
    }
  }
  g.restore();
}
