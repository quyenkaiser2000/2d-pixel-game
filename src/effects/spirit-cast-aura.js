import {clamp} from '../engine/pixels.js';

const breath = {
  line:{color:'#eaa43d', light:'#fff3ae', reach:14, sweep:1.6, lift:8, linger:.12},
  area:{color:'#60b6da', light:'#e0f9ff', reach:17, sweep:1.2, lift:15, linger:.14},
  cone:{color:'#e67338', light:'#fff2a1', reach:8, sweep:1.4, lift:6, linger:.024},
  heal:{color:'#59bfa0', light:'#d4f5b5', reach:17, sweep:1.8, lift:19, linger:.16},
  shield:{color:'#c78d4f', light:'#ffe9a8', reach:16, sweep:.85, lift:10, linger:.18}
};

export function drawSpiritCastAura(ink,event,project,release,reduced,layer) {
  const {age,type,axis}=event;
  const {color,light,reach,sweep,lift,linger}=breath[type];
  const build=clamp(age/release,0,1);
  const settle=clamp((age-release)/linger,0,1);
  if (settle>=1) return;

  const fire=type==='cone';
  if (fire && layer==='back') return;
  const support=type==='heal' || type==='shield';
  const {x,y}=support ? event.hero ?? event : event;
  const ahead=fire ? 7 : support ? 0 : 6;
  const centerX=x+(axis?.x ?? 0)*ahead;
  const centerY=y+(axis?.y ?? 0)*ahead;
  const heading=fire ? Math.atan2(axis.y,axis.x) : 0;
  const alpha=(.19+.57*(1-(1-build)**2))*(1-settle)**2*(reduced ? .64 : 1);
  const rear=layer==='back';
  const count=fire && !reduced ? 2 : 1;

  for (let index=0;index<count;index++) {
    const side=rear || index ? -1 : 1;
    const angle=(side<0 ? Math.PI : 0)+side*(.21+build*.5)+heading;
    const radius=reach*(1-.53*build)+settle*4;
    const height=fire ? 12 : support ? 5 : 10;
    const points=Array.from({length:7},(_,step)=>{
      const p=step/6;
      const theta=angle+side*p*sweep;
      const r=radius*(1-p*.43);
      return project(centerX+Math.cos(theta)*r,centerY+Math.sin(theta)*r*.60,
        height+lift*p*(.40+.60*build)+settle*3,x,y);
    });
    ink.ribbon(points,color,fire ? 2.8 : 3.8,alpha*.67);
    ink.ribbon(points.slice(2),light,fire ? 1.15 : 1.45,alpha);
    if (!reduced && settle<.32) {
      const [px,py]=points[5];
      ink.dot(px,py,1.25,1.25,light,alpha*.82);
    }
  }
}
