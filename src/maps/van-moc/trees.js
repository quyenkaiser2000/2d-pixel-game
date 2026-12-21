import {layeredTreeSprite,groveCover,shedPetals} from '../tong-mon/grove-tree-art.js';
import {herbTreeSprite} from '../tong-mon/herb-tree-art.js';
import {forestSprite} from '../tong-mon/forest-art.js';
import {spiritTree,rootShade} from './spirit-tree.js';
import {prepareBamboo} from './bamboo.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash} from '../tong-mon/inlay-art.js';
import {ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';

// Joint heights are measured above the root. The two leaders of the lower
// grove spread sideways while the pines of the ridge grow above one another.
const cedar={
  breadth:198,height:164,aspect:.42,needle:true,crown:24,
  stem:[[0,0,10],[-5,16,7.6],[-2,30,6],[9,45,5.5],[15,62,4],[9,76,3.5],[3,87,2.6],[10,104,2],[8,123,.8]],
  back:[[2,19,41,41,39,25],[4,-8,62,-35,71,22],[5,24,87,39,85,17],[7,-10,106,-21,109,19]],
  front:[[2,-16,37,-44,44,22],[3,32,54,48,59,22],[5,-8,78,-28,79,23],[6,24,95,39,99,19]],
  shades:['#10232c','#112f32','#184237','#265942','#347151','#6a9c60','#b0cc74','#d1ec9c']
};
const camphor={
  breadth:204,height:156,aspect:.65,crown:26,
  stem:[[0,0,12],[3,16,9],[-5,31,7],[-12,50,5.8],[-6,68,5],[7,76,3],[15,89,2],[11,109,.8]],
  back:[[2,14,48,37,53,21],[3,-30,62,-48,76,21],[4,0,88,-17,99,22],[5,32,88,48,86,22]],
  front:[[1,-16,21,-42,37,18],[3,10,56,26,66,24],[4,-24,78,-34,87,24],[6,29,99,41,104,18]],
  shades:['#0d2931','#103936','#135144','#1b6950','#34875b','#61ac74','#95d68b','#daf6ac']
};
const laurel={...camphor,aspect:.56,
  shades:['#202c2a','#2a412e','#376139','#587a35','#839c45','#b3bc55','#e7d46f','#fcf6ac']};
const night={...camphor,
  bark:['#151c2b','#2a2533','#453342','#604157','#986875','#be9f8f'],
  shades:['#211f36','#302743','#453259','#604274','#855784','#a974ab','#d093bc','#f0c3d3']};
const mist={...cedar,shades:['#192032','#222b46','#303858','#424e76','#5e6598','#8788b8','#b1b3e4','#d8d5ff']};
const forms={pine:cedar,jade:camphor,fern:laurel,purple:night,violet:mist};
const feet={rock:443,cap:428,cave:459};

function makeTree(kind,variant) {
  const seed=8941+variant*929,lean=variant%2?1:-1;
  if(forms[kind])return layeredTreeSprite({size:1,lean,seed},forms[kind]);
  if(kind==='ash'){
    const {image,anchor}=forestSprite('ash','ancient',seed);
    return {image,w:image.width,h:image.height,anchor};
  }
  return herbTreeSprite({kind,x:seed,y:0,direction:lean,crownSize:1});
}

export function prepareScenery(props,art) {
  const models=new Map();
  const items=props.map(p=>{
    const {kind,x,y,size,variant}=p;
    if(kind==='grove')return spiritTree(p,art.mocTam);
    if(kind==='bamboo')return prepareBamboo(p,models);
    if(kind==='lamp'||kind==='sign')return p;
    if(art[kind]){
      const image=art[kind],h=Math.round(size),w=h*image.width/image.height;
      const rx=w*(kind==='cave'?.31:.28);
      return {...p,image,w,h,anchor:h*(1-feet[kind]/512),footprint:{rx,ry:rx*.29}};
    }
    const key=kind+variant;
    if(!models.has(key))models.set(key,{...makeTree(kind,variant),x:0,y:0});
    const model=models.get(key),sy=size/model.h,sx=sy*(.74+.042*variant);
    const w=model.w*sx;
    return {...p,image:model.image,w,h:size,anchor:model.anchor*sy,
      model,sx,sy,footprint:{rx:size*.13,ry:size*.045}};
  });
  // Sign boards are cantilevered over foliage just in front of the post.
  return items.sort((a,b)=>(a.y+(a.kind==='sign'?18:0))-(b.y+(b.kind==='sign'?18:0)));
}

// Cache the soft cast shadow separately from the trunk's short contact shadow.
const shade=smallSprite(180,48,54,g=>{
  wash(g,18,5,54,23,'#081e2985');
  wash(g,4,0,33,12,'#051d278f');
  ellipse(g,'#0d252a89',0,0,18,4);
},{density:1});
export function contact(g,p){
  const {x,y,footprint,kind}=p;
  if(kind==='grove')return rootShade(g,x,y);
  if(kind==='bamboo'){
    g.save();
    g.translate(x,y);
    g.scale(p.sx,p.sy);
    p.bamboo.shadow(g,0,0);
    g.restore();
    return;
  }
  if(!footprint){
    if(kind==='lamp')ellipse(g,'#12242c7a',x+2,y+1,17,5);
    return;
  }
  const {rx,ry}=footprint;
  g.save();
  g.translate(x,y);
  if(p.plane)g.transform(1,p.plane.dx,0,p.plane.dy,0,0);
  g.scale(rx/18,ry/6);
  shade(g,0,0);
  g.restore();
}

export function drawTree(g,p,hero,t,reduced){
  const {x,y,sx,sy,model}=p;
  const dx=(hero.x-x)/sx,dy=(hero.y-y)/sy;
  g.save();
  g.translate(x,y);
  g.scale(sx,sy);
  if(model.trunk){
    const cover=groveCover(model,{x:dx,y:dy});
    g.globalAlpha=1-cover*.73;
  }else if(dy<0&&dy>-model.h&&Math.abs(dx)<model.w*.38)g.globalAlpha=.32;
  g.drawImage(model.image,-model.w/2,model.anchor-model.h,model.w,model.h);
  if(!reduced&&model.crownPads&&(p.kind==='magnolia'||p.kind==='wisteria')){
    shedPetals(g,{kind:p.kind,age:'mature',x,y,crownPads:model.crownPads},t,graphics.particles*.6);
  }
  g.restore();
}
