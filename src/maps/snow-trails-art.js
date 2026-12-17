import {paintCliffShadow} from './snow-cliff-foot.js';
import {dryCreekEdge,hotSpring,snowHeight,snowWidth} from './snow-expansion.js';
import {paintSnowRoads} from './snow-road-art.js';
import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {arc,contour,diamond,outline,TAU,wash} from './tong-mon/inlay-art.js';
import {springRadius} from './snow-valley.js';
import {drawMoonLotus} from './tong-mon/moon-lotus.js';
import {smallSprite} from './tong-mon/static-sprite.js';
import {bankStone} from './snow-ice.js';

const vents=[[-55,9],[43,-13],[19,28]];
const blooms=[[-104,-7,.94],[-90,-20,.58],[-114,6,.51],[84,9,.93],
  [106,1,.63],[73,20,.57],[-49,48,.87],[-32,54,.56]];

// Snow lotuses on the banks have pointed, frost-tipped foliage. Water
// lotuses in the warm pool below open on the floating pads of Nguyệt Đài.
function lotus(g,x,y,s,glow) {
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  ellipse(g,'#26485d79',1,1,8,2.6);
  for(const side of [-1,1]) {
    const f=(color,points)=>polygon(g,color,points.map(([u,v])=>[u*side,v]));
    f('#204f5d',[[0,1],[4,-3],[9,-2],[5,1]]);
    f('#58a293',[[1,0],[4,-3],[9,-2],[4,-1]]);
    f('#b7e9eb',[[3,-2],[6,-3.4],[9,-2]]);
    f('#526699',[[0,0],[2,-5],[6,-6],[5,-2],[3,0]]);
    f('#d9d9fd',[[0,-1],[3,-5],[6,-6],[4,-3]]);
    f('#f5faff',[[1,-1],[2,-6],[4,-7],[3,-2]]);
  }
  diamond(g,0,-4,1.85,5,'#fbfffd');
  diamond(g,0,-2,1.5,1.4,'#ffd06e');
  if(glow) wash(g,0,-4,11,10,'#fcdeff89');
  g.restore();
}

