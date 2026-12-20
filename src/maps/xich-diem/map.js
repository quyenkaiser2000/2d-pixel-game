import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {mapWidth,mapHeight,spawn,canWalk,landscape,zoneAt,markers,sealY} from './layout.js';
import {createGround,overview} from './terrain.js';
import {scenery,drawLava} from './scenery.js';

function barrier(g,t,progress){
  if(progress?.open&&!(progress.openedAge<950))return;
  g.save();g.translate(spawn[0],sealY);
  g.globalAlpha=progress?.open?1-progress.openedAge/950:1;
  const beam=g.createLinearGradient(0,-74,0,0);
  beam.addColorStop(0,'#ff451000');beam.addColorStop(1,'#ff58199e');
  for(let x=-920;x<=920;x+=8){
    if(!canWalk(spawn[0]+x,sealY,true))continue;
    g.fillStyle=beam;g.fillRect(x-4,-74,8,74);
    g.fillStyle='#ffd171';g.fillRect(x-4,-3,8,3);
    g.fillRect(x,-Math.floor(((x+920)*1.73+t*26)%69),2,4);
  }
  g.font='bold 14px serif';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#321522';
  const title=progress?.open?'Đã phá phong ấn':'Phong ấn Ma Viên';
  g.strokeText(title,0,-40);g.fillStyle='#ffe29e';g.fillText(title,0,-40);
  g.restore();
}

export function createMap(ctx,art){
  const current=()=>{
    const state=presence.trial();
    return state?.id==='xich-diem'?state:null;
  };
  const {at,props:objects}=landscape(),ground=createGround(),{paint,sources,contact}=scenery(art);
  let raster;
  function drawLandscape(g,bounds,t,hero,actor){
    const {x,y,width,height}=bounds;
    ground(g,bounds);
    sources(g);
    drawLava(g,bounds,at,t);
    const nearby=objects.filter(p=>p.y>y-60&&p.y<y+height+480&&p.x>x-230&&p.x<x+width+230);
    const lifts=nearby.map(p=>contact(g,p));
    const layers=[];
    actor?.drawDashGhosts(layers);
    if(actor)layers.push({y:hero.y,draw(){actor.drawAfterimages();actor.drawHero();}});
    layers.sort((a,b)=>a.y-b.y);
    let next=0;
    for(const [i,p] of nearby.entries()){
      while(next<layers.length&&layers[next].y<p.y)layers[next++].draw();
      if(hero&&p.y>hero.y&&p.y-hero.y<p.size*1.6+20&&Math.abs(p.x-hero.x)<p.size*.47)g.globalAlpha=.42;
      paint(g,p,t,lifts[i]);g.globalAlpha=1;
      if(p.kind==='gate'&&p.y===sealY)barrier(g,t,current());
    }
    while(next<layers.length)layers[next++].draw();
    ground.front(g,hero);
    for(let i=0;i<mapWidth*mapHeight/8500;i++){
      const v=((i*1297-t*14)%mapHeight+mapHeight)%mapHeight;
      if(v<y||v>y+height)continue;
      const u=(i*631)%mapWidth+Math.sin(t+i)*13;
      if(u<x||u>x+width)continue;
      g.globalAlpha=.56+.43*Math.sin(t*2+i);
      g.fillStyle=i%3?'#ff9b47':'#ffe08b';g.fillRect(Math.floor(u),Math.floor(v),2,2);
    }
    g.globalAlpha=1;
  }
  function createRenderer({hero},actor,effects,manualZoom=()=>1){
    const zoom=createViewZoom({response:4});
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches,view=canvasViewport(ctx);
      const scale=zoom({scene:.74,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale,height=view.height/scale,density=ctx.canvas.width/width;
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*(.22+.14*Math.max(0,1-Math.hypot(hero.x-6216,hero.y-3240)/510))},width,height,mapWidth,mapHeight,density);
      ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      drawLandscape(ctx,{x:cx,y:cy,width,height},reduced?0:time,hero,actor);
      effects.drawCombatMotes();effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:'xich-diem',title:'Xích Diễm Địa Cung',mapWidth,mapHeight,spawn,zoneAt,
    canWalk:(x,y)=>canWalk(x,y,!!current()?.open),objects,trainingPosts:[],drawLandscape,
    minimapMarkers:markers,dispose:ground.dispose,createOverview:()=>raster??=overview(),createRenderer,
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#f6a557','#ffd99c'],cloudShadow:'#342635',cloudMid:'#885044',
      dustShadow:'#392535',dustLight:'#f2b478'},showsGroundTrace:()=>false,emitsWindDust:()=>false,
      showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
