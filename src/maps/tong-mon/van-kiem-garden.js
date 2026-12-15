import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline,wash} from './inlay-art.js';
import {stoneCourse,jewel} from './seal-stone-art.js';
import {forestObject} from './forest-layout.js';
import {pine} from '../../tower/groves.js';
import {placeRock,rockProfile} from './rock-art.js';
import {swordExitStair} from './island-layout.js';
import {swordPalette} from './van-kiem-palette.js';

const {ink,lapis,blue,silver,ice,glow,ivory,gold}=swordPalette;
const sides=[-1,1];
const dark=['#283654','#526889',ink,'#40567b',silver];
const pale=['#53698a','#91a9c6','#324567','#7c94b4','#dae8f2'];
const brass=['#93643d',gold,'#583f33','#bf9558',ivory];

// All solid bases are world-space, independent of the shape of the canopy.
const pines=[
  [411,676,1.05,-1],[533,590,.84,-1],[364,804,.7,-1],
  [1062,694,.93,1],[1086,818,.64,1],
  [470,1038,.91,-1],[1031,1096,.68,1]
].map(([x,y,size,lean])=>({type:'tree',kind:'pine',age:'ancient',x,y,size,lean,
  coverOffset:24*lean*size,footprint:{rx:9*size,ry:5*size}}));

const deciduous=[
  [474,745,'silver',1.18],[385,732,'jade',.52],[541,700,'fern',.58],
  [1085,739,'silver',.84],[1026,615,'jade',.79],[441,822,'jade',.56],
  [532,1083,'silver',.82],[349,844,'fern',.55],[1097,1050,'jade',.58]
].map(([x,y,kind,size])=>({type:'tree',kind,x,y,size,footprint:{rx:6*size,ry:4*size}}));

const stones=[
  [421,640,1.25,1],[474,601,.7,2],[544,593,.53,0],[511,685,.5,1],[390,764,.57,0],
  [356,809,.87,2],[366,833,.34,0],[454,829,.47,3],[403,966,.62,2],
  [478,1054,.64,1],[541,1091,.48,3],[645,1111,.36,0],[931,1091,.39,1],
  [1063,672,.97,2],[1102,727,.68,0],[1109,830,.4,2],[1066,1069,.61,3]
];

// Only light the foot of the south steps. The side gates already have
// jeweled rail posts, and the practice ring belongs to the three dummies.
export const swordFixtures=sides.map(side=>({
  type:'court-lamp',theme:'sword',h:62,footprint:{rx:11,ry:5},
  x:swordExitStair.x+side*(swordExitStair.width/2+19),y:swordExitStair.bottom+9
}));
export const swordStele={type:'sword-stele',x:411,y:877,w:100,h:143,footprint:{rx:31,ry:12}};
const fixtures=[...swordFixtures,swordStele];
export const swordGroveObstacles=[...pines,...deciduous,
  ...stones.map(([x,y,size,k])=>{
    const {rx,ry}=rockProfile(2,k).footprint;
    return {type:'rock',x,y,footprint:{rx:rx*size,ry:ry*size}};
  })];

export function swordGardenSolidAt(x,y) {
  if(x<290 || x>1160 || y<550 || y>1150) return false;
  return fixtures.some(({x:u,y:v,footprint:{rx,ry}})=>((x-u)/rx)**2+((y-v)/ry)**2<=1);
}

const models=new WeakMap();
function leaningPine(tree) {
  if(!models.has(tree)) {
    const image=canvas(408,304),g=image.getContext('2d');
    g.setTransform(2*tree.lean,0,0,2,204,280);
    pine(g,randomFrom(tree.x*71+tree.y));
    models.set(tree,image);
  }
  const {size}=tree;
  return {...tree,w:204*size,h:152*size,anchor:12*size,image:models.get(tree)};
}

export function swordGarden(rocks) {
  return [
    ...swordFixtures,swordStele,...pines.map(leaningPine),
    ...deciduous.map(site=>({...forestObject(site.x,site.y,site.kind,'mature',site.x*17+site.y,site.size),...site})),
    ...stones.map(([x,y,size,k])=>placeRock(rocks[k],x,y,size))
  ];
}

