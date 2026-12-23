import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {projectY} from './layout.js';
import {poolArt,poolSites,reflect,ripple} from './cave-pools.js';

const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const halo=smallSprite(28,14,14,g=>wash(g,0,0,14,14,'#62edffad'),{density:1.5});

// A fused, layered skirt follows the stone lip. Gravity keeps the fins plumb
// even on a tilted ledge. The longest tip sits exactly above the impact.
function iceSkirt({source:{length,scale,slope},light,seed}){
  const rng=randomFrom(seed+411);
  const skirt=smallSprite(34,12,Math.ceil(length/scale)+12,g=>{
    const ledge=x=>x*slope-.032*x*x;
    const knots=[-11,-7,-3,0,3,7,10].map(x=>[x,ledge(x)+rng()*1.7]);
    const apron=knots.map(([x,y])=>[x*.81,y+2+rng()*2]).reverse();
    polygon(g,'#071d3c9c',[...knots,...apron.map(([x,y])=>[x+2,y+1])]);
    polygon(g,'#4382a2',[...knots,...apron]);
    function tooth(x,r,h){
      const y=ledge(x),tip=[x,y+h],l=[x-r,y+1-slope*r],b=[x+r,y+1+slope*r];
      const a=[x-r*.57,y+h*.35],c=[x+r*.51,y+h*.45],ridge=[x-r*.17,y+h*.29];
      const shape=[l,a,tip,c,b,[x+1,y-.7]];
      line(g,[l,a,tip,c,b],'#132d4bba',1.45);
      polygon(g,'#3c799e',shape);
      polygon(g,light,[l,a,tip,ridge]);
      polygon(g,'#d5faffc7',[l,a,ridge,b,[x-1,y]]);
      polygon(g,'#a1edff98',[ridge,tip,c]);
      line(g,[l,ridge,[x-.15,y+h*.8]],'#f6ffff',.93);
      line(g,[c,tip],'#b2f3ff',.73);
      line(g,[[x-r*.46,y+h*.29],[x+r*.54,y+h*.21]],'#efffffaa',.7);
    }
    const h=length/scale;
    for(const dir of [-1,1]){
      tooth(dir*8.3,1.65,3+h*rng()*.31);
      tooth(dir*(4+rng()*1.2),2+rng(),3+h*(.22+rng()*.38));
    }
    tooth(0,Math.min(4,h*.26),h);
    line(g,knots,light+'c2',1.45);
    line(g,knots.slice(2,5),'#f2ffff',1.1);
  },{density:2,smooth:false});
  return (g,x,y)=>{
    g.save();g.translate(x,y);g.scale(scale,scale);skirt(g,0,0);g.restore();
  };
}

// Signed seconds relative to contact. A pause between pairs lets the surface
// settle. Both passes use this same world clock, even after camera culling.
export function impactAge({phase,interval,pause},time){
  const period=interval+pause;
  const t=(time+phase)%period;
  if(t<interval*.5)return t;
  return t<interval+pause*.5?t-interval:t-period;
}

export function dropHeight({height,flight},age){
  return height*(1-clamp(1+age/flight,0,1)**2);
}

function droplet(g,p,age){
  const elapsed=age+p.flight;
  if(age>=0||elapsed<-.62||!p.source&&elapsed<0)return;
  const hanging=elapsed<0;
  const size=hanging?Math.sqrt(1+elapsed/.62):1;
  const dy=dropHeight(p,age),velocity=clamp(elapsed/p.flight,0,1);
  g.save();
  g.translate(p.x,p.py-dy);
  if(!p.source)g.globalAlpha*=clamp((116-dy)/74,0,1);
  if(graphics.light){
    g.save();g.globalAlpha*=.68*size;halo(g,0,0);g.restore();
  }
  const r=2.04*size,tail=1+size*2+velocity*velocity*(p.source?6:8);
  polygon(g,p.light+'ce',[[0,-tail],[-r,0],[r,0]]);
  ellipse(g,'#163e64df',0,.26,r+.72*size,r*1.25+.64*size);
  ellipse(g,p.light,0,0,r,r*1.26);
  ellipse(g,'#f6ffff',-.23,-.35,r*.68,r*.87);
  if(velocity>.5)line(g,[[0,-tail],[0,-tail-3]],p.gleam+'6f',.86);
  g.restore();
}

