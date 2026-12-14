import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline} from './inlay-art.js';
import {canGrowWildPlant} from './planting-layout.js';

// The wind bends the crowns away from the two approaches. Keep the bases on
// solid ground and the low ferns in the lee of a rock or root.
export const sealPlanting=[
  [2515,1264,'pine',0.77,-1],
  [2480,1386,'maple',0.91,-1],
  [2520,1437,'mist',0.53,1],
  [2556,1548,'pine',0.93,-1],
  [2607,1599,'maple',0.53,-1],
  [2944,1129,'mist',0.49,1],
  [3021,1170,'pine',0.63,1],
  [3148,1180,'maple',0.69,1],
  [3040,1614,'mist',0.72,1],
  [3115,1627,'pine',0.65,1],
  [2528,1310,'fern',0.88],
  [2465,1403,'fern',0.91],
  [2543,1518,'fern',0.91],
  [2571,1557,'fern',0.8],
  [2630,1203,'fern',0.82],
  [2694,1192,'fern',0.86],
  [2906,1110,'fern',0.81],
  [3010,1153,'fern',0.9],
  [3180,1191,'fern',0.96],
  [3030,1577,'fern',0.91],
  [3076,1615,'fern',0.68],
  [3156,1591,'fern',0.76]
].map(([x,y,kind,size,lean=1])=>({
  x,y,kind,size,lean,seed:x*97+y*41,type:kind==='fern'?'shrub':'tree',
  footprint:{rx:10*size,ry:6*size}
}));

const palettes={
  pine:['#152134','#18343e','#224751','#306260','#48837b','#72a792','#b2cdb0'],
  mist:['#202037','#2d2b4a','#414465','#585e84','#787fa8','#a8a9c8','#d1cee0'],
  maple:['#361e32','#512334','#752835','#a43840','#cc5148','#ee795d','#ffc287'],
  fern:['#192439','#233743','#324955','#4b706e','#6f9593','#95b2a7','#c4cbb9']
};
const behind=['#201c2c','#302739','#3b3344','#54485a','#625665'];
const bark=['#201927','#3c2931','#513a3a','#845849','#c18b66'];
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// A limb is a sequence of (x, y, radius) cross sections. Vary the line of
// reflected light through each bend rather than lighting the entire outline.
function limb(g,points,rear=false) {
  const tones=rear?behind:bark;
  const edges=points.map(([x,y,r],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    return [x,y,-dy*r/length,dx*r/length];
  });
  const edge=t=>edges.map(([x,y,dx,dy],i)=>{
    const d=t+(Math.abs(t)<.7?.19*Math.sin(i*1.9):0);
    return [x+dx*d,y+dy*d];
  });
  for(const [a,b,tone] of [[-1,1,0],[-.82,.73,1],[-.78,.13,2],[-.56,-.18,3]]) {
    polygon(g,tones[tone],[...edge(a),...edge(b).reverse()]);
  }
  if(points[0][2]>2.2) {
    const lit=edge(-.64);
    for(let i=0;i<points.length-1;i+=3) line(g,lit.slice(i,i+2),tones[4],.75);
    line(g,edge(.3).slice(1,4),tones[0],.7);
  }
}

function foundation(g,rng) {
  ellipse(g,'#12122572',1,1,23,6);
  for(let j=0;j<9;j++) {
    const x=(rng()-.5)*42,y=rng()*6-5,r=1+rng()*5;
    polygon(g,'#201e31',[[x-r,y],[x-r*.4,y-r],[x+r*.7,y-r*.8],[x+r,y],[x,y+r*.36]]);
    polygon(g,'#494760',[[x-r,y],[x-r*.4,y-r],[x+r*.7,y-r*.8],[x,y-r*.4]]);
    pixel(g,x-r*.48,y-r,r*.72,.9,'#837a89');
  }
  for(const [x,y,z] of [[-15,-4,2.4],[20,-1,2.8],[-22,4,3.3],[14,6,2.6],[-5,7,2]]) {
    limb(g,[[0,-13,z],[x*.24,-7,z*.94],[x*.48,-4,z*.71],[x*.76,y-1,1],[x,y,.2]]);
  }
}

// Dense clumps at the tips of short shoots. Each clump has an irregular dark
// underside, a sun-facing shelf and scattered rim leaves on that shelf.
function foliage(g,rng,kind,x,y,r,rear) {
  const scale=kind==='maple'?.59:.32;
  const tones=palettes[kind],lit=rear?0:1;
  const clusters=[];
  for(let k=-2;k<=2;k++) {
    const spread=1-Math.abs(k)*.19;
    const w=r*(.38+.13*rng())*spread;
    const tx=x+k*r*.355,ty=y-(spread-.65)*r*scale+(rng()-.5)*r*.23;
    clusters.push([tx,ty,w,w*scale*(1.2+rng()*.7)]);
  }
  for(const [tx,ty,w,h] of clusters) {
    const bottom=[[tx-w,ty],[tx-.62*w,ty+.4*h],[tx-.4*w,ty+.36*h],[tx-.07*w,ty+.66*h],
      [tx+.15*w,ty+.43*h],[tx+.57*w,ty+.36*h],[tx+.96*w,ty],[tx+.84*w,ty-.5*h],
      [tx,ty-.67*h],[tx-.77*w,ty-.48*h]];
    polygon(g,tones[0],bottom);
    for(let n=0;n<w*.6;n++) {
      const u=rng()*2-1;
      const px=tx+u*w,py=ty+(1-Math.abs(u))*h*.39;
      pixel(g,px,py,1+rng()*1.5,1+rng()*1.4,tones[0]);
    }
  }
  for(const [tx,ty,w,h] of clusters) {
    const pieces=[];
    for(let n=0;n<12;n++) {
      const t=(n/11)*2-1, z=Math.sqrt(Math.max(0,1-t*t));
      pieces.push([tx+t*w,ty-h*z*(.72+rng()*.44)]);
    }
    polygon(g,tones[1+lit],[...pieces,[tx+.7*w,ty],[tx,ty+.37*h],[tx-w,ty]]);
    polygon(g,tones[2+lit],[...pieces.slice(1,10),[tx+.23*w,ty-.27*h],[tx-.58*w,ty-.05*h]]);
    for(let n=0;n<w*2.1;n++) {
      const [px,py]=pieces[1+Math.floor(rng()*9)];
      const dy=(rng()-.27)*h*1.28;
      const tone=dy<h*.13?(rng()<.21?5:4):dy<h*.49?3:1;
      const len=.8+rng()*(kind==='maple'?1.7:2.7);
      pixel(g,px-1,py+dy,len,1,tones[tone+lit]);
      if(n%3===0) pixel(g,px,py+dy-1,1,1,tones[tone]);
      if(n%5===0) pixel(g,px-1,py+dy+1,2,1,tones[tone-1]);
    }
  }
}

