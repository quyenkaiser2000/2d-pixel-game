import {createWildCraneView} from '../wild-crane-view.js';
import {presence} from '../../net/presence.js';
import {kunBranch} from '../../characters/kun.js';
import {createConRenderer} from '../../characters/con-swim.js';
import {centeredView} from '../../engine/player-camera.js';
import {mountZoomTarget} from '../mount-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {canvas,canvasViewport,clamp,pixel} from '../../engine/pixels.js';
import {canWalk,mapHeight,mapWidth,movementSpeedAt,spawn,waterAt,waterDepthAt,zoneAt} from './layout.js';
import {forestLight} from '../van-moc/forest-light.js';
import {createLanding} from './landing.js';
import {createTerrain} from './terrain.js';
import {drawStoryMark} from '../story-props.js';
import {drawGiaoShadow,drawTribulation,storyScenery} from './story-art.js';
import {createLakeStory} from './story.js';

const lakeLight={rays:[
  [253,614],[368,1521,true],[756,1209],[954,862,true],[1171,1832,true],[1316,1293],
  [1465,408],[1709,740,true],[1970,1341],[2089,685],[2231,1651,true],[2418,1092]
]};
const dryGround=(x,y)=>!waterAt(x,y) && canWalk(x,y);

function terrainNoise(x,y) {
  return (((Math.imul(Math.floor(x),523)^Math.imul(Math.floor(y),983))>>>0)&31)/31;
}

function waterLine(g,x,y,radius,color) {
  if(!waterAt(x,y)) return;
  let left=x-radius,right=x+radius;
  while(left<x && !waterAt(left,y)) left++;
  while(right>x && !waterAt(right,y)) right--;
  pixel(g,left,y,right-left+1,1,color);
}

function drawWading(g,hero,reducedMotion) {
  const {x,y,stride}=hero;
  const depth=waterDepthAt(x,y);
  if(!depth || hero.jumpHeight>(depth===2?6:2)) return;

  const waterline=y-(depth===2?6:2);
  const wash=depth===2?'#6d9aac8b':'#78aab178';
  for(let row=waterline;row<=y+2;row++) {
    const radius=Math.min(10,4+(row-waterline)*2,4+(y+2-row)*2);
    waterLine(g,x,row,radius,wash);
  }
  waterLine(g,x,y+3,11,'#9bc6c289');
  waterLine(g,x+1,y+5,7,'#b9d6cd60');
  if(stride>0 && !reducedMotion) {
    const progress=stride%18/18;
    g.globalAlpha=(1-progress)*.68;
    waterLine(g,x,y+5+progress*7,10+progress*10,'#c0ddd1');
    g.globalAlpha=1;
  }
}

