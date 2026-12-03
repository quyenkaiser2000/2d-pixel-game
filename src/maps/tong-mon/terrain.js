import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {herbGarden,mapHeight,mapWidth,roads,segments,stairPitch,stairs} from './layout.js';
import {drawIslandCompound,drawIslandCourt} from './island-art.js';
import {drawVanKiemCliffLip,drawVanKiemPlaza} from './van-kiem-art.js';
import {drawTranUyen} from './tran-uyen-art.js';
import {drawHerbValley,drawSealValley} from './valley-art.js';
import {drawSwordGround,drawSwordPaths,herbConfig,libraryConfig,mainConfig,sealConfig} from './island-detail.js';
import {islandCompounds,islandPools,libraryBeds,swordBeds} from './island-layout.js';
import {drawBridgePaths,drawBridgeStructure,drawIslandBridge} from './bridge-art.js';
import {bridgeOffset} from './bridges.js';
import {drawMoonGround,drawMoonOverview,moonArtBounds} from './moon-art.js';
import {drawPlaza} from './plaza-art.js';
import {ascentArtBounds,drawAscent,drawHallCliffFoot} from './mountain-art.js';
import {ascentLandings} from './ascent-layout.js';
import {grounds,hallCliff,ritualPonds,terraces} from './plaza-layout.js';
import {drawRangeSurface,tranUyenCliffEdge} from './range-art.js';

export {terrainNoise} from './range-art.js';

export const tileSize=256;
const tileColumns=Math.ceil(mapWidth/tileSize);
const tileRows=Math.ceil(mapHeight/tileSize);
const tileKey=(x,y)=>y*tileColumns+x;
const paths=roads.map(road=>({...road,line:segments(road.points)}));
const trailColors={
  meadow:['#70867a','#a3ae95'], stone:['#8c8073','#beb09e'],
  herb:['#81875f','#a5a17b'], library:['#7a6d86','#9e8fa8'], seal:['#6b6471','#847a8b']
};
const trailGravel={
  meadow:['#61776286','#c3c2a762','#7b8e7585'],
  herb:['#786d5267','#c9bd895e','#8a825d88'],
  library:['#73678099','#c4b4c570','#8a7a998a'],
  seal:['#605b6caa','#a69ca263','#716674a5']
};

function drawBankTrails(ctx,bridge,land) {
  const {along,start,end,length,width,entries}=bridge;
  if(!entries.includes('seal')) {
    drawBridgePaths(ctx,bridge,trailColors);
    return;
  }
  drawBridgePaths(ctx,{...bridge,entries:entries.map(surface=>surface==='seal'?null:surface)},trailColors);
  for(const [index,surface] of entries.entries()){
    if(surface!=='seal') continue;
    const first=index===0?start:end, last=index===0?0:length;
    const count=Math.max(1,Math.ceil(Math.abs(last-first)/6));
    const left=[], right=[];
    for(let i=0;i<=count;i++){
      const t=i/count, station=along(first+(last-first)*t);
      const half=(width/2-3)*(1-t)+31*t;
      for(const [side,edge] of [[-1,left],[1,right]]){
        let offset=half;
        while(offset>1 && land.marginAt(...bridgeOffset(station,offset*side))<2) offset-=2;
        edge.push(bridgeOffset(station,offset*side));
      }
    }
    polygon(ctx,trailColors.seal[1],[...left,...right.reverse()]);
  }
}

export function createTerrainOverview(land) {
  const width=560,height=Math.round(width*mapHeight/mapWidth);
  const art=canvas(width,height),ctx=art.getContext('2d');
  drawRangeSurface(ctx,land,0,0,width,height,mapWidth/width,mapHeight/height);
  ctx.scale(width/mapWidth,height/mapHeight);
  for(const {x,y,w,h} of [...terraces,...ascentLandings,herbGarden]) {
    ctx.fillStyle='#aaa896';
    ctx.fillRect(x,y,w,h);
  }
  for(const {outline} of Object.values(islandCompounds)) polygon(ctx,'#adaeaa',outline);
  drawMoonOverview(ctx,land.crossings);
  for(const {x,y,rx,ry,outline} of [...islandPools,...ritualPonds]) {
    if(outline) polygon(ctx,'#426f79',outline);
    else ellipse(ctx,'#426f79',x,y,rx,ry);
  }
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const road of roads) {
    const surface=road.stone?'stone':road.surface ?? 'meadow';
    ctx.strokeStyle=trailColors[surface][1];
    ctx.lineWidth=road.width*2;
    ctx.beginPath();
    for(const [x,y] of road.points) ctx.lineTo(x,y);
    ctx.stroke();
  }
  for(const bridge of land.crossings) {
    drawBankTrails(ctx,bridge,land);
    drawIslandBridge(ctx,bridge);
  }
  for(const {x,top,bottom,width:stairWidth} of stairs) {
    ctx.fillStyle='#d5ccaf';
    ctx.fillRect(x-stairWidth/2,top,stairWidth,bottom-top);
  }
  return art;
}

