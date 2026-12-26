import {omen} from '../encounter-signs.js';
import {centeredView} from '../../engine/player-camera.js';
import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {canvas,canvasViewport,clamp,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {createTrainingTargets,drawTarget,drawTrainingDamage} from '../../npcs/training-target.js';
import {banners,bell,buildings,district,landmarks,lampPosts,mapHeight,mapWidth,planters,riverAt,riverRocks,spawn,
  square,stairs,stalls,swordsmanSpot,trainingSites,trees,villagers,walkable} from './layout.js';
import {canRoam} from '../../quests/encounters.js';
import {encounterTalk,openToday} from '../../story/scenes.js';
import {serpentGate} from '../../story/serpent-stage.js';
import {drawFloodGate,drawSwordsman} from './story-art.js';
import {drawBanner,drawBeacon,drawLever,drawPlanter,drawStele,drawVillager,materialSprites} from './scenery.js';
import {createTerrain,terrainNoise} from './terrain.js';

const title='Trấn Vọng Triều';
const tasks={
  ferry:'Hỏi người giữ đập ở bến nước',
  sluice:'Mở cửa xả tại tời đá cạnh bến',
  draining:'Chờ nước rút khỏi bậc thang',
  bell:'Xuống lòng sông và khảo sát chuông cổ',
  done:'Đã nghe tiếng Chuông Trấn Triều'
};

// Cơ duyên trong trấn. Người canh Lầu Tây hôm nào cũng bắt chuyện được, cửa van dưới lòng sông thì chỉ hôm nước cuộn.
const gateOpen=player=>openToday(player,'xa-quan');
const encounters=[
  {id:'ta-hanh',...swordsmanSpot,label:'Bắt chuyện với người canh Lầu Tây'},
  {id:'xa-quan',...serpentGate,label:'Xem cửa van phụ',dry:true}
];

function activities(hero,hud,state) {
  const {journeyZone,journeyObjective,journeySpeech,interactButton,interactLabel}=hud;
  let nearby,speech='',speechTime=0;
  function update(dt) {
    speechTime=Math.max(0,speechTime-dt);
    state.resonance=Math.max(0,state.resonance-dt);
    if(state.stage==='draining'){
      state.drain=Math.min(1,state.drain+dt/2.1);
      if(state.drain>=1) state.stage='bell';
    }
    nearby=landmarks.find(item=>
      (item.id==='ferry'||item.id===state.stage) && Math.hypot(hero.x-item.x,hero.y-item.y)<40);
    if(!nearby && canRoam(hero.player)) nearby=encounters.find(item=>(!item.dry||state.drain>=1&&gateOpen(hero.player)) && Math.hypot(hero.x-item.x,hero.y-item.y)<40);
    const zone=district(hero.x,hero.y),objective=tasks[state.stage];
    if(journeyZone.textContent!==zone) journeyZone.textContent=zone;
    if(journeyObjective.textContent!==objective) journeyObjective.textContent=objective;
    if(journeySpeech.textContent!==speech) journeySpeech.textContent=speech;
    journeySpeech.hidden=speechTime===0;
    interactButton.hidden=!nearby;
    if(nearby && interactLabel.textContent!==nearby.label) interactLabel.textContent=nearby.label;
  }
  function say(message) {
    speech=message;
    speechTime=6;
  }
  return {
    update,
    interact() {
      if(!nearby) return;
      const scene=nearby.id;
      if(encounters.includes(nearby)) return hud.openQuestDialogue?.(encounterTalk(hero.player,scene,()=>hud.enterStory?.(scene)));
      if(nearby.id==='ferry') {
        if(state.stage==='ferry') state.stage='sluice';
        say('Chuông nằm dưới chân đập. Quay tời bên phải bến, chờ nước rút rồi đi xuống bậc đá.');
      } else if(nearby.id==='sluice'){
        state.stage='draining';
        say('Cửa xả đang mở. Đèn dọc đập đổi màu khi lối đi an toàn.');
      } else {
        state.stage='done';
        state.resonance=4.6;
        say('Tiếng chuông vọng qua lòng sông. Các dấu khắc cổ sáng lên dưới chân bạn.');
      }
      update(0);
    }
  };
}

const groundAnchors={house:.485,forge:.53,watch:.53,stallRed:.43,stallBlue:.46,lamp:.29,bell:.41};
const roofKinds=new Set(['house','forge','watch','stallRed','stallBlue']);

function sprite(item,assets) {
  const image=assets[item.kind];
  return {...item,image,h:item.w*image.height/image.width,anchor:groundAnchors[item.kind]??.5};
}

function drawSprite(ctx,item) {
  ctx.save();
  ctx.translate(item.x,item.y);
  if(item.flip) ctx.scale(-1,1);
  ctx.drawImage(item.image,-item.w*item.anchor,-item.h,item.w,item.h);
  ctx.restore();
}

function lightSprite(color) {
  const art=canvas(128,128),ctx=art.getContext('2d');
  const glow=ctx.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,`rgba(${color},.92)`);
  glow.addColorStop(.28,`rgba(${color},.56)`);
  glow.addColorStop(.67,`rgba(${color},.18)`);
  glow.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,128,128);
  return art;
}

