import {cameraRecoil} from '../effects/sword-response.js';
import {kheTrucLayout,kheTrucCanWalk,kheWaterAt as waterAt,kheTerrainNoise as terrainNoise} from './khe-truc-layout.js';
import { canvas, canvasViewport, clamp, detailLine, ellipse, pixel, polygon, randomFrom } from '../engine/pixels.js';
import { plantBend } from '../effects/plant-motion.js';
import { createTrainingTargets, drawTarget, drawTrainingDamage } from '../npcs/training-target.js';
import {groundBranches,groundBySite} from '../characters/mount-stable.js';
import {drawWildTiger} from '../characters/tiger-art.js';
import {deerFormationDepth,drawWildDeer} from '../characters/deer-art.js';
import {craneFlockGuide,craneRoutes,craneSites,craneProfile} from '../characters/crane.js';
import {drawWildCrane} from '../characters/crane-flight-art.js';
import {presence} from '../net/presence.js';
import {createWildCraneView} from './wild-crane-view.js';
import { mountZoomTarget } from './mount-camera.js';
import {paintKheTrucGround, finishKheTrucPaving} from './khe-truc-paving.js';
import {drawKheTrucGardens} from './khe-truc-gardens.js';
import {createKheTrucFurnishings} from './khe-truc-furnishings.js';
import {createKheTrucPennant, createKheTrucWallArt, paintKheTrucHorizon} from './khe-truc-architecture.js';

