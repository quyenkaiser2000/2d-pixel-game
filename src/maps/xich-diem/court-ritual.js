import {clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU} from '../tong-mon/inlay-art.js';
import {createSealClock} from '../trial-seal.js';
import {channels} from './court-inlay.js';
import {terraces,sealOffset,sealPitch,sealSpokes} from './court-plan.js';
import {surfaceHeightAt} from './elevation.js';
import {sealY,throne} from './layout.js';
import {sealTiming,shine} from './fire-art.js';

const {sin,cos,PI}=Math;
const unit=n=>clamp(n,0,1);
const part=(n,total)=>unit((Number.isFinite(n)?n:0)/total);

// Only the server opens the pass. In particular, boss previews start
// with zero kills, and an absent packet must not count as a kill.
export function progressOf(room,goals){
  const open=!!room?.open,cleared=open&&!!room.cleared;
  const [normal,elite,guards]=goals.map((goal,i)=>open?1:part(room?.counts?.[i],goal));
  // The room sends the positions of ALL survivors. The nearby actor list
  // is range-limited and cannot tell us whether a distant hall is clear.
  const survivor=guards===.5&&room.dots?.find(dot=>dot[2]===2);
  // No position yet? Leave both sockets at rest rather than identifying
  // a hall incorrectly. The shared progress ring still counts the kill.
  const west=Number(guards===1||survivor?.[0]>throne[0]);
  const east=Number(guards===1||survivor?.[0]<throne[0]);
  return {open,cleared,normal,elite,west,east,charge:(normal+elite+guards)/3};
}

export function ritualClock(goals){
  const elapsed=createSealClock(sealTiming.duration);
  let last,defeat;
  return (data,reduced,now)=>{
    const state=progressOf(data,goals);
    const age=elapsed(data,reduced,now);
    // Play the relief's last pulse once, only when the kill is witnessed.
    if(!state.cleared||reduced)defeat=undefined;
    else if(last?.open&&!last.cleared)defeat=now;
    last=state;
    const after=defeat===undefined?Infinity:now-defeat;
    const awaken=state.open&&age<sealTiming.duration?sin(PI*unit(age/sealTiming.duration))**2:0;
    return {...state,age,awaken,after};
  };
}

export function strength(seal,state){
  switch(seal){
    case 'ember':return .38+.47*state.charge;
    case 'sun':return .16+.84*state.normal;
    case 'star':return .21+.79*state.elite;
    case 'chain':return .22+.78*state.west;
    case 'kiln':return .22+.78*state.east;
    case 'key':return state.open?.17+.83*state.awaken:.28+.72*state.charge;
    case 'crown':{
      const heat=state.hall?.power??Number(state.open&&!state.cleared);
      return .08+.79*heat+.13*(state.hall?.charge??0);
    }
  }
}

export function channelPoint({points,lengths,length},fraction){
  const dist=unit(fraction)*length;
  let i=1;
  while(i<points.length-1&&dist>lengths[i])i++;
  const f=(dist-lengths[i-1])/(lengths[i]-lengths[i-1]);
  const [x,y]=points[i-1],[u,v]=points[i];
  return [x+(u-x)*f,y+(v-y)*f];
}

function conduction(g,d,state,t,reduced,level){
  for(const run of channels(d)){
    const lamp=run.source==='brazier',gate=run.source==='gate';
    const key=d.seal==='key';
    if(lamp&&key&&state.age>=sealTiming.extinguish)continue;
    const charge=gate?(run.side<0?state.west:state.east):level;
    const power=lamp&&key?level*unit(1-state.age/sealTiming.extinguish):charge;
    const cycle=key&&state.open?unit((state.age-(lamp?0:175))/(lamp?240:370)):
      (t*.39+run.side*.06+1.1+d.r*.062)%1;
    g.save();g.globalAlpha*=power;
    outline(g,run.points,'#f26d27',1.25,false);
    if(!reduced){
      const f=lamp?1-cycle:cycle;
      g.globalAlpha*=sin(cycle*PI)**2;
      const [u,v]=channelPoint(run,f);
      shine(g,u,v,23,13,.93);
      diamond(g,u,v,4.4,2,'#ffed94');
      for(let j=1;j<6;j++){
        const a=f+(lamp?1:-1)*j*.032;
        if(a<0||a>1)break;
        diamond(g,...channelPoint(run,a),3-j*.32,1.53-j*.16,'#ff9c44');
      }
    }
    g.restore();
  }
}

