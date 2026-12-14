import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beam,frontRect,lattice,slab} from './architecture-materials.js';
import {gameFont} from '../../engine/game-font.js';
import {warmLantern} from './gate-art.js';
import {beveled,diamond,outline} from './inlay-art.js';
import {swordHallView} from './island-layout.js';
import {greatGatePosts} from './plaza-layout.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

const {depthScale,heightScale}=swordHallView;
const marble={edge:'#39474a',dark:'#61706b',face:'#88988b',light:'#b4c1ac',trim:'#d8d7bb'};
const wood={edge:'#38282c',dark:'#583237',face:'#84453b',light:'#b77252',trim:'#deaf6b',
  paper:['#446a62','#82af97']};
const bronze={edge:'#554139',dark:'#795b42',face:'#9d754e',light:'#c29c62',trim:'#eed196'};
const jade={edge:'#233b3c',dark:'#3d655d',face:'#579588',light:'#9ac6ac',trim:'#cbdec0'};
const roofMaterial={
  glaze:[
    {bands:['#36575d','#2f4d56','#2a444e','#263c46'],texture:.44},
    {bands:['#375b64','#365865','#2d4d59','#294751'],texture:.61},
    {bands:['#344d5c','#2d4b58','#2a454f','#243d47'],texture:.46},
    {bands:['#355b62','#40777c','#417981','#396b77','#325e68','#2b535c'],texture:.72}
  ],
  tileSample:[.409,.206,.048,.072],highlights:'#abd9bd88',
  caps:['#284c55','#abc3a4','#6d968f']
};

function cloudRelief(ctx,x,y,span,rise,color) {
  for(const side of [-1,1]) {
    const scroll=[[0,0],[.22,-.28],[.47,-.83],[.72,-.94],[.94,-.64],[.91,-.25],[.71,-.18],[.65,-.40]]
      .map(([u,v])=>[x+side*u*span,y+v*rise]);
    outline(ctx,scroll,color,1.05,false);
  }
}

function gateColumn(ctx,project,post,x) {
  const {halfWidth,main,rear}=post,back=post.back/depthScale,front=post.front/depthScale;
  const center=(back+front)/2,half=halfWidth*(main?.57:.59),depth=(front-back)*.31;
  const height=main?116:75;
  slab(ctx,project,x-halfWidth,x+halfWidth,back,front,0,6,marble,4);
  slab(ctx,project,x-halfWidth+1,x+halfWidth-1,back+1,front-2,6,14,marble,4);
  const [cx,cy]=project(x,front-2,10);
  if(!rear) {
    polygon(ctx,marble.dark,beveled(cx,cy,halfWidth*.73,3.8,1.6));
    cloudRelief(ctx,cx,cy+1.5,halfWidth*.53,3.2,marble.light);
    diamond(ctx,cx,cy-.1,2.1,1.5,marble.trim);
  }
  slab(ctx,project,x-halfWidth+4,x+halfWidth-4,back+4,front-5,14,20,marble,3.4);
  slab(ctx,project,x-half-2,x+half+2,center-depth-2,center+depth+2,20,24,bronze,3);
  const section=(z,ratio)=>beveled(x,center,half*ratio,depth*ratio,4).map(([px,py])=>project(px,py,z));
  const bottom=section(23,1),top=section(height-5,.88);
  for(const [i,color] of [[2,'#4f2d30'],[3,'#613633'],[4,'#75433b'],[5,wood.face],[6,'#a35e49'],[7,'#7c4539']]) {
    const next=(i+1)%top.length;
    polygon(ctx,color,[bottom[i],bottom[next],top[next],top[i]]);
  }
  const d=center+depth;
  const random=randomFrom(Math.floor(x*x+center*center)+1461);
  for(let i=0;i<(main?12:7);i++) {
    const dx=(random()-.5)*half*1.25,z=27+random()*(height-45);
    outline(ctx,[project(x+dx,d,z),project(x+dx-.3,d,z+5+random()*14)],i%3?'#c37e506d':'#4a2d2a85',.7,false);
  }
  for(const z of [29,height-12]) {
    const lower=section(z,.97),upper=section(z+2.4,.98);
    for(const [i,color] of [[3,bronze.dark],[4,bronze.face],[5,bronze.light],[6,bronze.face]]) {
      polygon(ctx,color,[lower[i],lower[i+1],upper[i+1],upper[i]]);
    }
    outline(ctx,upper.slice(4,8),bronze.trim,.6,false);
  }
  slab(ctx,project,x-half-2,x+half+2,center-depth-2,center+depth+2,height-5,height,wood,2.5);
  slab(ctx,project,x-half-5,x+half+5,center-depth-3,center+depth+3,height,height+3,bronze,2.5);
  if(main && !rear) {
    const [px,py]=project(x,d+.8,58);
    polygon(ctx,wood.edge,beveled(px,py,5.7,14,2.2));
    outline(ctx,beveled(px,py,4.8,13.1,1.9),bronze.light,.8);
    for(const dy of [-7,0,7]) diamond(ctx,px,py+dy,2.8,2.8,dy?bronze.light:jade.light);
  }
}

