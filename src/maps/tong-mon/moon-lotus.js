import {canvas,ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {moonPitch} from './moon-layout.js';

const sprites=[],scale=3,w=50,h=36,anchor=22;
const pads=[[-11,-3,5.6],[8,-4,7],[15,2,4.3],[-4,2,9.3],[-14,4,4.1],[7,5,5.4]];
const pearl=['#485782','#829ed3','#bacfee','#edffff'];
const lilac=['#594577','#a584cf','#e5bcf3','#fff6fc'];

const moonLeaf=['#7edcc0','#368e87','#144661','#bef7da','#95edd090'];

export function pad(g,x,y,r,cut,dew,tone=moonLeaf) {
  ellipse(g,'#081e3ca1',x+.5,y+1.2,r+.6,r*moonPitch);
  g.save();
  g.translate(x,y);
  g.scale(1,moonPitch);
  const shade=g.createLinearGradient(-r,-r,r,r);
  shade.addColorStop(0,tone[0]);
  shade.addColorStop(.45,tone[1]);
  shade.addColorStop(1,tone[2]);
  g.beginPath();
  g.moveTo(0,0);
  g.arc(0,0,r,cut+.22,cut+TAU-.22);
  g.closePath();
  g.fillStyle=shade;g.fill();
  g.lineWidth=1;g.strokeStyle='#12364c';g.stroke();
  g.clip();
  arc(g,0,0,r-.6,r-.6,3.34,5.54,tone[3],.81);
  for(let i=1;i<8;i++) {
    const a=cut+i*TAU/8;
    const point=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];
    outline(g,[[0,0],point(r*.45,a-.15),point(r*.87,a)],tone[4],.51,false);
  }
  g.restore();
  if(dew) {
    const u=x+Math.cos(cut+2.4)*r*.5,v=y+Math.sin(cut+2.4)*r*.5*moonPitch;
    ellipse(g,'#103a57',u+.26,v+.48,.97,.68);
    ellipse(g,'#8debdc',u,v,.9,.75);
    diamond(g,u-.22,v-.19,.65,.65,'#f3ffff');
  }
}

// Sweep an outer edge from the cup to the tip, then turn back along
// the central fold. The near petals expose their shaded underside.
function petal(g,tone,x,y,u,v,breadth,front=false) {
  const length=Math.hypot(u-x,v-y),nx=(y-v)*breadth/length,ny=(u-x)*breadth/length;
  const p=(d,k)=>[x+(u-x)*d+nx*k,y+(v-y)*d+ny*k];
  const side=u<0?-1:1;
  const root=[x,y],tip=[u,v];
  const start=p(.04,1.18*side),end=p(.62,.82*side);
  const fold=p(.50,.32*side);
  g.beginPath();
  g.moveTo(...root);
  g.bezierCurveTo(...start,...end,...tip);
  g.quadraticCurveTo(...p(.58,-1.44*side),...root);
  g.closePath();
  g.fillStyle=tone[front?1:2];g.fill();
  g.strokeStyle=tone[0];g.lineWidth=.53;g.stroke();
  g.beginPath();g.moveTo(...root);
  g.bezierCurveTo(...start,...end,...tip);
  g.quadraticCurveTo(...fold,...root);
  g.fillStyle=tone[front?2:1];g.fill();
  outline(g,[p(.74,-.28*side),tip,p(.60,.23*side)],tone[3],.7,false);
}

function bloom(g,index,rand) {
  const tone=index===1 || index===3?lilac:pearl;
  const spread=[1,.78,.93,.88,.76][index];
  wash(g,0,-5,18,15,tone[2]+'77');
  ellipse(g,'#154459c4',.8,1.5,9,2.4);
  g.save();
  g.scale(spread,1);
  const tilt=rand()*2-1;
  petal(g,tone,0,-3,tilt,-15,3.9);
  for(const s of [-1,1]) {
    petal(g,tone,s,-2,s*7,-11.2-rand(),3.7);
    petal(g,pearl,s,-2,s*(11.4+rand()),-5.7-rand(),3.5);
    petal(g,tone,0,-2,s*3.5+tilt,-10.6,2.6);
  }
  wash(g,0,-5,7,6,'#ffdc9d99');
  ellipse(g,'#d78151',0,-4,3.6,1.8);
  ellipse(g,'#ffda79',0,-4.65,3,1.53);
  for(let i=-2;i<=2;i++) {
    const v=-6+Math.abs(i)*.35+rand()*.7;
    diamond(g,i*1.36,v,.65,1,'#ffffdf');
  }
  for(const s of [-1,1]) {
    petal(g,tone,0,.3,s*9.2,-2.4-rand(),3.4,true);
    petal(g,tone,0,.9,s*5.2,-5.2,2.6,true);
  }
  petal(g,tone,0,1.4,tilt,-4.1,2.74,true);
  g.restore();
}

function lotusSprite(index) {
  const sprite=canvas(w*scale,h*scale),g=sprite.getContext('2d');
  const rand=randomFrom(63019+index*8471);
  g.setTransform(scale,0,0,scale,w*scale/2,anchor*scale);
  g.lineJoin='round';
  for(const [x,y,r] of pads) {
    pad(g,(index%2?-x:x)+rand()*2-1,y+rand()-.5,r*(.91+rand()*.18),rand()*TAU,Math.abs(x)>10);
  }
  bloom(g,index,rand);
  return sprite;
}

// Keep the water contact at (x,y) as the caller moves the cluster.
export function drawMoonLotus(g,x,y,size=1,index=0) {
  const sprite=sprites[index]??=lotusSprite(index);
  g.drawImage(sprite,x-w*size/2,y-anchor*size,w*size,h*size);
}
