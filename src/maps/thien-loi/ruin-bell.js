import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {PI,sin,cos}=Math;
const ink='#100f25',gilt='#daae67',glint='#fff2ba',rust='#744431',cold='#a096ff';
const stroke=(g,p,c,w=1)=>outline(g,p,c,w,false);
function facet(g,p,c,w=1.5){
  polygon(g,c,p);outline(g,p,ink,w);
}
function tint(g,r,...colors){
  const m=g.createLinearGradient(-r,0,r,0);
  colors.forEach((c,i)=>m.addColorStop(i/(colors.length-1),c));
  return m;
}
function plate(g,d,c,w=2){
  const p=new Path2D(d);
  if(c){g.fillStyle=c;g.fill(p);}
  if(w){g.strokeStyle=ink;g.lineWidth=w;g.stroke(p);}
}
function cut(g,d,c,w=1.4){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d));
}

// Each voussoir of the broken seat has its own tilt and height. The missing
// stones on the west side leave the bell resting on the edge of its skirt.
function seat(g,rng){
  for(let i=0;i<20;i++){
    if(i===7||i===8||i===10||i===19)continue;
    const a=(i+.5)*PI/10,h=17+rng()*10+12*cos(a);
    const r=125+rng()*11,offset=(i===3?6:0);
    const at=(r,d,z)=>[r*cos(a+d)+offset,.45*r*sin(a+d)-z];
    const p=at(r,-.153,h+2),q=at(r,.153,h-2),u=at(r,-.153,0),v=at(r,.153,0);
    facet(g,[p,q,v,u],i<5?'#30354f':'#444d69');
    facet(g,[p,q,at(82,.14,h-2),at(82,-.14,h+2)],i%3?'#6b7491':'#565e7a');
    stroke(g,[p,q],'#c0c7d9',1.4);
    stroke(g,[at(118,-.15,h+2),at(118,.15,h-2)],ink,2);
    if(i>9||i===0)continue;
    stroke(g,[at(r,-.14,h-4),at(r,.14,h-8)],gilt,2);
    stroke(g,[at(r,-.14,3),at(r,.14,3)],'#171b32',3);
    if(i<=5)jewel(g,...at(r,0,(h-3)*.5),5,4,cold);
  }
}

function rubble(g,x,y,r,rng){
  const h=r*(.48+rng()*.54);
  g.save();g.translate(x,y);g.scale(rng()>.5?1:-1,1);
  ellipse(g,'#0b1127ab',1,1,r*1.15,r*.31);
  const p=[-r,-h*.44],q=[r*.21,-h*.35],u=[r,-h*.76],v=[r*.05,r*.25];
  facet(g,[p,[-r*.24,-h],[r*.5,-h*1.08],u,[r*.83,0],v,[-r*.87,0]],'#454863',1);
  polygon(g,'#242942',[q,u,[r*.83,0],v]);
  polygon(g,'#737e96',[p,[-r*.24,-h],[r*.5,-h*1.08],u,q]);
  stroke(g,[p,q,u],'#93abb9',1);
  g.restore();
}

// Link centres follow the actual length of the sagging chain. Varying the
// visible aperture of alternate links keeps them interlocked at small zooms.
function chain(g,p){
  let carry=0;
  for(let j=1,i=0;j<p.length;j++){
    const [x,y]=p[j-1],u=p[j][0]-x,v=p[j][1]-y,len=Math.hypot(u,v);
    for(;carry<len;carry+=9.8,i++){
      g.save();g.translate(x+u*carry/len,y+v*carry/len);g.rotate(Math.atan2(v,u));
      const r=i%2?1.5:5;
      arc(g,0,0,8,r,0,2*PI,ink,5.8);
      arc(g,0,0,8,r,0,2*PI,'#5c607b',3.3);
      arc(g,0,0,8,r,PI,1.89*PI,i%4?'#9ba6bb':gilt,1.35);
      g.restore();
    }
    carry-=len;
  }
}

