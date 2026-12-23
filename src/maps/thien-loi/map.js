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
import {drawRelic} from './relics.js';
import {drawGuardian} from './qilin.js';
import {createThunder,drawReturns} from './thunderstroke.js';
import {drawSpire} from './thunder-spire.js';
import {drawField,drawHeart} from './thunder-heart.js';
import {drawWestDrum,drawWestHammer} from './west-drum.js';
import {drawEastTower,drawEastSpear} from './east-tower.js';
import {east,west,hallActive,halls,strikeAge} from './hall-circuit.js';
import {arena,tipHeight} from './arena-plan.js';
import {drawArenaSpire} from './arena-spire.js';
import {createArenaStorm} from './arena-storm.js';
import {bell,remnants} from './eastern-plan.js';
import {drawRuinBell} from './ruin-bell.js';
import {bellEcho,createBellStrike,drawRemnant} from './bell-ruins.js';

export {assets} from './assets.js';
const palaces={gate:[181,290],seal:[228,413],ruin:[168,300]};
const sanctuaries={
  drum:[west,208,365,drawWestDrum],hammer:[west,85,225,drawWestHammer],
  tower:[east,185,500,drawEastTower],spear:[east,79,248,drawEastSpear]
};
const groves=new Set(['pine','maple','dead','peak','gem']);
const lock=[{x:4200,y:sealY,w:1024,h:0}];
const north=-terrainRise-380;

function prepare(p){
  const [x,y]=project(p.x,p.y);
  if(p.kind==='bell')return {...p,x,y,radius:158,height:bell.tip+8,cover:0,paint:drawRuinBell};
  if(p.kind==='remnant')return {...p,x,y,radius:37,height:remnants[p.fragment][2]+10,cover:0,paint:drawRemnant};
  if(sanctuaries[p.kind]){
    const [hall,radius,height,paint]=sanctuaries[p.kind];
    return {...p,x,y,planY:p.y,hall,radius,height,cover:0,paint};
  }
  if(p.kind==='orb')return {...p,x,y,planY:p.y,radius:123,height:269,cover:0,paint:drawHeart};
  if(p.spire!==undefined)return {...p,x,y,planY:p.y,radius:44,height:184,cover:0,paint:drawSpire};
  if(p.kind==='receiver')
    return {...p,x,y,planY:p.y,radius:70,height:tipHeight(p.socket)+8,cover:0,paint:drawArenaSpire};
  if(p.kind==='lamp'){
    const hall=halls.find(c=>Math.abs(c.x-p.x)<350&&Math.abs(c.y-p.y)<250);
    if(hall)return {...p,x,y,planY:p.y,hall,radius:33,height:94,cover:0,paint:drawRelic};
  }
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
  const overlap=p.kind==='orb'?clamp((dy-24)/38,0,1):1;
  return .72*overlap*clamp((p.radius-dx)/25,0,1)*clamp((p.height-dy)/36,0,1);
}
function stepLift(hero){
  if(hero.mounted||!hero.stride)return 0;
  const h=courtLift(hero.x,hero.y);
  const top=hero.y<arena.y+arena.h+arena.run?arena.rise:plinth;
  if(h<=0||h>=top)return 0;
  return 2.6*Math.sin(Math.PI*h*(top===arena.rise?arena.steps:3)/top)**2;
}

export function landmarks(room){
  const open=room?.open,count=room?.counts?.[2]??0;
  return markers.map(p=>{
    if(p.name==='Thiên Lôi Môn')return {...p,siteName:open?'Đã phá phong ấn':'Thiên Lôi Sứ '+count+'/2',dy:14};
    if(p.name===arena.name)return {...p,siteName:room?.cleared?'Đã trấn diệt':open?'Lôi Long thức tỉnh':'Đang phong ấn',left:true};
    if(p.name==='Tây Lôi Điện'||p.name==='Đông Lôi Điện'){
      const left=p.x<4200;
      const down=!hallActive(left?west:east,room);
      return {...p,left,siteName:down?'Đã hạ Thiên Lôi Sứ':'Thiên Lôi Sứ'};
    }
    return p;
  });
}

