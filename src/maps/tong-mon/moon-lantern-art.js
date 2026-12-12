import {canvas,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beveled,diamond,outline,TAU,wash} from './inlay-art.js';

export const moonLanternHeight=55;

const stone=['#344f67','#5b778b','#849ea9','#bacac5'];
const foot=['#374d65','#687c85','#889da1','#c1cabb'];
const bronze=['#453c47','#866b58','#ad8a62','#e2c38c'];
const roof=['#263f5b','#45627d','#688a9b','#b6bd9d'];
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

const windowTop=[9.3,7.8,42],windowBottom=[8.2,7,29];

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
  for(const [i,color] of [[2,'#77634e'],[3,'#a28152'],[4,'#d8a960'],[5,'#c6995e'],[6,'#8d7357']]) {
    pane(ctx,a,b,i,color);
    outline(ctx,[a[i],b[i]],'#554149',1.45,false);
  }
  outline(ctx,[a[7],b[7]],'#645052',1.12,false);
  outline(ctx,a.slice(2,8),'#f0cf8e',1,false);
  outline(ctx,b.slice(2,8),'#674c43',1.2,false);
}

function lanternRoof(ctx) {
  const lip=[12.5,9.7,43.8],eave=[13.8,10.5,46],waist=[8.0,7.1,50],peak=[3.4,2.9,55];
  course(ctx,lip,eave,bronze);
  course(ctx,eave,waist,roof);
  tiles(ctx,eave,waist);
  course(ctx,waist,peak,['#2e4966','#4e6983','#86a5ab','#b9c6b7']);
  tiles(ctx,waist,peak);
  const corners=ring(eave);
  outline(ctx,corners.slice(2,8),'#b59a73',1.1,false);
  for(const [side,i] of [[1,3],[-1,6]]) {
    const [x,y]=corners[i];
    outline(ctx,[[x-side*2,y],[x+side*.2,y-.5],[x+side*1.55,y-2.5]],'#dec79b',1.15,false);
  }
  course(ctx,[3.8,3.3,54],[2.9,2.4,57],bronze);
  diamond(ctx,0,-48.9,2.35,3.5,'#d8c18d');
  pixel(ctx,-.6,-50.3,1.25,2,'#f3e8b2');
}

let post,light;

function buildPost() {
  const image=canvas(37,64),ctx=image.getContext('2d');
  ctx.translate(18,54);
  ellipse(ctx,'#253d5659',3.5,2.5,13,5);
  course(ctx,[11,8,0],[11,8,3.5],foot);
  course(ctx,[10.8,7.8,3.5],[8,5.6,7],stone);
  course(ctx,[6,4.4,7],[4.7,3.6,26],stone);
  outline(ctx,[[-3,-4.4],[-2.7,-17.8]],'#ccd8cb',1,false);
  outline(ctx,[[2.8,-5.3],[2.6,-16.6]],'#49677c',1,false);
  diamond(ctx,.1,-12,2.1,3.9,'#536f83');
  diamond(ctx,.1,-12,1.08,2.25,'#b9bd9c');
  course(ctx,[5.5,4.6,24],[8.9,7.4,28],stone);
  course(ctx,[8.9,7.4,28],windowBottom,bronze);
  housing(ctx);
  lanternRoof(ctx);
  return image;
}

function buildWindowLight() {
  const image=canvas(37,38),ctx=image.getContext('2d');
  ctx.translate(18,47);
  const a=ring(windowTop).map(([x,y])=>[x,y+1.7]);
  const b=ring(windowBottom).map(([x,y])=>[x,y-1.2]);
  pane(ctx,a,b,3,'#edc888',.22);
  pane(ctx,a,b,4,'#ffe5a6',.12);
  pane(ctx,a,b,5,'#ffdf9e',.22);
  const y=(a[4][1]+b[4][1])*.5;
  diamond(ctx,0,y,2.5,3.4,'#fff8d4');
  return image;
}

export function drawMoonLanternGroundLight(ctx,{x,y}) {
  wash(ctx,x,y+2,24,11,'#f9d59c68');
  wash(ctx,x-1,y+1,13,7,'#fff2c455');
}

export function drawMoonLantern(ctx,{x,y},time,reduced) {
  post??=buildPost();
  light??=buildWindowLight();
  const phase=time%8*TAU/8+x*.061+y*.035;
  const glow=reduced?.83:.83+.11*Math.sin(phase)+.045*Math.sin(phase*3);
  ctx.drawImage(post,x-18,y-54);
  ctx.save();
  ctx.globalAlpha*=glow;
  ctx.drawImage(light,x-18,y-47);
  ctx.restore();
}