function grade(image) {
  const sprite=canvas(image.width,image.height),g=sprite.getContext('2d');
  g.drawImage(image,0,0);
  g.globalCompositeOperation='source-atop';
  g.fillStyle='#30466526';
  g.fillRect(0,0,sprite.width,sprite.height);
  return sprite;
}

function solidAt(item,x,y,masks) {
  const mask=masks.get(item.image);
  if(!mask) return false;
  const fraction=(x-item.x)/item.w;
  const u=Math.floor((item.anchor+(item.flip?-fraction:fraction))*mask.width);
  const v=Math.floor((1+(y-item.y)/item.h)*mask.height);
  return u>=0 && v>=0 && u<mask.width && v<mask.height && mask.alpha[(v*mask.width+u)*4+3]>185;
}

export function createMap(ctx,atlases,player) {
  const journeys=player ? (player.journeys ??= {}) : {};
  const state=journeys['vong-trieu'] ??= {stage:'ferry',drain:0,resonance:0};
  const isOpen=()=>state.drain>=1;
  const canWalk=(x,y)=>walkable(x,y,isOpen());
  const isWater=(x,y)=>riverAt(x,y,isOpen());
  const assets={...materialSprites(),gate:grade(atlases.tideGate),house:grade(atlases.tideHouse),
    forge:grade(atlases.tideForge),watch:grade(atlases.tideWatch),bell:atlases.tideBell,
    stallRed:grade(atlases.tideStallRed),stallBlue:grade(atlases.tideStallBlue),lamp:atlases.tideLamp};
  const scenery=[...buildings,...stalls,...lampPosts,...trees,...riverRocks,bell].map(item=>sprite(item,assets));
  const {art,flood}=createTerrain(scenery);
  const masks=new Map();
  for(const item of scenery){
    if(masks.has(item.image)) continue;
    const width=96,height=Math.max(1,Math.round(width*item.image.height/item.image.width));
    const mask=canvas(width,height),g=mask.getContext('2d');
    g.drawImage(item.image,0,0,width,height);
    masks.set(item.image,{width,height,alpha:g.getImageData(0,0,width,height).data});
  }
  const posts=createTrainingTargets(trainingSites,'coastal');
  const objects=[{kind:'flood-gate',x:serpentGate.x,y:serpentGate.y-10,w:120,h:70},{kind:'swordsman',...swordsmanSpot},...scenery,...banners,...planters,...villagers,...landmarks,{kind:'beacon',type:'shrine',name:'Quảng trường Bến Đèn',
    x:square.x,y:square.y},...posts.map(item=>Object.assign(item,{kind:'target'}))].sort((a,b)=>a.y-b.y);
  const amber=lightSprite('248,167,75'),blue=lightSprite('66,185,200');
  const random=randomFrom(315941);
  const waterLines=Array.from({length:165},()=>({x:random()*mapWidth,y:45+random()*(mapHeight-80),
    width:6+random()*22,speed:4+random()*12,phase:random()*12}));
  const lights=[
    ...lampPosts.map(({x,y})=>({x:x+3,y:y-6,r:69,haloY:y-27,small:31,force:.86,submerged:y>=stairs.bottom})),
    ...buildings.filter(item=>item.kind!=='gate').map(({x,y,w,kind})=>({
      x,y:y-2,r:w*.48,haloY:y-(kind==='watch'?90:39),small:w*.24,force:kind==='watch'?.72:.78
    })),
    ...[-1,1].map(side=>({x:744+side*51,y:183,r:49,haloY:140,small:24,force:.66})),
    ...stalls.map(({x,y,w})=>({x,y:y-4,r:w*.68,haloY:y-30,small:31,force:.77})),
    {x:square.x,y:square.y-3,r:136,haloY:square.y-33,small:53,force:.79,beacon:true},
    {x:bell.x,y:bell.y-12,r:177,haloY:bell.y-57,small:69,force:.75,lower:true}
  ];

  function drawObject(g,item,time,reduced=false) {
    if(item.image) drawSprite(g,item);
    else if(item.kind==='target') drawTarget(g,item,reduced);
    else if(item.kind==='person') drawVillager(g,item,atlases.townPeople,time,reduced);
    else if(item.kind==='swordsman'){
      if(player&&openToday(player,'ta-hanh')) omen(g,'ta-hanh',item.x,item.y,time,reduced);
      drawSwordsman(g,atlases.swordsman,item,time,reduced);
    }
    else if(item.kind==='flood-gate') drawFloodGate(g,item,time,reduced,Boolean(player)&&gateOpen(player));
    else if(item.kind==='beacon') drawBeacon(g,time,state.drain>.48);
    else if(item.kind==='lever') drawLever(g,item,state.drain>0);
    else if(item.kind==='stele') drawStele(g,item);
    else if(item.kind==='planter') drawPlanter(g,item);
    else if(item.kind==='banner') drawBanner(g,item,time);
  }

  function createOverview() {
    const width=Math.min(1536,mapWidth),height=Math.round(width*mapHeight/mapWidth);
    const overview=canvas(width,height),g=overview.getContext('2d');
    g.scale(width/mapWidth,height/mapHeight);
    g.drawImage(art,0,0);
    if(!isOpen()) g.drawImage(flood,0,0);
    for(const item of objects) {
      if(item.kind==='person' || (!isOpen() && (item.kind==='target' || item.kind==='flood-gate' || (item.kind==='lamp' && item.y>=stairs.bottom)))) continue;
      drawObject(g,item,0,true);
    }
    return overview;
  }

  function createRenderer({hero,feet},actor,effects,manualZoom=()=>1) {
    const viewZoom=createViewZoom();
    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const zoom=viewZoom({scene:.89,mount:mountZoomTarget(hero),user:manualZoom(),
        fit:Math.max(view.width/mapWidth,view.height/mapHeight),dt,reduced:effects.reducedEffects.matches});
      const width=Math.min(mapWidth,view.width/zoom),height=Math.min(mapHeight,view.height/zoom);
      const density=ctx.canvas.width/view.width*zoom;
      const {cx:left,cy:top}=centeredView(hero,width,height,mapWidth,mapHeight,density);
      const visible=(x,y,w,h)=>x+w>left&&x-w<left+width&&y+14>top&&y-h<top+height;

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.scale(zoom,zoom);
      ctx.translate(-left,-top);
      ctx.drawImage(art,left,top,width,height,left,top,width,height);
      if(state.drain<1 && top+height>stairs.top) {
        ctx.globalAlpha=1-state.drain;
        ctx.drawImage(flood,left,top,width,height,left,top,width,height);
        ctx.globalAlpha=1;
      }
      for(const wave of waterLines){
        const x=(wave.x+wave.speed*time)%mapWidth,y=wave.y;
        if(!visible(x,y,wave.width,1)||!isWater(x,y)) continue;
        ctx.globalAlpha=(.5+.5*Math.sin(time*1.6+wave.phase))*.55;
        pixel(ctx,x,y,wave.width,1,'#6bafbb');
        pixel(ctx,x+8,y+2,Math.max(1,wave.width*.31),1,'#447482');
      }
      ctx.globalAlpha=1;

      function drawLights(halos){
        ctx.save();
        ctx.globalCompositeOperation='screen';
        ctx.imageSmoothingEnabled=true;
        for(const light of lights){
          if(light.submerged&&!isOpen()) continue;
          const r=halos?light.small:light.r,y=halos?light.haloY:light.y;
          if(light.x+r<left||light.x-r>left+width||y+r<top||y-r>top+height) continue;
          const threshold=clamp((665-light.y)/670,.08,.96);
          const dim=state.drain>threshold?(.62+.15*state.drain):1;
          const flicker=effects.reducedEffects.matches?1:.95+.05*Math.sin(time*3+light.x*.03);
          const cold=light.lower || (state.drain>threshold && (light.y>590 || light.beacon));
          ctx.globalAlpha=light.force*dim*flicker*(halos?.57:.66)*(light.lower?.48+.52*state.drain:1);
          const yr=halos?r:r*.58;
          ctx.drawImage(cold?blue:amber,light.x-r,y-yr,r*2,yr*2);
        }
        ctx.restore();
      }
      drawLights(false);

      for(const foot of feet) {
        foot.age+=dt;
        if(foot.age>4) continue;
        ctx.globalAlpha=(1-foot.age/4)*.29;
        ellipse(ctx,'#9fbaad',foot.x,foot.y,2.7,1.3);
      }
      ctx.globalAlpha=1;
      effects.drawExposedGround(left,top,width,height);
      for(const wave of effects.windWaves) if(wave.age<wave.life) effects.traceSnow(wave);
      effects.drawWaterRipples();
      actor.drawDashGhosts();

      let actorSlot=objects.findIndex(item=>item.y>hero.y);
      if(actorSlot<0) actorSlot=objects.length;
      for(let i=actorSlot;i<objects.length;i++){
        const item=objects[i];
        if(!item.image || Math.abs(item.x-hero.x)>(item.w??28)/2+14 || hero.y<item.y-item.h) continue;
        const behindRoof=roofKinds.has(item.kind) && hero.y<item.y-item.ry &&
          Math.abs(item.x-hero.x)<item.rx+6;
        if(behindRoof || (item.kind==='gate'&&Math.abs(hero.x-item.x)<36) ||
            solidAt(item,hero.x-5,hero.y+1,masks)&&solidAt(item,hero.x+5,hero.y+1,masks)) break;
        actorSlot=i+1;
      }
      for(let i=0;i<=objects.length;i++){
        if(i===actorSlot){
          actor.drawAfterimages();
          actor.drawHero();
        }
        const item=objects[i];
        if(!item || !visible(item.x,item.y,(item.w??32)/2,item.h??62)) continue;
        if(!isOpen() && (item.kind==='target' || item.kind==='flood-gate' || (item.kind==='lamp'&&item.y>=stairs.bottom))) continue;
        drawObject(ctx,item,time,effects.reducedEffects.matches);
      }
      drawLights(true);

      if(state.resonance>0){
        const age=4.6-state.resonance;
        for(let i=0;i<3;i++){
          const t=age-i*.36;
          if(t<0||t>3) continue;
          const r=38+t*112;
          ctx.beginPath();
          ctx.ellipse(bell.x,bell.y-2,r,r*.43,0,0,Math.PI*2);
          ctx.strokeStyle=i%2?'#6aafa8':'#b2e3d7';
          ctx.lineWidth=2+i%2;
          ctx.globalAlpha=(1-t/3)*.63;
          ctx.stroke();
        }
        if(!effects.reducedEffects.matches) for(let i=0;i<15;i++){
          const t=age-i*.025;
          if(t<0||t>2.4) continue;
          const angle=i*Math.PI*2/15,reach=t*(29+i%4*10),turn=angle+t*.29;
          for(let step=6;step>=0;step--){
            const d=Math.max(0,reach-step*3);
            const x=bell.x+Math.cos(turn-step*.028)*d;
            const y=bell.y-29+Math.sin(turn-step*.028)*d*.54-t*7;
            ctx.globalAlpha=(1-t/2.4)*(1-step/8)*.84;
            pixel(ctx,x,y,step===0?3:2,step===0?2:1,i%3?'#8ed3c3':'#ddc291');
          }
        }
        ctx.globalAlpha=1;
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      if(isOpen()) drawTrainingDamage(ctx,posts,effects.reducedEffects.matches);
      ctx.restore();
    };
  }

  return {
    title,mapWidth,mapHeight,spawn,objects,trainingPosts:posts,canWalk,terrainNoise,createOverview,createRenderer,
    canLockTraining:isOpen, overviewRevision:isOpen,
    leavesFootprint:(x,y)=>y>=820&&canWalk(x,y),emitsDashDust:(x,y)=>y>=820&&canWalk(x,y),
    createActivities:({hero},hud)=>activities(hero,hud,state),
    environment:{
      palette:{
        cloudLight:['#848477','#a6a494'],cloudShadow:'#354550',cloudMid:'#5a676c',
        traceDark:'#565b60',traceMid:'#7a7871',traceLight:'#b9c1ac',traceGrain:'#a5a68e',
        dustShadow:'#526769',dustLight:'#a5b4a6'
      },
      groundTraceOpacity:.35,showsGroundTrace:(x,y)=>y>=820&&canWalk(x,y),
      showsWindTrace:canWalk,emitsWindDust:(x,y)=>y>=820&&canWalk(x,y),
      rippleOrigin:(x,y)=>isWater(x,y)?[x,y]:undefined,showsRipple:isWater
    }
  };
}
