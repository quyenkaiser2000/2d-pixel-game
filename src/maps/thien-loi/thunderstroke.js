import {clamp,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {createAltarSound} from './thunder-sound.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {sin,cos,exp}=Math;
const duration=5.8;
const unit=x=>clamp(x,0,1);
const decay=(age,k)=>age<0?0:exp(-k*age);
const lift=172;
export const heartY=t=>-lift+6*sin(t*1.56)+1.8*sin(t*2.31);
const tip=164;

// The leader opens a path, then the return and its weaker echo reuse it.
// Keeping the event list in world time makes skipped frames harmless.
function stormCycle(id){
  const random=randomFrom(48197+id*71491);
  const strike=3.16+random()*.48;
  const events=[];
  const first=(id*3+5)%8,step=random()<.5?3:5;
  for(let j=0;j<8;j++){
    const slot=(first+j*step)%8;
    const start=j<4 ? strike-2.68+j*.69+random()*.22 : strike-.20+(j-4)*.115+random()*.05;
    events.push({slot,start,seed:id*191+j*7+929,echo:.12+random()*.135,span:.10+random()*.08});
  }
  events.push({slot:-1,start:strike-.16,seed:id*541+668,echo:.19+random()*.09,span:.16});
  for(const event of events)event.onset=event.start-strike;
  return {strike,events};
}

export function createSurge(){
  let last,cycle;
  return t=>{
    const id=Math.floor(t/duration),local=t-id*duration;
    if(last!==id){cycle=stormCycle(id);last=id;}
    const age=local-cycle.strike;
    const charge=unit(1+age/2.6)**1.7*decay(Math.max(0,age),2.8);
    const energy=Array(8).fill(.04+.31*charge),arcs=[];
    let power=0;
    for(const event of cycle.events){
      const {slot,start,span,echo}=event;
      const a=local-start,d=a-span;
      if(a<-.47||d>1.06)continue;
      const head=unit(a/span);
      const flash=Math.max(decay(d,5.8),.68*decay(d-echo,8));
      const strength=unit(.55*head*(1-unit(d*4))+flash);
      if(slot<0)power=flash;
      else energy[slot]=Math.max(energy[slot],unit(1+a/.47)*decay(Math.max(0,d),3.9),flash);
      if(strength>.004)arcs.push({event,strength,head,d});
    }
    return {energy,charge,power,arcs,age,wave:unit(age/1.12),events:cycle.events};
  };
}

// Displace the midpoint perpendicular to each segment. Wide bends determine
// the silhouette, short kinks break it up without moving either electrode.
export function fracture(x,y,u,v,seed,spread=.16){
  const rng=randomFrom(seed),points=[[x,y,0]];
  function split(x,y,u,v,a,b,depth){
    const dx=u-x,dy=v-y;
    if(depth===8||dx*dx+dy*dy<44){
      points.push([u,v,b]);return;
    }
    const k=.36+.28*rng(),s=(rng()-.5)*2*spread;
    const m=x+k*dx-s*dy,n=y+k*dy+s*dx,f=a+k*(b-a);
    split(x,y,m,n,a,f,depth+1);
    split(m,n,u,v,f,b,depth+1);
  }
  split(x,y,u,v,0,1,0);
  return points;
}

function channels(x,y,u,v,seed,sky){
  const main=fracture(x,y,u,v,seed,sky?.23:.20),rng=randomFrom(seed*13);
  if(!sky){
    const rise=Math.abs(x)*(.08+.12*rng());
    for(const node of main)node[1]-=rise*sin(Math.PI*node[2]);
  }
  const branches=[],dx=u-x,dy=v-y;
  for(let f=.075+rng()*.12;f<.93;f+=sky?.047+rng()*.067:.081+rng()*.13){
    const [a,b,start]=main.find(p=>p[2]>=f);
    const scale=Math.min(1-start,(.085+rng()*.24)*(1-start*.52)),side=(rng()<.5?-1:1)*(.51+rng());
    const endX=a+scale*(dx-dy*side),endY=b+scale*(dy+dx*side);
    const path=fracture(a,b,endX,endY,seed+branches.length+1,.23);
    const phase=rng()*6.28;
    branches.push({path,start,scale,width:.72+rng()*.58,phase});
    if(path.length<8)continue;
    const [c,d,h]=path[Math.floor(path.length*.42)];
    const twig=fracture(c,d,c+scale*(dx*.43-dy*side*.13),d+scale*(dy*.43+dx*side*.13),seed+176+branches.length,.27);
    branches.push({path:twig,start:start+scale*h,scale:scale*.45,width:.46,phase});
  }
  return {main,branches};
}

function trace(g,points,head,shift=0,shimmer=0){
  g.beginPath();
  let prev;
  for(const p of points){
    const [x,y,f]=p;
    if(f>head){
      const k=(head-prev[2])/(f-prev[2]);
      g.lineTo(prev[0]+(x-prev[0])*k,prev[1]+(y-prev[1])*k+shift*head);
      break;
    }
    const drift=sin(f*Math.PI)*shimmer;
    g.lineTo(x+drift*sin(f*148),y+shift*f+drift*cos(f*119));
    prev=p;
  }
}
function stroke(g,c,w){
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
}

const bloom=smallSprite(160,80,80,g=>{
  wash(g,0,0,80,80,'#5448ef80');
  wash(g,0,0,44,44,'#488af7a0');
  wash(g,0,0,19,19,'#85f4ffde');
},{density:1});
function drawChannel(g,arc,dy,showSource=false){
  const {event,head,strength,d}=arc,{main,branches}=event.bolts;
  const hot=event.hot,sky=event.slot<0,weight=(sky?1.54:1)*(.55+.45*strength);
  g.save();g.lineJoin=g.lineCap='round';
  g.globalAlpha*=Math.min(Math.sqrt(strength),strength*3.8);
  for(let i=2;i<main.length;i+=7){
    const [x,y,f]=main[i];
    if(f>head)break;
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=.36*(sky?unit(f*6):1);
    g.translate(x,y+dy*f);
    g.scale(weight*.74,weight*.74);bloom(g,0,0);g.restore();
  }
  for(const {path,start,width,scale,phase} of branches){
    if(head<=start)continue;
    g.save();g.translate(0,dy*start);
    g.globalAlpha*=.7+.3*cos(d*23+phase);
    trace(g,path,(head-start)/scale,dy*scale);
    stroke(g,hot?'#ff9f3269':'#7355ff69',4.2*width*weight);
    stroke(g,hot?'#ffdc95ea':d>event.echo?'#caabffdb':'#ccedffec',1.1*width*weight);
    g.restore();
  }
  trace(g,main,head,dy,1.75*sin(39*d));
  const colour=c=>{
    if(!showSource)return c;
    const fade=g.createLinearGradient(0,main[0][1],0,main[0][1]+155);
    fade.addColorStop(0,'transparent');fade.addColorStop(1,c);
    return fade;
  };
  stroke(g,colour(hot?'#ffa22524':'#7048fd24'),25*weight);
  stroke(g,colour(hot?'#ff74405a':'#7641ff5a'),12*weight);
  stroke(g,colour(hot?'#ffaf51ae':'#6d9affae'),6*weight);
  g.globalCompositeOperation='lighter';
  stroke(g,colour(hot?'#ffe697ca':'#73c3ffb3'),3.4*weight);
  stroke(g,colour('#ffffff'),1.72*weight);
  g.restore();
}

// The stepped leader and its weaker return follow the same channel.
// Build it only once when the receiver enters view during this discharge.
export function skyStrike(g,x,y,age,seed,cache,showSource,source,hot=false){
  if(cache.seed!==seed){
    cache.seed=seed;
    cache.bolts=channels(source?.x??172*cos(seed),source?.y??-607,0,0,seed,true);
    // Bend the channels out past the rear spires, including their branches.
    if(source?.bend){
      const {main,branches}=cache.bolts;
      for(const path of [main,...branches.map(b=>b.path)])for(const p of path){
        const k=unit(p[1]/source.y);
        p[0]+=source.bend*sin(k*Math.PI);
      }
    }
  }
  const echo=.17+.09*fieldNode(seed,3,2);
  const head=unit(1+age/.15);
  const strength=age<0?.44*head:Math.max(decay(age,6),.64*decay(age-echo,8));
  g.save();g.translate(x,y);
  drawChannel(g,{event:{slot:-1,bolts:cache.bolts,echo,hot},head,strength,d:age},0,showSource);
  g.globalAlpha*=strength;
  g.globalCompositeOperation='lighter';
  bloom(g,0,0);
  g.restore();
}

// The flanking weapons sit in front of the hall. Paint the secondary
// channels after its roof but before the weapons hide their far ends.
const contacts={
  drum:{from:[110,-154],to:[250,-95],delay:.27},
  tower:{from:[48,-86],to:[253,-172],delay:.52}
};
export function drawReturns(g,p,time,age){
  const link=contacts[p.kind];
  if(!link||age<link.delay-.13||age>link.delay+.72)return;
  const {from,to,delay}=link;
  const cycle=Math.floor((time+p.hall.phase)/p.hall.period);
  if(p.returns?.cycle!==cycle){
    const lines=[-1,1].map((s,i)=>({
      slot:i,echo:.12+.041*i,
      bolts:channels(s*from[0],from[1],s*to[0],to[1],p.x+cycle*317+i*43,false)
    }));
    p.returns={cycle,lines};
  }
  g.save();g.translate(p.x,p.y);
  for(const event of p.returns.lines){
    const d=age-delay-event.slot*.029;
    const head=unit(1+d/.13);
    if(!head)continue;
    const strength=d<0?.52*head:Math.max(decay(d,6.8),.47*decay(d-event.echo,9));
    drawChannel(g,{event,head,strength,d},0);
  }
  g.restore();
}

function spray(g,t,pulse){
  const f=pulse.age;
  if(f<0||f>1.1||!graphics.particles)return;
  const id=Math.floor(t/duration);
  for(let i=0;i<graphics.particles*.47;i++){
    const a=i*2.4,v=fieldNode(id,i,407),age=f/(.42+.67*v);
    if(age>1)continue;
    const r=44+age*(65+v*129);
    const x=r*cos(a),y=.55*r*sin(a)-age*(90+v*177)+age*age*297;
    g.save();g.translate(x,y);g.rotate(Math.atan2(y+297*age*age,x));
    g.globalAlpha*=1-age*age;
    diamond(g,0,0,2+5*v,.85+v,i%3?'#dbffff':'#c1acff');
    g.restore();
  }
}

// Projected prop roots supply the contacts, independent of their depth sort.
// Keep the last part hidden inside the receiver. The core renders its own corona.
export function createThunder(center,actors){
  const spires=[];
  for(const p of actors)if(p.spire!==undefined)spires[p.spire]=p;
  const surge=createSurge(),sound=createAltarSound(center,spires);
  return {
    dispose:sound.dispose,
    sample(b,t,reduced,hero){
      const visible=graphics.light&&b.x<=center.x+610&&b.x+b.width>=center.x-610&&
        b.y<=center.y+355&&b.y+b.height>=center.y-590;
      const listener=!reduced&&sound.listener(hero);
      const pulse=!reduced&&(visible||listener)?surge(t):null;
      sound.update(listener,pulse);
      if(!visible||!pulse)return null;
      // Fade as the altar disappears below the northern edge of the island.
      pulse.sky=unit((b.y+b.height-center.y+590)/340);
      pulse.showSource=b.y<center.y-920;
      return pulse;
    },
    draw(g,t,pulse,layers,foot=Infinity){
      if(!pulse)return;
      g.save();g.translate(center.x,center.y);
      const dy=heartY(t)+lift;
      if(pulse.power>0){
        g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=pulse.power;
        wash(g,0,heartY(t)-50,315,262,'#6154c2ae');
        bloom(g,0,heartY(t)-57);
        g.restore();
      }
      for(const arc of pulse.arcs){
        const {event}=arc,{slot,seed}=event;
        if(!event.bolts){
          const p=spires[slot],sky=slot<0;
          const x=sky?344*cos(seed):p.x-center.x,y=sky?-1080:p.y-center.y-tip;
          event.bolts=channels(x,y,0,-lift-(sky?52:0),seed,sky);
        }
        if(slot<0){
          g.save();g.globalAlpha*=pulse.sky;
          drawChannel(g,arc,dy,pulse.showSource);
          g.restore();
        }else{
          // The front electrodes overlap the far row of pedestals on screen.
          // Let their arcs cross that row, but never paint over the hero.
          const y=Math.min(center.y,spires[slot].y,foot)-1;
          layers.push({y,draw(){
            g.save();g.translate(center.x,center.y);
            drawChannel(g,arc,dy);
            g.restore();
          }});
        }
      }
      g.translate(0,heartY(t-pulse.age));
      spray(g,t,pulse);
      g.restore();
    }
  };
}
