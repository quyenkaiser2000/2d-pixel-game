import {canvas, clamp, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';
import {snowWidth as mapWidth, snowHeight as mapHeight, createSnowTrails, dryCreekEdge,
  frozenCrossings, lakeEdge, landmarks, onFrozenCrossing, riverHalfWidth, snowLocation, trailSigns} from './snow-expansion.js';
import {drawGlacierCliff, onMountain, onWaterfallPool} from './snow-glacier.js';

export function createMap(ctx, plantBend) {
  const bridgeY=292;
  const random=randomFrom(3049);
  const range=(a,b)=>a+(b-a)*random();
  const pick=list=>list[Math.floor(random()*list.length)];

  function riverX(y) {
    return 251 + 39 * Math.sin(y / 101 + 0.7) + 14 * Math.sin(y / 49);
  }

  const trailDistance=createSnowTrails(riverX);
  const onIce=(x,y)=>lakeEdge(x,y)<.94;
  const leavesFootprint=(x,y)=>Math.abs(x-riverX(y))>=riverHalfWidth+6 && !onIce(x,y);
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

  function pathX(y) {
    return 538 - 62 * Math.sin((y - 115) / 115) + 27 * Math.sin(y / 49);
  }

  function terrainNoise(x, y) {
    return Math.sin(x * .044 + y * .026) * .40
      + Math.sin(y * .091 - x * .054) * .24
      + Math.sin(x * .119 + y * .138) * .12
      + Math.sin(x * .24 - y * .19) * .07;
  }

  const sceneryScale = 2;
  const ground = canvas(mapWidth*sceneryScale, mapHeight*sceneryScale);
  ground.dataset.map='rung-tuyet';
  const land = ground.getContext('2d');
  land.scale(sceneryScale,sceneryScale);

  function drawTerrain() {
    const picture = land.createImageData(mapWidth, mapHeight);
    const rgba = picture.data;
    const trailStep=3;
    const trailColumns=Math.ceil(mapWidth/trailStep);
    const trailRows=Math.ceil(mapHeight/trailStep);
    const trailDistances=new Float32Array(trailColumns*trailRows);
    for (let row=0;row<trailRows;row++) {
      for (let col=0;col<trailColumns;col++) {
        trailDistances[row*trailColumns+col]=trailDistance(col*trailStep,row*trailStep);
      }
    }
    for (let y = 0; y < mapHeight; y++) {
      const stream = riverX(y), path = pathX(y);
      const trailRow=Math.floor(y/trailStep)*trailColumns;
      const crossingDistance=Math.min(...frozenCrossings.map(crossing=>Math.abs(y-crossing)));
      for (let x = 0; x < mapWidth; x++) {
        const grain = terrainNoise(x & ~1, y & ~1);
        const drift = Math.sin(x*.032 + y*.073 + Math.sin(y*.039)*2) * .65
          + Math.sin(x*.018 - y*.046) * .35;
        const fleck = (((x * 739 ^ y * 1531 ^ (x * y * 71)) >>> 3) & 7) * .62 - 2;
        const bank = Math.abs(x-stream);
        const river = bank + grain * 5;
        const eastTrail = Math.abs(x - path);
        const westTrail = Math.hypot((x - 144) * .47, (y - 292 + Math.sin(x / 55) * 3) * 1.7);
        const crossingTrail = x < 560 ? Math.abs(y - bridgeY - Math.sin((x - 290) / 84) * 7) * 2.1 : 100;
        const trail = Math.min(eastTrail,crossingTrail,westTrail+8,trailDistances[trailRow+Math.floor(x/trailStep)]*1.18)
          + grain * 20;
        const light = Math.max(0,1-Math.hypot((x-413)/390,(y-280)/280));
        const shade = Math.floor(grain*9 + drift*4 + fleck) + light*8;
        let r = 218 + shade + light*8, g = 228 + shade + light*3, b = 233 + shade;
        if (bank > riverHalfWidth && bank < riverHalfWidth+14) {
          const lip = Math.max(0,1-Math.abs(bank-riverHalfWidth-3-grain*5)/5);
          r -= 12*lip; g -= 6*lip;
        }
        if (trail < 29) {
          const mix = clamp((29 - trail) / 10, 0, 1);
          r -= (12 + grain*6)*mix;
          g -= (16 + grain*6)*mix;
          b -= (18 + grain*5)*mix;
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

    for (let i = 0; i < 3200; i++) {
      const x = range(0, mapWidth), y = range(0, mapHeight);
      if (!leavesFootprint(x,y)) continue;
      pixel(land, x, y, range(1, 6), range(1, 2), pick(['#bed0d32c', '#9cafbf28', '#ffffff70', '#edf4ef']));
    }
    for (let i = 0; i < 375; i++) {
      const y = range(0, mapHeight), x = riverX(y) + range(-openRiverHalfWidth+4,openRiverHalfWidth-4);
      if (!atOpenRiver(x,y)) continue;
      pixel(land, x, y, range(1, 8), 1, pick(['#adcbd147', '#d0e2dc61', '#2d5a7787']));
    }
  }

  const objects = [];
  const rocks = [];
  const trees = [];
  const clearings = [[415,306,99],[583,205,67],[143,300,73],[554,475,67],
    [111,119,81],[600,83,67],[1130,147,101],[1205,335,97]];

  function treeArt(seed, snowy) {
    const art = canvas(98*sceneryScale, 130*sceneryScale);
    const g = art.getContext('2d');
    g.scale(sceneryScale,sceneryScale);
    const rnd = randomFrom(seed);
    const lean = (rnd()-.5)*13;
    const breadth = .83 + rnd()*.28;
    const crown = 95 + rnd()*18;
    const green = seed % 3 === 0
      ? ['#1c343d','#2c4a50','#3b625e','#547371']
      : ['#192e3d','#294650','#3b5c63','#54737a'];

    polygon(g,'#384348',[[42,124],[44,102],[45,27],[50,26],[52,98],[55,125],[50,126],[47,123]]);
    polygon(g,'#626760',[[46,119],[46,91],[48,72],[49,105],[49,124],[46,125]]);
    for (let i=0;i<20;i++) {
      const y=101+rnd()*24, x=44+rnd()*9;
      pixel(g,x,y,1,2+rnd()*5,i%3===0?'#8d8d7e':'#454b4c');
    }

    function branch(mid, y, span, sign, front) {
      const reach = span*(.67+rnd()*.39);
      const tip = 5+rnd()*5, lower = 14+rnd()*6, rag = rnd()*3;
      const shape = (color, points) => polygon(g,color,points.map(([x,z])=>[mid+x*sign,y+z]));
      shape(green[0], [[-4,-8],[6,0],[reach*.59,tip-4],[reach,tip+2],[reach-2,tip+4],
        [reach*.82,tip+3+rag],[reach*.85,lower-1],[reach*.69,lower-3],[reach*.68,lower+2],
        [reach*.52,lower],[reach*.44,lower+4],[reach*.37,lower-1],[reach*.14,lower+4],[-5,lower-2]]);
      shape(front ? green[2] : green[1], [[-3,-5],[6,1],[reach*.59,tip-2],[reach-1,tip+2],
        [reach*.54,tip+5],[reach*.45,lower],[reach*.3,lower-2],[reach*.13,lower+1],[-4,lower-4]]);
      const starts = [0,.24,.54,.76];
      for (let i=0;i<starts.length;i++) {
        if (i>0 && rnd()<.21) continue;
        const x = reach*starts[i], w = Math.max(3,reach*(.17+rnd()*.22));
        const z = x/reach*tip + (i===0 ? -2 : rnd()*4-1);
        const cap = 2+rnd()*4, drop = 1+rnd()*3.5;
        if (!snowy) continue;
        const lighter = front ? '#f1f3ed' : '#d7e4e9';
        shape('#8ba6bb',[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w+2,z+1],
          [x+w*.8,z+3],[x+w*.62,z+drop+3],[x+w*.4,z+2],[x+w*.12,z+drop+2],[x-2,z+2]]);
        shape(lighter,[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w,z+1],
          [x+w*.66,z+1],[x+w*.46,z+3],[x+w*.29,z+1],[x+w*.14,z+3],[x-1,z+2]]);
        if (front && i<3) shape('#fcfaf0',[[x+1,z-1],[x+w*.3,z-cap],[x+w*.71,z-cap+1],[x+w*.5,z],[x+2,z+1]]);
      }
      for (let i=0;i<8;i++) {
        const x=rnd()*reach*.82, yOffset=tip+3+rnd()*4-x/reach*3;
        pixel(g,mid+x*sign,y+yOffset,1+rnd()*2,1,i%3===0?green[3]:green[1]);
      }
    }

    for (let level=7;level>=0;level--) {
      const t=level/7;
      const y=12 + t*crown*.76 + (rnd()-.5)*4;
      const mid=49 + lean*(1-t);
      const spread=(8+t*31)*breadth;
      branch(mid,y,spread,-1,false);
      branch(mid,y+2-rnd()*6,spread,1,false);
      if (level>0 && rnd()<.84) branch(mid+2,y+5,spread*.61,rnd()<.43?-1:1,true);
    }
    const tip=49+lean;
    polygon(g,'#2a464f',[[tip,2],[tip+3,10],[tip+7,20],[tip+3,18],[tip-5,22],[tip-3,14]]);
    if (snowy) polygon(g,'#e7eeed',[[tip,2],[tip+2,9],[tip+3,12],[tip-1,11],[tip-4,16],[tip-2,8]]);
    return art;
  }

  const treeCoverLevels=8;
  const treeSprites=Array.from({length:18},(_,i)=>{
    const seed=i*113+7;
    const snowy=treeArt(seed,true), bare=treeArt(seed,false);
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
  });

  function addTree(x, y, size) {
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
    [[338,218,1.16],[362,129,.90],[562,240,1.03],[347,360,1.27],[567,382,1.25],
      [622,281,.94],[678,357,1.20],[477,190,1.01],[192,224,1.05],[187,371,1.16],
      [396,436,1.09],[661,182,1.02],[703,254,1.14],[420,103,1.11],[570,131,.88],
      [674,467,1.23],[419,503,1.13],[711,122,1.06]].forEach(([x,y,size])=>{
      if (lakeEdge(x,y)>1.10 && !onMountain(x,y,24) && leavesFootprint(x,y) && trailDistance(x,y)>25) addTree(x,y,size);
    });
    for (let y = 40; y < mapHeight; y += 47) {
      for (let x = 22; x < mapWidth; x += 47) {
        const tx = x + range(-17, 18), ty = y + range(-16, 16);
        const nearTree = trees.some((tree) => Math.hypot(tree.x - tx, (tree.y - ty) * 1.35) < 41);
        const inClearing = clearings.some(([cx,cy,r]) => Math.hypot(cx-tx, (cy-ty)*1.18) < r);
        const onTrail = (tx<580 && Math.abs(ty - bridgeY)<28) ||
          Math.abs(tx-pathX(ty))<27 || trailDistance(tx,ty)<29;
        if (!nearTree && !inClearing && !onTrail && lakeEdge(tx,ty)>1.18 &&
            dryCreekEdge(tx,ty)>32 && leavesFootprint(tx,ty) && !onMountain(tx,ty,32) && random()<.70) {
          addTree(tx, ty, range(.62, 1.13));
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
      if (lakeEdge(x,y)>1.01 && !onMountain(x,y,15) && leavesFootprint(x,y) && trailDistance(x,y)>18 &&
          !landmarks.some(item=>Math.abs(x-item.x)<item.rx && Math.abs(y-item.y)<item.ry)) addRock(x,y,size);
    });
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
    const detailRandom=randomFrom(9443);
    for (let i=0;i<660;i++) {
      const x=640+detailRandom()*530, y=55+detailRandom()*225;
      if (lakeEdge(x,y)>.79 || onMountain(x,y) || onWaterfallPool(x,y)) continue;
      const length=2+detailRandom()*14;
      pixel(land,x,y,length,1,i%3===0?'#e9f4f1a8':'#79b0c3a3');
    }
    for (const [x,y] of [[700,156],[744,145],[812,111],[860,179],[730,202],[887,135],
      [799,227],[905,236],[962,111],[996,152],[1038,196],[1085,180]]) {
      const crack=[[x-19,y+7],[x-8,y+5],[x,y],[x+13,y+3],[x+19,y-3]];
      for (let i=1;i<crack.length;i++) {
        const [ax,ay]=crack[i-1], [bx,by]=crack[i];
        detailLine(land,ax,ay,bx,by,'#6b9db5');
        detailLine(land,ax,ay+1,bx,by+1,'#e3f0ee');
      }
      detailLine(land,x,y,x+2,y-7,'#7ea9bd');
    }
    for (const y of frozenCrossings) {
      const x=riverX(y);
      for (let n=-riverHalfWidth;n<=riverHalfWidth;n+=9) {
        const dy=(n%3)*2;
        ellipse(land,'#698fa4',x+n,y+dy+1,5,3);
        ellipse(land,'#e1eeed',x+n,y+dy,4,2);
      }
    }
    for (let i=0;i<180;i++) {
      const x=1180+detailRandom()*176, y=513+detailRandom()*291;
      if (dryCreekEdge(x,y)>24) continue;
      const w=2+Math.floor(detailRandom()*4);
      pixel(land,x,y,w,2,i%3===0?'#edf2eb':'#85919a');
      pixel(land,x,y+2,w+1,1,'#667b88');
    }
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
    const points = [[-9,1],[1,-5],[12,-4],[19,-9],[28,-10],[26,-13],[38,-17],
      [36,-20],[48,-22],[45,-25],[56,-30],[61,-29],[56,-18],[49,-13],[49,-10],
      [35,-7],[37,-4],[24,0],[27,4],[15,5],[7,3]];
    polygon(land, '#758eaa62', points.map(([a,b]) => [x+a*s,y+b*s]));
    ellipse(land, '#516a8751', x+1, y+1, 13*s, 4*s);
  }

  function drawRock(g, rock) {
    const { x, y, size } = rock;
    const p = (color, points) => polygon(g, color, points.map(([a,b])=>[x+a*size,y+b*size]));
    p('#374e62', [[-17,-5],[-13,-14],[-4,-20],[9,-18],[17,-9],[18,-4],[12,1],[-2,4],[-13,0]]);
    p('#688197', [[-17,-5],[-8,-8],[-1,-5],[4,2],[-2,4],[-13,0]]);
    p('#aebfc8', [[-15,-8],[-13,-14],[-4,-20],[9,-18],[16,-11],[13,-7],[7,-5],[1,-7],[-4,-5],[-9,-7]]);
    p('#f4f4e9', [[-14,-10],[-12,-15],[-4,-20],[8,-18],[14,-12],[10,-10],[7,-11],[2,-9],[-4,-10],[-10,-9]]);
    p('#576e84', [[-6,-6],[-1,-7],[4,-5],[1,-3],[3,2],[-2,3],[-3,-1]]);
    p('#b8cad0', [[-15,-8],[-10,-9],[-7,-8],[-8,-6],[-12,-5],[-13,-7]]);
    p('#dbE6e4', [[1,-12],[5,-12],[8,-10],[6,-8],[2,-9],[0,-10]]);
    pixel(g, x-5*size, y-17*size, 4*size, 1, '#fff9ee');
    pixel(g, x+8*size, y-8*size, 3*size, 1, '#d0dce2');
  }

  function makeBridgeDeck() {
    const deck = canvas((bridgeHalfLength*2+3)*sceneryScale, 37*sceneryScale);
    const g = deck.getContext('2d');
    g.scale(sceneryScale,sceneryScale);
    g.translate(bridgeHalfLength, 17);
    const boards = ['#9a8270', '#af947b', '#a38a73', '#b69d80'];
    for (let x = -bridgeHalfLength; x < bridgeHalfLength; x += 4) {
      const top = -bridgeHalfWidth - Math.round(surfaceHeightAt(bridgeX+x+2, bridgeY));
      const bottom = top+bridgeHalfWidth*2;
      pixel(g,x,bottom,4,5,'#4e4543');
      pixel(g,x,bottom+1,4,1,'#775f50');
      pixel(g,x,top,4,bridgeHalfWidth*2,boards[((x+bridgeHalfLength)/4)%boards.length]);
      pixel(g,x+3,top,1,bridgeHalfWidth*2,'#766352');
      pixel(g,x,top,3,2,'#e1e4dc');
      pixel(g,x,bottom-2,3,1,'#645752');
      pixel(g,x+1,top+5,1,7,'#c7ae92');
    }
    return deck;
  }

  const bridgeDeck = makeBridgeDeck();

  function drawBridgeDeck() {
    ellipse(ctx,'#172b4b55',bridgeX+6,bridgeY+7,bridgeHalfLength,12);
    ellipse(ctx,'#192e453b',bridgeX+3,bridgeY+4,bridgeHalfLength-8,7);
    ctx.drawImage(bridgeDeck,bridgeX-bridgeHalfLength,bridgeY-17,
      bridgeDeck.width/sceneryScale,bridgeDeck.height/sceneryScale);
  }

  function drawBridgeRail(y) {
    const posts = [-36,-20,0,20,36].map(offset => {
      const x = bridgeX+offset;
      return [x,y-Math.round(surfaceHeightAt(x,y))];
    });
    for (let i=1;i<posts.length;i++) {
      const [x0,y0]=posts[i-1], [x1,y1]=posts[i];
      polygon(ctx,'#4d4140',[[x0,y0-11],[x1,y1-11],[x1,y1-6],[x0,y0-6]]);
      detailLine(ctx,x0,y0-11,x1,y1-11,'#e3e3d8');
      detailLine(ctx,x0,y0-9,x1,y1-9,'#a9876a');
    }
    for (const [x,foot] of posts) {
      pixel(ctx,x-2,foot-13,5,16,'#504343');
      pixel(ctx,x-1,foot-12,2,13,'#9b795f');
      pixel(ctx,x-2,foot-14,6,2,'#f3f1e7');
    }
  }
  drawTerrain();
  placeObjects();
  drawForestFloor();
  for (const tree of trees) drawTreeShadow(tree);
  for (const rock of rocks) ellipse(land, '#7f98ae55', rock.x + 9*rock.size, rock.y, 20*rock.size, 5*rock.size);
  for (const tree of trees) drawGrass(tree.x + range(-7, 10), tree.y + 2, 26, 20 * tree.size, false);
  for (let i = 0; i < 360; i++) {
    const x = range(8, mapWidth - 8), y = range(8, mapHeight - 8);
    if (Math.abs(x - pathX(y)) > 24 && Math.abs(y-bridgeY) > 18) drawGrass(x,y, range(3, 15), range(5, 13), true);
  }
  drawExpansionFloor();
  for (const [x,y,size] of [[382,270,.9],[411,356,1.1],[467,319,.88],[513,345,.84],
    [500,247,1.1],[325,285,.92],[552,292,.7],[198,310,1],[321,226,1],[594,330,1],
    [561,456,1.2],[625,222,1.1],[143,313,.84],[281,362,.9],[356,470,.86],
    [430,151,1.1],[695,389,1],[775,215,1],[119,422,1.1],[181,128,.84]]) {
    if (leavesFootprint(x,y)) objects.push({type:'shrub',x,y,size});
  }
  for (const [x,y,size] of [[418,308,.9],[424,328,1],[465,307,1.15],[477,325,1.25],
    [491,334,.86],[513,300,.85],[528,318,1.12],[389,305,1],[376,313,.8],
    [338,285,1.1],[324,296,.95],[310,258,1.1],[311,315,.9],[202,292,1.1],
    [192,306,.83],[580,451,1.2],[535,482,1],[419,193,.9],[495,224,1.14]]) {
    if (leavesFootprint(x,y)) objects.push({type:'tuft',x,y,size});
  }
  objects.push({type:'bridgeRail',x:bridgeX,y:bridgeY-bridgeHalfWidth},
    {type:'bridgeRail',x:bridgeX,y:bridgeY+bridgeHalfWidth});
  objects.push(...landmarks,...trailSigns);
  objects.sort((a,b) => a.y - b.y);
  const obstacles = trees.concat(rocks,landmarks);

  function canWalk(x, y) {
    if (x < 16 || x > mapWidth - 16 || y < 20 || y > mapHeight - 18) return false;
    if (onMountain(x,y,5) || onWaterfallPool(x,y)) return false;
    if (Math.abs(x-riverX(y))<riverHalfWidth && Math.abs(y-bridgeY)>7 && !onFrozenCrossing(y)) return false;
    for (const item of obstacles) {
      if (Math.abs(x-item.x)>item.rx+3 || Math.abs(y-item.y)>item.ry+3) continue;
      if (((x-item.x)/(item.rx+3))**2 + ((y-item.y)/(item.ry+3))**2 < 1) return false;
    }
    return true;
  }

  return {mapWidth, mapHeight, bridgeY, sceneryScale, ground, objects, treeCoverLevels, riverX, terrainNoise,
    surfaceHeightAt, drawBridgeDeck, drawBridgeRail, drawRock, drawShrub, detailLine, range, pick, canWalk,
    spawn:[445,316], leavesFootprint, onIce, snowLocation, atOpenRiver, riverHalfWidth};
}
