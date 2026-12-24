import {getArtifact,maxArtifactLevel} from '../characters/artifact-catalog.js';
import {drawBellCast,loadBellArt} from './bell-fx.js';
import {drawSunMoon,loadSunMoonArt} from './sun-moon-fx.js';
import {drawThunderSeal,loadThunderSealArt} from './thunder-seal-fx.js';

const {sin,cos,PI}=Math;
const turn=PI*2;
const gold='#ffcb6b', pearl='#fff6ca', white='#fffff2';
const span=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
const out=t=>1-(1-t)**3;

function paint(g,color,width=0,opacity=1) {
  const a=g.globalAlpha;
  g.globalAlpha=a*opacity;
  if (width) {g.lineWidth=width; g.strokeStyle=color; g.stroke();}
  else {g.fillStyle=color; g.fill();}
  g.globalAlpha=a;
}

function path(g,points) {
  g.beginPath();
  g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
}

function glow(g,x,y,r,color,opacity) {
  const light=g.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);
  light.addColorStop(1,color+'00');
  const a=g.globalAlpha;
  g.globalAlpha*=opacity;
  g.fillStyle=light;
  g.fillRect(x-r,y-r,r*2,r*2);
  g.globalAlpha=a;
}

function spark(g,x,y,r,color) {
  path(g,[x-r,y,x-.2*r,y-.2*r,x,y-r*1.5,x+.2*r,y-.2*r,
    x+r,y,x+.2*r,y+.2*r,x,y+r*1.5,x-.2*r,y+.2*r]);
  paint(g,color);
  g.fillStyle=white;
  g.fillRect(Math.round(x),Math.round(y),1,1);
}

function ring(g,x,y,r,h,color,width,opacity=1,angle=0) {
  g.beginPath();
  g.ellipse(x,y,r,h,angle,0,turn);
  paint(g,color,width,opacity);
}

// A pair of ripples sweep out from the impact. Keep their centres transparent
// so the actor's stance and the ground under them remain readable.
function seal(g,t,r,color,light,level,reduced) {
  const radius=r*(.28+.72*out(span(t,0,.69)));
  const wave=span(t,.25,1.32);
  const ripple=radius*(.55+.74*out(wave));
  if (!reduced) ring(g,0,0,ripple,ripple*.34,light,1.6,1-wave);
  ring(g,0,0,radius,radius*.34,color,3,.44);
  ring(g,0,0,radius,radius*.34,light,1.05);
  ring(g,0,0,radius*.82,radius*.275,color,1,.85);
  const count=level>=3?12:8;
  for(let i=0;i<count;i++) {
    const a=i*turn/count+t*.85;
    const x=cos(a)*radius*.91, y=sin(a)*radius*.305;
    path(g,[x-3,y,x,y-1.8,x+3,y,x,y+1.8]);
    paint(g,i%2?light:gold);
  }
}

function sparks(g,t,r,h,color,level,reduced) {
  const n=reduced?4:8+level*3;
  for(let i=0;i<n;i++) {
    const a=2.4*i+t, rise=(i*.732+t*(.53+.05*(i%5)))%1;
    const x=r*cos(a)*(.44+rise*.62), y=-h*rise+sin(a)*r*.3;
    const size=sin(PI*rise);
    if (i%4===0) spark(g,x,y,3.5*size,color);
    else {
      g.fillStyle=i%3?color:white;
      g.fillRect(Math.round(x),Math.round(y),1+size*.5,1+2*size);
    }
  }
}