// The light follows the inset bronze rail at radius 86. It never spills
// into the red danger areas that the combat renderer paints afterwards.
function inscription(g,d,state,t,reduced,level){
  const count=sealSpokes[d.seal],step=TAU/count;
  const cold=state.cleared&&d.seal==='crown';
  const pulse=reduced?0:.5+.5*sin(t*2.02+d.r);
  const color=cold?'#ffe7ae':d.seal==='chain'?'#ffac70':'#ff8932';
  g.save();
  g.scale(d.r/100,d.r*sealPitch/100);
  for(let i=0;i<count;i++){
    const phase=i*step;
    const lit=reduced?1:.24+.76*(.5+.5*cos(phase-t*.81))**3;
    const delay=d.seal==='crown'&&state.hall&&!cold?
      unit((state.hall.age-.34-.195*Math.abs((i+6)%8-4))/.35):1;
    g.globalAlpha=level*(.54+.36*lit)*delay;
    diamond(g,90,0,6.6,3.65,color);
    diamond(g,90,0,4.2,2.27,'#ffeb88');
    if(graphics.light)shine(g,90,0,17,16,lit*.88);
    const span=unit(level*count-i);
    if(span>0){
      const end=.11+(step-.22)*span;
      arc(g,0,0,86,86,.11,end,color,1.35);
      arc(g,0,0,86,86,.11,end,'#ffefa3',.52);
    }
    if(!reduced&&graphics.light){
      const angle=(t*.27+i*.271)%1;
      const a=.11+angle*(step-.22);
      g.globalAlpha=level*lit*sin(angle*PI)*delay;
      diamond(g,86*cos(a),86*sin(a),1.46,2.2,'#fff6a2');
    }
    g.rotate(step);
  }
  g.globalAlpha=level;
  shine(g,0,0,56,56,.38+.16*pulse);
  if(d.seal==='key'){
    // The two sides of the lock correspond to the two guardian halls.
    for(const s of [-1,1]){
      g.globalAlpha=(s<0?state.west:state.east)*level;
      arc(g,0,0,58,58,(s-2)*PI/2+.09,s*PI/2-.09,'#ffe492',1.56);
    }
  }
  g.restore();
}

// Small gilt feathers lead over the sill towards the northern flight.
// All marks sit on the level part of the terrace, between the two jambs.
function passage(g,d,age,t,reduced){
  const y=sealY-d.y-sealOffset(d);
  g.save();
  for(let i=0;i<7;i++){
    const fade=unit((age-sealTiming.extinguish-i*89)/342);
    if(!fade)break;
    const v=y+54-i*21;
    const wave=reduced?.45:(.5+.5*cos(i*.93-t*2.75))**4;
    g.globalAlpha=fade*(.38+.52*wave);
    for(const s of [-1,1]){
      const a=s*33;
      outline(g,[[a+8*s,v+6],[a,v],[a-5*s,v+3]],'#e29b53',1.6,false);
      diamond(g,a,v,2.9,2,'#ffe4a3');
      if(graphics.light)shine(g,a,v,18,11,wave*.82);
    }
    if(i%2)diamond(g,0,v,3,4.3,'#faca72');
  }
  g.restore();
}

// Ash-gold fragments lift from the eight settings after the last blow.
function victory(g,r,after){
  if(after>=2100)return;
  for(let i=0;i<8;i++){
    const a=i*TAU/8,x=cos(a)*r*.9,y=sin(a)*r*.9*sealPitch;
    const u=unit((after-i*48)/1540);
    if(u===0||u===1)continue;
    shine(g,x,y,47,28,.76*sin(PI*u));
    for(let j=0;j<5*graphics.particles/100;j++){
      const f=unit(u*1.37-.091*j);
      g.globalAlpha=sin(PI*f);
      const h=f*(53+j*13),v=y-h;
      diamond(g,x+f*19*sin(j*3.4+i)+4*sin(9*f+j),v,1.8,3.6,'#ffe68a');
    }
    g.globalAlpha=1;
  }
}

const circles=terraces.map(d=>({d,y:d.y-surfaceHeightAt(d.x,d.y)+sealOffset(d)}));
export function drawRituals(g,b,t,reduced,state){
  for(const {d,y} of circles){
    if(d.x+d.w<b.x||d.x-d.w>b.x+b.width||y+d.h<b.y||y-d.h-70>b.y+b.height)continue;
    const level=strength(d.seal,state);
    g.save();g.translate(d.x,y);
    if(graphics.light)g.globalCompositeOperation='lighter';
    conduction(g,d,state,t,reduced||!graphics.light,level);
    inscription(g,d,state,t,reduced,level);
    if(d.seal==='key'&&state.open)passage(g,d,state.age,t,reduced);
    if(d.seal==='crown'&&!reduced&&state.cleared)victory(g,d.r,state.after);
    g.restore();
  }
}
