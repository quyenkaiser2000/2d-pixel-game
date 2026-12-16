import {ellipse} from '../../engine/pixels.js';
import {breezeAt} from '../../effects/mountain-air.js';
import {arc,TAU,wash} from './inlay-art.js';
import {herbHall,herbLanterns} from './herb-hall-layout.js';
import {smallSprite} from './static-sprite.js';

const ink='#231d20',gold='#e2a654',light='#fff1b0',pivot=29;

function bronze(g,r) {
  const p=g.createLinearGradient(-r,0,r,0);
  ['#633521','#da8536','#ffe296','#b47531','#754127','#d69b46','#502824']
    .forEach((tone,i)=>p.addColorStop(i/6,tone));
  return p;
}

function stroke(g,path,tone,w) {
  g.strokeStyle=tone;g.lineWidth=w;
  g.stroke(path);
}

// The eye stays fixed in the beam. Its lower link moves with the cord.
const eye=smallSprite(10,5,4,g=>{
  ellipse(g,ink,0,-1.45,3.62,2.13);
  ellipse(g,bronze(g,3),0,-1.72,3.11,1.55);
  ellipse(g,'#144841',0,-1.34,2.08,.77);
  arc(g,0,.12,1.36,1.89,0,TAU,ink,1.61);
  arc(g,0,.12,1.36,1.89,0,TAU,gold,.81);
  arc(g,0,.12,1.36,1.89,1.73,3.8,light,.51);
});

// Each leaf of silk curves around a different radius of the gourd.
// Leave the centre free of ribs so its light reads at normal camera zoom.
function chamber(g,y,w,h) {
  g.save();
  g.translate(0,y);
  g.scale(w,h);
  const paper=g.createRadialGradient(-.16,-.05,.04,0,0,1.05);
  for(const [t,c] of [[0,'#ffffed'],[.36,'#fff7b5'],[.61,'#ffca5a'],
    [.82,'#ed7625'],[.94,'#ad421a'],[1,'#6e2a1a']]) paper.addColorStop(t,c);
  ellipse(g,paper,0,0,1,1);
  g.clip();
  for(const side of [-1,1]) {
    g.save();g.scale(side,1);
    const rib=new Path2D('M.12 -1 C.73 -.64 .66 .58 .21 1');
    stroke(g,rib,'#a2341677',.087);
    const outer=new Path2D('M.36 -1 C1.03 -.5 1.04 .5 .41 .98');
    stroke(g,outer,'#702313',.153);
    stroke(g,outer,side<0?'#ffe795':'#d68b39',.072);
    g.restore();
  }
  const shade=g.createLinearGradient(0,-1,0,.92);
  shade.addColorStop(0,'#712618c9');shade.addColorStop(.28,'#9c331000');
  shade.addColorStop(.75,'#ffb52a00');shade.addColorStop(1,'#a82b0b99');
  g.fillStyle=shade;g.fillRect(-1,-1,2,2);
  g.restore();
  arc(g,0,y,w,h,0,TAU,'#4a241a',.82);
}

function band(g,y,r,h) {
  ellipse(g,ink,0,y+h,r+.4,1.6);
  const brass=bronze(g,r);
  ellipse(g,brass,0,y+h,r,1.16);
  g.fillStyle=brass;g.fillRect(-r,y,r*2,h);
  ellipse(g,'#10493f',0,y,r,1.24);
  arc(g,0,y,r,1.24,.05,3.1,gold,.67);
  arc(g,0,y,r,1.24,1.57,2.8,light,.51);
}

const lantern=smallSprite(20,2,34,g=>{
  g.lineJoin='round';g.lineCap='round';
  const cord=new Path2D('M0 1 V6');
  stroke(g,cord,ink,2.1);stroke(g,cord,gold,1);
  arc(g,0,2.85,.76,1.78,0,TAU,'#69381f',1.52);
  arc(g,0,2.85,.76,1.78,0,TAU,light,.67);
  chamber(g,10.48,5.2,4.97);
  chamber(g,21.19,7.64,7.53);
  band(g,14,4.03,.87);
  band(g,27.56,4.29,1.2);
  // Scalloped enamel shade, with the back slope foreshortened.
  const cap=new Path2D('M-6.2 6.6 Q-2 6 -1.36 4 H1.36 Q2 6 6.2 6.6 Q1 10 -6.2 6.6Z');
  const enamel=g.createLinearGradient(-6,5,6,6);
  for(const [p,c] of [[0,'#18403c'],[.35,'#83b990'],[.56,'#326a54'],[1,'#0b2b31']])
    enamel.addColorStop(p,c);
  g.fillStyle=enamel;g.fill(cap);
  stroke(g,cap,ink,1.85);stroke(g,cap,gold,.81);
  for(const s of [-1,1]) {
    const rib=new Path2D();rib.moveTo(.7*s,4);rib.quadraticCurveTo(.9*s,6,3.2*s,7.51);
    stroke(g,rib,'#ffe2a1',.6);
  }
  ellipse(g,'#59321a',0,4,1.85,.94);
  ellipse(g,light,-.14,3.66,1.32,.55);
  // Embroidered leaf silhouetted against the lower light.
  const sprout=new Path2D('M0 24 Q-4.1 23 -3.14 20.03 Q-.35 20.63 0 24 Q-.62 19.23 3 18.1 Q3.46 21.6 0 24Z');
  g.fillStyle='#d47120c2';g.fill(sprout);
  stroke(g,new Path2D('M0 25.25 Q-.33 22 .9 21'),'#cd691d',.52);
});

