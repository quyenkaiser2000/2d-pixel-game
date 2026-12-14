import {ellipse} from '../engine/pixels.js';
import {createPreviewMesh,ease} from './preview-mesh.js';

// Anchor the coils. The hood follows the neck as a unit, while the free
// tail tip moves independently behind it.
function cobraJoint(x,y) {
  const tail=ease((138-x)/26)*ease((250-y)/48)*ease((y-164)/24);
  const neck=ease((248-y)/104)*(1-tail);
  return {x,y,tail,neck};
}

function cobraPose(points,uv,t) {
  const sway=10*Math.sin(t*1.55)+2*Math.sin(t*3.1);
  const breath=5*Math.sin(t*2.3);
  const tilt=.042*Math.sin(t*1.55-.6);
  const flick=.23*Math.sin(t*2.4);
  let i=0;
  for(const {x,y,neck,tail} of points) {
    uv[i++]=x+neck*(sway-(y-122)*tilt)-tail*(y-243)*flick;
    uv[i++]=y+neck*(breath+(x-183)*tilt)+tail*(x-83)*flick;
  }
}

// The shoulders lift first. Let the gauntlets follow with a small delay
// and leave both weight-bearing feet fixed on the court.
function bearJoint(x,y) {
  const torso=ease((292-y)/127);
  const arm=ease((Math.abs(x-189)-49)/34)*ease((y-147)/74)*ease((279-y)/19);
  const head=ease((x-166)/61)*ease((184-y)/50);
  return {x,y,torso,arm,head};
}

function bearPose(points,uv,t) {
  const breath=Math.sin(t*2.1)+.15*Math.sin(t*4.2-.6);
  const swing=Math.sin(t*2.1-.52);
  const nod=.04*Math.sin(t*2.1-.28);
  let i=0;
  for(const {x,y,torso,arm,head} of points) {
    uv[i++]=x-torso*breath*2-head*(y-138)*nod-arm*(x-189)*swing*.022;
    uv[i++]=y+torso*breath*5+head*(x-212)*nod+arm*swing*3;
  }
}

export function createGuardianPreview(image,kind) {
  const bear=kind==='bear';
  const mesh=createPreviewMesh(image,352,352,0,bear?bearJoint:cobraJoint,bear?bearPose:cobraPose);
  const shadow=bear?42:47,scale=(bear?118:110)/352;
  return (g,x,y,time)=>{
    g.save();
    g.translate(x,y);
    g.scale(1.94,1.94);
    ellipse(g,'#04172280',0,0,shadow,11);
    ellipse(g,'#04162069',0,0,shadow*.72,7);
    g.scale(scale,scale);
    g.translate(-176,-329);
    g.imageSmoothingEnabled=true;
    mesh.draw(g,time);
    g.globalCompositeOperation='lighter';
    if(bear) mesh.glint(g,255,116,9,'#ffac4480');
    else mesh.glint(g,219,108,10,'#ffdc4280');
    g.restore();
  };
}
