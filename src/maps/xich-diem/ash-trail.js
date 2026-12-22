import {equippedFlightLevel} from '../../characters/artifact-catalog.js';
import {directions} from '../../characters/directions.js';
import {graphics} from '../../engine/graphics.js';
import {ellipse,randomFrom} from '../../engine/pixels.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash,TAU} from '../tong-mon/inlay-art.js';
import {ASH,DECK,ROAD} from './layout.js';
import {surfaceHeightAt,tangentAt} from './elevation.js';
import {terraces,onPavement,courtLift} from './court-plan.js';

const {sin,cos,PI}=Math,pitch=.64;
function material(at,x,y){
  const kind=at(x,y);
  // A stone floor or stair can cover an ash cell. The island between
  // the two iron decks is paved too, despite being flush with the deck.
  if(kind===ASH&&(courtLift(x,y)>0||terraces.some(p=>p.flush&&onPavement(p,x,y))))return ROAD;
  return kind;
}

// Solve the landing contact once at emission. A shard's arc is above the
// slope, not a mirrored parabola on a flat screen. Discard trajectories
// into neighbouring walls, lava or a different surface at the lip.
function eject(at,x,y,mark){
  const {angle,land,dash,kind}=mark;
  const rand=randomFrom(Math.imul(Math.round(x*5),9576893)^Math.round(y*9));
  const count=Math.ceil((land?14:dash?7:4)*graphics.particles/100);
  const flakes=[];
  for(let i=0;i<count;i++){
    const a=land?TAU*(i+rand())/count:angle+PI+(rand()-.5)*(dash?1.78:2.76);
    const range=(land?33:dash?23:12)*(.52+.56*rand());
    const u=cos(a)*range,v=sin(a)*range*pitch;
    if(material(at,x+u,y+v)!==kind)continue;
    const lift=surfaceHeightAt(x+u,y+v)-(y-mark.y);
    if(Math.abs(lift)>range*.62)continue;
    const h=(land?15:dash?10:6)*(.45+.65*rand());
    const spark=kind===DECK||kind===ASH&&i%4===0;
    flakes.push({u,v:v-lift,h,flight:.126*Math.sqrt(h),spark});
  }
  return flakes;
}

// Sample by distance travelled, independently of frame rate. Large jumps
// in position are map transfers or corrections and leave no line of dust.
export function createTrail(at){
  let x,y,last,airborne=false,sliding=false,remaining=8,side=1;
  const marks=[];
  function add(u,v,angle,t,land,dash){
    const kind=material(at,u,v);
    if(kind!==ASH&&kind!==DECK&&kind!==ROAD)return;
    if(kind!==ASH&&!land&&!dash)return;
    const mark={x:u,y:v-surfaceHeightAt(u,v),time:t,angle,land,dash,kind,plane:tangentAt(u,v)};
    mark.flakes=eject(at,u,v,mark);
    marks.push(mark);
    if(marks.length>32)marks.shift();
  }
  return (hero,t,active,dashing=false)=>{
    if(!active||!hero){
      marks.length=0;last=undefined;
      return marks;
    }
    const dx=hero.x-x,dy=hero.y-y,dist=Math.hypot(dx,dy);
    const air=hero.jumpProgress!=null||hero.jumpHeight>0||hero.airDashing;
    const riding=hero.mounted||hero.ko||hero.hp<=0||hero.player&&equippedFlightLevel(hero.player)>0;
    const dash=dashing||sliding;
    const gap=t-last;
    if(last===undefined||gap<0||gap>.24||dist>Math.min(86,8+gap*1050)){
      marks.length=0;remaining=8;side=1;
    }else if(air||riding){
      remaining=8;
    }else if(airborne){
      // A vertical jump has no displacement to infer foot direction from.
      const facing=directions[hero.direction]??directions[2];
      add(hero.x,hero.y,Math.atan2(facing.y/pitch,facing.x),t,true,false);
    }else if(dist>0&&(hero.stride||dash)){
      // Ground dash sets stride to zero. Start a short skid at push-off,
      // sampling the final segment even on the frame recovery begins.
      if(!sliding&&dashing)remaining=0;
      const angle=Math.atan2(dy/pitch,dx);
      for(;remaining<=dist;remaining+=dash?11:15){
        const a=remaining/dist;
        if(!dash)side*=-1;
        const offset=dash?0:3*side;
        add(x+dx*a-offset*sin(angle),y+dy*a+pitch*offset*cos(angle),angle,last+a*gap,false,dash);
      }
      remaining-=dist;
    }
    if(sliding&&!dashing)remaining=8;
    sliding=dashing&&!riding&&!air&&(sliding||dist>0);
    x=hero.x;y=hero.y;airborne=air;last=t;
    while(marks.length&&t-marks[0].time>1.8)marks.shift();
    return marks;
  };
}

