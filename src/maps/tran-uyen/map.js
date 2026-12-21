import {drawVents} from './rift-art.js';
import {bridgeRails} from './inscriptions.js';
import {stepLift} from './steps.js';
import {ritual,portal,chains,barrier,atmosphere} from './ritual.js';
import {roster} from './enemies.js';
import {drawBasic} from './abyss-fx.js';
import {createEnemyArt,drawThreat} from './enemy-art.js';
import {makeChains} from './gate.js';
import {canvas,canvasViewport,ellipse} from '../../engine/pixels.js';
import {centeredView} from '../../engine/player-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {runeLocations} from '../tong-mon/layout.js';
import {sealPlaza,sealGate,sealStairBraziers} from '../tong-mon/island-layout.js';
import {createSealMotion,drawSealAltar,drawSealRune,sealAltar} from '../tong-mon/seal-altar.js';
import {runeHeight} from '../tong-mon/seal-stone-art.js';
import {drawSealLight,sealArrayVisible} from '../tong-mon/seal-array.js';
import {drawThresholdLight,drawSealGate,sealGateSprite} from '../tong-mon/seal-gate-art.js';
import {drawSealWard,drawWallLights,sealWardObjects} from '../tong-mon/seal-wards.js';
import {drawBrazierGround,drawSectBrazier} from '../tong-mon/stair-brazier.js';
import {sealGroves} from '../tong-mon/seal-groves.js';
import {groveCover,shedPetals} from '../tong-mon/grove-tree-art.js';
import {huyetPhongSprite,drawHuyetFrontQi} from '../tong-mon/huyet-phong.js';
import {createForestEffects} from '../tong-mon/forest-effects.js';
import {battlefieldAir} from './battlefield.js';
import {smallBuildingSprite,drawSmallBuilding} from '../tong-mon/small-building-art.js';
import {drawRelic} from './breach.js';
import {pyres,shrines,snags,ruins,standards,planting,portals,towers,id,title,scale,world,local,mapWidth,mapHeight,spawn,markers,zoneAt,maple,createIsland} from './layout.js';
import {buildTerrain,project} from './terrain.js';

export {assets} from './assets.js';

function foliage(g,p,hero,t,reduced){
  const {x,y,w,h,anchor}=p;
  g.save();g.translate(x,y);
  if(p.drawCanopyBody){
    p.drawCanopyBody(g,hero.x-x,hero.y-y,t,reduced);
    drawHuyetFrontQi(g,hero.x-x,hero.y-y,t,reduced);
  }else{
    if(p.crownPads && hero.y<y)g.globalAlpha=1-.7*groveCover(p,hero);
    if(!reduced)g.transform(1,0,.012*Math.sin(x+t*1.6),1,0,0);
    g.drawImage(p.image,-w/2,anchor-h,w,h);
    if(p.crownPads&&!reduced)shedPetals(g,p,t,true);
  }
  g.restore();
}

