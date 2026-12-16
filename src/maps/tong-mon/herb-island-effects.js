import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {drawCliffWater} from './cliff-waterfall.js';
import {diamond,outline,TAU,wash} from './inlay-art.js';
import {herbCliffLip} from './herb-island-cliff.js';
import {herbSprings,springSection} from './valley-layout.js';

const ink='#273f37',light='#cce4b4',gold='#e4c878';
const phase=value=>value-Math.floor(value);

// The roots sit in moss, inside a two-course retaining wall. Only the
// near half exposes the wall below its cap when viewed from above.
export function drawOrchardPlinth(g,x,y,rx,ry,seed) {
  const random=randomFrom(seed);
  const point=(angle,r,z=0)=>[x+Math.cos(angle)*(rx+r),y+Math.sin(angle)*(ry+r*.52)-z];
  const segment=(i,n,r,z)=>[0,.5,1].map(t=>point((i+t)*TAU/n,r,z));
  const slab=(i,n,outer,top,inner,bottom,tone)=>{
    polygon(g,tone,[...segment(i,n,outer,top),...segment(i,n,inner,bottom).reverse()]);
  };
  wash(g,x+3,y+7,rx+45,ry+24,'#152e27ee');
  ellipse(g,'#1d3830',x,y+4,rx+4,ry+2);
  ellipse(g,'#385839',x,y-4,rx,ry);
  for(let i=0;i<48;i++) {
    const a=i*TAU/48,d=random()*14+12;
    const [u,v]=point(a,-d,3);
    ellipse(g,i%3?'#56703c':'#738341',u,v,7+random()*6,3);
    for(let k=0;k<5;k++) pixel(g,u+random()*13-6,v+random()*5-3,1+random()*3,1,
      ['#d7ab58','#a4af5b','#86663b','#f1ca72'][k%4]);
  }
  const colors=['#4b6855','#5c765e','#3a5c53','#54725e'];
  for(let i=0;i<32;i++) {
    const front=i<16;
    if(front) {
      slab(i,32,2,-2,2,-4,'#809373');
      slab(i,32,0,6,0,-2,colors[i%4]);
      outline(g,segment(i,32,0,4),'#203d34',2,false);
      outline(g,[point(i*TAU/32,0,5),point(i*TAU/32,0,-3)],'#314636',1,false);
      if(i%2===0) diamond(g,...point((i+.5)*TAU/32,0,1),2.5,1.8,gold);
    }
    slab(i,32,2,6,-10,6,i%3===0?'#a8ae7c':'#839876');
    outline(g,[point(i*TAU/32,2,6),point(i*TAU/32,-10,6)],ink,1,false);
    outline(g,segment(i,32,2,6),front?'#f2d88c':'#afb580',1.3,false);
    outline(g,segment(i,32,-9,6),'#315a40',1.8,false);
    if(i%4===1) diamond(g,...point((i+.5)*TAU/32,-4,6),3.3,2,light);
  }
  for(let i=0;i<100;i++) {
    const a=random()*TAU,d=random()*28+5;
    const [u,v]=point(a,d,-4);
    if(v>y+45) continue;
    const side=i%2?1:-1;
    polygon(g,i%3?'#bc913daf':'#ffdb74ca',[[u-2,v],[u+1,v-1],[u+side*4,v+1],[u,v+1]]);
  }
}

export function herbCascades(land) {
  return herbSprings.flatMap(([x,width,length,drop,drift])=>{
    const y=herbCliffLip(land,x);
    if(!y || land.nearBridge(x,y)) return [];
    const edge=Array.from({length:width+1},(_,i)=>{
      const u=x+i-width/2;
      return [u,herbCliffLip(land,u)??y];
    });
    const mouth=edge.map(([u,v],i)=>[u,v+drop+Math.sin(i*.69)*1.1]);
    // The limestone spur divides only the main spring. Wind separates
    // its two curtains and carries the thinner one away sooner.
    const fork=Math.round(width*.63);
    const spans=width>30?[[0,fork-2,1,drift-8],[fork+3,width,.73,drift+6]]:[[0,width,1,drift]];
    const branches=spans.map(([first,last,reach,wind])=>{
      const crest=mouth.slice(first,last+1);
      const mid=(crest[0][0]+crest.at(-1)[0])*.5;
      const [upstream]=springSection(x,width,mid,y,.32);
      return {crest,bank:edge.slice(first,last+1),mid,launch:(mid-upstream)*1.65,
        end:y+length*reach,drift:wind};
    });
    return [{x,y,width,length,edge,mouth,branches,drift}];
  });
}

function springRipples(g,{edge,x,width},time) {
  const alpha=g.globalAlpha;
  for(let i=2;i<width-1;i+=2) {
    const [u,v]=edge[i];
    const t=phase(time*(1.2+.28*Math.cos(i))+i*.613+x*.17);
    const a=.82*(1-t*(.42+.58*t));
    const [bx,by]=springSection(x,width,u,v,a);
    g.globalAlpha=alpha*Math.sin(t*Math.PI)*.76;
    g.fillStyle=i%6?'#8ce8cb':'#e6fff2';
    g.fillRect(bx-1.15,by,2.3,1);
    g.fillRect(bx,by-1-t,.88,1+t);
  }
  g.globalAlpha=alpha;
}

export function drawHerbCascades(g,falls,bounds,time,reduced) {
  const {x:left,y:top,width:w,height:h}=bounds;
  for(const fall of falls) {
    const {x,y,length}=fall;
    if(x+78<left || x-78>left+w || y+length+20<top || y-42>top+h) continue;
    if(!reduced) springRipples(g,fall,time);
    drawCliffWater(g,fall,time,reduced,bounds);
  }
}
