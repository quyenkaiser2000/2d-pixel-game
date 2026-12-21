import {clamp,detailLine,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {bridgeOffset as offset} from './bridges.js';
import {diamond,outline} from './inlay-art.js';
import {drawRetainingEdge,sealStone} from './masonry-art.js';
import {courtRails,courtWalls} from './plaza-layout.js';
import {swordPalette} from './van-kiem-palette.js';

export const connectorFlags=[[181,185,180],[184,192,189],[171,181,183],[174,183,184]];
const deckFlags={
  sword:['#8194b4','#9baac0','#788daa','#90a4bd'],
  ravine:['#758d90','#8fa09a','#6d898d','#8b9b95'],
  jade:['#a3b4a4','#acbcae','#9cae9f','#b8c0a7'],
  cloud:['#aab5ba','#a2b0ba','#b3c0bf','#99a9b4'],
  garden:['#abb9a6','#a8b3a3','#b5bcb0','#a0afb1'],
  moon:['#7c92ab','#92a8bc','#839bb0','#778da4'],
  distant:['#a6a9b8','#b1b3c1','#a3a6bb','#acaeba']
};
const bridgeSurfaces={west:'sword',southwest:'garden','west-loop':'ravine',library:'moon','moon-link':'moon',
  shortcut:'moon',eastern:'distant','east-loop':'distant','thong-thien':'jade'};
const spiritStone={
  sword:[swordPalette.lapis,swordPalette.ice,swordPalette.ivory],
  ravine:['#1c4555','#64cbbd','#eaffd6'],
  jade:['#22635a','#69ceb5','#faffcf'],
  cloud:['#477871','#8fc6b3','#daf5ce'],
  garden:['#657e4a','#c4cc7f','#f2edb5'],
  moon:['#203656','#78cceb','#edf9ff'],
  distant:['#61567c','#ae91c3','#e0c7f0']
};
const masonry=['#5b6a7c','#637485','#657789','#71808d','#54677d','#637788'];
const approachStone={
  meadow:['#a6b0a2','#929f93','#b5bba9'],
  herb:['#aeb396','#9da284','#b8b99d'],
  library:['#aca3b4','#9b92a6','#b8aebc'],
  seal:['#96939e','#858391','#a4a0a9']
};
const apronStone={
  sword:['#869ab8','#a1b2c8','#7c91ad','#71839f'],
  ravine:['#819b98','#95aba0','#759292','#70878a'],
  seal:['#a4aab6','#aaafb9','#9c9eae','#9794a5','#8c879a','#827b8e'],
  library:['#b4afbf','#b8b3c2','#a9a3b5','#a19aaf','#978fa6','#8a8197'],
  meadow:['#a9b5a8','#b5bdab','#a3ad99','#9aa38d','#939d85','#818d7b'],
  herb:['#b9b79e','#c1bea5','#b0ad93','#a7a78e','#9ca084','#8d927b'],
  court:['#b5b9ae','#c3c4b5','#b6baad','#aab0a6'],
  moon:deckFlags.moon,
  skywalk:['#b7bfbc','#bfc7c0','#aeb8b7','#a6b1b0']
};
const apronCourses=[
  {from:-1,to:9,joints:[-9,8],weathering:0},
  {from:10,to:19,joints:[-14,2,16],weathering:0},
  {from:20,to:27,joints:[-6,12],weathering:0},
  {from:28,to:38,joints:[-9,9],weathering:1},
  {from:37,to:47,joints:[-3,13],weathering:1},
  {from:47,to:55,joints:[-12,5],weathering:2},
  {from:57,to:63,joints:[-5,8],weathering:2},
  {from:65,to:70,joints:[1],weathering:3}
];
const courtMasonry=[...courtWalls,...courtRails];
const openSpans=new WeakMap();

function ribbon(ctx,stations,left,right,color,drop=0) {
  polygon(ctx,color,stations.map(point=>offset(point,left,0,drop))
    .concat(stations.slice().reverse().map(point=>offset(point,right,0,drop))));
}

function sample(along,first,last,spacing=6) {
  const count=Math.max(1,Math.ceil((last-first)/spacing));
  return Array.from({length:count+1},(_,i)=>along(first+(last-first)*i/count));
}

function openSpan(bridge,marginAt) {
  let clip=openSpans.get(bridge);
  if(clip) return clip;
  // Below-deck masonry can project behind the near bank. Use the terrain's
  // own land silhouette so those faces end at the lip instead of on its path.
  const {left,right,top,bottom}=bridge.bounds;
  clip=new Path2D();
  for(let y=Math.floor(top);y<bottom;y++) {
    let start;
    for(let x=Math.floor(left);x<=Math.ceil(right);x++) {
      if(x<right && marginAt(x+.5,y+.5)<=0) start ??=x;
      else if(start!==undefined) {
        clip.rect(start,y,x-start,1);
        start=undefined;
      }
    }
  }
  openSpans.set(bridge,clip);
  return clip;
}

function blockwork(ctx,face,seed) {
  const random=randomFrom(seed);
  const xs=face.map(([x])=>x), ys=face.map(([,y])=>y);
  const left=Math.floor(Math.min(...xs)),right=Math.ceil(Math.max(...xs));
  const top=Math.floor(Math.min(...ys)),bottom=Math.ceil(Math.max(...ys));
  polygon(ctx,'#3e5366',face);
  ctx.save();
  ctx.clip();
  for(let y=top,row=0;y<bottom;y+=9,row++) {
    for(let x=left-row%2*9;x<right;) {
      const width=14+Math.floor(random()*13);
      const color=masonry[Math.floor(random()*masonry.length)];
      pixel(ctx,x,y,width-1,8,color);
      pixel(ctx,x,y,width-2,1,'#aeb4b27b');
      pixel(ctx,x+width-3,y+2,1,5,'#3e566562');
      pixel(ctx,x+3+random()*(width-7),y+4,3,1,'#354f644d');
      if(random()<.36) pixel(ctx,x+3,y+6,Math.floor(width/3),1,'#abafad56');
      x+=width;
    }
  }
  ctx.restore();
}

function bridgePier(ctx,point,edge,depth,terminal) {
  const [x,y]=offset(point,edge,0,3);
  const width=terminal?13:10;
  const face=[[x-width,y],[x+width,y],[x+width-3,y+depth-13],[x+width-1,y+depth-10],
    [x+2,y+depth+3],[x-width+1,y+depth-4],[x-width+3,y+depth-12]];
  blockwork(ctx,face,741+Math.round(x*23+y*59));
  polygon(ctx,'#2d425988',[[x+3,y+3],[x+width,y],[x+width-3,y+depth-13],[x+width-1,y+depth-10],
    [x+2,y+depth+3]]);
  polygon(ctx,'#86949d',[[x-width-2,y+1],[x+width+2,y+1],[x+width+1,y+5],[x-width,y+6]]);
  pixel(ctx,x-width-1,y,width*2+3,2,'#bbc4c1');
  pixel(ctx,x-width+3,y+9,3,Math.min(17,depth-11),'#9ba9aa78');
  pixel(ctx,x-width+2,y+21,width*2-4,1,'#384e6271');
}

function archProfile(ctx,arch,seed) {
  const random=randomFrom(seed);
  for(let j=1;j<arch.length;j++) {
    const a=arch[j-1],b=arch[j];
    const shift=([x,y],up)=>[x,y-up];
    polygon(ctx,'#364c60c9',[a,b,shift(b,-4),shift(a,-5)]);
    polygon(ctx,j%3===0?'#98a4a6':'#879ca2',[shift(a,8),shift(b,8),b,a]);
    polygon(ctx,'#a4b6b472',[shift(a,8),shift(b,8),shift(b,6),shift(a,6)]);
    detailLine(ctx,...shift(a,7),...a,'#455d6d');
    detailLine(ctx,...a,...b,'#3e5265');
    if(random()>.64) pixel(ctx,(a[0]+b[0])/2,(a[1]+b[1])/2-4,2,1,'#b2bbb1aa');
  }
}

export function drawBridgeStructure(ctx,bridge,marginAt) {
  const {along,start,end,width}=bridge;
  const length=end-start;
  if(length<1) return;
  ctx.save();
  if(marginAt) ctx.clip(openSpan(bridge,marginAt));
  const spans=Math.ceil(length/136);
  for(let i=0;i<spans;i++) {
    const first=start+length*i/spans, last=start+length*(i+1)/spans;
    const stations=sample(along,first,last,6);
    const middle=along((first+last)/2);
    const side=middle.tx<0?-1:1, edge=side*width/2;
    const spring=clamp((last-first)*.58,34,64);
    const crown=clamp(spring*.25,11,16);
    const sill=stations.map(point=>offset(point,edge,0,4));
    const arch=stations.map((point,j)=>offset(point,edge,0,
      spring-(spring-crown)*Math.sin(Math.PI*j/(stations.length-1))**.66));
    const seed=Math.round(middle.x*31+middle.y*29);
    blockwork(ctx,[...sill,...[...arch].reverse()],seed);
    archProfile(ctx,arch,seed+7);
    if(i===0) bridgePier(ctx,stations[0],edge,spring+9,true);
    bridgePier(ctx,stations.at(-1),edge,spring+(i===spans-1?9:7),i===spans-1);
  }
  ctx.restore();
}

export function drawBridgePaths(ctx,{id,along,length,width,start,end,entries},colors) {
  const endSurface=id==='moon-link'?null:entries[1];
  for(const [surface,first,last,bank] of [[entries[0],0,start,start],[endSurface,end,length,end]]) {
    if(!surface || last-first<1) continue;
    const [edge,fill]=colors[surface];
    const points=sample(along,first,last);
    const lane=width/2-5;
    ribbon(ctx,points,-lane-2,lane+2,edge);
    ribbon(ctx,points,-lane,lane,fill);
    const deckEnd=bank===last?Math.max(first,last-12):Math.min(last,first+12);
    const shoulder=sample(along,Math.min(bank,deckEnd),Math.max(bank,deckEnd));
    ribbon(ctx,shoulder,-lane,lane,'#afbbb754');
    const direction=bank===last?-1:1, tiles=approachStone[surface];
    const reach=Math.min(48,last-first);
    for(let distance=2,row=0;distance+4<reach;distance+=9,row++) {
      const a=bank+distance*direction,b=bank+Math.min(distance+7,reach)*direction;
      const stones=sample(along,Math.min(a,b),Math.max(a,b));
      const inset=Math.min(lane-3,row*1.6), courseWidth=lane-inset;
      const joint=(row%2?1:-1)*lane*.23;
      for(const [index,[u,v]] of [[-courseWidth,joint-1],[joint+1,courseWidth]].entries()) {
        const weathered=row>=3 && index===row%2;
        if(weathered) continue;
        ribbon(ctx,stones,u,v,tiles[(row+index)%3]);
        const highlight=along(a+direction);
        detailLine(ctx,...offset(highlight,u),...offset(highlight,v),'#d4d1bd79');
        const foot=along(b);
        detailLine(ctx,...offset(foot,u),...offset(foot,v),'#54646b64');
      }
    }
    detailLine(ctx,...offset(along(bank),-lane),...offset(along(bank),lane),'#758d947f');
  }
}

function drawLibraryBridgeLanding(ctx,{along,end,length,width}) {
  const half=width/2,run=length-end,finish=along(length);
  const stations=[-1,9,20,31,43,56,run,run+8,run+18].map((distance,index)=>{
    const at=distance>run?{...finish,x:finish.x+distance-run,tx:1,ty:0}:along(end+distance);
    const flare=[0,0,1,3,5,5,3,2,1][index];
    return {at,half:half+flare};
  });
  const edge=side=>stations.map(({at,half})=>offset(at,side*half));
  const near=edge(1),far=edge(-1);
  const perimeter=[...far,...near.toReversed()];
  const palette=['#a8b9c3','#abb9c1','#a6aabd','#a5a1b5','#a299b1','#928da6','#8b819b','#847a95'];
  polygon(ctx,'#554d6470',perimeter.map(([x,y])=>[x+1,y+4]));
  drawRetainingEdge(ctx,near,5,sealStone,30107);
  polygon(ctx,'#554b67',perimeter);
  const rng=randomFrom(31087);
  for(const [i,nearStation] of stations.slice(1).entries()){
    const farStation=stations[i];
    const joint=i%2===0?-7:8;
    const tile=(station,t)=>offset(station.at,t*(station.half-3));
    const join=joint/(half-3),shift=i%3===0?.014:-.016;
    for(const [j,[left,right]] of [[-1,join-.016],[join+.016,1]].entries()){
      const a=tile(farStation,left),b=tile(farStation,right);
      const c=tile(nearStation,right+shift),d=tile(nearStation,left+shift);
      polygon(ctx,palette[Math.max(0,i-j)], [a,b,c,d]);
      outline(ctx,[a,b],'#eee5d796',1,false);
      outline(ctx,[b,c],'#53456288',1,false);
      for(let k=0;k<8;k++) {
        const t=rng()*.73+.09,v=rng()*.79+.09;
        const [x,y]=a.map((n,i)=>(n+(b[i]-n)*t)*(1-v)+(d[i]+(c[i]-d[i])*t)*v);
        pixel(ctx,x,y,1+2*rng(),1,k%2?'#f3ecd87d':'#50446766');
      }
    }
  }
  for(const side of [-1,1]){
    const border=edge(side);
    outline(ctx,border,'#d3c7c7',1.5,false);
    const inset=stations.map(({at,half},i)=>offset(at,side*(i<6?half-10:17.5)));
    outline(ctx,inset,'#423959',3.1,false);
    outline(ctx,inset,'#aab6d2',1.12,false);
    outline(ctx,inset.slice(4),'#e3bc83',1.12,false);
    for(const {at,half} of stations.slice(1,-1)) {
      outline(ctx,[offset(at,side*half),offset(at,side*(half-3))],'#4d405b',1,false);
    }
  }
  for(const {at} of [stations[3],stations[5]]) {
    for(const [r,c] of [[8,'#4c3e5f'],[6,'#ddbf95'],[4,'#685383'],[2,'#e0c8ef']])
      polygon(ctx,c,[offset(at,0,r),offset(at,r*.61),offset(at,0,-r),offset(at,-r*.61)]);
  }
}

function drawBridgeApron(ctx,bridge,marginAt,atStart,stone) {
  const {along,start,end,width,length,entries,moonBank,id}=bridge;
  // The archive trail paves this bank continuously up to the first bridge slab.
  if(id==='east-loop' && atStart) return;
  const side=atStart?'start':'end';
  const bankStone=bridgeSurfaces[id];
  const theme=atStart && (bankStone==='sword' || bankStone==='ravine')?bankStone:
    entries[atStart?0:1] ?? (moonBank===side?'moon':id==='shortcut'?'skywalk':'court');
  // The herb avenues include their own courses right up to the deck.
  if(theme==='herb') return;
  const half=width/2;
  const paved=theme==='court' || theme==='moon' || theme==='skywalk' || theme==='sword' || theme==='ravine';
  const run=Math.min(atStart?start:length-end,paved?28:70);
  const stationAt=distance=>along(atStart?start-distance:end+distance);
  const mouth=stationAt(0),reach=run+half+10;
  ctx.save();
  for(const {x,y,w,h} of courtMasonry) {
    if(x>mouth.x+reach || x+w<mouth.x-reach || y>mouth.y+reach || y+h<mouth.y-reach) continue;
    const clear=new Path2D();
    clear.rect(mouth.x-reach,mouth.y-reach,reach*2,reach*2);
    clear.rect(x,y,w,h);
    ctx.clip(clear,'evenodd');
  }
  const apronEdge=distance=>half+Math.min(Math.max(0,distance-3),24-distance,paved?4:8);
  function across(distance,left,right) {
    const station=stationAt(distance);
    return [left,right].map(lateral=>{
      while(Math.abs(lateral)>2 && marginAt(...offset(station,lateral))<1) lateral-=Math.sign(lateral);
      return offset(station,lateral);
    });
  }

  const palette=apronStone[theme];
  const platformEnd=Math.min(run,27);
  const crossSections=[-1,4,14,21].filter(d=>d<platformEnd).concat(platformEnd)
    .map(d=>across(d,-apronEdge(d),apronEdge(d)));
  const perimeter=crossSections.map(([left])=>left).concat(crossSections.toReversed().map(([,right])=>right));
  polygon(ctx,paved?'#4d59603a':'#3b354b73',perimeter.map(([x,y])=>[x+2,y+(paved?1:3)]));
  polygon(ctx,palette[0],perimeter);

  ctx.save();
  for(const [row,{from,to,joints,weathering}] of apronCourses.entries()) {
    if(run-from<3) break;
    const span=weathering?half-4-row*2:apronEdge((from+to)/2)-2;
    const edges=[-span,...joints.filter(joint=>Math.abs(joint)<span-3),span];
    ctx.globalAlpha=1-weathering*.16;
    for(let column=0;column<edges.length-1;column++) {
      if((row+column)%4<weathering && column!==Math.floor((edges.length-1)/2)) continue;
      const left=edges[column]+.6,right=edges[column+1]-.65;
      const stagger=weathering && column%2 ? 2 : 0;
      const [a,b]=across(from+stagger,left,right);
      const [d,c]=across(Math.min(to,run)-(weathering?2-stagger:0),left,right);
      const tile=[a,b,c,d];
      polygon(ctx,'#55506264',tile.map(([x,y])=>[x+1,y+1]));
      const shade=clamp(row+column%2-1,0,palette.length-1);
      polygon(ctx,palette[shade],tile);
      detailLine(ctx,...a,...d,'#d9d1d25a');
      pixel(ctx,(a[0]+c[0])*.5-2,(a[1]+c[1])*.5,3,1,'#68687c61');
    }
  }
  ctx.restore();

  const stations=Array.from({length:6},(_,i)=>stationAt(-3+i*Math.min(run+3,17)/5));
  const finish=stations.at(-1);
  const [dark,gem]=stone;
  for(const side of [-1,1]) {
    const lane=side*(half-10);
    ribbon(ctx,stations,lane-1.45,lane+1.45,dark+'b8');
    ribbon(ctx,stations,lane-.55,lane+.55,gem+'d8');
    polygon(ctx,dark,[offset(finish,lane,-3),offset(finish,lane+2),offset(finish,lane,3),offset(finish,lane-2)]);
  }
  ctx.restore();
}

// Share the carved profile while keeping each approach's stone and enamel.
const railFinishes=new Map([
  [spiritStone.moon,{
    courses:[[2,2.6,'#162742'],[0,2.6,'#708ca5'],[-9,2.6,'#243b5b'],[-11,2.2,'#a2bbc9'],[-12,1,'#e6cb95']],
    panel:'#304769',trim:'#e3c58d',accent:'#7097b8',gem:'#cafaff',
    face:'#4e6c8e',light:'#b5c8d8',shade:'#263a5a',cap:'#293c60',bevel:'#abcfdd'
  }],
  [spiritStone.sword,{
    courses:[[2,2.6,swordPalette.ink],[0,2.6,'#64779b'],[-9,2.6,swordPalette.lapis],[-11,2.2,'#869cba'],[-12,1,swordPalette.gold]],
    panel:swordPalette.lapis,trim:swordPalette.gold,accent:'#7494c6',gem:swordPalette.ice,
    face:'#495e87',light:swordPalette.silver,shade:'#243454',cap:swordPalette.lapis,bevel:'#93aaca'
  }],
  [spiritStone.ravine,{
    courses:[[2,2.6,'#142c3c'],[0,2.6,'#6a8987'],[-9,2.6,'#193644'],[-11,2.2,'#89a5a0'],[-12,1,'#e1cf9d']],
    panel:'#274650',trim:'#d0a366',accent:'#7faca1',gem:'#9eebd9',
    face:'#496a71',light:'#a4bbae',shade:'#253f4d',cap:'#203c4b',bevel:'#94a69a'
  }]
]);

function drawRail(ctx,along,{lateral,first,last},stone) {
  if(last<=first) return;
  const points=sample(along,first,last);
  const finish=railFinishes.get(stone);
  const courses=finish?.courses ?? [[2,2.4,'#5f7889'],[0,2.5,'#b5c3bf'],[-8,2,'#647e8e'],[-11,2.15,'#d4d8cb']];
  for(const [drop,width,color] of courses) {
    ribbon(ctx,points,lateral-width,lateral+width,color,drop);
  }
  const count=Math.max(1,Math.ceil((last-first)/29));
  for(let i=0;i<count;i++) {
    const a=first+(last-first)*i/count,b=first+(last-first)*(i+1)/count;
    const inset=Math.min(6,(b-a)*.35);
    const p=along(a+inset),q=along(b-inset);
    polygon(ctx,finish?.panel??'#8c9eaa',[offset(p,lateral,0,-9),offset(q,lateral,0,-9),
      offset(q,lateral,0,-2),offset(p,lateral,0,-2)]);
    const r=along(a+inset+2),s=along(b-inset-2);
    detailLine(ctx,...offset(r,lateral,0,-6),...offset(s,lateral,0,-6),finish?.trim??'#4f687a');
    detailLine(ctx,...offset(r,lateral,0,-4),...offset(s,lateral,0,-4),finish?.accent??'#c4cac0');
    if(finish) diamond(ctx,...offset(along((a+b)/2),lateral,0,-6),2.5,2,finish.gem);
  }
  for(let i=0;i<=count;i++) {
    const [x,y]=offset(along(first+(last-first)*i/count),lateral);
    const end=i===0 || i===count;
    const width=end?9:6, height=end?16:13;
    const left=Math.round(x-width/2);
    if(finish) {
      pixel(ctx,left-1,y-height-1,width+2,height+4,'#172c42');
      pixel(ctx,left,y-height,width,height,finish.face);
      pixel(ctx,left,y-height,2,height,finish.light);
      pixel(ctx,left+width-2,y-height,2,height,finish.shade);
      for(const v of [y-1,y-height-2]) {
        pixel(ctx,left-2,v,width+4,4,'#172c42');
        pixel(ctx,left-1,v,width+2,1,'#d2b579');
      }
      diamond(ctx,x,y-height-2,width*.72,3.2,finish.cap);
      diamond(ctx,x,y-height-2,width*.54,2,finish.bevel);
      if(end) {
        diamond(ctx,x,y-height-7,4.4,7.8,'#18333b');
        diamond(ctx,x,y-height-7,3.6,6.5,'#dfbe76');
        diamond(ctx,x,y-height-7,2.8,5.4,stone[1]);
        diamond(ctx,x-.3,y-height-8,1.2,3.5,stone[2]);
      }
      continue;
    }
    pixel(ctx,left-1,y-1,width+2,3,'#586e7d');
    pixel(ctx,left,y-height,width,height,'#95a9ab');
    pixel(ctx,left,y-height+2,1,height-4,'#c3cfc8');
    pixel(ctx,left+width-2,y-height+1,2,height-2,'#5e7586');
    pixel(ctx,left-1,y-height-2,width+2,3,'#c7d0c7');
    pixel(ctx,left,y-height-3,width,1,'#e3e3cc');
    if(end) {
      polygon(ctx,'#e2e2cd',[[x-3,y-height-3],[x-2,y-height-6],[x+1,y-height-7],
        [x+3,y-height-5],[x+3,y-height-3]]);
      pixel(ctx,x-2,y-height+4,4,6,'#697e8d');
      pixel(ctx,x-1,y-height+5,2,4,'#a8b6ad');
    }
    if(stone && (end || i%3===0)) {
      const [dark,gem,light]=stone, dot=y-height-(end?9:4);
      polygon(ctx,dark,[[x-5,dot],[x,dot-8],[x+5,dot],[x,dot+4]]);
      polygon(ctx,gem,[[x-4,dot],[x,dot-7],[x+3,dot-1],[x,dot+3]]);
      detailLine(ctx,x-2,dot,x,dot-5,light);
      pixel(ctx,x-1,dot,2,1,light);
    }
  }
}

export function drawIslandBridge(ctx,bridge,marginAt) {
  const {id,along,width,start,end,rails}=bridge;
  if(end<=start) return;
  const half=width/2;
  const exposed=sample(along,start,end);
  const random=randomFrom(1702+Math.round(along(start).x*29+along(start).y*71));
  const stones=id==='shortcut'?connectorFlags.map(rgb=>`rgb(${rgb.join(',')})`):deckFlags[bridgeSurfaces[id]??'cloud'];
  ctx.save();
  if(marginAt) ctx.clip(openSpan(bridge,marginAt));
  ribbon(ctx,exposed,-half,half,'#465f74',5);
  ribbon(ctx,exposed,-half,half,'#7f939d',3);
  ctx.restore();
  ribbon(ctx,exposed,-half,half,'#bac6bf');
  ribbon(ctx,exposed,-half+2,half-2,'#86969d');
  for(const side of [-1,1]) {
    const outer=side*(half-1),inner=side*(half-4);
    ribbon(ctx,exposed,Math.min(outer,inner),Math.max(outer,inner),'#b2c3bd');
  }

  const inner=half-4, count=Math.max(1,Math.round((end-start)/13));
  for(let row=0;row<count;row++) {
    const first=start+(end-start)*row/count;
    const last=start+(end-start)*(row+1)/count;
    const flags=sample(along,first,Math.max(first,last-.85));
    const joint=(row%2?1:-1)*(inner*.24+random()*2);
    for(const [left,right] of [[-inner,joint-.5],[joint+.5,inner]]) {
      const color=stones[Math.floor(random()*stones.length)];
      ribbon(ctx,flags,left,right,color);
      const p=along(first),q=along(last-.9);
      detailLine(ctx,...offset(p,left,1),...offset(p,right,1),'#e8e6d37c');
      detailLine(ctx,...offset(q,left),...offset(q,right),'#657e8358');
      const fleck=left+(right-left)*(.2+random()*.55);
      const [x,y]=offset(along(first+(last-first)*.54),fleck);
      pixel(ctx,x,y,2+random()*2,1,'#70878977');
      if(row%4===0) {
        pixel(ctx,x-2,y-2,3,1,'#dce3d198');
        pixel(ctx,x-1,y+1,3,1,'#8396978c');
      }
    }
  }
  // Carve the route into the side flags, leaving the whole central lane clear.
  const stone=marginAt?spiritStone[bridgeSurfaces[id]??'cloud']:undefined;
  if(stone && !bridge.customPaving) {
    const [dark,gem,light]=stone;
    for(const side of [-1,1]) {
      const lane=half-10;
      ribbon(ctx,exposed,side*lane-1.6,side*lane+1.6,dark);
      ribbon(ctx,exposed,side*lane-.55,side*lane+.55,gem);
    }
    for(let d=start+19;d<end-13;d+=35) {
      const foot=along(d);
      polygon(ctx,dark,[offset(foot,0,-7),offset(foot,5),offset(foot,0,7),offset(foot,-5)]);
      polygon(ctx,gem,[offset(foot,0,-5),offset(foot,3),offset(foot,0,5),offset(foot,-3)]);
      pixel(ctx,foot.x-1,foot.y,2,1,light);
    }
  }
  if(stone && !bridge.customPaving) {
    drawBridgeApron(ctx,bridge,marginAt,true,stone);
    if(id==='moon-link') drawLibraryBridgeLanding(ctx,bridge);
    else if(id!=='thong-thien') drawBridgeApron(ctx,bridge,marginAt,false,stone);
  }
  for(const rail of rails) drawRail(ctx,along,rail,stone);
}
