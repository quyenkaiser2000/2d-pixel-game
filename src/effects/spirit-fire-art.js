import {directionFromVector} from '../characters/directions.js';
import {clamp} from '../engine/pixels.js';

const duration=1.18;
const cue=[.20,.45];
const reachAtRelease=19;
const palmScale=1.15;
const soot='#6f2636';
const crimson='#a42e2e';
const orange='#e3522c';
const amber='#ff9d39';
const honey='#ffe07d';
const white='#fff7ce';
const tau=Math.PI*2;

const palmHeading={1:'e',3:'se',2:'s',[-4]:'sw',[-1]:'w',[-3]:'nw',[-2]:'n',4:'ne'};

function span(value,start,end) {
  return clamp((value-start)/(end-start),0,1);
}

function ease(t) {
  return t*t*(3-2*t);
}

function localProject(project,x,y,axis,anchor=0) {
  const groundX=x+axis.x*anchor, groundY=y+axis.y*anchor;
  return (along,side,z)=>project(x+axis.x*along-axis.y*side,y+axis.y*along+axis.x*side,z,groundX,groundY);
}

function heatLight(ink,reduced,x,y,radius,paint,opacity) {
  if (!reduced) (ink.light ?? ink.glow)(x,y,radius,paint,opacity);
}

function spark(ink,at,along,side,z,stretch,opacity,color) {
  const center=at(along,side,z);
  ink.fill([at(along-stretch,side,z),at(along,side-1.6,z+1),at(along+stretch*.65,side,z),
    at(along,side+1.6,z-1)],color,opacity);
  ink.dot(...center,1.3,1.3,white,opacity*.88);
}

function gather(ink,event,project,t,reduced,layer) {
  const {x,y,axis}=event;
  const focus=ease(t/cue[0]);
  const power=ease(span(focus,.04,.62));
  const reach=4+5*focus;
  const lift=10+8*focus;
  const at=localProject(project,x,y,axis,reach);
  const torches=reduced ? 1 : 3;
  for (let index=0;index<torches;index++) {
    const angle=(index+.24)*tau/torches+focus*3.46;
    if ((Math.sin(angle)<0)!==(layer==='back')) continue;
    const points=Array.from({length:8},(_,step)=>{
      const p=step/7;
      const a=angle+(p-1)*1.85;
      const distance=(11-7*focus)*(1.43-p*.70);
      return at(reach+Math.cos(a)*distance,Math.sin(a)*distance,lift+(p-.7)*(12-7*focus));
    });
    ink.ribbon(points,crimson,4.2,power*.71);
    ink.ribbon(points.slice(2),amber,2.2,power*.93);
    ink.ribbon(points.slice(3),honey,1.12,power);
  }
  if (layer==='back') {
    heatLight(ink,reduced,...at(reach,0,lift),10+focus*4,orange,power*.72);
    return;
  }
  spark(ink,at,reach,0,lift,1.7+focus*3.7,power,honey);
  if (!reduced && focus>.21) {
    const offset=11-8*focus;
    for (const sign of [-1,1]) spark(ink,at,reach-offset*.47,sign*offset*.70,lift+sign*2,1.1,power*.57,amber);
  }
}

function scorchingWake(ink,event,project,t,reduced,layer) {
  const {x,y,axis,effect}=event;
  const [release,arrival]=cue;
  const travel=span(t,release,arrival);
  const fade=1-ease(span(t,arrival+.06,.91));
  const birth=ease(span(travel,0,.62));
  if (!(birth*fade>0)) return;
  const lead=reachAtRelease+(effect.range-reachAtRelease)*travel;
  const tail=Math.max(2,lead-(27+20*travel));
  const after=span(t,arrival,.92);
  const strands=reduced ? [0] : [-1,0,1];
  const at=localProject(project,x,y,axis,lead);
  for (const side of strands) {
    if ((side<0)!==(layer==='back')) continue;
    const points=Array.from({length:13},(_,index)=>{
      const p=index/12;
      const forward=p*(lead-tail)+tail+(1-p)*after*12;
      const curve=Math.sin(p*5.4+t*19+side)*(1-p)*(2+2*after);
      const bend=side*(4.6-2.0*p)+curve;
      const h=12+2.6*p+after*(1-p)*8+side;
      return at(forward,bend,h);
    });
    const opacity=birth*fade*(side ? .67 : .9);
    ink.ribbon(points,soot,side ? 3.0 : 6.7,opacity*.64);
    ink.ribbon(points,orange,side ? 2.1 : 4.65,opacity);
    ink.ribbon(points.slice(3),amber,side ? 1.15 : 2.2,opacity);
    if (!side) ink.ribbon(points.slice(5),honey,1.1,opacity*.82);
  }
  if (reduced) return;
  const count=layer==='back' ? 5 : 6;
  for (let index=0;index<count;index++) {
    const f=(index+.4)/count;
    const age=span(travel+after*.75,f*.49,1+f*.42);
    const side=layer==='back' ? -1 : 1;
    const opacity=birth*fade*Math.sin(Math.PI*age)*.92;
    const drift=at(tail+(lead-tail)*f+age*12,side*(3+f*3+age*3),10+age*(11+f*8));
    ink.dot(...drift,1+f,1.2+f*.6,index%3===0 ? honey : orange,opacity);
  }
}

