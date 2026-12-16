import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {herbGarden,mapHeight,mapWidth,roads,segments,stairs} from './layout.js';
import {drawIslandCompound} from './island-art.js';
import {drawSwordLandscape} from './van-kiem-landscape.js';
import {drawVanKiemPlaza} from './van-kiem-art.js';
import {drawHerbIslandLand,herbLandscapeBounds} from './herb-island-land.js';
import {drawLibraryApproach} from './van-kiem-architecture.js';
import {drawTranUyen} from './tran-uyen-art.js';
import {drawSealGround,sealGroundBounds} from './tran-uyen-ground.js';
import {towerOffset} from '../../tower/site.js';
import {drawTowerCourt} from '../../tower/court.js';
import {drawHerbRubble} from './valley-art.js';
import {drawSwordGround,drawSwordPaths,libraryConfig,mainConfig} from './island-detail.js';
import {islandCompounds,islandPools,libraryBeds,swordBeds} from './island-layout.js';
import {drawBridgePaths,drawBridgeStructure,drawIslandBridge} from './bridge-art.js';
import {bridgeOffset} from './bridges.js';
import {drawMoonGround,drawMoonOverview,moonArtBounds} from './moon-art.js';
import {drawPlaza} from './plaza-art.js';
import {shelfBounds,lowerShelves,treadAndCheek} from './mountain-art.js';
import {ascentLandings,ascentY} from './ascent-layout.js';
import {citadelPlatform,citadelWallHeight,courtStairs,grounds,summitBounds,ritualPonds,terraces} from './plaza-layout.js';
import {drawRangeSurface,tranUyenCliffEdge} from './range-art.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawStairFootShadow} from './masonry-art.js';
import {canGrowWildPlant} from './planting-layout.js';

export {terrainNoise} from './range-art.js';

