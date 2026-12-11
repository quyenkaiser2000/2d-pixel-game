import {mountZoomTarget} from '../mount-camera.js';
import {canvas,canvasViewport,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {createTrainingTargets,drawTarget,drawTrainingDamage} from '../../npcs/training-target.js';
import {canWalk,court,desertZone,gate,inOasis,mapHeight,mapWidth,markers,monument,oasis,oasisBankDepth,rippleOrigin,scenery,spawn,trainingSites} from './layout.js';
import {createGround,terrainNoise} from './terrain.js';

function drawSprite(ctx,item,placement=item) {
  const {x,y,w,h,flip}=placement;
  ctx.save();
  ctx.translate(x,y);
  if(flip) ctx.scale(-1,1);
  ctx.drawImage(item.image,-w/2,-h,w,h);
  ctx.restore();
}

function oasisLayers(image) {
  const width=image.naturalWidth,height=image.naturalHeight;
  const ground=canvas(width,height), bank=canvas(width,height);
  const groundCtx=ground.getContext('2d'),bankCtx=bank.getContext('2d');
  groundCtx.drawImage(image,0,0);
  bankCtx.drawImage(image,0,0);
  ground.dataset.oasisLayer='ground';
  bank.dataset.oasisLayer='bank';
  const [left,top]=oasis.project([0,0]);
  let bottom=top;
  for(let column=0;column<width;column++) {
    const x=left+oasis.w*(column+.5)/width;
    const depth=oasisBankDepth(x);
    const cut=Math.round((depth-top)*height/oasis.h);
    groundCtx.clearRect(column,0,1,cut);
    bankCtx.clearRect(column,cut,1,height-cut);
    bottom=Math.max(bottom,depth);
  }
  return {
    ground:{...oasis,image:ground},
    bank:{...oasis,kind:'oasisBank',image:bank,y:bottom,h:bottom-top}
  };
}

function spriteMasks(assets) {
  return Object.fromEntries(Object.entries(assets).filter(([kind])=>kind!=='oasis').map(([kind,image])=>{
    const width=256,height=Math.max(1,Math.round(width*image.naturalHeight/image.naturalWidth));
    const mask=canvas(width,height), ctx=mask.getContext('2d');
    ctx.drawImage(image,0,0,width,height);
    const rgba=ctx.getImageData(0,0,width,height).data;
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#704a36';
    ctx.fillRect(0,0,width,height);
    return [kind,{mask,rgba}];
  }));
}

function drawShadow(ctx,item,mask) {
  ctx.save();
  ctx.translate(item.x+2,item.y-11);
  ctx.transform(item.flip?-1:1,0,-.55,-.26,0,0);
  ctx.filter='blur(1.6px)';
  ctx.globalAlpha=.23;
  ctx.drawImage(mask,-item.w/2,-item.h,item.w,item.h);
  ctx.restore();
}

function opaqueAt(item,{mask,rgba},x,y) {
  const distance=(x-item.x)/item.w;
  const column=Math.floor((.5+(item.flip?-distance:distance))*mask.width);
  const row=Math.floor((1+(y-item.y)/item.h)*mask.height);
  return column>=0 && column<mask.width && row>=0 && row<mask.height &&
    rgba[(row*mask.width+column)*4+3]>=192;
}

function inFrontOfHero(item,hero,masks) {
  if(hero.y>=item.y) return false;
  if(item.kind==='oasisBank') return hero.y<oasisBankDepth(hero.x);
  const sprite=masks[item.kind];
  if(!sprite) return true;
  if(Math.abs(hero.x-item.x)>item.w/2 || hero.y<item.y-item.h) return false;
  if((item.kind==='gate' || item.kind==='rockArch') && Math.abs(hero.x-item.x)<item.w*.13) {
    return true;
  }
  // Use the base at the hero's feet. A tall outer lip can overlap the torso
  // on screen even when both feet are on open sand in front of the rock.
  return opaqueAt(item,sprite,hero.x-5,hero.y+2) &&
    opaqueAt(item,sprite,hero.x+5,hero.y+2);
}

function heroLayer(objects,hero,masks) {
  let layer=objects.findIndex(item=>item.y>hero.y);
  if(layer===-1) return objects.length;
  for(let i=layer;i<objects.length;i++) {
    const item=objects[i];
    if(Math.abs(hero.x-item.x)>(item.w??34)/2+18 || hero.y<item.y-(item.h??42)) continue;
    if(inFrontOfHero(item,hero,masks)) break;
    // Move only the hero's slot. The scenery keeps its authored paint order.
    layer=i+1;
  }
  return layer;
}

function drawSign(ctx,x,y) {
  ellipse(ctx,'#6d513447',x+5,y,12,3);
  pixel(ctx,x-2,y-24,4,25,'#76533b');
  pixel(ctx,x-16,y-24,32,13,'#5e3e2b');
  pixel(ctx,x-15,y-23,30,11,'#b18353');
  pixel(ctx,x-14,y-22,27,1,'#dcb680');
  polygon(ctx,'#efe0a7',[[x-6,y-18],[x+4,y-18],[x+4,y-20],[x+9,y-16],[x+4,y-13],[x+4,y-15],[x-6,y-15]]);
}

function drawStele(ctx,x,y) {
  ellipse(ctx,'#6d513456',x+4,y,20,4);
  polygon(ctx,'#776351',[[x-13,y],[x-11,y-23],[x-7,y-29],[x+8,y-29],[x+11,y-24],[x+12,y]]);
  polygon(ctx,'#c3a077',[[x-11,y-1],[x-9,y-24],[x-5,y-27],[x+7,y-27],[x+8,y-23],[x+9,y-1]]);
  for(let i=0;i<4;i++) pixel(ctx,x-6,y-21+i*4,11-i%2*3,1,'#736d55');
  pixel(ctx,x-12,y-4,24,4,'#a58767');
  pixel(ctx,x-12,y-4,24,1,'#deba8a');
}

function activities(hero,{journeyZone,journeyObjective,journeySpeech,interactButton,interactLabel}) {
  const journeys=hero.player.journeys ??= {};
  const progress=journeys['sa-mac'] ??= {};
  const explored=progress.explored=new Set(progress.explored);
  let nearby,speech='',speechTime=0;
  function update(dt) {
    speechTime=Math.max(0,speechTime-dt);
    let closest=40;
    nearby=undefined;
    for(const marker of markers) {
      const distance=Math.hypot(hero.x-marker.x,hero.y-marker.y);
      if(distance>=closest) continue;
      nearby=marker;
      closest=distance;
    }
    const zone=desertZone(hero.x,hero.y);
    const objective=explored.size===3?'Đã khảo sát Xích Phong':'Khảo sát Thanh Tuyền, cổng cổ và đài đá · '+explored.size+'/3';
    if(journeyZone.textContent!==zone) journeyZone.textContent=zone;
    if(journeyObjective.textContent!==objective) journeyObjective.textContent=objective;
    if(journeySpeech.textContent!==speech) journeySpeech.textContent=speech;
    journeySpeech.hidden=speechTime===0;
    interactButton.hidden=!nearby;
    if(nearby && interactLabel.textContent!==nearby.label) interactLabel.textContent=nearby.label;
  }
  return {
    update,
    interact() {
      if(!nearby) return;
      if(nearby.id!=='trail') explored.add(nearby.id);
      speech=nearby.text;
      speechTime=6.4;
      update(0);
    }
  };
}

export function createMap(ctx,atlases) {
  const assets={wall:atlases.desertWall,tower:atlases.desertTowers,gate:atlases.desertGate,
    oasis:atlases.desertOasis,rockArch:atlases.desertRockArch,deadwood:atlases.desertDeadwood};
  const landscape=scenery.map(item=>({
    ...item,image:assets[item.kind],
    ...(item===gate?{type:'gate',name:'Cổng cổ'}:{})
  }));
  const {ground:water,bank}=oasisLayers(assets.oasis);
  const base=createGround(), background=base.getContext('2d');
  base.dataset.map='sa-mac';
  const masks=spriteMasks(assets);
  for(const item of landscape) drawShadow(background,item,masks[item.kind].mask);
  const trainingPosts=createTrainingTargets(trainingSites,'desert');
  const objects=[...landscape,bank,...markers.map(item=>({...item,kind:'marker',
    ...(item.id==='ruin'?{type:'shrine',name:monument.name}:{})
  })),
    ...trainingPosts.map(item=>Object.assign(item,{kind:'target'}))].sort((a,b)=>a.y-b.y);
  const random=randomFrom(7183);
  const breeze=Array.from({length:25},()=>({x:random()*mapWidth,y:random()*mapHeight,
    speed:12+random()*16,size:4+random()*17,phase:random()*12}));
  const waterGlints=Array.from({length:28},()=>({x:oasis.x+(random()-.5)*oasis.w*.68,
    y:oasis.y-oasis.h*(.13+random()*.35),phase:random()*12})).filter(({x,y})=>inOasis(x,y));
  function drawObject(item,reduced) {
    if(item.kind==='marker') {
      if(item.id==='trail') drawSign(ctx,item.x,item.y);
      else drawStele(ctx,item.x,item.y);
    } else if(item.kind==='target') drawTarget(ctx,item,reduced);
    else drawSprite(ctx,item,item.kind==='oasisBank'?oasis:item);
  }

  function createOverview() {
    const width=560,height=Math.round(width*mapHeight/mapWidth);
    const art=canvas(width,height),overview=art.getContext('2d');
    overview.scale(width/mapWidth,height/mapHeight);
    overview.drawImage(base,0,0);
    drawSprite(overview,water);
    for(const item of objects) {
      if(item.image) drawSprite(overview,item,item===bank?oasis:item);
    }
    return art;
  }

  function createRenderer({hero,feet},actor,effects,manualZoom=()=>1) {
    const initial=canvasViewport(ctx);
    const monumentFraming=()=>clamp((court.bottom+150-hero.y)/328,0,1)*
      clamp((480-Math.abs(hero.x-monument.x))/175,0,1);
    const cameraLeft=(width,userZoom)=>{
      const lead=(hero.x-monument.x)*monumentFraming()*.74;
      const offset=userZoom>1 ? clamp(lead,-width*.39,width*.39) : lead;
      return clamp(hero.x-offset-width/2,0,mapWidth-width);
    };
    const cameraTop=height=>{
      const nearGate=clamp(1-Math.hypot((hero.x-gate.x)/220,(hero.y-gate.y-59)/220),0,1);
      const ideal=(hero.y-height/2-42-78*nearGate)*(1-monumentFraming());
      const courtView=clamp((hero.y-court.top-64)/106,0,1)*
        clamp((court.width/2+55-Math.abs(hero.x-court.x))/130,0,1);
      const courtTop=ideal+(court.top-139-ideal)*courtView;
      return clamp(Math.max(ideal,courtTop,hero.y-height*.84),0,mapHeight-height);
    };
    const cameraZoom=()=>(.92-.31*monumentFraming())*mountZoomTarget(hero);
    let userZoom=manualZoom(0,effects.reducedEffects.matches);
    let zoom=Math.max(cameraZoom()*userZoom,initial.width/mapWidth,initial.height/mapHeight);
    let width=initial.width/zoom,height=initial.height/zoom;
    let cx=cameraLeft(width,userZoom),cy=cameraTop(height);
    return (dt,time)=>{
      const viewport=canvasViewport(ctx);
      const reduced=effects.reducedEffects.matches;
      const ease=reduced ? 1 : -Math.expm1(-6*dt);
      userZoom=manualZoom(dt,reduced);
      zoom=Math.max(viewport.width/mapWidth,viewport.height/mapHeight,zoom+(cameraZoom()*userZoom-zoom)*ease);
      const nextWidth=viewport.width/zoom,nextHeight=viewport.height/zoom;
      cx+=(width-nextWidth)/2;
      cy+=(height-nextHeight)/2;
      width=nextWidth;height=nextHeight;
      cx+=(cameraLeft(width,userZoom)-cx)*ease;
      cy+=(cameraTop(height)-cy)*ease;
      const density=ctx.canvas.width/viewport.width*zoom;
      const {impact}=effects;
      const shake=!effects.reducedEffects.matches && impact.age<impact.life?
        Math.sin(impact.age*46)*impact.force*(1-impact.age/impact.life)**2:0;
      const left=clamp(Math.round((cx+shake)*density)/density,0,mapWidth-width);
      const top=clamp(Math.round((cy+shake*.45)*density)/density,0,mapHeight-height);

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.scale(zoom,zoom);
      ctx.translate(-left,-top);
      ctx.drawImage(base,left,top,width,height,left,top,width,height);
      for(const foot of feet) {
        foot.age+=dt;
        if(foot.age>5) continue;
        ctx.globalAlpha=(1-foot.age/5)*.48;
        ellipse(ctx,'#8d6041',foot.x,foot.y,2.9,1.4);
      }
      ctx.globalAlpha=1;
      effects.drawExposedGround(left,top,width,height);
      for(const wave of effects.windWaves) if(wave.age<wave.life) effects.traceSnow(wave);
      if(oasis.x+oasis.w/2>left && oasis.x-oasis.w/2<left+width &&
        oasis.y>top && oasis.y-oasis.h<top+height) {
        drawSprite(ctx,water);
        if(!effects.reducedEffects.matches) for(const glint of waterGlints) {
          ctx.globalAlpha=.28*Math.max(0,Math.sin(time*1.3+glint.phase))**3;
          pixel(ctx,glint.x,glint.y,5+glint.phase*.5,1,'#e4fff1');
        }
        ctx.globalAlpha=1;
      }
      effects.drawWaterRipples();
      actor.drawDashGhosts();

      const heroIndex=heroLayer(objects,hero,masks);
      for(let i=0;i<objects.length;i++) {
        if(i===heroIndex) {
          actor.drawAfterimages();
          actor.drawHero();
        }
        const item=objects[i];
        if(item.x+(item.w??34)/2<left || item.x-(item.w??34)/2>left+width ||
          item.y+10<top || item.y-(item.h??40)>top+height) continue;
        drawObject(item,reduced);
      }
      if(heroIndex===objects.length) {
        actor.drawAfterimages();
        actor.drawHero();
      }

      if(!effects.reducedEffects.matches) for(const gust of breeze) {
        const x=(gust.x+time*gust.speed)%mapWidth,y=gust.y+Math.sin(time*.5+gust.phase)*14;
        if(x<left || x>left+width || y<top || y>top+height || !canWalk(x,y)) continue;
        const alpha=(1+Math.sin(time*1.7+gust.phase))*.12;
        ctx.globalAlpha=alpha;
        pixel(ctx,x,y,gust.size,1,'#fff1bf');
        pixel(ctx,x-9,y+3,gust.size*.61,1,'#f5d39a');
      }
      ctx.globalAlpha=1;
      effects.drawCombatMotes();
      effects.drawPowder();
      drawTrainingDamage(ctx,trainingPosts,reduced);
      ctx.restore();
    };
  }

  return {
    title:'Xích Phong Sa Mạc',mapWidth,mapHeight,spawn,objects,trainingPosts,canWalk,terrainNoise,
    createOverview,
    leavesFootprint:canWalk,emitsDashDust:canWalk,createRenderer,
    createActivities:({hero},hud)=>activities(hero,hud),
    environment:{
      palette:{
        cloudLight:['#e8bc7c','#ffdc9c'],cloudShadow:'#8c6046',cloudMid:'#c89863',
        traceDark:'#b58556',traceMid:'#d3a46f',traceLight:'#f4cd95',traceGrain:'#c6925c',
        dustShadow:'#a67a51',dustLight:'#e7bf83'
      },
      groundTraceOpacity:.36,showsGroundTrace:canWalk,showsWindTrace:canWalk,emitsWindDust:canWalk,
      rippleOrigin,showsRipple:inOasis
    }
  };
}
