import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {centeredView} from '../../engine/player-camera.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {sealY,landscape,spawn,zoneAt,mapWidth,mapHeight,markers,canWalk} from './layout.js';
import {createGround,overview} from './terrain.js';
import {createCourts,scenery} from './scenery.js';
import {createStorm} from './storm.js';

export {assets} from './assets.js';
function barrier(g,t,progress){
  if(progress?.open&&!(progress.openedAge<950))return;
  g.save();g.translate(4200,sealY);
  g.globalAlpha=progress?.open?1-progress.openedAge/950:1;
  const beam=g.createLinearGradient(0,-88,0,0);
  beam.addColorStop(0,'#735bff00');beam.addColorStop(1,'#8247efbd');
  for(let x=-720;x<=720;x+=8){
    if(!canWalk(4200+x,sealY,true))continue;
    g.fillStyle=beam;g.fillRect(x-4,-88,8,88);
    g.fillStyle='#aaebff';g.fillRect(x-4,-3,8,3);
    g.fillRect(x,-Math.floor(((x+720)*1.73+t*26)%84),2,4);
  }
  g.font='bold 14px serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#201346';
  const title=progress?.open?'Đã phá phong ấn':'Phong ấn Lôi Long';
  g.strokeText(title,0,-40);g.fillStyle='#fff0b0';g.fillText(title,0,-40);g.restore();
}

export function createMap(ctx,art,{explore=false}={}){
  function current(){
    const progress=presence.trial();
    return progress?.id==='thien-loi'?progress:null;
  }
  const {props:objects}=landscape(),ground=createGround(),courts=createCourts(ground.court);
  const {paint,isle,contact}=scenery(art),storm=createStorm(isle);
  function drawLandscape(g,b,t,hero,actor,reduced=false){
    storm.sky(g,b,t);ground(g,b);storm.water(g,b,t,reduced);courts(g,t,b);
    const layers=[];
    for(const p of objects){
      if(p.x<b.x-300||p.x>b.x+b.width+300||p.y<b.y-100||p.y>b.y+b.height+530)continue;
      contact(g,p);
      layers.push({y:p.y,draw(){
        const fade=hero&&hero.y<p.y&&p.y-hero.y<1.5*p.w+45&&Math.abs(hero.x-p.x)<p.w*.48;
        if(fade)g.globalAlpha=.44;
        paint(g,p,t,reduced);g.globalAlpha=1;
        if(p.kind==='seal'&&!explore)barrier(g,t,current());
      }});
    }
    if(actor){
      actor.drawDashGhosts(layers);
      layers.push({y:hero.y,draw(){actor.drawAfterimages();actor.drawHero();}});
    }
    layers.sort((a,b)=>a.y-b.y);
    for(const item of layers)item.draw();
    storm.air(g,b,t,reduced);
  }
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4});
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,view=canvasViewport(ctx);
      const scale=zoom({scene:.74,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      const focus=Math.max(0,1-Math.abs(hero.x-4200)/560)*Math.max(0,1-Math.max(0,hero.y-1744)/420);
      const falls=Math.max(0,1-Math.hypot(hero.x-7300,hero.y-3600)/370);
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*(.17+.13*focus-.14*falls)},width,height,mapWidth,mapHeight,density);
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      drawLandscape(ctx,{x:cx,y:cy,width,height},reduced?0:time,hero,actor,reduced);
      effects.drawCombatMotes();effects.drawPowder();ctx.restore();
    };
  }
  let raster;
  return {id:'thien-loi',title:'Thiên Lôi Cổ Điện',mapWidth,mapHeight,spawn,zoneAt,objects,trainingPosts:[],
    canWalk:(x,y)=>canWalk(x,y,explore||!!current()?.open),minimapMarkers:markers,dispose:ground.dispose,createOverview:()=>raster??=overview(),createRenderer,drawLandscape,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#bcdcff','#efe5ff'],cloudShadow:'#203053',cloudMid:'#718dc2',
      dustShadow:'#263754',dustLight:'#c7e8fa'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