function steleModel(){
  const image=canvas(300,429),g=image.getContext('2d');
  g.setTransform(3,0,0,3,150,375);
  ellipse(g,ink+'a0',1,1,41,13);
  for(const [r,d,h,top,stone] of [[32,20,0,6,dark],[29,18,6,10,pale],[24,15,10,20,dark],
    [27,17,20,23,brass],[25,16,23,26,dark]]) stoneCourse(g,0,r,d,7,h,top,stone);
  const slab=[[-19,-24],[-18,-91],[-12,-104],[2,-116],[17,-102],[20,-79],[18,-24]];
  const face=g.createLinearGradient(0,-100,0,-24);
  face.addColorStop(0,blue);
  face.addColorStop(.36,lapis);
  face.addColorStop(1,ink);
  polygon(g,face,slab);
  outline(g,slab,ink,2);
  polygon(g,'#6e88ac',[[-18,-25],[-17,-90],[-11,-104],[2,-116],[-13,-91],[-13,-25]]);
  polygon(g,'#35496d',[[13,-24],[13,-94],[1,-115],[17,-102],[20,-79],[18,-24]]);
  polygon(g,'#91a8c8',[[-17,-90],[-11,-104],[2,-116],[17,-102],[18,-92],[0,-102]]);
  outline(g,[[-17,-90],[-11,-104],[2,-116],[17,-102]],silver,1,false);
  const rng=randomFrom(3817);
  for(let i=0;i<85;i++) {
    const x=rng()*32-16,y=-31-rng()*58;
    pixel(g,x,y,1,1+rng()*5,i%3?'#779ac630':'#1019374a');
  }
  for(const s of sides) {
    outline(g,[[s*14,-28],[s*14,-88],[0,-101]],gold,1.1,false);
    outline(g,[[s*10,-32],[s*10,-39],[s*6,-43],[s*10,-47]],gold,1,false);
    outline(g,[[s*6,-81],[s*11,-77],[s*9,-72]],silver,1,false);
    g.save(); g.translate(s*20,-25);
    stoneCourse(g,0,5,7,2,0,10,dark);
    stoneCourse(g,0,6,7,2,10,12,pale);
    jewel(g,0,-6,2,3,ice);
    g.restore();
  }
  for(const [y,r] of [[-97,3],[-83,5],[-34,3]]) jewel(g,0,y,r,r*1.38,ice);
  const glyph=[[0,-88],[3,-76],[2,-54],[9,-49],[2,-50],[0,-39],[-2,-50],[-9,-49],[-2,-54],[-3,-76]];
  polygon(g,glow,glyph);
  polygon(g,ice,[[0,-88],[-3,-76],[-2,-54],[0,-52]]);
  outline(g,glyph,ivory);
  detailLine(g,0,-83,0,-51,'#effaff');
  jewel(g,0,-52,3.5,4.5,ice);
  return image;
}

export function drawSwordStele(g,hero,t,reduced) {
  const {x,y,w,h}=swordStele;
  if(!models.has(swordStele)) models.set(swordStele,steleModel());
  g.save();
  g.translate(x,y);
  if(hero && hero.y<y && hero.y>y-126) g.globalAlpha*=.32+.68*clamp((Math.abs(hero.x-x)-15)/24,0,1);
  g.drawImage(models.get(swordStele),-w/2,-125,w,h);
  const pulse=reduced ? .5 : .5+.5*Math.sin(t*1.47);
  wash(g,0,-65,14+pulse*5,41,glow+'78');
  wash(g,0,-52,9,11,ice+'9c');
  if(!reduced) for(let j=0;j<8;j++) {
    const age=(t*.18+j*.375)%1,angle=age*4.1+j*2.6;
    const u=Math.cos(angle)*(22+age*7),v=-10-age*122+Math.sin(angle)*7;
    const r=Math.sin(age*Math.PI);
    diamond(g,u,v,r*.9,r*2.6,j%3?'#baeeff':gold);
  }
  g.restore();
}
