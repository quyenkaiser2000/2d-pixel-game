import {ellipse} from '../../engine/pixels.js';
import {breezeAt} from '../../effects/mountain-air.js';
import {arc,diamond,outline,TAU} from './inlay-art.js';
import {herbBanners} from './herb-hall-layout.js';
import {smallSprite} from './static-sprite.js';

const ink='#112927',jade='#155146',gold='#d4a04d',light='#ffeaa2';
const length=48,step=4;
function shade(g,x,y,u,v,colors) {
  const tint=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>tint.addColorStop(i/(colors.length-1),c));
  return tint;
}

// The sockets sit against the fascia. Only the silk below the bar is free.
const hanger=smallSprite(30,9,6,g=>{
  for(const s of [-1,1]) {
    const u=s*6.7;
    ellipse(g,ink,u,-5.5,1.95,1.35);
    ellipse(g,gold,u,-5.7,1.47,.85);
    arc(g,u,-3.35,.88,2.37,0,TAU,ink,1.71);
    arc(g,u,-3.35,.88,2.37,0,TAU,gold,.81);
  }
  const metal=shade(g,0,-1.5,0,1.1,['#935c2e','#ffeb96','#b67a35','#553424']);
  g.fillStyle=ink;g.fillRect(-12,-2,24,3.94);
  g.fillStyle=metal;g.fillRect(-12,-1.38,24,2.56);
  for(const s of [-1,1]) {
    const u=s*12.1;
    diamond(g,u,0,2.62,3.04,ink);
    diamond(g,u,0,2,2.33,gold);
    diamond(g,u,0,1.22,1.73,jade);
    ellipse(g,'#acffcb',u-.19,-.27,.61,.9);
  }
  for(const u of [-7,0,7]) {
    g.fillStyle=ink;g.fillRect(u-1.67,-1.86,3.34,5);
    g.fillStyle=shade(g,0,-1.5,0,3,['#e8d28c','#ffedbf','#b59b61','#e4c470']);
    g.fillRect(u-1.15,-1.5,2.3,4.06);
    ellipse(g,jade,u,2.37,.67,.62);
  }
});

const pendant=smallSprite(8,2,11,g=>{
  outline(g,[[0,-1],[0,5]],ink,1.57,false);
  outline(g,[[0,-1],[0,5]],gold,.86,false);
  diamond(g,0,3.1,2.04,2.67,ink);
  diamond(g,0,3,1.64,2.17,gold);
  diamond(g,0,3,1,1.52,'#40c499');
  ellipse(g,'#e6ffc6',-.23,2.6,.44,.71);
  const fringe=new Path2D('M-.7 5 Q-1 8 -1.81 9 L0 9.81 L1.81 9 Q1 8 .7 5Z');
  g.fillStyle=shade(g,-1,0,1.6,0,['#145645','#75d2a1','#204833','#133733']);
  g.fill(fringe);
  ellipse(g,gold,0,5.45,1.09,.64);
});

// Integrate equal lengths of hanging fabric. Travel time increases down
// the cloth, so a gust passes the embroidered flower before reaching the hem.
export function silkSurface({x,y},time,reduced) {
  const gust=reduced?0:breezeAt(x,y,time-.14);
  const phase=reduced?0:time*2.03-x*.032;
  const ripple=reduced?0:time*3.19+x*.027;
  const rows=[[0,0,1,0,0]];
  for(let i=1;i<=length/step;i++) {
    const h=i*step/length;
    const wave=phase-4.9*h,flutter=ripple-7.7*h;
    const bend=reduced?0:.064*gust+(.056+gust*.058)*Math.sin(wave)+.036*h*Math.sin(flutter);
    const [px,py]=rows[i-1];
    const turn=reduced?0:h*Math.sin(wave+.78);
    rows.push([px+step*Math.sin(bend),py+step*Math.cos(bend),
      1-.052*h-.07*turn,.104*turn,reduced?0:h*h*.61*Math.sin(flutter)]);
  }
  function point(u,v) {
    const i=Math.min(Math.floor(v/step),rows.length-2);
    const a=rows[i],b=rows[i+1],t=v/step-i;
    const x=a[0]+u*a[2],y=a[1]+u*a[3]+a[4];
    return [x+(b[0]+u*b[2]-x)*t,y+(b[1]+u*b[3]+b[4]-y)*t];
  }
  return {point,angle:reduced?0:-.135*gust+.129*Math.sin(phase-5.87)+.055*Math.sin(ripple-8.3)};
}

function seam(p,point,u,v,end) {
  const d=(end-v)/9;
  for(let i=0;i<9;i+=3) {
    p.bezierCurveTo(...point(u,v+(i+1)*d),...point(u,v+(i+2)*d),...point(u,v+(i+3)*d));
  }
}

function shape(point,r,bottom) {
  const p=new Path2D();
  p.moveTo(...point(-r,0));
  seam(p,point,-r,0,bottom-6);
  p.quadraticCurveTo(...point(-r*.42,bottom-3.7),...point(0,bottom));
  p.quadraticCurveTo(...point(r*.42,bottom-3.7),...point(r,bottom-6));
  seam(p,point,r,bottom-6,0);
  p.closePath();
  return p;
}

