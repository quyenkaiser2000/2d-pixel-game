import {ellipse} from '../engine/pixels.js';
import {createPreviewMesh,ease} from './preview-mesh.js';
import {guardianSize} from './guardian-art.js';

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

function apeJoint(x,y) {
  const torso=ease((292-y)/134);
  const arm=ease((Math.abs(x-170)-48)/32)*ease((y-117)/70)*ease((309-y)/64);
  const head=ease((x-166)/51)*ease((188-y)/52);
  return {x,y,torso,arm,head};
}

function treeJoint(x,y) {
  const trunk=ease((284-y)/100);
  const crown=ease((171-y)/85);
  const branch=ease((Math.abs(x-176)-64)/38)*ease((y-133)/115);
  return {x,y,trunk,crown,branch};
}

function treePose(points,uv,t) {
  const sway=3*Math.sin(t*1.48),breath=3*Math.sin(t*1.84);
  const wind=4*Math.sin(t*1.48-.82),swing=.046*Math.sin(t*1.84-.48);
  let i=0;
  for(const {x,y,trunk,crown,branch} of points) {
    uv[i++]=x+trunk*sway+crown*wind-branch*(y-170)*swing;
    uv[i++]=y+trunk*breath+crown*(x-176)*wind*.006+branch*(x-176)*swing;
  }
}

// Both beasts keep their paws planted while the shoulders and muzzle breathe.
function beastJoint(x,y) {
  const weight=ease((314-y)/104);
  return {x,y,weight,muzzle:ease((x-210)/76)*weight,tail:ease((92-x)/52)*weight};
}
function beastPose(points,uv,t) {
  const breath=3.2*Math.sin(t*2.2),nod=.034*Math.sin(t*2.2-.55),sway=3*Math.sin(t*1.9);
  let i=0;
  for(const {x,y,weight,muzzle,tail} of points) {
    uv[i++]=x+weight*breath*.4-muzzle*(y-172)*nod;
    uv[i++]=y+weight*breath+muzzle*(x-228)*nod+tail*sway;
  }
}
const previews={
  panther:[beastJoint,beastPose,48,280,185,'#5deaffcd'],
  jade:[cobraJoint,cobraPose,42,262,120,'#d7ff55ba'],
  ivory:[cobraJoint,cobraPose,42,265,141,'#74dcffcc'],
  alpha:[beastJoint,beastPose,47,267,161,'#ff7128cf'],
  rhino:[beastJoint,beastPose,50,255,206,'#ffce44af'],
  cobra:[cobraJoint,cobraPose,47,219,108,'#ffdc4280'],
  bear:[bearJoint,bearPose,42,255,116,'#ffac4480'],
  ape:[apeJoint,bearPose,47,234,115,'#ffac4480'],
  treant:[treeJoint,treePose,52,217,170,'#9fff7580']
};

export function createGuardianPreview(image,kind,second) {
  if(kind==='king') {
    return (g,x,y,time,transformed)=>{
      const atlas=transformed?second:image,cell=atlas.width/4;
      const size=transformed?260:232;
      const pose=[0,0,1,1,2,2,1,1][Math.floor(time*3)%8];
      g.save();
      ellipse(g,'#051e24a6',x,y,transformed?90:64,15);
      g.imageSmoothingEnabled=true;
      g.drawImage(atlas,pose*cell,0,cell,cell,x-size/2,y-size*.935,size,size);
      g.restore();
    };
  }
  if(kind==='twins') {
    const jade=createGuardianPreview(image,'jade');
    const ivory=createGuardianPreview(second,'ivory');
    return (g,x,y,time)=>{
      g.save();
      g.translate(x,y);
      g.scale(.81,.81);
      jade(g,-80,-15,time);
      g.scale(-1,1);
      ivory(g,-80,3,time+.92);
      g.restore();
    };
  }
  const [joint,pose,shadow,eyeX,eyeY,light]=previews[kind];
  const mesh=createPreviewMesh(image,352,352,0,joint,pose);
  const scale=guardianSize[kind]/352;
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
    mesh.glint(g,eyeX,eyeY,10,light);
    if(kind==='treant') mesh.glint(g,203,228,23+6*Math.sin(time*1.84),'#ffaa3d95');
    g.restore();
  };
}
