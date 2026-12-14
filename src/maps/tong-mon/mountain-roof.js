import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {etch,jewel,mirrored,scroll} from './seal-stone-art.js';

const ink='#10192b',gold='#e0ab60',glint='#fff0ae',jade='#86ffe1';
const line=(g,points,color,width)=>outline(g,points,color,width,false);

function bronze(g,points,w) {
  line(g,points,ink,w+2);
  line(g,points,'#855039',w);
  line(g,points.map(([x,y])=>[x,y-w*.24]),gold,w*.45);
  line(g,points.map(([x,y])=>[x,y-w*.35]),glint,.55);
}

// A horned dragon in profile. The lower jaw continues the sweep of the eave.
function dragon(g,x,y,scale) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  const neck=[[-33,14],[-21,8],[-13,1],[-18,0],[-9,-4],[-15,-11],[-5,-8],
    [-11,-18],[-2,-12],[2,-7],[7,-6],[10,-3],[16,-4],[18,-1],[15,3],[7,2],
    [3,6],[12,5],[8,9],[0,9],[-9,12],[-20,14]];
  polygon(g,'#925638',neck);
  outline(g,neck,ink,1.8);
  polygon(g,'#153441',[[-26,12],[-12,6],[-4,-3],[0,1],[-7,8],[-16,12]]);
  line(g,neck.slice(0,12),gold,1.45);
  line(g,neck.slice(11,17),glint,1.5);
  line(g,neck.slice(17),gold,1.5);
  polygon(g,gold,[[-5,-6],[3,-5],[10,-1],[15,-2],[14,1],[7,0],[3,3],[0,-1]]);
  etch(g,[[-20,11],[-11,7],[-6,2],[-10,1]]);
  scroll(g,-9,9,.73);
  line(g,[[-2,-3],[4,-1],[7,-2]],ink,2.7);
  diamond(g,3,-1,2.3,1.4,jade);
  pixel(g,14,-2,2,1,ink);
  line(g,[[11,1],[15,5],[14,10],[10,13],[7,13],[6,11],[8,10]],gold,1);
  g.restore();
}

export function glazedRoof(g,{half,span,crown,depth,lift,cols,dragonScale=0,seed=half,skylight}) {
  const random=randomFrom(seed);
  const rows=5;
  const point=(u,v)=>[u*(span+(half-span)*v),crown+depth*v**.78-(3+lift*v)*u**6];
  const edge=v=>Array.from({length:cols+1},(_,i)=>point(2*i/cols-1,v));
  const rim=edge(1),ridge=edge(0);
  const lip=rim.map(([x,y])=>[x*.95,y+7]);
  polygon(g,'#371e2a',[...rim,...lip.toReversed()]);
  bronze(g,lip,2.6);
  for(const [x,y] of lip) {
    pixel(g,x-2,y-5,4,4,'#8f4232');
    pixel(g,x-1,y-4,2,1,'#ffbc6f');
  }
  polygon(g,ink,[...ridge,...rim.toReversed()]);
  const glaze=['#112339','#193749','#20515a','#28736e','#4f9881'];
  for(let i=0;i<cols;i++) {
    const u=2*i/cols-1,du=2/cols;
    const shade=random()>.65?1:0;
    const rib=[];
    for(let j=0;j<rows;j++) {
      const v=j/rows,b=(j+1)/rows;
      const tile=[point(u,v),point(u+du,v),point(u+du,b),point(u,b)];
      rib.push(tile[0]);
      polygon(g,glaze[[1,2,2,1,0][j]+shade],tile);
      line(g,tile.slice(2),ink,1);
      const sheen=[point(u+du*.26,v+.02),point(u+du*.26,b-.02)];
      line(g,sheen,glaze[j===1 || j===2?4:3],1.4);
      if(random()>.36) line(g,[point(u+du*.15,b-.03),point(u+du*.58,b-.03)],'#80cfad',.65);
    }
    rib.push(point(u,1));
    line(g,rib,ink,2.2);
    line(g,rib.map(([x,y])=>[x-.65,y]),'#5f9f91',.92);
    const [x,y]=point(u+du*.5,1);
    ellipse(g,ink,x,y+1,3,2.6);
    arc(g,x,y+1,2.1,1.7,2.7,6.4,'#76ba9f',1);
    diamond(g,x,y+1,1.15,1,i%3?gold:jade);
  }
  if(skylight) polygon(g,skylight,[...edge(.08),...edge(.97).reverse()]);
  bronze(g,ridge,5);
  mirrored(g,()=>{
    const hip=Array.from({length:13},(_,i)=>point(1,i/12));
    bronze(g,hip,4);
    const [x,y]=hip.at(-1);
    // Two gilded ribs divide the roof into a front and two side planes.
    const seam=Array.from({length:13},(_,i)=>point(.76-i*.009,i/12));
    bronze(g,seam,2.8);
    jewel(g,...seam.at(-1),2.5,3.2,jade);
    scroll(g,span-6,crown-1,.95);
    if(dragonScale) dragon(g,x-6,y,dragonScale);
    else scroll(g,x-7,y+1,.8);
  });
}

