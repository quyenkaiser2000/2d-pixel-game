import {directions} from '../characters/directions.js';
import {gameFont} from '../engine/game-font.js';
import {canvas} from '../engine/pixels.js';

const landmarkNames = {
  cave: 'Hang Tuyết Lang',
  shrine: 'Miếu đá',
  outpost: 'Trạm gác',
  hall: 'Võ quán',
  gateTop: 'Cổng võ quán'
};
const landmarkTypes = new Set(['gate', 'gateTop', 'hall', 'pavilion', 'tower', 'seal', 'cave', 'shrine', 'outpost', 'area']);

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

function makeRaster(world) {
  const {mapWidth, mapHeight} = world;
  const overview = world.ground ?? world.createOverview?.();
  if (!overview) return null;
  if (world.minimapMarkers) return overview;

  const scale = Math.min(1, 560 / Math.max(mapWidth, mapHeight));
  const art = canvas(Math.round(mapWidth * scale), Math.round(mapHeight * scale));
  const ctx = art.getContext('2d');
  ctx.drawImage(overview, 0, 0, art.width, art.height);

  // The terrain raster does not include trees drawn on the character layer.
  const snow = overview.dataset?.map === 'rung-tuyet';
  for (const item of world.objects ?? []) {
    if (item.type !== 'tree') continue;
    const x = Math.round(item.x * art.width / mapWidth);
    const y = Math.round(item.y * art.height / mapHeight);
    const size = Math.max(1, Math.round((item.size ?? 1) * scale * 8));
    ctx.fillStyle = snow ? '#4e696b' : '#38584a';
    ctx.fillRect(x - size, y, 2 * size + 1, size);
    ctx.fillStyle = snow ? '#c1d1d3' : '#668260';
    ctx.fillRect(x - Math.floor(size / 2), y - size, size + 1, size);
  }
  return art;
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

function drawLandmarks(ctx, landmarks, x, y, scale, showNames) {
  const labels = [];
  const {width, height} = ctx.canvas;
  const size = showNames ? 4 : 3;
  ctx.font = gameFont(12, 400);
  ctx.textBaseline = 'middle';
  for (const item of landmarks) {
    const px = Math.round(x + item.x * scale);
    const py = Math.round(y + item.y * scale);
    if (px < 0 || px > width || py < 0 || py > height) continue;
    ctx.beginPath();
    ctx.moveTo(px, py - size);
    ctx.lineTo(px + size, py);
    ctx.lineTo(px, py + size);
    ctx.lineTo(px - size, py);
    ctx.closePath();
    ctx.strokeStyle = '#1a3035';
    ctx.fillStyle = '#cfa979';
    ctx.stroke();
    ctx.fill();
    if (!showNames) continue;

    const labelWidth = Math.ceil(ctx.measureText(item.name).width);
    const left = Math.max(2, Math.min(px + size + 4, width - labelWidth - 8));
    const rect = {left, right:left + labelWidth + 6, top:py - 8, bottom:py + 8};
    if (rect.top < 0 || rect.bottom > height || labels.some(other =>
      other.left < rect.right && other.right > rect.left && other.top < rect.bottom && other.bottom > rect.top)) continue;
    labels.push(rect);
    ctx.fillStyle = '#1b3037e6';
    ctx.fillRect(left, rect.top, labelWidth + 6, 16);
    ctx.fillStyle = '#fff0d0';
    ctx.fillText(item.name, left + 3, py);
  }
}

// The sect has paired landmarks and NPCs only a few pixels apart on the overview.
function drawSectMarkers(ctx,items,x,y,scale,whole) {
  const {width,height}=ctx.canvas;
  const pins=items.map(item=>({...item,px:Math.round(x+item.x*scale),py:Math.round(y+item.y*scale)}))
    .filter(({px,py})=>px>=-6 && px<=width+6 && py>=-6 && py<=height+6);
  ctx.save();
  ctx.font=gameFont(13);
  ctx.textBaseline='middle';
  for (const pin of pins) {
    const {px,py,name,kind,left}=pin;
    const npc=kind==='npc';
    const color=npc?'#84ffce':'#ffda88';
    if (whole) {
      const w=Math.ceil(ctx.measureText(name).width)+12;
      const l=Math.max(1,Math.min(width-w-1,left?px-8-w:px+8));
      const top=py+pin.dy-10;
      if (pin.dy) {
        ctx.beginPath();
        ctx.moveTo(px,py);
        ctx.lineTo(left?l+w:l,top+10);
        ctx.strokeStyle=color;
        ctx.lineWidth=1.5;
        ctx.stroke();
      }
      pin.label={l,top,w};
      ctx.beginPath();
      ctx.roundRect(l+.5,top+.5,w,20,5);
      ctx.fillStyle='#0b212af2';
      ctx.fill();
      ctx.lineWidth=1;
      ctx.strokeStyle=color+'ad';
      ctx.stroke();
      ctx.fillStyle=color;
      ctx.fillText(name,l+6,top+11);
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

export function createMinimap(miniCanvas, mapCanvas, getMarkers = () => []) {
  const mini = {ctx:miniCanvas.getContext('2d')};
  const overview = {ctx:mapCanvas.getContext('2d')};
  let world, raster, landmarks;
  bossIcon.addEventListener('load', () => { mini.previous = null; overview.previous = null; });

  function setWorld(next) {
    if (next === world) return;
    world = next;
    raster = next ? makeRaster(next) : null;
    overview.pins = [];
    landmarks = next?.minimapMarkers ?? (next?.objects ?? []).filter(item => landmarkTypes.has(item.type)).flatMap(item => {
      const name = item.name ?? (item.style === 'moon' ? 'Nguyệt Đài' : landmarkNames[item.type]);
      return name ? [{x:item.x, y:item.y, name}] : [];
    });
    for (const view of [mini, overview]) {
      view.previous = null;
      view.ctx.canvas.classList.toggle('sect-map', !!next?.minimapMarkers);
      view.ctx.clearRect(0, 0, view.ctx.canvas.width, view.ctx.canvas.height);
    }
  }

  function drawView(view, hero, showWholeMap) {
    const {ctx, previous} = view;
    const {width, height} = ctx.canvas;
    const fogRevision=world.fog?.revision;
    const markers=getMarkers();
    const markerKey=markers.map(item=>`${item.x|0},${item.y|0}`).join(';');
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
    ctx.imageSmoothingEnabled = !!world.minimapMarkers;
    ctx.drawImage(raster, x, y, mapWidth * scale, mapHeight * scale);
    world.fog?.draw(ctx,x,y,mapWidth*scale,mapHeight*scale);
    const visibleLandmarks=world.fog ? landmarks.filter(item=>world.fog.isExplored(item.x,item.y)) : landmarks;
    if (world.minimapMarkers) view.pins=drawSectMarkers(ctx,visibleLandmarks,x,y,scale,showWholeMap);
    else drawLandmarks(ctx, visibleLandmarks, x, y, scale, showWholeMap);
    if(hero.destination && isExplored(hero.destination)) drawDestination(ctx,x+hero.destination.x*scale,y+hero.destination.y*scale);
    for (const marker of markers) {
      const px=x+marker.x*scale, py=y+marker.y*scale;
      if (px>=-20 && px<=width+20 && py>=-20 && py<=height+20) drawBossMarker(ctx, px, py, showWholeMap ? 26 : 16);
    }
    drawPlayer(ctx, hero, x + hero.x * scale, y + hero.y * scale, showWholeMap ? 10 : 11);
  }

  function draw(hero, showOverview) {
    if (!raster || !hero) return;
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
      const {l,top,w}=pin.label;
      if (Math.hypot(px-pin.px,py-pin.py)<=6 || (px>=l && px<=l+w && py>=top && py<=top+20))
        return {x:pin.x,y:pin.y};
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
