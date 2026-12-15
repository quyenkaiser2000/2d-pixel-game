import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {arc,diamond,outline,path,wash} from './inlay-art.js';
import {paintTextureSample} from './architecture-materials.js';

const glaze=[
  {bands:['#4a7478','#3a666d','#315861','#294b55','#27434c','#233e48'],texture:.50},
  {bands:['#4e7677','#406769','#355c63','#315359','#294a53','#2b4950'],texture:.63},
  {bands:['#385c69','#355563','#2d4b5b','#2e4a55','#284653','#25424e'],texture:.56},
  {bands:['#34595f','#387079','#3a7880','#376d77','#335c68','#2c535d'],texture:.83}
];
const swordRoofMaterial={glaze,tileSample:[.409,.206,.048,.072],highlights:'#b6efd693',
  caps:['#163040','#e6d69c','#86ada7'],gilt:'#e2b574'};
const crestSample=[.449,.020,.104,.238];
const mix=(a,b,t)=>a+(b-a)*t;

// Two affine triangles keep the painted glaze attached to each curved roof patch.
function glazeTriangle(ctx,image,sample,a,b,c,reversed) {
  ctx.save();
  path(ctx,[a,b,c]);
  ctx.clip();
  ctx.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);
  if(reversed) ctx.transform(-1,0,0,-1,1,1);
  paintTextureSample(ctx,image,sample,0,0,1,1);
  ctx.restore();
}

function tileFace(ctx,texture,surface,palette,length,run,material) {
  const across=Math.max(2,Math.round(length/28)), courses=Math.max(2,Math.round(run/24));
  ctx.save();
  ctx.globalAlpha*=palette.texture;
  if(texture) for(let j=0;j<courses;j++) for(let i=0;i<across;i++) {
    const a=surface(i/across,j/courses), b=surface((i+1)/across,j/courses);
    const c=surface(i/across,(j+1)/courses), d=surface((i+1)/across,(j+1)/courses);
    glazeTriangle(ctx,texture,material.tileSample,a,b,c,false);
    glazeTriangle(ctx,texture,material.tileSample,d,c,b,true);
  }
  ctx.restore();

  // Fine joints and lifted noses provide scale without flattening the curved faces.
  const tiles=texture ? across*8 : Math.max(8,Math.round(length/4.3));
  const rows=Math.max(4,Math.round(run/8));
  if(!texture) for(let i=1;i<tiles;i++) {
    const u=i/tiles;
    const groove=Array.from({length:8},(_,j)=>surface(u,j/7));
    outline(ctx,groove,'#193d4c90',.68,false);
  }
  for(let j=1;j<rows;j++) {
    const v=j/rows;
    for(let i=0;i<tiles;i++) {
      const u0=(i+.09)/tiles, u1=(i+.84)/tiles;
      outline(ctx,[surface(u0,v),surface((u0+u1)/2,v-.008),surface(u1,v)],
        texture?'#102e3c52':'#102e3c78',.64,false);
      if((i+j*2)%4===1) {
        outline(ctx,[surface((i+.23)/tiles,v+.012),surface((i+.58)/tiles,v+.012)],
          material.highlights,.62,false);
      }
    }
  }
  return tiles;
}

function carvedEave(ctx,surface,near,tiles,[capEdge,capLight,capShade],gilt) {
  const rail=Array.from({length:25},(_,i)=>surface(i/24,1));
  const lowered=n=>rail.map(([x,y])=>[x,y+n]);
  const depth=near?4.65:2.7;
  polygon(ctx,'#223a40',[...rail,...lowered(depth).reverse()]);
  polygon(ctx,near?'#7c6851':'#625747',[...lowered(1),...lowered(depth-1).reverse()]);
  outline(ctx,lowered(depth),'#203439',1.15,false);
  outline(ctx,lowered(.8),near?(gilt??'#c6a775'):'#a18764',near?1.35:1,false);
  outline(ctx,lowered(2.25),near?'#ac8a61':'#877253',.7,false);
  if(!near) return;
  for(let i=0;i<tiles;i++) {
    const [x,y]=surface((i+.50)/tiles,1), width=Math.abs(surface((i+1)/tiles,1)[0]-surface(i/tiles,1)[0]);
    const radius=Math.min(1.65,width*.36);
    ellipse(ctx,capEdge,x,y+.1,radius,1.18);
    ellipse(ctx,i%4===0?capLight:capShade,x-.16,y-.1,radius*.71,.72);
    if(i%2===0) pixel(ctx,x,y+2,1,1,'#dfbb83');
  }
  for(let i=2;i<tiles-2;i+=4) {
    const [x,y]=surface(i/tiles,1);
    polygon(ctx,'#967650',[[x-1.35,y+2.9],[x,y+2.1],[x+1.35,y+2.9],[x,y+3.95]]);
    pixel(ctx,x,y+2.7,1,1,'#d3aa70');
  }
}

