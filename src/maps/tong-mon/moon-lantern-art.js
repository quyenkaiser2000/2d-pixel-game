import {canvas,clamp,ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {beveled,diamond,outline,TAU,wash} from './inlay-art.js';

export const moonLanternHeight=60;

const stone=['#1b2d46','#435e80','#7691ae','#dce9ed'];
const foot=['#111f38','#354b6e','#809ab1','#c1d3e3'];
const bronze=['#483340','#a26e45','#dfac65','#ffecb8'];
const roof=['#142443','#2b436a','#446287','#95b8c8'];
const depthScale=.57,heightScale=.82;

function ring([rx,ry,z]) {
  return beveled(0,0,rx,ry,Math.min(rx,ry)*.58).map(([x,depth])=>[x,depth*depthScale-z*heightScale]);
}

function course(ctx,lower,upper,[shade,face,top,edge]) {
  const a=ring(lower),b=ring(upper);
  for(const i of [2,3,4,5,6]) polygon(ctx,i===4?face:i>4?top:shade,
    [a[i],a[i+1],b[i+1],b[i]]);
  polygon(ctx,top,b);
  outline(ctx,b.slice(2,8),edge,.8,false);
  outline(ctx,a.slice(3,7),shade,.8,false);
}

const windowTop=[9.3,7.8,44],windowBottom=[8.2,7,27];

function pane(ctx,a,b,i,color,inset=0) {
  const insetEdge=([x,y],[end,base],n)=>[x+(end-x)*n,y+(base-y)*n];
  const t0=insetEdge(a[i],a[i+1],inset),t1=insetEdge(a[i+1],a[i],inset);
  const b0=insetEdge(b[i],b[i+1],inset),b1=insetEdge(b[i+1],b[i],inset);
  polygon(ctx,color,[t0,t1,b1,b0]);
}

function tiles(ctx,lower,upper) {
  const a=ring(lower),b=ring(upper);
  for(const i of [3,4,5]) {
    const count=i===4?7:3;
    for(let j=1;j<count;j++) {
      const t=j/count;
      outline(ctx,[[a[i][0]+(a[i+1][0]-a[i][0])*t,a[i][1]+(a[i+1][1]-a[i][1])*t],
        [b[i][0]+(b[i+1][0]-b[i][0])*t,b[i][1]+(b[i+1][1]-b[i][1])*t]],'#293f577f',.63,false);
    }
  }
}

function housing(ctx) {
  const a=ring(windowTop),b=ring(windowBottom);
  polygon(ctx,'#4a464d',a);
  for(const [i,color] of [[2,'#374668'],[3,'#25426a'],[4,'#173557'],[5,'#304c72'],[6,'#465b75']]) {
    pane(ctx,a,b,i,color);
    outline(ctx,[a[i],b[i]],'#554149',1.45,false);
  }
  outline(ctx,[a[7],b[7]],'#645052',1.12,false);
  outline(ctx,a.slice(2,8),'#f0cf8e',1,false);
  outline(ctx,b.slice(2,8),'#674c43',1.2,false);
}

function lanternRoof(ctx) {
  const lip=[12.5,9.7,44],eave=[13.8,10.5,46],waist=[8.0,7.1,50],peak=[3.4,2.9,55];
  course(ctx,lip,eave,bronze);
  course(ctx,eave,waist,roof);
  tiles(ctx,eave,waist);
  course(ctx,waist,peak,roof);
  tiles(ctx,waist,peak);
  const corners=ring(eave);
  outline(ctx,corners.slice(2,8),'#b59a73',1.1,false);
  for(const [side,i] of [[1,3],[-1,6]]) {
    const [x,y]=corners[i];
    const curl=[[x-side*3,y],[x,y-.2],[x+side*2.2,y-1.5],[x+side*3,y-3.6]];
    outline(ctx,curl,'#192443',2.3,false);
    outline(ctx,curl,'#f4cb8b',1.15,false);
  }
  course(ctx,[3.8,3.3,54],[2.9,2.4,57],bronze);
  // A miniature version of the moon crest on the pavilion ridge.
  ctx.beginPath();
  ctx.moveTo(-4.4,-52.5);
  ctx.bezierCurveTo(-6,-43.5,6,-43.5,4.4,-52.5);
  ctx.bezierCurveTo(3,-47,-3,-47,-4.4,-52.5);
  ctx.strokeStyle='#1a2645';ctx.lineWidth=1.7;ctx.stroke();
  ctx.fillStyle='#f7d292';ctx.fill();
  ellipse(ctx,'#5089ae',0,-51.7,2.45,2.55);
  ellipse(ctx,'#b9f7ff',-.2,-52,1.95,2.1);
  diamond(ctx,-.45,-52.5,.7,1.3,'#ffffff');
}

let post,light;

function buildPost() {
  const image=canvas(40*3,68*3),ctx=image.getContext('2d');
  ctx.setTransform(3,0,0,3,60,174);
  ctx.lineJoin='round';
  ellipse(ctx,'#253d5659',3.5,2.5,13,5);
  course(ctx,[11,8,0],[11,8,3.5],foot);
  course(ctx,[10.8,7.8,3.5],[8,5.6,6],stone);
  course(ctx,[8,5.6,6],[7.8,5.6,8],bronze);
  course(ctx,[6,4.4,7],[4.7,3.6,26],stone);
  outline(ctx,[[-3,-4.4],[-2.7,-17.8]],'#ccd8cb',1,false);
  outline(ctx,[[2.8,-5.3],[2.6,-16.6]],'#49677c',1,false);
  diamond(ctx,0,-12,3.65,6.7,'#182d4d');
  diamond(ctx,0,-12,2.65,4.6,'#eed49b');
  diamond(ctx,0,-12,1.68,3.4,'#5097ba');
  diamond(ctx,-.35,-12.5,.8,2.1,'#aff2fe');
  course(ctx,[5.5,4.6,23],[9.2,7.4,25],stone);
  course(ctx,[9.2,7.4,25],windowBottom,bronze);
  housing(ctx);
  lanternRoof(ctx);
  return image;
}

function buildWindowLight() {
  const image=canvas(64*2,74*2),ctx=image.getContext('2d');
  ctx.setTransform(2,0,0,2,64,124);
  const a=ring(windowTop).map(([x,y])=>[x,y+1.7]);
  const b=ring(windowBottom).map(([x,y])=>[x,y-1.2]);
  pane(ctx,a,b,3,'#3482b9',.16);
  pane(ctx,a,b,4,'#3585b6',.08);
  pane(ctx,a,b,5,'#4cadd4',.16);
  const y=(a[4][1]+b[4][1])*.5;
  diamond(ctx,0,y,3.6,5.9,'#173669');
  diamond(ctx,0,y,2.75,4.4,'#fffdec');
  wash(ctx,0,y,29,27,'#44a5ff52');
  wash(ctx,0,y,14,16,'#dbffff61');
  diamond(ctx,0,y,1.55,3.8,'#ffffff');
  diamond(ctx,0,y,3.2,.8,'#f0fffb');
  wash(ctx,0,-52,10,10,'#b8f8ff93');
  return image;
}

export function drawMoonLanternGroundLight(ctx,{x,y}) {
  wash(ctx,x,y+2,34,16,'#539dd699');
  wash(ctx,x-1,y+1,21,9,'#a8edff66');
}

export function drawMoonLantern(ctx,{x,y},time,reduced,hero) {
  post??=buildPost();
  light??=buildWindowLight();
  const phase=time%8*TAU/8+x*.061+y*.035;
  const glow=reduced ? .9 : .9+.07*Math.sin(phase)+.03*Math.sin(phase*3);
  ctx.save();
  if(hero) {
    const cover=clamp((23-Math.abs(hero.x-x))/12,0,1)*clamp((y-hero.y)/8,0,1)*
      clamp((moonLanternHeight-y+hero.y)/16,0,1);
    ctx.globalAlpha*=1-cover*.72;
  }
  ctx.imageSmoothingEnabled=ctx.getTransform().a<3;
  ctx.drawImage(post,x-20,y-58,40,68);
  if(graphics.light) ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=graphics.light?glow:.82;
  ctx.drawImage(light,x-32,y-62,64,74);
  ctx.restore();
}
