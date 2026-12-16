import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {stoneCourse} from './seal-stone-art.js';
import {lotusCup} from './herb-lotus.js';
import {herbChannels,herbCulverts,herbGardenBasins,herbGardenDrains,
  herbGardenIntakes,herbGardenSluices,herbOverflowMouth} from './herb-garden-layout.js';

const jade=['#22504c','#427367','#17383a','#67917b','#addec1'];
const brass=['#976239','#d79649','#623e2c','#deb267','#ffe79d'];
const stone=['#727f70','#a6aa8d','#435952','#c4c2a1','#fff2c5'];
const gold='#e7c27a',light='#fff1c1',ink='#203d39';

function troughs(g) {
  // Keep the overflow continuous under the bridge. Stroke all copings
  // before wetting the beds of the channels to leave their tees open.
  g.save();
  g.lineJoin='round';
  g.lineCap='butt';
  for(const [extra,dy,c] of [[12,3,'#192e2caa'],[11,2,ink],[9,2,'#6e7c67'],[11,0,ink],
    [9,0,'#a7ab90'],[6,0,'#e0d9b3'],[4,0,'#53685c'],[2,0,'#233d37'],[0,0,'#0c444a'],
    [-1,.9,'#147077'],[-3,1,'#36a297']]) {
    g.save();
    g.translate(0,dy);
    for(const {points,width,role} of herbChannels)
      outline(g,points,c,width+extra*(role==='branch'?.55:1),false);
    g.restore();
  }
  for(const {x,y,bank} of herbGardenBasins) {
    const rng=randomFrom(bank);
    const foot=herbGardenDrains.find(d=>d.x===bank).y;
    const glaze=g.createLinearGradient(bank-5,0,bank+5,0);
    glaze.addColorStop(0,'#09282ccc');
    glaze.addColorStop(.5,'#6ce8ca42');
    glaze.addColorStop(1,'#18474452');
    pixel(g,bank-5,y+5,10,foot-y-5,glaze);
    for(let v=y+10;v<foot-6;v+=7+rng()*8) {
      const u=bank-4+rng()*6;
      pixel(g,u,v,1,2+rng()*4,'#befbe59c');
      pixel(g,u+2,v+1,1,1,'#e8ffc0a3');
    }
    // Sunlit lip, inner wet face and a few mineral stains on each slab.
    for(const s of [-1,1]) {
      const u=bank+s*8;
      const upper=y+10;
      const face=s===-1?'#294b41c2':'#c7d7aaa6';
      pixel(g,u-s*2,upper,1,foot-upper,face);
      pixel(g,u+s,upper,1,foot-upper,'#fce6b582');
      for(let v=y+7;v<foot;v+=16) {
        if(herbGardenIntakes.some(p=>Math.abs(v-p.y)<6)) continue;
        const stained=rng()<.65;
        // Leave the west spillway clear where it cuts through the first slab.
        if(s<0 && bank<x && v<herbOverflowMouth.y+5) continue;
        pixel(g,u-2,v,5,1,'#53685c');
        pixel(g,u-2,v+1,5,1,'#fff1ce');
        if(stained) {
          pixel(g,u,v-4,1,2,'#7f9272');
          pixel(g,u-s,v-5,1,2,'#576e5266');
          pixel(g,u-s,v-7,2,1,'#d8dda4');
        }
      }
      for(let px=Math.min(bank,x)+12;px<Math.max(bank,x);px+=15) {
        pixel(g,px,y+s*8-2,1,5,'#51695b');
        pixel(g,px+1,y+s*8-2,1,5,light);
        pixel(g,px-3,y+s*2,4,1,'#befde2b0');
      }
    }
  }
  // Re-open the side slit after shading the banks. The downstream
  // end is beneath the bed coping, which is painted in the next pass.
  for(const {x,y,bank} of herbGardenIntakes) {
    pixel(g,bank,y-2,x-bank,4,'#176b71');
    pixel(g,bank,y,x-bank,2,'#4ab8a7');
  }
  g.restore();
}

