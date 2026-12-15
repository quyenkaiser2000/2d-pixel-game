import {ellipse,polygon} from '../../engine/pixels.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {jewel} from './seal-stone-art.js';
import {swordHallView} from './island-layout.js';

import {swordPalette} from './van-kiem-palette.js';

const {ink,ice,ivory,gold,lapis}=swordPalette;
const bronze='#95582d';
const {heightScale:vertical,depthScale:depth}=swordHallView;
const radius=113,hub=-62,guard=-104;
export const relicHeight=184;
const orbit=(a,r)=>[Math.cos(a)*r,hub+Math.sin(a)*r*vertical];

function filigree(g,pts,width=3) {
  outline(g,pts,ink,width+1.7,false);
  outline(g,pts,bronze,width,false);
  outline(g,pts.map(([x,y])=>[x-.25,y-.55]),gold,width*.64,false);
  outline(g,pts.map(([x,y])=>[x-.35,y-.96]),ivory,.65,false);
}

// Three folded lotus petals seat the blade in the ridge. The smaller copies
// on the eaves are forged from the same pattern, without the astral disc.
export function lotusMount(g,x,y,scale) {
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.lineJoin='round';
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    const leaf=[[1,-2],[8,-7],[14,-8],[23,-13],[20,-6],[13,-1],[7,0],[1,6]];
    polygon(g,'#273364',leaf);
    outline(g,leaf,ink,3);
    outline(g,leaf,gold,1.4);
    polygon(g,'#6cd6ff',[[5,-2],[10,-6],[20,-10],[13,-4]]);
    filigree(g,[[1,4],[8,1],[15,2],[23,-2],[27,-8],[26,-11],[24,-11]],2.1);
    filigree(g,[[1,-2],[7,-9],[8,-15],[12,-11],[11,-8]],1.8);
    g.restore();
  }
  diamond(g,0,0,9,16,ink);
  diamond(g,0,0,7.5,14,gold);
  diamond(g,0,0,6,11,bronze);
  jewel(g,0,-2,4.6,8,ice);
  g.restore();
}


// The disc stands in a vertical plane behind the ridge. The back rim is
// displaced north by its actual thickness, leaving the upper faces visible.
function ring(g) {
  const rear=-depth*13;
  const band=(r,c,w,a=0,b=TAU)=>arc(g,0,hub,r,r*vertical,a,b,c,w);
  const face=(r,z,a,b,n=36)=>Array.from({length:n+1},(_,i)=>{
    const [x,y]=orbit(a+(b-a)*i/n,r);
    return [x,y+z];
  });
  const metal=g.createLinearGradient(-radius,-148,radius,-28);
  for(const [stop,c] of [[0,'#8b5332'],[.16,'#fff6ca'],[.32,'#e3a65d'],[.54,'#fff1b5'],[.72,'#95603f'],[.9,'#ffd783'],[1,'#ae6942']])
    metal.addColorStop(stop,c);
  function rim(r) {
    const a=r>radius?Math.PI:0,b=a+Math.PI;
    const top=face(r,rear,a,b),front=face(r,0,a,b);
    polygon(g,ink,[...top,...front.slice().reverse()]);
    for(let i=0;i<36;i++) {
      const surface=[top[i],top[i+1],front[i+1],front[i]];
      const value=Math.round(3.4*Math.sin(i*Math.PI/36));
      polygon(g,r>radius?['#574035','#966443','#c58e52','#ffeead'][value]:
        ['#1a1c38','#302644','#624135','#98623b'][value],surface);
      if(i%3===0) outline(g,[top[i],front[i]],'#452d32a0',1,false);
    }
    outline(g,top,ink,2,false);
    outline(g,top,metal,1,false);
  }
  wash(g,0,hub,172,119,'#1b3c86df');
  wash(g,0,hub,113,94,'#123ca1ce');
  g.save();
  g.translate(0,rear);
  band(radius,ink,14);
  band(radius,metal,11);
  g.restore();
  rim(radius-6);
  rim(radius+6);
  band(radius,ink,14);
  band(radius,metal,11.5);
  band(radius,'#69432f',8.8);
  band(radius,'#212243',7.1);
  band(radius-5,ivory,1.1);
  band(radius-10,'#88c8ff94',.9);
  for(let i=0;i<16;i++) {
    const a=i*TAU/16,b=a+TAU/16;
    band(radius+11,ink,4.8,a+.045,b-.045);
    band(radius+11,metal,2.9,a+.045,b-.045);
    band(radius+12,ivory,.83,a+.05,b-.05);
    band(radius-16,'#5993ffa3',1,a+.09,b-.09);
    for(let j=1;j<6;j++) {
      const angle=a+j*TAU/96;
      const [x,y]=orbit(angle,radius);
      g.save();
      g.translate(x,y);
      g.scale(1,vertical);
      g.rotate(angle);
      if(j===3) {
        diamond(g,0,0,3.4,4.4,gold);
        diamond(g,0,0,2,2.6,lapis);
        diamond(g,0,0,1.1,1.65,ice);
      } else {
        outline(g,[[-2.55,-1.8],[1.8,-1.8],[1.8,1.6],[-1,1.6],[-1,.1]],metal,1.1,false);
      }
      g.restore();
    }
    const [x,y]=orbit(a,radius);
    g.save();
    g.translate(x,y);
    g.scale(1,vertical);
    g.rotate(a);
    const size=i%2?7:10;
    for(const [r,w,c] of [[size+4,6,ink],[size+3,5,gold],[size,3.7,lapis],[size*.7,2,ice]])
      diamond(g,0,0,r,w,c);
    polygon(g,ivory,[[-size*.7,0],[0,-2],[3,0]]);
    g.restore();
  }
  for(const sign of [-1,1]) {
    g.save();
    g.scale(sign,1);
    g.translate(0,hub-radius*vertical);
    filigree(g,[[3,2],[10,-8],[17,-8],[24,-4],[31,-6],[32,-10],[29,-11],[29,-9]],2.8);
    filigree(g,[[5,4],[15,-2],[21,-1],[24,1],[22,3]],1.8);
    g.restore();
    g.save();
    g.scale(sign,1);
    g.translate(radius-4,hub+sign*17);
    const curl=[[-35,4],[-20,0],[-15,-6],[-10,-5],[-5,-13],[3,-12],[7,-8],
      [6,-2],[2,-2],[1,-6],[4,-6],[13,-6],[18,0],[31,-3],[35,-6],[29,1],
      [12,5],[6,12],[-7,7],[-12,5]];
    contour(g,curl,true);
    g.fillStyle=bronze;
    g.fill();
    for(const [w,c] of [[4,ink],[2.5,gold],[.9,ivory]]) {
      g.strokeStyle=c;
      g.lineWidth=w;
      g.stroke();
    }
    filigree(g,[[-26,3],[-12,-1],[-6,2],[3,2],[11,0],[19,1]],1.4);
    jewel(g,0,0,4,6,ice);
    g.restore();
  }
  jewel(g,0,hub-radius*vertical-8,5.8,10,ice);
  for(const [x,y] of [[-83,-126],[62,-132],[103,-32],[-106,-68]]) {
    wash(g,x,y,31,19,'#ffe0ae61');
    star(g,x,y,3.3);
  }
}