function lotus(g,t,{color,light,level,reduced}) {
  const bloom=out(span(t,.12,.82));
  seal(g,t,38,color,light,level,reduced);
  glow(g,0,0,41,color,.47);
  for(let side=-1;side<=1;side+=2) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<5;i++) {
      g.save();
      g.translate(7+i*.85,-4+i*3);
      g.rotate(.14+bloom*(.18+i*.36));
      const l=(.12+.88*bloom)*(33-i*.65);
      g.beginPath();
      g.moveTo(0,0);
      g.bezierCurveTo(-10,-l*.34,-3,-l*.68,0,-l);
      g.bezierCurveTo(6,-l*.62,12,-l*.36,0,0);
      paint(g,'#00675c',0,.78);
      paint(g,light,1.35);
      g.quadraticCurveTo(4,-l*.54,0,-l);
      paint(g,color,0,.72);
      path(g,[0,-l,2,-l*.48,0,0,-3,-l*.35]);
      paint(g,light,0,.74);
      g.restore();
    }
    g.beginPath();
    g.moveTo(15,5);
    g.bezierCurveTo(49,-19,12,-24,29,-53*bloom);
    paint(g,color,3,.38);
    paint(g,light,1);
    spark(g,29,-53*bloom,3,pearl);
    g.restore();
  }
  g.beginPath();
  g.moveTo(-20,8);
  g.quadraticCurveTo(-9,14,0,6);
  g.quadraticCurveTo(9,14,20,8);
  paint(g,light,1.25);
  if (level>=3) spark(g,0,8,6,pearl);
  for(let i=0;i<3;i++) {
    const p=(i/3+t*.63)%1;
    const x=Math.round((i===1?-1:1)*(15+sin(p*turn+i)*4)), y=Math.round(-14-46*p);
    g.fillStyle='#90ffbf';
    g.fillRect(x-3,y-1,7,2);
    g.fillRect(x-1,y-3,2,7);
  }
  sparks(g,t,36,62,light,level,reduced);
}

function dragonHead(g) {
  // Raised antlers, a streaming mane, an open jaw and a pair of silk whiskers.
  path(g,[-10,3,-21,-5,-13,-5,-24,-18,-8,-10,-13,-21,0,-12,4,-7,
    10,-5,11,-2,19,-3,21,1,18,5,5,3,10,7,17,6,13,10,4,10,-3,6,-12,12]);
  paint(g,'#b62119');
  g.closePath();
  paint(g,'#ff9328',2.4);
  path(g,[-17,-13,-4,-6,-8,-14,5,-6,1,-2,-6,0]);
  paint(g,gold);
  path(g,[-18,-21,-14,-15,-3,-10,-9,-18,-4,-16,-6,-22,0,-10,3,-7]);
  paint(g,pearl,1.6);
  path(g,[-1,-6,6,-3,4,-1,-1,-3]);
  paint(g,white);
  path(g,[12,-2,18,-2,19,0,10,1]);
  paint(g,lightFire);
  path(g,[12,3,15,3,13,6]);
  paint(g,white);
  path(g,[-2,4,-15,9,-4,1,4,3,12,8,6,8]);
  paint(g,'#ff952b');
  for(const i of [-1,1]) {
    g.beginPath();
    g.moveTo(15,1);
    g.bezierCurveTo(29,6*i,9,20*i,-7,16*i);
    paint(g,pearl,1);
  }
}
const lightFire='#fff79d';

function dragon(g,t,{color,light,level,reduced,sx,sy}) {
  const forward=sx>0?-1:1;
  const progress=span(t,.04,1.3);
  const lift=out(span(t,.1,.44));
  const theta=1.36*sin((progress-.415)*PI*1.36);
  seal(g,t,46,color,light,level,reduced);
  g.save();
  g.scale(forward,1);
  // The breath flows from the owner's shoulder into a helix at the victim.
  function coil(u) {
    const a=theta-u*6.5, join=span(t-u*.25,.04,.39);
    const x=sin(a)*(38+14*u), y=-80+u*78-9*cos(a)+6*sin(a*.8)+14*sin(u*PI)+18*u**5-17*span(t,.76,1.32);
    return [(1-join)*(sx*forward+10)+join*x,(1-join)*(sy-28)+join*y-24*sin(join*PI)];
  }
  const body=[], fins=[];
  const steps=48;
  for(let i=0;i<=steps;i++) {
    const u=i/steps;
    const [x,y]=coil(u), [nx,ny]=coil(u+.01);
    const tangent=Math.atan2(ny-y,nx-x);
    const width=(1-u)**.85;
    body.push(x,y);
    fins.push([-sin(tangent)*width,cos(tangent)*width]);
    if(i%2 && !reduced) {
      const f=sin(i*2-t*17)*6;
      path(g,[x-5*width,y,x+f-6*width,y-13*width,x+f*1.3-3,y-(23+f)*width,x+4*width,y-9*width,x+5*width,y]);
      paint(g,'#ff711b',0,.9);
      path(g,[x-3*width,y,x+f-2,y-14*width,x+2*width,y]);
      paint(g,'#ffe376');
    }
  }
  for(const [size,c,a] of [[11,'#ff3923',.36],[7,'#ed4715',.96],[4.5,'#ff9820',1],[1.6,lightFire,1]]) {
    g.beginPath();
    for(const side of [1,-1]) {
      for(let i=0;i<=steps;i++) {
        const j=side===1?i:steps-i;
        const [dx,dy]=fins[j];
        g.lineTo(body[2*j]+dx*size*side,body[2*j+1]+dy*size*side);
      }
    }
    paint(g,c,0,a);
  }
  g.translate(body[0],body[1]);
  g.rotate(Math.atan2(body[1]-body[5],body[0]-body[4])*lift);
  glow(g,0,0,36,color,.72);
  g.scale(.35+.65*lift,.35+.65*lift);
  dragonHead(g);
  g.restore();
  sparks(g,t,52,80,light,level,reduced);
}

