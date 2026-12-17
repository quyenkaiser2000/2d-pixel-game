import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {libraryStairFlights} from './island-layout.js';

const x=libraryStairFlights[0].x,y=636,pitch=.59;
const ink='#201933',brass='#b58755',gilt='#efc57e',silk='#fff1bf',violet='#bea1ee';
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const ring=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);

// Shallow recess cut into dressed stone. The north wall below the lip
// catches the shadow of the curb. Only its southern bevel reflects the sun.
function foundation(g) {
  const rng=randomFrom(12607);
  const stones=['#8f849c','#938ba3','#a298ad','#847f9c','#a195a7'];
  ellipse(g,'#2519385c',1,2,96,96);
  ellipse(g,ink,0,0,95,95);
  for(let i=0;i<32;i++) {
    const a=(i-.5)*TAU/32,b=a+TAU/32;
    const slab=(r,s)=>[polar(r,a),polar(s,a),polar(s,b),polar(r,b)];
    polygon(g,stones[Math.floor(rng()*stones.length)],slab(81,94));
    polygon(g,'#695d78',slab(80,84));
    line(g,[polar(82,a),polar(94,a)],ink,1.28);
    line(g,[polar(84,a+.015),polar(93,a+.015)],'#dfd0d8',.9);
    line(g,[polar(93,a),polar(93,b)],Math.sin(a)>.1?'#59506e':'#e4d7d3',1.38);
    line(g,[polar(83,a),polar(83,b)],'#c2b3b9',1.27);
    if(i%4===0) continue;
    if(rng()<.5) line(g,[polar(93,a+.04),polar(90,a+.08),polar(87,a+.067),polar(85,a+.1)],'#41385194',.86);
    for(let j=0;j<8;j++) {
      const [u,v]=polar(85+rng()*7,a+rng()*.17);
      g.fillStyle=j%3?'#35305450':'#eedcc681';
      g.fillRect(u,v,.65+rng()*1.86,1);
    }
  }
  const jade=g.createRadialGradient(-16,-18,8,0,0,81);
  jade.addColorStop(0,'#514078');jade.addColorStop(.58,'#3a325d');
  jade.addColorStop(1,'#211e3c');
  ellipse(g,jade,0,0,81,81);
  for(let i=0;i<16;i++) {
    const a=(i+.5)*TAU/16;
    line(g,[polar(29,a),polar(80,a)],'#110d2966',1.18);
    line(g,[polar(31,a+.018),polar(80,a+.012)],'#c8afe937',.86);
  }
  for(let i=0;i<460;i++) {
    const [u,v]=polar(Math.sqrt(rng())*80,rng()*TAU);
    g.fillStyle=i%4?'#130f2456':'#c2b4e445';
    g.fillRect(u,v,rng()*2+.7,.78+rng()*.57);
  }
  for(const [r,c,w] of [[81,ink,4],[80,brass,1.5],[76,ink,2],[74,brass,1.2],[60,ink,4],[60,gilt,1.25],[56,brass,1]])
    ring(g,r,c,w);
  arc(g,0,0,78,78,Math.PI,TAU,'#0e0b219c',3);
  arc(g,0,0,80,80,0,Math.PI,'#f8d69d',1.32);
}

function scroll(g,points,tint=brass,w=1.2) {
  contour(g,points);
  g.strokeStyle=ink;g.lineWidth=w+2;g.stroke();
  g.strokeStyle=tint;g.lineWidth=w;g.stroke();
}

