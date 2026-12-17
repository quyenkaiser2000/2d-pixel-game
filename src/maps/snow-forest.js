import {snowQuestCamps} from './snow-camp-layout.js';
import {drawSnowRock as drawRock} from './snow-crags.js';
import {obstacleQuery, placeWildRocks, valleyLayout, springRadius} from './snow-valley.js';
import {drawSnowScenery, paintValleyFloor} from './snow-valley-art.js';
import {drawSnowLandmark} from './snow-landmarks.js';
import {createSnowBridge} from './snow-bridge.js';
import {drawSnowIce} from './snow-ice.js';
import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {snowWidth as mapWidth, snowHeight as mapHeight, createSnowTrails, dryCreekEdge,
  frozenCrossings, lakeEdge, landmarks, onFrozenCrossing, riverHalfWidth, snowLocation, trailSigns} from './snow-expansion.js';
import {drawGlacierCliff, onMountain, onWaterfallPool} from './snow-glacier.js';
import {coniferArt} from './snow-conifer.js';
import {createTrainingTargets} from '../npcs/training-target.js';
import {wash} from './tong-mon/inlay-art.js';

export function createMap(ctx, plantBend) {
  const bridgeY=292;
  const random=randomFrom(3049);
  const range=(a,b)=>a+(b-a)*random();
  const pick=list=>list[Math.floor(random()*list.length)];

  function riverX(y) {
    return 251 + 39 * Math.sin(y / 101 + 0.7) + 14 * Math.sin(y / 49);
  }

  const trailDistance=createSnowTrails(riverX), valley=valleyLayout();
  const onIce=(x,y)=>lakeEdge(x,y)<.94;
  const leavesFootprint=(x,y)=>Math.abs(x-riverX(y))>=riverHalfWidth+6 && !onIce(x,y) &&
    (x<1840 || x>2200 || y<1060 || y>1260 || springRadius(x,y)>1.03);
  const openRiverHalfWidth=riverHalfWidth*.61;
  const atOpenRiver=(x,y)=>y>=0 && y<mapHeight && Math.abs(x-riverX(y))<openRiverHalfWidth &&
    Math.abs(y-bridgeY)>13 && !onFrozenCrossing(y);

  const bridgeX = Math.round(riverX(bridgeY));
  const bridgeHalfLength = riverHalfWidth+12;
  const bridgeHalfWidth = 9;
  const bridgeHeight = 7;

  function surfaceHeightAt(x, y) {
    if (Math.abs(y - bridgeY) > bridgeHalfWidth) return 0;
    return bridgeHeight * clamp((bridgeHalfLength - Math.abs(x - bridgeX)) / 12, 0, 1);
  }

  function groundPointAt(x, y) {
    const bridgeGroundY = y + surfaceHeightAt(x, bridgeY);
    return {x, y:Math.abs(bridgeGroundY - bridgeY) <= bridgeHalfWidth ? bridgeGroundY : y};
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

  function drawTerrain() {
    const picture = land.createImageData(mapWidth, mapHeight);
    const rgba = picture.data;
    const trailStep=3;
    const trailColumns=Math.ceil(mapWidth/trailStep)+1;
    const trailRows=Math.ceil(mapHeight/trailStep)+1;
    const trailDistances=new Float32Array(trailColumns*trailRows);
    for (let row=0;row<trailRows;row++) {
      for (let col=0;col<trailColumns;col++) {
        trailDistances[row*trailColumns+col]=trailDistance(col*trailStep,row*trailStep);
      }
    }
    const grainRow=new Float32Array(mapWidth);
    for (let y = 0; y < mapHeight; y++) {
      const stream = riverX(y), path = pathX(y);
      const trailRow=Math.floor(y/trailStep)*trailColumns;
      const dy=(y%trailStep)/trailStep;
      const wind=y*.073+Math.sin(y*.039)*2;
      if(!(y&1)) for(let x=0;x<mapWidth;x+=2) grainRow[x]=terrainNoise(x,y);
      const crossingDistance=Math.min(...frozenCrossings.map(crossing=>Math.abs(y-crossing)));
      for (let x = 0; x < mapWidth; x++) {
        const grain = grainRow[x & ~1];
        const drift = Math.sin(x*.032 + wind) * .65
          + Math.sin(x*.018 - y*.046) * .35;
        const fleck = (((x * 739 ^ y * 1531 ^ (x * y * 71)) >>> 3) & 7) * .62 - 2;
        const bank = Math.abs(x-stream);
        const river = bank + grain * 5;
        const eastTrail = y<895 ? Math.abs(x-path)+Math.max(0,y-760)*.31 : 100;
        const westTrail = x<250 && y<350 ? Math.hypot((x - 144) * .47, (y - 292 + Math.sin(x / 55) * 3) * 1.7) : 100;
        const crossingTrail = x < 560 ? Math.abs(y - bridgeY - Math.sin((x - 290) / 84) * 7) * 2.1 : 100;
        const key=trailRow+Math.floor(x/trailStep),dx=x%trailStep/trailStep,bottom=key+trailColumns;
        const d=(trailDistances[key]*(1-dx)+trailDistances[key+1]*dx)*(1-dy)
          +(trailDistances[bottom]*(1-dx)+trailDistances[bottom+1]*dx)*dy;
        const trail = Math.min(eastTrail,crossingTrail,westTrail+8,d*1.18) + grain * 7 + drift*2;
        const light = Math.max(0,1-((x-413)/390)**2-((y-280)/280)**2);
        const hollow=Math.max(0,1-((x-2105)/490)**2-((y-1305)/392)**2);
        const shade = Math.floor(grain*12 + drift*6 + fleck) + light*8;
        let r = 196+shade+light*7+hollow*14, g = 216+shade+hollow*8, b = 231+shade;
        if (bank > riverHalfWidth && bank < riverHalfWidth+14) {
          const lip = Math.max(0,1-Math.abs(bank-riverHalfWidth-3-grain*5)/5);
          r -= 12*lip; g -= 6*lip;
        }
        if (trail < 29) {
          const mix=clamp((26-trail)/13,0,1);
          const lip=clamp(1-Math.abs(trail-25)/5,0,1);
          const snow=Math.max(0,grain+.6*drift);
          r+=lip*14-(29-snow*22)*mix;
          g+=lip*12-(37-snow*23)*mix;
          b+=lip*10-(46-snow*29)*mix;
        }
        const ice=lakeEdge(x,y)+grain*.13;
        const creek=dryCreekEdge(x,y)+grain*4;
        if (ice<1.06) {
          const rim=clamp((ice-.83)*4,0,1);
          const band=Math.sin(x*.041-y*.09+grain*2)*4;
          r=118+shade+rim*82+band;
          g=170+shade+rim*39+band;
          b=198+shade+rim*26+band;
        } else if (creek<29) {
          const depth=clamp((29-creek)/15,0,1);
          r-=depth*32;
          g-=depth*43;
          b-=depth*48;
        }
        if (river < riverHalfWidth) {
          const edge = Math.sin(y * .09) * 1.5 + terrainNoise(x, y) * 3;
          if (river > riverHalfWidth*.85 + edge) {
            r=187+shade; g=211+shade; b=224+shade;
          } else if (river > openRiverHalfWidth + edge) {
            r = 129 + shade; g = 172 + shade; b = 196 + shade;
          } else {
            const depth = Math.max(0, 1-river/openRiverHalfWidth);
            const ripple = Math.sin(x*.09 + y*.45) * Math.sin(y*.19) * 6;
            r = 67 + grain*23 - depth*21 + ripple;
            g = 113 + grain*27 - depth*28 + ripple;
            b = 136 + grain*27 - depth*27 + ripple;
          }
          if (crossingDistance<19) {
            const frost=clamp((14-crossingDistance+grain*4+Math.sin(x*.085)*2)/5,0,1);
            r+=(173+shade-r)*frost;
            g+=(205+shade-g)*frost;
            b+=(216+shade-b)*frost;
          }
        }
        const i = (y * mapWidth + x) * 4;
        rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255;
      }
    }
    const terrain=canvas(mapWidth,mapHeight);
    terrain.getContext('2d').putImageData(picture,0,0);
    land.drawImage(terrain,0,0);

  }

  function scatterTerrain() {
    const paint = land ? (...args) => pixel(land, ...args) : () => {};
    for (let i = 0; i < 3200; i++) {
      const x = range(0, mapWidth), y = range(0, mapHeight);
      if (!leavesFootprint(x,y)) continue;
      paint(x, y, range(1, 6), range(1, 2), pick(['#bed0d32c', '#9cafbf28', '#ffffff70', '#edf4ef']));
    }
    for (let i = 0; i < 375; i++) {
      const y = range(0, mapHeight), x = riverX(y) + range(-openRiverHalfWidth+4,openRiverHalfWidth-4);
      if (!atOpenRiver(x,y)) continue;
      paint(x, y, range(1, 8), 1, pick(['#adcbd147', '#d0e2dc61', '#2d5a7787']));
    }
  }

  const objects = [];
  const rocks = [];
  const trees = [];
  const clearings = [[415,306,99],[583,205,67],[143,300,73],[554,475,67],
    [111,119,81],[600,83,67],[1130,147,101],[1205,335,97]];

  const treeCoverLevels=8;
  const treeSprites=ctx ? Array.from({length:18},(_,i)=>{
    const seed=i*113+7;
    const snowy=coniferArt(seed,true,2), bare=coniferArt(seed,false,2);
    const covers=[snowy];
    for (let j=1;j<treeCoverLevels;j++) {
      const blend=canvas(snowy.width,snowy.height), g=blend.getContext('2d');
      g.globalAlpha=1-j/treeCoverLevels;
      g.drawImage(snowy,0,0);
      g.globalCompositeOperation='lighter';
      g.globalAlpha=j/treeCoverLevels;
      g.drawImage(bare,0,0);
      covers.push(blend);
    }
    covers.push(bare);
    return covers;
  }) : Array(18).fill(undefined);

  function addTree(x, y, size) {
    if(valley.coversView(x,y,size)) return;
    const item = { type: 'tree', x, y, size, covers: pick(treeSprites), ry: 9 * size, rx: 9 * size, widthScale: range(.89,1.13) };
    trees.push(item);
    objects.push(item);
  }

  function addRock(x, y, size) {
    const item = { type: 'rock', x, y, size, ry: 7 * size, rx: 14 * size };
    rocks.push(item);
    objects.push(item);
  }

  function placeObjects() {
    [[338,218,1.16],[362,129,.90],[562,240,1.03],
      [622,281,.94],[678,357,1.20],[477,190,1.01],[192,224,1.05],
      [396,436,1.09],[661,182,1.02],[703,254,1.14],[420,103,1.11],[570,131,.88],
      [674,467,1.23],[419,503,1.13],[711,122,1.06]].forEach(([x,y,size])=>{
      if (!valley.reserved(x,y) && lakeEdge(x,y)>1.10 && !onMountain(x,y,24) && leavesFootprint(x,y) && trailDistance(x,y)>25) addTree(x,y,size);
    });
    for (let y = 40; y < mapHeight; y += 47) {
      for (let x = 22; x < mapWidth; x += 47) {
        const tx = x + range(-17, 18), ty = y + range(-16, 16);
        const nearTree = trees.some(tree => Math.abs(tree.y-ty)<31 && (tree.x-tx)**2+((tree.y-ty)*1.35)**2<41**2);
        const inClearing = clearings.some(([cx,cy,r]) => Math.hypot(cx-tx, (cy-ty)*1.18) < r);
        const onTrail = (tx<580 && Math.abs(ty - bridgeY)<28) ||
          (ty<800 && Math.abs(tx-pathX(ty))<27) || trailDistance(tx,ty)<32;
        const stand=Math.sin(tx*.013+ty*.015)*Math.sin(ty*.024-tx*.006);
        if (!nearTree && !inClearing && !onTrail && !valley.reserved(tx,ty,17) && lakeEdge(tx,ty)>1.18 &&
            dryCreekEdge(tx,ty)>32 && leavesFootprint(tx,ty) && !onMountain(tx,ty,32) && random()<.72+stand*.31) {
          addTree(tx, ty, range(.60, 1.32)+stand*.17);
        }
      }
    }
    [[365,253,.90],[628,339,1],[520,358,.9],[204,258,.85],[493,277,.6],[374,325,.63],
      [429,458,.86],[151,355,1],[593,315,.56],[327,407,.77],[651,222,1],
      [293,167,.67],[246,432,.73],[336,517,1.06],[744,441,.91],[731,301,.74],
      [451,204,.55],[592,95,.79],[107,256,.9],[143,155,.7],
      [653,222,.79],[747,256,1.01],[927,228,1.12],[993,101,1.15],[1080,171,.91],
      [1178,176,1.14],[1017,352,.80],[1142,420,.83],[1331,469,1.05],[1222,561,.81],
      [1312,604,.92],[1231,707,1.03],[1194,856,1.09],[910,788,.98],[360,744,.91],
      [76,166,.97],[171,130,.77],[69,487,1.05]].forEach(([x,y,size])=>{
      if (!valley.reserved(x,y) && lakeEdge(x,y)>1.01 && !onMountain(x,y,15) && leavesFootprint(x,y) && trailDistance(x,y)>18 &&
          !landmarks.some(item=>Math.abs(x-item.x)<item.rx && Math.abs(y-item.y)<item.ry)) addRock(x,y,size);
    });
    placeWildRocks(addRock,(x,y)=> (x>1380 || y>870) && !valley.reserved(x,y,18) &&
      !onMountain(x,y,24) && leavesFootprint(x,y) && trailDistance(x,y)>35 &&
      ![trees,rocks].some(list=>list.some(o=>Math.abs(o.y-y)<22 && Math.abs(o.x-x)<36)));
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
      const bank=Math.abs(x-riverX(y)), onTrail=Math.abs(x-pathX(y))<21;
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
    for (let i=0;i<270;i++) {
      const y=range(5,mapHeight-5);
      if (Math.abs(y-bridgeY)<15 || onFrozenCrossing(y)) continue;
      const sign=random()<.5?-1:1, x=riverX(y)+sign*range(openRiverHalfWidth+2,riverHalfWidth-1);
      const w=range(2,8), h=range(1,3);
      polygon(land,'#c1d9e3',[[x-w,y],[x-w*.4,y-h],[x+w*.72,y-h],[x+w,y],[x+w*.25,y+h],[x-w*.48,y+h]]);
      pixel(land,x-w*.5,y-h,w*.85,1,'#e0eaeb');
    }
  }

  function drawExpansionFloor() {
    drawSnowIce(land,riverX,mapHeight,bridgeY);
    for (let i=0;i<13;i++) {
      const x=142-Math.max(0,i-4)*3+(i%2===0?-3:3), y=279-i*10;
      ellipse(land,'#8fa9bb',x,y+2,2.5,2);
      for (const dx of [-2,0,2]) pixel(land,x+dx,y,1,1,'#8fa9bb');
    }
    drawGlacierCliff(land);
  }

  function drawShrub(item) {
    const {x,y,size} = item;
    ellipse(ctx,'#7b92a665',x+2,y,11*size,3*size);
    const sway=plantBend(item)*16;
    const stems=[[-8,-9,-5,-7],[-3,-15,-3,-9],[2,-12,6,-15],[8,-10,5,-5],[-10,-5,-8,-4]];
    for (const [a,b,c,d] of stems) {
      const jointX=x+a*size*.48+sway*.3, jointY=y+b*size*.46;
      detailLine(ctx,x,y,jointX,jointY,'#655b57');
      detailLine(ctx,jointX,jointY,x+a*size+sway,y+b*size,'#837067');
      detailLine(ctx,jointX,jointY,x+c*size+sway,y+d*size,'#987c70');
      pixel(ctx,x+a*size+sway,y+b*size,2,1,'#f5f4e9');
      if (a===2 || a===-3) pixel(ctx,x+c*size+sway,y+d*size,2,2,'#aa6258');
    }
    pixel(ctx,x-4*size,y,8*size,1,'#f1f3eb');
  }

  function drawTreeShadow(tree) {
    const x = tree.x, y = tree.y, s = tree.size;
    land.save();
    land.translate(x,y);
    land.rotate(.42);
    wash(land,22*s,0,56*s,17*s,'#3b5a8696');
    wash(land,2*s,0,19*s,8*s,'#2c496da8');
    land.restore();
  }


  const bridgeDeck=ctx ? createSnowBridge(bridgeHalfLength,bridgeHalfWidth,
    offset=>surfaceHeightAt(bridgeX+offset,bridgeY)) : undefined;

  function drawBridgeDeck(scene=ctx) {
    bridgeDeck.deck(scene,bridgeX,bridgeY);
  }

  function drawBridgeRail(y,scene=ctx,time=0) {
    bridgeDeck.drawRail(scene,bridgeX,y,y<bridgeY,time);
  }
  if (ctx) drawTerrain();
  scatterTerrain();
  placeObjects();
  if (ctx) {
    drawForestFloor();
    paintValleyFloor(land,valley.objects,trailDistance,leavesFootprint);
    for (const tree of trees) drawTreeShadow(tree);
    for (const rock of rocks) ellipse(land, '#7f98ae55', rock.x + 9*rock.size, rock.y, 20*rock.size, 5*rock.size);
    for (const tree of trees) drawGrass(tree.x + range(-7, 10), tree.y + 2, 26, 20 * tree.size, false);
    for (let i = 0; i < 360; i++) {
      const x = range(8, mapWidth - 8), y = range(8, mapHeight - 8);
      if (Math.abs(x - pathX(y)) > 24 && Math.abs(y-bridgeY) > 18) drawGrass(x,y, range(3, 15), range(5, 13), true);
    }
    drawExpansionFloor();
  }
  for (const [x,y,size] of [[382,270,.9],[411,356,1.1],[467,319,.88],[513,345,.84],
    [500,247,1.1],[325,285,.92],[552,292,.7],[198,310,1],[321,226,1],[594,330,1],
    [561,456,1.2],[625,222,1.1],[143,313,.84],[281,362,.9],[356,470,.86],
    [430,151,1.1],[695,389,1],[775,215,1],[119,422,1.1],[181,128,.84]]) {
    if (leavesFootprint(x,y) && !valley.reserved(x,y)) objects.push({type:'shrub',x,y,size});
  }
  for (const [x,y,size] of [[418,308,.9],[424,328,1],[465,307,1.15],[477,325,1.25],
    [491,334,.86],[513,300,.85],[528,318,1.12],[389,305,1],[376,313,.8],
    [338,285,1.1],[324,296,.95],[310,258,1.1],[311,315,.9],[202,292,1.1],
    [192,306,.83],[580,451,1.2],[535,482,1],[419,193,.9],[495,224,1.14]]) {
    if (leavesFootprint(x,y) && !valley.reserved(x,y)) objects.push({type:'tuft',x,y,size});
  }
  objects.push({type:'bridgeRail',x:bridgeX,y:bridgeY-bridgeHalfWidth},
    {type:'bridgeRail',x:bridgeX,y:bridgeY+bridgeHalfWidth});
  const trainingPosts=createTrainingTargets([[395,316],[495,316],[445,258],[445,377]],'snow');
  objects.push(...landmarks,...trailSigns,...trainingPosts,...valley.objects);
  objects.sort((a,b) => a.y - b.y);
  const blocked=obstacleQuery([...trees,...rocks,...landmarks,...valley.solids],mapWidth,mapHeight);

  function canWalk(x, y, flight=false) {
    if (!(x>=16 && x<=mapWidth-16 && y>=20 && y<=mapHeight-18)) return false;
    if (onMountain(x,y,5) || onWaterfallPool(x,y)) return false;
    if (flight!==true && Math.abs(x-riverX(y))<riverHalfWidth && Math.abs(y-bridgeY)>7 && !onFrozenCrossing(y)) return false;
    return !blocked(x,y,flight===true);
  }

  function createOverview() {
    const overview=canvas(mapWidth,mapHeight),g=overview.getContext('2d');
    g.drawImage(ground,0,0,mapWidth,mapHeight);
    drawBridgeDeck(g);
    for(const item of objects) {
      const {type,x,y,size}=item;
      if(type==='tree') {
        const w=86*size*item.widthScale,h=117*size;
        g.drawImage(item.covers[0],x-w/2,y-h*.95,w,h);
      } else if(type==='rock') drawRock(g,item);
      else if(type==='bridgeRail') drawBridgeRail(y,g);
      else if(['cave','shrine','outpost'].includes(type)) drawSnowLandmark(g,item);
      else drawSnowScenery(g,item,0,true);
    }
    return overview;
  }

  return {createOverview,mapWidth, mapHeight, bridgeY, sceneryScale, ground, objects, trainingPosts, treeCoverLevels, riverX, terrainNoise, chapterCamps:snowQuestCamps,
    surfaceHeightAt, groundPointAt, drawBridgeDeck, drawBridgeRail, drawRock, drawShrub, drawSnowScenery, detailLine, range, pick, canWalk,
    wolfArena:{home:{x:885,y:172}, start:{x:700,y:172}, patrol:[{x:920,y:158},{x:850,y:186}], contains:(x,y)=>lakeEdge(x,y)<1},
    spawn:[445,316], leavesFootprint, onIce, snowLocation, atOpenRiver, riverHalfWidth};
}
