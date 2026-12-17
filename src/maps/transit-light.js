import {polygon} from '../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './tong-mon/inlay-art.js';

const {sin,cos,PI}=Math;
const sector=TAU/8,jade='#87ffe0',ivory='#fff6bc';

const ground=(r,a,pitch)=>[r*cos(a),pitch*r*sin(a)];

// A ring of light sweeps across the engraving at touchdown or lift-off.
function ripple(g,t,radius,pitch) {
  const r=13+(radius+2)*(1-(1-t)**2);
  g.globalAlpha=sin(PI*t);
  arc(g,0,0,r,r*pitch,0,TAU,'#1eaba974',6);
  arc(g,0,0,r,r*pitch,0,TAU,'#94ffef',1.1);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    outline(g,[ground(r,a,pitch),ground(r-(i%3?3:8),a,pitch)],ivory,1,false);
    if(i%3===0) diamond(g,...ground(r,a,pitch),2,1.5,jade);
  }
}

function column(g,p,out,pitch) {
  // The descending crest touches down just before the wave opens.
  // On departure the column stretches into the sky before the map fades.
  const power=sin(PI*p)**1.6;
  const lift=out?Math.min(1,p*1.42)**2:Math.max(0,1-p*1.9)**2;
  const h=115+lift*133;
  const light=g.createLinearGradient(0,0,0,-h);
  light.addColorStop(0,'#57d4bb50');
  light.addColorStop(.42,'#238cbf36');
  light.addColorStop(1,'#64f9ff00');
  g.globalAlpha=power;
  wash(g,0,-38,69,116,'#146aa871');
  polygon(g,light,[[-42,0],[-17,-h*.42],[-7,-h],[7,-h],[17,-h*.42],[42,0]]);
  const progress=out?p:1-p;
  for(let i=0;i<21;i++) {
    const a=i*2.4;
    const u=cos(a)*39,v=sin(a)*14;
    const t=(i*.618+progress)%1;
    const tip=u*(1-.48*t)+sin(t*6+a)*4;
    g.globalAlpha=power*sin(PI*t);
    outline(g,[[tip,v-h*t],[tip+(u-tip)*.18,v-h*t+14]],'#86f8da75',.85,false);
    diamond(g,tip,v-h*t,1.1,2+i%3,i%3?jade:ivory);
  }
  // Thin overlapping curtains with a common vanishing point. The edge
  // facing the light is narrow, the reverse side dissolves into the haze.
  for(let j=0;j<5;j++) {
    const edge=[],inner=[];
    for(let i=0;i<=32;i++) {
      const t=i/32,a=t*4-progress*3+j*TAU/5;
      const r=(49-35*t)*(1-.14*sin(t*TAU));
      const u=r*cos(a),v=-t*h+sin(a)*r*.36;
      edge.push([u,v]);
      inner.push([u*.66,v-4*sin(t*PI)]);
    }
    g.globalAlpha=power;
    polygon(g,light,[...edge,...inner.reverse()]);
    outline(g,edge,light,2.5,false);
    const crest=Math.round(progress*22)+j%3;
    outline(g,edge.slice(crest,crest+8),j%2?'#ffda929c':'#91fde6b0',1,false);
  }
  const height=lift*175+3;
  const r=19+(1-lift)*32;
  g.globalAlpha=power;
  arc(g,0,-height,r,r*pitch,0,TAU,'#6cbcf88a',4);
  arc(g,0,-height,r,r*pitch,0,TAU,'#d6ffe6',1);
  for(let k=0;k<8;k++) {
    const [u,v]=ground(r,k*sector+progress*2,pitch);
    diamond(g,u,v-height,2,4,k%2?ivory:jade);
    wash(g,u,v-height,5,9,'#77fbdea1');
  }
}

// The same clock drives both halves of a map transfer. Only the local
// seal can respond, so restoring a position in the woods emits no flash.
export function createTransitLight(x,y,radius,pitch,elevation=0) {
  let at=-Infinity,out=false;
  function start(hero,direction) {
    if(!hero || Math.hypot((hero.x-x)/radius,(hero.y-y)/(radius*pitch))>1) return false;
    out=direction==='out';
    at=performance.now()/1000;
    return true;
  }

  const progress=time=>Math.min(1,Math.max(0,(time-at)/(out?.95:1.65)));
  function drawRipple(g,p) {
    if(p<1) ripple(g,out?Math.max(0,1-p*1.6):Math.max(0,(p-.47)/.53),radius,pitch);
  }

  // The shaft is depth-sorted behind the landing. The ripple stays on the floor.
  function drawAir(g,time,reduced) {
    const p=progress(time);
    if(reduced || p===1 || p===0) return;
    g.save();
    g.translate(x,y-elevation);
    g.globalCompositeOperation='lighter';
    column(g,p,out,pitch);
    g.restore();
  }
  return {start,progress,drawRipple,drawAir};
}