function weatherTrail(ctx,segment,half,surface,random) {
  const {ax,ay,dx,dy,length}=segment;
  const colors=trailGravel[surface];
  ctx.save();
  ctx.translate(ax,ay);
  ctx.transform(dx/length,dy/length,-dy/length,dx/length,0,0);
  for(let t=4;t<length-3;t+=4+random()*3) {
    const cross=(random()-.5)*half*1.77;
    const span=2+random()*6, thick=1+random()*2;
    polygon(ctx,colors[t%3<1?2:0],
      [[t-1,cross],[t+span*.38,cross-thick],[t+span,cross-1],[t+span+1,cross+1],[t+2,cross+thick]]);
    pixel(ctx,t+1,cross-thick,span*.53,1,colors[1]);
    if(surface==='seal' || Math.abs(cross)<half*.64) continue;
    const edge=Math.sign(cross)*(half-1-random()*2);
    pixel(ctx,t,edge,span+2,1,colors[0]);
  }
  ctx.restore();
}

function drawRoads(ctx,left,top,w,h) {
  const visible=paths.filter(road=>road.line.some(segment=>touches(segment,left,top,w,h,road.width+12)));
  ctx.save();
  ctx.lineJoin='round';
  for(const [layer,extra] of [[0,5],[1,0]]) {
    for(const road of visible) {
      const surface=road.stone?'stone':road.surface ?? 'meadow';
      if(surface==='seal' && layer===0) continue;
      ctx.strokeStyle=trailColors[surface][layer];
      ctx.lineCap=road.stone?'butt':'round';
      ctx.lineWidth=road.width*2+extra;
      ctx.beginPath();
      for(const [x,y] of road.points) ctx.lineTo(x,y);
      ctx.stroke();
    }
  }
  for(const road of visible) for(const segment of road.line) {
    if(!touches(segment,left,top,w,h,road.width+6)) continue;
    const {ax,ay,dx,dy,length}=segment, random=randomFrom(Math.round(ax*157+ay*89));
    if(road.stone) {
      const half=road.width;
      ctx.save();
      ctx.translate(ax,ay);
      ctx.transform(dx/length,dy/length,-dy/length,dx/length,0,0);
      for(const edge of [-half+3,half-5]) {
        pixel(ctx,0,edge,length,2,'#958072');
        pixel(ctx,0,edge+2,length,1,'#d8c8ae');
      }
      for(let t=12,row=0;t<length-5;t+=15,row++) {
        pixel(ctx,t,-half+6,1,half*2-12,'#98897b');
        pixel(ctx,t+1,-half+6,1,half*2-12,'#e1d0b6');
        for(let joint=-half+21+(row%2)*15;joint<half-7;joint+=28) {
          pixel(ctx,t-12,joint,12,1,'#98897b');
        }
      }
      ctx.restore();
    } else weatherTrail(ctx,segment,road.width,road.surface ?? 'meadow',random);
    for(let t=5;t<length;t+=5) {
      const off=(random()-.5)*road.width*1.8;
      const x=ax+(dx*t-dy*off)/length, y=ay+(dy*t+dx*off)/length;
      pixel(ctx,x,y,1+random()*4,1,random()<.6?'#d6d4b356':'#61786642');
      if(t%15===0) pixel(ctx,x-1,y+1,3,1,'#d9d7b969');
    }
  }
  ctx.restore();
}

const stairTrim={
  treadShadow:'#88796e',riser:'#796d64',riserLight:'#a09284',
  riserBottom:'#5b5863',nosing:'#fff0cd',joint:'#786c63',
  cheekShadow:'#776c61',cheek:'#a99a89',cheekLight:'#bdc1a9',
  cheekEdge:'#938476',cheekJoint:'#7e6f64',cheekBevel:'#bfc5ac',
  baseShadow:'#827465',baseLight:'#acb4a0'
};
const moonStairTrim={
  treadShadow:'#8a8ea6',riser:'#767a92',riserLight:'#9ca0b8',
  riserBottom:'#5c6078',nosing:'#e4e6f0',joint:'#6e7290',
  cheekShadow:'#6a6e88',cheek:'#a4a8c0',cheekLight:'#d8dae8',
  cheekEdge:'#8c90a8',cheekJoint:'#72768e',cheekBevel:'#d2d4e4',
  baseShadow:'#62667e',baseLight:'#c0c4d6'
};