// Eight bronze bindings cross the ring. The narrow tips of the clouds
// tuck under each clasp. Their outside ends key into whole voussoirs.
function bindings(g) {
  const plume=[[4,-4],[8,-10],[13,-8],[10,-5],[6,-7],[10,-15],[17,-12],[16,-6],[20,-4],[25,-5]];
  for(let i=0;i<8;i++) {
    const a=i*TAU/8;
    g.save();g.rotate(a);g.translate(0,-68);
    for(const s of [-1,1]) {
      g.save();g.scale(s,1);
      scroll(g,plume,i%2?'#c29869':'#d9af77');
      scroll(g,[[4,2],[11,0],[15,3],[17,0],[20,-4],[25,-5]],'#bb9071',1);
      line(g,[[18,3],[22,-1],[24,-.5]],'#9a7683',1);
      g.restore();
    }
    const clasp=[[-3,-19],[0,-24],[3,-19],[3,-11],[9,-4],[5,1],[0,10],[-5,1],[-9,-4],[-3,-11]];
    polygon(g,'#665070',clasp);
    polygon(g,'#93727d',[clasp[0],clasp[1],clasp[2],clasp[3],[0,-6],clasp[7],clasp[8]]);
    outline(g,clasp,ink,3.5);outline(g,clasp,gilt,1.23);
    polygon(g,'#987252',[[0,-23],[3,-18],[3,-11],[0,-7]]);
    line(g,[[0,-19],[0,-12]],silk,1.3);
    for(const [r,c] of [[7,ink],[5.75,brass],[4.45,'#453260']]) diamond(g,0,-3,r,r*1.36,c);
    if(i%2===0) {
      const tips=[[0,-9],[-4,-3],[0,3],[4,-3]];
      for(let j=0;j<4;j++) {
        const light=Math.cos(a+Math.PI*(j+.5)*.5);
        polygon(g,light>.8?'#fff1ff':light>0?'#d8aafc':light>-.75?'#9b70dc':'#7649b6',
          [tips[j],tips[(j+1)%4],[0,-2.5]]);
      }
      diamond(g,0,-3,1.25,2.76,silk);
    } else {
      line(g,[[-2,-3],[0,-6],[2,-3],[0,0],[-2,-3]],gilt,1.3);
    }
    g.restore();
  }
}

// Seal-script strokes are kept open and individually readable even where
// the sloping parchment compresses two neighbouring strokes at play scale.
const verse='天上白日山中明月水入大川心入九天';
const marks={
  天:[[[-4,-6],[3,-6]],[[0,-6],[0,-1],[-5,6]],[[-5,-1],[4,-1]],[[0,0],[4,7]]],
  上:[[[0,-7],[0,6]],[[0,-2],[4,-2]],[[-5,6],[5,6]]],
  白:[[[0,-8],[-2,-4]],[[-4,-4],[4,-4],[4,6],[-4,6],[-4,-4]],[[-4,1],[4,1]]],
  日:[[[-4,-6],[4,-6],[4,6],[-4,6],[-4,-6]],[[-4,0],[4,0]]],
  山:[[[0,-8],[0,5]],[[-5,-4],[-5,5],[5,5],[5,-4]]],
  中:[[[-5,-4],[5,-4],[5,3],[-5,3],[-5,-4]],[[0,-8],[0,7]]],
  明:[[[-6,-5],[-2,-5],[-2,4],[-6,4],[-6,-5]],[[-6,0],[-2,0]],[[0,7],[1,2],[1,-6],[5,-6],[5,7],[4,7]],[[1,-2],[5,-2]],[[1,2],[5,2]]],
  月:[[[-3,-7],[4,-7],[4,6],[2,6]],[[-3,-6],[-3,2],[-5,7]],[[-3,-2],[3,-2]],[[-3,2],[3,2]]],
  水:[[[0,-8],[0,6],[-2,5]],[[-5,-2],[-2,-2],[-5,5]],[[4,-4],[1,0],[5,5]]],
  入:[[[-2,-7],[0,-5],[2,2],[5,6]],[[0,-4],[-2,2],[-5,6]]],
  大:[[[0,-8],[0,-1],[-5,6]],[[-5,-2],[5,-2]],[[0,-2],[5,6]]],
  川:[[[-4,-7],[-4,2],[-6,6]],[[0,-5],[0,5]],[[5,-7],[5,7]]],
  心:[[[-5,0],[-6,4]],[[-2,-3],[-2,4],[3,6],[4,3]],[[-1,-7],[1,-4]],[[4,-3],[6,0]]],
  九:[[[-5,-3],[2,-3],[2,6],[5,6],[6,3]],[[-2,-7],[-2,1],[-5,6]]]
};

