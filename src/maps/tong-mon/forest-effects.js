import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {ascentY} from './ascent-layout.js';
import {graphics} from '../../engine/graphics.js';
import {drawHuyetFoundation,drawHuyetRearQi} from './huyet-phong.js';
import {islandWaterAt} from './island-layout.js';
import {drawGroveRearQi} from './sacred-tree-qi.js';
import {moonWaterAt} from './moon-layout.js';
import {arc,diamond,outline,sealInlay,TAU,wash} from './inlay-art.js';

const driftingGroves=[
  [1514,ascentY(1941),85,53,'#bbd395',14],[1858,ascentY(1943),94,61,'#e0ca86',16],
  [1570,ascentY(1628),96,83,'#9ccdae',17],[1935,647,180,52,'#c0def0',18],
  [517,795,105,79,'#ace8cd',24],[1066,692,105,77,'#9fe4c9',24],
  [428,1535,106,86,'#eff2ae',22],[984,1666,135,98,'#f9db9c',23],
  [3653,526,139,104,'#e8bdf2',27],[3102,561,102,120,'#c6adea',20],
  [2640,1315,96,100,'#ee91a9',22],[3068,1556,124,78,'#ffc8a3',24],
  [2444,745,92,64,'#ceeafa',21]
];

function clipGround(ctx,land,x,y,rx,ry,waterAt) {
  ctx.beginPath();
  for(let py=Math.floor(y-ry);py<y+ry;py+=2) {
    let start;
    for(let px=Math.floor(x-rx);px<=x+rx+2;px+=2) {
      if(px<x+rx && land.marginAt(px+1,py+1)>4 && !waterAt?.(px+1,py+1)) start??=px;
      else if(start!==undefined) {
        ctx.rect(start,py,px-start,2);
        start=undefined;
      }
    }
  }
  ctx.clip();
}

function drawRootInlay(ctx,x,y,rx,ry,shade,middle,light,seed,nearHerbPond) {
  const reach=nearHerbPond?1.48:2.25;
  wash(ctx,x,y,rx*reach,ry*reach,shade+(nearHerbPond?'60':'ba'));
  ellipse(ctx,'#18282e80',x+2,y+2,rx,ry+2);
  sealInlay(ctx,x,y,rx,ry,['#24373570',shade,middle,light],10);
  arc(ctx,x,y,rx-5,ry-4,0,TAU,'#162f37a6',2.6);
  const random=randomFrom(seed+4681);
  for(let i=0;i<28;i++) {
    const a=random()*TAU,r=.55+random()*.66,px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    if(i%4===0) diamond(ctx,px,py,2.5,1.5,light);
    else pixel(ctx,px,py,2+random()*2,1,i%2?middle:shade);
  }
  for(let i=0;i<9;i++) {
    const a=i*TAU/9+.12,dx=Math.cos(a),dy=Math.sin(a);
    const root=[[x+dx*8,y+dy*6],[x+dx*rx*.49-4*dy,y+dy*ry*.51],
      [x+dx*rx*.69+5*dy,y+dy*ry*.83+3*dx],[x+dx*rx*.98,y+dy*ry*.84]];
    outline(ctx,root,'#203334a0',3.5,false);
    outline(ctx,root,middle+'b5',1,false);
    pixel(ctx,root[2][0]-1,root[2][1]-1,2,2,light);
  }
}

function groundStamp(land,tree) {
  const {x,y,planter:{rx,ry,dy},aura:[shade,middle,light],seed}=tree;
  const span=tree.huyetPhong?194:142,depth=tree.huyetPhong?84:74;
  const left=Math.floor(x-span),top=Math.floor(y-depth);
  const image=canvas(span*2,depth+(tree.huyetPhong?84:66)),ctx=image.getContext('2d');
  const nearHerbPond=tree.id==='van-diep';
  const waterAt=nearHerbPond?(px,py)=>islandWaterAt(px,py,8):tree.id==='ngan-nguyet'?moonWaterAt:undefined;
  ctx.translate(-left,-top);
  ctx.save();
  clipGround(ctx,land,x,y,span-7,depth-9,waterAt);
  if(tree.huyetPhong) drawHuyetFoundation(ctx,x,y+dy,rx,ry);
  else drawRootInlay(ctx,x,y+dy,rx,ry,shade,middle,light,seed,nearHerbPond);
  ctx.restore();
  return {image,left,top};
}

function crownHalo(tree) {
  const image=canvas(300,258),ctx=image.getContext('2d');
  const [shade,middle,light]=tree.aura;
  wash(ctx,150,115,132,110,shade+'6b');
  wash(ctx,154,98,92,84,middle+'59');
  wash(ctx,134,83,50,49,light+'35');
  wash(ctx,171,198,99,29,shade+'60');
  for(const [x,y,rx,ry] of [[84,146,16,64],[208,124,22,79],[173,153,12,75],[109,92,17,64]]) {
    wash(ctx,x,y,rx,ry,middle+'44');
    wash(ctx,x,y,rx*.27,ry*.75,light+'4c');
  }
  return image;
}