function lintel(ctx,project,{left,right,back,front,z,posts}) {
  slab(ctx,project,left,right,back,front,z-2,z+8,wood,2.5);
  beam(ctx,project,left,right,front+1,z-3,posts,wood);
  frontRect(ctx,project,left+4,right-4,front+2,z-13,z-7,'#4b3032');
  frontRect(ctx,project,left+4,right-4,front+2,z-8,z-7,bronze.light);
  for(let x=left+11;x<right-7;x+=17) {
    const [px,py]=project(x,front+2,z-10);
    diamond(ctx,px,py,2,1.8,bronze.face);
    pixel(ctx,px-1,py-1,1,1,bronze.trim);
  }
}

function lantern(ctx,project,x,d,z,scale) {
  const [px,py]=project(x,d,z);
  outline(ctx,[[px,py-12],[px,py-6],[px-.8,py-3]],bronze.light,1.4,false);
  warmLantern(ctx,px,py+3,scale);
  outline(ctx,[[px-4*scale,py-4*scale],[px-2*scale,py+10*scale]],'#ffc88881',.65,false);
}

function crest(ctx,x,y) {
  const form=beveled(x,y-7,10,9,3.5);
  polygon(ctx,bronze.edge,form);
  outline(ctx,form,bronze.trim,1.35);
  diamond(ctx,x,y-8,6.4,6.8,jade.dark);
  diamond(ctx,x,y-8,3.7,5.1,jade.light);
  pixel(ctx,x-.7,y-12,2,4,jade.trim);
  for(const side of [-1,1]) {
    const scroll=[[7,0],[17,-1],[27,-6],[33,-13],[32,-16],[27,-16],[25,-13],[27,-10]]
      .map(([dx,dy])=>[x+side*dx,y+dy]);
    outline(ctx,scroll,bronze.edge,4.5,false);
    outline(ctx,scroll,bronze.light,2.5,false);
    outline(ctx,scroll,bronze.trim,.75,false);
    diamond(ctx,x+side*19,y-3,2.6,2.5,jade.face);
  }
  outline(ctx,[[x,y-16],[x,y-21]],bronze.trim,1.2,false);
}

function inscription(ctx,name,x,y) {
  ctx.font=gameFont(13);
  ctx.textAlign='center';
  const half=Math.ceil(ctx.measureText(name).width/2)+17;
  const frame=beveled(x,y,half,10,4);
  polygon(ctx,'#28262b',frame.map(([px,py])=>[px+1,py+1.7]));
  polygon(ctx,bronze.face,frame);
  outline(ctx,frame,bronze.edge,1.15);
  polygon(ctx,'#244548',beveled(x,y,half-3.4,7.2,2.2));
  outline(ctx,beveled(x,y,half-2.2,8.2,2.5),bronze.trim,.8);
  for(const side of [-1,1]) diamond(ctx,x+side*(half-7.5),y,2.2,2.7,jade.light);
  ctx.fillStyle='#fff0c5';
  ctx.fillText(name,x,y+3.9);
}

function portalBrackets(ctx,project) {
  for(const side of [-1,1]) {
    const point=(x,z)=>project(x*side,12,z);
    const shape=[[92,120],[50,120],[55,114],[61,112],[64,107],[72,105],
      [75,99],[85,98],[88,103],[92,106]].map(([x,z])=>point(x,z));
    polygon(ctx,wood.edge,shape);
    polygon(ctx,wood.face,[[88,117],[56,117],[63,113],[66,109],[73,107],
      [77,101],[85,101],[88,105]].map(([x,z])=>point(x,z)));
    outline(ctx,[[56,116],[64,112],[66,108],[74,106],[78,101],[85,101]]
      .map(([x,z])=>point(x,z)),bronze.light,1,false);
    const [x,y]=point(79,109);
    diamond(ctx,x,y,3.7,3,bronze.dark);
    diamond(ctx,x,y-1,2.15,1.8,jade.trim);
  }
}

