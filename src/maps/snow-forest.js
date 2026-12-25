import {arrivalHeight,arrivalGroundY,eastStair,atArrivalWall,insideCourt} from './snow-arrival-layout.js';
import {createSnowTransit} from './snow-transit.js';
import {drawPassBridge} from './snow-pass-bridge.js';
import {drawWinterShrub,drawWinterTuft} from './snow-brush.js';
import {paintHuntGround} from './snow-hunt-ground.js';
import {paintSnowfield} from './snowfield.js';
import {paintDrifts} from './snow-drift-art.js';
import {bankWidth,clearOfRiver,onPassBridge,openWidth,passBridge,riverX} from './snow-river.js';
import {onPaving,paintCourts} from './snow-court-art.js';
import {sealRuin, snowQuestCamps} from './snow-camp-layout.js';
import {drawSnowRock} from './snow-boulders.js';
import {obstacleQuery, placeWildRocks, valleyLayout, springRadius} from './snow-valley.js';
import {drawSnowScenery, paintValleyFloor} from './snow-valley-art.js';
import {drawSnowLandmark} from './snow-landmarks.js';
import {createSnowBridge} from './snow-bridge.js';
import {drawSnowIce} from './snow-ice.js';
import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {arrivalCourt,snowWidth as mapWidth, snowHeight as mapHeight, createSnowTrails, dryCreekEdge,
  lakeEdge, landmarks, onFrozenCrossing, riverHalfWidth, snowLocation, trailSigns} from './snow-expansion.js';
import {drawGlacierCliff, onMountain, onWaterfallPool} from './snow-glacier.js';
import {createConifers} from './snow-canopy.js';
import {wash} from './tong-mon/inlay-art.js';

