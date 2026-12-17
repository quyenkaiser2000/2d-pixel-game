import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {arc,contour,diamond,outline,TAU,wash} from './tong-mon/inlay-art.js';
import {hotSpring,snowPass} from './snow-expansion.js';
import {springRadius} from './snow-valley.js';

function lotus(g,x,y,s,glow) {
  ellipse(g,'#26485d79',x+s*2,y+1,s*7,s*2.6);
  for(const side of [-1,1]) {
    const f=(color,points)=>polygon(g,color,points.map(([u,v])=>[x+u*side*s,y+v*s]));
    f('#204f5d',[[0,1],[4,-3],[9,-2],[5,1]]);
    f('#58a293',[[1,0],[4,-3],[9,-2],[4,-1]]);
    f('#697fba',[[0,0],[3,-4],[6,-5],[4,-1]]);
    f('#e2d9fc',[[0,-1],[2,-6],[4,-7],[3,-2]]);
  }
  diamond(g,x,y-4*s,1.85*s,5*s,'#fbfffd');
  diamond(g,x,y-2*s,1.5*s,1.4*s,'#ffcc6e');
  if(glow) wash(g,x,y-4*s,s*11,s*10,'#fcdeffb5');
}

function warmPool(g) {
  const {x,y,rx,ry}=hotSpring,rand=randomFrom(846);
  // Invert the same polar distance used for the water boundary.
  const edge=Array.from({length:150},(_,i)=>{
    const t=TAU*i/150,a=rx*Math.cos(t),b=ry*Math.sin(t);
    const q=springRadius(x+a,y+b);
    return [a/q,b/q];
  });
  g.save();g.translate(x,y);
  for(const [s,v,c] of [[1.08,3,'#68849ba9'],[1.06,0,'#f1faff'],[1.027,3,'#7297b0'],[1,3,'#305069']]) {
    contour(g,edge.map(([a,b])=>[a*s,b*s+v]),true);
    g.fillStyle=c;g.fill();
  }
  g.save();
  contour(g,edge,true);
  g.clip();
  const grad=g.createLinearGradient(0,-ry,0,ry);
  for(const [u,c] of [[0,'#142b46'],[.31,'#145468'],[.63,'#27898e'],[1,'#70c5be']]) grad.addColorStop(u,c);
  g.fillStyle=grad;g.fillRect(-180,-92,360,184);
  for(let i=0;i<400;i++) {
    const u=rand()*340-170,v=rand()*160-80;
    if(springRadius(x+u,y+v)>.81) ellipse(g,'#0d294366',u,v,2+rand()*7,2+rand()*3);
    pixel(g,u,v,rand()*17+1,1,i%2?'#b4eadd59':'#0b314a45');
  }
  for(const [u,v] of [[-55,9],[43,-13],[19,28]]) {
    wash(g,u,v,61,29,'#90ffdf96');
    for(let k=0;k<4;k++) arc(g,u,v,13+8*k,5+3*k,.38*k,Math.PI*.62+.42*k,'#a6ffe7a1',.72);
    ellipse(g,'#b1fff6aa',u,v,5,1.5);
  }
  g.restore();
  for(let i=0;i<edge.length;i+=1+Math.floor(rand()*3)) {
    const [u,v]=edge[i],s=3+rand()*8,h=2+rand()*5;
    ellipse(g,'#33485a',u,v+h*.38,s,h);
    ellipse(g,'#7195a9',u,v,s*.94,h*.93);
    ellipse(g,'#c1d9e6',u,v-h*.18,s*.87,h*.8);
    ellipse(g,'#eef9fd',u-1,v-h*.42,s*.72,h*.52);
  }
  for(const [u,v] of [[87,26],[98,19],[74,29],[-98,-11],[-109,1],[-47,54],[-34,57]]) lotus(g,u,v,1+rand()*.7,true);
  g.restore();
}

export function springFlow(g,t) {
  for(let i=0;i<15;i++) {
    const x=[-55,43,19][i%3],y=[9,-13,28][i%3];
    const u=(t*.36+i*.41)%1, r=4+u*31;
    g.save();
    g.globalAlpha*=Math.sin(u*Math.PI)*.55;
    arc(g,x,y,r,r*.39,t*.23+i,t*.23+i+2.8,'#b7fff6',.79);
    g.restore();
  }
}

