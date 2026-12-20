import {pixel,polygon} from '../engine/pixels.js';
import {beveled,diamond,outline} from './tong-mon/inlay-art.js';
import {frost} from './snow-landmarks.js';
import {iceFringe} from './snow-rime.js';

const ink='#142838',gold='#c59859',ivory='#f3da99';
const line=(g,p,c,w=.8)=>outline(g,p,c,w,false);

// Build each course between two parallel octagons. The lip projects
// beyond the wall but the three mitres still meet at the same corners.
function course(g,top,foot,shades) {
  for(let i=3;i<=5;i++) {
    polygon(g,shades[i-3],[top[i],top[i+1],foot[i+1],foot[i]]);
  }
}

function masonry(g,w,h,rand,side) {
  const slate=side===5?['#537888','#5b7f8b','#516f80']:side===4?
    ['#416174','#446877','#3b5768']:['#2b435a','#2b495f','#36556b'];
  for(let row=0;row<2;row++) {
    const y=row*h*.5,d=h*.5;
    for(let x=0;x<w;) {
      const span=(row && !x ? 11 : 21)+rand()*8;
      const l=w-x<span+7?w-x:span;
      const face=beveled(x+l*.5,y+d*.5,l*.5-.34,d*.5-.24,.4+rand()*.63);
      polygon(g,slate[Math.floor(rand()*3)],face);
      line(g,[face[7],face[0],face[1]],'#bdd8d788',.63);
      line(g,[face[2],face[3],face[4],face[5]],'#1427389b',.79);
      for(let j=0;j<l*.52;j++) {
        pixel(g,x+1+rand()*(l-3),y+1+rand()*(d-2),1+rand()*2,1,j%3?'#12273e54':'#b3c7bf54');
      }
      if(rand()<.34) {
        const u=x+l*.48;
        line(g,[[u-1,y],[u+.65,y+2.8],[u+3.5,y+d*.59],[u+5,y+d]],'#172c429d',.66);
      }
      x+=l;
    }
  }
  const shade=g.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#0f2337c9');
  shade.addColorStop(.34,'#122b3e49');
  shade.addColorStop(.74,'#122b3e00');
  shade.addColorStop(1,'#1529426e');
  g.fillStyle=shade;
  g.fillRect(0,0,w,h);
}

// A bronze clasp locks each pair of stone courses together. Its inset
// sits in the same shear as the blocks, including on both diagonal faces.
function clasp(g,x,y,r,wing) {
  const panel=beveled(x,y,r*.97,r*.91,1.7);
  polygon(g,'#123b49',panel);
  outline(g,panel,ink,2.1);
  outline(g,panel,gold,.91);
  for(const s of [-1,1]) {
    const curl=[[x+s*r*.7,y],[x+s*r*1.4,y],[x+s*r*2.1,y-wing*.15],
      [x+s*wing,y-wing*.15],[x+s*(wing-1.5),y+1],[x+s*(wing-4),y+1]];
    line(g,curl,ink,2.4);
    line(g,curl,gold,1.1);
    line(g,curl.slice(2,4),ivory,.52);
  }
  for(const [k,c] of [[1.09,ink],[.91,ivory],[.74,'#214556'],[.56,'#60bbbd']]) diamond(g,x,y,r*1.32*k,r*k,c);
  polygon(g,'#bcf2e3',[[x-r*.73,y],[x,y-r*.55],[x+.83,y],[x,y+1]]);
}

function drift(g,x,y,w,rand,slope=0) {
  const h=1.5+w*.18;
  const top=[[-1,0],[-.68,-.45],[-.5,-.36],[-.34,-.9],[-.04,-1.2],
    [.38,-.57],[.67,-.66],[1,.18],[.45,.31],[.31,.12],[.1,.49],[-.57,.34]]
    .map(([u,v])=>[x+w*u,y+slope*w*u+h*(v+rand()*.26)]);
  polygon(g,'#2439545c',top.map(([a,b])=>[a+1.3,b+2.4]));
  frost(g,top,1.4);
  for(let j=0;j<8;j++) {
    const u=x+w*(rand()*2-1),v=y+rand()*3;
    pixel(g,u,v+1,1.6,1,'#4565806a');
    pixel(g,u-.34,v,1.85,1,'#e1f7ffca');
  }
}

