import {wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {bambooWind,bambooLeafOrigin} from './bamboo.js';

const {sin,cos,PI}=Math;
const fract=n=>n-Math.floor(n);
const glint=smallSprite(26,13,13,g=>{
  wash(g,0,0,13,11,'#5ce4bd65');
  wash(g,0,0,4,4,'#c6ffdfc2');
},{density:1});

// The blade rolls about its curved midrib. The lit face narrows to a sliver
// before the darker underside comes into view.
function blade(g,roll,curl){
  const span=.52+2.34*Math.abs(roll);
  g.fillStyle='#54a58d';
  g.beginPath();
  g.moveTo(-6,0);
  g.quadraticCurveTo(-2,curl-span,7,0);
  g.quadraticCurveTo(-1,curl+span,-6,0);
  g.fill();
  g.fillStyle='#ccf8c7';
  g.globalAlpha*=.7+.3*roll;
  g.beginPath();
  g.moveTo(-6,0);
  g.quadraticCurveTo(-2,curl-span,7,0);
  g.quadraticCurveTo(-2,curl+.58*roll*span,-6,0);
  g.fill();
}

export function drawBambooAir(ctx,visible,t,graphics,reduced){
  if(reduced||!graphics.foliage||!graphics.particles)return;
  for(const p of visible){
    if(!p.bamboo||p.size<120)continue;
    const {x,y,size}=p;
    // Each clump owns its clock, so crossing a camera edge can't restart a fall.
    const seed=x*.75487766+y*.56984029;
    if(fract(seed*3.41)>=graphics.particles/100)continue;
    const period=9+5*fract(seed),duration=3.6+fract(seed*7.1);
    const u=fract(t/period+seed*1.73)*period/duration;
    if(u>=1)continue;
    const phase=seed+u*11,wind=bambooWind(x,y,t);
    const [startX,startY]=bambooLeafOrigin(p,t-u*duration);
    const dx=startX+size*(.38*u+.087*(sin(phase)-sin(seed))+.067*wind*u);
    const dy=startY*(1-u)+size*.032*cos(phase*2)*sin(PI*u);
    const roll=sin(phase*1.37),scale=.72+.39*fract(seed*5.7);
    ctx.save();
    ctx.globalAlpha*=.83*sin(PI*u);
    ctx.translate(x+dx,y+dy);
    ctx.rotate(.29+.87*cos(phase)-.19*wind);
    ctx.scale(scale,scale);
    blade(ctx,roll,1.65*cos(phase*.81));
    if(graphics.treeAura&&graphics.light&&roll>.55){
      ctx.globalAlpha*=1.9*(roll-.55);
      glint(ctx,3,0);
    }
    ctx.restore();
  }
}