export function steam(g,t) {
  for(let i=0;i<16;i++) {
    const p=(t*(.13+(i%3)*.023)+i*.618)%1;
    const x=[-55,43,19][i%3]+Math.cos(3.5*i+p*5)*13+p*p*40;
    const y=[9,-13,28][i%3]-p*68;
    g.save();g.globalAlpha*=Math.sin(p*Math.PI);
    wash(g,x,y,11+p*35,7+p*10,'#defff84d');
    g.restore();
  }
}

function pavement(g,x,y,rand,s) {
  const w=s*(5+rand()*6),d=s*(3+rand()*2);
  const pts=[[x-w,y-d*.48],[x-w*.6,y-d],[x+w*.74,y-d*.94],[x+w,y],[x+w*.7,y+d],[x-w*.7,y+d*.77]];
  polygon(g,'#485e74',pts.map(([a,b])=>[a,b+1.6]));
  polygon(g,rand()>.5?'#889aa6':'#97a6b1',pts);
  outline(g,pts.slice(0,3),'#dae4e4',.8,false);
  if(rand()<.74) pixel(g,x-w*.52,y-1,rand()*w,1,'#627c9480');
  if(rand()<.32) polygon(g,'#dcebf1',[pts[0],pts[1],pts[2],[x+w*.2,y-d*.55],[x-w*.21,y],[x-w*.8,y-d*.29]]);
}

function patrolSeal(g,x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s*.51);
  const rand=randomFrom(x*21);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,b=a+.19;
    const pt=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
    const r=69+rand()*3;
    polygon(g,['#71899b','#899caa','#788ea3'][i%3],[pt(r,a),pt(r,b),pt(58,b),pt(58,a)]);
    outline(g,[pt(r,a),pt(r,b),pt(58,b)],'#d2e7ed',.85,false);
    if(i%4===0) diamond(g,...pt(64,a+.09),4,5,'#edd69c');
  }
  ellipse(g,'#506d82',0,0,59,59);
  for(const r of [48,55,58]) arc(g,0,0,r,r,0,TAU,r===55?'#c4b285':'#b6d3dd',1.2);
  for(let i=0;i<6;i++) {
    g.rotate(TAU/6);
    polygon(g,'#304e69',[[0,0],[-11,-18],[0,-42],[11,-18]]);
    outline(g,[[0,0],[-11,-18],[0,-42],[11,-18]],'#bdd8d9',1.3);
    diamond(g,0,-24,4,12,'#7ebaba');
    diamond(g,0,-16,2,7,'#ffefae');
    for(const sign of [-1,1]) outline(g,[[0,-33],[11*sign,-39],[8*sign,-31]],'#c6e5e5',1.25,false);
  }
  ellipse(g,'#eadaae',0,0,9,9);
  ellipse(g,'#265b6a',0,0,7,7);
  diamond(g,0,0,4,6,'#a4f5e3');
  g.restore();
}

export function paintValleyFloor(g,objects,trailDistance,leavesFootprint) {
  const rand=randomFrom(95721);
  for(let i=0;i<8600;i++) {
    const x=rand()*g.canvas.width/g.getTransform().a,y=rand()*g.canvas.height/g.getTransform().d;
    if(!leavesFootprint(x,y)) continue;
    const d=trailDistance(x,y);
    if(d<15 && rand()<.73) {
      pavement(g,x,y,rand,.45+rand()*.43);
    } else if(d>18 && d<28) {
      const s=1+rand()*5;
      ellipse(g,'#5f78964d',x+1,y+1,s,s*.44);
      ellipse(g,'#eff7ff',x,y,s,s*.36);
    } else if(i%6===0) {
      const r=4+rand()*18;
      polygon(g,'#7799b73d',[[x-r,y],[x-.4*r,y-r*.19],[x+.45*r,y-r*.17],[x+r,y],[x+r*.32,y+r*.15]]);
      outline(g,[[x-r,y],[x-.4*r,y-.19*r],[x+.45*r,y-r*.17]],'#eefaff93',1,false);
    }
  }
  for(const o of objects) {
    const {x,y,rx,ry,type}=o;
    if(type==='crag') {
      wash(g,x+16,y+ry*.45,rx*1.28,ry*1.77,'#243e65d9');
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
  const {x,y}=snowPass;
  for(let j=-8;j<18;j++) {
    const count=2+Math.floor(Math.max(0,j)/7);
    for(let i=-count;i<=count;i++) {
      if(rand()<.08*Math.abs(j-5)) continue;
      pavement(g,x+i*17+(j%2)*4,y+j*8,rand,1.1);
    }
  }
  patrolSeal(g,x,y+66,.8);
  patrolSeal(g,445,316,.88);
  warmPool(g);
}