function gallery(g) {
  polygon(g,'#251d2d',[[-64,-128],[-57,-154],[57,-154],[64,-128]]);
  const silk=g.createLinearGradient(0,-147,0,-130);
  silk.addColorStop(0,'#763028');
  silk.addColorStop(.62,'#ffb95a');
  silk.addColorStop(1,'#ffed9b');
  mirrored(g,()=>{
    for(const x of [14,28,42]) {
      pixel(g,x,-145,11,13,silk);
      outline(g,[[x,-138],[x+5.5,-144],[x+11,-138],[x+5.5,-132]],'#76322a',1.2);
      pixel(g,x-2,-146,1,14,'#c07844');
      diamond(g,x+5.5,-138,1.5,2,glint);
    }
    bronze(g,[[8,-132],[54,-132],[62,-136]],2.2);
    line(g,[[8,-129],[55,-129],[63,-131]],'#a25236',1.5);
    scroll(g,53,-133,.74);
  });
}

// Lotus wings frame the disc and echo the bronze petals on the landing.
export function lotusWings(g,y,size) {
  g.save();
  g.translate(0,y);
  g.scale(size,size);
  mirrored(g,()=>{
    for(const [dx,dy] of [[0,5],[-7,0]]) {
      g.save();
      g.translate(dx,dy);
      const feather=[[6,3],[19,-3],[30,-4],[43,-12],[36,-1],[27,4],[15,7],[7,7]];
      polygon(g,'#1a4550',feather);
      outline(g,feather,ink,3);
      outline(g,feather,gold,1.35);
      line(g,[[15,5],[26,1],[33,-3],[28,-2],[25,0]],'#73d7b3',1.5);
      g.restore();
    }
    scroll(g,12,8,1.03);
  });
  g.restore();
}

export const crestY=-191;

function crest(g) {
  g.save();
  g.translate(0,crestY);
  lotusWings(g,2,1.15);
  ellipse(g,ink,0,0,20,20);
  for(const [r,c,w] of [[19,gold,1.4],[15,'#ac7951',1],[12,jade,1.2]]) {
    arc(g,0,0,r,r,0,TAU,c,w);
  }
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    diamond(g,17,0,4,2.3,gold);
    diamond(g,17,0,2.6,1.3,i%2?glint:jade);
    for(const a of [-.22,.22]) {
      line(g,[[16*Math.cos(a),16*Math.sin(a)],[18*Math.cos(a),18*Math.sin(a)]],glint,.9);
    }
  }
  for(let i=0;i<2;i++) {
    g.rotate(Math.PI);
    g.beginPath();
    g.arc(0,0,10.5,0,Math.PI);
    g.arc(-5.25,0,5.25,Math.PI,0);
    g.arc(5.25,0,5.25,Math.PI,0,true);
    g.fillStyle=i?'#a6ffdc':'#12556a';
    g.fill();
    ellipse(g,i?'#0b354a':glint,-5.25,0,1.85,1.85);
  }
  jewel(g,0,-21,2.5,5,jade);
  jewel(g,0,21,3.7,7,jade);
  g.restore();
}

export function mountainRoof(g) {
  gallery(g);
  glazedRoof(g,{half:124,span:72,crown:-128,depth:36,lift:22,cols:38,dragonScale:1,seed:322});
  glazedRoof(g,{half:84,span:48,crown:-183,depth:31,lift:17,cols:26,dragonScale:.75,seed:473});
  lotusWings(g,-132,.78);
  jewel(g,0,-136,9,13,jade);
  diamond(g,0,-136,3,8,'#f3fff4');
  wash(g,0,-136,20,24,'#65ffcd57');
  crest(g);
}