export function createMap(ctx, atlases) {
  const mapWidth = 1280, mapHeight = 900;

  const random = randomFrom(3049);

  const range = (a, b) => a + (b - a) * random();

  const pick = (list) => list[Math.floor(random() * list.length)];

  const layout=kheTrucLayout;

  const ground=canvas(mapWidth,mapHeight),land=ground.getContext('2d');
  ground.dataset.map='khe-truc';

  const objects=[],solids=[];
  const flockView=createWildCraneView();
  const wildCranes=()=>flockView(presence.me()?.wildCranes,performance.now());

  const hallLights=[.436,.564];

  const furnishings=createKheTrucFurnishings();
  const walls=new Map();
  const lanternGlow=canvas(52,52);
  const lightCtx=lanternGlow.getContext('2d');
  const warmLight=lightCtx.createRadialGradient(26,26,0,26,26,26);
  warmLight.addColorStop(0,'#ffc77959');
  warmLight.addColorStop(1,'#ffaa5900');
  lightCtx.fillStyle=warmLight;
  lightCtx.fillRect(0,0,52,52);

  function contact(x,y,w,depth=6) {
    ellipse(land,'#3c4a3f38',x+w*.24,y+depth*.32,w,depth);
    ellipse(land,'#313b333e',x,y,w*.65,depth*.54);
  }

  function prop(type,x,y,w,h,paint,rect=null) {
    const art=canvas(w,h);
    paint(art.getContext('2d'),w,h);
    objects.push({type,x,y,w,h,art});
    if(rect) solids.push(rect);
  }

  function hall() {
    const [x,y,w,h]=layout.hall;
    contact(x+13,y,w*.47,13);
    polygon(land,'#34484343',[[x-w*.42,y-2],[x+w*.43,y-2],[x+w*.51,y+13],[x-w*.33,y+16]]);
    objects.push({type:'hall',x,y,w,h,art:atlases.hall});
    solids.push([x-w*.41,y-59,w*.82,59]);
  }

  function wall(x,y,w,h,side=false) {
    const variation=(Math.floor(x/43)+Math.floor(y/39))%4;
    const key=[w,h,variation,side].join(':');
    if(!walls.has(key)) walls.set(key,createKheTrucWallArt(w,h,variation,side));
    contact(x,y,w*.48,4);
    const art=walls.get(key);
    if(side || y<layout.bounds[1]) land.drawImage(art,Math.round(x-w/2),y-h);
    else objects.push({type:'wall',x,y,w,h,art});
    solids.push([x-w/2,y-(side?11:7),w,side?14:9]);
  }

  function lantern(x,y) {
    const art=y>570||x>824?furnishings.sideLantern:furnishings.lantern;
    castShadow(x,y,56,6,0,.18);
    objects.push({type:'prop',x,y:y+6,w:art.width,h:art.height,art,glow:[0,-39]});
    solids.push([x-6,y-4,12,7]);
  }

  function gate() {
    const x=layout.spawn[0],y=layout.gateY;
    contact(x,y,74,9);
    // A closed pair of timber leaves occupies the opening against the inner boundary.
    prop('gateDoor',x,y-3,84,52,(g,w,h)=>{
      pixel(g,0,0,w,h,'#3e322d');
      for(const a of [3,43]) {
        pixel(g,a,3,38,47,'#74533a');
        for(let j=0;j<7;j++) {
          pixel(g,a+j*5,3,1,46,'#4c392e');
          pixel(g,a+j*5+1,5,1,42,'#96714c');
        }
        for(const t of [13,34]) {
          pixel(g,a,t,38,4,'#4c3b31');
          pixel(g,a,t,38,1,'#aa8253');
        }
      }
      ellipse(g,'#c4a46c',35,27,2,3);ellipse(g,'#c4a46c',48,27,2,3);
    },[x-43,y-26,86,23]);
    objects.push({type:'gateTop',x,y,w:166,h:112,art:atlases.gate});
    solids.push([x-66,y-25,26,28],[x+40,y-25,26,28]);
  }

  function pineArt(seed, full) {
    const art = canvas(98, 130);
    const g = art.getContext('2d');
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
        if (!full) continue;
        const lighter = front ? '#a5ae78' : '#788b69';
        shape('#4a6b58',[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w+2,z+1],
          [x+w*.8,z+3],[x+w*.62,z+drop+3],[x+w*.4,z+2],[x+w*.12,z+drop+2],[x-2,z+2]]);
        shape(lighter,[[x-1,z],[x+w*.3,z-cap],[x+w*.83,z-cap+1],[x+w,z+1],
          [x+w*.66,z+1],[x+w*.46,z+3],[x+w*.29,z+1],[x+w*.14,z+3],[x-1,z+2]]);
        if (front && i<3) shape('#c3bd86',[[x+1,z-1],[x+w*.3,z-cap],[x+w*.71,z-cap+1],[x+w*.5,z],[x+2,z+1]]);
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
    if (full) polygon(g,'#a8ad79',[[tip,2],[tip+2,9],[tip+3,12],[tip-1,11],[tip-4,16],[tip-2,8]]);
    return art;
  }

  const pineSprites=Array.from({length:8},(_,i)=>[pineArt(7+i*113,true),pineArt(7+i*113,false)]);

  function castShadow(x,y,h,w=7,blob=0,a=.2){
    const dx=h*.62,dy=-h*.26;
    polygon(land,`rgba(34,48,60,${a})`,[[x-w,y+1],[x+w,y+1],[x+dx+w*.35,y+dy],[x+dx-w*.35,y+dy-1]]);
    if(blob) ellipse(land,`rgba(34,48,60,${a*.9})`,x+dx,y+dy,blob,blob*.46);
  }

  function treeShadow(x,y,s){
    const pts=[[-9,1],[1,-5],[12,-4],[19,-9],[28,-10],[26,-13],[38,-17],[36,-20],[48,-22],[45,-25],[56,-30],[61,-29],[56,-18],[49,-13],[49,-10],[35,-7],[37,-4],[24,0],[27,4],[15,5],[7,3]];
    polygon(land,'#3a4a5a55',pts.map(([a,b])=>[x+a*s*1.25,y+b*s*1.25]));
    ellipse(land,'#2c3a4a44',x+1,y+1,13*s,4*s);
  }

  function pine(x,y,s,i) {
    treeShadow(x,y,s);
    s*=1.12;const w=Math.round(86*s),h=Math.round(117*s);
    contact(x,y,s*21,s*6);
    objects.push({type:'tree',x,y,w,h,covers:pineSprites[i%pineSprites.length]});
    solids.push([x-9*s,y-4*s,18*s,8*s]);
  }

  function rock(x,y,s) {
    castShadow(x,y,26*s,8*s,9*s,.16);
    contact(x,y,17*s,5*s);
    prop('rock',x,y,Math.round(36*s),Math.round(24*s),(g,w,h)=>{
      const p=(color,pts)=>polygon(g,color,pts.map(([a,b])=>[w*a,h*b]));
      p('#52635c',[[.05,.78],[.17,.27],[.38,.05],[.75,.11],[.92,.42],[.98,.76],[.78,.97],[.28,.94]]);
      p('#8c9481',[[.11,.66],[.19,.27],[.39,.07],[.76,.15],[.86,.39],[.57,.56],[.32,.75]]);
      p('#acaa8a',[[.2,.28],[.39,.07],[.68,.15],[.54,.27],[.36,.29]]);
      p('#697453',[[.65,.51],[.81,.31],[.9,.41],[.84,.59],[.74,.64]]);
      p('#617064',[[.27,.47],[.45,.39],[.63,.48],[.56,.53],[.37,.54]]);
      p('#a3a487',[[.23,.29],[.32,.19],[.47,.16],[.54,.23],[.36,.24]]);
      detailLine(g,w*.37,h*.47,w*.59,h*.31,'#727b6a');
      pixel(g,w*.55,h*.25,w*.17,1,'#b0ac8c');
      pixel(g,w*.62,h*.65,w*.18,1,'#435951');

    },s>.65?[x-10*s,y-5*s,20*s,8*s]:null);
  }

  function equipment(type,x,y) {
    const c=y<580?furnishings[type]:type==='rack'?furnishings.sideRack:furnishings.sideDrum;
    castShadow(x,y,type==='rack'?58:46,type==='rack'?30:24,type==='rack'?0:20);
    objects.push({type:'prop',x,y:y+8,w:c.width,h:c.height,art:c});
    solids.push(type==='rack'?[x-34,y-7,68,10]:[x-30,y-8,60,10]);
  }

  function maple(x,y,scale,seed) {
    const w=Math.round(123*scale),h=Math.round(102*scale);
    const rng=randomFrom(seed);
    contact(x,y,w*.42,h*.105);
    polygon(land,'#344d373d',[[x-10,y],[x+10,y-5],[x+62*scale,y+9],[x+41*scale,y+17],[x+10,y+7]]);
    prop('maple',x,y,w,h,(g,w,h)=>{
      const p=(fill,pts)=>polygon(g,fill,pts.map(([a,b])=>[w*a,h*b]));
      p('#3e342d',[[.42,.98],[.46,.87],[.47,.61],[.29,.35],[.33,.33],[.5,.54],[.61,.37],[.65,.38],[.55,.66],[.55,.92],[.62,1],[.55,.98],[.49,1]]);
      p('#8b6845',[[.46,.95],[.49,.63],[.37,.45],[.39,.42],[.52,.61],[.51,.88],[.55,.95]]);
      for(const [cx,cy,r] of [[.50,.50,.24],[.22,.46,.16],[.78,.46,.16],[.32,.32,.20],[.68,.32,.20],[.50,.24,.22],[.40,.14,.14],[.60,.14,.14]]) {
        p('#4c4f38',[[cx-r,cy],[cx-r*.65,cy-r*.8],[cx+.03,cy-r],[cx+r*.8,cy-r*.55],[cx+r,cy],[cx+r*.58,cy+r*.56],[cx-r*.28,cy+r*.68]]);
        for(let i=0;i<110;i++) {
          const t=rng()*6.283,d=Math.sqrt(rng())*r;
          const a=cx+Math.cos(t)*d,b=cy+Math.sin(t)*d*.69;
          const palette=['#666340','#87764a','#a18a53','#bc9a5d','#d8ad69'];
          const c=palette[Math.min(4,Math.floor(rng()*3+(b<cy?1.6:0)))];
          p(c,[[a-.016,b],[a-.004,b-.015],[a+.017,b-.009],[a+.029,b+.007],[a+.004,b+.012]]);
        }
      }
    },[x-8,y-4,16,8]);
  }

  function buildMap() {
    paintKheTrucGround(land,layout,waterAt,terrainNoise);
    paintKheTrucHorizon(land);
    finishKheTrucPaving(land,layout);
    objects.push(...drawKheTrucGardens(land,layout,waterAt));
    for(const [x,mirror] of [[445,false],[835,true],[569,false],[711,true]]) {
      const y=x===445||x===835?256:836;
      const art=createKheTrucPennant(mirror);
      contact(x,y-6,9,3);
      objects.push({type:'prop',x,y,w:art.width,h:art.height,art});
    }
    hall();
    // The wall line defines the entire map frame.
    for(let y=279;y<=870;y+=49) {wall(28,y,20,56,true);wall(1252,y,20,56,true);}
    // Connected north frontage: the hall and both wings sit in the same continuous wall.
    for(let x=43;x-42<mapWidth;x+=83) wall(x,229,85,106);
    for(let x=43;x<=541;x+=83) wall(x,884,85,41);
    for(let x=739;x<mapWidth;x+=83) wall(x,884,85,41);
    gate();
    for(const [i,[x,y,s]] of [[207,400,.84],[264,378,.72],[211,483,1.04],[354,396,.77],
      [1159,435,.74],[191,778,.73],[343,793,.80],[952,792,.82],[1091,790,.83],[180,320,.95],[372,330,.9],[1140,700,.95],[170,720,.9]].entries()) pine(x,y,s,i);
    for(const [x,y,s] of [[179,394,.81],[226,322,.67],[354,476,.91],[334,494,.68],
      [915,446,.92],[947,367,.80],[1030,370,.71],[1070,409,.81],[1046,475,.85],
      [952,478,.81],[159,759,.91],[353,804,.77],[908,754,.7],[1099,802,.9]]) rock(x,y,s);
    maple(311,482,.93,783);
    maple(1162,490,.68,852);
    maple(268,801,.88,899);
    maple(1024,796,.82,921);
    equipment('rack',867,262); equipment('drum',448,376);
    equipment('rack',466,664); equipment('drum',836,698);
    for(const [x,y] of [[489,452],[791,452],[589,512],[691,512],[849,404],
      [475,596],[806,596],[479,776],[801,776],[548,826],[733,826],
      [159,248],[390,248],[1120,248],[465,252],[815,252]]) lantern(x,y);
  }

  function drawObject(item, time, hero, snowOpacity, reducedEffects, wildLock) {
    if (item.type==='wild-crane') {
      if (wildLock===item.id) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(item.x,item.y+1,17,6.5,0,0,Math.PI*2);
        ctx.fillStyle='#a8323957';
        ctx.fill();
        ctx.strokeStyle='#3e2024';
        ctx.lineWidth=3.6;
        ctx.stroke();
        ctx.strokeStyle='#ff6558';
        ctx.lineWidth=1.6;
        ctx.stroke();
        ctx.restore();
      } else ellipse(ctx,'#283e4560',item.x,item.y,15,4);
      if (item.kind==='tiger') drawWildTiger(ctx,atlases.sonTiger,item,time,reducedEffects.matches);
      else if (item.kind==='deer') drawWildDeer(ctx,atlases.sonDeer,item,time,reducedEffects.matches);
      else drawWildCrane(ctx,atlases.craneBody,item,time,reducedEffects.matches);
      return;
    }
    if(item.type==='target') {drawTarget(ctx,item,reducedEffects.matches);return;}
    const {x,y,w,h}=item;
    const left=Math.round(x-w/2),top=Math.round(y-h);
    const covers=item.type==='tree';
    let lean=covers?plantBend(item, reducedEffects.matches)*.16:0;
    if(covers) {
      const bed=layout.beds.find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
      if(bed) lean=clamp(lean,(bed[0]+2-left)/h,(bed[0]+bed[2]-left-w-2)/h);
    }
    const occludes=Math.abs(hero.x-x)<w*.49 && (item.type==='gateTop'
      ? hero.y<y && hero.y-12>top
      : y>hero.y && hero.y-12>top);
    const art=covers?item.covers[item.snowLoss && snowOpacity(item.snowLoss)>.56?1:0]:item.art;
    ctx.save();
    if(occludes) ctx.globalAlpha=.45;
    ctx.translate(Math.round(x),Math.round(y));
    if(lean) ctx.transform(1,0,-lean,1,0,0);
    ctx.drawImage(art,left-Math.round(x),top-Math.round(y),w,h);
    if(item.type==='hall') {
      for(const lamp of hallLights) ctx.drawImage(lanternGlow,(lamp-.5)*w-15,-h*.318-15,30,30);
    }
    if(item.glow){
      const [gx,gy]=item.glow;
      const fl=reducedEffects.matches ? 1 : .9+.1*Math.sin(time*6+x);
      ctx.globalAlpha*=fl;
      ctx.drawImage(lanternGlow,gx-26,gy-26);
    }
    ctx.restore();
  }

  buildMap();
  const injuredCrane=craneSites.find(site=>site.id==='hac-linh-vu');
  objects.push({...injuredCrane,type:'wild-crane',wounded:true,d:-1,w:46,h:69});
  for (const guide of [craneFlockGuide,...groundBranches.filter(b=>b.map==='khe-truc').map(branch=>branch.flockGuide)]) prop('flock-sign',guide.x,guide.y,94,42,(g,w,h)=>{
    pixel(g,17,12,4,h-12,'#4f3c2d');
    pixel(g,w-21,12,4,h-12,'#4f3c2d');
    pixel(g,17,13,1,h-14,'#9c8053');
    pixel(g,w-21,13,1,h-14,'#9c8053');
    polygon(g,'#c7a46e',[[3,14],[10,7],[w-10,7],[w-3,14],[w-3,27],[w-10,32],[10,32],[3,27]]);
    polygon(g,'#324748',[[5,15],[11,9],[w-11,9],[w-5,15],[w-5,26],[w-11,30],[11,30],[5,26]]);
    g.fillStyle='#fff0c9';
    g.textAlign='center';
    g.font='bold 12px Lora, Georgia, serif';
    g.fillText(guide.name,w/2,23);
  });
  const taskSites=[...craneSites.filter(site=>!site.route),...groundBranches.filter(b=>b.map==='khe-truc').flatMap(branch=>branch.sites)];

  const canWalk=(x,y)=>kheTrucCanWalk(x,y) &&
    !solids.some(([a,b,w,h])=>x>a-2&&x<a+w+2&&y>b-2&&y<b+h+2);
  const spawn = layout.spawn;

  const trainingPosts = createTrainingTargets([[590,358],[690,358],[640,298],[640,418],[585,687],[695,687]],'bamboo');
  objects.push(...trainingPosts);
  objects.sort((a,b)=>a.y-b.y);

  const environment = {
    palette: {
      cloudLight: ['#d8c49f','#d4be91'], cloudShadow:'#887a5d', cloudMid:'#b9a47a',
      traceDark:'#7c725e', traceMid:'#a18c6b', traceLight:'#d7c49e', traceGrain:'#bba779',
      dustShadow:'#beaa78', dustLight:'#dfc79a'
    },
    exposeSurface: (r,g,b) => [r*.84,g*.85,b*.86],
    showsGroundTrace: (x,y) => !waterAt(x,y,3) && !solids.some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h),
    rippleOrigin: (x,y) => waterAt(x,y,-5) && waterAt(x,y) ? [x,y] : undefined,
    emitsWindDust: canWalk,
    showsWindTrace: canWalk,
    showsRipple: (x,y) => waterAt(x,y,-2)
  };

  function createRenderer({hero, feet}, character, effects, manualZoom=()=>1, lockedWildCrane=()=>undefined) {
    const {drawDashGhosts, drawAfterimages, drawHero} = character;
    const {reducedEffects, windWaves, drawExposedGround, drawWaterRipples, traceSnow, drawCombatMotes, drawPowder, snowOpacity} = effects;
    let {width:screenWidth,height:screenHeight} = canvasViewport(ctx);
    const snow = Array.from({length: 24}, () => ({
      x: range(0,screenWidth), y: range(0,screenHeight), speed: range(9,26),
      opacity: range(.27,.87), size: pick([1,1,1,1,2,2,3,4]), phase: range(0,Math.PI*2)
    }));

    const waterLights=Array.from({length:32},()=>({x:range(layout.pond.x-layout.pond.rx,layout.pond.x+layout.pond.rx),y:range(layout.pond.y-layout.pond.ry,layout.pond.y+layout.pond.ry),phase:range(0,6.28)}));

    const hallFraming=()=>clamp((473-hero.y)/112,0,1)*clamp((370-Math.abs(hero.x-640))/178,0,1);
    const seekZoom=framing=>(.94-.15*framing)*mountZoomTarget(hero);
    const minZoom=()=>Math.max(screenWidth/mapWidth,screenHeight/(mapHeight-layout.northView));
    const frame=(width,height,framing)=>{
      const depth=deerFormationDepth(hero.mounted);
      const lead=76+18*framing;
      // Keep the front of the seal above the hotbar even at maximum zoom.
      const offset=depth ? Math.min(lead,height*.24-depth) : lead;
      return [clamp(hero.x-width/2,0,mapWidth-width),
        clamp(hero.y-height/2-offset,layout.northView,mapHeight-height)];
    };
    const startingFraming=hallFraming();
    let zoom=Math.max(minZoom(),seekZoom(startingFraming)*manualZoom(0,reducedEffects.matches));
    let [cameraX,cameraY]=frame(screenWidth/zoom,screenHeight/zoom,startingFraming);

    function drawWindMark({x,y},pulse) {
      ellipse(ctx,'#447e725a',x,y+1,19,7);
      ellipse(ctx,'#76dbc851',x,y,17+pulse,6);
      detailLine(ctx,x-9,y+2,x+5,y-4,'#ccf2d199');
      detailLine(ctx,x-2,y+3,x+8,y-1,'#ccf2d17d');
    }

    function drawScene(dt, time) {
      const viewport = canvasViewport(ctx);
      if (viewport.width !== screenWidth || viewport.height !== screenHeight) {
        for (const flake of snow) {
          flake.x *= viewport.width / screenWidth;
          flake.y *= viewport.height / screenHeight;
        }
        ({width:screenWidth,height:screenHeight} = viewport);
      }
      const reduced=reducedEffects.matches;
      const framing=hallFraming(),ease=reduced?1:-Math.expm1(-6*dt);
      const targetZoom=seekZoom(framing)*manualZoom(dt,reduced);
      zoom=Math.max(minZoom(),zoom+(targetZoom-zoom)*ease);
      const width=Math.min(mapWidth,screenWidth/zoom),height=Math.min(mapHeight-layout.northView,screenHeight/zoom);
      const [targetX,targetY]=frame(width,height,framing);
      cameraX+=(targetX-cameraX)*ease;
      cameraY+=(targetY-cameraY)*ease;
      // As in Liên Vụ Đàm, align the camera to pixels of the canvas, not the world.
      const density=ctx.getTransform().a*zoom;
      const recoil=cameraRecoil(effects,density,'axis');
      const left=clamp(Math.round((cameraX+recoil.x)*density),
        0,Math.floor((mapWidth-width)*density));
      const top=clamp(Math.round((cameraY+recoil.y)*density),
        Math.ceil(layout.northView*density),Math.floor((mapHeight-height)*density));
      const cx=left/density,cy=top/density;
      const sourceX=Math.floor(cx),sourceY=Math.floor(cy);
      const sourceWidth=Math.min(mapWidth,Math.ceil(cx+width))-sourceX;
      const sourceHeight=Math.min(mapHeight,Math.ceil(cy+height))-sourceY;
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-left,-top);
      ctx.drawImage(ground,sourceX,sourceY,sourceWidth,sourceHeight,sourceX,sourceY,sourceWidth,sourceHeight);
      drawExposedGround(cx,cy,width,height);
      const pond=layout.pond;
      if(!reducedEffects.matches && pond.x+pond.rx>=cx && pond.x-pond.rx<=cx+width &&
          pond.y+pond.ry>=cy && pond.y-pond.ry<=cy+height) {
        for(const glint of waterLights) {
          const x=glint.x+Math.sin(time*.65+glint.phase)*9,y=glint.y+Math.sin(time*.72+glint.phase)*3;
          if(!waterAt(x,y,-3)) continue;
          ctx.globalAlpha=.25+.18*Math.sin(time*2+glint.phase);
          pixel(ctx,x,y,3+(glint.x%4),1,'#d4dfad');
        }
        ctx.globalAlpha=1;
      }
      drawWaterRipples();
      const bird=craneProfile(hero.player);
      const pulse=reducedEffects.matches?0:Math.sin(time*3.2);
      for(const route of craneRoutes) {
        if(!(bird?.tier>=route.tier) || (route.escort && route.escort!==bird.escort)) continue;
        drawWindMark(route,pulse);
        drawWindMark(route.to,pulse);
      }
      let nearestSite, distance=72;
      for (const site of taskSites) {
        const branch=groundBySite(site);
        if (branch && !branch.visibleSite(site,branch.activeRecord(hero.player))) continue;
        const nearby=Math.hypot(hero.x-site.x,hero.y-site.y);
        if (nearby>90) continue;
        ellipse(ctx,'#213f3ae2',site.x,site.y-2,7,4);
        polygon(ctx,'#a7dfca',[[site.x,site.y-6],[site.x+4,site.y-2],[site.x,site.y+2],[site.x-4,site.y-2]]);
        if (nearby<distance) { nearestSite=site; distance=nearby; }
      }
      for (const wave of windWaves) if (wave.age < wave.life) traceSnow(wave);
      for (const foot of feet) {
        foot.age += dt;
        if (foot.age > 10) continue;
        ctx.save();
        ctx.translate(Math.round(foot.x),Math.round(foot.y));
        ctx.rotate(foot.angle);
        ctx.globalAlpha = .57 * (1-foot.age/10);
        pixel(ctx,-2,-2,3,4,'#819bb2');
        pixel(ctx,-1,-2,2,2,'#637f9d');
        ctx.restore();
      }
      const expired = feet.findIndex((foot)=>foot.age <= 10);
      if (expired < 0) feet.length = 0;
      else if (expired > 0) feet.splice(0, expired);

      drawDashGhosts();
      let heroDrawn = false;
      const flock=[...wildCranes()].sort((a,b)=>a.y-b.y);
      const wildLock=lockedWildCrane();
      function drawInOrder(item) {
        if (!heroDrawn && item.y > hero.y) { drawAfterimages(); drawHero(); heroDrawn = true; }
        const halfWidth=(item.w||35)/2;
        const visible=item.x+halfWidth>=cx && item.x-halfWidth<=cx+width && item.y>=cy-6 && item.y-(item.h||50)<=cy+height;
        if (item.type==='wild-crane' && !item.wounded) item.onScreen=visible;
        if (visible) drawObject(item,time,hero,snowOpacity,reducedEffects,wildLock);
      }
      let index=0;
      for (const item of objects) {
        while (index<flock.length && flock[index].y<=item.y) drawInOrder(flock[index++]);
        drawInOrder(item);
      }
      while (index<flock.length) drawInOrder(flock[index++]);
      if (!heroDrawn) { drawAfterimages(); drawHero(); }
      if (nearestSite) {
        ctx.save();
        const y=nearestSite.y-(nearestSite===injuredCrane?54:16);
        ctx.font='bold 11px system-ui';
        ctx.textAlign='center';
        ctx.lineWidth=3;
        ctx.strokeStyle='#102d30';
        ctx.strokeText(nearestSite.name,nearestSite.x,y);
        ctx.fillStyle='#eaf4da';
        ctx.fillText(nearestSite.name,nearestSite.x,y);
        ctx.restore();
      }
      drawCombatMotes();
      drawPowder();
      drawTrainingDamage(ctx,trainingPosts,reducedEffects.matches);
      ctx.restore();

      if(!reduced) {
        const windKick=recoil.wind*10;
        for (const flake of snow) {
          const near=1-Math.min(1,Math.abs(flake.y-(hero.y-cy)*zoom)/109);
          flake.x += recoil.axis.x*windKick*near*dt;
          flake.y += recoil.axis.y*windKick*near*dt;
          if (flake.y < -4) flake.y += screenHeight+8;
          if (flake.x < -4) flake.x += screenWidth+8;
          flake.x += (flake.speed + Math.sin(time*.95+flake.phase)*8 + Math.sin(time*.6)*7) * dt;
          flake.y += flake.speed * (.48 + flake.size*.095) * dt;
          if (flake.x > screenWidth+4) flake.x -= screenWidth+8;
          if (flake.y > screenHeight+4) flake.y -= screenHeight+8;
          ctx.globalAlpha = flake.opacity;
          if (flake.size > 2) {
            ctx.globalAlpha = flake.opacity*.32;
            pixel(ctx,flake.x-1,flake.y-1,flake.size+2,flake.size+1,'#eff6f0');
            ctx.globalAlpha = flake.opacity*.82;
          }
          pixel(ctx,flake.x,flake.y,flake.size,Math.max(1,flake.size-1),'#d8c99a');
        }
        ctx.globalAlpha = 1;
      }
    }

    return drawScene;
  }

  return {
    createOverview() {
      const overview=canvas(mapWidth,mapHeight),g=overview.getContext('2d');
      g.drawImage(ground,0,0);
      for(const {x,y,w,h,art,covers} of objects) {
        const image=art??covers?.[0];
        if(image) g.drawImage(image,x-w/2,y-h,w,h);
      }
      return overview;
    },
    title: 'Võ Quán Khê Trúc', spawn, mapWidth, mapHeight, ground, objects, terrainNoise, trainingPosts, environment,
    canWalk, createRenderer, wildCranes,
    leavesFootprint: (x,y) => !waterAt(x,y,4),
    emitsDashDust: canWalk
  };
}