export function createMap(ctx, plantBend) {
  const transit=createSnowTransit();
  const bridgeY=292;
  const random=randomFrom(3049);
  const range=(a,b)=>a+(b-a)*random();
  const pick=list=>list[Math.floor(random()*list.length)];

  const trailDistance=createSnowTrails(riverX), valley=valleyLayout();
  const onIce=(x,y)=>lakeEdge(x,y)<.94;
  const snowField=(x,y)=>Math.abs(x-riverX(y))>=bankWidth(y)+6 && !onPassBridge(x,y) && !onIce(x,y) &&
    (x<1840 || x>2200 || y<1060 || y>1260 || springRadius(x,y)>1.03);
  const leavesFootprint=(x,y)=>snowField(x,y) && !onPaving(x,y) && !onMountain(x,y) && !onWaterfallPool(x,y);
  const atOpenRiver=(x,y)=>y>=0 && y<mapHeight && Math.abs(x-riverX(y))<openWidth(y) && !onPassBridge(x,y) &&
    Math.abs(y-bridgeY)>13 && !onFrozenCrossing(y);

  const bridgeX = Math.round(riverX(bridgeY));
  const bridgeHalfLength = riverHalfWidth+12;
  const bridgeHalfWidth = 9;
  const bridgeHeight = 7;

  const bridgeLift=x=>bridgeHeight*clamp((bridgeHalfLength-Math.abs(x-bridgeX))/12,0,1);
  function surfaceHeightAt(x,y) {
    if(x>bridgeX+bridgeHalfLength) return arrivalHeight(x,y);
    return Math.abs(y-bridgeY)<=bridgeHalfWidth?bridgeLift(x):0;
  }

  function groundPointAt(x,y) {
    if(x>bridgeX+bridgeHalfLength) return {x,y:arrivalGroundY(x,y)};
    const bridgeGroundY=y+bridgeLift(x);
    return {x,y:Math.abs(bridgeGroundY-bridgeY)<=bridgeHalfWidth?bridgeGroundY:y};
  }

  function pathX(y) {
    return 538 - 62 * Math.sin((y - 115) / 115) + 27 * Math.sin(y / 49);
  }

  function terrainNoise(x, y) {
    return Math.sin(x * .044 + y * .026) * .40
      + Math.sin(y * .091 - x * .054) * .24
      + Math.sin(x * .119 + y * .138) * .12
      + Math.sin(x * .24 - y * .19) * .07;
  }

  // Keep the static layer below 4096 px per side. Trees and landmarks
  // have independent high-density sprite caches.
  const sceneryScale = 1.5;
  const ground = ctx ? canvas(mapWidth*sceneryScale, mapHeight*sceneryScale) : undefined;
  if (ground) {
    ground.dataset.map='rung-tuyet';
    ground.dataset.sceneryScale=String(sceneryScale);
  }
  const land = ground?.getContext('2d');
  land?.scale(sceneryScale,sceneryScale);

  const objects = [];
  const rocks = [];
  const trees = [];
  const clearings = [[415,306,99],[583,205,67],[143,300,73],[554,475,67],
    [111,119,81],[600,83,67],[1130,147,101],[1205,335,97]];

  const conifers=createConifers(Boolean(ctx));

  function addTree(x, y, size) {
    if(valley.coversView(x,y,size) || !clearOfRiver(x,y,12*size,10*size)) return;
    const roll=random();
    const item={type:'tree',x,y,size,ry:9*size,rx:9*size,widthScale:range(.81,1.16)};
    conifers.plant(item,roll,trees);
    trees.push(item);
    objects.push(item);
  }

  function drawRock(g,item) {
    if(!item.buried) drawSnowRock(g,item);
  }

  function addRock(x, y, size) {
    if(onPaving(x,y) || !clearOfRiver(x,y,16*size,8*size)) return;
    const item = { type: 'rock', x, y, size, ry: 7 * size, rx: 14 * size };
    // Keep both colliders when two nearby boulders share one footprint.
    item.buried=rocks.some(o=>Math.abs(o.x-x)<4 && Math.abs(o.y-y)<2 && o.size>=size);
    rocks.push(item);
    objects.push(item);
  }

  function placeObjects() {
    // Site the last pine below the landing after the grove has been seeded.
    // Skipping its random draw when the road moves would re-roll the forest.
    const [footX,footY]=eastStair.point(1,eastStair.width(1));
    const byLanding=(x,y)=>Math.abs(x-footX)<26 && Math.abs(y-footY)<15;
    [[338,218,1.16],[362,129,.90],[562,240,1.03],
      [622,281,.94],[678,357,1.20],[477,190,1.01],[192,224,1.05],
      [396,436,1.09],[661,182,1.02],[703,254,1.14],[420,103,1.11],[570,131,.88],
      [674,467,1.23],[419,503,1.13],[711,122,1.06]].forEach(([x,y,size])=>{
      if (!valley.reserved(x,y) && lakeEdge(x,y)>1.10 && !onMountain(x,y,24) && snowField(x,y) && trailDistance(x,y)>25) addTree(x,y,size);
    });
    for (let y = 40; y < mapHeight; y += 47) {
      for (let x = 22; x < mapWidth; x += 47) {
        const tx = x + range(-17, 18), ty = y + range(-16, 16);
        const nearTree = trees.some(tree => Math.abs(tree.y-ty)<31 && (tree.x-tx)**2+((tree.y-ty)*1.35)**2<41**2);
        const inClearing = clearings.some(([cx,cy,r]) => Math.hypot(cx-tx, (cy-ty)*1.18) < r);
        const onTrail = (tx<580 && Math.abs(ty - bridgeY)<28) ||
          (ty<800 && Math.abs(tx-pathX(ty))<27) || (!byLanding(tx,ty) && trailDistance(tx,ty)<32);
        const stand=Math.sin(tx*.013+ty*.015)*Math.sin(ty*.024-tx*.006);
        if (!nearTree && !inClearing && !onTrail && !valley.reserved(tx,ty,17) && lakeEdge(tx,ty)>1.18 &&
            dryCreekEdge(tx,ty)>32 && snowField(tx,ty) && !onMountain(tx,ty,32) && random()<.72+stand*.31) {
          addTree(tx, ty, range(.60, 1.32)+stand*.17);
        }
      }
    }
    [[365,253,.90],[632,315,.84],[520,358,.9],[204,258,.85],[493,277,.6],[374,325,.63],
      [429,458,.86],[151,355,1],[593,315,.56],[327,407,.77],[651,222,1],
      [293,167,.67],[246,432,.73],[336,517,1.06],[744,441,.91],[731,301,.74],
      [451,204,.55],[592,95,.79],[107,256,.9],[143,155,.7],
      [653,222,.79],[747,256,1.01],[927,228,1.12],[993,101,1.15],[1080,171,.91],
      [1178,176,1.14],[1017,352,.80],[1142,420,.83],[1331,469,1.05],[1222,561,.81],
      [1312,604,.92],[1231,707,1.03],[1194,856,1.09],[910,788,.98],[360,744,.91],
      [76,166,.97],[171,130,.77],[69,487,1.05]].forEach(([x,y,size])=>{
      if (!valley.reserved(x,y) && lakeEdge(x,y)>1.01 && !onMountain(x,y,15) && snowField(x,y) && trailDistance(x,y)>18 &&
          !landmarks.some(item=>Math.abs(x-item.x)<item.rx && Math.abs(y-item.y)<item.ry)) addRock(x,y,size);
    });
    placeWildRocks(addRock,(x,y)=> (x>1380 || y>870) && !valley.reserved(x,y,18) &&
      !onMountain(x,y,24) && snowField(x,y) && trailDistance(x,y)>35 &&
      ![trees,rocks].some(list=>list.some(o=>Math.abs(o.y-y)<22 && Math.abs(o.x-x)<36)));
    // A projected crown can cover the trail many steps north of its
    // root. Keep the outer needles but let the ruts show through.
    for(const tree of trees) {
      // Keep the roots of the pines behind the projected northern rim.
      const back=arrivalCourt.y-arrivalCourt.h;
      if(tree.y<back && insideCourt(arrivalCourt,tree.x,tree.y+arrivalCourt.rise,7)) {
        tree.y=Math.min(tree.y,back-arrivalCourt.rise-7);
      }
      for(let rise=25;rise<tree.size*108;rise+=8) {
        if(trailDistance(tree.x,tree.y-rise)<13) {
          tree.size=Math.min(tree.size,Math.max(.45,(rise-6)/108));
          break;
        }
      }
      if(tree.y>=1236 && tree.y<=1365 && Math.abs(tree.x-2020)<=69) {
        tree.size=Math.min(tree.size,(tree.y-1235)/128,.52);
      }
      // Clear the near landing even when only the crown crosses its lip.
      if(byLanding(tree.x,tree.y)) {
        tree.size=Math.min(.45,tree.size);
        tree.y=footY+10+tree.size*117;
      }
      tree.rx=tree.ry=9*tree.size;
    }
    objects.sort((a, b) => a.y - b.y);
  }

  function detailLine(g, x0, y0, x1, y1, color) {
    g.beginPath();
    g.moveTo(x0+.5,y0+.5);
    g.lineTo(x1+.5,y1+.5);
    g.strokeStyle=color;
    g.lineWidth=1;
    g.lineCap='square';
    g.stroke();
  }

  function drawGrass(x, y, n, size, light) {
    const count = Math.ceil(n*.55);
    for (let i=0;i<count;i++) {
      const a=range(0,Math.PI*2), d=Math.sqrt(random())*size;
      const gx=x+Math.cos(a)*d, gy=y+Math.sin(a)*d*.48;
      if (!leavesFootprint(gx,gy) || dryCreekEdge(gx,gy)<22) continue;
      const color=light ? pick(['#7f8573','#8d8d75','#9b967b','#74887e']) : pick(['#577375','#6f8176','#707b69','#465e63']);
      const h=Math.round(range(2,8)), side=random()<.5?-1:1;
      ellipse(land,'#7c909c40',gx+1,gy,3+h*.22,1.3);
      detailLine(land,gx,gy,gx+side,gy-h*.64,color);
      detailLine(land,gx+side,gy-h*.64,gx+side*2,gy-h,color);
      detailLine(land,gx,gy,gx-side*2,gy-h*.64,color);
      if (h>4) {
        detailLine(land,gx,gy,gx+side*4,gy-h*.55,color);
        pixel(land,gx+side*2,gy-h-1,2,1,light?'#c8b999':'#d8e1df');
        pixel(land,gx-side*2,gy-h*.64-1,1,1,'#e9eeeb');
      }
      pixel(land,gx-2,gy,3,1,'#f5f4e9');
    }
  }

  function drawForestFloor() {
    for (let i=0;i<1350;i++) {
      const x=range(5,mapWidth-5), y=range(3,mapHeight-6);
      const bank=Math.abs(x-riverX(y)), onTrail=trailDistance(x,y)<21;
      if (!leavesFootprint(x,y) || dryCreekEdge(x,y)<23 ||
          (Math.abs(y-bridgeY)<14 && bank<bridgeHalfLength+6)) continue;
      if (random()<.3 && !onTrail) {
        const w=range(4,15), h=range(1.5,4);
        polygon(land,'#95adbe46',[[x-w,y],[x-w*.35,y-h],[x+w*.35,y-h],[x+w,y],
          [x+w*.4,y+h],[x-w*.6,y+h*.4]]);
        polygon(land,'#faf8ed9e',[[x-w,y],[x-w*.43,y-h],[x+w*.35,y-h],[x+w*.69,y-1],[x+w*.18,y],[x-w*.4,y+1]]);
      } else {
        pixel(land,x,y,1+random()*3,1,pick(['#9fb1b64e','#a9a08f59','#5d6a6e31','#fffaf0aa']));
      }
    }

  }

  function drawExpansionFloor() {
    drawSnowIce(land,riverX,mapHeight,bridgeY);
    drawGlacierCliff(land);
  }

  function drawShrub(item) {
    drawWinterShrub(ctx,item,plantBend(item));
  }

  function plantUndergrowth() {
    // A separate seed keeps the obstacle map identical in a headless world.
    const rand=randomFrom(19534);
    for(let i=0;i<1090;i++) {
      const root=trees[i];
      const x=root?root.x+(rand()<.5?-1:1)*(12+rand()*15):rand()*mapWidth;
      const y=root?root.y+rand()*11:rand()*mapHeight;
      if(!leavesFootprint(x,y) || trailDistance(x,y)<20 || dryCreekEdge(x,y)<30 ||
        (x<515 && Math.abs(y-bridgeY)<22) || (root && rand()<.62) || valley.reserved(x,y)) continue;
      const type=rand()<(root ? .54 : .28)?'shrub':'tuft';
      const size=.59+rand()*.54;
      if(!atArrivalWall(x,y)) objects.push({type,x,y,size});
    }
  }

  const shadows=new WeakMap();
  function drawTreeShadow(tree) {
    const x = tree.x, y = tree.y, s = tree.size;
    land.save();
    land.translate(x,y);
    // Cast the crown down-slope from the trunk, then soften its contact patch.
    const source=tree.model.full;
    if(!shadows.has(source)) {
      const mask=canvas(86,117),g=mask.getContext('2d');
      g.drawImage(source,0,0,86,117);
      g.globalCompositeOperation='source-in';
      g.fillStyle='#2b477332';
      g.fillRect(0,0,86,117);
      shadows.set(source,mask);
    }
    land.save();
    land.transform(.55*s*tree.widthScale*tree.mirror,-.13*s*tree.mirror,-.53*s,-.24*s,0,0);
    land.drawImage(shadows.get(source),-43,-117*124/130);
    land.restore();
    land.rotate(.42);
    wash(land,22*s,0,56*s,17*s,'#3b5a8696');
    wash(land,2*s,0,19*s,8*s,'#2c496da8');
    land.restore();
  }


  const bridgeDeck=ctx ? createSnowBridge(bridgeHalfLength,bridgeHalfWidth,
    offset=>surfaceHeightAt(bridgeX+offset,bridgeY)) : undefined;

  function drawBridgeDeck(scene=ctx) {
    bridgeDeck.deck(scene,bridgeX,bridgeY);
    drawPassBridge(scene,passBridge.x,passBridge.y);
  }

  function drawBridgeRail(y,scene=ctx,time=0) {
    bridgeDeck.drawRail(scene,bridgeX,y,y<bridgeY,time);
  }
  // Bãi Phù Tàn mở sau khi rừng đã gieo: bỏ cây đá trong bãi và những tán che khuất bãi.
  function inRuin(item) {
    const dx=Math.abs(item.x-sealRuin.x),dy=item.y-sealRuin.y;
    if((dx/126)**2+(dy/96)**2<1) return true;
    return item.type==='tree' && dy>-8 && dy-55<item.size*101 && dx<80+item.size*33;
  }
  placeObjects();
  plantUndergrowth();
  for(let i=objects.length;i--;) if(inRuin(objects[i])) objects.splice(i,1);
  const blocked=obstacleQuery([...trees.filter(o=>!inRuin(o)),...rocks.filter(o=>!inRuin(o)),...landmarks,...valley.solids],mapWidth,mapHeight);
  if (ctx) {
    paintSnowfield(land,mapWidth,mapHeight,trailDistance);
    paintDrifts(land,{mapWidth,mapHeight,objects:[...objects,...valley.objects],trailDistance,leavesFootprint,riverX});
    drawForestFloor();
    paintHuntGround(land,trailDistance,leavesFootprint);
    paintValleyFloor(land,valley.objects,trailDistance,leavesFootprint,riverX,blocked);
    for (const tree of trees) if(!inRuin(tree)) drawTreeShadow(tree);
    for (const tree of trees) drawGrass(tree.x + range(-7, 10), tree.y + 2, 26, 20 * tree.size, false);
    for (let i = 0; i < 360; i++) {
      const x = range(8, mapWidth - 8), y = range(8, mapHeight - 8);
      if (trailDistance(x,y)>21 && (x>540 || Math.abs(y-bridgeY)>18)) drawGrass(x,y, range(3, 15), range(5, 13), true);
    }
    drawExpansionFloor();
  }
  for (const [x,y,size] of [[198,310,1],[312,213,1],
    [561,456,1.2],[625,222,1.1],[143,313,.84],[281,362,.9],[356,470,.86],
    [430,151,1.1],[695,389,1],[775,215,1],[119,422,1.1],[181,128,.84]]) {
    if (leavesFootprint(x,y) && !valley.reserved(x,y)) objects.push({type:'shrub',x,y,size});
  }
  for (const [x,y,size] of [[310,258,1.1],[202,292,1.1],[192,306,.83],
    [580,451,1.2],[535,482,1],[419,193,.9],[534,211,1.14]]) {
    if (leavesFootprint(x,y) && !valley.reserved(x,y)) objects.push({type:'tuft',x,y,size});
  }
  objects.push({type:'bridgeRail',x:bridgeX,y:bridgeY-bridgeHalfWidth},
    {type:'bridgeRail',x:bridgeX,y:bridgeY+bridgeHalfWidth});
  objects.push(...landmarks,...trailSigns,...valley.objects);
  objects.sort((a,b) => a.y - b.y);

  function canWalk(x, y, flight=false) {
    if (!(x>=16 && x<=mapWidth-16 && y>=20 && y<=mapHeight-18)) return false;
    if (onMountain(x,y,5) || onWaterfallPool(x,y)) return false;
    if(flight!==true) {
      if(atArrivalWall(x,y)) return false;
      const dx=Math.abs(x-passBridge.x);
      if(Math.abs(y-passBridge.y)<passBridge.halfLength-2 && dx>passBridge.halfWidth && dx<22) return false;
      if(Math.abs(x-riverX(y))<bankWidth(y) && Math.abs(y-bridgeY)>7 &&
        !onFrozenCrossing(y) && !onPassBridge(x,y)) return false;
    }
    return !blocked(x,y,flight===true);
  }

  function createOverview() {
    const overview=canvas(mapWidth,mapHeight),g=overview.getContext('2d');
    g.drawImage(ground,0,0,mapWidth,mapHeight);
    paintCourts(g);
    drawBridgeDeck(g);
    for(const item of objects) {
      const {type,y}=item;
      if(type==='tree') conifers.draw(g,item);
      else if(type==='rock') drawRock(g,item);
      else if(type==='shrub') drawWinterShrub(g,item,0);
      else if(type==='tuft') drawWinterTuft(g,item,0);
      else if(type==='bridgeRail') drawBridgeRail(y,g);
      else if(['shrine','outpost','sign'].includes(type)) drawSnowLandmark(g,item);
      else drawSnowScenery(g,item,0,true);
    }
    return overview;
  }

  return {createOverview,startTransit:transit.start,drawTransit:transit.draw,mapWidth, mapHeight, bridgeY, sceneryScale, ground, objects, trainingPosts:[], drawConifer:conifers.draw, riverX, terrainNoise, chapterCamps:snowQuestCamps,
    surfaceHeightAt, groundPointAt, drawBridgeDeck, drawBridgeRail, drawRock, drawShrub, drawSnowScenery, detailLine, range, pick, canWalk,
    wolfArena:{home:{x:885,y:172}, start:{x:700,y:172}, patrol:[{x:920,y:158},{x:850,y:186}], contains:(x,y)=>lakeEdge(x,y)<1},
    spawn:[arrivalCourt.x,arrivalCourt.y], leavesFootprint, onIce, snowLocation, atOpenRiver,riverHalfWidth,bankWidth,openWidth};
}