export function createMap(ctx,atlases={}) {
  const flockView=createWildCraneView();
  const wildCranes=()=>flockView(presence.me()?.wildCranes,performance.now());
  const drawFish=createConRenderer(ctx,atlases);
  const {art,objects:scenery,drawWater,drawLilies,stamp}=createTerrain(atlases.lakeFlora);
  const landing=createLanding();
  const motion={time:0,still:true};
  const objects=[...scenery,...storyScenery(atlases,motion,stamp)].sort((a,b)=>a.y-b.y);
  let story;

  function createOverview() {
    const width=Math.min(1536,mapWidth),height=Math.round(width*mapHeight/mapWidth);
    const overview=canvas(width,height),g=overview.getContext('2d');
    g.scale(width/mapWidth,height/mapHeight);
    g.drawImage(art,0,0);
    drawWater(g,0,0,0,mapWidth,mapHeight);
    drawLilies(g,0,0,mapWidth,mapHeight);
    landing.draw(g,0,0,0,mapWidth,mapHeight);
    for(const item of objects) item.draw(g);
    return overview;
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1,lockedWildCrane=()=>undefined) {
    const dockView=()=>clamp(1-Math.hypot(hero.x-spawn[0],hero.y-spawn[1])/390,0,1);
    const viewZoom=createViewZoom();

    function drawHero() {
      actor.drawAfterimages();
      actor.drawHero();
      drawWading(ctx,hero,effects.reducedEffects.matches);
    }

    return (dt,time)=>{
      const view=canvasViewport(ctx);
      const reduced=effects.reducedEffects.matches;
      const zoom=viewZoom({scene:.86-.06*dockView(),mount:mountZoomTarget(hero),user:manualZoom(),
        fit:Math.max(view.width/mapWidth,view.height/mapHeight),dt,reduced});
      const width=Math.min(mapWidth,view.width/zoom),height=Math.min(mapHeight,view.height/zoom);
      const density=ctx.canvas.width/view.width*zoom;
      const {cx:left,cy:top}=centeredView(hero,width,height,mapWidth,mapHeight,density);
      const sourceX=Math.floor(left),sourceY=Math.floor(top);
      const sourceWidth=Math.min(mapWidth,Math.ceil(left+width))-sourceX;
      const sourceHeight=Math.min(mapHeight,Math.ceil(top+height))-sourceY;

      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(left*density),-Math.round(top*density));
      ctx.drawImage(art,sourceX,sourceY,sourceWidth,sourceHeight,sourceX,sourceY,sourceWidth,sourceHeight);
      drawWater(ctx,effects.reducedEffects.matches?0:time,left,top,width,height);
      motion.time=time;
      motion.still=reduced;
      motion.story=story?.scenery();
      forestLight(ctx,{x:left,y:top,width,height},reduced?0:time,reduced,lakeLight);
      drawLilies(ctx,left,top,width,height);
      landing.draw(ctx,reduced?0:time,left,top,width,height);
      effects.drawExposedGround(left,top,width,height);
      if(motion.story?.storm) drawGiaoShadow(ctx,time,reduced);
      for(const wave of effects.windWaves) if(wave.age<wave.life) effects.traceSnow(wave);
      effects.drawWaterRipples();
      actor.drawDashGhosts();
      const active=kunBranch.activeRecord(hero.player);
      ctx.save();
      ctx.font='bold 12px serif';
      ctx.textAlign='center';
      ctx.lineWidth=3;
      ctx.strokeStyle='#14272d';
      ctx.fillStyle='#ffe7a6';
      for (const site of [kunBranch.flockGuide,...kunBranch.sites]) {
        if (site!==kunBranch.flockGuide && !kunBranch.visibleSite(site,active,hero.mounted??null)) continue;
        const label=site===kunBranch.flockGuide?site.name:'◆ '+site.name;
        const base=site===kunBranch.flockGuide?site.y+55:site.y;
        ctx.strokeText(label,site.x,base);
        ctx.fillText(label,site.x,base);
      }
      ctx.restore();
      const lock=lockedWildCrane();
      for (const fish of [...wildCranes()].sort((a,b)=>a.y-b.y)) {
        fish.onScreen=fish.x>=left && fish.x<=left+width && fish.y>=top && fish.y<=top+height;
        if (!fish.onScreen || fish.kind!=='kun') continue;
        fish.hitBox={x:fish.x-24,y:fish.y-41,w:48,h:42};
        ctx.save();
        ctx.translate(fish.x,fish.y);
        if (lock===fish.id) {
          ctx.beginPath();
          ctx.ellipse(0,0,21,8,0,0,Math.PI*2);
          ctx.fillStyle='#a8323957';
          ctx.fill();
          ctx.lineWidth=2;
          ctx.strokeStyle='#ff4840';
          ctx.stroke();
        }
        ctx.scale(.55,.55);
        drawFish({motionKey:fish,mounted:'linh-ngu',direction:fish.d,stride:fish.moving?1:0},time,reduced,false);
        ctx.restore();
      }

      let heroDrawn=false;
      for(const item of objects) {
        if(!heroDrawn && item.y>hero.y) {
          drawHero();
          heroDrawn=true;
        }
        if(item.x+item.w<left || item.x-item.w>left+width ||
          item.y+14<top || item.y-item.h>top+height) continue;
        item.draw(ctx,hero);
      }
      if(!heroDrawn) drawHero();
      if(motion.story?.storm) drawTribulation(ctx,time,reduced);
      for(const mark of story?.markers()??[]) {
        if(mark.x<left-90 || mark.x>left+width+90 || mark.y<top || mark.y>top+height+90) continue;
        drawStoryMark(ctx,mark,mark.x,mark.y,Math.hypot(hero.x-mark.x,hero.y-mark.y)<30);
      }
      effects.drawCombatMotes();
      effects.drawPowder();
      ctx.restore();
    };
  }

  return {
    title:'Liên Vụ Đàm',mapWidth,mapHeight,spawn,canWalk,movementSpeedAt,zoneAt,objects,trainingPosts:[],terrainNoise,
    wildCranes,createOverview,startTransit:landing.start,createRenderer,leavesFootprint:()=>false,emitsDashDust:dryGround,
    createActivities({hero},hud) {
      story=createLakeStory(hero,hud);
      this.chapterDestination=story.chapterDestination;
      this.chapterWorkProgress=story.chapterWorkProgress;
      this.trackedChapterWork=story.trackedChapterWork;
      return story;
    },
    environment:{
      palette:{
        cloudLight:['#a7b593','#ced4ac'],cloudShadow:'#697d6e',cloudMid:'#91a38a',
        traceDark:'#527565',traceMid:'#799282',traceLight:'#d1e1ba',traceGrain:'#9cb196',
        dustShadow:'#6a7f6f',dustLight:'#c8d1af'
      },
      groundTraceOpacity:.26,showsGroundTrace:dryGround,showsWindTrace:dryGround,emitsWindDust:dryGround,
      rippleOrigin:(x,y)=>waterAt(x,y)?[x,y]:undefined,showsRipple:waterAt
    }
  };
}
