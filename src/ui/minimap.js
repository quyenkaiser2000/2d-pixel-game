import {directions} from '../characters/directions.js';
import {gameFont} from '../engine/game-font.js';
import {mapMarkers} from '../maps/minimap-markers.js';

const bossIcon = new Image();
bossIcon.src = new URL('../../assets/ui/world-boss/icon.webp', import.meta.url).href;

// Biểu tượng boss: vòng tròn tối có viền vàng, con Côn nằm giữa.
function drawBossMarker(ctx, x, y, size) {
  ctx.beginPath();
  ctx.arc(x, y, size/2+2, 0, Math.PI*2);
  ctx.fillStyle = '#10303bf0';
  ctx.fill();
  ctx.strokeStyle = '#f3d586';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (bossIcon.complete && bossIcon.naturalWidth) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.beginPath();
    ctx.arc(x, y, size/2, 0, Math.PI*2);
    ctx.clip();
    ctx.drawImage(bossIcon, x-size/2, y-size/2, size, size);
    ctx.restore();
  }
}

function overviewProjection(width,height,{mapWidth,mapHeight}) {
  const scale=Math.min(width/mapWidth,height/mapHeight);
  return {scale,x:(width-mapWidth*scale)/2,y:(height-mapHeight*scale)/2};
}

function drawDestination(ctx,x,y) {
  ctx.beginPath();
  ctx.arc(x,y,5,0,Math.PI*2);
  ctx.fillStyle='#f3d586';
  ctx.fill();
  ctx.strokeStyle='#222f33';
  ctx.lineWidth=2;
  ctx.stroke();
}

function drawPlayer(ctx, hero, x, y, size) {
  const axis = directions[hero.direction] ?? directions[2];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.atan2(axis.y, axis.x));
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * .75, -size * .6);
  ctx.lineTo(-size * .38, 0);
  ctx.lineTo(-size * .75, size * .6);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#153333';
  ctx.fillStyle = '#ffebac';
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

// Try both sides of the anchor before moving a label up or down.
function labelPosition(pin,pins,w,width,height,player,occupied) {
  const {px,py}=pin;
  const h=pin.siteName?36:20, offset=pin.siteName?14:8;
  const preferred=pin.left??(px>width/2);
  const stride=player?8:24;
  for(let step=0;step<height;step+=stride) {
    for(const dy of step?[step,-step]:[pin.dy??0]) {
      const top=py+dy-h/2;
      if(top<1 || top+h+1>=height) continue;
      for(const left of [preferred,!preferred]) {
        const l=Math.max(1,Math.min(width-w-1,left?px-offset-w:px+offset));
        if(player && player.x>l-11 && player.x<l+w+11 && player.y>top-11 && player.y<top+h+11) continue;
        if(occupied?.some(p=>p.x>l-7&&p.x<l+w+7&&p.y>top-7&&p.y<top+h+7))continue;
        const blocked=pins.some(other=>{
          const gap=other.siteName?11:6;
          if(other.px>l-gap && other.px<l+w+gap && other.py>top-gap && other.py<top+h+gap) return true;
          const box=other.label;
          return box && box.l<l+w+3 && box.l+box.w>l-3 && box.top<top+h+3 && box.top+box.h>top-3;
        });
        if(!blocked) return {l,top,w,h,left};
      }
    }
  }
}