// A single bell-local frame for the casting, inscription, crack and glow.
// The broken suspension lug at (19,-209) projects onto the strike at (0,-257).
function lean(g){
  g.translate(12,-47);g.rotate(-.147);
}
const pitch=.44;
function point(a,r,y){
  return [sin(a)*r,y+cos(a)*r*pitch];
}
function rim(r,y){
  return Array.from({length:65},(_,j)=>point((j/64-.5)*PI,r,y));
}
function ring(g,top,bottom,r,s,metal){
  const p=rim(r,top),q=rim(s,bottom);
  facet(g,[...p,...q.slice().reverse()],metal,2.2);
  stroke(g,p,'#fff1be',1.7);
  stroke(g,rim(s,bottom-1.6),'#533135',1.8);
  stroke(g,q,ink,1.6);
}

// Project the returning thunder fret in angular space, narrowing each key
// at the shoulders where it turns away from the light.
function fret(g,y,r){
  for(let i=-6;i<=6;i++){
    const a=i*PI/13,step=PI/13;
    const points=[[-.49,5],[-.49,-6],[.33,-6],[.33,2],[-.17,2],[-.17,-2],[.07,-2]];
    const p=points.map(([f,d])=>point(a+f*step,r,y+d));
    stroke(g,p,ink,4);
    stroke(g,p,i<2?gilt:'#b88756',1.75);
    stroke(g,p.slice(1,3),i<1?glint:gilt,1);
  }
}
function casting(g){
  const skin=tint(g,93,'#1e2942','#5f797d','#355664','#1d3448','#22263c','#141730','#42646c');
  const metal=tint(g,99,'#794438','#ddaa66','#ffe9a4','#bf864d','#815044','#5e3733','#deb87d');
  const throat='M-109 -6 Q-77 -34 -69 -125 Q-64 -168 0 -169 Q64 -168 69 -125 Q77 -34 109 -6';
  plate(g,throat+' A109 48 0 0 1 -109 -6Z',skin,4);
  cut(g,'M-103 -10Q-78 -35 -67 -124Q-61 -154 -29 -160','#96ae9f',2.7);
  for(let i=-5;i<=5;i++){
    const a=i*PI/11;
    const p=[point(a,68,-117),point(a-.05,73,-84),point(a,78,-68),
      point(a+.05,73,-84)];
    facet(g,p,i<0?'#4d706c':'#272b3e');
    stroke(g,p.slice(0,3),i<0?'#a8a681':'#705f52',1.4);
    jewel(g,...point(a,71,-93),3.4,5.5,'#619093');
    const u=point(a,76,-72),v=point(a,90,-38);
    stroke(g,[u,v],ink,4.7);
    stroke(g,[u,v],i<=0?'#ceaa72':'#79554a',1.7);
  }
  for(const [r,y] of [[58,-147],[69,-126],[79,-66],[92,-34],[108,-12]]){
    stroke(g,rim(r,y+5),'#100e248c',8);
    ring(g,y-4,y+3,r+1,r+2,metal);
  }
  for(const x of [-1,1]){
    g.save();g.scale(x,1);
    cut(g,'M60 -149L70 -127L79 -66L94 -34L110 -11',ink,3.8);
    cut(g,'M59 -148L69 -127L78 -66L93 -34L109 -11',x<0?glint:'#926b46',1.5);
    g.restore();
  }
  for(let i=-8;i<=8;i++) {
    const a=i*PI/17,[x,y]=point(a,69,-113);
    ellipse(g,ink,x,y,4*cos(a)+.7,4.6);
    ellipse(g,i<2?gilt:rust,x,y-.5,3.2*cos(a)+.6,3.5);
    ellipse(g,glint,x-.7,y-2,1.4*cos(a),1);
  }
  fret(g,-50,83);
  for(let i=-8;i<=8;i++){
    const a=i*PI/17;
    const p=[point(a-.087,95,-29),point(a,105,-17),point(a+.087,95,-29)];
    facet(g,p,metal,1.4);
    stroke(g,p.slice(0,2),gilt);
  }
  ring(g,-7,1,110,112,skin);
  stroke(g,rim(112,0),'#a2a481',1.6);
  ellipse(g,'#232337',0,-156,45,16);
  arc(g,0,-156,45,16,0,PI,metal,6);
}

