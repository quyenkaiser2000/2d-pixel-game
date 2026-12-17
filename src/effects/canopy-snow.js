import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {graphics} from '../engine/graphics.js';
import {breezeAt} from './mountain-air.js';
import {arc,TAU} from '../maps/tong-mon/inlay-art.js';
import {smallSprite} from '../maps/tong-mon/static-sprite.js';
import {onWaterfallPool} from '../maps/snow-glacier.js';
import {springRadius} from '../maps/snow-valley.js';

// Loose snow sits on the ridge of a particular bough. The tree renderer has
// already applied scale to its sprite, but the local origin is still the root.
function shelvesFor(tree,art) {
  const pine=tree.type==='tree';
  const sx=tree.size*(tree.widthScale??1)*(pine?86/98:1);
  const sy=pine?tree.size*117/130:tree.size;
  return art.snowShelves.map(({x,y,w},i)=>({
    x:x*sx,h:y*sy,r:clamp(w*sx,1.6,9.5),style:(Math.floor(tree.x)+i)%3
  }));
}

const gravity=230;
function landing(world,x,y) {
  if(world.atOpenRiver(x,y) || onWaterfallPool(x,y) || springRadius(x,y)<1) return 'water';
  if(!world.canWalk(x,y)) return;
  return world.leavesFootprint(x,y)?'snow':'solid';
}

// Capture the *bent* branch once. After release both horizontal velocity
// and height are in world units, independent of sway, frame rate and zoom.
export function releaseSnow(world,tree,shelf,bend,wind,rand) {
  const side=Math.sign(shelf.x*(tree.mirror??1)) || 1;
  const x=tree.x+shelf.x*(tree.mirror??1)+shelf.h*bend;
  const depth=tree.y+2+rand()*5*tree.size;
  const z=shelf.h+depth-tree.y;
  const vz=1+rand()*6;
  const vx=side*(4+rand()*5)+wind*(5+rand()*8);
  const ax=wind*6;
  const timeTo=height=>(vz+Math.sqrt(vz*vz+2*gravity*height))/gravity;
  const y=depth+rand()*3;
  let t=timeTo(z);
  // The wooden crossing sits above the water. Its arched deck changes
  // both the visible contact point and the duration of the fall.
  for(let i=0;i<3;i++) {
    const height=z-world.surfaceHeightAt(x+vx*t+ax*t*t*.5,y);
    if(height<=0) return;
    t=timeTo(height);
  }
  const endX=x+vx*t+ax*t*t*.5;
  const surface=landing(world,endX,y);
  if(!surface) return;
  return {x,depth,z,vx,vz,ax,y,endX,endY:y-world.surfaceHeightAt(endX,y),
    duration:t,surface,shelf,seed:Math.floor(rand()*16384)};
}

export function snowPosition(drop,age) {
  const {x,depth,z,vx,vz,ax,y,endX,endY,duration}=drop;
  const t=clamp(age,0,duration);
  if(t>=duration) return {x:endX,y:endY};
  return {x:x+vx*t+ax*t*t*.5,y:depth+(y-depth)*t/duration-z-vz*t+gravity*t*t*.5};
}

// Small irregular banks, lit from the north-west like the needles below.
const tufts=Array.from({length:3},(_,i)=>smallSprite(22,9,5,g=>{
  const rand=randomFrom(489+i*79);
  const outline=[[-9,0],[-8,-2],[-6,-2],[-4,-4],[-1,-5-rand()*1.4],[2,-5],
    [4,-3-rand()],[7,-3],[9,-1],[8,1],[5,1],[3,2],[0,1],[-4,2],[-7,1]];
  polygon(g,'#6896b8',outline.map(([x,y])=>[x,y+1]));
  polygon(g,'#b6d9ed',outline);
  polygon(g,'#f0faff',[...outline.slice(0,8),[7,-1],[3,0],[1,-1],[-4,0]]);
  for(let k=0;k<9;k++) {
    const x=rand()*13-7;
    pixel(g,x,-4+Math.abs(x)*.42,2,1,k%3?'#ffffff':'#deecfe');
  }
}));

function tuft(g,shelf,x,y,scale,flat=1) {
  g.save();
  g.translate(x,y);
  const s=shelf.r/9*scale;
  g.scale(s,s*flat);
  tufts[shelf.style](g,0,0);
  g.restore();
}

function onGround(g,d,age) {
  const t=age-d.duration,x=d.endX,y=d.endY,r=d.shelf.r;
  if(t<-.5 || t>5) return;
  g.save();
  const alpha=g.globalAlpha;
  if(t<0) {
    g.globalAlpha=alpha*(1+2*t)*.48;
    ellipse(g,'#38557a',snowPosition(d,age).x,y,r*(1.25-t),r*.39);
  } else if(d.surface==='water') {
    for(let i=0;i<2;i++) {
      const u=t-i*.16;
      if(u<0 || u>1) continue;
      g.globalAlpha=alpha*(1-u)*.84;
      arc(g,x,y,2+u*16,1+u*6,0,TAU,'#bdf5ff',.85);
    }
  } else {
    const snow=d.surface==='snow';
    g.globalAlpha=alpha*clamp(1-t/(snow?5:1.4),0,1);
    ellipse(g,'#597b9959',x+1,y+1,r*1.9,r*.55);
    tuft(g,d.shelf,x,y,1.64,.35);
    for(let i=0;i<7;i++) {
      const a=i*2.4+d.seed;
      pixel(g,x+Math.cos(a)*r*2,y+Math.sin(a)*r*.66,1+i%3,1,'#f3fcff');
    }
  }
  g.restore();
}