function joinedRoofTip(ctx,root,sign,near) {
  const [x,y]=root.at(-1);
  // Follow the trim through the corner into the curl, including its inner turn.
  const stem=[...root,[x+sign*1.1,y-2.6],[x+sign*1.35,y-5],[x-sign*.2,y-7.6],
    [x-sign*2.6,y-8.1],[x-sign*4,y-6.7],[x-sign*3.4,y-5.3]];
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  outline(ctx,stem,'#263a3f',4.4,false);
  outline(ctx,stem,near?'#ba9765':'#9d835e',2.85,false);
  outline(ctx,stem,near?'#e0c28b':'#c7ac7f',1.05,false);
  ctx.restore();
}

function giltCourses(ctx,surface,length) {
  // The cap bands follow the raised tile noses, including both upturned corners.
  const row=t=>Array.from({length:49},(_,i)=>surface(i/48,t));
  polygon(ctx,'#101e33a6',[...row(.925),...row(.974).reverse()]);
  outline(ctx,row(.925),'#cca56e',.95,false);
  outline(ctx,row(.974),'#ffe6a6',.8,false);
  const count=2*Math.max(1,Math.round(length/23));
  for(let i=1;i<count;i++) {
    const [x,y]=surface(i/count,.953);
    diamond(ctx,x,y,i%2?1.1:1.7,1.15,i%2?'#d9b779':'#8ce8cc');
  }
  if(length<160) return;
  for(const u of [.16,.84]) {
    const spine=Array.from({length:17},(_,i)=>surface(u,i/17));
    outline(ctx,spine,'#183240',3.7,false);
    outline(ctx,spine,'#b78d56',1.55,false);
    outline(ctx,spine.map(([x,y])=>[x-.32,y]),'#ffe098',.75,false);
  }
}

export function drawProjectedRoof(ctx,project,texture,{left,right,front,back,eave,rise,hip,backInset=0},material=swordRoofMaterial) {
  const center=(front+back)/2, ridge=eave+rise, a=left+hip,b=right-hip;
  const farLeft=left+backInset,farRight=right-backInset;
  const faces=[
    {edge:[farLeft,back,farRight,back],peak:[a,center,b,center]},
    {edge:[farLeft,back,left,front],peak:[a,center,a,center]},
    {edge:[farRight,back,right,front],peak:[b,center,b,center]},
    {edge:[left,front,right,front],peak:[a,center,b,center]}
  ];
  const hips=[], eaveTips=[];
  for(const [index,{edge,peak}] of faces.entries()) {
    const palette=material.glaze[index];
    const surface=(u,v)=>{
      const bow=Math.sin(Math.PI*u)**2;
      const x=mix(mix(peak[0],peak[2],u),mix(edge[0],edge[2],u)+
        (index===1?7:index===2?-7:0)*bow,v);
      const d=mix(mix(peak[1],peak[3],u),mix(edge[1],edge[3],u)+(index===0?5:index===3?3:0)*bow,v);
      const curl=(8*Math.abs(2*u-1)**6-2*bow)*v**7;
      return project(x,d,eave+rise*(1-v)**1.31+curl);
    };
    for(const [i,color] of palette.bands.entries()) {
      const strips=palette.bands.length;
      const row=(v)=>Array.from({length:13},(_,j)=>surface(j/12,v));
      polygon(ctx,color,[...row(i/strips),...row((i+1)/strips).reverse()]);
    }
    const length=Math.hypot(edge[2]-edge[0],edge[3]-edge[1]);
    const run=Math.hypot((back-front)/2,rise);
    const tiles=tileFace(ctx,texture,surface,palette,length,run,material);
    if(material===swordRoofMaterial && index===3) giltCourses(ctx,surface,length);
    carvedEave(ctx,surface,index===3,tiles,material.caps,material.gilt);
    if(index===0 || index===3) for(const u of [0,1]) {
      const near=index===3;
      hips.push({line:Array.from({length:12},(_,j)=>surface(u,j/11)),near});
      const sign=u===0?-1:1, reach=Math.min(.16,8/length);
      const root=Array.from({length:5},(_,i)=>{
        const [x,y]=surface(u-sign*reach*(1-i/4),1);
        return [x,y+.8];
      });
      eaveTips.push({root,sign,near});
    }
  }
  for(const {line,near} of hips) {
    outline(ctx,line,'#233d43',near?4:2.8,false);
    outline(ctx,line,'#9c805c',near?2.1:1.45,false);
    outline(ctx,line.map(([x,y])=>[x-.4,y-.5]),'#d2b887',near?1:.65,false);
  }
  const start=project(a,center,ridge),end=project(b,center,ridge);
  outline(ctx,[start,end],'#293a3c',5.2,false);
  outline(ctx,[start,end],'#9b845f',3.7,false);
  outline(ctx,[[start[0],start[1]-1.15],[end[0],end[1]-1.15]],'#dac194',1.2,false);
  for(let x=start[0]+5;x<end[0]-3;x+=6) pixel(ctx,x,start[1]+.4,2,1,'#66786b');
  for(const {root,sign,near} of eaveTips) joinedRoofTip(ctx,root,sign,near);
  const reach=Math.min(5,(end[0]-start[0])/2);
  joinedRoofTip(ctx,[[start[0]+reach,start[1]],start],-1,true);
  joinedRoofTip(ctx,[[end[0]-reach,end[1]],end],1,true);
  return project((a+b)/2,center,ridge);
}

