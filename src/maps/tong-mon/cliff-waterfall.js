import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {outline,wash} from './inlay-art.js';

const jade={
  shade:'#102f35',depth:'#136066',body:'#299b96',lit:'#58dec1',
  pearl:'#b0ffe2',foam:'#f4fff0',mist:'#a2e6d4',glow:'#67ffd8'
};
const silver={
  shade:'#14274a',depth:'#24528c',body:'#398fcc',lit:'#74d6fd',
  pearl:'#bbf2ff',foam:'#f3ffff',mist:'#b9defd',glow:'#70deff'
};
const phase=v=>v-Math.floor(v);
const pad=56,head=26;
const tone=fall=>fall.sword?silver:jade;

// Parameterize by travel time, not screen height. A fixed interval of
// water stretches as it accelerates. The far bank is the limit of the fall.
export const dropFraction=t=>t*(.16+.84*t);
// A change in pressure travels downstream with the parcel that left
// the lip at that instant. Keep the source pinned even in a gust.
function atX(p,t,time) {
  const release=time-t*p.flight;
  const wave=3.4*Math.sin(release*3.8+p.seed)+1.7*Math.sin(release*8.3+p.seed*.7);
  const eddy=2.1*Math.sin(release*12+p.x*.63);
  return p.x+t*(p.vx+t*p.ax+wave+eddy);
}
const atY=(p,t)=>p.y+p.h*dropFraction(t);
function jet(branch,fraction,scatter=0) {
  const {crest,mid,end,drift}=branch;
  const index=clamp(fraction,0,1)*(crest.length-1);
  const k=Math.min(crest.length-2,Math.floor(index));
  const x=crest[0][0]+fraction*(crest.length-1);
  const y=crest[k][1]+(crest[k+1][1]-crest[k][1])*(index-k);
  const dx=x-mid;
  const flight=Math.sqrt((end-y)/162);
  return {x,y,h:end-y,flight,seed:mid,vx:branch.launch*flight-dx*.88+scatter,ax:drift+dx*1.24};
}

// Stable phase offsets prevent either island from pulsing in unison.
// No sprite clock or shared frame reset at the end of the animation.
function motion(fall) {
  const rng=randomFrom(Math.floor(fall.x*217));
  const ribbons=[],spray=[],foam=[];
  for(const branch of fall.branches) {
    const span=branch.crest.length-1;
    const speed=Math.sqrt(162/(branch.end-branch.crest[0][1]));
    const count=Math.ceil(span*2.2);
    for(let i=0;i<count;i++) {
      const u=(i+rng())/count,wide=i%4===0;
      const p=jet(branch,u,rng()*8-4);
      ribbons.push({...p,offset:rng(),rate:(.78+rng()*.42)*speed,
        size:wide?1.8+rng()*1.7:.57+rng()*.84,tail:.032+rng()*(wide?.17:.119),
        color:i%7===0?'depth':wide?'lit':i%2?'foam':'pearl'});
    }
    for(let i=0;i<span*1.25;i++) {
      const side=i%2?1:-1;
      const u=clamp(.5+side*(.28+rng()*.23),0,1);
      const p=jet(branch,u);
      const long=i%2===0;
      spray.push({...p,offset:rng(),rate:long?.95+rng()*.7:1.55+rng()*1.3,
        spread:side*(long?7+rng()*12:3+rng()*9),lift:8+rng()*13,
        reach:long?p.h*(.36+rng()*.49):10+rng()*34});
    }
    for(let i=0;i<span;i+=1.4) {
      const p=jet(branch,i/span);
      foam.push({...p,r:rng()*1.35+.66,offset:rng(),rate:1.4+rng()*1.85});
    }
  }
  return {ribbons,spray,foam};
}