const islandStairs={
  sword:{treadShadow:'#a8a493',riser:'#9b978a',riserLight:'#bbb7a8',riserBottom:'#6c6a60',
    nosing:'#f0ecdd',joint:'#86837a',cheekShadow:'#6e6c62',cheek:'#c4c0b0',cheekLight:'#ece8d8',
    cheekEdge:'#a29f91',cheekJoint:'#8f8c7f',cheekBevel:'#e4e0d0',baseShadow:'#6e6c62',baseLight:'#cfcbbb',
    stones:['#cbc7b6','#d4d0bf','#c1bdac','#cfcbb9']},
  library:{treadShadow:'#8f87a0',riser:'#7c7392',riserLight:'#a097b4',riserBottom:'#585070',
    nosing:'#ddd6ea',joint:'#6f6886',cheekShadow:'#5f5878',cheek:'#a9a1bd',cheekLight:'#d8d0e6',
    cheekEdge:'#8a829e',cheekJoint:'#766e8c',cheekBevel:'#d0c8e0',baseShadow:'#5f5878',baseLight:'#bab2cc',
    stones:['#b4a9c8','#beb3d1','#a99ebf','#b9aecc']}
};

function drawStaircase(ctx,stair) {
  const {x,top,bottom,width,worn,moon,stone}=stair;
  const left=x-width/2, right=x+width/2, length=bottom-top;
  const pitch=stairPitch(stair), rows=Math.round(length/pitch);
  const random=randomFrom(x*9+top*13);
  const trim=islandStairs[stone] ?? (moon?moonStairTrim:stairTrim);
  const stones=trim.stones ?? (moon?['#b4b8cc','#aeb2c6','#babed2','#a8acc0']:
    worn?['#9d978b','#aaa294','#a49e90','#958e84']:
    ['#decfb4','#d4c3a8','#e2d4b9','#d3c6af']);
  const precinct=!stone && !moon;
  if(precinct){
    const contact=ctx.createLinearGradient(0,bottom-3,0,bottom+12);
    contact.addColorStop(0,'#35464fa0');
    contact.addColorStop(.35,'#3b4d5168');
    contact.addColorStop(1,'#3b4d5100');
    polygon(ctx,contact,[[left-10,bottom-3],[right+10,bottom-3],
      [right+14,bottom+8],[right+7,bottom+12],[left-6,bottom+12],[left-13,bottom+7]]);
  }
  pixel(ctx,left-12,top+1,width+26,length+2,'#32484575');
  for(let row=0;row<rows;row++) {
    const y=top+Math.round(row*pitch);
    const run=top+Math.round((row+1)*pitch)-y;
    const nose=y+run-6;
    pixel(ctx,left,y,width,run,stones[row%stones.length]);
    pixel(ctx,left,y,width,2,trim.treadShadow);
    pixel(ctx,left,nose,width,6,trim.riser);
    pixel(ctx,left,nose+2,width,3,trim.riserLight);
    pixel(ctx,left,nose+5,width,1,trim.riserBottom);
    pixel(ctx,left,nose-1,width,2,trim.nosing);
    for(let joint=left+18+(row%2)*10;joint<right-8;joint+=28) {
      pixel(ctx,joint,y+2,1,run-9,'#8c7c6f');
      pixel(ctx,joint+1,y+2,1,run-9,'#d0ceb27d');
      pixel(ctx,joint,nose+2,1,3,trim.joint);
    }
    for(let fleck=0;fleck<12;fleck++) {
      const px=left+4+random()*(width-13), py=y+2+random()*(run-9);
      pixel(ctx,px,py,2+random()*4,1,fleck%2?'#d1cfb57a':'#637b725e');
    }
    if(precinct){
      // Short exposed chips break the nosing without breaking the tread.
      for(let chip=0;chip<3;chip++){
        const px=left+7+((row*43+chip*53+13)%(width-15));
        pixel(ctx,px,nose-1,3+((row+chip)%4),1,'#feeed36a');
        pixel(ctx,px+2,nose,2,1,'#6f69614d');
      }
      pixel(ctx,left,y+1,4,Math.max(1,run-3),'#384c5146');
      pixel(ctx,right-4,y+1,4,Math.max(1,run-3),'#384c5157');
    }
    if(worn && row%4===1) {
      const side=row%8===1?left:right-14;
      pixel(ctx,side+1,y+3,9,2,'#849071');
      pixel(ctx,side+5,y+5,8,1,'#798b6e');
    }
  }
  for(const wall of [left-10,right]) {
    pixel(ctx,wall-1,top,12,length+3,trim.cheekShadow);
    pixel(ctx,wall,top,9,length,trim.cheek);
    pixel(ctx,wall+1,top,2,length,trim.cheekLight);
    pixel(ctx,wall+8,top,2,length,trim.cheekEdge);
    for(let row=1;row<rows;row+=2) {
      const y=top+Math.round(row*pitch);
      pixel(ctx,wall,y,10,2,trim.cheekJoint);
      pixel(ctx,wall+1,y+2,7,1,trim.cheekBevel);
    }
    pixel(ctx,wall-1,bottom-4,12,6,trim.baseShadow);
    pixel(ctx,wall-2,bottom-4,14,4,trim.baseLight);
  }
}

