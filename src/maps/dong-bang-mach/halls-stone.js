import {polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {etch,mirrored,scroll,stoneCourse,jewel} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

export const ink='#0c1b30',gold='#e3b671',pearl='#fff1c2',jade='#75eeff';
export const schist=['#304060','#4d6683','#1a2942','#5b7993','#9bcada'];
export const marble=['#617998','#89a5bd','#3f5373','#a4c0d2','#e6fcff'];
export const bronze=['#ab7040','#dbac62','#63453e','#dfb478','#ffefbb'];

export function tint(g,x,y,u,v,...colors) {
  const fill=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
  return fill;
}

export const line=(g,p,c,w)=>outline(g,p,c,w,false);
export const shape=(g,p,c,w=1.4)=>{polygon(g,c,p);outline(g,p,ink,w);};
export const course=(g,r,b,h,m,d=r*.88)=>stoneCourse(g,0,r,d,Math.min(r*.47,d*.65),b,h,m);
export const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
export function carve(w,h,b,paint,density=2) {
  return smallSprite(w,h,b,g=>{
    g.lineJoin='round';
    g.lineCap='round';
    paint(g);
  },{density});
}

export function plinth(g,r) {
  g.save();
  g.scale(r/48,r/48);
  course(g,48,0,6,schist);course(g,46,6,10,marble);course(g,43,10,25,schist);
  mirrored(g,()=>{
    etch(g,[[0,1],[9,5],[16,5],[21,1],[18,-2],[15,0]]);
    g.transform(1,-.5,0,1,23,1);
    line(g,[[1,0],[19,0]],gold,1);
    jewel(g,10,0,4,4,jade);
  });
  jewel(g,0,1,5.5,6.5,jade);
  course(g,45,25,29,bronze);
  course(g,48,29,35,marble);
  course(g,39,35,40,schist);
  g.restore();
}

// The two pyramids turn edge-on at different angles in the elevated camera.
export function prism(g,x,y,r,h,angle,amethyst=false) {
  const ring=Array.from({length:6},(_,i)=>{
    const t=angle+i*TAU/6;
    return [x+Math.cos(t)*r,y+Math.sin(t)*r*.48];
  });
  const top=[x,y-h],toe=[x,y+h];
  const palette=amethyst?['#392776','#7654ce','#eca6ff','#f9ebff']:['#0f537e','#1faed5','#8ffffc','#efffff'];
  const upper=[],lower=[];
  const alpha=g.globalAlpha;
  for(let i=0;i<6;i++) {
    const a=ring[i],b=ring[(i+1)%6];
    const span=(a[0]-b[0])*h;
    const tilt=(a[0]-x)*(b[1]-y)-(b[0]-x)*(a[1]-y);
    upper[i]=span+tilt>0;
    lower[i]=span-tilt>0;
    // Continuous directional light instead of swapping colours at the axis.
    const light=.5-.5*Math.cos(angle+(i+.5)*TAU/6);
    if(upper[i]){
      polygon(g,tint(g,a[0],y,x,y-h,palette[1],palette[0],palette[2]),[top,a,b]);
      g.globalAlpha=alpha*light*light*.68;
      polygon(g,palette[2],[top,a,b]);
      g.globalAlpha=alpha;
    }
    if(lower[i]){
      polygon(g,tint(g,x,y,x,y+h,palette[0],palette[2]),[toe,a,b]);
      g.globalAlpha=alpha*light*.56;
      polygon(g,palette[1],[toe,a,b]);
      g.globalAlpha=alpha;
    }
  }
  // Stroke coincident ribs together, without doubling the rim brightness.
  g.save();g.beginPath();
  for(let i=0;i<6;i++){
    const prev=(i+5)%6,a=ring[i];
    if(upper[i]||upper[prev]){g.moveTo(...top);g.lineTo(...a);}
    if(lower[i]||lower[prev]){g.moveTo(...toe);g.lineTo(...a);}
    if(upper[i]||lower[i]){g.moveTo(...a);g.lineTo(...ring[(i+1)%6]);}
  }
  g.lineCap='round';g.strokeStyle=palette[2];g.lineWidth=.85;g.stroke();g.restore();
  wash(g,x,y,r*1.4,h,palette[2]+'94');
  diamond(g,x,y,r*.19,h*.65,palette[3]);
}

export function star(g,x,y,r,tone) {
  g.save();g.translate(x,y);
  for(let i=0;i<6;i++) {
    g.rotate(TAU/6);
    line(g,[[-.14*r,-r*.77],[0,-r*.55],[r*.14,-r*.77]],tone,1.4);
    line(g,[[0,0],[0,-r]],tone,1.5);
    diamond(g,0,-r*.96,r*.052,r*.108,tone);
  }
  g.restore();
}

function crown(g,y) {
  g.save();g.translate(0,y);
  mirrored(g,()=>{
    shape(g,[[2,0],[24,-4],[35,-13],[41,-32],[24,-24],[7,-11]],schist[0]);
    etch(g,[[4,0],[24,-5],[34,-14],[41,-32],[23,-24],[7,-10]]);
    line(g,[[6,-6],[30,-16],[36,-26]],jade,2);
    scroll(g,30,-11,.67);
  });
  jewel(g,0,-23,13,28,jade);
  course(g,21,-5,0,bronze,8);
  g.restore();
}

// The cheek and crown shadows follow the same curve as the roof tiles.
// Small icicles are anchored to the lower lip instead of the rear ridge.
export function roofSurface(y,w,h,k){
  return (u,t)=>[w*u*(k+(1-k)*t*t),y-h*(1-t+(.24+.21*t)*u**6+.065*(1-u*u)**6)];
}

export function roof(g,y,w,h,k,finial=true) {
  const rand=randomFrom(w*83+h);
  const at=roofSurface(y,w,h,k);
  const row=t=>sample(60,i=>at(i*2-1,t));
  function trim(p,r) {
    line(g,p,ink,r+3);line(g,p,'#986348',r+1);line(g,p,gold,r*.7);
    line(g,p.map(([x,y])=>[x,y-r*.28]),pearl,r*.19);
  }
  mirrored(g,()=>{
    const wing=[at(.91,.04),[w*.68,y-h*.95],[w*.8,y-h*1.04],[w*.88,y-h*1.18],[w*.84,y-h*.64],at(.99,.99)];
    shape(g,wing,schist[0]);
    for(let i=0;i<7;i++) line(g,[[w*(.88-.008*i),y-h*(1.13-.073*i)],at(.99,i*.105+.26)],'#6e979d');
    trim(wing,2);scroll(g,w*.88-5,y-h*1.18+3,.67);
  });
  const eave=row(1),rise=row(0);
  shape(g,eave.concat(eave.map(([x,y])=>[x,y+12]).reverse()),'#17324c');
  const n=Math.ceil(w/6);
  for(let i=1-n;i<n;i++) {
    const [x,v]=at(i/n,1);
    g.fillStyle=i%3?'#765646':schist[3];g.fillRect(x-2,v+2,4,9);
    diamond(g,x,v+8,1.6,1.5,i%3?pearl:jade);
    if(rand()<.3) {
      const l=6+rand()*16;
      polygon(g,'#8fd8e8bf',[[x-2,v+12],[x+2,v+12],[x,v+12+l]]);
      line(g,[[x-1,v+12],[x,v+11+l]],'#f5ffffac');
    }
  }
  shape(g,rise.concat(eave.slice().reverse()),tint(g,0,y-h,0,y,ink,'#328ba2','#28667b','#1b425d'));
  for(let i=1-n;i<n;i++) {
    const hip=sample(12,t=>at(i/n,t));
    line(g,hip,'#111936a6',2.2);
    line(g,hip.map(([x,y])=>[x+.95,y]),'#b9f9ff88',1);
  }
  for(let j=1;j<h/9;j++) {
    const p=row(9*j/h);
    line(g,p,'#061c2bcf',1.8);line(g,p.map(([x,y])=>[x,y-1]),'#b8f4ffa0',.8);
  }
  // Broken cornices follow the tile courses, deeper in the lee of the ridge.
  for(let i=0;i<Math.ceil(w*.12);i++){
    const u=rand()*1.82-.92,span=Math.min(.96-u,(14+rand()*52)/w);
    const t=i%4?rand()**2*.55:.77,depth=(3+rand()*8)/h;
    const drift=sample(12,f=>at(u+f*span,t+Math.sin(f*Math.PI)**.6*depth*(.62+rand()*.55)));
    const cap=sample(12,f=>at(u+span*f,t-.016-rand()*.024));
    polygon(g,'#b9dbec',drift.concat(cap.reverse()));
    line(g,drift.map(([x,y])=>[x,y+1]),'#284564b3',1.35);
    line(g,drift.map(([x,y])=>[x,y-1]),'#ecfdff',1.7);
    if(span*w>25)line(g,sample(6,f=>at(u+span*(.14+f*.52),t+.025)),pearl+'94',1);
  }
  trim(eave,4);trim(rise,3);
  line(g,rise.map(([x,y])=>[x,y-3-rand()*1.7]),'#d3f3ff',3.5);
  mirrored(g,()=>{
    const hip=sample(20,t=>at(1,t));
    trim(hip,4);
    const [x,v]=at(1,1);
    scroll(g,x-8,v+3,1.31);
    jewel(g,x-8,v+2,3,5,jade);
    const [a,b]=at(1,0);
    scroll(g,a-6,b+2,.94);
  });
  if(finial){
    g.save();
    g.translate(0,y-h*1.065);
    const size=Math.min(1,w/142);
    g.scale(size,size);
    crown(g,0);
    g.restore();
  }
  g.save();g.translate(0,y);
  mirrored(g,()=>{
    shape(g,[[0,8],[21,4],[46,-11],[21,-8],[24,-16],[7,-8],[0,0]],schist[0]);
    etch(g,[[0,8],[21,4],[46,-11],[21,-8],[24,-16],[7,-8]]);
    line(g,[[9,2],[17,0],[25,-4]],jade);
  });
  jewel(g,0,-2,7,13,jade);
  g.restore();
}
