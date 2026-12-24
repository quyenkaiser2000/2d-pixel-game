import {drawAir} from './air.js';
import {drawAltar} from './altar.js';
import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {createSealClock,drawSealLocks} from '../trial-seal.js';
import {mapWidth,mapHeight,spawn,sealY,altar,pool,canWalk,landscape,zoneAt,markers,encounters} from './layout.js';
import {createGround,overview} from './terrain.js';
import {drawSpring} from './spring.js';
import {blade} from './relics.js';
import {arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {stage,covers,drawProp,frameOf} from './scenery.js';

const openMs=1500, gap=112*1.18;

// Kết giới ở Khóa Kiếm Môn: hàng phi kiếm cắm chéo khóa lối, tan thành ánh sáng khi quái đã sạch.
function drawSeal(g,time,age) {
  if (age>=openMs) return;
  const fade=1-Math.min(1,age/openMs), y=sealY+14;
  g.save();
  g.globalAlpha=fade;
  const veil=g.createLinearGradient(0,y-126,0,y+10);
  veil.addColorStop(0,'#43d6cb00'); veil.addColorStop(1,'#43d6cb66');
  g.fillStyle=veil; g.fillRect(spawn[0]-gap,y-126,gap*2,136);
  const count=7;
  // A pair of bound chains release from the middle first.
  for(const d of [-1,1]){
    for(let j=0;j<16;j++){
      const f=j/15,u=spawn[0]+d*(gap*f+(1-f)*gap*(1-fade)),v=y-38-65*f*f;
      g.save();g.translate(u,v);g.rotate(-d*f*.73);
      arc(g,0,0,6,j%2?2:4,0,TAU,'#121827',4);
      arc(g,0,0,6,j%2?2:4,0,TAU,j%2?'#b0804e':'#ffdb8b',1.6);
      g.restore();
    }
  }
  for (let i=0;i<count;i++) {
    const x=spawn[0]-gap+(i+.5)*gap*2/count, lift=age>0?(age/openMs)**2*220:Math.sin(time*1.7+i)*3, lean=(3-i)*.015;
    g.save();
    g.translate(Math.round(x),Math.round(y-lift));
    g.transform(1,0,lean,1,0,0);
    const scale=.4+.21*Math.cos((i-3)*.5);
    if(graphics.light)wash(g,0,-46,22,77,'#46eede68');
    g.scale(Math.min(.55,scale),scale);blade(g,0);
    g.restore();
  }
  g.translate(spawn[0],y-38);
  for(const [r,c] of [[21,'#10233a'],[18,'#f0c979'],[16,'#163047'],[12,'#5dcbbb'],[10,'#113143']]){
    diamond(g,0,0,r,1.21*r,c);
  }
  diamond(g,0,0,5,10,'#e0fffe');
  g.restore();
}

export function createMap(ctx) {
  const current=()=>{ const trial=presence.trial(); return trial?.id==='kiem-trung'?trial:undefined; };
  const {props}=landscape(), ground=createGround();
  const scenery=stage(props);
  const lock=[{x:spawn[0],y:sealY,w:gap*2,h:0}], tall=385;
  let raster;

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const zoom=createViewZoom({response:4}), sealClock=createSealClock(openMs);
    let charge=0;
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches, t=reduced?0:time, view=canvasViewport(ctx), room=current();
      // Lại gần đài thì lùi khung hình để thấy trọn chiêu của boss.
      const near=Math.max(0,Math.min(1,(760-Math.hypot(hero.x-altar.x,(hero.y-altar.y)*1.3))/420));
      const focus=Math.max(0,...[[2400,3440],[2400,1310],[896,1510],[3904,1510],[3896,2790]].map(([x,y])=>
        Math.min(1,(450-Math.hypot(hero.x-x,hero.y-y))/300)));
      const grove=Math.max(0,1-Math.hypot(hero.x-2400,hero.y-2040)/385);
      const scale=zoom({scene:.82-.1*near-.11*focus-.09*grove,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale, height=view.height/scale, density=ctx.canvas.width/width;
      // Fit the finial at the default 360-unit viewport. Keep the lower path visible when zoomed in.
      const entrance=Math.max(0,Math.min(1,(hero.y-3360)/136))*focus;
      const shrine=focus*Math.max(0,Math.min(1,(1740-hero.y)/180));
      const lift=hero.x>1750&&hero.x<3050?427:399;
      const look=.07+.06*near+.07*grove+.12*focus+entrance*Math.max(0,Math.min(.21,458/height-.69))
        +shrine*Math.max(0,Math.min(.16,lift/height-.69));
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*look},width,height,mapWidth,mapHeight,density);
      const age=sealClock(room,reduced,performance.now());
      charge+=((room?.open && !room.cleared?1:0)-charge)*Math.min(1,dt*2);
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,{x:cx,y:cy,width,height});
      if (cx<pool.x+380 && cx+width>pool.x-380 && cy<pool.y+210 && cy+height>pool.y-340)
        drawSpring(ctx,t,reduced);
      if (cx<altar.x+565 && cx+width>altar.x-565 && cy<altar.y+360 && cy+height>altar.y-360)
        drawAltar(ctx,t,reduced,charge);
      if(graphics.light){
        for(const [x,y,c] of [[896,1430,'#ff57204a'],[3904,1420,'#2aefec36'],[2400,3310,'#59d9dc25'],[2400,1190,'#68f5ee35']]){
          if(Math.abs(x-hero.x)<width && Math.abs(y-hero.y)<height)wash(ctx,x,y,350,240,c);
        }
      }
      const layers=[];
      actor.drawDashGhosts(layers);
      layers.push({y:hero.y,draw(){ actor.drawAfterimages(); actor.drawHero(); }});
      if (cy<sealY+40 && cy+height>sealY-400) layers.push({y:sealY+14,draw:()=>drawSeal(ctx,t,age)});
      layers.sort((a,b)=>a.y-b.y);
      let next=0;
      for (const p of scenery) {
        if (p.y<cy-30) continue;
        if (p.y>cy+height+tall) break;
        const [w,h]=frameOf(p);
        if (p.x+w<cx || p.x-w>cx+width || p.y-h*1.2>cy+height) continue;
        while (next<layers.length && layers[next].y<p.y) layers[next++].draw();
        // A moving enemy can also pass behind a monument.
        const hidden=covers(p,hero.x,hero.y)?1:
          layers.some(a=>a.x!==undefined&&a.y<p.y&&covers(p,a.x,a.y))?.68:0;
        p.cover=reduced?hidden:(p.cover??0)+(hidden-(p.cover??0))*Math.min(1,dt*12);
        drawProp(ctx,p,t,{reduced,cover:p.cover<.01?0:p.cover,charge:p.y<sealY?charge:0});
      }
      while (next<layers.length) layers[next++].draw();
      drawAir(ctx,cx,cy,width,height,t,reduced);
      effects.drawCombatMotes(); effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:'kiem-trung',title:'Kiếm Trủng',mapWidth,mapHeight,spawn,zoneAt,
    canWalk:(x,y)=>canWalk(x,y,!!current()?.open),objects:props,trainingPosts:[],
    minimapMarkers:markers,minimapPatrols:encounters(),dispose:ground.dispose,createRenderer,
    createOverview:()=>raster??=overview(),overviewRevision:()=>!!current()?.open,
    drawOverviewOverlay(g,x,y,scale,whole) { if (!current()?.open) drawSealLocks(g,x,y,scale,whole,lock,'#7ff0dd'); },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#a9d7d6','#e9fbf6'],cloudShadow:'#1f2a3a',cloudMid:'#5a7884',dustShadow:'#2c303c',dustLight:'#a8b2b4'},
      showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