function mirror(g,t,{color,light,level,reduced}) {
  const growth=out(span(t,.05,.66));
  seal(g,t,54,color,light,level,reduced);
  g.save();
  g.translate(0,-73-6*growth);
  g.scale(growth,growth);
  glow(g,0,0,44,color,.78);
  ring(g,0,0,18,18,'#1749a4',0,.73);
  ring(g,0,0,19,19,'#c8faff',1.4);
  g.rotate(t*.92);
  for(let i=0;i<6;i++) {
    g.rotate(turn/6);
    path(g,[0,-12,-6,-20,0,-30,6,-20,0,-12]);
    paint(g,'#3a8ccd');
    paint(g,light,1.1);
    path(g,[0,-13,0,-30,5,-20]);
    paint(g,light,0,.8);
    path(g,[0,0,0,-21,-4,-15,0,-11,4,-15]);
    paint(g,white,1.2);
    path(g,[-4,-8,0,-5,4,-8]);
    paint(g,light,1.4);
  }
  spark(g,0,0,6,white);
  g.restore();
  for (const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    for(let i=0;i<4;i++) {
      const grow=out(span(t,.18+i*.065,.59+i*.07));
      const x=16+i*5, y=i*3-7;
      g.save();
      g.translate(x,y);
      g.rotate(.1+i*.3);
      g.scale(1,grow*(1-.7*span(t,1,1.58)));
      const h=[36,56,47,24][i];
      path(g,[-7,-h*.63,0,-h,6,-h*.72,4,-2,-5,1,-7,-h*.63]);
      paint(g,'#224b99',0,.8);
      paint(g,light,1.3);
      path(g,[-7,-h*.63,0,-h,0,-5,-4,-22]);
      paint(g,'#57daff');
      path(g,[0,-h,6,-h*.72,0,-h*.48,-7,-h*.63]);
      paint(g,white,0,.8);
      path(g,[4,-h*.64,4,-8,-4,1]);
      paint(g,color);
      if (level>=3) spark(g,1,-h,4,white);
      g.restore();
    }
    g.restore();
  }
  sparks(g,t,61,98,light,level,reduced);
}

const spells=new Map([
  ['thanh-lien',lotus], ['huyen-chung',drawBellCast], ['xich-ho-lo',dragon],
  ['bang-kinh',mirror], ['loi-an',drawThunderSeal], ['nhat-nguyet',drawSunMoon]
]);
// Món vẽ bằng hình: tải trước khi mang, và tách phần nằm trên đất để vẽ dưới chân mọi người.
const loaders=new Map([['huyen-chung',loadBellArt],['loi-an',loadThunderSealArt],['nhat-nguyet',loadSunMoonArt]]);
const grounded=new Set(['loi-an','nhat-nguyet']);
export const loadArtifactArt=id=>loaders.get(id)?.();

// All coordinates are projected foot positions. No timers or random samples: a late network frame can start directly in the current pose.
export function drawArtifactSkill(ctx,{id,level=1,x,y,tx=x,ty=y,age,alone},reduced=false,layer) {
  const draw=spells.get(id);
  if (!draw || layer==='ground' && !grounded.has(id) || !(age>=0 && age<1.6) || ![x,y,tx,ty].every(Number.isFinite)) return;
  const rank=Number.isInteger(level) ? Math.max(1,Math.min(maxArtifactLevel,level)) : 1;
  const scale=.80+.04*rank;
  const self=draw===lotus || draw===drawBellCast;
  ctx.save();
  ctx.translate(self?x:tx,self?y:ty);
  ctx.scale(scale,scale);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.globalAlpha*=span(age,0,.13)*(1-span(age,1.02,1.6))*(reduced ? .72:1);
  const {color,light}=getArtifact(id);
  draw(ctx,reduced ? .68:age,{level:rank,color,light,reduced,alone,layer,sx:(x-tx)/scale,sy:(y-ty)/scale});
  ctx.restore();
}
