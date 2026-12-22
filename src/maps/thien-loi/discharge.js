import {graphics} from '../../engine/graphics.js';
import {clamp} from '../../engine/pixels.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {wash,outline,diamond} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

// Share the impact point and clock with the long bolt above the stone forest.
export const receiver={x:1096,y:2856,rise:188,period:7.1,phase:1.5};
const charged=[
  receiver, {x:1688,y:2800},{x:648,y:3136},{x:1504,y:3336},
  {x:3692,y:2752},{x:4708,y:2752},{x:3781,y:302},{x:4870,y:784},
  {x:744,y:2816},{x:1832,y:2720},{x:3742,y:4616},{x:2096,y:4712}
];

// Resolve once against the plan coordinates, before elevation displaces the prop.
export function conductor({kind,x,y}){
  if(kind!=='dead'&&kind!=='peak')return;
  const site=charged.find(p=>p.x===x&&p.y===y);
  if(!site)return;
  const seed=Math.floor(fieldNode(x,y,701)*65536);
  const period=site.period??(3.7+fieldNode(x,y,722)*2.15);
  return {seed,period,phase:site.phase??fieldNode(x,y,746)*period,
    strike:site===receiver,tree:kind==='dead'};
}

// Each burst has a leader, return and a weaker echo. The quiet gap is
// long enough for the stone or wood grain to be visible between events.
export function pulseAt(source,t){
  const {seed,period,phase,strike}=source;
  const cycle=Math.floor((t+phase)/period);
  const age=(t+phase)%period-(strike?0:fieldNode(cycle,seed,762)*1.06);
  if(age<0||age>1.16)return;
  const echo=.18+fieldNode(cycle,seed,301)*.21;
  const flash=(d,rate)=>d<0?0:Math.exp(-d*rate);
  const power=Math.max(flash(age,strike?3.8:5.1),.78*flash(age-echo,6.1),
    .37*flash(age-echo-.114,7.2));
  const jitter=.77+.23*Math.sin(age*49+seed)*Math.cos(age*22);
  const head=Math.min(1,age*(strike?15:7)+.045);
  return {age,cycle,head,power:power*jitter,echo};
}

const halo=smallSprite(90,45,45,g=>{
  wash(g,0,0,45,45,'#8357ff97');
  wash(g,0,0,20,20,'#66afff9e');
},{density:1});

// Interpolate displacement between short-lived samples instead of choosing
// points per frame. Knots on the underlying fracture stay pinned in place.
function channel(points,seed,age,amplitude,head){
  const phase=age*21,frame=Math.floor(phase);
  const f=phase-frame,s=f*f*(3-2*f);
  const out=[points[0]];
  const limit=(points.length-1)*head;
  for(let i=0;i<limit;i++){
    const [x,y]=points[i],[u,v]=points[i+1];
    const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)||1;
    const n=Math.max(2,Math.ceil(len/4.6));
    for(let j=1;j<=n;j++){
      const id=i*47+j;
      const offset=j===n?0:(fieldNode(id,seed,512)-.5)*.62;
      const a=Math.min(limit-i,(j+offset)/n);
      const noise=fieldNode(id,frame,seed)*(1-s)+fieldNode(id,frame+1,seed)*s;
      const drift=len>24?.34*Math.sin(5*a+seed+age*12):0;
      const bend=(noise-.5+drift)*Math.sin(Math.PI*a)*Math.min(len*.65,amplitude);
      out.push([x+dx*a-dy/len*bend,y+dy*a+dx/len*bend]);
      if(a>=limit-i)break;
    }
  }
  return out;
}

function trace(g,points,scale){
  outline(g,points,'#7958ff20',15*scale,false);
  outline(g,points,'#6c44fe3f',8*scale,false);
  outline(g,points,'#957affaa',4*scale,false);
  outline(g,points,'#91dfff',1.8*scale,false);
  outline(g,points,'#f7fcff',1.06*scale,false);
}

export function discharge(g,source,paths,t,reduced){
  if(!source||reduced||!graphics.light||(source.tree&&!graphics.treeAura))return;
  const pulse=pulseAt(source,t);
  if(!pulse)return;
  const {head,power,age,cycle,echo}=pulse;
  const seed=source.seed+cycle*751;
  const i=source.tree?Math.floor(fieldNode(seed,0,213)*paths.length):0;
  const path=paths[i];
  const main=channel(path,seed,age,source.tree?6:4.5,head);
  const [x,y]=main.at(-1);
  g.save();
  const alpha=g.globalAlpha;
  g.lineJoin='round';
  g.globalAlpha=alpha*Math.min(1,power*1.32);
  halo(g,x,y);halo(g,...main[0]);
  trace(g,main,source.strike?1.1:.88);
  // Short streamers curl away from the ionised channel, changing shape
  // between the first front and the return. Both feet stay on the channel.
  if(head>.38&&age<echo+.29){
    const reach=Math.floor((path.length-1)*head);
    const split=age<echo?0:1;
    const k=Math.floor(fieldNode(seed,split,149)*Math.max(1,reach-2));
    const [a,b]=path[k],[u,v]=path[Math.min(k+2,reach)];
    const bend=(fieldNode(seed,split,157)>.5?1:-1)*(7+fieldNode(seed,split,655)*9);
    const elbow=[(a+u)*.5+bend,(b+v)*.5+Math.sin(age*29)*3];
    const fork=channel([[a,b],elbow,[u,v]],seed+193,age,13,1);
    g.globalAlpha=alpha*Math.min(.92,power*1.53);
    trace(g,fork,.69);
    trace(g,channel([elbow,[elbow[0]+bend,elbow[1]+12]],seed+88,age,11,1),.43);
  }
  // A return can jump between stripped twigs or track a side vein.
  if(head===1&&age<echo+.32){
    const branch=paths[(i+1)%paths.length];
    const start=source.tree?path.at(-1):branch[0];
    const end=branch.at(-1);
    const route=source.tree?[start,end]:branch;
    const gap=Math.hypot(end[0]-start[0],end[1]-start[1]);
    if(!source.tree||gap<79){
      g.globalAlpha=alpha*power*(age<echo?.43:.91);
      trace(g,channel(route,seed+71,age,source.tree?16:6,1),.72);
    }
  }
  if(graphics.particles){
    for(let j=0;j<6*graphics.particles/100;j++){
      const f=clamp((age-echo*.42-j*.024)/.5,0,1);
      if(f===0||f===1)continue;
      const [u,v]=path[1+Math.floor(fieldNode(j,seed,348)*(path.length-1))];
      const a=u+f*(fieldNode(j,seed,735)-.5)*42;
      const b=v+f*(16+fieldNode(j,seed,847)*29)-34*f*f;
      g.globalAlpha=alpha*Math.sin(Math.PI*f)*.84;
      diamond(g,a,b,.95,2.5,'#b4eaff');
    }
  }
  g.restore();
}
