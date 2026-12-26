import {canvas,clamp,ellipse} from '../../engine/pixels.js';
import {caldera,isMagma} from './expedition-layout.js';
import {createIslandEruption} from './island-eruption.js';
import {createIslandFissures} from './island-fissures.js';
import {bridge} from './layout.js';

const area={x:1020,y:248,width:260,height:242};

const period=6.8;
const vents=[
  {x:1232,y:430,drift:.36,strength:1.18,delay:0},
  {x:1048,y:430,drift:-.58,strength:.72,delay:.14},
  {x:1262,y:400,drift:.60,strength:.80,delay:.32}
].filter(({x,y})=>isMagma(x,y));

const ease=(value,start,end)=>{
  const t=clamp((value-start)/(end-start),0,1);
  return t*t*(3-2*t);
};

function makeHeatWash() {
  const art=canvas(96,96), g=art.getContext('2d');
  const heat=g.createRadialGradient(48,48,0,48,48,48);
  heat.addColorStop(0,'#f981408a');
  heat.addColorStop(.38,'#eb532b4f');
  heat.addColorStop(1,'#ed422700');
  ellipse(g,heat,48,48,48,48);
  return art;
}

function createBridgeLipClip() {
  const clip=new Path2D();
  const lip=bridge.slice(0,24);
  clip.moveTo(caldera.x+lip[0][0],145);
  clip.lineTo(caldera.x+lip.at(-1)[0],145);
  for (const [x,y] of lip.toReversed()) clip.lineTo(caldera.x+x,caldera.y+y);
  clip.closePath();
  return clip;
}

export function createBasaltIsland() {
  const wash=makeHeatWash();
  const eruption=createIslandEruption();
  const fissures=createIslandFissures();
  const clip=createBridgeLipClip();
  const phaseAt=time=>time%period-3.4;

  function visible(view) {
    const {x,y,width,height}=area;
    return view.x<x+width+45 && view.x+view.width>x-45 && view.y<y+height && view.y+view.height>y-20;
  }

  function drawSurface(g,view,time) {
    if (!visible(view)) return;
    const age=phaseAt(time);
    for (const vent of vents) eruption.drawSurface(g,vent,age-vent.delay,vent.strength);
  }

  function draw(g,view,time,reduced) {
    if (!visible(view)) return;
    const age=reduced ? -3.4 : phaseAt(time);
    const charge=age<0 ? ease(age,-2.5,0) : 1-ease(age,.08,1.48);
    const flash=ease(age,0,.13)*(1-ease(age,.19,.88));

    g.save();
    g.clip(clip);
    if (!reduced && (charge>0 || flash>0)) {
      const opacity=g.globalAlpha;
      for (const vent of vents) {
        const glow=ease(age-vent.delay,0,.15)*(1-ease(age-vent.delay,.23,1.28));
        g.globalAlpha=opacity*(charge*.13+glow*.5)*vent.strength;
        g.drawImage(wash,vent.x-48,vent.y-60,96,82);
      }
      g.globalAlpha=opacity;
    }
    fissures(g,{charge,flash,time,reduced});
    if (!reduced) for (const vent of vents) eruption.drawPlume(g,vent,age-vent.delay,vent.strength);
    g.restore();
  }
  return {draw,drawSurface};
}