const meadowDetails=[
  ['#4c624366','#718a5788','#a5b6819e','#c2bf8a78'],
  ['#5f694e59','#7b875c8e','#b4ba8c9e','#d4c59c6b'],
  ['#355b5b66','#5b8a7a95','#8ab0a099','#c4c4ab75'],
  ['#52694366','#77875795','#a6b77ea3','#cabe807d'],
  ['#66556e70','#8d729b8e','#bd9bc0a6','#e7c3c585'],
  ['#48455565','#766c7c89','#9e93a6a3','#b4a6a577'],
  ['#48677b65','#7492a38f','#a6bdbea3','#c1d3c584']
];

function scarring(ctx,left,top,w,h,land) {
  // Sample a world-aligned grid so adjacent tiles share every outcrop and blade.
  const cell=26;
  for(let gy=Math.floor((top-12)/cell);gy<=Math.floor((top+h+12)/cell);gy++) {
    for(let gx=Math.floor((left-12)/cell);gx<=Math.floor((left+w+12)/cell);gx++) {
      const random=randomFrom(Math.imul(gx+913,5434253)^Math.imul(gy+72,18407257));
      const x=gx*cell+random()*cell,y=gy*cell+random()*cell;
      const margin=land.marginAt(x,y);
      if(margin<4 || land.onRoad(x,y)) continue;
      if(margin<19 && tranUyenCliffEdge(x,y)) continue;
      const biome=land.biomeAt(x,y),colors=meadowDetails[biome];
      const grove=Math.sin(x*.017+Math.cos(y*.013))*Math.cos(y*.021);
      const chance=margin<18?.88:.42+grove*.26;
      if(random()>chance) continue;
      const reach=2+random()*5;
      for(let j=0;j<8;j++) {
        const dx=(random()-.5)*reach*2.3,dy=(random()-.5)*reach;
        if(land.marginAt(x+dx,y+dy)<2) continue;
        pixel(ctx,x+dx,y+dy,1+random()*3,1,colors[j%4]);
      }
      if(random()<.46) {
        const rise=2+random()*5;
        for(let k=0;k<4;k++) {
          const hx=x-3+random()*7,hy=y+(random()-.5)*2,tip=hx+(random()-.45)*5;
          detailLine(ctx,hx,hy,tip,hy-rise,colors[k%3]);
          if(k===1 || (biome===4 && k===3)) pixel(ctx,tip,hy-rise,2,1,colors[3]);
        }
      } else if(margin<22) {
        polygon(ctx,colors[0],[[x-6,y],[x-4,y-3],[x+2,y-4],[x+5,y-1],[x+5,y+2],[x-3,y+3]]);
        polygon(ctx,colors[2],[[x-6,y],[x-4,y-3],[x+2,y-4],[x+3,y-2],[x-1,y]]);
      }
    }
  }
}

function touches(section,left,top,w,h,margin) {
  return Math.min(section.ax,section.x)<left+w+margin && Math.max(section.ax,section.x)>left-margin &&
    Math.min(section.ay,section.y)<top+h+margin && Math.max(section.ay,section.y)>top-margin;
}