export function createMap(ctx,art,{explore=false}={}){
  const preview=typeof explore==='object'?explore:{open:true};
  function current(){
    if(explore)return preview;
    const room=presence.trial();
    return room?.id==='thien-loi'?room:null;
  }
  const {props:objects}=landscape(),ground=createGround(),courts=createCourts(ground.court);
  const props=objects.map(prepare).sort((a,b)=>a.y-b.y);
  const center=props.find(p=>p.kind==='orb'),thunder=createThunder(center,props);
  const prison=createArenaStorm(props.filter(p=>p.kind==='receiver'),project(arena.x,arena.y));
  const strikeBell=createBellStrike(),chime=props.find(p=>p.kind==='bell');
  const storm=createStorm(),elapsed=createSealClock(1280);
  function drawLandscape(g,b,t,hero,actor,reduced=false,dt=0){
    if(reduced)t=0;
    const plan=visiblePlan(b),room=current(),open=!!room?.open;
    const age=elapsed(room,reduced,performance.now());
    storm.sky(g,b,plan,t);
    ground(g,plan,b,t);
    const boss=explore?preview.boss:room?.open&&hero?.y<2400&&presence.hunts().find(p=>p.species==='thien-loi-boss-0');
    const state=prison.sample(g,b,t,room,boss,actor&&hero,reduced);
    const pulse=thunder.sample(b,t,reduced,actor&&hero);
    // Exploration unlocks the route without defeating either envoy.
    const combat=explore?undefined:room;
    courts(g,t,b,open,reduced,pulse,combat,state);
    storm.water(g,b,t,reduced);
    const clouds=graphics.cloudShadow&&storm.shadows(t,reduced);
    if(clouds)clouds.drawGround(g,b);
    if(b.x<chime.x+390&&b.x+b.width>chime.x-390&&b.y<chime.y+180&&b.y+b.height>chime.y-910)
      strikeBell(g,chime,t,reduced);
    if(state)prison.strikes(g,state,t,reduced,boss&&project(boss.x,boss.y));
    if(center.x+202>b.x&&center.x-202<b.x+b.width&&center.y+48>b.y&&center.y-380<b.y+b.height){
      g.save();g.translate(center.x,center.y);
      drawField(g,t,pulse);
      g.restore();
    }
    drawSeal(g,b,t,age,open);
    const layers=[],foot=hero&&project(hero.x,hero.y)[1];
    if(actor){
      actor.drawDashGhosts(layers);
      for(const layer of layers)if(layer.x!==undefined)layer.y-=surfaceHeightAt(layer.x,layer.y);
      layers.push({y:foot,draw(){actor.drawAfterimages();actor.drawHero();}});
    }
    thunder.draw(g,t,pulse,layers,foot);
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
      if(p.paint===drawArenaSpire)drawArenaSpire(g,p,t,state,reduced);
      else if(p.paint===drawRuinBell||p.paint===drawRemnant)p.paint(g,p,t,reduced,bellEcho(t,reduced));
      else if(p.paint===drawHeart||p.paint===drawSpire){
        g.translate(p.x,p.y);
        if(p.paint===drawHeart)drawHeart(g,t,pulse,reduced);
        else drawSpire(g,pulse?.energy[p.spire]??0,t);
      }else if(p.hall){
        const active=hallActive(p.hall,combat);
        p.paint(g,p,t,reduced,open,hero,age,Number(active));
        if(active&&!reduced&&graphics.light)drawReturns(g,p,t,strikeAge(p.hall,t));
      }else p.paint(g,p,t,reduced,open,hero,age);
      g.restore();
    }
    ground.front(g,b,hero);
    if(clouds)clouds.drawCanopy(g,b);
    storm.charge(g,b,t,reduced,room,combat);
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
    minimapPatrols:encounters(),dispose(){prison.dispose();thunder.dispose();ground.dispose();},
    createOverview:()=>art?.thunderOverview??(raster??=overview()),createRenderer,drawLandscape,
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