// The blade is set into the ridge, with a broad exposed bevel on the
// sunward side and a narrow shaded return reflecting the sky.
const bladeEdge=[[0,5],[-17,-22],[-19,-80],[-23,-91],[-19,guard],[19,guard],[23,-91],[19,-80],[17,-22]];
function blade(g) {
  outline(g,bladeEdge,'#111d40',4.4);
  polygon(g,'#2451a2',bladeEdge);
  const frost=g.createLinearGradient(0,guard,0,0);
  for(const [v,c] of [[0,'#172451'],[.24,'#3972c5'],[.4,'#d7f7ff'],[.63,'#5dbeff'],[1,'#edffff']])
    frost.addColorStop(v,c);
  polygon(g,frost,[[0,5],[-17,-22],[-18,-85],[-19,guard],[0,guard]]);
  polygon(g,'#132c70',[[1,4],[6,-25],[7,-86],[17,-89],[14,-21]]);
  polygon(g,'#3368bf',[[4,-8],[8,-27],[9,-66],[14,-79],[13,-22]]);
  polygon(g,'#78caff',[[0,2],[0,-87],[6,-86],[4,-23]]);
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    polygon(g,side<0?'#e8ffff':'#6be8ff',[[0,3],[13,-26],[15,-82],[18,-90],[19,-80],[17,-22]]);
    outline(g,[[0,3],[17,-22],[19,-80],[22,-91]],ivory,1.1,false);
    outline(g,[[4,-12],[10,-26],[11,-65],[15,-77]],'#bbf5ff',1.05,false);
    outline(g,[[1,-24],[6,-49],[5,-68],[11,-79],[10,-73],[7,-69]],'#2258b0',1.5,false);
    outline(g,[[5,-54],[6,-68],[10,-76]],ice,.8,false);
    g.restore();
  }
  diamond(g,0,-56,4.2,47,'#192d76');
  diamond(g,0,-54,2.8,44,'#63e6ff');
  diamond(g,0,-45,1.3,38,'#efffff');
  for(let i=0;i<4;i++) diamond(g,0,-70+i*9,1.8,3.4,ivory);
  polygon(g,'#11275386',[[-17,-76],[-19,guard],[19,guard],[18,-79],[10,-75],[1,-63],[-8,-76]]);
  g.save();
  g.translate(0,guard);
  // The grip is recessed into two raised collars.
  filigree(g,[[0,0],[0,-34]],12);
  const grip=g.createLinearGradient(-5,0,5,0);
  grip.addColorStop(0,lapis);
  grip.addColorStop(.32,'#799ce7');
  grip.addColorStop(.54,'#2a3984');
  grip.addColorStop(1,'#101a36');
  outline(g,[[0,-3],[0,-31]],grip,9,false);
  for(let i=0;i<5;i++) {
    const y=-9-4*i;
    outline(g,[[-4,y],[-1,y-.6],[4,y-3]],ink,2.1,false);
    outline(g,[[-4,y-.6],[-1,y-1],[4,y-3.5]],gold,1,false);
  }
  for(const y of [-6,-29]) {
    ellipse(g,ink,0,y,8.4,4.2);
    ellipse(g,bronze,0,y-.9,7.2,3.4);
    ellipse(g,gold,0,y-1.7,7.2,2.8);
    ellipse(g,lapis,0,y-2,5.1,1.7);
  }
  jewel(g,0,-32,6.5,8.5,ice);
  // The return underneath each wing is darker than the upper chamfer.
  for(const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    const wing=[[2,-8],[15,-5],[30,-6],[38,-10],[44,-5],[51,7],[44,6],[34,9],
      [26,13],[18,16],[9,25],[0,25]];
    const rim=wing.slice(5),shade=rim.map(([x,y])=>[x,y+4]);
    const bevel=[...rim,...shade.slice().reverse()];
    polygon(g,'#844a30',bevel);
    outline(g,bevel,ink,2.2);
    outline(g,shade,'#be8141',1.1,false);
    for(let i=0;i<rim.length-1;i+=2)
      polygon(g,'#d09756',[rim[i],rim[i+1],shade[i+1],shade[i]]);
    polygon(g,'#634130',wing);
    outline(g,wing,ink,3.9);
    outline(g,wing,gold,2);
    polygon(g,s===1?'#bd8242':'#f4c888',[[3,-7],[16,-4],[31,-5],[38,-9],[44,-5],[51,6],[35,0],[9,5]]);
    polygon(g,'#202f5a',[[9,1],[28,-1],[38,-4],[46,4],[35,3],[26,7],[11,20]]);
    outline(g,[[10,-5],[19,-4],[35,-8],[40,-7],[49,5]],ivory,1.5,false);
    outline(g,[[13,6],[24,2],[33,1],[40,2]],ice,1.25,false);
    polygon(g,'#5999dc',[[13,3],[28,1],[37,-1],[28,4],[17,10]]);
    filigree(g,[[3,-5],[15,1],[29,-1],[38,-8],[39,-14],[36,-12]],2.8);
    filigree(g,[[9,21],[14,11],[22,6],[29,8],[31,12],[28,15],[26,13],[27,11]],2.4);
    filigree(g,[[2,28],[10,18],[13,21],[18,18],[20,13]],1.9);
    jewel(g,34,1,2.3,3.7,ice);
    g.restore();
  }
  for(const [rx,ry,c] of [[14,22,ink],[13,20,gold],[11,17,bronze],[9,15,lapis]]) diamond(g,0,4,rx,ry,c);
  jewel(g,0,3,7,11,'#22cfff');
  polygon(g,'#f1ffff',[[-5,3],[0,-6],[-1,4],[0,10]]);
  g.restore();
}