const stamp=(x,y,w,h,draw)=>({x,y,w,h,draw});
const landmarks=[
  stamp(1150,1340,1120,760,(ctx,land)=>drawSwordGround(ctx,land,mainConfig)),
  stamp(ascentArtBounds.x,ascentArtBounds.y,ascentArtBounds.w,ascentArtBounds.h,drawAscent),
  stamp(230,420,1000,980,(ctx,land)=>{
    drawSwordGround(ctx,land);
    drawVanKiemCliffLip(ctx,land);
    drawIslandCompound(ctx,'sword',swordBeds);
    drawSwordPaths(ctx,land);
    drawVanKiemPlaza(ctx);
  }),
  stamp(230,1230,960,690,(ctx,land)=>{
    drawSwordGround(ctx,land,herbConfig);
    drawHerbValley(ctx);
    drawSwordPaths(ctx,land,herbConfig);
  }),
  stamp(2960,180,900,760,(ctx,land)=>{
    drawSwordGround(ctx,land,libraryConfig);
    drawIslandCompound(ctx,'library',libraryBeds);
    drawSwordPaths(ctx,land,libraryConfig);
  }),
  stamp(2380,960,1000,820,(ctx,land)=>{
    drawSwordGround(ctx,land,sealConfig);
    drawSwordPaths(ctx,land,sealConfig);
    drawTranUyen(ctx,land);
  }),];

export function createTerrainTileRenderer(land,cliffImage,makeCanvas=canvas) {
  const plaza={x:grounds.x-24,y:grounds.y-25,w:grounds.w+48,h:grounds.h+68};
  const landmarkArt=new Map();
  let plazaArt,moonArt;
  return function renderTile(cx,cy) {
    const left=cx*tileSize,top=cy*tileSize;
    const w=Math.min(tileSize,mapWidth-left),h=Math.min(tileSize,mapHeight-top);
    const art=makeCanvas(w,h),ctx=art.getContext('2d');
    const crossings=land.crossings.filter(({bounds})=>bounds.left<left+w && bounds.right>left &&
      bounds.top<top+h && bounds.bottom>top);
    drawRangeSurface(ctx,land,left,top,w,h);
    ctx.translate(-left,-top);
    scarring(ctx,left,top,w,h,land);
    drawRoads(ctx,left,top,w,h);
    for(const bridge of crossings) drawBankTrails(ctx,bridge,land);
    const {x:cliffX,y:cliffY,w:cliffW,h:cliffH}=hallCliff;
    if(cliffImage && top<cliffY+cliffH && left<cliffX+cliffW+19 && left+w>cliffX-19) {
      drawHallCliffFoot(ctx,hallCliff);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cliffImage,cliffX,cliffY,cliffW,cliffH);
    }
    for(const bridge of crossings) drawBridgeStructure(ctx,bridge,land.marginAt);
    if(plaza.x<left+w && plaza.x+plaza.w>left && plaza.y<top+h && plaza.y+plaza.h>top) {
      if(!plazaArt) {
        plazaArt=makeCanvas(plaza.w,plaza.h);
        const plazaCtx=plazaArt.getContext('2d');
        plazaCtx.translate(-plaza.x,-plaza.y);
        drawPlaza(plazaCtx);
      }
      ctx.drawImage(plazaArt,plaza.x,plaza.y);
    }
    const {x:mx,y:my,w:mw,h:mh}=moonArtBounds;
    if(mx<left+w && mx+mw>left && my<top+h && my+mh>top) {
      if(!moonArt) {
        moonArt=makeCanvas(mw,mh);
        const moonCtx=moonArt.getContext('2d');
        moonCtx.translate(-mx,-my);
        drawMoonGround(moonCtx,land.crossings,land.marginAt);
      }
      ctx.drawImage(moonArt,mx,my);
    }
    for(const item of landmarks) {
      if(item.x>=left+w || item.x+item.w<=left || item.y>=top+h || item.y+item.h<=top) continue;
      if(!landmarkArt.has(item)) {
        const source=makeCanvas(item.w,item.h), target=source.getContext('2d');
        target.translate(-item.x,-item.y);
        item.draw(target,land);
        landmarkArt.set(item,source);
      }
      ctx.drawImage(landmarkArt.get(item),item.x,item.y);
    }
    for(const stair of stairs) {
      if(stair.painted || stair.ascent) continue;
      const reach=stair.width/2+15;
      if(stair.x+reach>left && stair.x-reach<left+w && stair.bottom+13>top && stair.top<top+h) {
        drawStaircase(ctx,stair);
      }
    }
    for(const bridge of crossings) drawIslandBridge(ctx,bridge,land.marginAt);
    return art;
  };
}