function spring(g,{x,y,rx,ry,bank}) {
  const s=Math.sign(bank-x);
  g.save();
  g.translate(x,y);
  ellipse(g,'#142f26a9',2,4,rx+3,ry+2);
  stoneCourse(g,0,rx,ry*2,8,-5,-1,stone);
  stoneCourse(g,0,rx+1,ry*2+1,9,-1,1,jade);
  const rim=beveled(0,-1,rx,ry,7);
  outline(g,rim,gold,1.4);
  polygon(g,ink,beveled(0,-1,rx-2,ry-1.5,6));
  polygon(g,'#0b5155',beveled(0,0,rx-3,ry-3,5));
  polygon(g,'#268d86',beveled(0,1,rx-4,ry-4,4));
  // Cut an outlet through the side wall at the high water line.
  for(const [v,h,c] of [[-5,11,ink],[-4,9,'#125e65'],[-2,6,'#319f93'],[2,1,'#8bd8b8']])
    pixel(g,s*16,v,s*9,h,c);
  wash(g,s*5,1,16,7,'#7defc487');
  arc(g,0,2,9,3,0,Math.PI,'#baffeb',.8);
  for(const dir of [-1,1]) {
    pixel(g,dir*11-2,-1,4,1,'#98e8cf');
    diamond(g,dir*8,11,2,1.5,gold);
  }
  g.translate(0,-4);
  stoneCourse(g,0,9,7,3,0,3,jade);
  stoneCourse(g,0,6,6,2,3,10,stone);
  stoneCourse(g,0,8,7,4,9,12,brass);
  // The same casting as the court lamps, with the spout in front.
  lotusCup(g,0,-14,.8);
  wash(g,0,-21,15,14,'#92ffd56c');
  stoneCourse(g,0,5,10,3,7,10,jade);
  outline(g,[[-4,-13],[0,-11],[4,-13]],gold,1,false);
  diamond(g,0,-8,2,2,gold);
  diamond(g,0,-8,1,1.5,'#beffce');
  pixel(g,-4,-6,8,3,ink);
  pixel(g,-4,-6,8,1,gold);
  g.restore();
  spill(g,x,y-8,11,2.6);
  wash(g,x,y+2,14,8,'#92ffd669');
}

function spill(g,x,y,depth,r) {
  const foot=y+depth;
  const gradient=g.createLinearGradient(0,y,0,foot);
  for(const [at,c] of [[0,'#c5ffe7'],[.18,'#62dccc'],[.65,'#299aab'],[1,'#91fbe7']])
    gradient.addColorStop(at,c);
  ellipse(g,'#165154',x,foot,r+3,2.2);
  ellipse(g,'#69d4c2',x,foot,r+1.5,1.55);
  polygon(g,gradient,[[x-r,y],[x+r,y],[x+r*.79,y+3],[x+r*.9,foot],[x-r*.8,foot],[x-r*.85,y+3]]);
  pixel(g,x-r,y,r*2,1,'#c2fff5');
  pixel(g,x-r*.73,y+1,1,depth-2,'#ceffec');
  pixel(g,x+r*.5,y,1,depth-4,'#affcf6bb');
  pixel(g,x-.5,y+4,1,depth-4,'#6bdce6');
  for(let k=-1;k<=1;k++) ellipse(g,'#d0fff2',x+k*r*.7,foot-Math.abs(k)*.7,r*.42,1);
  arc(g,x,foot,r+3,2,.2,2.9,'#9dffe2',.85);
  wash(g,x,foot,11,6,'#75ffde44');
}

function weir(g,{x,y,depth}) {
  pixel(g,x-10,y,20,depth+2,ink);
  pixel(g,x-7,y,14,depth+2,'#124347');
  for(const s of [-1,1]) {
    const u=x+s*8;
    g.save();
    g.translate(u,y+depth-1);
    stoneCourse(g,0,4,5,2,0,3,stone);
    stoneCourse(g,0,3,4,1,3,depth,jade);
    stoneCourse(g,0,4,6,2,depth,depth+2,stone);
    diamond(g,0,-depth-2,2.4,1.6,ink);
    diamond(g,0,-depth-2,1.5,1,gold);
    g.restore();
    pixel(g,u-1,y+2,2,depth-7,'#779f7f');
  }
  // Damp stone at the waterline and a narrow meniscus over the lip.
  pixel(g,x-5,y-1,10,1,'#73dfbf');
  for(const s of [-1,1]) {
    pixel(g,x+s*6,y+depth-4,1,4,'#68a088');
    pixel(g,x+s*7,y+depth-3,1,2,'#a6c8a0');
  }
  spill(g,x,y,depth,5);
}

function drain(g,{x,y}) {
  g.save();
  g.translate(x,y);
  ellipse(g,'#132a248a',2,3,15,7);
  stoneCourse(g,0,13,11,5,-4,-1,stone);
  stoneCourse(g,0,13,11,5,-1,1,jade);
  polygon(g,ink,beveled(0,0,10,4,3));
  pixel(g,-5,-7,10,6,'#196d6b');
  pixel(g,-3,-7,5,5,'#35988b');
  for(let i=-8;i<=8;i+=4) {
    const d=Math.abs(i)===8?2:3;
    pixel(g,i-1,-d,2,d*2,'#93714e');
    pixel(g,i-1,-d,1,d*2,gold);
  }
  pixel(g,-6,4,12,1,gold);
  arc(g,0,-4,4,1,0,Math.PI,'#9cf2d1');
  g.restore();
}