export function paintRelic(g,x,y) {
  g.save();
  g.translate(x,y);
  g.lineJoin='round';
  g.lineCap='round';
  ring(g);
  wash(g,0,-50,86,80,'#498affd4');
  blade(g);
  wash(g,0,-27,34,58,'#68dfff94');
  for(const s of [-1,1]) {
    wash(g,s*16,-54,8,54,'#82eeffc5');
    wash(g,s*43,guard,18,24,'#ffd28b54');
    wash(g,s*67,-57,34,62,'#377cfd56');
  }
  g.restore();
}

function star(g,x,y,r) {
  if(r<.18) return;
  wash(g,x,y,r*3,r*3,'#77ccffca');
  diamond(g,x,y,r*.24,r,'#ecffff');
  diamond(g,x,y,r*.85,r*.18,'#ffffff');
}

// Render the stream in depth order. A strip starts/ends at the tangent
// of each half turn. The path behind the steel cannot light its front face.
const samples=28;
const stream=Array.from({length:samples+1},()=>({x:0,y:0,w:0,ripple:0}));
const strands=[
  [0,2.4,'#3b88ff3a'],[0,1.14,'#40abff68'],[.1,.55,'#75eaff8f'],
  [-.14,.17,'#f1ffffed'],[-1.25,.12,'#abeaffb3'],[.94,.08,'#d8eaff96']
];

