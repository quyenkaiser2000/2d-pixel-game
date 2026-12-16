import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {diamond,outline,path,wash} from './inlay-art.js';
import {paintTextureSample} from './architecture-materials.js';

import {swordPalette} from './van-kiem-palette.js';

const {ink,lapis,ice,gold,ivory}=swordPalette;
const glaze=[
  {bands:['#394978','#333e64','#2a345a','#222f4a','#21283e','#18263f'],texture:.12},
  {bands:['#5675ac','#486094','#3c5582','#325079','#2c426d','#253458'],texture:.19},
  {bands:['#2c4675','#243864','#1d3158','#182a50','#122644','#0b1a35'],texture:.14},
  {bands:['#213663','#304a83','#3960a3','#355b91','#243d75','#172955'],texture:.18}
];
const swordRoofMaterial={glaze,tileSample:[.409,.206,.048,.072],highlights:'#a6ddffaa',
  caps:['#101732','#ffe9ab','#83b7e6'],gilt:'#ffcd79'};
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
  const silkBlue=material===swordRoofMaterial;
  const foreshortened=silkBlue && palette!==glaze[3];
  const tiles=silkBlue?Math.max(8,Math.round(length/(foreshortened?6:3.8))):
    texture ? across*8 : Math.max(8,Math.round(length/4.3));
  const rows=Math.max(4,Math.round(run/8));
  if(!texture || silkBlue || material.groove) for(let i=1;i<tiles;i++) {
    const u=i/tiles;
    const groove=Array.from({length:8},(_,j)=>surface(u,j/7));
    if(material===swordRoofMaterial) {
      outline(ctx,groove,foreshortened?'#09133362':'#09133399',1.45,false);
      outline(ctx,groove.map(([x,y])=>[x-.8,y]),foreshortened?'#93cbff40':'#93cbff80',.85,false);
    } else {
      outline(ctx,groove,material.groove ?? '#193d4c90',material.groove ? .9 : .68,false);
      if(material.glazeRim)
        outline(ctx,groove.map(([x,y])=>[x-.64,y]),material.glazeRim,.55,false);
    }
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

// The outermost tip grows out of the last tile course. Keep its heel
// on the curved eave, so the polished edge and the dark return stay joined.
function flyingTip(g,root,side,near,major) {
  const [x,y]=root.at(-1);
  const size=major?(near?1:.68):.55;
  g.save();
  g.translate(x,y);
  g.scale(side*size,size);
  g.lineJoin='round';
  const wing=[[-22,10],[-13,4],[-10,-1],[-10,-8],[-7,-5],[-5,-2],
    [0,-4],[6,-10],[8,-17],[9,-10],[8,-5],[5,0],[0,4],[-8,8]];
  polygon(g,'#101b37',wing);
  outline(g,wing,ink,3.7);
  outline(g,wing,gold,1.9);
  polygon(g,'#cf8436',[[-21,10],[-7,4],[3,-2],[8,-12],[6,-2],[-2,4],[-9,7]]);
  outline(g,[[-19,9],[-9,5],[1,-1],[6,-8],[8,-15]],ivory,1.2,false);
  diamond(g,-4,1,2.7,4.1,ink);
  diamond(g,-4,1,1.6,2.5,ice);
  if(major && near) {
    // The bronze tongue and the pendant sit below the underside of the bracket.
    outline(g,[[-3,5],[-3,14]],ink,2.6,false);
    outline(g,[[-3,5],[-3,14]],gold,1,false);
    diamond(g,-3,15,3,5,ink);
    diamond(g,-3,15,2,4,gold);
    diamond(g,-3,15,1.2,2.8,ice);
    wash(g,-3,18,8,10,'#64bcff94');
    diamond(g,-3,22,1.2,4.2,ice);
  }
  g.restore();
}

// A projecting saddle over the central bay. Use points on the front slope
// for both valleys. Its ridge rises out of the tile field and casts a narrow
// shadow on the courses immediately below.
function crownGable(g,surface,length) {
  const eave=surface(.5,1);
  const width=length>260?.185:.205;
  const crest=surface(.5,.18);
  const arch=(u,v)=>{
    const [x,y]=surface(.5+u*width*v,.18+.82*v);
    const camber=(1-Math.abs(u))**1.65;
    return [x,y-11*camber*v-4*(1-v)];
  };
  const edge=(v,h=0)=>Array.from({length:49},(_,i)=>{
    const [x,y]=arch(i/24-1,v);
    return [x,y+h];
  });
  const hem=edge(1);
  const drop=h=>hem.map(([x,y])=>[x,y+h]);
  polygon(g,'#06132b90',[...hem,...drop(14).reverse()]);
  polygon(g,'#162342',[...hem,...drop(10).reverse()]);
  for(const sign of [-1,1]) {
    const side=Array.from({length:15},(_,i)=>arch(sign,i/14));
    outline(g,side,'#091634a1',6,false);
    outline(g,side,'#c38544',2.4,false);
    outline(g,side,'#ffdb91',1,false);
    const glaze=g.createLinearGradient(crest[0],crest[1],eave[0]+sign*length*width,eave[1]);
    glaze.addColorStop(0,'#121f47');
    glaze.addColorStop(.45,sign<0?'#3d6aa3':'#253972');
    glaze.addColorStop(.72,'#1f3868');
    glaze.addColorStop(1,'#091737');
    const strip=u=>Array.from({length:11},(_,j)=>arch(sign*u,j/10));
    for(let i=0;i<12;i++) {
      const a=strip(i/12),b=strip((i+1)/12);
      polygon(g,glaze,[...a,...b.reverse()]);
      outline(g,a,'#080e27bb',1.4,false);
      outline(g,a.map(([x,y])=>[x-.74,y]),'#95c5ffd1',.7,false);
    }
  }
  for(const [v,c,w] of [[.54,'#152144',1.3],[.78,'#7d96ba',.7],[.94,ink,3],[.94,gold,1.1]])
    outline(g,edge(v),c,w,false);
  for(const [h,c,w] of [[9,gold,1],[5,'#ab6133',1],[1,ink,5],[1,gold,3],[0,ivory,1.2]])
    outline(g,drop(h),c,w,false);
  for(const i of [4,8,12,16,20,28,32,36,40,44]) {
    const [x,y]=hem[i];
    diamond(g,x,y+5.6,2,1.6,ice);
  }
  outline(g,[[crest[0],crest[1]-4],[eave[0],eave[1]-10]],'#d8a963',2.7,false);
  const [x,y]=eave;
  for(const [r,h,c] of [[8,16,ink],[7,14,gold],[5,11,lapis],[3,8,ice]])
    diamond(g,x,y-5,r,h,c);
  for(const s of [-1,1]) {
    const scroll=[[6,0],[12,3],[19,9],[24,10],[25,7],[23,5],[21,6]]
      .map(([u,v])=>[x+u*s,y-6+v]);
    outline(g,scroll,ink,3.4,false);
    outline(g,scroll,gold,1.5,false);
    outline(g,scroll.slice(1,4),ivory,.65,false);
  }
  polygon(g,ivory,[[x-3,y-5],[x,y-12],[x,y+1]]);
  wash(g,x,y-6,17,22,'#51bbff8e');
}

// The ridge sweeps upwards away from the socket. A pale edge and a
// recessed channel trace the same profile from the centre to the wing.
function crestRail(g,start,end,broad) {
  const x=(start[0]+end[0])*.5,y=start[1],r=(end[0]-start[0])*.5;
  for(const side of [-1,1]) {
    g.save();
    g.translate(x,y);
    g.scale(side,1);
    const rise=broad?11:4;
    const rail=Array.from({length:21},(_,i)=>[r*i/20,-rise*(i/20)**5]);
    const lower=rail.map(([x,y])=>[x,y+6]);
    polygon(g,ink,[...rail,...lower.slice().reverse()]);
    outline(g,lower,'#b5783f',1,false);
    outline(g,rail,ink,4,false);
    outline(g,rail,gold,2.8,false);
    outline(g,rail.map(([x,y])=>[x,y-.8]),ivory,.9,false);
    if(broad) {
      const fang=[[r-18,0],[r-9,-6],[r-8,-15],[r-4,-10],[r+3,-16],[r+6,-22],[r+5,-11],[r,-5],[r-9,-1]];
      polygon(g,lapis,fang);
      outline(g,fang,ink,3);
      outline(g,fang,gold,1.45);
      polygon(g,ice,[[r-5,-6],[r+3,-15],[r+1,-9]]);
    }
    g.restore();
  }
}

function giltCourses(ctx,surface,length) {
  // The cap bands follow the raised tile noses, including both upturned corners.
  const row=t=>Array.from({length:49},(_,i)=>surface(i/48,t));
  for(const t of [.28,.53,.77]) {
    outline(ctx,row(t),'#08132d73',1.1,false);
    outline(ctx,row(t+.018),'#a9cbff52',.65,false);
  }
  polygon(ctx,'#101e33a6',[...row(.925),...row(.974).reverse()]);
  outline(ctx,row(.925),'#cca56e',.95,false);
  outline(ctx,row(.974),'#ffe6a6',.8,false);
  const count=2*Math.max(1,Math.round(length/23));
  for(let i=1;i<count;i++) {
    const [x,y]=surface(i/count,.953);
    diamond(ctx,x,y,i%2?1.1:1.7,1.15,i%2?'#d9b779':ice);
  }
  if(length<160) return;
  for(const u of [.16,.84]) {
    const spine=Array.from({length:17},(_,i)=>surface(u,i/17));
    outline(ctx,spine,'#183240',3.7,false);
    outline(ctx,spine,'#b78d56',1.55,false);
    outline(ctx,spine.map(([x,y])=>[x-.32,y]),'#ffe098',.75,false);
  }
}

// A carved soffit is directly under the last row of tiles. The longer
// corbels land over the columns instead of floating at the hip corners.
function swordSoffit(ctx,surface,length) {
  const edge=Array.from({length:61},(_,i)=>surface(i/60,1));
  const under=h=>edge.map(([x,y])=>[x,y+h]);
  polygon(ctx,'#10142c',[...edge,...under(8).reverse()]);
  outline(ctx,under(6.9),'#b57641',1.1,false);
  outline(ctx,under(8),'#ffe39d',.8,false);
  const n=2*Math.round(length/18);
  for(let i=1;i<n;i++) {
    const [x,y]=surface(i/n,1);
    diamond(ctx,x,y+5.25,2.5,1.35,i%2?'#b67845':'#ffd990');
    if(i%2===0) diamond(ctx,x,y+5.25,1.4,.76,'#3f67a0');
  }
}

export function drawProjectedRoof(ctx,project,texture,{left,right,front,back,eave,rise,hip,backInset=0,gable=0},material=swordRoofMaterial) {
  const center=(front+back)/2, ridge=eave+rise, a=left+hip,b=right-hip;
  const farLeft=left+backInset,farRight=right-backInset;
  const faces=[
    {edge:[farLeft,back,farRight,back],peak:[a,center,b,center]},
    {edge:[farLeft,back,left,front],peak:[a,center,a,center]},
    {edge:[farRight,back,right,front],peak:[b,center,b,center]},
    {edge:[left,front,right,front],peak:[a,center,b,center]}
  ];
  const sword=material===swordRoofMaterial,broad=sword && right-left>160;
  const hips=[], eaveTips=[];
  let frontFace;
  for(const [index,{edge,peak}] of faces.entries()) {
    const palette=material.glaze[index];
    const surface=(u,v)=>{
      const bow=Math.sin(Math.PI*u)**2;
      const x=mix(mix(peak[0],peak[2],u),mix(edge[0],edge[2],u)+
        (index===1?7:index===2?-7:0)*bow,v);
      const d=mix(mix(peak[1],peak[3],u),mix(edge[1],edge[3],u)+(index===0?5:index===3?3:0)*bow,v);
      const curl=sword?((broad?24:16)*Math.abs(2*u-1)**5-3*bow)*v**5:
        ((material.curl ?? 8)*Math.abs(2*u-1)**6-2*bow)*v**7;
      // The central gable lifts whole tile courses, diminishing toward the ridge.
      const lift=index===3 && gable ? gable*bow**5*v*v : 0;
      return project(x,d,eave+rise*(1-v)**1.31+curl+lift);
    };
    for(const [i,color] of palette.bands.entries()) {
      const strips=palette.bands.length;
      const row=(v)=>Array.from({length:13},(_,j)=>surface(j/12,v));
      polygon(ctx,color,[...row(i/strips),...row((i+1)/strips).reverse()]);
    }
    const length=Math.hypot(edge[2]-edge[0],edge[3]-edge[1]);
    const run=Math.hypot((back-front)/2,rise);
    const tiles=tileFace(ctx,texture,surface,palette,length,run,material);
    if(index===3 && (sword || material.frontTrim)) frontFace=surface;
    if(sword && index===3) {
      swordSoffit(ctx,surface,length);
      giltCourses(ctx,surface,length);
    }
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
  if(sword) {
    crestRail(ctx,start,end,broad);
    for(const {root,sign,near} of eaveTips) flyingTip(ctx,root,sign,near,broad);
    if(gable) crownGable(ctx,frontFace,right-left);
    return project((a+b)/2,center,ridge);
  }
  outline(ctx,[start,end],'#293a3c',5.2,false);
  outline(ctx,[start,end],'#9b845f',3.7,false);
  outline(ctx,[[start[0],start[1]-1.15],[end[0],end[1]-1.15]],'#dac194',1.2,false);
  for(let x=start[0]+5;x<end[0]-3;x+=6) pixel(ctx,x,start[1]+.4,2,1,'#66786b');
  for(const {root,sign,near} of eaveTips) joinedRoofTip(ctx,root,sign,near);
  const reach=Math.min(5,(end[0]-start[0])/2);
  joinedRoofTip(ctx,[[start[0]+reach,start[1]],start],-1,true);
  joinedRoofTip(ctx,[[end[0]-reach,end[1]],end],1,true);
  material.frontTrim?.(ctx,frontFace,right-left);
  return project((a+b)/2,center,ridge);
}