function crossing(g,{x,y,w,h}) {
  const mid=x+w/2,v=y+h/2;
  pixel(g,x+2,y+h,w-4,4,'#112e28a1');
  polygon(g,'#506b60',beveled(mid,v+2,w/2,h/2,3));
  pixel(g,mid-6,y+h-1,12,4,'#102e31');
  pixel(g,mid-4,y+h+2,8,1,'#29787a');
  polygon(g,'#677566',beveled(mid,v,w/2,h/2,2));
  for(let i=0;i<4;i++) {
    const u=x+1+i*8;
    pixel(g,u,y+1,7,h-2,i%2?'#d7caac':'#c2bca3');
    pixel(g,u,y+1,1,h-3,light);
    pixel(g,u+1,y+3+i%2*4,3,1,'#8188695a');
  }
  for(const edge of [y,y+h-2]) {
    pixel(g,x+1,edge,w-2,2,ink);
    pixel(g,x+1,edge,w-2,1,gold);
    for(const s of [-1,1]) {
      const px=mid+11*s;
      pixel(g,px-3,edge-1,6,3,'#37594b');
      diamond(g,px,edge,2.5,1.6,gold);
      diamond(g,px,edge,1.25,.85,'#97d698');
    }
  }
}

export function drawIrrigation(g) {
  troughs(g);
  for(const source of herbGardenBasins) spring(g,source);
  for(const drop of herbGardenSluices) weir(g,drop);
  for(const bridge of herbCulverts) crossing(g,bridge);
  for(const sink of herbGardenDrains) drain(g,sink);
}

// The upstream gate is let into the rim, just above the damp soil.
// A shallow distribution groove carries water to the three furrows.
export function drawBedInlet(g,{x,y,side,outlet}) {
  g.save();
  g.translate(x,y);
  g.scale(-side,1);
  const reach=Math.abs(outlet-x);
  for(const [w,c] of [[6,ink],[4,'#116368'],[2,'#55c9b6']])
    outline(g,[[-8,0],[reach-3,0],[reach,3],[reach,9],[reach+1,16],[reach,26]],c,w,false);
  for(let i=0;i<3;i++) {
    const y=4+i*11;
    outline(g,[[reach-1,y],[reach+4,y+1],[reach+10,y]],'#4a9f91',1.5,false);
    pixel(g,reach+2,y,3,1,'#b1edd0');
  }
  ellipse(g,'#76ddc5',reach,3,2.6,1.5);
  for(const s of [-1,1]) {
    const v=s*4;
    pixel(g,-4,v-1,8,3,ink);
    pixel(g,-3,v+1,6,1,'#544b33');
    pixel(g,-4,v-2,8,2,gold);
    pixel(g,-3,v-2,4,1,light);
    diamond(g,0,v-1,1.7,1.35,'#28634c');
  }
  pixel(g,-3,-2,3,4,'#6ce5c2a3');
  pixel(g,2,-1,2,1,'#f8ffe6');
  pixel(g,reach-2,1,4,1,'#e5fff3');
  g.restore();
}

function flow(g,x,y,depth,r,time) {
  const clock=time*1.64+x*.171+y*.117;
  for(let i=0;i<4;i++) {
    const t=(clock+i*.25)%1;
    const u=x+Math.sin(i*5.6)*r*.73,v=y+t*t*(depth-2);
    g.globalAlpha=.25+.7*Math.sin(t*Math.PI);
    pixel(g,u,v,1,1+t*2,'#e2ffff');
  }
  const age=clock%1;
  g.globalAlpha=.8*(1-age);
  arc(g,x,y+depth,r+age*3,1+age*1.4,.25,TAU*.46,'#d8fffa',.85);
  for(const s of [-1,1])
    pixel(g,x+s*(r+age*2),y+depth-1-10*age*(1-age),1,1,'#f1ffff');
}

export function drawIrrigationMotion(g,time) {
  g.save();
  for(const {x,y} of herbGardenBasins) {
    flow(g,x,y-8,11,2.6,time);
    g.globalAlpha=.72+.23*Math.sin(time*2.1+x);
    diamond(g,x,y-24,2.1,3.3,'#caffec');
    pixel(g,x-3,y-24,6,1,'#d9ffe2aa');
  }
  for(const {x,y,depth} of herbGardenSluices) flow(g,x,y,depth,5,time);
  for(const {x,y} of herbGardenDrains) {
    const age=(time*1.3+x*.15)%1;
    g.globalAlpha=.84*Math.sin(Math.PI*age);
    arc(g,x,y-7+age*5,3,1,.2,Math.PI-.2,'#c4ffeb',1);
  }
  for(const {x,y,side,outlet} of herbGardenIntakes) {
    const phase=(time*1.2+x*.61)%1;
    g.globalAlpha=Math.sin(phase*Math.PI)*.8;
    pixel(g,x-side*phase*Math.abs(outlet-x)-1,y,2,1,'#d0fff1');
    const t=(time*.72+y*.24+x)%1;
    g.globalAlpha=.62*Math.sin(Math.PI*t);
    pixel(g,outlet,y+3+21*t,1,2,'#bdffe7');
  }
  g.restore();
}