function driftingParticles(ctx,x,y,rx,ry,color,count,time) {
  ctx.save();
  for(let i=0;i<count;i++) {
    const phase=i*2.399, spread=Math.sqrt((i+.5)/count);
    const t=(time*.14+i*.37)%1;
    const px=x+Math.cos(phase)*rx*spread+(t-.5)*37+Math.sin(time*.8+phase)*4;
    const py=y+Math.sin(phase)*ry*spread+t*29;
    ctx.globalAlpha=.65*Math.sin(t*Math.PI);
    pixel(ctx,px,py,i%5===0?3:2,1,color);
    if(i%5===0) pixel(ctx,px+1,py-1,1,3,color+'af');
  }
  ctx.restore();
}

function drawSacredQi(ctx,tree,time) {
  const {x,y,h,radius,planter:{rx,ry},flow,aura:[shade,middle,light]}=tree;
  ctx.save();
  const turn=flow==='embers'?-time*.39:time*.37;
  for(let i=0;i<3;i++) {
    const a=turn+i*TAU/3;
    arc(ctx,x,y-1,rx-1,ry-1,a,a+.56,middle+'c9',2);
    arc(ctx,x,y-1,rx+4,ry+3,a+.1,a+.72,light+'75');
  }
  const pulse=(time*.42+tree.seed*.041)%1;
  for(let j=0;j<4;j++) {
    const phase=(pulse+j*.25)%1,angle=j*TAU/4+turn*.5;
    const r=rx*(.7+phase*.33),u=ry*(.7+phase*.31);
    const px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*u;
    const fade=Math.sin(phase*Math.PI);
    ctx.globalAlpha=fade*.65;
    diamond(ctx,px,py-5-phase*32,4,6,middle);
    diamond(ctx,px,py-5-phase*32,1.5,3,light);
    detailLine(ctx,px,py-1-phase*32,px,py+4-phase*32,light+'ab');
  }
  ctx.globalAlpha=1;
  // Four visual rhythms: rising ribbons, spreading pollen, falling light and circling embers.
  for(let band=0;band<3;band++) {
    const ribbon=[];
    for(let i=0;i<=32;i++) {
      const t=i/32, angle=TAU*(t+band/3)+turn;
      const spread=radius*(.38+.45*Math.sin(t*Math.PI*.78));
      const px=x+Math.sin(angle)*spread;
      const py=y-5-t*h*.79+Math.cos(angle)*10;
      ribbon.push([px,py]);
    }
    outline(ctx,ribbon,shade+'70',4,false);
    outline(ctx,ribbon,middle+'84',1.5,false);
    const cursor=Math.floor((time*.56+band*.31)%1*28);
    outline(ctx,ribbon.slice(cursor,cursor+5),light+'ca',1.4,false);
  }
  const falling=flow==='rain', spreading=flow==='pollen';
  for(let i=0;i<64;i++) {
    const a=i*2.399;
    const t=(time*(.22+(i%5)*.018)+i*.618)%1;
    const direction=falling?1-t:t;
    const height=(.25+((i*7)%29)*.019)*h;
    const r=radius*(spreading?.22+t*.68:.38+.35*Math.sin(t*Math.PI));
    const px=x+Math.cos(a+turn*(i%2?1.5:.6)+t)*r+Math.sin(time*.7+a)*4;
    const py=y-4-direction*height+Math.sin(a+time*.8)*13;
    ctx.globalAlpha=(.48+.42*(i%6===0))*Math.sin(t*Math.PI);
    if(i%11===0) diamond(ctx,px,py,3,3,light);
    else pixel(ctx,px,py,i%4===0?3:2,1,i%3===0?light:middle);
    if(falling && i%5===0) pixel(ctx,px,py-4,1,5,middle+'95');
    if(flow==='embers' && i%7===0) detailLine(ctx,px-4,py+2,px,py,light+'9f');
  }
  ctx.restore();
}

function inView(x,y,rx,top,bottom,view) {
  return x+rx>view.x && x-rx<view.x+view.w && y+bottom>view.y && y-top<view.y+view.h;
}

export function createForestEffects(land,trees) {
  const groves=trees.filter(tree=>tree.aura).map(tree=>({tree,ground:null,halo:null}));
  return function draw(ctx,x,y,w,h,time,reduced) {
    const view={x,y,w,h};
    for(const grove of groves) {
      const {tree}=grove;
      const reach=tree.drawCanopyBody?Math.max(-tree.spriteLeft,tree.w+tree.spriteLeft)+85:153;
      if(!inView(tree.x,tree.y,reach,tree.h+(tree.huyetPhong?92:40),82,view)) continue;
      grove.ground??=groundStamp(land,tree);
      if(!tree.drawCanopyBody && tree.id!=='van-diep') {
        grove.halo??=crownHalo(tree);
        ctx.drawImage(grove.halo,tree.x-150,tree.y-tree.h-26);
      }
      ctx.drawImage(grove.ground.image,grove.ground.left,grove.ground.top);
      if(reduced || !graphics.treeAura) continue;
      if(tree.huyetPhong) drawHuyetRearQi(ctx,tree,time);
      else if(tree.drawCanopyBody || tree.id==='van-diep') drawGroveRearQi(ctx,tree,time);
      else drawSacredQi(ctx,tree,time);
    }
    if(reduced) return;
    for(const [x,y,rx,ry,color,count] of driftingGroves) {
      if(inView(x,y,rx+24,ry,ry+33,view)) driftingParticles(ctx,x,y,rx,ry,color,count,time);
    }
  };
}