const pendant=smallSprite(10,2,15,g=>{
  const braid=new Path2D('M0 0 V6');
  stroke(g,braid,ink,1.69);stroke(g,braid,gold,.77);
  ellipse(g,ink,0,3.7,2.04,2.37);
  ellipse(g,'#dfaa53',0,3.5,1.73,1.97);
  ellipse(g,'#1a8a71',0,3.47,1.2,1.52);
  ellipse(g,'#adffca',-.42,3,.57,.82);
  const fringe=new Path2D('M-.68 6 Q-1.36 11 -2.2 12 L0 13.5 L2.19 12 Q1 10 .68 6Z');
  g.fillStyle='#176055';g.fill(fringe);stroke(g,fringe,'#172d2b',.73);
  stroke(g,new Path2D('M-.4 6.8 L-.91 12.12 M.46 7 L.97 11.71'),'#76d7a6',.51);
  ellipse(g,bronze(g,1.6),0,6.63,1.61,.93);
});

// A delayed response to the same wind that moves the trees. The smaller
// lamps have a shorter period, and the free silk lags behind its brass ring.
export function lanternSwing(x,y,size,time,reduced) {
  if(reduced) return {angle:0,tassel:0};
  const gust=breezeAt(x,y,time-.25);
  const phase=time*2.31/Math.sqrt(size)-x*.028-y*.006;
  const angle=(.046+.027*gust)*Math.sin(phase)-.061*gust+.011*Math.sin(phase*1.57);
  const tassel=.092*Math.sin(phase-.87)-angle*.57-.086*breezeAt(x,y,time-.04)
    +.029*Math.sin(phase*2.28-.9);
  return {angle,tassel};
}

const bounce=smallSprite(58,32,32,g=>{
  wash(g,0,0,28,31,'#ff932998');
  wash(g,0,-2,13,19,'#ffbb4a91');
});
const ember=smallSprite(24,17,14,g=>{
  wash(g,0,-10,7,6,'#ffd37c89');
  wash(g,0,0,12,12,'#ff9a3a9e');
  wash(g,0,-1,5,6,'#fff6b864');
});
const dust=smallSprite(7,4,4,g=>{
  wash(g,0,0,3.4,3.8,'#ffb6498f');
  ellipse(g,'#fff6b7',0,0,.45,.65);
});

export function drawHerbLanterns(ctx,time,reduced,bounds,lit=true,particles=0) {
  for(const {at:[dx,y],size} of herbLanterns) {
    const x=herbHall.x+dx;
    if(bounds && (x+33<bounds.x || x-33>bounds.x+bounds.width ||
      y+55<bounds.y || y-16>bounds.y+bounds.height)) continue;
    const {angle,tassel}=lanternSwing(x,y,size,time,reduced);
    const glow=reduced ? .81 : .81+.10*Math.sin(time*1.67+dx*.22)+.035*Math.cos(time*3.7+x*.23);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    // The fading facade has already covered the player once.
    ctx.globalAlpha*=ctx.globalAlpha;
    const alpha=ctx.globalAlpha;
    if(lit) {
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=alpha*glow;
      bounce(ctx,-20*Math.sin(angle),19*Math.cos(angle));
      ctx.restore();
    }
    eye(ctx,0,0);
    ctx.rotate(angle);
    lantern(ctx,0,0);
    ctx.save();
    ctx.translate(0,pivot);
    ctx.rotate(tassel);
    pendant(ctx,0,0);
    ctx.restore();
    if(lit) {
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=alpha*glow*.7;
      ember(ctx,0,21);
      if(!reduced) for(let i=0;i<Math.round(3*particles/100);i++) {
        const t=(time*(.38+i*.037)+i*.36+x*.19)%1;
        ctx.globalAlpha=alpha*.77*Math.sin(Math.PI*t);
        dust(ctx,(i%2?1:-1)*(7+4*t)+1.9*Math.sin(t*5+i),26-19*t);
      }
    }
    ctx.restore();
  }
}