export function createTerrainPainter(land,cliffImage,{preload=false}={}) {
  const cache=new Map(), renderTile=createTerrainTileRenderer(land,cliffImage);
  let worker, ready=false, disposed=false, previousBounds='', visible;

  function remember(key,source) {
    const previous=cache.get(key);
    if(previous!==source) previous?.close?.();
    cache.delete(key);
    cache.set(key,source);
    if(cache.size>72) {
      const oldest=cache.keys().next().value;
      cache.get(oldest).close?.();
      cache.delete(oldest);
    }
  }

  function stopWorker() {
    worker?.terminate();
    worker=undefined;
    ready=false;
  }

  async function start() {
    if(!preload || typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined' ||
      typeof createImageBitmap!=='function') return;
    try {
      worker=new Worker(new URL('./terrain-worker.js',import.meta.url),{type:'module'});
      worker.addEventListener('error',event=>{
        event.preventDefault();
        stopWorker();
      });
      worker.addEventListener('message',({data})=>{
        if(data.ready) {
          ready=true;
        } else if(data.bitmap) {
          const key=tileKey(data.x,data.y);
          if(cache.has(key) || disposed) data.bitmap.close();
          else remember(key,data.bitmap);
        }
      });
      const cliff=cliffImage?await createImageBitmap(cliffImage):null;
      if(!worker) {
        cliff?.close();
        return;
      }
      worker.postMessage({cliff,raster:land.raster},cliff?[cliff]:[]);
    } catch {
      stopWorker();
    }
  }

  function warm(x0,y0,x1,y1,dx,dy) {
    const horizontal=Math.abs(dx)>Math.abs(dy);
    const headingX=horizontal?Math.sign(dx):0,headingY=horizontal?0:Math.sign(dy);
    const bounds=[x0,y0,x1,y1,headingX,headingY].join(',');
    if(!ready || bounds===previousBounds) return;
    previousBounds=bounds;
    const next=[];
    for(let y=Math.max(0,y0-1+(headingY<0?-1:0));y<=Math.min(tileRows-1,y1+1+(headingY>0?1:0));y++) {
      for(let x=Math.max(0,x0-1+(headingX<0?-1:0));x<=Math.min(tileColumns-1,x1+1+(headingX>0?1:0));x++) {
        if(cache.has(tileKey(x,y))) continue;
        const offX=x<x0?x-x0:x>x1?x-x1:0, offY=y<y0?y-y0:y>y1?y-y1:0;
        const distance=Math.abs(offX)+Math.abs(offY);
        const ahead=offX*headingX+offY*headingY>0;
        next.push({x,y,priority:distance-(ahead ? .6 : 0)});
      }
    }
    next.sort((a,b)=>a.priority-b.priority);
    worker.postMessage({tiles:next});
  }

  function drawGround(ctx,x,y,w,h,dx=0,dy=-1) {
    const x0=Math.max(0,Math.floor(x/tileSize)),y0=Math.max(0,Math.floor(y/tileSize));
    const x1=Math.min(tileColumns-1,Math.ceil((x+w)/tileSize)-1);
    const y1=Math.min(tileRows-1,Math.ceil((y+h)/tileSize)-1);
    // Keep the current composite while it still covers the camera.
    if(!visible || x0<visible.x0 || y0<visible.y0 || x1>visible.x1 || y1>visible.y1) {
      const left=x0*tileSize,top=y0*tileSize;
      const image=canvas(Math.min(mapWidth,(x1+1)*tileSize)-left,Math.min(mapHeight,(y1+1)*tileSize)-top);
      image.dataset.map='tong-mon';
      const target=image.getContext('2d');
      for(let cy=y0;cy<=y1;cy++) {
        for(let cx=x0;cx<=x1;cx++) {
          const key=tileKey(cx,cy);
          const tile=cache.get(key) ?? renderTile(cx,cy);
          remember(key,tile);
          target.drawImage(tile,cx*tileSize-left,cy*tileSize-top);
        }
      }
      visible={image,x0,y0,x1,y1,left,top};
    }
    const left=Math.floor(x),top=Math.floor(y);
    const width=Math.min(mapWidth,Math.ceil(x+w))-left;
    const height=Math.min(mapHeight,Math.ceil(y+h))-top;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(visible.image,left-visible.left,top-visible.top,width,height,left,top,width,height);
    ctx.restore();
    warm(x0,y0,x1,y1,dx,dy);
  }

  function dispose() {
    disposed=true;
    stopWorker();
    visible=undefined;
    for(const tile of cache.values()) tile.close?.();
    cache.clear();
  }

  start();
  return {drawGround,dispose};
}