export function drawFoundation(g,frame,rise,rand,winter=true) {
  g.save();
  g.lineJoin='round';g.lineCap='round';
  // Footing, contact shadow and cold bounce from the snow on the toe.
  for(const [spread,d,color] of [[8,5,'#25446b0d'],[7,4,'#25446b16'],[6,3,'#18345727'],
    [5,2,'#16345731'],[4,1,'#1025445a']]) {
    polygon(g,color,frame(-spread,rise+d));
  }
  const bottom=frame(-3,rise),curb=frame(-3,rise-2.85),toe=frame(.3,rise-3.45);
  const rim=frame(0),lip=frame(0,2.8);
  polygon(g,ink,bottom);
  course(g,curb,bottom,['#293e54','#395064','#55718a']);
  course(g,toe,curb,['#5d849b','#7996a8','#91acb7']);
  line(g,bottom.slice(3,7),ink,1.15);
  line(g,curb.slice(3,7),'#aecbda',.82);
  polygon(g,ink,toe);
  // Work from left to right in the plane of each face. Vertical
  // displacement is never foreshortened, even on the two canted faces.
  for(const i of [5,4,3]) {
    const [x,y]=rim[i+1],[x1,y1]=rim[i],w=x1-x,h=rise-6.5;
    g.save();
    g.transform(1,(y1-y)/w,0,1,x,y+2.8);
    g.beginPath();g.rect(0,0,w,h+.8);g.clip();
    masonry(g,w,h,rand,i);
    if(i===4) {
      clasp(g,w*.5,h*.51,h*.45,23);
      for(const s of [-1,1]) clasp(g,w*(.5+s*.32),h*.51,h*.37,14);
    } else clasp(g,w*.5,h*.51,h*.36,13);
    g.restore();
  }
  course(g,rim,lip,['#2c4055','#3b5060','#607786']);
  line(g,lip.slice(3,7),ink,1.32);
  line(g,frame(0,1.62).slice(3,7),gold,.86);
  line(g,toe.slice(3,7),'#213b4e',.88);
  for(const i of [4,5]) {
    const [x,y]=rim[i];
    const shoulder=beveled(x,y+rise*.46,3.85,rise*.37,1.5);
    polygon(g,'#324b60',shoulder);
    outline(g,shoulder,ink,.95);
    line(g,[shoulder[6],shoulder[7],shoulder[0],shoulder[1]],'#8fa8ad');
    diamond(g,x,y+rise*.46,2.66,4.6,gold);
    diamond(g,x,y+rise*.46,1.68,3.1,'#142e42');
    diamond(g,x,y+rise*.46,.92,1.73,'#98deda');
  }
  if(!winter){g.restore();return;}
  // Thin meltwater spikes hang vertically from shaded joints. Wind
  // drifts break up at the corners instead of climbing the face.
  const [left,front]=rim[5];
  for(const [t,n] of [[.08,3],[.33,1],[.68,4],[.91,2]]) {
    const u=left*(1-2*t);
    for(let i=0;i<n;i++) iceFringe(g,u+2.15*i,front+1.8,.61+rand()*.66,3+rand()*7.4);
    frost(g,[[u-3,front],[u-.5,front-.7],[u+2*n+1,front],
      [u+2*n,front+1.5],[u,front+1.1]],1.1);
  }
  for(const [t,w] of [[.03,12],[.19,7],[.23,11],[.46,7],[.59,9],[.7,14],[.95,7],[1,11]]) {
    drift(g,left*(1-2*t),front+rise+2,w,rand);
  }
  for(const i of [3,5]) {
    const [x,y]=bottom[i],[u,v]=bottom[i+1];
    for(const k of [.23,.67]) drift(g,x+(u-x)*k,y+(v-y)*k-.8,4+rand()*3,rand,(v-y)/(u-x)*.61);
  }
  g.restore();
}