function paint(g,p,tone,edge,w) {
  g.fillStyle=tone;g.fill(p);
  g.lineWidth=w;g.strokeStyle=edge;g.stroke(p);
}

// All stitches use cloth coordinates, including the gold veins. The
// pointed bud and paired leaves echo the fanlight and the door panels.
function embroidery(g,at) {
  const stalk=new Path2D();
  stalk.moveTo(...at(0,38.8));
  stalk.bezierCurveTo(...at(-2,35),...at(2,26),...at(0,19));
  g.strokeStyle='#a77b3d';g.lineWidth=1.09;g.stroke(stalk);
  for(const [u,v,s] of [[-.47,35.6,-1],[.1,32.3,1],[.58,28.8,-1]]) {
    const leaf=new Path2D();
    leaf.moveTo(...at(u,v));
    leaf.quadraticCurveTo(...at(u+1*s,v-4),...at(5*s,v-5.3));
    leaf.quadraticCurveTo(...at(4.41*s,v-1.1),...at(u,v));
    paint(g,leaf,'#25745e','#9f793b',.63);
    outline(g,[at(u,v),at(s*3.48,v-3.15)],'#aece7c',.58,false);
  }
  const seal=new Path2D();
  seal.moveTo(...at(0,7.3));
  for(const s of [1,-1]) {
    const top=s>0?7.3:22.4,base=s>0?22.4:7.3;
    seal.bezierCurveTo(...at(9.64*s,top),...at(9.64*s,base),...at(0,base));
  }
  paint(g,seal,'#103e38','#9d642d',1.35);
  g.strokeStyle=light;g.lineWidth=.54;g.stroke(seal);
  for(const s of [-1,1]) {
    const petal=new Path2D();
    petal.moveTo(...at(0,19.7));
    petal.quadraticCurveTo(...at(3*s,19.8),...at(5.83*s,14.16));
    petal.quadraticCurveTo(...at(2*s,15),...at(0,19.7));
    paint(g,petal,'#279174',light,.64);
  }
  const bud=new Path2D();
  bud.moveTo(...at(0,18.77));
  bud.quadraticCurveTo(...at(-4.1,16.68),...at(0,9.8));
  bud.quadraticCurveTo(...at(4.1,16.68),...at(0,18.77));
  paint(g,bud,'#70ecb3',light,.85);
  outline(g,[at(0,16.93),at(0,13.64)],light,.64,false);
  for(const v of [5.44,38.24,42.65]) diamond(g,...at(0,v),1.01,1.53,v===42.65?light:gold);
}

// Long, uneven pleats shade the thread as well as the ivory field.
function silk(g,at) {
  const cloth=shape(at,9.83,length);
  g.save();
  g.translate(2.19,2.15);
  g.fillStyle='#08191790';g.fill(cloth);g.restore();
  paint(g,cloth,jade,ink,1.07);
  g.strokeStyle=gold;g.lineWidth=.66;g.stroke(shape(at,9.18,length-1));
  const [dx]=at(0,length);
  const linen=shade(g,-9,22,9,22-dx*.375,[
    '#73532e','#c9ad73','#f8eec4','#fff5ce','#cab483','#eddcae',
    '#ffedc1','#ead6a0','#b89a65','#ffe9b3','#886638'
  ]);
  paint(g,shape(at,7.73,length-5),linen,'#fdd991',.75);
  embroidery(g,at);
  g.save();
  g.clip(cloth);
  for(const [u,w,c] of [[-8.9,3.95,'#49291943'],[-5,2.61,'#fffdde3b'],[-1.86,2.09,'#75532324'],
    [1.05,2.82,'#ffffea30'],[5.1,3.46,'#49281943'],[8,1.24,'#fafab746']]) {
    const fold=new Path2D();
    fold.moveTo(...at(u,0));
    seam(fold,at,u,0,length);
    fold.bezierCurveTo(...at(u+w,32),...at(u+w*1.38,12),...at(u+w*.56,0));
    g.fillStyle=c;g.fill(fold);
  }
  g.fillStyle=shade(g,0,0,0,11,['#2a1c0ada','#63502a40','#be974200']);
  g.fillRect(-11,0,22,11);
  g.restore();
}

export function drawHerbBanners(g,time,reduced,bounds) {
  for(const anchor of herbBanners) {
    const {x,y}=anchor;
    if(bounds && (x+19<bounds.x || x-19>bounds.x+bounds.width ||
      y+61<bounds.y || y-9>bounds.y+bounds.height)) continue;
    const {point,angle}=silkSurface(anchor,time,reduced);
    g.save();
    g.translate(x,y);
    // The player can already be seen through the faded wall behind the silk.
    g.globalAlpha*=g.globalAlpha;
    g.lineJoin='round';
    silk(g,point);
    hanger(g,0,0);
    g.translate(...point(0,length));
    g.rotate(angle);
    pendant(g,0,0);
    g.restore();
  }
}