function falling(g,d,age) {
  const {duration,shelf,seed}=d;
  const after=age-duration,r=shelf.r;
  if(after>.64) return;
  const count=Math.ceil((9+r)*graphics.particles/100);
  g.save();
  const alpha=g.globalAlpha;
  if(after<0) {
    const point=snowPosition(d,age),p=age/duration;
    // The clump rolls off, splits, then sheds lighter grains that lag behind.
    g.save();g.translate(point.x,point.y);
    g.rotate(p*(d.vx<0?-1:1)*1.86);
    tuft(g,shelf,0,0,1-.29*p,1+.27*p);
    g.restore();
  }
  if(after<.22) {
    const p=Math.min(1,age/duration);
    for(let i=0;i<count;i++) {
      const lag=.028+.19*(i/count);
      if(age<lag || after>=lag) continue;
      const trail=snowPosition(d,age-lag);
      const dx=Math.sin(i*5+seed)*r*(.5+p);
      const s=i%4===0?2.6:1.25;
      g.globalAlpha=alpha*(.91-.51*i/count);
      pixel(g,trail.x+dx,trail.y,s+1,s+1,'#85adce');
      pixel(g,trail.x+dx,trail.y-1,s,s,'#ffffff');
    }
  }
  if(after>=0) {
    // Individual crumbs have different launch angles and lifetimes. The
    // parabola ends at ground level; no particles sink through the floor.
    const water=d.surface==='water';
    for(let i=0;i<count;i++) {
      const a=seed+i*2.4;
      const p=after/(.25+.38*(i%7)/6);
      if(p>=1) continue;
      const spread=(water?9:14)+r;
      const x=d.endX+Math.cos(a)*spread*p+d.vx*.22*after;
      const y=d.endY+Math.sin(a)*spread*p*.29-4*p*(1-p)*(3+i%5*2.1);
      g.globalAlpha=alpha*(1-p*p);
      pixel(g,x,y,1+i%3,1+i%2,water?'#adf6ff':'#c1dff7');
      pixel(g,x,y-1,1+i%2,1,'#fff');
    }
  }
  g.restore();
}

// One budget per view prevents a dense grove shedding all at once. Each tree
// keeps its own unloaded ledge while fresh snow builds up on that limb.
export function createCanopySnow(ctx,world) {
  const random=randomFrom(93528),trees=new WeakMap(),events=new Map();
  let clock=0,next=1.8,view,enabled,candidate,priority;
  function beginFrame(dt,bounds,reduced,layers) {
    clock+=Math.max(0,dt);
    view=bounds;
    enabled=!reduced && graphics.foliage && graphics.particles>0;
    priority=0;
    candidate=undefined;
    if(!enabled) {
      events.clear();
      next=clock+1.8;
      return;
    }
    for(const [tree,drop] of events) {
      const age=clock-drop.start;
      if(age>drop.rest) events.delete(tree);
      if(age<drop.duration+5) onGround(ctx,drop,age);
      if(age<drop.duration+.64) {
        layers.push({y:drop.depth,draw:()=>falling(ctx,drop,age)});
      }
    }
  }

  function choose(tree,shelves,bend,hit) {
    const gust=breezeAt(tree.x,tree.y,clock);
    const strength=hit?tree.windDirection*tree.windStrength*3:gust;
    const first=Math.floor(random()*shelves.length);
    for(let i=0;i<shelves.length;i++) {
      const shelf=shelves[(first+i)%shelves.length];
      if(shelf.h<14 || shelf.r<1.95) continue;
      const d=releaseSnow(world,tree,shelf,bend,strength,random);
      if(!d || d.x<view.x+9 || d.x>view.x+view.width-9 ||
        d.depth-d.z<view.y+8 || d.y>view.y+view.height-8) continue;
      d.start=clock;
      d.refill=12+random()*9;
      d.rest=d.refill+6+random()*14;
      if(hit) {
        events.set(tree,d);
      } else {
        const weight=(.28+gust)*Math.min(1.4,shelf.r*.27);
        const score=random()**(1/weight);
        if(score>priority) {
          priority=score;
          candidate={tree,drop:d};
        }
      }
      return;
    }
  }

  function drawCaps(g,tree,art,bend=0,loss=0) {
    let state=trees.get(tree);
    if(!state) {
      state={shelves:shelvesFor(tree,art)};
      trees.set(tree,state);
    }
    const active=events.get(tree);
    const hit=tree.windStamp!==state.stamp && tree.sway>0;
    state.stamp=tree.windStamp;
    if(enabled && !active && (hit || clock>=next && loss<.15) && g.globalAlpha>.86) {
      choose(tree,state.shelves,bend,hit);
    }
    for(const shelf of state.shelves) {
      let fill=1-loss;
      if(active?.shelf===shelf) {
        const t=clamp((clock-active.start-3)/(active.refill-3),0,1);
        fill*=t*t*(3-2*t);
      }
      if(fill>.04) tuft(g,shelf,shelf.x,-shelf.h,Math.sqrt(fill),.94*fill);
    }
  }

  function endFrame() {
    if(clock<next || !enabled) return;
    if(candidate) {
      events.set(candidate.tree,candidate.drop);
      next=clock+(2.8+random()*4.3)*Math.sqrt(100/graphics.particles);
    } else next=clock+.58;
  }

  // A loaded limb springs back towards the trunk as the snow comes off.
  function rebound(tree) {
    const drop=events.get(tree);
    if(!drop) return 0;
    const age=clock-drop.start;
    if(age>=.84) return 0;
    return -Math.sign(drop.shelf.x*(tree.mirror??1))*.022*Math.sin(age*15)*(1-age/.84)**2;
  }

  return {beginFrame,drawCaps,endFrame,rebound};
}