export function greatGateSprite(item,texture) {
  const w=item.width,h=264,anchor=8,density=3;
  const base=canvas(w*density,h*density),upper=canvas(w*density,h*density),image=canvas(w*density,h*density);
  const foundation=base.getContext('2d'),roof=upper.getContext('2d');
  for(const ctx of [foundation,roof]) ctx.setTransform(density,0,0,density,w*density/2,(h-anchor)*density);
  const project=(x,d,z)=>[x,d*depthScale-z*heightScale];
  for(const post of greatGatePosts.toSorted((a,b)=>a.front-b.front)) for(const side of [-1,1]) {
    gateColumn(foundation,project,post,side*post.offset);
  }
  const tile=dimensions=>drawProjectedRoof(roof,project,texture,dimensions,roofMaterial);
  for(const side of [-1,1]) {
    const cx=side*125,left=cx-52,right=cx+52;
    lintel(roof,project,{left:left+6,right:right-6,back:-86,front:-5,z:72,posts:[cx-38,cx+38]});
    tile({left,right,front:18,back:-101,eave:83,rise:19,hip:30});
    lantern(roof,project,side*133,3,62,.70);
  }
  lintel(roof,project,{left:-113,right:113,back:-111,front:-3,z:114,posts:[-86,-59,59,86]});
  portalBrackets(roof,project);
  for(const side of [-1,1]) {
    const [x,y]=project(side*59,0,100);
    cloudRelief(roof,x,y+1,14,7,bronze.trim);
    diamond(roof,x,y-3,2.6,3.5,jade.light);
    lantern(roof,project,side*69,9,94,.92);
  }
  tile({left:-131,right:131,front:26,back:-132,eave:127,rise:34,hip:48});
  const upperDepth=-34;
  slab(roof,project,-81,81,-110,upperDepth,151,156,marble,2.4);
  frontRect(roof,project,-74,74,upperDepth,155,187,wood.dark);
  for(const x of [-53,-28,28,53]) lattice(roof,project,x,upperDepth+.4,159,8,17,wood);
  const [badgeX,badgeY]=project(0,upperDepth+1,169);
  ellipse(roof,wood.edge,badgeX,badgeY,13,9);
  ellipse(roof,bronze.light,badgeX,badgeY,11.5,7.7);
  ellipse(roof,jade.dark,badgeX,badgeY,9.7,6.4);
  cloudRelief(roof,badgeX,badgeY+2,7.5,5,jade.trim);
  diamond(roof,badgeX,badgeY-1,2.1,3.5,bronze.trim);
  lintel(roof,project,{left:-81,right:81,back:-119,front:upperDepth,z:186,posts:[-70,-42,-14,14,42,70]});
  const ridge=tile({left:-94,right:94,front:-16,back:-132,eave:196,rise:24,hip:37});
  crest(roof,...ridge);
  for(const x of [-31,31]) {
    outline(roof,[project(x,8,127),project(x,8,114)],bronze.edge,3,false);
    outline(roof,[project(x,9,127),project(x,9,114)],bronze.light,1,false);
  }
  inscription(roof,item.name,...project(0,8,106));
  const composite=image.getContext('2d');
  composite.drawImage(base,0,0);
  composite.drawImage(upper,0,0);
  return {image,w,h,anchor,entranceLayers:{base,upper}};
}

const cutaways=new WeakMap();
export function drawGreatGateRoof(ctx,{x,y,w,h,anchor,entranceLayers:{upper}},hero,opacity) {
  const left=x-w/2,top=y+anchor-h,density=upper.width/w;
  let cutaway=cutaways.get(upper);
  if(!cutaway) {
    cutaway=canvas(upper.width,upper.height);
    cutaways.set(upper,cutaway);
  }
  const layer=cutaway.getContext('2d');
  layer.clearRect(0,0,upper.width,upper.height);
  layer.drawImage(upper,0,0);
  layer.save();
  layer.translate((hero.x-left)*density,(hero.y-top-31-(hero.jumpHeight??0))*density);
  layer.scale(29*density,53*density);
  layer.globalCompositeOperation='destination-out';
  layer.globalAlpha=opacity;
  const fade=layer.createRadialGradient(0,0,.25,0,0,1);
  fade.addColorStop(0,'#000000ee');
  fade.addColorStop(.55,'#000000b9');
  fade.addColorStop(1,'transparent');
  layer.fillStyle=fade;
  layer.fillRect(-1,-1,2,2);
  layer.restore();
  ctx.drawImage(cutaway,left,top,w,h);
}