function stone(g,x,y,r,c,rng) {
  const edge=[[-1,.06],[-.65,-.48],[.07,-.64],[.68,-.44],[.93,.17],[.14,.52],[-.5,.41]]
    .map(([dx,dy])=>[x+(dx+rng()*.13)*r,y+dy*r]);
  const wall=edge.map(([u,v])=>[u-.1*r,v+r*(.59+rng()*.18)]);
  polygon(g,c.shade,[...wall.slice(4),wall[0],edge[0],...edge.slice(4).reverse()]);
  polygon(g,'#4d6660',[edge[5],edge[6],wall[6],wall[5]]);
  polygon(g,'#758a78',edge);
  polygon(g,'#536d61',[edge[3],edge[4],edge[5],[x,y-r*.3]]);
  outline(g,edge.slice(0,4),'#b4c9a1',1,false);
  for(let j=0;j<r;j++) pixel(g,x+(rng()-.55)*r,y-rng()*r*.53,1+rng()*2,1,j%3?'#85a35d':'#bbd783');
}

function spillway(g,fall,c,rng) {
  const {edge,mouth,x,y,width}=fall;
  const apron=[...edge.map(([u,v])=>[u,v-1]),...mouth.toReversed()];
  polygon(g,c.depth,apron);
  for(const i of [0,width]) outline(g,[edge[i],mouth[i]],c.shade,2,false);
  for(const {bank,crest} of fall.branches) {
    const top=bank.map(([u,v])=>[u,v-1.5]);
    const roll=g.createLinearGradient(x,y-3,x,y+5);
    roll.addColorStop(0,c.body);
    roll.addColorStop(1,c.lit);
    polygon(g,roll,[...top,...crest.toReversed()]);
    for(let i=0;i<crest.length-1;i+=2) {
      const [u,v]=top[i],j=Math.min(i+2,crest.length-1);
      polygon(g,i%3?c.lit+'84':c.pearl+'70',[[u,v],crest[j],crest[i]]);
      pixel(g,u,v+1,rng()*3+1,1,c.pearl+'c7');
    }
  }
  if(fall.sword) {
    // Low silver cheek stones flank the open end of the cut channel.
    for(const side of [-1,1]) {
      const corner=[[7,-6],[10,-7],[14,-1],[13,4],[9,6],[7,3]].map(([u,v])=>[x+u*side,y+v]);
      const foot=corner.map(([u,v])=>[u,v+5]);
      polygon(g,'#132842',foot);
      polygon(g,'#42618c',[corner[3],corner[4],foot[4],foot[3]]);
      polygon(g,'#597b9f',corner);
      outline(g,corner,'#273e62',1.1);
      outline(g,corner.slice(0,4),'#abc6d3',.95,false);
      outline(g,[[x+side*9,y-4],[x+side*11,y],[x+side*10,y+2]],'#dac184',1,false);
    }
  } else {
    for(const side of [-1,1]) {
      const [u,v]=side===-1?edge[0]:edge.at(-1);
      stone(g,u+side*3.6,v-2,4.5+rng()*2,c,rng);
      stone(g,u+side*1.2,v+3,2.5+rng()*1.6,c,rng);
    }
    if(fall.branches.length>1) {
      const [u,v]=edge[Math.round(width*.63)];
      stone(g,u,v+1,5.3,c,rng);
      stone(g,u+1.7,v+4,3,c,rng);
    }
  }
}