// Local sheet coordinates follow the sweep of a turned page. Use the
// same map for the ridges of the binding, the seal and the columns of ink.
function page(g,side) {
  g.save();g.scale(side,1);
  const at=(u,v)=>[1+u*(38-4*v),23-44*v-9*Math.sin(u*Math.PI*.91)-u*(3+v*5)];
  const curve=v=>Array.from({length:17},(_,i)=>at(i/16,v));
  const sheet=[...curve(0),...curve(1).reverse()];
  for(const [dy,dx,c,edge] of [[8,4,'#261f34','#17112b'],[6,3,'#694560','#efb967'],[3.5,1.8,'#91697c','#e3af73']]) {
    const board=sheet.map(([a,b])=>[a+dx,b+dy]);
    polygon(g,c,board);
    outline(g,board,edge,1.4);
  }
  const tone=g.createLinearGradient(0,0,37,0);
  tone.addColorStop(0,'#694354');
  tone.addColorStop(.12,'#c38b66');
  tone.addColorStop(.38,side<0?'#fff0be':'#f8db9b');
  tone.addColorStop(.73,'#d5a573');
  tone.addColorStop(1,'#ffe8b2');
  polygon(g,tone,sheet);
  outline(g,sheet,ink,2.4);outline(g,sheet,gilt,1.07);
  line(g,curve(1),silk,1.18);
  for(const v of [.1,.9]) line(g,curve(v),'#6d4146',.96);
  for(let j=0;j<4;j++) {
    const u=.18+.215*j;
    for(let i=0;i<2;i++) {
      const v=.73-i*.306;
      // Counter-mirror the glyphs on the left leaf, so the writing
      // remains upright on both halves of the open manuscript.
      const glyph=marks[verse[(side>0?3-j:4+j)*2+i]];
      for(const stroke of glyph) line(g,stroke.map(([a,b])=>at(u+side*a*.013,v-b*.014)),'#422747',1);
    }
  }
  if(side<0) {
    const chop=[at(.74,.16),at(.89,.16),at(.89,.30),at(.74,.30)];
    polygon(g,'#a33243',chop);
    line(g,[at(.78,.24),at(.84,.24),at(.81,.19)],'#ffdf91',1);
  }
  g.restore();
}

function sutra(g) {
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    scroll(g,[[0,-43],[6,-40],[11,-44],[9,-48],[4,-47],[5,-40],[13,-37],[19,-42],[23,-40],[21,-37],[18,-38]],gilt);
    scroll(g,[[32,-16],[45,-25],[50,-16],[46,-11],[42,-15],[45,-19]],'#ce9a70');
    scroll(g,[[37,-6],[50,-8],[54,1],[50,7],[46,4],[48,1],[50,2]],brass);
    scroll(g,[[3,41],[13,34],[21,38],[17,44],[13,41],[16,38],[26,40],[34,33],[31,29],[28,31]],gilt);
    g.restore();
  }
  wash(g,0,1,55,43,'#180f3aa1');
  for(const s of [-1,1]) page(g,s);
  line(g,[[0,-20],[0,28]],ink,3.5);
  line(g,[[0,-19],[0,28]],gilt,1.36);
  for(const [v,r] of [[-42,5],[28,4],[42,6]]) {
    diamond(g,0,v,r+1,r*1.5+1,ink);
    diamond(g,0,v,r,r*1.5,gilt);
    diamond(g,0,v,r*.66,r,'#795492');
    diamond(g,0,v,r*.3,r*.58,silk);
  }
}

export function seal(g) {
  g.save();g.translate(x,y);g.scale(1,pitch);
  g.lineJoin='round';g.lineCap='round';
  foundation(g);
  bindings(g);
  sutra(g);
  g.restore();
}

export const motionBounds={x:x-88,y:y-54,w:176,h:108};

export function traceStars(g,t) {
  if(!graphics.light) return;
  const alpha=g.globalAlpha,phase=t*TAU/11;
  g.save();
  g.translate(x,y);g.scale(1,pitch);
  g.globalCompositeOperation='lighter';
  wash(g,0,0,29,49,'#ffcd9247');
  for(const angle of [phase,phase+Math.PI]) {
    // The sparks skim the continuous inside fillet. The inset stones
    // catch light at closest approach, with no change to the static seal.
    g.globalAlpha=alpha*.76;
    arc(g,0,0,60,60,angle-.31,angle,'#c8a1ef',1.6);
    arc(g,0,0,60,60,angle-.11,angle,silk,1.4);
    const [u,v]=polar(60,angle);
    wash(g,u,v,12,12,'#db9bffbc');
    diamond(g,u,v,1.65,4.5,silk);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      const p=Math.cos(a-angle);
      if(p<.74) continue;
      g.globalAlpha=alpha*p**22;
      const [cx,cy]=polar(71,a);
      wash(g,cx,cy,11,13,'#b583f7d9');
      diamond(g,cx,cy,2,3.5,violet);
    }
  }
  g.restore();
}
