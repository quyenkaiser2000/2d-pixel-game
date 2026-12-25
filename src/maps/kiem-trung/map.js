import {drawAir} from './air.js';
import {drawAltar} from './altar.js';
import {presence} from '../../net/presence.js';
import {canvasViewport} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {createSealClock,drawSealLocks} from '../trial-seal.js';
import {mapWidth,mapHeight,local,entry,crossing,valley,forest,forge,tomb,lock,gates,spawn,sealY,altar,pool,canWalk,landscape,zoneAt,markers,encounters} from './layout.js';
import {createGround,overview} from './terrain.js';
import {drawSpring} from './spring.js';
import {blade} from './relics.js';
import {arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {stage,covers,drawProp,frameOf} from './scenery.js';

const openMs=1500, gap=112*gates[1].size;
const focusPoints=[local(entry,0,-56),local(lock,0,-34),local(forge,0,-74),local(tomb,0,-74)];
const lights=[
  [...local(forge,0,-178),'#ff57204a'],[...local(tomb,0,-188),'#ad8dfa49'],
  [gates[0].x,gates[0].y-20,'#59d9dc25'],[gates[1].x,gates[1].y-2,'#68f5ee35']
];

// Stagger each pair relative to the centre sword. The last pair finishes at 1500 ms.
export const release=(age,index)=>Math.max(0,Math.min(1,(age-170*Math.abs(index))/990));
export function drawSeal(g,time,age){
  if(age>=openMs)return;
  const gate=gates[1],edge=131*gate.size;
  g.save();g.translate(gate.x,sealY);
  for(let i=-3;i<=3;i++){
    const f=release(age,i),lift=f*f,fade=1-lift;
    const x=i*gap*2/7+i*lift*12,y=-7-5*Math.abs(i)+Math.sin(time*1.7+i)*2-310*lift;
    g.save();g.translate(x,y);g.globalAlpha=fade;
    g.transform(1,0,-i*.015,1,0,0);
    const scale=.4+.21*Math.cos(i*.5);
    const length=scale*225;
    const glow=g.createLinearGradient(0,0,0,-length);
    glow.addColorStop(0,'#acfff6ca');glow.addColorStop(.32,'#39e6ca63');glow.addColorStop(1,'#2599be00');
    g.fillStyle=glow;
    g.beginPath();g.moveTo(0,3);
    g.bezierCurveTo(-28,-14,-13,-length*.55,-31,-length);
    g.lineTo(31,-length);g.bezierCurveTo(12,-length*.55,28,-13,0,3);g.fill();
    if(graphics.light)wash(g,0,-23,37,69,'#3affdc93');
    g.save();g.scale(Math.min(.55,scale),scale);blade(g,0);g.restore();
    wash(g,0,0,32,13,'#5bfff1dd');
    diamond(g,0,0,3,11,'#defff9');diamond(g,0,0,11,2,'#faffff');
    for(let j=0;j<7;j++){
      const q=(j*.618+time*.34+i+4)%1;
      g.globalAlpha=fade*(1-q);
      diamond(g,Math.sin(i*3+j*17+q)*15,-q*length,1.3,3,'#cefff5');
    }
    g.restore();
  }
  // Each broken link has its own release time and ballistic arc.
  for(const d of [-1,1])for(let j=0;j<18;j++){
    const s=(j+.5)/18,f=Math.max(0,Math.min(1,(age-510*s)/700));
    const x=d*(edge*s+f*(20+13*Math.sin(j*4)));
    const y=-48+35*s*s-86*f+f*f*(144+30*Math.cos(j));
    g.save();g.globalAlpha=(1-f)**2;g.translate(x,y);
    g.rotate(d*(s*.42+f*(j%2?5:-6)));
    arc(g,0,0,6,j%2?2:4,0,TAU,'#121827',4);
    arc(g,0,0,6,j%2?2:4,0,TAU,j%2?'#b0804e':'#ffdb8b',1.6);
    g.restore();
  }
  const f=Math.min(1,age/390);
  g.globalAlpha=1-f;g.translate(0,-48-25*f);
  wash(g,0,0,44,46,'#26f4d88f');
  for(const [r,c] of [[21,'#10233a'],[18,'#f0c979'],[16,'#163047'],[12,'#5dcbbb'],[10,'#113143']]){
    diamond(g,0,0,r,1.21*r,c);
  }
  diamond(g,0,0,5,10,'#e0fffe');
  g.restore();
}

export function bossCharge(room,hunts){
  return room?.open&&!room.cleared&&hunts.some(m=>m.species==='kiem-trung-boss-0'&&m.hp>0&&2*m.hp<=m.maxHp)?1:0;
}

export function createMap(ctx) {
  const current=()=>{ const trial=presence.trial(); return trial?.id==='kiem-trung'?trial:undefined; };
  const {props}=landscape(), ground=createGround();
  const scenery=stage(props);
  const sealOverlay=[{x:spawn[0],y:sealY,w:gap*2,h:0}], tall=385;
  let raster;

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const zoom=createViewZoom({response:4}), sealClock=createSealClock(openMs);
    let charge=0;
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches, t=reduced?0:time, view=canvasViewport(ctx), room=current();
      // Lại gần đài thì lùi khung hình để thấy trọn chiêu của boss.
      const near=Math.max(0,Math.min(1,(760-Math.hypot(hero.x-altar.x,(hero.y-altar.y)*1.3))/420));
      const focus=Math.max(0,...focusPoints.map(([x,y])=>
        Math.min(1,(450-Math.hypot(hero.x-x,hero.y-y))/300)));
      const grove=Math.max(0,1-Math.hypot(hero.x-forest[1],hero.y-forest[2])/385);
      const lake=Math.max(0,Math.min(1,(715-Math.hypot(hero.x-pool.x,hero.y-pool.y-120))/510));
      const cemetery=Math.max(0,1-Math.hypot(hero.x-valley[1],hero.y-valley[2])/660);
      const crossroads=Math.max(0,1-Math.hypot(hero.x-crossing[1],hero.y-crossing[2])/445);
      const shrineFocus=focus*Math.max(0,Math.min(1,(forge[2]+156-hero.y)/156));
      const scale=zoom({scene:.82-.12*lake-.245*cemetery-.12*crossroads-.1*near-.11*focus-.01*shrineFocus-.09*grove,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/mapHeight)});
      const width=view.width/scale, height=view.height/scale, density=ctx.canvas.width/width;
      // Fit the finial at the default 360-unit viewport. Keep the lower path visible when zoomed in.
      const entrance=Math.max(0,Math.min(1,(hero.y-entry[2]+136)/136))*focus;

      const lift=hero.x>tomb[1]-564?570:Math.abs(hero.x-lock[1])<650?529:468;
      const look=.07+.24*lake-.07*cemetery+.16*crossroads+.13*near+.09*grove+.12*focus+entrance*Math.max(0,Math.min(.22,462/height-.69))
        +shrineFocus*Math.max(0,Math.min(.255,lift/height-.69));
      const {cx,cy}=centeredView({x:hero.x,y:hero.y-height*look},width,height,mapWidth,mapHeight,density);
      const age=sealClock(room,reduced,performance.now());
      charge+=(bossCharge(room,presence.hunts())-charge)*(reduced?1:-Math.expm1(-dt*2.4));
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,{x:cx,y:cy,width,height});
      if (cx<pool.x+460 && cx+width>pool.x-460 && cy<pool.y+210 && cy+height>pool.y-400)
        drawSpring(ctx,t,reduced);
      if (cx<altar.x+565 && cx+width>altar.x-565 && cy<altar.y+360 && cy+height>altar.y-360)
        drawAltar(ctx,t,reduced,charge);
      if(graphics.light){
        for(const [x,y,c] of lights){
          if(Math.abs(x-hero.x)<width && Math.abs(y-hero.y)<height)wash(ctx,x,y,350,240,c);
        }
      }
      const layers=[];
      actor.drawDashGhosts(layers);
      layers.push({y:hero.y,draw(){ actor.drawAfterimages(); actor.drawHero(); }});
      if (cy<sealY+40 && cy+height>sealY-500) layers.push({y:sealY,draw:()=>drawSeal(ctx,t,age)});
      layers.sort((a,b)=>a.y-b.y);
      let next=0;
      for (const p of scenery) {
        if (p.y<cy-(p.kind==='tip'?84:30)) continue;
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
    drawOverviewOverlay(g,x,y,scale,whole) { if (!current()?.open) drawSealLocks(g,x,y,scale,whole,sealOverlay,'#7ff0dd'); },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#a9d7d6','#e9fbf6'],cloudShadow:'#1f2a3a',cloudMid:'#5a7884',dustShadow:'#2c303c',dustLight:'#a8b2b4'},
      showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