function coil(g,t) {
  const start=t*.94+1.7, sweep=1.8*TAU;
  for(let side=1;side>=0;side--) {
    g.save();
    if(side) {
      g.beginPath();
      g.rect(-108,-150,216,180);
      g.moveTo(...bladeEdge[0]);
      for(let i=1;i<bladeEdge.length;i++) g.lineTo(...bladeEdge[i]);
      g.closePath();
      g.clip('evenodd');
      g.globalAlpha*=.56;
    }
    for(let half=Math.floor(start/Math.PI);half*Math.PI<start+sweep;half++) {
      if(half%2!==side) continue;
      const from=Math.max(start,half*Math.PI);
      const to=Math.min(start+sweep,(half+1)*Math.PI);
      for(let i=0;i<=samples;i++) {
        const a=from+(to-from)*i/samples,u=(a-start)/sweep;
        const p=t*1.94-u*TAU*2.7;
        const taper=Math.sin(Math.PI*u);
        const r=15+Math.sqrt(Math.max(0,taper))*(54+6*Math.cos(p)+4*Math.sin(a-t));
        const point=stream[i];
        point.x=-r*Math.cos(a);
        const z=r*Math.sin(a);
        // Rise faster through the turns, then spread out across the
        // exposed face. This rounds the ends even at a shallow camera pitch.
        const pitch=.145+.047*Math.sin(t*.86-u*TAU);
        point.y=-6-88*u+z*depth*.105-point.x*pitch+
          (2.3*Math.sin(p*.74)-3.8*Math.sin(2*a))*taper;
        point.w=taper*(3.55+1.4*Math.sin(p)+.82*Math.sin(2*a+t))*(.28+.72*Math.abs(Math.sin(a)));
        point.ripple=point.w*(.42*Math.sin(p)+.32*Math.cos(4*a+t));
        if(i%7===3 && point.w>.5) wash(g,point.x,point.y,20,14,'#409aff96');
      }
      for(const [offset,thick,color] of strands) {
        g.beginPath();
        for(let i=0;i<=samples;i++) {
          const p=stream[i];
          g.lineTo(p.x,p.y+(offset+thick)*p.w+offset*p.ripple);
        }
        for(let i=samples;i>=0;i--) {
          const p=stream[i];
          g.lineTo(p.x,p.y+(offset-thick)*p.w+offset*p.ripple);
        }
        g.fillStyle=color;
        g.fill();
      }
      // Sparks ride the same curve, independent of the changing arc lengths.
      for(let i=0;i<30;i++) {
        const age=(t*.194+i*.618)%1,angle=start+age*sweep;
        if(angle<from || angle>=to) continue;
        const pos=(angle-from)/(to-from)*samples,k=Math.min(samples-1,Math.floor(pos));
        const a=stream[k],b=stream[k+1],mix=pos-k;
        star(g,a.x+(b.x-a.x)*mix,a.y+(b.y-a.y)*mix+a.w*1.8*Math.cos(i*7+t),
          (i%5===0?4.2:1.65)*Math.sin(age*Math.PI));
      }
    }
    g.restore();
  }
}

export function relicAir(g,time,reduced) {
  const t=reduced?0:time,pulse=.5+.5*Math.sin(t*1.65);
  wash(g,0,guard+2,27,26,'#5acfffd4');
  wash(g,0,guard+3,7,11,'#dcffffda');
  wash(g,0,-51,26,53,'#4acfff98');
  wash(g,0,-45,4+pulse*2,46,'#95ffffca');
  wash(g,0,-14,48+pulse*8,48,'#3caeff8a');
  wash(g,0,-9,14,42,'#88eaffab');
  if(reduced) return;
  g.save();
  g.beginPath();
  g.rect(-123,-relicHeight,246,relicHeight-18);
  g.clip();
  for(let i=0;i<3;i++) {
    const a=t*.25+i*TAU/3;
    arc(g,0,hub,radius-10,(radius-10)*vertical,a-.42,a,'#aaeeffba',1.2);
    const [x,y]=orbit(a,radius-10);
    star(g,x,y,(4+2*pulse)*Math.min(1,Math.max(0,(-y-19)/14)));
  }
  g.restore();
  coil(g,t);
  for(let i=0;i<23;i++) {
    const age=(t*(.13+.03*Math.cos(i))+i*.618)%1;
    const x=(24+60*age)*Math.sin(i*41+age*2);
    const y=-16-age*(104+24*Math.cos(i*19));
    const r=Math.sin(Math.PI*age)*(.84+.38*Math.sin(i*18+t*3));
    diamond(g,x,y,r,r*1.9,i%3?ice:ivory);
  }
}
