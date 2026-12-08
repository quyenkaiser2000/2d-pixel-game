import {canvas, canvasViewport, clamp, pixel} from '../../engine/pixels.js';
import {createMountZoom} from '../mount-camera.js';
import {beds, canWalk, fixtures, iceVeinMapId, landmarks, mapHeight, mapWidth, obstacles, spawn, zoneAt} from './layout.js';
import {createTerrain, footingPalette} from './terrain.js';
import {drawGardenWater, drawMineCart} from './branch-details.js';
import {createExploration, createFog} from './fog.js';

const explorationByPlayer=new WeakMap();

const plants=beds.flatMap(({x,y})=>[-43,-14,14,43].flatMap((offset,index)=>[
  {x:x+offset,y:y+8,w:29,h:31,sprite:'herb'},
  {x:x+offset+4,y:y-5-(index%2)*4,w:26,h:28,sprite:'herb'}
]));
const objects=[...obstacles,...plants].sort((a,b)=>a.y-b.y);
const vendorLights=fixtures.filter(({sprite})=>sprite==='lantern' || sprite==='fire');
const signs=[
  {x:840,y:1105,label:'Cửa Động'},
  {x:840,y:668,label:'Bãi Nghỉ'},
  {x:840,y:470,label:'Hồ Lõi'}
];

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
    let camera;
    const mountZoom=createMountZoom(hero);

    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const portrait=view.width<view.height;
      const zoom=Math.min(view.width/(portrait?442:752),view.height/(portrait?530:454))*mountZoom(dt);
      const density=ctx.canvas.width/(view.width/zoom);
      const anchorY=portrait ? .48 : .46;
      camera ??= {x:hero.x,y:hero.y};
      const ease=-Math.expm1(-9*dt);
      camera.x+=(hero.x-camera.x)*ease;
      camera.y+=(hero.y-camera.y)*ease;
      const width=ctx.canvas.width/density, height=ctx.canvas.height/density;
      const left=clamp(camera.x-width/2,0,Math.max(0,mapWidth-width));
      const top=clamp(camera.y-height*anchorY,0,Math.max(0,mapHeight-height));
      const right=left+width, bottom=top+height;

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.fillStyle='#0e1727';
      ctx.fillRect(left-2,top-2,right-left+4,bottom-top+4);
      ctx.drawImage(ground,0,0);
      if (left<570 && top<964 && bottom>620) drawGardenWater(ctx,effects.reducedEffects.matches?0:time);
      drawLights(ctx,effects.reducedEffects.matches?0:time);
      actor.drawDashGhosts();
      for (const item of objects) {
        if (item.y>hero.y) break;
        if (item.x+item.w>left && item.x-item.w<right && item.y>top && item.y-item.h<bottom) drawProp(ctx,item);
      }
      actor.drawAfterimages();
      actor.drawHero();
      for (const item of objects) {
        if (item.y<=hero.y) continue;
        if (item.x+item.w>left && item.x-item.w<right && item.y>top && item.y-item.h<bottom) drawProp(ctx,item);
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      drawSigns(ctx);
      fog.draw(ctx,0,0,mapWidth,mapHeight);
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
      showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,showsRipple:()=>false
    }
  };
}