function warmPool(g) {
  const {x,y,rx,ry}=hotSpring,rand=randomFrom(846);
  // Invert the same polar distance as the walkable boundary.
  const edge=Array.from({length:192},(_,i)=>{
    const t=TAU*i/192,a=rx*Math.cos(t),b=ry*Math.sin(t);
    const q=springRadius(x+a,y+b);
    return [a/q,b/q];
  });
  g.save();
  g.translate(x,y);
  for(const [s,v,c] of [[1.09,3,'#56748f87'],[1.07,0,'#e5f4ff'],[1.037,1,'#7094a6'],[1.015,2,'#235065']]) {
    contour(g,edge.map(([a,b])=>[a*s,b*s+v]),true);
    g.fillStyle=c;
    g.fill();
  }
  g.save();
  contour(g,edge,true);
  g.clip();
  const grad=g.createLinearGradient(0,-ry,0,ry);
  for(const [u,c] of [[0,'#102b47'],[.32,'#0f5363'],[.62,'#157d83'],[1,'#5fc5b4']]) grad.addColorStop(u,c);
  g.fillStyle=grad;
  g.fillRect(-180,-94,360,188);
  wash(g,-11,-1,143,63,'#0a315189');
  // Paint the submerged shelf before its reflected tree canopy.
  for(let i=0;i<edge.length;i+=2) {
    const [a,b]=edge[i],k=.79+.2*rand();
    const u=a*k,v=b*k,r=2+rand()*8;
    const stone=[[u-r,v],[u-r*.46,v-r*.41],[u+r*.68,v-r*.3],[u+r,v],[u,v+r*.39]];
    polygon(g,'#0b2f4a63',stone.map(([x,y])=>[x+r*.22,y+r*.19]));
    polygon(g,'#0a34499c',stone);
    // Water reduces the contrast on the upper facet of submerged scree.
    const ridge=[u-r*.25,v-r*.07];
    polygon(g,'#55bcac51',[stone[0],stone[1],stone[2],ridge]);
    polygon(g,'#45a39b59',[stone[0],ridge,stone[4]]);
    if(r>5) {
      outline(g,[ridge,[u+r*.13,v+r*.07],[u+r*.23,v+r*.31]],'#071e3b7b',.72,false);
      pixel(g,u-r*.22,v+r*.11,r*.79,1,'#a2f6d854');
    }
    outline(g,stone.slice(0,3),'#9ce5d549',.9,false);
    if(i%4===0) pixel(g,u,v,1+rand()*7,1,'#c9ffe7ad');
  }
  for(const side of [-1,1]) {
    const u=side*124,v=side===1?-26:-32;
    wash(g,u,v,55,36,'#de7e9d6a');
    for(let i=0;i<147;i++) {
      const h=rand()*43;
      const a=u+side*(rand()-.5)*Math.sqrt(h*132)+Math.sin(h*1.3)*4;
      const b=v+h-11;
      pixel(g,a,b,2+rand()*11,rand()+.93,i%4?'#dfa1b954':'#ffcece79');
    }
  }
  for(let i=0;i<386;i++) {
    const u=rand()*340-170,v=rand()*172-86;
    pixel(g,u,v,rand()**2*15+1,1,i%2?'#b4eadd4f':'#0b314a57');
    if(i%12===0) {
      ellipse(g,'#713c657b',u+.6,v+.56,1.94,.91);
      diamond(g,u,v,2.17,.97,'#ffc7da');
    }
  }
  for(const [u,v] of vents) {
    wash(g,u,v,47,24,'#42fada9c');
    wash(g,u,v,15,8,'#cbffedbf');
    for(let k=0;k<5;k++) arc(g,u,v,6+6*k,2.3+2.3*k,k*1.9,k*1.9+1.66,'#afffe89c',.64);
    for(let k=0;k<17;k++) {
      const a=u+(rand()-.5)*14,b=v+(rand()-.5)*5,r=.51+rand()*1.12;
      ellipse(g,'#d8fffaba',a,b,r,r*.56);
    }
  }
  for(let i=0;i<blooms.length;i++) {
    const [u,v,s]=blooms[i];
    wash(g,u,v-2,26*s,17*s,'#e6afe296');
    drawMoonLotus(g,u,v,s,i%5);
  }
  g.restore();
  // Follow the actual warped shoreline, leaving breaks between groups
  // and overlapping low slivers of talus in front of the large stones.
  const rocks=[];
  for(let i=0;i<edge.length;i+=4+Math.floor(rand()*6)) {
    const [u,v]=edge[i],r=6+rand()*10;
    rocks.push([u,v,r]);
    for(let j=0;j<6;j++) {
      const [a,b]=edge[(i+Math.floor(rand()*7))%edge.length];
      const k=.986+rand()*.071;
      rocks.push([a*k,b*k,1.3+rand()**2*r*.65]);
    }
  }
  rocks.sort((a,b)=>a[1]-b[1]);
  for(const [u,v,r] of rocks) bankStone(g,u,v,r,rand,true);
  g.restore();
}

export function springFlow(g,t) {
  g.save();
  const alpha=g.globalAlpha;
  for(let i=0;i<15;i++) {
    const [x,y]=vents[i%3];
    const u=(t*(.32+(i%3)*.07)+i*.41)%1,r=3+u*(27+i%7);
    const a=t*.16+i*2.39;
    g.globalAlpha=alpha*Math.sin(u*Math.PI)*.69;
    arc(g,x,y,r,r*.39,a,a+2.42,'#ccfff3',.78);
    arc(g,x,y,r-1,r*.39-.5,a+3.1,a+4.33,'#81fbea',.64);
    const f=(u*3)%1;
    g.globalAlpha=alpha*Math.sin(f*Math.PI)*.86;
    ellipse(g,'#ecfff9',x+Math.sin(i*2.4)*6+f*2,y+Math.cos(i)*2-3*f,.78,.86);
  }
  for(let i=0;i<blooms.length;i++) {
    const [x,y,s]=blooms[i];
    const u=(t*.21+i*.68)%1;
    g.globalAlpha=alpha*Math.sin(u*Math.PI)*.82;
    diamond(g,x+6*Math.sin(i*2.8+u*3),y-s*(7+14*u),.91,1.91,'#ffe6fc');
  }
  g.restore();
}

const mistPlume=smallSprite(70,16,14,g=>{
  wash(g,0,0,27,10,'#dbfff968');
  wash(g,13,-4,21,10,'#e7fff943');
  wash(g,-12,2,20,8,'#bdf9fc39');
});

export function steam(g,t) {
  for(let i=0;i<16;i++) {
    const [u,v]=vents[i%3],p=(t*(.13+(i%3)*.023)+i*.618)%1;
    const x=u+Math.cos(3.5*i+p*6)*9+p*p*29;
    const y=v-p*(44+i%5*5);
    g.save();
    g.globalAlpha*=Math.sin(p*Math.PI)*.59;
    g.translate(x,y);
    g.scale(.31+p*1.37,.38+p*.96);
    mistPlume(g,0,0);
    g.restore();
  }
}

