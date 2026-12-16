import {canvas,ellipse} from '../../engine/pixels.js';
import {createFlameStamp} from '../../effects/flame-stamp.js';
import {lotusTones} from '../../effects/lotus-fire.js';
import {arc,TAU,wash} from './inlay-art.js';

// The window is only twelve world units wide. Resolve the hot edges on
// a local pixel grid, then sample the whole chamber once at camera scale.
const size=56,mid=size/2,bed=13;
const {sin,cos}=Math;
const fire=lotusTones.vermilion;
const cells=[];
let stamp;

// Travel time increases up the flame. The two weaker drafts curl around
// the central one and separate from it before their tips burn out.
function tongues(g,a) {
  stamp??=createFlameStamp(size,size,mid,mid);
  const span=(h,x,r,tone)=>{
    const left=Math.round(x-r);
    stamp.span(left,bed-h,Math.max(1,Math.round(x+r)-left),fire[tone]);
  };
  for(const side of [-1,1]) {
    const phase=(side<0?5:7)*a+side*1.2;
    const height=15.5+5*sin(phase)+2.5*cos(phase+4*a);
    for(let h=0;h<height;h++) {
      const z=h/height,flow=phase-z*5;
      const x=side*(6+7.3*sin(z*2.18)+z*(2.8*sin(flow)+1.7*cos(3*a+side)));
      const w=(5.3+sin(flow)+.66*cos(3*a+side))*(1-z)**1.05;
      span(h,x,w+.65,1);
      span(h,x,w,2);
      if(z<.86) span(h,x-.14*side*w,w*.69,3);
      if(z<.64) span(h,x-.22*side*w,w*.36,4);
    }
  }
  const height=32+2.8*sin(5*a+.6)+1.9*cos(9*a);
  for(let h=0;h<height;h++) {
    const z=h/height,flow=6*a-h*.22;
    const x=z*(4.3*sin(flow)+2.4*sin(3*a-h*.17)+1.15*sin(11*a-h*.39));
    const w=(6.4+3.2*sin(5*z)+.83*sin(flow*2))*(1-z)**.82;
    span(h,x,w+.65,1);
    span(h,x,w,2);
    if(z<.95) span(h,x+.12*w*cos(flow),w*.74,3);
    if(z<.82) span(h,x+.22*w*sin(flow),w*.56,4);
    if(z<.68) span(h,x+.23*w*sin(flow),w*(.48-.48*z),5);
    if(z<.51) span(h,x+.18*w*sin(flow),w*(.33-.55*z),6);
    if(z<.27) span(h,x,w*.14,7);
  }
  stamp.draw(g);
}

function chamber({angle:a,pulse}) {
  const cell=canvas(size,size),g=cell.getContext('2d');
  g.translate(mid,mid);
  g.save();
  g.scale(4,4);
  // The upper lip casts a shadow. The front sill occludes the roots.
  g.beginPath();
  g.moveTo(-5.5,3.5);
  g.bezierCurveTo(-7.1,-2,-4.5,-3.9,0,-6.7);
  g.bezierCurveTo(4.5,-3.9,7.1,-2,5.5,3.5);
  g.quadraticCurveTo(0,5.3,-5.5,3.5);
  g.clip();
  g.fillStyle='#230f19';g.fillRect(-7,-7,14,14);
  wash(g,0,1,8,7+pulse*2,'#ee3914');
  wash(g,.7*sin(a*3),-.74,4.6,6,'#ff672278');
  ellipse(g,'#731f15',0,3.1,5.8,1.15);
  g.save();
  g.scale(.25,.25);
  tongues(g,a);
  g.restore();
  // Short-lived sparks stay inside the flue, beneath the lid.
  for(let i=0;i<5;i++) {
    const t=(a/TAU*(3+i%3)+i*.39)%1;
    const u=(i%2?1:-1)*(3.9-1.35*t)+sin(i*7+t*6)*.71;
    const v=2.9-t*(10-1.4*t);
    const r=sin(t*Math.PI)*.24;
    ellipse(g,t<.6?fire[5]:fire[3],u,v,r,r*(i===1?2.45:1.51));
  }
  for(let i=-4;i<=4;i++) {
    const x=i*1.2,y=3.16-.025*x*x+.14*sin(i*4);
    const heat=sin(i*5+a*3)+.52*cos(7*a-i);
    ellipse(g,'#47151b',x,y+.45,.82,.54);
    ellipse(g,heat>0?'#ed4318':'#9d2816',x,y,.7,.32);
    ellipse(g,heat>.48?fire[5]:fire[3],x-.1,y-.12,.4,.17);
  }
  arc(g,0,2.74,5.8,1.5,.12,3.02,'#ff972e',.39);
  g.restore();
  return cell;
}

export function drawKilnFire(g,frame) {
  const image=cells[frame.index]??=chamber(frame);
  g.drawImage(image,-7,-7,14,14);
}