export const tileSize=256;
// Native-resolution terrain only. The worker still paints neighbouring tiles.
export const herbTerrain={column:0,row:5,cols:5,rows:3};
const tileColumns=Math.ceil(mapWidth/tileSize);
const tileRows=Math.ceil(mapHeight/tileSize);
const tileKey=(x,y)=>y*tileColumns+x;
// Dược Đảo has its own projected paving, including the shoulders.
const paths=roads.filter(road=>road.surface!=='herb').map(road=>({...road,line:segments(road.points)}));
const trailColors={
  meadow:['#70867a','#a3ae95'], stone:['#8c8073','#beb09e'],
  herb:['#81875f','#a5a17b'], library:['#7a6d86','#9e8fa8'], seal:['#6b6471','#847a8b']
};
const trailGravel={
  meadow:['#61776286','#c3c2a762','#7b8e7585'],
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

function drawStaircase(ctx,stair) {
  if(courtStairs.includes(stair)) return treadAndCheek(ctx,stair,10);
  const stone=courtStone;
  drawStairFootShadow(ctx,stair,10,stone);
  drawMasonryFlight(ctx,stair,stone);
  drawMasonryCheeks(ctx,stair,10,stone);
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
  const cell=34;
  for(let gy=Math.floor((top-12)/cell);gy<=Math.floor((top+h+12)/cell);gy++) {
    for(let gx=Math.floor((left-12)/cell);gx<=Math.floor((left+w+12)/cell);gx++) {
      const random=randomFrom(Math.imul(gx+913,5434253)^Math.imul(gy+72,18407257));
      const x=gx*cell+random()*cell,y=gy*cell+random()*cell;
      if(!canGrowWildPlant(land,x,y,8)) continue;
      const margin=land.marginAt(x,y);
      if(margin<19 && tranUyenCliffEdge(x,y)) continue;
      const biome=land.biomeAt(x,y),colors=meadowDetails[biome];
      if(biome===3) continue; // Herb meadows have separate fern and orchid patches.
      const grove=Math.sin(x*.017+Math.cos(y*.013))*Math.cos(y*.021);
      const chance=margin<18?.63:.40+grove*.21;
      if(random()>chance) continue;
      const reach=2+random()*5;
      for(let j=0;j<5;j++) {
        const dx=(random()-.5)*reach*2.3,dy=(random()-.5)*reach;
        if(land.marginAt(x+dx,y+dy)<2) continue;
        pixel(ctx,x+dx,y+dy,1+random()*3,1,colors[j%4]);
      }
      if(random()<.40) {
        const rise=2+random()*5;
        for(let k=0;k<3;k++) {
          const hx=x-3+random()*7,hy=y+(random()-.5)*2,tip=hx+(random()-.45)*5;
          detailLine(ctx,hx,hy,tip,hy-rise,colors[k%3]);
          if(k===1) pixel(ctx,tip,hy-rise,2,1,colors[3]);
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
  stamp(1150,ascentY(1340),1120,890,(ctx,land)=>drawSwordGround(ctx,land,mainConfig)),
  stamp(shelfBounds.x,shelfBounds.y,shelfBounds.w,shelfBounds.h,lowerShelves),
  stamp(90,132,1120,1060,(ctx,land)=>{
    drawSwordLandscape(ctx,land);
    drawIslandCompound(ctx,'sword',swordBeds);
    drawVanKiemPlaza(ctx);
  }),
  {...herbLandscapeBounds,draw(ctx,land) {
    drawHerbIslandLand(ctx,land);
    drawHerbRubble(ctx);
  }},
  stamp(2960,180,900,760,(ctx,land)=>{
    drawSwordGround(ctx,land,libraryConfig);
    drawIslandCompound(ctx,'library',libraryBeds);
    drawSwordPaths(ctx,land,libraryConfig);
    drawLibraryApproach(ctx);
  }),
  stamp(1948+towerOffset.x,1510+towerOffset.y,494,381,drawTowerCourt),
  {...sealGroundBounds,draw(ctx,land) {
    drawSealGround(ctx,land);
    drawTranUyen(ctx);
  }}
];

export function createTerrainTileRenderer(land,cliffImage,makeCanvas=canvas) {
  const plazaTop=Math.min(...citadelPlatform.map(([,y])=>y))-citadelWallHeight-4;
  const plaza={x:grounds.x-24,y:plazaTop,w:grounds.w+48,h:grounds.y+grounds.h+43-plazaTop};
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
    const {x:sx,y:sy,w:sw,h:sh}=summitBounds;
    if(cliffImage && top<sy+sh && top+h>sy && left<sx+sw && left+w>sx) {
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cliffImage,sx,sy,sw,sh);
    }
    for(const bridge of crossings) drawBridgeStructure(ctx,bridge,land.marginAt);
    if(plaza.x<left+w && plaza.x+plaza.w>left && plaza.y<top+h && plaza.y+plaza.h>top) {
      if(!plazaArt) {
        plazaArt=makeCanvas(plaza.w,plaza.h);
        const plazaCtx=plazaArt.getContext('2d');
        plazaCtx.translate(-plaza.x,-plaza.y);
        drawPlaza(plazaCtx,land);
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

export function createTerrainPainter(land,cliffImage,{preload=false,herbSheet}={}) {
  const {column,row,cols,rows}=herbTerrain;
  const hasSheet=herbSheet?.width===cols*tileSize && herbSheet.height===rows*tileSize;
  const baked=(x,y)=>hasSheet && x>=column && x<column+cols && y>=row && y<row+rows;
  const cache=new Map();
  let renderTile=createTerrainTileRenderer(land,cliffImage),screen,invalid=false;
  function invalidate(event) {
    if(event.target===screen || event.target===composite) invalid=true;
  }
  function clearSurfaces() {
    visible=undefined;
    composite=undefined;
    missing.clear();
    for(const tile of cache.values()) tile.close?.();
    cache.clear();
  }
  // One composite canvas, reused, covering the visible tiles plus a margin of
  // one tile. New margin tiles stay in the worker cache until they enter
  // view, so arrivals don't repeatedly invalidate the full GPU texture.
  const missing=new Set();
  let worker, ready=false, disposed=false, previousBounds='', visible, composite;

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
        if(baked(x,y) || cache.has(tileKey(x,y))) continue;
        const offX=x<x0?x-x0:x>x1?x-x1:0, offY=y<y0?y-y0:y>y1?y-y1:0;
        const distance=Math.abs(offX)+Math.abs(offY);
        const ahead=offX*headingX+offY*headingY>0;
        next.push({x,y,priority:distance-(ahead ? .6 : 0)});
      }
    }
    next.sort((a,b)=>a.priority-b.priority);
    worker.postMessage({tiles:next});
  }

  function paintTile(cx,cy,tile) {
    const g=composite.getContext('2d'),x=cx*tileSize-visible.left,y=cy*tileSize-visible.top;
    if(tile===herbSheet) {
      g.drawImage(tile,(cx-column)*tileSize,(cy-row)*tileSize,tileSize,tileSize,x,y,tileSize,tileSize);
    } else g.drawImage(tile,x,y);
  }

  function tileFor(cx,cy,required) {
    // Keep the original sheet outside the LRU. It survives a canvas restore,
    // and an evicted tile must never close an image shared by the others.
    if(baked(cx,cy)) return herbSheet;
    const key=tileKey(cx,cy);
    let tile=cache.get(key);
    if(!tile && required) tile=renderTile(cx,cy);
    if(tile) remember(key,tile);
    else missing.add(key);
    return tile;
  }

  function rebuild(x0,y0,x1,y1) {
    // The hall's framing can lift the camera above the map, into row -1.
    const cx0=Math.max(0,x0-1),cy0=Math.max(Math.min(0,y0),y0-1);
    const cx1=Math.min(tileColumns-1,x1+1),cy1=Math.min(tileRows-1,y1+1);
    const left=cx0*tileSize,top=cy0*tileSize;
    const width=Math.min(mapWidth,(cx1+1)*tileSize)-left,height=Math.min(mapHeight,(cy1+1)*tileSize)-top;
    if(!composite || composite.width<width || composite.height<height) {
      composite=canvas(Math.max(width,composite?.width ?? 0),Math.max(height,composite?.height ?? 0));
      composite.dataset.map='tong-mon';
      composite.addEventListener?.('contextlost',invalidate);
      composite.addEventListener?.('contextrestored',invalidate);
    }
    composite.getContext('2d').clearRect(0,0,composite.width,composite.height);
    missing.clear();
    visible={image:composite,x0:cx0,y0:cy0,x1:cx1,y1:cy1,left,top};
    for(let cy=cy0;cy<=cy1;cy++) {
      for(let cx=cx0;cx<=cx1;cx++) {
        const tile=tileFor(cx,cy,cx>=x0 && cx<=x1 && cy>=y0 && cy<=y1);
        if(tile) paintTile(cx,cy,tile);
      }
    }
  }

  function drawGround(ctx,x,y,w,h,dx=0,dy=-1) {
    if(screen!==ctx.canvas) {
      screen?.removeEventListener?.('contextrestored',invalidate);
      screen=ctx.canvas;
      screen?.addEventListener?.('contextrestored',invalidate);
    }
    // A restored 2D canvas is blank even when the camera bounds still match.
    if(invalid) {
      clearSurfaces();
      renderTile=createTerrainTileRenderer(land,cliffImage);
      previousBounds='';
      invalid=false;
    }
    const x0=Math.max(0,Math.floor(x/tileSize)),y0=Math.floor(y/tileSize);
    const x1=Math.min(tileColumns-1,Math.ceil((x+w)/tileSize)-1);
    const y1=Math.min(tileRows-1,Math.ceil((y+h)/tileSize)-1);
    // Keep the current composite while it still covers the camera.
    if(!visible || x0<visible.x0 || y0<visible.y0 || x1>visible.x1 || y1>visible.y1) {
      rebuild(x0,y0,x1,y1);
    } else if(missing.size && (x0!==visible.minX || x1!==visible.maxX ||
      y0!==visible.minY || y1!==visible.maxY)) {
      // A margin tile entered the view. Prefer the prefetched bitmap, with
      // the same synchronous fallback if the camera overtook the worker.
      for(let cy=y0;cy<=y1;cy++) {
        for(let cx=x0;cx<=x1;cx++) {
          if(missing.delete(tileKey(cx,cy))) paintTile(cx,cy,tileFor(cx,cy,true));
        }
      }
    }
    visible.minX=x0; visible.maxX=x1;
    visible.minY=y0; visible.maxY=y1;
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
    screen?.removeEventListener?.('contextrestored',invalidate);
    screen=undefined;
    clearSurfaces();
  }

  start();
  return {drawGround,dispose};
}