function huntBadge(ctx,px,py,elite,color,whole) {
  ctx.save();
  ctx.translate(px,py);
  const radius=whole?9:7;
  ctx.lineJoin='round';
  ctx.beginPath();
  const sides=elite?10:5;
  for(let i=0;i<sides;i++) {
    const a=i*2*Math.PI/sides-Math.PI/2;
    const r=elite && i%2?radius*.54:radius;
    ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  ctx.closePath();
  ctx.strokeStyle='#171425';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle=elite?color:'#7e3329';ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();
  if(!elite) {
    ctx.scale(radius/9,radius/9);
    ctx.fillStyle='#fff0ce';
    for(const [x,y,r] of [[-3,-1,1.25],[0,-3,1.4],[3,-1,1.25],[0,2.5,2.8]]) {
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

function drawMarkers(ctx,items,x,y,scale,whole,player,occupied) {
  const {width,height}=ctx.canvas;
  const pins=items.map(item=>({...item,px:Math.round(x+item.x*scale),py:Math.round(y+item.y*scale)}))
    .filter(({px,py})=>px>=-6 && px<=width+6 && py>=-6 && py<=height+6);
  ctx.save();
  ctx.font=gameFont(13);
  ctx.textBaseline='middle';
  for (const pin of pins) {
    const {px,py,name,kind}=pin;
    const npc=kind==='npc';
    const hunt=kind==='hunt' || kind==='elite';
    const color=hunt?(kind==='elite'?'#dfbaff':'#ffad80'):npc?'#84ffce':'#ffda88';
    if (whole) {
      const nameWidth=ctx.measureText(name).width;
      let siteWidth=0;
      if(pin.siteName) {
        ctx.font=gameFont(11);
        siteWidth=ctx.measureText(pin.siteName).width;
        ctx.font=gameFont(13);
      }
      pin.label=labelPosition(pin,pins,Math.ceil(Math.max(nameWidth,siteWidth))+12,width,height,player,occupied);
    }
    if (pin.label) {
      const {l,top,w,h,left}=pin.label;
      if (top+h/2!==py) {
        ctx.beginPath();
        ctx.moveTo(px,py);
        ctx.lineTo(left?l+w:l,Math.min(top+h-4,Math.max(top+4,py)));
        ctx.strokeStyle=color;
        ctx.lineWidth=1.5;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.roundRect(l+.5,top+.5,w,h,5);
      ctx.fillStyle=hunt?(kind==='elite'?'#221a36f7':'#301f24f7'):'#0b212af2';
      ctx.fill();
      ctx.lineWidth=1;
      ctx.strokeStyle=color+'ad';
      ctx.stroke();
      ctx.fillStyle=color;
      ctx.fillText(name,l+6,top+11);
      if(pin.siteName) {
        ctx.font=gameFont(11);
        ctx.fillStyle='#f2e8dc';
        ctx.fillText(pin.siteName,l+6,top+26);
        ctx.font=gameFont(13);
      }
    }
    if(hunt) {
      huntBadge(ctx,px,py,kind==='elite',color,whole);
      continue;
    }
    ctx.beginPath();
    if (npc) ctx.arc(px,py,4,0,2*Math.PI);
    else {
      ctx.moveTo(px,py-5);
      ctx.lineTo(px+5,py);
      ctx.lineTo(px,py+5);
      ctx.lineTo(px-5,py);
      ctx.closePath();
    }
    ctx.fillStyle=color;
    ctx.strokeStyle='#0b212a';
    ctx.lineWidth=2;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  return pins;
}

// Chấm thần thức: quái săn tìm được bằng Thần Thức Tảo Quét.
function drawAlly(ctx,x,y,size,leader) {
  ctx.save();
  ctx.fillStyle=leader?'#ffd376':'#59ffcc';
  ctx.strokeStyle='#06242a';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(x,y-size);
  ctx.lineTo(x+size,y);
  ctx.lineTo(x,y+size);
  ctx.lineTo(x-size,y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawScanMarker(ctx, x, y, radius) {
  ctx.save();
  ctx.fillStyle = '#ff8f6b';
  ctx.strokeStyle = '#2a1410';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function createMinimap(miniCanvas, mapCanvas, getMarkers = () => []) {
  const mini = {ctx:miniCanvas.getContext('2d')};
  const overview = {ctx:mapCanvas.getContext('2d')};
  for(const view of [mini,overview]) {
    view.ctx.canvas.addEventListener?.('contextrestored',()=>{ view.previous=null; });
  }
  let world, raster, landmarks, mapId, revision;
  bossIcon.addEventListener('load', () => { mini.previous = null; overview.previous = null; });

  function setWorld(next,id=next?.id) {
    const state=next?.overviewRevision?.();
    if (next===world && mapId===id && state===revision) return;
    world=next;
    mapId=id;
    revision=state;
    raster=next?.createOverview?.() ?? next?.ground;
    overview.pins=[];
    landmarks=next?mapMarkers(id,next):[];
    for (const view of [mini, overview]) {
      view.previous = null;
      view.ctx.clearRect(0, 0, view.ctx.canvas.width, view.ctx.canvas.height);
    }
  }

  function drawView(view, hero, showWholeMap) {
    const {ctx, previous} = view;
    const {width, height} = ctx.canvas;
    const fogRevision=world.fog?.revision;
    const markers=getMarkers();
    const markerKey=markers.map(item=>`${item.kind}:${item.rank??''}:${item.leader?1:0}:${item.x|0},${item.y|0}`).join(';');
    if (previous?.x === hero.x && previous.y === hero.y && previous.direction === hero.direction &&
      previous.width === width && previous.height === height && previous.destination === hero.destination &&
      previous.fogRevision === fogRevision && previous.markerKey === markerKey) return;
    view.previous = {x:hero.x, y:hero.y, direction:hero.direction, width, height,destination:hero.destination,fogRevision,markerKey};

    const {mapWidth, mapHeight} = world;
    const span = Math.max(360, Math.min(520, Math.min(mapWidth, mapHeight) / 4));
    const localScale=Math.min(width,height)/span;
    const {x,y,scale}=showWholeMap ? overviewProjection(width,height,world)
      : {scale:localScale,x:width/2-hero.x*localScale,y:height/2-hero.y*localScale};
    ctx.fillStyle = '#203741';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    const detailed=mapId==='van-moc'||mapId==='xich-diem'||mapId==='thien-loi'||mapId==='dong-bang-mach';
    ctx.imageSmoothingQuality=showWholeMap&&detailed?'medium':'low';
    ctx.drawImage(raster, x, y, mapWidth * scale, mapHeight * scale);
    world.drawOverviewOverlay?.(ctx,x,y,scale,showWholeMap);
    world.fog?.draw(ctx,x,y,mapWidth*scale,mapHeight*scale);
    const visibleLandmarks=world.fog ? landmarks.filter(item=>world.fog.isExplored(item.x,item.y)) : landmarks;
    const player=showWholeMap && (mapId==='rung-tuyet'||detailed)?{x:x+hero.x*scale,y:y+hero.y*scale}:undefined;
    // Anchor label clearance to the initial patrols instead of letting a
    // moving monster continually displace a clickable destination.
    const occupied=showWholeMap&&world.minimapPatrols?.map(p=>({x:x+p.x*scale,y:y+p.y*scale}));
    view.pins=drawMarkers(ctx,visibleLandmarks,x,y,scale,showWholeMap,player,occupied);
    if(hero.destination && isExplored(hero.destination)) drawDestination(ctx,x+hero.destination.x*scale,y+hero.destination.y*scale);
    const hx=x+hero.x*scale,hy=y+hero.y*scale;
    const allySize=showWholeMap?7:12;
    let previousAlly;
    for (const marker of markers) {
      const px=x+marker.x*scale, py=y+marker.y*scale;
      if (px<-20 || px>width+20 || py<-20 || py>height+20) continue;
      if (marker.kind === 'ally') {
        // At a shared spawn, keep both diamonds clear of the player's arrow.
        let ax=px,ay=py;
        const gap=allySize*2;
        if (Math.hypot(px-hx,py-hy)<gap) {
          ax=hx+(previousAlly?.x<hx ? gap : -gap);
          ay=hy;
        } else if (previousAlly && Math.hypot(px-previousAlly.x,py-previousAlly.y)<gap) {
          ax+=px>hx?-gap:gap;
          if (Math.hypot(ax-hx,ay-hy)<gap) ay+=py>hy?gap:-gap;
        }
        drawAlly(ctx,ax,ay,allySize,marker.leader);
        previousAlly={x:ax,y:ay};
      }
      else if(marker.kind==='trialBoss'){
        ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI/4);
        ctx.fillStyle='#ab2228';ctx.strokeStyle='#ffdc78';ctx.lineWidth=2;
        ctx.fillRect(-6,-6,12,12);ctx.strokeRect(-6,-6,12,12);ctx.restore();
      }
      else if(marker.kind==='trial' || marker.kind==='last'){
        if((mapId==='xich-diem'||mapId==='thien-loi')&&marker.rank>0){
          // Preserve the gold colour for the final survivors. The outline
          // distinguishes the guardian from a patrol even in a tight pack.
          ctx.save();ctx.translate(px,py);
          const guard=marker.rank===2,r=guard?6:4.5;
          if(guard)ctx.rotate(Math.PI/4);
          ctx.lineWidth=2;ctx.strokeStyle='#1b1020';
          ctx.fillStyle=marker.kind==='last'?'#ffec63':guard?'#ffa040':'#d184ff';
          ctx.fillRect(-r,-r,2*r,2*r);ctx.strokeRect(-r,-r,2*r,2*r);
          ctx.fillStyle='#511729';ctx.fillRect(-r*.42,-r*.42,r*.84,r*.84);
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.arc(px,py,marker.kind==='last'?5:showWholeMap?3:2,0,2*Math.PI);
        ctx.strokeStyle='#191424';ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle=marker.kind==='last'?'#ffec63':['#ff7666','#d184ff','#ffc061'][marker.rank];
        ctx.fill();
      }
      else if (marker.kind === 'scan') drawScanMarker(ctx, px, py, showWholeMap ? 5 : 4);
      else drawBossMarker(ctx, px, py, showWholeMap ? 26 : 16);
    }
    drawPlayer(ctx, hero, x + hero.x * scale, y + hero.y * scale, showWholeMap ? 10 : 11);
  }

  function draw(hero, showOverview) {
    if (!raster || !hero) return;
    if (world.overviewRevision?.()!==revision) setWorld(world,mapId);
    drawView(mini, hero, false);
    if (showOverview) drawView(overview, hero, true);
  }

  function pointOnOverview(clientX,clientY) {
    if(!world || !raster) return null;
    const box=mapCanvas.getBoundingClientRect();
    const {width,height}=mapCanvas;
    const displayScale=Math.min(box.width/width,box.height/height);
    if(!displayScale) return null;
    const px=(clientX-box.left-(box.width-width*displayScale)/2)/displayScale;
    const py=(clientY-box.top-(box.height-height*displayScale)/2)/displayScale;
    for (const pin of overview.pins) {
      const box=pin.label;
      if (Math.hypot(px-pin.px,py-pin.py)<=(pin.siteName?11:6) || (box && px>=box.l && px<=box.l+box.w && py>=box.top && py<=box.top+box.h))
        return pin.target??{x:pin.x,y:pin.y};
    }
    const {x,y,scale}=overviewProjection(width,height,world);
    const point={x:(px-x)/scale,y:(py-y)/scale};
    return point.x>=0 && point.y>=0 && point.x<world.mapWidth && point.y<world.mapHeight ? point : null;
  }

  function overviewPosition(point) {
    if (!world) return;
    const box = mapCanvas.getBoundingClientRect();
    const {width,height} = mapCanvas;
    const displayScale = Math.min(box.width/width,box.height/height);
    const {x,y,scale} = overviewProjection(width,height,world);
    return {
      x:box.left + (box.width-width*displayScale)/2 + (x+point.x*scale)*displayScale,
      y:box.top + (box.height-height*displayScale)/2 + (y+point.y*scale)*displayScale
    };
  }

  function isExplored({x,y}) {
    return !world?.fog || world.fog.isExplored(x,y);
  }

  return {setWorld, draw, pointOnOverview, overviewPosition, isExplored};
}
