import {canvas, canvasViewport, clamp, pixel} from '../../engine/pixels.js';
import {createMountZoom} from '../mount-camera.js';
import {beds, canWalk, fixtures, iceVeinMapId, isBossRoom, landmarks, mapHeight, mapWidth, obstacles, rooms, spawn, toWorldPoint, zoneAt} from './layout.js';
import {createTerrain, footingPalette} from './terrain.js';
import {drawGardenWater, drawMineCart} from './branch-details.js';
import {createExploration, createFog} from './fog.js';
import {createIceBossRenderer} from './boss-renderer.js';

const explorationByPlayer=new WeakMap();

const plants=beds.flatMap(({x,y,w,h},bedIndex)=>{
  const plants=[];
  const columns=Math.floor((w-10)/25);
  for (const row of [-1,1]) for (let column=0;column<columns;column++) {
    const offset=(column-(columns-1)/2)*25+(row<0?4:-3);
    const size=24+(bedIndex+column*3+(row+1)*2)%8;
    plants.push({x:x+offset,y:y+row*h*.24+(column%2)*3,w:size,h:size+2,sprite:'herb'});
  }
  return plants;
});
const objects=[...obstacles,...plants].sort((a,b)=>a.y-b.y);
const vendorLights=fixtures.filter(({sprite})=>sprite==='lantern' || sprite==='fire');
const signs=[[840,1105,'Cửa Động'],[840,668,'Bãi Nghỉ'],[840,470,'Hồ Lõi']].map(([sx,sy,label])=>{
  const [x,y]=toWorldPoint([sx,sy]);
  return {x,y,label};
});

function drawSigns(g) {
  g.save();
  g.font='bold 15px Lora, serif';
  g.textAlign='center';
  g.textBaseline='middle';
  for (const {x,y,label} of signs) {
    const half=Math.ceil(g.measureText(label).width/2)+12;
    g.fillStyle='#141622';
    g.fillRect(x-half-2,y-13,half*2+4,26);
    g.fillStyle='#3b3440';
    g.fillRect(x-half,y-11,half*2,22);
    g.strokeStyle='#78666c';
    g.strokeRect(x-half+.5,y-10.5,half*2-1,21);
    g.fillStyle='#e6d4a6';
    g.fillText(label,x,y);
  }
  g.restore();
}