function splash(g,p,age){
  if(age<0||age>.36)return;
  const f=age/.36;
  g.save();g.globalAlpha*=1-f;
  if(graphics.light)halo(g,0,0);
  ellipse(g,p.gleam,0,0,3.4,1.1);
  const up=8*Math.sin(Math.PI*f)*(1-f);
  polygon(g,p.gleam,[[0,-up-1],[-1.9,.6],[1.9,.6]]);
  for(let i=0;i<5*graphics.particles/100;i++){
    const a=p.phase+2.4*i,d=f*(8+i),v=Math.min(1,f*(1+i*.15));
    if(v===1)continue;
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.47-(7+i)*4*v*(1-v);
    ellipse(g,i%2?p.light:p.gleam,x,y,1,1.25);
  }
  g.restore();
}

function sourceProp(p){
  const {y,w,h,clearance,top}=p.source;
  const ice=iceSkirt(p);
  return {x:p.x-p.source.dx,y,w,h,clearance,draw(g,{time,reduced}){
    ice(g,p.x,top);
    if(!reduced&&graphics.water){
      const age=impactAge(p,time);
      droplet(g,p,age);
    }
  }};
}

function makePool(site){
  const rng=randomFrom(site.seed+471);
  const height=site.source?site.py-site.source.top-site.source.length:185+rng()*140;
  const flight=Math.sqrt(2*height/1050);
  const interval=Math.max(2.12+rng()*.65,2*(flight+.62)),pause=interval+.35+rng()*(site.source?.87:2.5);
  return {...site,...poolArt(site),height,flight,
    phase:rng()*(interval+pause),interval,pause};
}

export function createCaveDrips(groves,eaves){
  const pools=poolSites(groves,eaves).map(makePool);
  const hangers=pools.filter(p=>p.source).map(sourceProp);
  let step;
  function ground(g,{time,bounds:b,reduced,hero}){
    const animate=graphics.water&&!reduced;
    const foot=projectY(hero.x,hero.y);
    const airborne=hero.jumpHeight>2||hero.flightLift>2;
    if(!animate||step&&time<step.time)step=null;
    if(step&&(airborne||((hero.x-step.pool.x)/step.pool.rx)**2+((foot-step.pool.py)/step.pool.ry)**2>1)){
      step.left=true;
    }
    for(const p of pools){
      const {x,py,rx,ry}=p;
      if(x+rx*1.5<b.left||x-rx*1.5>b.right||py+ry*1.6<b.top||py-(p.source?ry*1.6:116)>b.bottom)continue;
      p.base(g,x,py);
      if(!graphics.water)continue;
      const age=impactAge(p,time);
      g.save();g.translate(x,py);
      g.save();path(g,p.rim);g.clip();
      if(p.mirror)reflect(g,p,animate?time:0);
      if(animate){
        const dx=hero.x-x,dy=foot-py;
        if(!airborne&&((dx/rx)**2+(dy/ry)**2)<.53&&
            (!step||step.left||step.pool!==p||Math.hypot(dx-step.x,dy-step.y)>19)){
          step={pool:p,time,x:dx,y:dy};
        }
        if(step?.pool===p)ripple(g,step.x,step.y,time-step.time,rx*.78,p.gleam);
        ripple(g,0,0,age,rx*.94,p.gleam);
        ripple(g,0,0,age-.13,rx*.65,p.light);
        if(age<0&&age>-p.flight){
          const y=dropHeight(p,age);
          if(y<ry)ellipse(g,p.gleam+'80',0,y,1,2);
        }
        for(let i=0;i<3;i++){
          const a=p.phase+i*TAU/3;
          const glow=(.5+.5*Math.sin(time*(1.9+i*.3)+a))**4;
          if(glow<.06)continue;
          const u=Math.sin(a)*rx*.56+Math.sin(a+time)*2,v=Math.cos(a)*ry*.64;
          g.globalAlpha=glow*.82;
          line(g,[[u-3,v],[u+4,v]],p.gleam,1);
          if(glow>.8)line(g,[[u,v-1.5],[u,v+1.5]],p.gleam,.8);
        }
      }
      g.restore();
      if(animate)splash(g,p,age);
      g.restore();
      if(animate&&!p.source&&age<0&&dropHeight(p,age)<116)droplet(g,p,age);
    }
  }
  return {ground,pools,hangers};
}