function pavingStone(g,x,y,rand,w) {
  const d=w*(.34+rand()*.24);
  const rim=[[-1,-.22],[-.62,-.91],[.24,-1],[.89,-.65],[1,.26],[.6,.87],[-.35,.93],[-.84,.62]]
    .map(([u,v])=>[x+w*(u+rand()*.22),y+d*(v+rand()*.19)]);
  polygon(g,'#4559748a',rim.map(([a,b])=>[a+.7,b+1.75]));
  polygon(g,'#54657b',rim.map(([a,b])=>[a,b+1.07]));
  polygon(g,['#8291a0','#93a2ab','#9babad','#b0bcc2'][Math.floor(rand()*4)],rim);
  polygon(g,'#d8e3e25c',[rim[0],rim[1],rim[2],rim[3],[x,y+.5],[x-w*.63,y]]);
  outline(g,rim.slice(0,4),'#ebf6fa',.8,false);
  if(w>5) {
    outline(g,[[x-.45*w,y+d],[x,y],[x-w*.19,y-.16*d],[x+.08*w,y-d*.7]],'#495f756b',.83,false);
    pixel(g,x+w*.33,y,.23*w,1,'#c8d5d7');
  }
  if(rand()<.4) polygon(g,'#deedf5',[rim[0],rim[1],rim[2],[x-w*.1,y],[x-w*.33,y+1]]);
}

function drift(g,x,y,r,rand) {
  const h=r*(.1+rand()*.16),turn=rand()*.14-.07;
  const ridge=[[-1,.08],[-.76,-.43],[-.57,-.56],[-.35,-1],[.13,-.87],[.35,-.5],[.7,-.33],[1,.24]]
    .map(([u,v])=>[x+r*u,y+h*(v+rand()*.33)+r*u*turn]);
  const foot=[[x+r*.38,y+h*.67],[x-r*.25,y+h*.61],[x-r*.69,y+h*.26]];
  polygon(g,'#7595b444',[...ridge,...foot]);
  polygon(g,'#edf7ffe0',[...ridge,[x+r*.43,y],[x+r*.31,y+.2*h],[x-r*.03,y-.11*h],[x-r*.46,y+.25*h]]);
  outline(g,ridge.slice(1,5),'#ffffffb3',.8,false);
  pixel(g,x+r*.7,y+h*.66,rand()*r*.38,1,'#7d93ad79');
}

export function paintValleyFloor(g,objects,trailDistance,leavesFootprint,riverX,roadBlocked) {
  const rand=randomFrom(95721);
  paintSnowRoads(g,riverX,leavesFootprint,trailDistance,roadBlocked);
  for(let i=0;i<4400;i++) {
    const x=rand()*snowWidth,y=rand()*snowHeight;
    if(!leavesFootprint(x,y) || dryCreekEdge(x,y)<29) continue;
    const d=trailDistance(x,y);
    if(d>17 && d<30) {
      drift(g,x,y,3+rand()*9,rand);
      if(rand()<.27) pavingStone(g,x-7,y+2,rand,2+rand()*2.2);
    } else if(d>=30 && i%4===0) drift(g,x,y,7+rand()*19,rand);
  }
  for(const o of objects) {
    const {x,y,rx,ry,type}=o;
    if(type==='crag') {
      paintCliffShadow(g,o);
    } else if(type==='frostTree') {
      wash(g,x+17,y+6,69*o.size,26*o.size,'#3d557ba3');
      for(let i=0;i<70;i++) {
        const a=rand()*TAU,d=rand()*88*o.size;
        pixel(g,x+Math.cos(a)*d,y+Math.sin(a)*d*.39,rand()*2+1,1,o.kind==='plum'?'#d38ca6b0':'#648ca58c');
      }
    } else if(type==='vein') {
      wash(g,x+9,y+1,rx*2.6,ry*2.8,'#227faad1');
    }
  }
  for(let j=0;j<57;j++) {
    const a=rand()*TAU,r=85+65*rand();
    const x=2130+Math.cos(a)*r,y=1390+Math.sin(a)*r*.79;
    if(trailDistance(x,y)<21) continue;
    wash(g,x,y,19,8,'#6ca3adba');
    for(let k=0;k<4;k++) lotus(g,x+rand()*18-9,y+rand()*8-4,.53+rand()*.62,k===2);
  }
  warmPool(g);
}
