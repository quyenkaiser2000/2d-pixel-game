import {clamp} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {arena,tipHeight} from './arena-plan.js';
import {drawArenaSky} from './arena-sky.js';
import {fracture,skyStrike} from './thunderstroke.js';
import {createAltarSound} from './thunder-sound.js';

const unit=x=>clamp(x,0,1);
const {exp,sin,cos}=Math;
const offsets=[.01,-.08,.095,-.035];

// First approach and enrage both draw a four-pronged bolt. In between,
// alternate the two diagonals so the court has long, quiet intervals.
export function createArenaCycle(){
  let previous,impact,first,hot=false,round=0,power,focus=0,rage=0;
  const energy=[0,0,0,0],ages=[0,0,0,0];
  const events=[{slot:-1},{slot:2,onset:-.68,span:.39},{slot:3,onset:-.51,span:.32}];
  return function sample(t,room,boss,near,reduced){
    const reset=previous===undefined||t<previous;
    const dt=reset?0:Math.min(t-previous,.25);
    previous=t;
    const active=!!room?.open&&!room.cleared&&boss?.hp!==0;
    const enraged=active&&boss?.hp*2<=boss?.maxHp;
    if(reset||!active||reduced){impact=undefined;first=false;}
    const mix=(a,b,k)=>reset||reduced?b:b+(a-b)*exp(-k*dt);
    power=mix(power,Number(active),active?3:2.2);
    if(power<.005)power=0;
    focus=mix(focus,Number(active&&boss?.phase==='windup'),boss?.phase==='windup'?24:4);
    rage=mix(rage,Number(enraged),4);
    if(active&&!reduced&&(near||impact!==undefined)){
      if(impact===undefined||enraged!==hot){
        first=true;
        impact=t+1.35;
        round=Math.floor(t/6);
      }else if(t>impact+1.6){
        first=false;
        round++;
        impact=t+(enraged?3.05:4.75)+.58*sin(round*7.81);
      }
    }
    hot=enraged;
    const age=impact===undefined?Infinity:t-impact;
    const awakening=first?exp(-Math.abs(age)*1.42):0;
    const seed=round*197+(hot?1603:821);
    for(let i=0;i<4;i++){
      const skew=first?offsets[i]:
        (i===0||i===3)===(round%2===0)?(i<2?0:.19):(i<2?.47:-.59);
      const a=ages[i]=age-skew;
      energy[i]=a<0?.56*exp(2.7*a):exp(-2.3*a);
    }
    events[0].seed=seed;
    for(let i=1;i<=2;i++){
      const slot=i+1,event=events[i];
      event.onset=first?(i===1?-.68:-.51):impact===undefined?0:age-ages[slot];
      event.seed=seed+slot*13;
    }
    return {power,focus,rage,awakening,age,ages,energy,seed,events,
      wave:age>0&&age<1.38?age/1.38:-1,volume:power*(.83-.32*focus)};
  };
}

// The glow follows the dragon, while the return pulse stays bound to the
// centre stone. Keep both below the actors and the actual attack markers.
function backlight(outer,inner){
  return smallSprite(704,450,96,g=>{
    wash(g,0,-196,350,251,outer);
    wash(g,0,-128,201,173,inner);
    wash(g,0,-7,244,68,outer);
  },{density:.75});
}
const light=[backlight('#5633bdad','#628ffff5'),backlight('#c33a36a1','#ffa438d4')];

// Streamers flare sideways from the eye and bend into the two high
// receivers. The path is stationary during each flash and its afterglow.
function stream(g,p,x,y,t,state,cache){
  const side=p.socket?1:-1,hot=state.rage>.5;
  const speed=2.68,id=Math.floor(t/speed+side*.24);
  const f=t/speed+side*.24-id;
  const strength=Math.max(state.awakening,exp(-f*7)*(.7+.15*cos(f*110)));
  if(strength<.04)return;
  if(cache.id!==id){
    const seed=1627*side+id;
    cache.id=id;
    const main=fracture(x+side*17,y-580,p.x,p.y-tipHeight(p.socket),seed,.116);
    for(const node of main)node[1]+=(side*31+sin(seed)*19)*sin(Math.PI*node[2]);
    const paths=[main];
    for(let j=5;j<main.length-9;j+=10){
      const [a,b]=main[j];
      paths.push(fracture(a,b,a+side*(71+36*sin(seed+j)),b+sin(seed-j)*59,seed+j,.24));
    }
    cache.paths=paths;
  }
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=strength;g.lineCap=g.lineJoin='round';
  wash(g,x+side*26,y-580,94,40,hot?'#ffce7bb0':'#74d8ffba');
  for(const path of cache.paths){
    const w=path===cache.paths[0]?1:.44;
    outline(g,path,hot?'#e6853656':'#6751ff6b',10*w,false);
    outline(g,path,hot?'#ffd998':'#82ceff',3.1*w,false);
    outline(g,path,'#fff',1.4*w,false);
  }
  g.restore();
}

export function createArenaStorm(receivers,[x,y]){
  const spires=receivers.sort((a,b)=>a.socket-b.socket);
  const sound=createAltarSound({x,planY:arena.y},spires),cycle=createArenaCycle();
  const cache=spires.map(()=>({}));
  return {
    dispose:sound.dispose,
    sample(g,b,t,room,boss,hero,reduced){
      const visible=b.x<x+1260&&b.x+b.width>x-1260&&b.y<y+590&&b.y+b.height>y-1080;
      if(!visible){sound.update();return;}
      const near=hero&&Math.hypot(hero.x-x,hero.y-arena.y)<780;
      const state=cycle(t,room,boss,near,reduced);
      const listener=!reduced&&state.power&&sound.listener(hero);
      sound.update(listener,Number.isFinite(state.age)?state:null);
      if(b.y<y-245){
        g.save();g.translate(x,y);drawArenaSky(g,t,state,reduced);g.restore();
      }
      return state;
    },
    strikes(g,state,t,reduced,dragon){
      if(!graphics.light||!state.power)return;
      g.save();
      g.globalAlpha*=state.power*(1-.87*state.focus);
      if(dragon){
        g.save();g.globalCompositeOperation='lighter';
        g.globalAlpha*=.27+.06*sin(t*2.18)+.32*state.awakening;
        light[Number(state.rage>.5)](g,...dragon);
        g.restore();
      }
      if(reduced){g.restore();return;}
      for(const p of spires){
        const i=p.socket,age=state.ages[i];
        if(i<2)stream(g,p,x,y,t,state,cache[i]);
        if(age<-.15||age>.98)continue;
        const side=i%2?1:-1,seed=state.seed+13*i;
        const end=p.y-tipHeight(i);
        const source={x:side*((i<2?-109:191)+97*cos(seed)),
          y:y-end-834-75*sin(seed),bend:side*(i<2?35:148)};
        skyStrike(g,p.x,end,age,seed,cache[i],true,source,state.rage>.5);
      }
      g.restore();
    }
  };
}