// The outer boughs curl back into the wind. The first element of each row
// attaches the bough to a fork of the trunk, the last sets depth order.
function tree(g,rng,kind) {
  const maple=kind==='maple';
  const bend=maple?.42+rng()*.34:.72+rng()*.42;
  const points=[[0,0,9],[-3,-11,6.4],[2,-23,5.1],[1,-31,4.7],[11,-43,4.2],
    [14,-54,3.7],[10,-63,3],[12,-74,2.5],[23,-81,2],[25,-91,1.6],
    [23,-100,1.1],[31,-109,.7],[37,-112,.2]];
  const trunk=points.map(([x,y,r])=>[x*bend+rng()*3-1.5,y,r]);
  const limbs=maple?
    [[2,-36,-47,19,0],[3,42,-51,21,1],[4,-20,-76,23,1],[5,53,-79,20,0],
      [6,16,-66,16,1],[7,-8,-93,17,0],[8,37,-99,19,1],[9,15,-108,18,0]]:
    [[3,-26,-35,17,1],[4,52,-51,20,0],[5,27,-43,13,1],[5,-17,-56,19,0],
      [6,-30,-68,13,1],[7,46,-76,20,1],[8,-4,-88,18,0],[9,46,-98,15,0],
      [10,14,-101,13,1]];
  const crowns=[];
  function bough([fork,tx,ty,r,front]) {
    const [x,y,width]=trunk[fork];
    const bx=tx+(rng()-.5)*12,by=ty+(rng()-.5)*8;
    const dx=bx-x,dy=by-y;
    const elbowY=y+dy*.64+(maple?-2:7);
    const ax=x+dx*.61;
    const base=width*(fork>7?.62:.71);
    limb(g,[[x,y,base],[x+dx*.31,y+dy*.27,base*.81],
      [ax,elbowY,base*.55],[x+dx*.89,by+6,1],[bx,by,.35]],!front);
    const side=Math.sign(dx);
    limb(g,[[ax,elbowY,base*.52],[ax+2*side,by-1,1],[ax+7*side,by-8,.3]],!front);
    limb(g,[[x+dx*.89,by+6,.84],[bx+4*side,by+4,.5],[bx+10*side,by,.18]],true);
    crowns.push([ax+7*side,by-7,r*.69,!front],[bx,by,r,!front]);
  }
  foundation(g,rng);
  for(const row of limbs) if(!row[4]) bough(row);
  limb(g,trunk);
  for(const row of limbs) if(row[4]) bough(row);
  crowns.push([trunk.at(-1)[0],-112,16,false]);
  for(const [x,y,r,rear] of crowns) foliage(g,rng,kind,x,y,r,rear);
  for(let j=0;j<26;j++) {
    const t=rng()*2-1;
    pixel(g,t*16,5-rng()*4,1+rng()*2,1,rng()<.65?'#395051':'#747d70');
  }
}

function fern(g,rng) {
  ellipse(g,'#17172a81',0,0,13,4);
  for(let n=0;n<9;n++) {
    const side=n%2===0?-1:1;
    const width=side*(4+rng()*11),h=3+rng()*7;
    const points=[];
    for(let i=0;i<=7;i++) {
      const t=i/7;
      points.push([width*t,-h*Math.sin(t*2.34)]);
    }
    line(g,points,'#192639',2);
    line(g,points,'#608681',.8);
    for(let k=1;k<7;k++) {
      const [x,y]=points[k];
      pixel(g,x-2.2,y,4,1.6,palettes.fern[k>4?4:2]);
      pixel(g,x+side-1,y-1,2,1,palettes.fern[k>4?6:3]);
    }
  }
}

const cache=new Map();
function model(site) {
  const {kind,x,y,size,seed,lean}=site;
  const shrub=kind==='fern';
  const width=shrub?38:174,height=shrub?22:144,anchor=shrub?5:11;
  const image=canvas(width*2,height*2),g=image.getContext('2d');
  g.setTransform(2*lean,0,0,2,width,2*(height-anchor));
  if(shrub) fern(g,randomFrom(seed));
  else tree(g,randomFrom(seed),kind);
  return {type:site.type,x,y,size,kind,image,age:size<.6?'young':'mature',
    w:width*size,h:height*size,anchor:anchor*size,footprint:site.footprint};
}

export function sealGroves(land) {
  const objects=[];
  for(const site of sealPlanting) {
    if(!canGrowWildPlant(land,site.x,site.y,14)) continue;
    if(!cache.has(site)) cache.set(site,model(site));
    objects.push({...cache.get(site)});
  }
  return objects;
}