// Cache only the rocks, crest and illumination. Store the sheet as
// translucent strips whose borders follow the moving water.
function bake(fall) {
  const {x,y,width,length}=fall;
  const c=tone(fall),rng=randomFrom(Math.floor(x*119));
  const image=canvas(pad*4,(length+head+6)*2),g=image.getContext('2d');
  g.scale(2,2);
  g.translate(pad-x,head-y);
  g.lineJoin='round';
  wash(g,x+4,y+length*.25,width*1.18,length*.53,c.shade+'ce');
  wash(g,x+2,y+15,width*.9,12,c.shade+'9d');
  spillway(g,fall,c,rng);
  fall.strips=[];
  for(const branch of fall.branches) {
    const {crest,end,mid}=branch,top=crest[0][1];
    const paint=(u,v,offset,stops)=>{
      const a=jet(branch,u,offset),b=jet(branch,v,offset);
      const grad=g.createLinearGradient(0,top,0,end);
      for(const [pos,col] of stops) grad.addColorStop(pos,col);
      fall.strips.push({a,b,grad});
    };
    paint(-.08,1.08,1.5,[[0,c.shade+'c4'],[.25,c.depth+'ae'],[.8,c.body+'00']]);
    paint(0,1,0,[[0,c.pearl],[.06,c.lit+'ee'],[.16,c.body+'cf'],[.45,c.body+'84'],[.93,c.lit+'00']]);
    for(let i=0;i<crest.length-1;i+=1.5) {
      const u=i/(crest.length-1),v=u+(1.1+rng()*1.8)/(crest.length-1);
      const col=i%6===0?c.depth:rng()<.45?c.lit:c.pearl;
      paint(u,v,(rng()-.5)*8,[[0,c.foam+'c8'],[.08,col+'9a'],[.26,col+'66'],[.48+rng()*.43,col+'00']]);
    }
    for(const side of [0,1]) {
      const w=1/crest.length;
      paint(side-w*.5,side+w*.54,side?2:-2,[[0,c.foam+'fb'],[.17,c.pearl+'cd'],[.59,c.lit+'00']]);
    }
    wash(g,mid,top+7,crest.length*1.33,16,c.glow+'64');
    wash(g,mid,top+2,crest.length*.94,7,c.pearl+'97');
    outline(g,crest,c.lit,4,false);
    for(let i=0;i<crest.length;i++) {
      const [u,v]=crest[i];
      ellipse(g,c.pearl+'dc',u,v+rng()*1.8,.8+rng()*1.5,.8+rng()*1.9);
      if(i%3) pixel(g,u,v-1,1+rng()*2,1,c.foam);
    }
  }
  return image;
}

let fogJade,fogSilver;
function plume(c) {
  const tile=canvas(96,48),g=tile.getContext('2d');
  // Fade to the same tint at zero opacity so wisps stay translucent
  // where they cross a much brighter cloud bank.
  for(const [x,y,r,color] of [[46,24,42,c.mist],[59,23,25,c.pearl],[24,28,19,c.mist]]) {
    g.save();
    g.translate(x,y);
    g.scale(1,.43);
    const haze=g.createRadialGradient(0,0,0,0,0,r);
    haze.addColorStop(0,color+'93');
    haze.addColorStop(1,color+'00');
    g.fillStyle=haze;
    g.fillRect(-r,-r,r*2,r*2);
    g.restore();
  }
  return tile;
}

function mistTile(fall) {
  return fall.sword?(fogSilver??=plume(silver)):(fogJade??=plume(jade));
}

function drawMist(g,fall,time,alpha,top,bottom) {
  const tile=mistTile(fall);
  const {x,y,length,drift,width}=fall;
  for(let i=0;i<5;i++) {
    const t=phase(time*(.33+i*.026)+i*.2+x*.013);
    const u=x+drift+Math.sin(i*2.3)*width*.27+t*15-6;
    const v=y+length*(.74+Math.cos(i*3)*.103+.075*t);
    const r=10+width*.34+23*t;
    if(v-r*.5>bottom || v+r*.5<top) continue;
    g.globalAlpha=alpha*Math.sin(Math.PI*t)*.43;
    g.drawImage(tile,u-r,v-r*.5,2*r,r);
  }
}

// A tapered parcel follows the same trajectory as the sheet. Its head
// and tail are evaluated at different ages so it lengthens as it falls.
function flow(g,p,t,time) {
  const a=Math.max(0,t-p.tail),b=Math.max(0,t-p.tail*.36);
  const x=atX(p,b,time),y=atY(p,b),r=p.size*(.38+.27*t);
  const u=atX(p,t,time),v=atY(p,t);
  const wiggle=Math.sin(t*11+p.offset*33)*(.58+1.03*t);
  const k=atX(p,a,time),l=atY(p,a);
  g.beginPath();
  g.moveTo(k,l);
  g.quadraticCurveTo(x+wiggle-r*1.6,y,u-r*.5,v-r);
  g.quadraticCurveTo(u,v+r,u+r*.55,v-r);
  g.quadraticCurveTo(x+wiggle+r*1.34,y,k,l);
  g.fill();
  if(p.size>1.7) {
    g.fillRect(u-.4,v+1,.8,r*1.45);
    g.fillRect(u+wiggle,v+3+r,1,1.1);
  }
}

