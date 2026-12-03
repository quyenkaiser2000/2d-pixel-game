import {clamp} from '../engine/pixels.js';

const turn = Math.PI * 2;
const groundDepth = .56;
const jade = {body:'#429a78', edge:'#a1ecc2', core:'#ebffd6'};
const stone = {body:'#a56840', edge:'#ffc777', core:'#fff0af'};

function ease(t) {
  const p = clamp(t,0,1);
  return p*p*(3-2*p);
}

function groundPoint(project,x,y,angle,radius,z=0) {
  return project(x+Math.cos(angle)*radius,y+groundDepth*Math.sin(angle)*radius,z,x,y);
}

function arc(project,x,y,start,length,radius,z=0) {
  return Array.from({length:11},(_,i)=>groundPoint(project,x,y,start+length*i/10,radius,z));
}

// Draw an orbit across two actor-depth passes without covering the sprite with its far edge.
function filament(ink,project,x,y,start,sweep,shape,palette,opacity,width,rear) {
  if (opacity<=0) return;
  const segment=[];
  for (let i=0;i<=12;i++) {
    const step=i/12;
    const angle=start+step*sweep;
    if ((Math.sin(angle)<0)!==rear) continue;
    const [radius,z]=shape(step);
    segment.push(groundPoint(project,x,y,angle,radius,z));
  }
  ink.ribbon(segment,palette.body,width,opacity*.72);
  ink.ribbon(segment,palette.edge,width*.49,opacity);
}

function mote(ink,x,y,paint,opacity,size=1.5) {
  ink.dot(x-size*.5,y-size*.5,size,size,paint,opacity);
}

function leaf(ink,x,y,angle,size,opacity) {
  const c=Math.cos(angle),s=Math.sin(angle);
  const p=(u,v)=>[x+(u*c-v*s)*size,y+(u*s+v*c)*size];
  ink.fill([p(-1,0),p(-.36,-.46),p(.48,-.39),p(1,0),p(.28,.29),p(-.48,.33)],jade.edge,opacity);
  ink.ribbon([p(-.73,.02),p(-.11,.02),p(.74,-.03)],jade.core,1.05,opacity);
}

function woodCast(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const {age}=event;
  const rear=layer==='back';
  const rise=ease(age/.25), fade=rise*(1-ease((t-.86)/.14));
  const trails=reduced ? 1 : 3;
  const speed=reduced ? .38 : .72;
  for (let i=0;i<trails;i++) {
    const flow=(age*speed+i/trails)%1;
    const angle=i*2.39+flow*4.8;
    const lift=(reduced ? 15 : 34)*flow;
    const radius=14+10*Math.sin(flow*Math.PI);
    const opacity=(reduced ? .31 : .58)*fade*Math.sin(Math.PI*flow);
    filament(ink,project,x,y,angle-.94,.94,step=>[
      radius+3*(1-step),Math.max(0,lift-14*(1-step)+2.5*Math.sin(step*Math.PI))
    ],jade,opacity,2.4,rear);
    if (!reduced && (Math.sin(angle)<0)===rear) {
      const [px,py]=groundPoint(project,x,y,angle,radius,lift);
      leaf(ink,px,py,-.42+.54*Math.sin(angle),2.6,opacity*.72);
      mote(ink,...groundPoint(project,x,y,angle+.19,radius+4,lift+5),jade.core,opacity*.85);
    }
  }
  if (rear && age<.44) {
    const out=ease(age/.44);
    for (const [i,start] of [3.23,4.91].entries()) {
      ink.ribbon(arc(project,x,y,start+.33*out,1.05,14+out*14+i*2),jade.body,1.8,
        .36*rise*(1-out));
    }
  }
}

function woodPulse(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const rear=layer==='back';
  const crest=ease(t/.48);
  const brightness=ease(t/.10)*(1-ease((t-.29)/.71));
  const curl=reduced ? .14 : .70;
  for (const angle of rear ? [3.41,5.25] : [.21,1.93]) {
    const sweep=arc(project,x,y,angle+crest*curl,.91,12+19*crest);
    ink.ribbon(sweep,jade.body,2.5,brightness*.57);
    ink.ribbon(sweep,jade.edge,1.14,brightness*.79);
  }
  if (rear) {
    ink.glow(...project(x,y,9+19*crest),13,jade.edge,brightness*.82);
    return;
  }

  // Petals open as a small spray of light for the recovery tick, then lift away.
  const z=8+(reduced ? 13 : 26)*crest;
  const bloom=.49+.51*ease((t-.03)/.32);
  const [px,py]=project(x,y+3,z,x,y);
  const scale=7*bloom;
  const stem=[[px,py+4],[px-.6,py+2],[px+.2,py-1],[px,py-1.6*scale]];
  ink.ribbon(stem,jade.edge,2.5,brightness*.78);
  for (const side of [-1,1]) {
    const sway=reduced ? 0 : Math.sin((t*1.4+side*.1)*Math.PI)*1.6;
    const inner=[[px,py+2],[px+side*2,py-2],[px+side*scale*.72+sway,py-1.27*scale],[px+side*scale*.63+sway,py-1.32*scale]];
    const outer=[[px,py+2],[px+side*3,py+.2],[px+side*scale*.97+sway,py-scale*.63],[px+side*scale*1.32+sway,py-scale*.75]];
    ink.ribbon(outer,jade.body,2.9,brightness*.63);
    ink.ribbon(inner,jade.edge,2.4,brightness*.92);
    if (!reduced) {
      const [qx,qy]=project(x+side*(4+17*crest),y,13+25*crest,x,y);
      leaf(ink,qx,qy,side*(.4+1.4*t),2.5,brightness*.66);
    }
  }
  mote(ink,px,py,jade.core,brightness,2.1);
}

