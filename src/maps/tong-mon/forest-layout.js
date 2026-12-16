import {randomFrom} from '../../engine/pixels.js';
import {ascentY} from './ascent-layout.js';
import {forestSprite} from './forest-art.js';
import {huyetPhongSprite} from './huyet-phong.js';
import {sculptedSacredTree} from './sacred-tree-art.js';
import {canGrowWildPlant} from './planting-layout.js';
import {valleySceneryAt} from './valley-layout.js';

const groves=[
  ['pine','pine','pine','fern'], ['pine','pine','fern','gold'],
  ['jade','jade','pine','fern'], ['fern','gold','peach','pine'],
  ['violet','purple','purple','peach'], ['ash','violet','ember','ash'],
  ['silver','silver','silver','violet']
];

const huyetPlanting={id:'huyet-phong',name:'Huyết Phong Trấn Mạch',x:3203,y:1442,kind:'ember',seed:8033,
  asset:'huyetPhong',size:1.09,radius:137,planter:{rx:124,ry:35,dy:0},signOffset:[36,66],
  aura:['#a34e47','#ee9862','#ffedc2'],flow:'embers'};

// These four trees are the named plantings maintained by the sect.
export const sacredPlantings=[
  {id:'thanh-tam',name:'Thanh Tâm Cổ Tùng',x:1337.5,y:997,kind:'jade',seed:8105,
    asset:'thanhTam',size:.94,radius:110,planter:{rx:69,ry:25,dy:-1},signOffset:[10,47],
    aura:['#398374','#80daba','#d8ffdb'],flow:'spiral'},
  {id:'van-diep',name:'Vạn Diệp Dược Thụ',x:1055,y:1752,kind:'gold',seed:3567,
    asset:'vanDiep',size:1.02,radius:135,planter:{rx:82,ry:34,dy:-1},signOffset:[-47,61],
    aura:['#769035','#c9e58b','#fff1b4'],flow:'pollen'},
  {id:'ngan-nguyet',name:'Ngân Nguyệt Linh Thụ',x:2743,y:716,kind:'silver',seed:4691,
    asset:'nganNguyet',size:.93,radius:111,planter:{rx:61,ry:27,dy:-1},signOffset:[-37,62],
    aura:['#5986b9','#a7cbef','#edf8ff'],flow:'rain'},
  huyetPlanting
];

export function forestObject(x,y,kind,age,seed,size,widthScale=1,type='tree') {
  const {image,density,anchor}=forestSprite(kind,age,seed);
  return {type,x,y,kind,age,size,image,anchor:anchor*size,
    w:image.width*size*widthScale/density,h:image.height*size/density};
}

export function wildTree(x,y,biome,index,size,widthScale) {
  const kind=groves[biome][index%4];
  const age=index%7===5?'ancient':index%3===0?'young':'mature';
  return forestObject(x,y,kind,age,33461+biome*887+index*547,size,widthScale);
}

export function plantSacredTrees(objects,atlases={}) {
  const locations=new Set(sacredPlantings.map(({x,y})=>x+':'+y));
  const forest=objects.filter(item=>item.type!=='tree' ||
    (!locations.has(item.x+':'+item.y) && !coversSacredSign(item.x,item.y,item.w) && !inSacredRoots(item.x,item.y)));
  for(const site of sacredPlantings) {
    const {x,y,kind,seed,size}=site;
    const art=atlases[site.asset];
    const model=art ? {type:'tree',age:'sacred',...(site===huyetPlanting
      ? huyetPhongSprite(art):sculptedSacredTree(site.id,art))} : forestObject(x,y,kind,'sacred',seed,size);
    forest.push({...model,...site});
  }
  return forest;
}

export const sacredTreeSigns=sacredPlantings.map(({x,y,name,aura,signOffset:[dx,dy]})=>({
  type:'sacred-tree-sign',x:x+dx,y:y+dy,w:180,h:36,text:name,accent:aura[1]
}));

function inSacredRoots(x,y) {
  return sacredPlantings.some(tree=>{
    const {rx,ry,dy}=tree.planter;
    const offset=tree===huyetPlanting?9:0;
    return Math.hypot((x-tree.x+offset)/(rx+8),(y-tree.y-dy)/(ry+8))<1;
  });
}

function coversSacredSign(x,y,width) {
  return sacredTreeSigns.some(sign=>y>=sign.y-5 && y<sign.y+44 &&
    Math.abs(x-sign.x)<sign.w*.42+width*.22);
}

const pockets=[
  [1480,ascentY(1958),79,0],[1875,ascentY(1969),78,0],[1637,ascentY(1605),48,0],
  [472,736,81,2],[1050,611,81,2],[501,1019,53,2],
  [376,1507,67,3],[834,1840,51,3],[1054,1441,64,3],
  [3090,480,68,4],[3652,470,83,4],[3578,771,63,4]
];

// The low growth fills small pockets instead of putting a uniform wall of trees along the paths.
export function understory(land,objects) {
  const random=randomFrom(25151);
  const trees=objects.filter(item=>item.type==='tree');
  const selected=[];
  for(const [cx,cy,r,biome] of pockets) {
    let added=0;
    for(let i=0;i<16 && added<3;i++) {
      const a=random()*Math.PI*2,d=Math.sqrt(random())*r;
      const x=Math.round(cx+Math.cos(a)*d),y=Math.round(cy+Math.sin(a)*d*.76);
      const size=.26+random()*.20,kind=groves[biome][i%4];
      if(!canGrowWildPlant(land,x,y,13) || valleySceneryAt(x,y)) continue;
      if(coversSacredSign(x,y,size*81) || inSacredRoots(x,y)) continue;
      if(trees.some(tree=>Math.hypot(x-tree.x,(y-tree.y)*1.32)<10+tree.size*12) ||
          selected.some(tree=>Math.abs(x-tree.x)<15 && Math.abs(y-tree.y)<11)) continue;
      selected.push({x,y,kind,size,biome,i});
      added++;
    }
  }
  // Preserve spacing and the random stream used for later islands, but
  // don't stack generic shrubs on either island's hand-planted groves.
  return selected.filter(({biome})=>biome!==2 && biome!==3).map(({x,y,kind,size,biome,i})=>
    forestObject(x,y,kind,'young',10051+biome*93+i%3,size,i%4===0?1.3:1,'shrub'));
}