export function drawSwordCrest(ctx,texture,x,y,size) {
  if(!texture) {
    ellipse(ctx,'#3f7169',x,y-size*.38,size*.53,size*.54);
    outline(ctx,[[x,y-size-7],[x,y+size*.3]],'#d2bc83',2,false);
    return;
  }
  // The source is trimmed to the carved jade and brass, excluding the old roof image.
  const crest=[[.50,0],[.59,.16],[.58,.25],[.64,.32],[.75,.39],[.84,.54],[1,.67],[1,.76],
    [.82,.74],[.69,.86],[.50,.96],[.31,.86],[.18,.74],[0,.76],[0,.67],[.16,.54],[.25,.39],
    [.36,.32],[.42,.25],[.41,.16]];
  const w=size*3.1,h=size*3.14, left=x-w/2,top=y-h*.65;
  ctx.save();
  path(ctx,crest.map(([u,v])=>[left+u*w,top+v*h]));
  ctx.clip();
  paintTextureSample(ctx,texture,crestSample,left,top,w,h);
  ctx.restore();
  ctx.save();
  ctx.translate(x,y-size*.36);
  ctx.scale(size/16,size/16);
  wash(ctx,0,-4,24,32,'#8df9e9ac');
  for(const [r,color,width] of [[15,'#1a3543',3.8],[15,'#cfaa69',2],[14,'#ffefa6',.8]])
    arc(ctx,0,0,r,r,Math.PI*.65,Math.PI*2.35,color,width);
  for(const side of [-1,1]) {
    const line=[[5,8],[12,5],[18,-1],[26,-3],[30,-9],[28,-12],[25,-11],[26,-9]]
      .map(([u,v])=>[u*side,v]);
    outline(ctx,line,'#183440',4,false);
    outline(ctx,line,'#c99860',2.4,false);
    outline(ctx,line.map(([u,v])=>[u,v-.55]),'#ffe6a7',.9,false);
    diamond(ctx,side*15,0,2.8,4,'#d3ad71');
    diamond(ctx,side*15,0,1.4,2.6,'#84eddf');
  }
  for(const [rx,ry,color] of [[7,29,'#132e3e'],[6,26,'#e4bd73'],[4.5,21,'#225661'],[3.6,17,'#7ff9df']])
    diamond(ctx,0,-3,rx,ry,color);
  polygon(ctx,'#fff9d9',[[0,-19],[-3,-3],[0,11]]);
  ctx.restore();
}