export function drawCliffWater(g,fall,time,reduced,bounds) {
  const c=tone(fall),alpha=g.globalAlpha;
  const {x,y,length}=fall;
  // The garden often shows only the lip of a long fall. Keep a two-unit
  // fringe for antialiasing and the camera's pixel-snapped translation.
  const top=bounds?bounds.y-2:-Infinity,bottom=bounds?bounds.y+bounds.height+2:Infinity;
  fall.imageStamp??=bake(fall);
  g.drawImage(fall.imageStamp,x-pad,y-head,pad*2,length+head+6);
  const clock=reduced?0:time;
  for(const {a,b,grad} of fall.strips) {
    if(Math.min(a.y-.6,b.y)>bottom || a.y+a.h<top) continue;
    // Both edges descend monotonically to the same end. Retain the
    // first sample outside the view so the visible polygons are unchanged.
    let last=13;
    while(last>1 && atY(a,(last-1)/13)>bottom && atY(b,(last-1)/13)>bottom) last--;
    g.beginPath();
    g.moveTo(a.x,a.y-.6);
    for(let i=1;i<=last;i++) g.lineTo(atX(a,i/13,clock),atY(a,i/13));
    for(let i=last;i>=0;i--) g.lineTo(atX(b,i/13,clock),atY(b,i/13));
    g.fillStyle=grad;
    g.fill();
  }
  if(reduced) return;
  const {ribbons,spray,foam}=fall.motion??=motion(fall);
  if(graphics.mist) drawMist(g,fall,time,alpha,top,bottom);
  const pulse=.86+.14*Math.sin(time*3.2+x);
  if(graphics.light) {
    g.globalAlpha=alpha*pulse*.8;
    const halo=mistTile(fall);
    for(const {mid,crest} of fall.branches) {
      const r=crest.length+5;
      const v=crest[Math.floor(crest.length/2)][1]-10;
      if(v<=bottom && v+23>=top) g.drawImage(halo,mid-r,v,2*r,23);
    }
  }
  for(const p of ribbons) {
    const t=phase(time*p.rate+p.offset);
    // Include the trailing control point and the droplets below the head.
    if(atY(p,Math.max(0,t-p.tail))-p.size>bottom || atY(p,t)+p.size+5<top) continue;
    g.globalAlpha=alpha*Math.min(1,t*14,(1-t)*3.25)*(1-.59*t*t)*(p.size>1.7?.60:.96);
    g.fillStyle=c[p.color];
    flow(g,p,t,time);
  }
  for(const p of foam) {
    if(p.y-2-2*p.r>bottom || p.y+8+4*p.r<top) continue;
    const t=phase(time*p.rate+p.offset);
    const r=p.r*(1-.76*t);
    g.globalAlpha=alpha*Math.sin(t*Math.PI)*.88;
    const u=p.x+Math.sin(p.offset*27)*t*2,v=p.y-2+t*(4+p.r*4);
    ellipse(g,c.foam,u,v,r,r*(.7+t));
    if(p.r>1.5) g.fillRect(u-.5,v+3,1,1+t*2);
    if(p.r>1.25) {
      const age=phase(t+p.offset);
      g.globalAlpha=alpha*Math.sin(Math.PI*age)*.76;
      g.fillRect(p.x-.7,p.y-3+age*4,1.4,1);
    }
  }
  g.fillStyle=c.foam;
  for(let i=0;i<spray.length;i++) {
    if(i%4>=graphics.particles/25) continue;
    const p=spray[i],t=phase(time*p.rate+p.offset);
    const u=p.x+p.spread*t,v=p.y+t*((p.reach+p.lift)*t-p.lift);
    const r=i%5?.87:1.35;
    const h=r+t*t*p.reach*.042;
    if(v-2>bottom || v+Math.max(h,3.5)<top) continue;
    g.globalAlpha=alpha*Math.sin(t*Math.PI)*(1-.4*t);
    g.fillRect(u-r/2,v,r,h);
    if(i%6===0 && graphics.light) {
      const glint=Math.max(0,1-Math.abs(t-.37)*7);
      if(glint>0) {
        g.globalAlpha*=glint;
        g.fillRect(u-2.5,v,5,.75);
        g.fillRect(u-.33,v-2,.66,5.5);
      }
    }
  }
  if(graphics.mist) drawMist(g,fall,time+1.83,alpha*.56,top,bottom);
  g.globalAlpha=alpha;
}