function mineral(ink,x,y,rotation,width,height,opacity) {
  const c=Math.cos(rotation),s=Math.sin(rotation);
  const p=(u,v)=>[x+u*width*c-v*height*s,y+u*width*s+v*height*c];
  const left=p(-1,-.22), crown=p(-.16,-1), right=p(.77,-.32), base=p(.14,.79);
  ink.fill([left,crown,right,base],stone.body,opacity*.74);
  ink.fill([left,crown,right,p(-.04,-.12)],stone.edge,opacity*.75);
  ink.stroke([p(-.65,-.25),crown,p(.53,-.42)],stone.core,.88,opacity);
}

function stoneCast(ink,event,project,t,reduced,layer) {
  const {x,y}=event.hero ?? event;
  const {age}=event;
  const rear=layer==='back';
  const build=ease(age/.26), fade=build*(1-ease((t-.90)/.10));
  const shieldFlare=1-ease((age-.12)/.51);
  const count=reduced ? 2 : 3;
  for (let i=0;i<count;i++) {
    const angle=i*turn/count+(reduced ? .88 : age*2.1+Math.sin(age*3.4)*.24);
    const pulse=.66+.34*Math.sin(age*3.2+i*1.81);
    const radius=13+10*build+i%2*1.2;
    const height=4+build*(reduced ? 11 : 10+4*pulse);
    const opacity=fade*(.40+.44*shieldFlare)*(.66+.34*pulse)*(reduced ? .74 : 1);
    filament(ink,project,x,y,angle-1.12,1.12,step=>[
      radius+(1-step)*(4+shieldFlare*4),height-6*(1-step)+Math.sin(step*Math.PI)*4
    ],stone,opacity,3.3,rear);
    if ((Math.sin(angle)<0)!==rear) continue;
    const [px,py]=groundPoint(project,x,y,angle,radius,height);
    const width=1.6+1.9*build*(.69+.31*pulse);
    const heightScale=width*(.72+shieldFlare*.40);
    mineral(ink,px,py,reduced ? .35 : angle+.40,width,heightScale,opacity*(.88+.12*pulse));
    if (!reduced) {
      mote(ink,...groundPoint(project,x,y,angle-.35,radius+4,height-7),stone.edge,opacity*.84);
    }
  }
  if (rear && age<.51) {
    const crest=ease(age/.27);
    const openness=fade*(1-ease((age-.20)/.31));
    for (const angle of [3.54,5.13]) {
      ink.ribbon(arc(project,x,y,angle,.95,12+21*crest),stone.body,2.3,openness*.54);
    }
  }
}

function stoneImpact(ink,event,project,t,reduced,layer) {
  const {x,y}=event;
  const rear=layer==='back';
  const blocked=event.phase==='blocked';
  const broken=event.broken===true;
  const crest=1-(1-t)**3;
  const bright=(1-t)**1.72;
  if (blocked || broken) {
    const from=rear ? 3.35 : .23;
    const distance=18+crest*(broken ? 13 : 8);
    const layerHeight=blocked ? 12+crest*3 : 6+crest*2;
    const wave=arc(project,x,y,from+crest*.36,blocked ? 1.77 : 1.27,distance,layerHeight);
    ink.ribbon(wave,stone.body,3.5,bright*.65);
    ink.ribbon(wave,stone.edge,1.9,bright*.84);
  }
  if (rear && blocked) ink.glow(...project(x,y,13),12,stone.edge,bright*.81);
  const count=reduced ? 3 : broken ? 7 : blocked ? 5 : 3;
  for (let i=0;i<count;i++) {
    const angle=i*turn/count+.44;
    if ((Math.sin(angle)<0)!==rear) continue;
    const distance=15+crest*(broken ? 12+i%4*5 : blocked ? 7+i%3*3 : 5);
    const z=blocked ? 12+10*crest : 7+Math.sin(t*Math.PI)*(broken ? 10+i%3*5 : 5);
    const [px,py]=groundPoint(project,x,y,angle,distance,z);
    if (broken && !reduced) {
      mineral(ink,px,py,angle+t*(3+i%2*2),(1.2+i%3*.45)*(1-.4*t),1.2,bright);
      mote(ink,...groundPoint(project,x,y,angle,distance-5,z-3),stone.edge,bright*.43);
    } else mote(ink,px,py,stone.core,bright*(blocked ? .88 : .6),1.45);
  }
}

export const spiritSupportArt = {
  heal:{cast:woodCast, impact:woodPulse},
  shield:{cast:stoneCast, impact:stoneImpact}
};
