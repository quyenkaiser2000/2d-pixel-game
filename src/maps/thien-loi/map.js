import {presence} from '../../net/presence.js';
import {canvasViewport,clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {centeredView} from '../../engine/player-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {createSealClock,drawSealLocks} from '../trial-seal.js';
import {wash} from '../tong-mon/inlay-art.js';
import {sealY,landscape,spawn,zoneAt,mapWidth,mapHeight,markers,canWalk,encounters,resolveStep} from './layout.js';
import {project,surfaceHeightAt,groundPointAt,terrainRise,visiblePlan,stormView,tangentAt,courtLift,plinth} from './elevation.js';
import {createGround,overview} from './terrain.js';
import {createCourts} from './scenery.js';
import {createStorm,drawSeal} from './storm.js';
import {drawGrove} from './grove.js';
import {conductor} from './discharge.js';
import {drawPalace} from './palace.js';
import {drawCrown} from './palace-crown.js';
import {drawRelic} from './relics.js';
import {drawGuardian} from './qilin.js';

export {assets} from './assets.js';
const palaces={gate:[181,290],seal:[228,413],hall:[212,390],tower:[140,465],drum:[175,340],
  dragon:[462,627],ruin:[168,300]};
const groves=new Set(['pine','maple','dead','peak','gem']);
const lock=[{x:4200,y:sealY,w:1024,h:0}];
const north=-terrainRise-184;

function prepare(p){
  const [x,y]=project(p.x,p.y);
  if(p.kind==='qilin')return {...p,x,y,planY:p.y,radius:71,height:181,cover:0,paint:drawGuardian};
  const palace=palaces[p.kind],grove=groves.has(p.kind);
  const [radius,height]=palace??(grove?[p.w*.61,p.w*1.24]:[Math.max(48,p.w*.79),p.kind==='lamp'?88:220]);
  return {...p,x,y,planY:p.y,plane:tangentAt(p.x,p.y),radius,height,cover:0,
    charge:conductor(p),paint:palace?drawPalace:grove?drawGrove:drawRelic};
}

function shade(g,p){
  const {x,y,w,kind}=p;
  if(kind==='gate'||kind==='seal'){
    for(const s of [-1,1])wash(g,x+s*w*.29,y,65,22,'#080a21d4');
  }else{
    wash(g,x+15,y,p.radius*1.24,49,'#080a21dc');
    wash(g,x+5,y-4,p.radius,20,'#090821d9');
  }
}

function obscures(p,x,y){
  const dx=Math.abs(x-p.x),dy=p.y-y;
  if(dy<0||dy>p.height||dx>p.radius)return 0;
  // Characters remain visible through the gateway until they reach its lintel.
  if((p.kind==='seal'||p.kind==='gate')&&dx<p.w*.16&&dy<46)return 0;
  if(p.kind==='orb'&&dy<18)return 0;
  return .72*clamp((p.radius-dx)/25,0,1)*clamp((p.height-dy)/36,0,1);
}
function stepLift(hero){
  if(hero.mounted||!hero.stride)return 0;
  const h=courtLift(hero.x,hero.y);
  if(h<=0||h>=plinth)return 0;
  return 2.6*Math.sin(Math.PI*h*3/plinth)**2;
}

export function landmarks(room){
  const open=room?.open,count=room?.counts?.[2]??0;
  const survivor=count===1&&room?.dots?.find(p=>p[2]===2);
  return markers.map(p=>{
    if(p.name==='Thiên Lôi Môn')return {...p,siteName:open?'Đã phá phong ấn':'Thiên Lôi Sứ '+count+'/2',dy:14};
    if(p.name==='Cửu Thiên Lôi Điện')return {...p,siteName:room?.cleared?'Đã trấn diệt':open?'Lôi Long thức tỉnh':'Đang phong ấn',left:true};
    if(p.name==='Tây Lôi Điện'||p.name==='Đông Lôi Điện'){
      const left=p.x<4200;
      const down=open||count===2||survivor&&(survivor[0]<4200)!==left;
      return {...p,left,siteName:down?'Đã hạ Thiên Lôi Sứ':'Thiên Lôi Sứ'};
    }
    return p;
  });
}

export function createMap(ctx,art,{explore=false}={}){
  const preview={open:true};
  function current(){
    if(explore)return preview;
    const room=presence.trial();
    return room?.id==='thien-loi'?room:null;
  }
  const {props:objects}=landscape(),ground=createGround(),courts=createCourts(ground.court);
  const props=objects.map(prepare).sort((a,b)=>a.y-b.y);
  const storm=createStorm(),elapsed=createSealClock(1280);
  function drawLandscape(g,b,t,hero,actor,reduced=false,dt=0){
    if(reduced)t=0;
    const plan=visiblePlan(b),room=current(),open=!!room?.open;
    const age=elapsed(room,reduced,performance.now());
    storm.sky(g,b,plan,t);
    ground(g,plan,b,t);
    courts(g,t,b,open,reduced);
    storm.water(g,b,t,reduced);
    const clouds=graphics.cloudShadow&&storm.shadows(t,reduced);
    if(clouds)clouds.drawGround(g,b);
    drawSeal(g,b,t,age,open);
    const layers=[],foot=hero&&project(hero.x,hero.y)[1];
    if(actor){
      actor.drawDashGhosts(layers);
      for(const layer of layers)if(layer.x!==undefined)layer.y-=surfaceHeightAt(layer.x,layer.y);
      layers.push({y:foot,draw(){actor.drawAfterimages();actor.drawHero();}});
    }
    for(const p of props){
      if(p.x+p.radius+55<b.x||p.x-p.radius-55>b.x+b.width||p.y+72<b.y||p.y-p.height-48>b.y+b.height)continue;
      if(graphics.shadows&&p.paint===drawPalace)shade(g,p);
      const target=hero?obscures(p,hero.x,foot):0;
      p.cover+=(target-p.cover)*(reduced||!dt?1:-Math.expm1(-dt*(target>p.cover?27:13)));
      layers.push(p);
    }
    layers.sort((a,b)=>a.y-b.y);
    let i=0;
    for(;i<layers.length&&layers[i].y!==Infinity;i++){
      const p=layers[i];
      if(p.draw){p.draw();continue;}
      g.save();g.globalAlpha*=1-p.cover;
      if(p.kind==='dragon')drawCrown(g,p.x,p.y,t,reduced,open,room?.cleared);
      p.paint(g,p,t,reduced,open,hero,age);
      g.restore();
    }
    ground.front(g,b,hero);
    if(clouds)clouds.drawCanopy(g,b);
    storm.charge(g,b,t,reduced,room);
    storm.air(g,b,t,reduced);
    for(;i<layers.length;i++)layers[i].draw();
  }

  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4}),camera=stormView();
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,view=canvasViewport(ctx),eye=camera(hero,dt,reduced);
      const scale=zoom({scene:eye.scale,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/(mapHeight-north))});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      const ahead=Math.min(height*eye.look,Math.max(0,height/2-91));
      const {cx,cy}=centeredView({x:hero.x,y:eye.y-ahead},width,height,mapWidth,mapHeight,density,north);
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      drawLandscape(ctx,{x:cx,y:cy,width,height},time,hero,actor,reduced,dt);
      effects.drawCombatMotes();effects.drawPowder();ctx.restore();
    };
  }
  let raster;
  return {id:'thien-loi',title:'Thiên Lôi Cổ Điện',mapWidth,mapHeight,spawn,zoneAt,objects,trainingPosts:[],
    project,surfaceHeightAt,groundPointAt,stepLift,resolveStep,
    canWalk:(x,y)=>canWalk(x,y,!!current()?.open),get minimapMarkers(){return landmarks(current());},
    minimapPatrols:encounters(),dispose:ground.dispose,createOverview:()=>raster??=overview(),createRenderer,drawLandscape,
    overviewRevision(){
      const room=current();
      if(room?.open)return room.cleared?'cleared':'open';
      const n=room?.counts?.[2]??0;
      if(n!==1)return n;
      const survivor=room.dots?.find(p=>p[2]===2);
      return survivor?(survivor[0]<4200?'west':'east'):'pending';
    },
    drawOverviewOverlay(g,x,y,scale,whole){
      if(!current()?.open)drawSealLocks(g,x,y,scale,whole,lock,'#bcacff');
    },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#bcdcff','#efe5ff'],cloudShadow:'#203053',cloudMid:'#718dc2',
      dustShadow:'#263754',dustLight:'#c7e8fa'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