function hand(ink,event,project,t,reduced) {
  const {x,y,axis,direction,effect}=event;
  const [release,arrival]=cue;
  const travel=span(t,release,arrival);
  const reveal=ease(span(travel,0,.29));
  const unravel=ease(span(t,arrival+.01,arrival+.26));
  const strength=reveal*(1-unravel);
  if (!(strength>0)) return;
  const tip=reachAtRelease+(effect.range-reachAtRelease)*travel;
  const trail=tip-22;
  const height=12+6*Math.sin(travel*Math.PI*.66)+unravel*3;
  const at=localProject(project,x,y,axis,tip);
  const [artX,artY]=at(tip,0,height+2.6);
  const spread=ease(span(travel,0,.81));
  const size=(44+24*spread+4*unravel)*palmScale;
  const heading=palmHeading[directionFromVector(axis.x,axis.y) || direction];
  const drawn=ink.artwork?.(`cone-${heading}`,{
    x:artX,y:artY,width:size,height:size,opacity:strength
  });
  if (!drawn) {
    spark(ink,at,tip-3,0,height+2,7,strength*.75,orange);
    spark(ink,at,tip,0,height+2,4,strength,amber);
  }
  heatLight(ink,reduced,...at(trail-10,0,height-2),14*palmScale,orange,strength*.46);
  if (!reduced) {
    for (let index=0;index<4;index++) {
      const phase=(index*.23+t*5.7)%1;
      const life=Math.sin(phase*Math.PI)*strength;
      const side=(index%2 ? -1 : 1)*(1.2+phase*2.9);
      const [px,py]=at(trail-(5+phase*17),side,height-phase*4);
      ink.dot(px,py,1.3,1.2,index%2 ? honey : amber,life*.73);
    }
  }
}

function cast(ink,event,project,t,reduced,layer) {
  if (t<cue[0]) { gather(ink,event,project,t,reduced,layer); return; }
  scorchingWake(ink,event,project,t,reduced,layer);
  if (layer==='front') hand(ink,event,project,t,reduced);
}

function burn(ink,event,project,t,reduced,layer) {
  const {x,y}=event.target ?? event;
  const strength=ease(span(t,0,.14))*(1-ease(span(t,.26,1)));
  const [px,py]=project(x,y,11+3*t,x,y);
  if (layer==='back') {
    heatLight(ink,reduced,px,py,12,crimson,strength*.82);
    return;
  }
  const count=reduced ? 1 : 3;
  for (let index=0;index<count;index++) {
    const side=index-1;
    const curl=Math.sin(t*7+index*2);
    const height=7+4*(1-Math.abs(side))+5*t;
    const drift=side*(4+2*t);
    const path=[[px+drift,py+2],[px+drift-2,py-2],[px+drift+curl*2+2,py-height*.62],
      [px+drift+curl*3,py-height]];
    ink.ribbon(path,crimson,4.7,strength*.65);
    ink.ribbon(path,orange,3.55,strength);
    ink.ribbon(path.slice(1),index===1 ? honey : amber,1.7,strength);
    if (!reduced) ink.dot(px+drift+curl*3,py-height-t*7,1.3,1.5,honey,strength*.78);
  }
}

function impact(ink,event,project,t,reduced,layer) {
  if (event.phase==='burn') { burn(ink,event,project,t,reduced,layer); return; }
  const {x,y}=event;
  const axis=event.recoil ?? {x:1,y:0};
  const at=localProject(project,x,y,axis);
  const attack=1-ease(span(t,.085,.38));
  if (layer==='back') {
    heatLight(ink,reduced,...at(0,0,13),17,orange,attack);
    const drift=ease(span(t,.02,.66));
    const pulse=attack*(1-drift);
    const sweep=[at(1,-8*drift,0),at(7+8*drift,-5*drift,0),at(11+11*drift,1,0)];
    ink.ribbon(sweep,soot,3.1,pulse*.68);
    ink.ribbon(sweep,amber,1.4,pulse*.77);
  } else {
    // The white core is brief, with a warmer directional after-image on subsequent frames.
    const streak=[at(-7-4*t,0,12),at(0,0,14),at(10+13*t,1,16)];
    ink.ribbon(streak,crimson,11,attack*.82);
    ink.ribbon(streak,amber,7.6,attack);
    ink.ribbon(streak,honey,3.0,attack);
    const whiteFrame=1-ease(span(t,.026,.13));
    spark(ink,at,0,0,14,6.1+4.4*t,whiteFrame,white);
  }

  const count=reduced ? 2 : 7;
  for (let index=0;index<count;index++) {
    const side=(index%2 ? -1 : 1)*(1.12+index*.47);
    if ((side<0)!==(layer==='back')) continue;
    const wait=(index%3)*.035;
    const life=span(t,wait,.67+index*.041);
    if (t<=wait || life>=1) continue;
    const travel=1-(1-life)**2;
    const height=7+Math.sin(Math.PI*life)*(8+index*1.35);
    const along=(11+index*2.35)*travel;
    const spread=side*travel*(2.2+life*.55);
    const fade=(1-life)**1.28;
    const trail=[at(along-5.8,spread*.68,height-1),at(along-2.1,spread*.89,height+.9),at(along,spread,height)];
    ink.ribbon(trail,orange,index%3===0 ? 2.8 : 1.8,fade);
    if (!reduced) ink.dot(...trail[2],1.3+index%2*.5,1.2,index%3===0 ? white : honey,fade);
  }
}

export const spiritFireArt={duration,cue,reachAtRelease,cast,impact};
