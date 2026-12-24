import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {createSealClock,drawSealLocks} from '../trial-seal.js';
import {mapWidth,mapHeight,spawn,sealY,altar,pool,canWalk,landscape,zoneAt,markers,encounters} from './layout.js';
import {createGround,overview} from './terrain.js';
import {covers,drawProp,frameOf} from './scenery.js';

const openMs=1500, gap=112*1.18;

// Kết giới ở Khóa Kiếm Môn: hàng phi kiếm cắm chéo khóa lối, tan thành ánh sáng khi quái đã sạch.
function drawSeal(g,time,age) {
  if (age>=openMs) return;
  const fade=1-Math.min(1,age/openMs), y=sealY+14;
  g.save();
  g.globalAlpha=fade;
  const wash=g.createLinearGradient(0,y-126,0,y+10);
  wash.addColorStop(0,'#43d6cb00'); wash.addColorStop(1,'#43d6cb66');
  g.fillStyle=wash; g.fillRect(spawn[0]-gap,y-126,gap*2,136);
  const count=11;
  for (let i=0;i<count;i++) {
    const x=spawn[0]-gap+(i+.5)*gap*2/count, lift=age>0?(age/openMs)**2*220:Math.sin(time*1.7+i)*3, lean=(i%2?1:-1)*.16;
    g.save();
    g.translate(Math.round(x),Math.round(y-lift));
    g.transform(1,0,lean,1,0,0);
    g.fillStyle='#0c2a36'; g.fillRect(-5,-102,10,92);
    g.fillStyle='#8ff3e4'; g.fillRect(-3,-100,3,88);
    g.fillStyle='#2fa3a8'; g.fillRect(0,-100,3,88);
    g.fillStyle='#e8c878'; g.fillRect(-11,-106,22,5);
    g.fillStyle='#6d4636'; g.fillRect(-2,-122,4,16);
    g.restore();
  }
  g.restore();
}

export function createMap(ctx,{tombRelics}) {
  const current=()=>{ const trial=presence.trial(); return trial?.id==='kiem-trung'?trial:undefined; };
  const {props}=landscape(), ground=createGround();
  const lock=[{x:spawn[0],y:sealY,w:gap*2,h:0}], tall=300;
  let raster;

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const zoom=createViewZoom({response:4}), sealClock=createSealClock(openMs);
    let charge=0;
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches, t=reduced?0:time, view=canvasViewport(ctx), room=current();
      // Lại gần đài thì lùi khung hình để thấy trọn chiêu của boss.
      const near=Math.max(0,Math.min(1,(760-Math.hypot(hero.x-altar.x,(hero.y-altar.y)*1.3))/420));
      const scale=zoom({scene:.86-.1*near,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale, height=view.height/scale, density=ctx.canvas.width/width;
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*(.08+.07*near)},width,height,mapWidth,mapHeight,density);
      const age=sealClock(room,reduced,performance.now());
      charge+=((room?.open && !room.cleared?1:0)-charge)*Math.min(1,dt*2);
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,{x:cx,y:cy,width,height});
      if (graphics.water && !reduced && cx<pool.x+pool.rx && cx+width>pool.x-pool.rx && cy<pool.y+pool.ry && cy+height>pool.y-pool.ry) {
        for (let i=0;i<26;i++) {
          const a=i*2.4, r=Math.sqrt((i+.5)/26)*.82, x=pool.x+Math.cos(a)*r*pool.rx, y=pool.y+Math.sin(a)*r*pool.ry;
          ctx.globalAlpha=.5*Math.max(0,Math.sin(t*1.2+i*1.9))**2;
          ctx.fillStyle='#b9f7ec'; ctx.fillRect(Math.round(x+Math.sin(t*.5+i)*6),Math.round(y),10+i%4*4,2);
        }
        ctx.globalAlpha=1;
      }
      if (charge>.02 && graphics.light) {
        ctx.save();
        ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=charge*(.34+.1*Math.sin(t*1.8));
        ctx.translate(altar.x,altar.y); ctx.scale(1,altar.ry/altar.rx);
        const light=ctx.createRadialGradient(0,0,20,0,0,altar.rx);
        light.addColorStop(0,'#3fd6ce88'); light.addColorStop(.6,'#1f7f8c33'); light.addColorStop(1,'#1f7f8c00');
        ctx.fillStyle=light; ctx.fillRect(-altar.rx,-altar.rx,altar.rx*2,altar.rx*2);
        ctx.restore();
      }
      const layers=[];
      actor.drawDashGhosts(layers);
      layers.push({y:hero.y,draw(){ actor.drawAfterimages(); actor.drawHero(); }});
      if (cy<sealY+40 && cy+height>sealY-160) layers.push({y:sealY+14,draw:()=>drawSeal(ctx,t,age)});
      layers.sort((a,b)=>a.y-b.y);
      let next=0;
      for (const p of props) {
        if (p.y<cy-8) continue;
        if (p.y>cy+height+tall) break;
        const [,,w,h]=frameOf(p);
        if (p.x+w<cx || p.x-w>cx+width || p.y-h*1.2>cy+height) continue;
        while (next<layers.length && layers[next].y<p.y) layers[next++].draw();
        const hidden=covers(p,hero.x,hero.y)?1:0;
        p.cover=reduced?hidden:(p.cover??0)+(hidden-(p.cover??0))*Math.min(1,dt*12);
        drawProp(ctx,p,tombRelics,t,{cover:p.cover<.01?0:p.cover,charge:p.y<sealY?charge:0});
      }
      while (next<layers.length) layers[next++].draw();
      // Đốm kiếm hồn bay lên và sương thấp.
      if (graphics.particles && !reduced) {
        for (let i=0;i<34;i++) {
          const x=cx+((i*197.3+Math.sin(t*.4+i)*26-cx*.12)%width+width)%width, y=cy+height-((t*(13+i%5*4)+i*83)%(height+40));
          ctx.globalAlpha=.55*Math.abs(Math.sin(t*1.1+i*1.7));
          ctx.fillStyle=i%4?'#86efe0':'#ffe0a0'; ctx.fillRect(Math.round(x),Math.round(y),2,i%3?2:4);
        }
        ctx.globalAlpha=1;
      }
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