export function createMap(ctx, atlases, player) {
  const exploration=explorationByPlayer.get(player) ?? createExploration();
  if (player) explorationByPlayer.set(player,exploration);
  const fog=createFog(exploration);
  const ground=createTerrain(objects);
  const rockVariants=new Map();
  for (const item of obstacles) {
    if (item.sprite!=='boulder' && item.sprite!=='crystals') continue;
    const source=atlases[item.sprite];
    if (!source) continue;
    const [shade,stone]=footingPalette(item);
    const key=item.sprite+stone;
    if (rockVariants.has(key)) continue;
    const sprite=canvas(source.width,source.height), g=sprite.getContext('2d');
    g.drawImage(source,0,0);
    g.globalCompositeOperation='source-atop';
    const grade=g.createLinearGradient(0,0,0,sprite.height);
    grade.addColorStop(0,`${stone}24`);
    grade.addColorStop(.57,`${stone}1c`);
    grade.addColorStop(1,`${shade}4d`);
    g.fillStyle=grade;
    g.fillRect(0,0,sprite.width,sprite.height);
    rockVariants.set(key,sprite);
  }

  function drawProp(g,item) {
    const {x,y,w,h,sprite}=item;
    if (sprite==='mineCart') return drawMineCart(g,item);
    const [,stone,highlight]=footingPalette(item);
    const image=rockVariants.get(sprite+stone) ?? atlases[sprite];
    if (!image) return;
    g.drawImage(image,Math.round(x-w/2),Math.round(y-h),w,h);
    if (sprite==='boulder' || sprite==='crystals') {
      pixel(g,x-w*.31,y-3,w*.13,2,stone);
      pixel(g,x-w*.27,y-4,3,1,highlight);
      pixel(g,x+w*.07,y-2,w*.16,2,stone);
      pixel(g,x+w*.18,y-3,4,1,highlight);
    }
  }

  function drawLights(g,time) {
    for (const {x,y,sprite} of vendorLights) {
      const fire=sprite==='fire';
      const radius=(fire?84:46)+Math.sin(time*4+x)*3;
      const light=g.createRadialGradient(x,y-13,5,x,y-13,radius);
      light.addColorStop(0,fire?'#ffae5554':'#ffaa442e');
      light.addColorStop(1,'#ff9d3800');
      g.fillStyle=light;
      g.fillRect(x-radius,y-13-radius,radius*2,radius*2);
    }
  }

  function createOverview() {
    const overview=canvas(560,384);
    const g=overview.getContext('2d');
    g.imageSmoothingEnabled=false;
    g.scale(overview.width/mapWidth,overview.height/mapHeight);
    g.drawImage(ground,0,0);
    drawGardenWater(g,0);
    drawLights(g,0);
    for (const item of objects) drawProp(g,item);
    return overview;
  }

  function createRenderer({hero},actor,effects) {
    let camera, arenaBlend;
    const mountZoom=createMountZoom(hero);
    const boss=createIceBossRenderer(atlases.iceBoss,atlases.iceBossMotion,effects.reducedEffects);

    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const portrait=view.width<view.height;
      const followZoom=Math.min(view.width/(portrait?442:752),view.height/(portrait?530:454))*mountZoom(dt);
      const lake=rooms.lake;
      const arenaFit=Math.min(view.width/(lake.rx*2+100),view.height/(lake.ry*2+112));
      const arenaZoom=Math.min(followZoom,arenaFit*1.46);
      const arenaTarget=Number(isBossRoom(hero.x,hero.y));
      const transition=effects.reducedEffects.matches ? 1 : -Math.expm1(-5*dt);
      arenaBlend ??= arenaTarget;
      arenaBlend+=(arenaTarget-arenaBlend)*transition;
      const zoom=followZoom+(arenaZoom-followZoom)*arenaBlend;
      const density=ctx.canvas.width/(view.width/zoom);
      camera ??= {x:hero.x,y:hero.y};
      const ease=-Math.expm1(-9*dt);
      camera.x+=(hero.x-camera.x)*ease;
      camera.y+=(hero.y-camera.y)*ease;
      const width=ctx.canvas.width/density, height=ctx.canvas.height/density;
      const followLeft=clamp(camera.x-width/2,0,Math.max(0,mapWidth-width));
      const followTop=clamp(camera.y-height*(portrait ? .48 : .46),0,Math.max(0,mapHeight-height));
      const arenaLeft=clamp(lake.x-width/2,camera.x-width*.8,camera.x-width*.2);
      const arenaTop=clamp(lake.y-height/2,camera.y-height*.76,camera.y-height*.24);
      const left=followLeft+(arenaLeft-followLeft)*arenaBlend;
      const top=followTop+(arenaTop-followTop)*arenaBlend;
      const right=left+width, bottom=top+height;
      const garden=rooms.garden;
      const inView=item=>item.x+item.w>left && item.x-item.w<right && item.y>top && item.y-item.h<bottom;
      const inFront=item=>item.y>hero.y && item.y-item.h<hero.y &&
        Math.abs(item.x-hero.x)<item.w/2+130 && fog.isExplored(item.x,item.y);

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.fillStyle='#0e1727';
      ctx.fillRect(left-2,top-2,right-left+4,bottom-top+4);
      ctx.drawImage(ground,0,0);
      boss.update(dt);
      boss.telegraph(ctx,time);
      if (left<garden.x+garden.rx && right>garden.x-garden.rx &&
          top<garden.y+garden.ry && bottom>garden.y-garden.ry-40) drawGardenWater(ctx,effects.reducedEffects.matches?0:time);
      drawLights(ctx,effects.reducedEffects.matches?0:time);
      for (const item of objects) {
        if (inView(item) && !inFront(item)) drawProp(ctx,item);
      }
      drawSigns(ctx);
      fog.draw(ctx,0,0,mapWidth,mapHeight);
      if (boss.y<=hero.y) boss.draw(ctx,time);
      actor.drawDashGhosts();
      actor.drawAfterimages();
      actor.drawHero();
      if (boss.y>hero.y) boss.draw(ctx,time);
      for (const item of objects) {
        if (inView(item) && inFront(item)) drawProp(ctx,item);
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  return {
    title:'Động Băng Mạch',id:iceVeinMapId,mapWidth,mapHeight,spawn,canWalk,zoneAt,
    objects:landmarks, trainingPosts:[], fog, createOverview,createRenderer,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{
      palette:{
        cloudLight:['#b3d7ed','#c0e7f5'],cloudShadow:'#2a4d69',cloudMid:'#729ab3',
        traceDark:'#243750',traceMid:'#557593',traceLight:'#a1c8dc',traceGrain:'#7ea7c1',
        dustShadow:'#334c65',dustLight:'#a6cce0'
      },
      rippleOrigin:()=>undefined,showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,showsRipple:()=>false
    }
  };
}
