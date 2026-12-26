import {drawAir} from './air.js';
import {drawAltar} from './altar.js';
import {presence} from '../../net/presence.js';
import {canvasViewport,clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createViewZoom} from '../../engine/view-zoom.js';
import {centeredView} from '../../engine/player-camera.js';
import {createSealClock,drawSealLocks} from '../trial-seal.js';
import {mapWidth,mapHeight,local,entry,crossing,valley,forest,forge,tomb,lock,gates,spawn,sealY,altar,pool,canWalk,landscape,zoneAt,markers,encounters,inArena,flights} from './layout.js';
import {heightAt,rise,project,groundPointAt} from './elevation.js';
import {createGround,overview} from './terrain.js';
import {drawSpring} from './spring.js';
import {blade} from './relics.js';
import {arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {stage,covers,drawProp,frameOf,localCover} from './scenery.js';
import {shadeTree} from './sword-grove.js';
import {createRushes} from './wind.js';

const openMs=1500, gap=112*gates[1].size;
const sealFoot=project(gates[1].x,sealY)[1];
const poolLift=heightAt(pool.x,pool.y),altarLift=heightAt(altar.x,altar.y);
const lights=[
  [...local(forge,0,-178),'#ff57204a'],[...local(tomb,0,-188),'#ad8dfa49'],
  [gates[0].x,gates[0].y-20,'#59d9dc25'],[gates[1].x,gates[1].y-2,'#68f5ee35']
].map(([x,y,c])=>[...project(x,y),c]);

// Stagger each pair relative to the centre sword. The last pair finishes at 1500 ms.
export const release=(age,index)=>Math.max(0,Math.min(1,(age-170*Math.abs(index))/990));
export function drawSeal(g,time,age){
  if(age>=openMs)return;
  const gate=gates[1],edge=131*gate.size;
  g.save();g.translate(gate.x,sealFoot);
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

const stairs=flights.flat();
// Four side treads or five front treads, including the lip inside the court.
function stepLift(hero){
  if(!hero.stride||hero.mounted)return 0;
  for(const f of stairs){
    const u=hero.x-f.x,v=hero.y-f.y;
    if(Math.abs(u*f.dy-v*f.dx)>f.half)continue;
    const d=u*f.dx+v*f.dy,start=f.dx?-18:f.run-54;
    if(d<start||d>f.run)continue;
    const pitch=f.dx?(f.run-start)/4:10;
    return 2.4*Math.sin(Math.PI*Math.min(f.dx?4:5,(d-start)/pitch))**2;
  }
  return 0;
}

// Keep XY responsive. Only the height component trails the runner on a slope.
// Approach each distinct roof locally, even when a lower path passes its latitude.
function basinView(){
  let lift,lastX,lastY;
  return ({x,y},dt,reduced)=>{
    const z=heightAt(x,y);
    if(!dt||reduced||lift===undefined||Math.hypot(x-lastX,y-lastY)>96)lift=z;
    else lift+=(z-lift)*-Math.expm1(-9*dt);
    lastX=x;lastY=y;
    const near=(a,b,r,span,aspect=1)=>{
      const f=clamp((r-Math.hypot(x-a,(y-b)*aspect))/span,0,1);
      return f*f*(3-2*f);
    };
    const entryFocus=near(entry[1],entry[2]-56,450,300);
    const seal=near(lock[1],lock[2]-34,450,300);
    const smith=near(forge[1],forge[2]-74,450,300);
    const grave=near(tomb[1],tomb[2]-74,450,300);
    const focus=Math.max(entryFocus,seal,smith,grave);
    const court=near(altar.x,altar.y,760,420,1.3);
    const grove=near(forest[1],forest[2],385,385);
    const lake=near(pool.x,pool.y+120,715,510);
    const cemetery=near(valley[1],valley[2],660,660);
    const crossroads=near(crossing[1],crossing[2],445,445);
    // Look farther out on both the long traverses and the descent into the pit.
    const grade=clamp(Math.hypot(heightAt(x-100,y)-heightAt(x+100,y),
      heightAt(x,y-100)-heightAt(x,y+100))/70,0,1);
    const scale=.82-.12*lake-.245*cemetery-.12*crossroads-.1*court-.11*focus-.09*grove-.065*grade;
    const look=.07+.24*lake-.07*cemetery+.16*crossroads+.13*court+.09*grove+.12*focus;
    const roof=Math.max(462*entryFocus,(lock[2]-gates[1].y+286*gates[1].size)*seal,468*smith,570*grave);
    return {y:y-lift,scale,look,roof};
  };
}

export function createMap(ctx) {
  const current=()=>{ const trial=presence.trial(); return trial?.id==='kiem-trung'?trial:undefined; };
  const {props}=landscape(), ground=createGround();
  const scenery=stage(props);
  const fragment=scenery.find(p=>p.kind==='tip');
  const trees=scenery.filter(p=>p.variety),rushes=createRushes();
  const sealOverlay=[{x:gates[1].x,y:sealY,w:gap*2,h:0}], tall=385;
  let raster;

  function createRenderer({hero},actor,effects,manualZoom=()=>1) {
    const zoom=createViewZoom({response:4}), sealClock=createSealClock(openMs),camera=basinView();
    let charge=0;
    return (dt,time)=>{
      const reduced=effects.reducedEffects.matches, t=reduced?0:time, view=canvasViewport(ctx), room=current();
      const eye=camera(hero,dt,reduced);
      const scale=zoom({scene:eye.scale,user:manualZoom(),dt,reduced,fit:Math.max(view.width/mapWidth,view.height/(mapHeight+rise))});
      const width=view.width/scale, height=view.height/scale, density=ctx.canvas.width/width;
      const ahead=Math.min(height*(eye.look+clamp(eye.roof/height-.69,0,.255)),Math.max(0,height/2-94));
      const {cx,cy}=centeredView({x:hero.x,y:eye.y-ahead},width,height,mapWidth,mapHeight,density,-rise);
      const age=sealClock(room,reduced,performance.now());
      charge+=(bossCharge(room,presence.hunts())-charge)*(reduced?1:-Math.expm1(-dt*2.4));
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      ctx.setTransform(density,0,0,density,-Math.round(cx*density),-Math.round(cy*density));
      ground(ctx,{x:cx,y:cy,width,height});
      if (cx<pool.x+460 && cx+width>pool.x-460 && cy<pool.y-poolLift+210 && cy+height>pool.y-poolLift-400){
        ctx.save();ctx.translate(0,-poolLift);
        drawSpring(ctx,t,reduced);
        ctx.restore();
      }
      if (cx<altar.x+565 && cx+width>altar.x-565 && cy<altar.y-altarLift+360 && cy+height>altar.y-altarLift-360){
        ctx.save();ctx.translate(0,-altarLift);
        drawAltar(ctx,t,reduced,charge);
        ctx.restore();
      }
      if(graphics.light){
        for(const [x,y,c] of lights){
          if(x>cx-350&&x<cx+width+350&&y>cy-240&&y<cy+height+240)wash(ctx,x,y,350,240,c);
        }
      }
      if(graphics.shadows)for(const tree of trees){
        if(tree.x<cx-255||tree.x>cx+width+255||tree.y<cy-160||tree.y>cy+height+80)continue;
        shadeTree(ctx,tree);
      }
      rushes(ctx,cx,cy,width,height,t,reduced);
      // The detached blade is flat along a diagonal, entirely under the
      // actors. Using the high end as a sort key hid feet along its edge.
      if(fragment.x+48>=cx&&fragment.x-251<=cx+width&&fragment.y+78>=cy&&fragment.y-53<=cy+height)
        drawProp(ctx,fragment,t,{reduced});
      const layers=[];
      actor.drawDashGhosts(layers);
      // The draw closures already project the bodies. Sort their ground contacts
      // in the same space as the static scenery, leaving HUD labels at Infinity.
      for(const layer of layers)if(layer.x!==undefined)layer.y-=heightAt(layer.x,layer.y);
      const foot=project(hero.x,hero.y)[1];
      layers.push({y:foot,draw(){ actor.drawAfterimages(); actor.drawHero(); }});
      if(cx<gates[1].x+260&&cx+width>gates[1].x-260&&cy<sealFoot+155&&cy+height>sealFoot-500)
        layers.push({y:sealFoot,draw:()=>drawSeal(ctx,t,age)});
      layers.sort((a,b)=>a.y-b.y);
      let next=0;
      for (const p of scenery) {
        if (p===fragment||p.y<cy-(p.kind==='great'?102:p.variety?56:32)) continue;
        if (p.y>cy+height+tall) break;
        const [w,h]=frameOf(p);
        if (p.x+w<cx || p.x-w>cx+width || p.y-h*1.2>cy+height) continue;
        while (next<layers.length && layers[next].y<p.y) layers[next++].draw();
        // A moving enemy can also pass behind a monument.
        const behind=covers(p,hero.x,foot);
        let hidden=behind?1:0;
        if(localCover(p)){
          // Keep the last positions for the short fade back to opaque.
          // A large silhouette can overlap several combatants.
          let spots;
          if(behind)spots=[{x:hero.x,y:foot}];
          for(const a of layers){
            if(a.y>=p.y)break;
            if(a.x===undefined||!covers(p,a.x,a.y))continue;
            (spots??=[]).push({x:a.x,y:a.y});
            hidden=1;
          }
          if(spots)p.spots=spots;
        }else if(!behind&&layers.some(a=>a.x!==undefined&&a.y<p.y&&covers(p,a.x,a.y)))hidden=.68;
        p.cover=reduced?hidden:(p.cover??0)+(hidden-(p.cover??0))*Math.min(1,dt*12);
        drawProp(ctx,p,t,{reduced,cover:p.cover<.01?0:p.cover,charge:charge&&inArena(p.x,p.planY)?charge:0});
      }
      while (next<layers.length&&layers[next].y!==Infinity) layers[next++].draw();
      drawAir(ctx,cx,cy,width,height,t,reduced);
      while (next<layers.length) layers[next++].draw();
      effects.drawCombatMotes(); effects.drawPowder();
      ctx.restore();
    };
  }
  return {id:'kiem-trung',title:'Kiếm Trủng',mapWidth,mapHeight,spawn,zoneAt,
    surfaceHeightAt:heightAt,project,groundPointAt,stepLift,
    canWalk:(x,y)=>canWalk(x,y,!!current()?.open),objects:props,trainingPosts:[],
    minimapMarkers:markers,minimapPatrols:encounters(),dispose:ground.dispose,createRenderer,
    createOverview:()=>raster??=overview(),overviewRevision:()=>!!current()?.open,
    drawOverviewOverlay(g,x,y,scale,whole) { if (!current()?.open) drawSealLocks(g,x,y,scale,whole,sealOverlay,'#7ff0dd'); },
    leavesFootprint:()=>false,emitsDashDust:()=>false,
    environment:{palette:{cloudLight:['#a9d7d6','#e9fbf6'],cloudShadow:'#1f2a3a',cloudMid:'#5a7884',dustShadow:'#2c303c',dustLight:'#a8b2b4'},
      showsGroundTrace:()=>false,emitsWindDust:()=>false,showsWindTrace:()=>false,rippleOrigin:()=>undefined,showsRipple:()=>false}};
}
