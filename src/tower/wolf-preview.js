import {ellipse} from '../engine/pixels.js';
import {createPreviewMesh,ease} from './preview-mesh.js';

// Coordinates refer to the standing pose in guardian.webp. Keep a transparent
// margin above the ears and to the left of the tail as they swing.
const pad=32;

function joint(x,y) {
  const body=ease((210-y)/83);
  const tail=ease((180-x)/60)*ease((210-y)/48);
  const neck=ease((x-238)/92)*ease((119-y)/59);
  const mane=ease((318-x)/94)*ease((93-y)/57)*ease((x-145)/38);
  const chest=body*ease((x-145)/132);
  return {x,y,tail,neck,mane,chest,body};
}

// Keep the whole standing sprite intact and taper the breathing motion
// to zero above the paws.
function pose(points,uv,t) {
  const breath=Math.sin(t*2.3)+.16*Math.sin(t*4.6-.6);
  const tilt=.035*Math.sin(t*1.57);
  const cos=Math.cos(tilt)-1,sin=Math.sin(tilt);
  let index=0;
  for(const {x,y,tail,neck,mane,chest,body} of points) {
    const swing=.15*Math.sin(t*1.76+x*.006)+.038*Math.sin(t*3.52+y*.012);
    const tx=Math.cos(swing)-1,ty=Math.sin(swing);
    const wind=Math.sin(t*2.7+x*.022);
    uv[index++]=x+tail*((x-166)*tx-(y-126)*ty)
      +neck*((x-346)*cos-(y-68)*sin)-chest*breath*1.6+body*1.5*Math.sin(t*1.15);
    uv[index++]=y+pad+tail*((x-166)*ty+(y-126)*tx)
      +neck*((x-346)*sin+(y-68)*cos)+chest*breath*4+body*breath*1.2+mane*wind*5;
  }
}

export function createWolfPreview(image) {
  const mesh=createPreviewMesh(image,448,272,pad,joint,pose);
  return (ctx,x,y,time)=>{
    ctx.save();
    ctx.translate(x+21,y);
    ellipse(ctx,'#081b24a6',-8,0,106,14);
    ellipse(ctx,'#05152266',4,0,75,9);
    ctx.imageSmoothingEnabled=true;
    ctx.scale(.69,.69);
    ctx.translate(-260,-232-pad);
    mesh.draw(ctx,time);
    ctx.globalCompositeOperation='lighter';
    mesh.glint(ctx,375,65,10,'#ff9a2399');
    mesh.glint(ctx,360,140,17+4*Math.sin(time*2.3-.6),'#53ff9580');
    ctx.restore();
  };
}