function crown(g){
  const brass=tint(g,53,'#885d47',glint,'#ce8c4c','#784132',gilt);
  const torn='M-28 -162Q-35 -186 -21 -199L-10 -201M2 -199L11 -198L19 -187';
  cut(g,torn,ink,11);cut(g,torn,'#495670',7);cut(g,torn,'#9fadbd',2);
  plate(g,'M-35 -155Q-37 -186 -17 -194L-23 -182L-14 -185Q-28 -171 -18 -156Z',brass);
  plate(g,'M34 -155Q36 -176 25 -191L19 -209L13 -195L8 -198L10 -185Q24 -172 18 -156Z',brass);
  cut(g,'M14 -194L19 -207L22 -194',glint,2);
  mirrored(g,side=>{
    const metal=tint(g,side*50,side>0?'#694037':'#855440',gilt,'#8c5032',glint);
    plate(g,'M5 -146Q19 -172 31 -167L53 -187L49 -170L62 -174L42 -151L57 -146L45 -134L30 -138L23 -145L9 -135Z',metal);
    plate(g,'M19 -148L33 -161L30 -153L45 -164L39 -149L54 -146L42 -136L36 -144Z','#35606a');
    cut(g,'M8 -148L23 -162L32 -164L51 -184L48 -171',side<0?glint:gilt,1.6);
    cut(g,'M22 -145L31 -148L42 -144',ink,5);
    cut(g,'M28 -147L34 -146',cold,2.5);
    cut(g,'M50 -143Q69 -140 63 -125Q61 -120 57 -124',ink,4.5);
    cut(g,'M50 -144Q69 -140 63 -125Q61 -120 57 -124',gilt,1.8);
  });
  plate(g,'M-15 -145L-7 -165L0 -185L8 -166L16 -146L0 -127Z',brass);
  jewel(g,0,-153,9,16,cold);
}

const fissure=[[14,-127],[4,-109],[13,-99],[4,-94],[6,-89],[-3,-75],[13,-57],[7,-47],[29,-31],[18,-21],[24,-9],[5,8],[16,19],[6,27],[0,48]];
const splinters=[[[1,-72],[-11,-69],[-23,-54],[-40,-55],[-51,-42]],
  [[24,-32],[41,-33],[48,-45],[62,-42],[69,-52]],
  [[14,17],[-1,11],[-10,16],[-32,10],[-43,13]],
  [[19,-21],[28,-14],[42,-20],[54,-16]]];
function fracture(g){
  // Missing bronze at the mouth reveals the dark inside of the bell, with
  // a second lip catching light just behind the edge of the fracture.
  const west=[[7,-46],[22,-30],[11,-19],[15,-10],[-4,3],[1,12],[-13,22],[-7,31],[-21,46]];
  const east=[[9,-46],[33,-31],[27,-20],[34,-7],[21,6],[29,13],[25,22],[32,29],[26,35],[36,46]];
  facet(g,west.concat(east.slice().reverse()),'#0f0d24');
  stroke(g,west,ink,6);stroke(g,east,ink,6);
  stroke(g,west,'#6c6583',2.7);stroke(g,east,'#b29579',2.5);
  stroke(g,[[1,12],[13,17],[27,13]],'#64518e',3);
  for(const p of [[[4,-110],[17,-106],[10,-97]],[[-3,-73],[13,-66],[11,-57]],[[9,-55],[3,-47],[15,-37]]]){
    facet(g,p,'#26223e');
    stroke(g,p.slice(1),'#87718b',1.3);
  }
  for(const p of [fissure,...splinters]){
    stroke(g,p,ink,p===fissure?5:3);
    stroke(g,p,'#9481ee',p===fissure?2:1.1);
  }
}