export function createMap(ctx,art){
  const enemyArt=createEnemyArt(art);
  const {land,canWalk,slideAlong}=createIsland();
  const sites=land.trees;
  const terrain=buildTerrain(land,art.basalt,art.ridge,sites);
  const fires=[...pyres,...sealPlaza.braziers.map(([x,y],i)=>({x,y,type:'seal-brazier',phase:i*22})),...sealStairBraziers];
  const models=new Map();
  const brush=sites.map(site=>{
    const key=[site.kind,site.size,site.lean].join('/');
    if(!models.has(key))models.set(key,sealGroves(land,[site])[0]);
    return {...models.get(key),...site};
  });
  const plants=[...sealGroves(land,planting),...brush,{...maple,...huyetPhongSprite(art.huyetPhong),type:'tree'}];
  const runes=runeLocations.map(([x,y],runeIndex)=>({x,y,runeIndex,h:runeHeight,type:'rune',recoil:0}));
  const cornerFires=fires.filter(p=>p.type==='seal-brazier');
  const enemyFires=shrines.flatMap(({x,y})=>cornerFires.map(p=>({
    ...p,x:p.x+x-sealPlaza.x,y:p.y+y-sealPlaza.y
  })));
  const props=[...bridgeRails(land.crossings),...makeChains(portals),...ruins,...land.rocks,...enemyFires,...snags,...plants,...fires,...sealWardObjects(standards),...towers.map(p=>({...p,...smallBuildingSprite(p)})),...runes,sealAltar,...portals.map(p=>({...p,...sealGateSprite(p)}))];
  const motion=createSealMotion(),lit=new Set(runes.map(r=>r.runeIndex));
  const forest=createForestEffects(land,plants),air=battlefieldAir(land);
  const objects=props.map(p=>{
    const [x,y]=world(p.x,p.y);
    return {type:p.type,x,y,w:p.w*scale||60,h:p.h*scale||100};
  });
  function drawLandscape(g,b,time,hero,actor,reduced=false){
    const [x,y]=local(b.x,b.y),bounds={x,y,width:b.width/scale,height:b.height/scale};
    const [hx,hy]=hero?local(hero.x,hero.y):[-999,-999];
    const viewer={x:hx,y:hy,jumpHeight:(hero?.jumpHeight??0)/scale,mounted:hero?.mounted};
    const t=reduced?0:time;
    const fx=ritual(actor?.invasion,reduced);
    const shattered=fx?.broken?Math.floor(fx.end*4):0;
    motion.update(t,shattered?new Set([...lit].slice(shattered)):lit);
    g.save();
    if(fx?.flash)g.translate(Math.round(Math.sin(t*51)*fx.flash*3),Math.round(Math.cos(t*41)*fx.flash*2));
    const light=motion.lighting(reduced),sky=air.frame(t,reduced);
    g.drawImage(terrain,0,0,mapWidth,mapHeight);
    g.save();project(g);
    air.drawGround(g,bounds,sky);
    drawVents(g,bounds,land,t,reduced);
    drawWallLights(g,light,t);
    if(sealArrayVisible(bounds)){
      drawSealLight(g,light,t);
      barrier(g,fx,t);
    }
    for(const shrine of shrines){
      const dx=shrine.x-sealPlaza.x,dy=shrine.y-sealPlaza.y;
      if(!sealArrayVisible({...bounds,x:x-dx,y:y-dy}))continue;
      g.save();g.translate(dx,dy);
      for(const fire of cornerFires)drawBrazierGround(g,fire,t,reduced);
      g.restore();
    }
    for(const portal of portals){g.save();g.translate(portal.x-sealGate.x,portal.y-sealGate.y);drawThresholdLight(g,light);g.restore();}
    for(const fire of fires)drawBrazierGround(g,fire,t,reduced);
    forest(g,x,y,bounds.width,bounds.height,t,reduced);
    const layers=[];
    for(const p of props){
      const reach=Math.max(260,p.w/2||0);
      if(p.x<x-reach||p.x>x+bounds.width+reach||p.y<y-100||p.y>y+bounds.height+280)continue;
      if(p.type==='tree'&&!p.drawCanopyBody)ellipse(g,'#180e2770',p.x,p.y,p.w*.24,6);
      layers.push({y:world(p.x,p.y)[1],draw(){
        g.save();project(g);
        switch(p.type){
          case 'basalt':case 'snag':drawRelic(g,p,art.basalt,viewer);break;
          case 'rail':
            if(viewer.y<p.y&&viewer.y>p.y-66&&Math.abs(viewer.x-p.x)<23)g.globalAlpha=.48;
            g.drawImage(p.image,p.x-36,p.y-112,p.w,p.h);break;
          case 'pavilion':drawSmallBuilding(g,p,viewer,t,reduced);break;
          case 'chains':chains(g,p,viewer,fx,t);break;
          case 'seal':portal(g,p,fx,t);drawSealGate(g,p,viewer,light,t);break;
          case 'seal-altar':drawSealAltar(g,viewer,light,t,shattered>=3);break;
          case 'seal-ward':drawSealWard(g,p,viewer,light,t);break;
          case 'rune':
            if(shattered>p.runeIndex){
              const fall=reduced?1:Math.min(1,fx.end*4-p.runeIndex-1);
              g.translate(p.x,p.y);g.rotate(fall*1.36);g.translate(-p.x,-p.y);g.globalAlpha=1-.82*fall;
            }
            drawSealRune(g,p,viewer,motion,t,reduced);break;
          case 'tree':case 'shrub':foliage(g,p,viewer,t,reduced);break;
          default:drawSectBrazier(g,p,t,reduced,viewer);
        }
        g.restore();
      }});
    }
    g.restore();
    if(actor){
      actor.drawDashGhosts(layers);
      actor.drawCrowd?.(layers,b);
      const enemies=actor.enemies??[],labels=[];
      // Reserve room for the locked target first. Keep every warning on the ground.
      const priority=m=>m.selected?4:m.kind==='ma-quan'?3:m.state==='cast'?2:m.kind==='do-hon'?1:0;
      for(const mob of enemies.filter(priority).sort((a,b)=>priority(b)-priority(a))){
        const size=roster[mob.kind].size;
        const x=mob.x,y=mob.y-size;
        if(!labels.some(label=>Math.abs(label.x-x)<180&&Math.abs(label.y-y)<44))labels.push({x,y,mob});
      }
      for(const mob of enemies){
        if(mob.x<b.x-600||mob.x>b.x+b.width+600||mob.y<b.y-600||mob.y>b.y+b.height+600)continue;
        if(mob.zones?.length)drawThreat(g,mob,reduced);
        if(mob.basic)layers.push({y:Math.max(mob.y,mob.basic.y)+1,draw:()=>drawBasic(g,mob,reduced)});
        layers.push({y:mob.y,draw:()=>enemyArt(g,mob,time,reduced,labels.some(label=>label.mob===mob))});
      }
      layers.push({y:hero.y,draw(){actor.drawAfterimages();actor.drawHero();}});
    }
    layers.sort((a,b)=>a.y-b.y);
    for(const layer of layers)layer.draw();
    g.save();project(g);air.drawAir(g,bounds,sky,viewer);g.restore();
    g.restore();atmosphere(g,b,fx,t);
  }
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4});
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,view=canvasViewport(ctx);
      const z=zoom({scene:.82,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/z,height=view.height/z,density=ctx.canvas.width/width;
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*.12-(actor?.focusOffset??0)},width,height,mapWidth,mapHeight,density);
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      drawLandscape(ctx,{x:cx,y:cy,width,height},time,hero,actor,reduced);
      effects.drawCombatMotes();effects.drawPowder();ctx.restore();
    };
  }
  let overview;
  function createOverview(){
    if(!overview){
      overview=canvas(mapWidth/4,mapHeight/4);
      const g=overview.getContext('2d');
      g.scale(.25,.25);
      drawLandscape(g,{x:0,y:0,width:mapWidth,height:mapHeight},0,null,null,true);
    }
    return overview;
  }
  return {id,title,mapWidth,mapHeight,spawn,canWalk,slideAlong,stepLift,zoneAt,objects,trainingPosts:[],minimapMarkers:markers,
    drawLandscape,createRenderer,createOverview,dispose(){terrain.width=0;overview=undefined;},
    leavesFootprint:()=>false,emitsDashDust:canWalk,
    environment:{palette:{cloudLight:['#d7d5ed','#ebd6df'],cloudShadow:'#484463',cloudMid:'#857da0',
      dustShadow:'#514965',dustLight:'#ddbc97'},showsGroundTrace:()=>false,emitsWindDust:canWalk,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