const puff=smallSprite(54,18,18,g=>{
  const rand=randomFrom(281);
  for(let i=0;i<15;i++)wash(g,rand()*31-15,rand()*14-7,5+rand()*7,4+rand()*6,'#d6987452');
},{density:1.5});

function impression(g,m,age){
  g.save();
  g.transform(1,m.plane.dx,0,pitch*m.plane.dy,0,0);
  g.rotate(m.angle);
  g.globalAlpha*=.59*(1-age/1.8)**2;
  if(m.dash){
    // A low scrape with raised ridges of ash on either side.
    ellipse(g,'#1b1121a8',0,0,8.6,3);
    for(const side of [-1,1])ellipse(g,'#bb825dac',-2,3.6*side,5.3,.85);
  }else if(m.land){
    for(const side of [-1,1]){
      ellipse(g,'#ce8e6d91',0,side*5.6+1,6,3.5);
      ellipse(g,'#1c1121',0,side*5.6,5.5,3.3);
    }
  }else{
    ellipse(g,'#b17e5ca4',2.6,1,3.6,2.7);
    ellipse(g,'#1c1121',2.6,0,3.9,2.6);
    ellipse(g,'#231322',-3.21,0,1.83,2.29);
  }
  g.restore();
}

function plume(g,m,age){
  const life=age/(m.land?.68:m.dash?.39:.47);
  if(life>=1)return;
  const spread=life*(2-life),drift=life*life*16;
  const scale=(.31+spread*.52)*(m.land?1.37:m.dash?1.1:1);
  const intensity=(1-life)**1.4*(m.kind===ASH?.56:.22);
  // On impact a pair of low puffs split around the feet. Their bases
  // follow the ground tangent, but the hot vapour rises vertically.
  for(let i=0;i<(m.land?2:1);i++){
    const x=m.land?(i?1:-1)*spread*18:-cos(m.angle)*spread*(m.dash?16:9);
    const y=m.land?0:-sin(m.angle)*pitch*spread*(m.dash?16:9);
    g.save();
    g.globalAlpha*=intensity;
    g.translate(x+drift,x*m.plane.dx+y*m.plane.dy-life*(m.land?20:13));
    g.scale(scale,scale);puff(g,0,0);g.restore();
  }
}

function drawMark(g,m,t){
  const age=t-m.time;
  if(m.kind!==ASH&&age>.68)return;
  g.save();g.translate(m.x,m.y);
  if(m.kind===ASH&&!m.struck)impression(g,m,age);
  if(m.kind!==DECK)plume(g,m,age);
  if(age<.54)for(const p of m.flakes){
    const f=age/p.flight;
    if(f>=1)continue;
    const x=p.u*f,base=p.v*f,lift=4*p.h*f*(1-f);
    if(p.spark){
      // The hot end leads; the second pixel trails its instantaneous
      // velocity so its tail points upwards after the apex.
      g.globalAlpha=1-f*f;
      const lag=Math.min(f,.022/p.flight);
      g.fillStyle=f<.6?'#ff8937':'#bb4823';
      g.fillRect(x-p.u*lag,base-lift-(p.v-4*p.h*(1-2*f))*lag,1.8,1.4);
      g.fillStyle=f<.38?'#fff4a7':'#ffba55';
    }else{
      if(graphics.shadows){
        g.globalAlpha=.53/(1+lift*.17);
        g.fillStyle='#150e1e';g.fillRect(x,base,2,1);
      }
      g.globalAlpha=1-f*f*f;
      g.fillStyle=m.kind===ROAD?'#bc9780':p.u<0?'#d99669':'#2b1a31';
    }
    g.fillRect(x,base-lift,1.8,1.45);
  }
  g.restore();
}

export function ashTrail(at){
  const step=createTrail(at);
  const flashes=new Set(),strikes=[];
  let last;
  return (g,hero,t,reduced,dashing,mobs=[])=>{
    const active=!reduced&&graphics.particles>0;
    for(const m of step(hero,t,active,dashing))drawMark(g,m,t);
    if(!active||!hero||t<last||!mobs.length){
      flashes.clear();strikes.length=0;
      last=t;return;
    }
    last=t;
    // A confirmed hit disturbs material once, at the original contact,
    // even if the monster recoils while the same flash is still visible.
    for(const mob of mobs){
      if(!mob.flash){flashes.delete(mob.id);continue;}
      if(flashes.has(mob.id))continue;
      flashes.add(mob.id);
      const {x,y}=mob,kind=material(at,x,y);
      if(kind!==ROAD&&kind!==ASH&&kind!==DECK)continue;
      const mark={kind,x,y:y-surfaceHeightAt(x,y),time:t,angle:0,land:true,struck:true,plane:tangentAt(x,y)};
      mark.flakes=eject(at,x,y,mark);
      strikes.push(mark);
    }
    while(strikes.length&&(strikes.length>12||t-strikes[0].time>.68))strikes.shift();
    for(const mark of strikes)drawMark(g,mark,t);
  };
}