const carving=smallSprite(324,269,73,g=>{
  const rand=randomFrom(23491);
  g.lineJoin=g.lineCap='round';
  ellipse(g,ink,0,-6,125,52);
  seat(g,rand);
  for(let i=0;i<21;i++){
    const a=rand()*2*PI;
    rubble(g,122*cos(a),46*sin(a),4+rand()*16,rand);
  }
  wash(g,0,-14,146,74,'#07081bfa');
  // Large wedges support the raised lip. Their upper facets disappear
  // under the casting, their lower ones sit on the fractured plinth.
  for(const [x,y,r] of [[65,23,29],[91,13,17],[26,27,20],[-7,33,24],[-61,33,33],[-91,17,19]]){
    rubble(g,x,y,r,rand);
  }
  wash(g,1,-6,125,51,'#060819f7');
  chain(g,[[-59,-176],[-79,-145],[-85,-120],[-88,-82]]);
  chain(g,[[36,-193],[77,-164],[96,-127],[117,-61],[128,-33]]);
  g.save();lean(g);
  casting(g);crown(g);fracture(g);
  g.restore();
  // Oxide pools in sheltered crevices below the gilded bands.
  g.save();lean(g);
  for(const [a,r,y] of [[-.81,70,-109],[.6,77,-61],[-.52,87,-40],[-.26,97,-27],[.99,105,-13]]){
    const [x,y0]=point(a,r,y);
    for(let i=0;i<34;i++){
      g.fillStyle=i%4?'#2a867a99':'#86a798ad';
      g.fillRect(x+rand()*10-5,y0+rand()*4,1+rand()*1.2,.5+rand()*3);
    }
  }
  g.restore();
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const x=side*(47+rand()*75);
    rubble(g,x,49*Math.sqrt(1-(x/132)**2)+rand()*5,3+rand()*12,rand);
  }
  chain(g,[[134,-24],[123,9],[100,31],[70,37],[48,55],[27,54]]);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<3700;i++){
    g.fillStyle=i%3?'#0f122c48':'#f5ffd743';
    g.fillRect(rand()*294-147,rand()*315-255,.7+rand()*1.8,.4+rand());
  }
},{density:2});

const plasma=smallSprite(224,193,93,g=>{
  g.lineJoin=g.lineCap='round';
  wash(g,11,-27,85,106,'#6336ed96');
  wash(g,10,36,95,37,'#6652efce');
  wash(g,0,-154,33,36,'#8ca9ff9c');
  for(const p of [fissure,...splinters]){
    const width=p===fissure?1:.43;
    for(const [w,c] of [[18,'#5835fc33'],[9,'#6e4bff6b'],[5,'#8a98ff97'],[2.3,'#ecfcff']])
      stroke(g,p,c,w*width);
  }
  for(const [x,y] of [[5,-73],[21,-31],[9,10],[1,47]]){
    wash(g,x,y,14,14,'#7299ffcf');
    diamond(g,x,y,3,5,'#c8feff');
  }
},{density:1.5});
const ground=smallSprite(362,94,94,g=>{
  wash(g,5,0,172,85,'#050923ef');
  ellipse(g,'#090d25a6',4,1,142,64);
},{density:1});

export function drawRuinBell(g,p,t,reduced,pulse=0){
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows)ground(g,0,0);
  carving(g,0,0);
  if(graphics.light){
    const power=reduced?.34:Math.min(1,.36+.08*sin(t*2.7)+.04*cos(t*5.61)+pulse*.86);
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=power;
    lean(g);plasma(g,0,0);
    if(!reduced&&pulse>.05){
      g.globalAlpha*=pulse;
      wash(g,19,-209,48,45,'#7568ffee');
      diamond(g,19,-209,31,2,'#acdeff');
      diamond(g,19,-209,3,29,'#c9ecff');
    }
  }
  g.restore();
}
