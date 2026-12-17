// Run in the browser console on the local game server after a sect layout change:
// (await import('/scripts/sect-overview.mjs')).downloadOverview()
// Save the result in assets/maps/tong-mon/. Keep actors and labels live.
import {maps} from '../src/maps/index.js';
import {canvas} from '../src/engine/pixels.js';
import {loadAtlases} from '../src/engine/assets.js';
import {createLand,mapWidth,mapHeight} from '../src/maps/tong-mon/layout.js';
import {createTerrainTileRenderer,tileSize} from '../src/maps/tong-mon/terrain.js';
import {createSealMotion,drawSealAltar,drawSealRune} from '../src/maps/tong-mon/seal-altar.js';
import {drawSealPaving} from '../src/maps/tong-mon/seal-array.js';
import {drawGateGround} from '../src/maps/tong-mon/ambience.js';
import {drawMoonDetails} from '../src/maps/tong-mon/moon-art.js';
import {drawMoonLantern} from '../src/maps/tong-mon/moon-lantern-art.js';
import {drawAstrolabe} from '../src/maps/tong-mon/astrolabe-art.js';
import {drawHerbValley} from '../src/maps/tong-mon/valley-art.js';
import {herbStepLayers} from '../src/maps/tong-mon/peak-inlays.js';
import {drawHerbPond} from '../src/maps/tong-mon/herb-pond-art.js';
import {drawMedicineKiln} from '../src/maps/tong-mon/medicine-kiln.js';
import {drawHerbLanterns} from '../src/maps/tong-mon/herb-lanterns.js';
import {drawHerbBanners} from '../src/maps/tong-mon/herb-banners.js';
import {drawIslandMarker,drawPoolMonument} from '../src/maps/tong-mon/island-art.js';
import {drawHerbCascades,drawOrchardPlinth,herbCascades} from '../src/maps/tong-mon/herb-island-effects.js';
import {drawSwordStele} from '../src/maps/tong-mon/van-kiem-garden.js';
import {drawSwordPonds,drawSwordWaterfall} from '../src/maps/tong-mon/water-art.js';
import {drawCourtPonds} from '../src/maps/tong-mon/court-ponds.js';
import {drawSwordCourt} from '../src/maps/tong-mon/van-kiem-court.js';
import {drawArchiveCourt} from '../src/maps/tong-mon/tang-van-court.js';
import {drawArchiveLantern} from '../src/maps/tong-mon/tang-van-lantern.js';
import {drawArchiveWater} from '../src/maps/tong-mon/tang-van-pond.js';
import {drawForecourt} from '../src/maps/tong-mon/court-inlays.js';
import {drawCourtBanner} from '../src/maps/tong-mon/gate-flags.js';
import {drawMountainLamp} from '../src/maps/tong-mon/gate-art.js';
import {drawSealWard,drawWallLights} from '../src/maps/tong-mon/seal-wards.js';
import {drawTowerSite} from '../src/tower/site-art.js';
import {drawTowerRails} from '../src/tower/court.js';

export async function buildOverview() {
  const map=maps.get('tong-mon');
  const {createMap}=await map.load();
  const {sectOverview,...sources}=map.assets;
  const assets=await loadAtlases(sources);
  const ctx=canvas(mapWidth,mapHeight).getContext('2d');
  const land=createLand();
  const tile=createTerrainTileRenderer(land,assets.sectHallMountain);
  for(let y=0;y<mapHeight;y+=tileSize) {
    for(let x=0;x<mapWidth;x+=tileSize) ctx.drawImage(tile(x/tileSize,y/tileSize),x,y);
  }
  drawTowerRails(ctx);
  const world=createMap(ctx,assets);
  // The floor and altar are separate from terrain and the gate sprite in play.
  const restingSeal=createSealMotion(),viewer={x:0,y:mapHeight};
  const light=restingSeal.lighting(true);
  drawGateGround(ctx);
  drawMoonDetails(ctx,world.objects.find(item=>item.style==='moon'));
  drawForecourt(ctx);
  drawSwordPonds(ctx,0,0,mapWidth,mapHeight,0,true);
  drawSwordCourt(ctx);
  drawCourtPonds(ctx,0,0,mapWidth,mapHeight,0,true);
  drawArchiveCourt(ctx,land);
  drawArchiveWater(ctx,0,true);
  drawHerbCascades(ctx,herbCascades(land),{x:0,y:0,width:mapWidth,height:mapHeight},0,true);
  drawHerbValley(ctx,land);
  for(const layer of herbStepLayers) layer.paint(ctx);
  drawHerbPond(ctx);
  const orchard=world.objects.find(o=>o.id==='van-diep');
  if(orchard) {
    const {x,y,seed,planter:{rx,ry,dy}}=orchard;
    drawOrchardPlinth(ctx,x,y+dy,rx,ry,seed);
  }
  drawSealPaving(ctx);
  drawWallLights(ctx,light,0);
  for(const item of world.objects) {
    const {image,x,y,w,h,type,size}=item;
    if(type==='herb-kiln') {
      drawMedicineKiln(ctx,item,0,true);
      continue;
    }
    if(type==='court-lamp' || (type==='lamp' && item.mountain)) drawMountainLamp(ctx,item,0,true);
    if(type==='island-marker' && item.theme==='herb') drawIslandMarker(ctx,item,0,false);
    if(type==='island-marker' && item.theme==='library') drawArchiveLantern(ctx,item,0,true);
    if(type==='pool-monument' && item.theme==='herb') drawPoolMonument(ctx,item,0,true);
    if(type==='waterfall') drawSwordWaterfall(ctx,item,0,true);
    if(type==='sword-stele') drawSwordStele(ctx,null,0,true);
    if(type==='court-banner') drawCourtBanner(ctx,item,0,true);
    if(type==='tower-lamp' || type==='sky-tower') {
      drawTowerSite(ctx,item,viewer,undefined,0,true);
      continue;
    }
    if(type==='seal-altar') drawSealAltar(ctx,viewer,light,0);
    if(type==='rune') drawSealRune(ctx,item,viewer,restingSeal,0,true);
    if(type==='seal-ward') {
      drawSealWard(ctx,item,viewer,light,0);
      continue;
    }
    if(type==='moon-light') drawMoonLantern(ctx,item,0,true);
    if(type==='astrolabe') drawAstrolabe(ctx,item,0,true);
    if(!image || type==='guide') continue;
    const anchor=item.anchor??(type==='tree'?7:8)*(size??1);
    ctx.drawImage(image,x+(item.spriteLeft??-w/2),y+anchor-h,w,h);
    if(item.style==='herb') {
      drawHerbBanners(ctx,0,true);
      drawHerbLanterns(ctx,0,true);
    }
    if(item.roofImage) ctx.drawImage(item.roofImage,x-w/2,y+anchor-h,w,h);
  }
  world.dispose();
  const output=canvas(mapWidth/2,mapHeight/2).getContext('2d');
  output.imageSmoothingQuality='high';
  output.drawImage(ctx.canvas,0,0,output.canvas.width,output.canvas.height);
  return output.canvas.toDataURL('image/webp',.91);
}

export async function downloadOverview() {
  const link=document.createElement('a');
  link.download='overview.webp';
  link.href=await buildOverview();
  link.click();
}
