import {smallSprite} from './tong-mon/static-sprite.js';
import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {arc,beveled,cloudMark,diamond,outline,path,TAU} from './tong-mon/inlay-art.js';
import {drawArrivalCourt} from './snow-arrival-court.js';
import {arrivalCourt,insideCourt,onArrivalSteps} from './snow-arrival-layout.js';
import {landmarks,snowPass} from './snow-expansion.js';

const ink='#253849',gold='#c99e62',pearl='#ffe4a6',jade='#86e5dc';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const courts=[
  arrivalCourt,
  {x:snowPass.x,y:snowPass.y+45,w:84,h:93,cut:22,r:35,offset:21,pass:true},
  ...landmarks.map(o=>({
    x:o.x,y:o.y+o.ry*.65,w:o.rx+18,h:o.ry+12,cut:11
  }))
];

// A single footprint for the inset paving, the deposited snow and sword trails.
export function onPaving(x,y) {
  for(const c of courts) {
    if(insideCourt(c,x,y)) return true;
  }
  return onArrivalSteps(x,y);
}

function ashlar(g,x,y,w,h,rand) {
  const face=beveled(x,y,w-.48,h-.49,.5+rand()*1.2);
  polygon(g,['#70899a','#8199a4','#798c9e','#79899d','#83959f'][Math.floor(rand()*5)],face);
  line(g,[face[6],face[7],face[0],face[1]],'#c8deeb',.8);
  line(g,face.slice(2,6),'#435364',1.15);
  const u=x-w+2+rand()*(w-2);
  line(g,[[u,y+2],[u+3,y+1.2],[u+6,y+1.2],[u+w*.7,y-1]],'#bed8e057',.8);
  for(let i=0;i<4;i++) pixel(g,x-w+2+rand()*(w*2-6),y+rand()*h-h*.6,rand()*3+1,1,i%2?'#2736533c':'#d5ede956');
  if(rand()<.22) {
    const a=rand()*w+x-w*.6;
    line(g,[[a,y-h],[a-1,y-h+2],[a+2,y-1],[a+1,y+1]],'#35455fbd',.76);
  }
}

// The snowflake is carved into slate. Each arm is split down its ridge so
// the lit facet faces the same direction as the chamfers on the paving.
function compass(g,x,y,r) {
  g.save();g.translate(x,y);g.scale(r/50,r/50*.60);
  for(const [d,c] of [[54,ink],[52,gold],[51,'#354d5a'],[46,'#172d40'],[43,'#435968'],[41,'#253e50']]) ellipse(g,c,0,0,d,d);
  for(let i=0;i<36;i++) {
    const a=i*TAU/36;
    arc(g,0,0,49,49,a,a+.153,i%3?'#68818a':'#99b0b0',4);
    if(i%3===0) {
      const x=49*Math.cos(a),y=49*Math.sin(a);
      diamond(g,x,y,4.2,4.3,ink);
      diamond(g,x,y,3.2,3.1,gold);
      diamond(g,x,y,1.3,1.6,pearl);
    }
  }
  for(let i=0;i<6;i++) {
    g.rotate(Math.PI/3);
    const p=[[0,-41],[7,-25],[2,-12],[0,-8],[-2,-12],[-7,-25]];
    polygon(g,'#327c84',p);
    polygon(g,'#87c6c4',[[0,-41],[0,-9],[-7,-25]]);
    outline(g,p,pearl,1.2);
    diamond(g,0,-24,2.4,9,'#204858');
    for(const s of [-1,1]) line(g,[[s*2,-12],[s*12,-24],[s*12,-32]],'#a6c7be',1.5);
    diamond(g,17,-30,2.3,3.3,gold);
  }
  for(const [d,c] of [[13,ink],[12,gold],[10,'#235462'],[7,'#113545']]) ellipse(g,c,0,0,d,d);
  diamond(g,0,0,5,7,jade);
  diamond(g,0,-1,2,4,'#eaffef');
  g.restore();
}

// A north-south strip of glazed stone remains visible through the open arch.
function threshold(g,h) {
  const start=-h+1,end=-7;
  for(const [w,c] of [[23,ink],[21,gold],[20,'#265462'],[16,'#476e79']]) {
    g.fillStyle=c;g.fillRect(-w,start,2*w,end-start);
  }
  for(let v=start;v<end-9;v+=10) {
    line(g,[[-20,v],[20,v]],'#1a384c',1.1);
    line(g,[[-19,v+.88],[19,v+.88]],'#98bac15c',.83);
  }
  for(const s of [-1,1]) {
    line(g,[[s*16,start],[s*16,end]],'#d1bd88',.82);
    for(const v of [-72,-31]) {
      diamond(g,s*18,v,2,4,pearl);
      diamond(g,s*18,v,1.2,2.8,ink);
      line(g,[[0,v-2],[s*9,v+2],[s*5,v+4],[0,v+2]],'#adcfc4',1.15);
    }
  }
  for(const [r,c] of [[16,ink],[14,gold],[12,'#234357'],[9,'#4e918c'],[6,pearl],[4,jade]]) {
    diamond(g,0,-51,r,r*.65,c);
  }
}

function court(g,{w,h,cut,r,offset=0,pass},rand) {
  g.save();g.lineJoin='round';
  const frame=(n,dy=0)=>beveled(0,dy,w-n,h-n,cut-n*.56);
  for(const [n,dy,c] of [[-4,3,'#4664886e'],[-2,2,'#334a60'],[-1,1,'#4b647b'],[0,0,ink]]) polygon(g,c,frame(n,dy));
  g.save();
  path(g,frame(1));g.clip();
  for(let j=0;j<h/5+1;j++) {
    for(let i=-w-22;i<w+22;i+=26) ashlar(g,i+13*(j%2),j*10+5-h,13,5,rand);
  }
  g.restore();
  outline(g,frame(0),'#d4e2df',1.4);
  if(r) {
    for(const [n,c,l] of [[6,ink,7],[6,'#376276',4.5],[4,gold,1],[8,'#d1b887',.92]]) outline(g,frame(n),c,l);
    const v=offset;
    for(const s of [-1,1]) {
      const u=(w-7)*s;
      for(const [l,c] of [[9,ink],[7,gold],[5,'#224356'],[3,jade]]) diamond(g,u,v,l,l*.81,c);
      for(const k of [-1,1]) {
        const a=k*(h-6),b=s*(w-cut-7);
        diamond(g,b,a,7,5,ink);diamond(g,b,a,5,3,gold);diamond(g,b,a,2,1.8,pearl);
        line(g,[[b,a],[b-s*14,a],[b-s*20,a]],pearl,.85);
      }
      const p=s*(w+r)*.5;
      cloudMark(g,p,v+1,8,'#344e5d');
      cloudMark(g,p,v,7.7,'#e6c889');
    }
    if(pass) threshold(g,h);
    compass(g,0,v,r);
  }
  // Scattered caps collect along the rim and leave the middle walkable.
  for(let i=0;i<w*.35;i++) {
    const a=(rand()-.5)*2*(w-cut),b=(rand()>.5?1:-1)*(h+1-rand()*2);
    if(pass && b<0 && Math.abs(a)<23) continue;
    const size=rand()*7+2;
    ellipse(g,'#adc5d5',a,b+1,size,1+size*.24);
    ellipse(g,'#e3f1f6',a-1,b,size,1+size*.22);
    pixel(g,a-size*.7,b-1,size,1,'#fbfff9');
  }
  g.restore();
}

// Only the masonry needs this resolution. Keep the large terrain cache small.
const paving=courts.map(c=>c===arrivalCourt?drawArrivalCourt:smallSprite(2*c.w+22,c.h+10,c.h+12,
  g=>court(g,c,randomFrom(c.x*5179+c.y))));
export function paintCourts(g,view) {
  courts.forEach(({x,y,w,h},i)=>{
    const margin=courts[i]===arrivalCourt?62:20;
    if(view && (x+w+margin<view.x || x-w-margin>view.x+view.width ||
      y+h+margin<view.y || y-h-margin>view.y+view.height)) return;
    paving[i](g,x,y,!view);
  });
}
