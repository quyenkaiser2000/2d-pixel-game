import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
export {drawRidges} from './ridges.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {shine} from './fire-art.js';

const {sin,cos,PI}=Math;
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const mix=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];
const ink='#130f20';

// A hot seam cuts across the cooling joints. Trace the dark socket first
// and leave two short exposed lengths of the incandescent core.
function seam(g,points,width){
  for(const [w,c] of [[4,ink],[7,'#ff482729'],[2.2,'#aa3728'],[1,'#ef702a']])
    line(g,points,c,w*width);
  const a=points[2],b=points.at(-3);
  for(const p of [a,b])wash(g,...p,13*width,11*width,'#ff571a7c');
  line(g,points.slice(1,3),'#ffca5d',width);
  line(g,points.slice(-4,-2),'#ffa334',width);
}

// Front, light-facing and shaded facets share all of their corner points.
// A spalled edge exposes a slender second plane below each break.
const sides=['#45394e','#30253e','#21192f'];
const edges=['#96818e','#796780','#b85f43'];
function face(g,a,b,c,d,side,rand){
  const point=(u,v)=>mix(mix(a,b,u),mix(d,c,u),v);
  const dark=rand()>.56;
  polygon(g,sides[side],[a,b,c,d]);
  polygon(g,dark?'#120f246e':'#cd9ea523',[a,b,point(.26,.76),d]);
  polygon(g,'#130c217a',[b,c,d,point(.71,.52)]);
  // Long glassy shears remain parallel to the local axis of the column.
  for(let j=0;j<8;j++){
    const u=rand()*.87,v=rand()*.63;
    const end=v+rand()*(1-v);
    polygon(g,j%3?'#10091d60':'#cebdde44',[point(u,v),point(u+.02+rand()*.11,v+.14),
      point(u+.07,end),point(u,end-.07)]);
  }
  const chip=point(.16+rand()*.37,.06+rand()*.21);
  polygon(g,side===2?'#a15547':'#7e6572',[a,b,point(.77,.08),chip]);
  polygon(g,side===2?'#f697534c':'#c5a8af51',[a,chip,d]);
  line(g,[a,d],edges[side],1.05);
  line(g,[a,mix(a,d,.15+rand()*.36)],side===2?'#ffc078a0':'#e9ccd790',.8);
  const joint=[a,point(.31,.025),point(.58,.08),point(.76,.02),b];
  line(g,joint,ink,1.5);
  line(g,[joint[2],point(.49,.28),point(.57,.35),point(.45,.62)],'#120d21bb',.95);
  for(let i=0;i<9;i++){
    const [u,v]=point(rand(),rand());
    g.fillStyle=i%3?'#0b071b6b':'#fab77b61';g.fillRect(u,v,1.3*rand()+.6,rand()*1.8+.5);
  }
}

function crown(g,rim,r,rand){
  const [a,b,c,d,e,f]=rim,k=mix(a,d,.24+rand()*.41);
  polygon(g,'#64546a',rim);
  polygon(g,'#817287',[a,b,k,f]);
  polygon(g,'#976554',[f,k,d,e]);
  polygon(g,'#3e324d',[c,d,k]);
  const fault=[mix(f,e,rand()),k,mix(k,c,.5),mix(b,c,.63)];
  line(g,fault,'#231729',1.35);
  line(g,[a,b,c,d],'#ad877c',1.6);
  line(g,[a,mix(a,b,.67)],'#e6c0a1',1);
  line(g,[mix(c,d,.54),d,e],'#ffac68aa',.9);
  for(let i=0;i<11;i++){
    const [u,v]=mix(mix(f,e,rand()),mix(b,c,rand()),rand());
    g.fillStyle=i%3?'#1f182c8a':'#edc4a594';g.fillRect(u,v,1+rand()*r*.15,.7);
  }
}

const hex=[[-1,0],[-.42,.87],[.38,.95],[1,.1],[.61,-.82],[-.38,-1]];
function column(g,x,y,r,h,lean,rand,hot){
  const taper=.63+rand()*.23,tilt=(rand()-.5)*.79;
  const cap=hex.map(([u,v])=>[x+lean+r*u*taper,y-h+r*(v*.39*taper+u*tilt+rand()*.11)]);
  const base=hex.slice(0,4).map(([u,v])=>[x+r*u,y+r*v*.35]);
  // Build all four visible arrises together. Faults may dip, but can
  // never open gaps in the underlying rock or cross another course.
  const rings=[cap],n=Math.max(1,Math.round(h/40+rand()*.64));
  for(let j=1;j<n;j++){
    const shift=r*(rand()-.5)*.21;
    rings.push(base.map((p,i)=>{
      const [u,v]=mix(cap[i],p,(j+rand()*.44-.22)/n);
      return [u+shift+(rand()-.5)*r*.12,v];
    }));
  }
  rings.push(base);
  const profile=[...rings.map(row=>row[0]),base[1],base[2],...rings.map(row=>row[3]).reverse(),cap[4],cap[5]];
  polygon(g,ink,profile);outline(g,profile,ink,2);
  for(let j=n;j>0;j--){
    const lower=rings[j],upper=rings[j-1];
    for(let i=0;i<3;i++)face(g,upper[i],upper[i+1],lower[i+1],lower[i],i,rand);
  }
  // Cool at the crown, in deep occlusion at the foot with a narrow
  // copper reflection where the next seam lights up the right flank.
  g.save();g.beginPath();
  for(const p of profile)g.lineTo(...p);
  g.clip();
  const shadow=g.createLinearGradient(x,y-h,x,y);
  shadow.addColorStop(0,'#9e94cd21');shadow.addColorStop(.57,'#1d112440');
  shadow.addColorStop(1,'#100918eb');
  g.fillStyle=shadow;g.fillRect(x-r+Math.min(0,lean)-r*.24,y-h-r,3*r+Math.abs(lean),h+2*r);
  wash(g,x+r,y-h*.24,r*.72,h*.62,'#df431e67');
  g.restore();
  crown(g,cap,r,rand);
  if(!hot)return;
  const cut=[mix(cap[1],cap[2],.36+rand()*.48)];
  for(let j=1;j<=n;j++){
    const ring=rings[j],p=mix(ring[1],ring[2],rand()*.63+.14);
    const q=mix(cut.at(-1),p,.47);
    q[0]+=r*(rand()-.5)*.37;
    cut.push(q,mix(q,p,.44),p);
    if(j!==n)cut.push(mix(p,ring[rand()>.5?1:2],.83));
  }
  seam(g,cut,Math.min(1.27,r/24));
  return cut[2];
}

// Low broken plates collect around each exposed crystal socket.
function chip(g,x,y,r,rand){
  const h=r*(.35+rand()*.77),s=(rand()-.5)*r;
  const a=[x-r,y],b=[x-r*.51+s,y-h*.87],c=[x+r*.32+s,y-h];
  const d=[x+r,y-h*.28],e=[x+r*.42,y+r*.34],f=[x-r*.61,y+r*.24],k=mix(a,d,.67);
  polygon(g,ink,[a,b,c,d,e,f]);outline(g,[a,b,c,d,e,f],ink,.95);
  polygon(g,'#362a42',[a,k,e,f]);polygon(g,'#5a4860',[a,b,c,k]);
  polygon(g,'#824f46',[c,d,k]);line(g,[b,c],rand()<.4?'#d28556':'#968095',.88);
}

// Tiny inclusions and changes of refractive plane inside the central
// facet leave a honey-coloured core below a pale angled termination.
function shard(g,x,y,w,h,lean){
  const a=[x+lean,y-h],b=[x+lean*.76-w,y-h*.71],c=[x+lean*.8+w*.87,y-h*.76];
  const d=[x+lean*.6-w*.18,y-h*.58],e=[x-w*.91,y-2],f=[x+w,y],k=[x-w*.22,y+w*.46];
  const shape=[a,c,f,k,e,b],m=mix(b,e,.71),p=mix(d,k,.46),q=mix(c,f,.59);
  polygon(g,'#70182c',shape);outline(g,shape,ink,1.8);
  polygon(g,'#c44823',[a,c,d]);polygon(g,'#ffd35d',[a,b,d]);
  polygon(g,'#f77a19',[b,d,k,e]);polygon(g,'#ba2a23',[d,c,f,k]);
  polygon(g,'#f25713',[c,q,p,d]);polygon(g,'#ff9e21',[q,p,k]);
  polygon(g,'#ffdd69',[b,p,m]);polygon(g,'#fff5ab',[mix(a,b,.46),b,d]);
  polygon(g,'#eb3918',[m,p,k,e]);polygon(g,'#ac1c29',[e,mix(m,p,.5),k]);
  line(g,[b,a,mix(a,c,.72)],'#fff5b3',1.2);
  line(g,[c,d,mix(d,k,.61)],'#ffdf68',.95);
  line(g,[d,p,mix(m,e,.81)],'#fffac5',.87);
  if(w>6){
    polygon(g,'#fff584a6',[mix(b,d,.31),mix(b,d,.48),mix(m,p,.35)]);
    polygon(g,'#59132970',[c,mix(d,c,.76),p,q]);
    polygon(g,'#ffab3d',[mix(m,e,.29),mix(m,p,.48),k]);
    line(g,[b,mix(b,e,.52)],'#fff6be',.85);
    line(g,[m,mix(m,d,.29),p,mix(p,q,.83)],'#ffbb55',.88);
    for(let j=1;j<8;j++){
      const [u,v]=mix(mix(b,d,.47+.4*sin(j*17)),p,j/8);
      g.fillStyle=j%2?'#fff8ac':'#be401c';g.fillRect(u,v,1,1.3);
    }
  }
  return d;
}

// Arrange the geode in depth: low broken terraces, one high split mass,
// then rubble and small exposed growths in the lee of the front columns.
function outcrop(id){
  const hand=id%2?1:-1;
  let vent;
  const paint=smallSprite(238,220,32,g=>{
    const rand=randomFrom(id*13759+1457);
    g.lineJoin='round';
    wash(g,4,-7,112,29,'#0c081380');
    const lean=hand*(6+rand()*19),x=hand*(rand()*30-25);
    // Match the split at the summit to the surviving strata. Some stocks
    // have a broken, low shoulder, others split into a pair of tall blades.
    const split=id%4;
    const high=(154+rand()*18)*(split===1?.8:1);
    for(const s of [-1,1]){
      const shoulder=s===hand;
      const h=high*([shoulder?.45:.69,shoulder?.85:.56,shoulder?.31:.52,shoulder?.29:.82][split]+rand()*.15);
      column(g,54*s,-20,34,h,lean*.54,rand,s===1);
      column(g,78*s,-14,21,Math.min(h*.85,26+rand()*67),lean*.41,rand,false);
    }
    column(g,x-34*hand,-16,29,high*((split===0?.42:.7)+.21*rand()),lean*.82,rand,false);
    vent=column(g,x,-13,37+rand()*6,high,lean,rand,true);
    // A shoulder surviving on one side, a talus slope on the other.
    // Keep the gap below the tallest vein visible between them.
    for(const s of [-1,1]){
      const ridge=s===hand;
      const peak=ridge?55+rand()*36:17+rand()*23;
      column(g,s*(35+rand()*27),-7,22+rand()*11,peak,lean*peak/high,rand,ridge);
      column(g,84*s,-8,13+rand()*8,peak*(.16+rand()*.55),lean*.17,rand,false);
      column(g,(17+rand()*21)*s,3,13+rand()*7,peak*(.18+rand()*.42),lean*.14,rand,false);
    }
    wash(g,0,0,100,21,'#100a19aa');
    for(let j=0;j<17;j++){
      const u=(rand()-.5)*173;
      chip(g,u,3+rand()*6-10*(u/98)**2,7+rand()*16,rand);
    }
    for(let j=0;j<12;j++){
      const u=rand()*180-90;
      chip(g,u,9+rand()*4-10*(u/98)**2,3+rand()*8,rand);
    }
    wash(g,0,10,99,19,'#180e1bc1');
    const v=(rand()-.5)*63;
    if(id%3!==1){
      for(let j=-1;j<=1;j++)shard(g,v+j*5,8,2+rand()*2,6+rand()*10,j*5);
      wash(g,v,6,22,13,'#ef462b52');
    }
    for(let j=0;j<25;j++){
      const u=rand()*186-93;
      chip(g,u,11+rand()*10-15*(u/100)**2,1+rand()**2*10,rand);
    }
    chip(g,v,11,5,rand);
  },{density:2});
  return (g,t)=>{
    paint(g,0,0);
    // Only the upper shoulder of the main joint is exposed at every
    // angle. Lower veins remain behind the nearer broken stones.
    shine(g,...vent,24,35,.21+.105*sin(t*2.13+id));
    shine(g,0,-18,51,34,.17+.079*cos(t*1.68));
  };
}
const needles=Array.from({length:12},(_,id)=>outcrop(id));
export function drawBasalt(g,p,t){
  g.scale(p.width/220,1.44*p.size/228);
  needles[(p.variant+Math.floor(p.size/2))%needles.length](g,t);
}

function geode(id){
  let eye;
  const paint=smallSprite(104,86,24,g=>{
    const rand=randomFrom(813+id*975);
    const broken=id===4||id===7;
    g.lineJoin='round';
    wash(g,0,1,50,18,'#0e0b17b3');
    for(let j=-2;j<=2;j++)chip(g,j*14,-4,11+rand()*7,rand);
    for(const s of [-1,1]){
      const x=s*(19+rand()*5);
      if(id%3!==1)shard(g,x,-6,4+rand()*2,11+rand()*14,s*13);
      shard(g,12*s,-3,7+rand()*3,16+rand()*(broken?14:36),(6+rand()*11)*s);
    }
    const lean=(id%2?1:-1)*(3+rand()*22);
    if(broken){
      chip(g,3,0,23,rand);
      eye=shard(g,id===4?-12:13,-1,6+rand()*3,24+12*rand(),lean*.67);
      for(let i=-2;i<=2;i++)shard(g,10*i,4,3+rand()*3,8+rand()*17,6*i);
    }else eye=shard(g,1,0,9+rand()*4,34+id%4*10+10*rand(),lean);
    wash(g,0,-4,38,20,'#4c0d2396');
    for(let j=-3;j<=3;j++)chip(g,j*10,6-j*j,6+rand()*7,rand);
    for(const s of [-1,1])shard(g,s*(8+rand()*8),7,4+rand()*2,11+rand()*11,s*9);
    for(let j=-4;j<=4;j++)chip(g,j*9,12-j*j*.82,3+rand()*5,rand);
    for(let j=0;j<10;j++)ellipse(g,j%2?'#a34e33':'#211525',rand()*74-37,9+rand()*7,1.9,1);
  },{density:2});
  return (g,t,reduced)=>{
    paint(g,0,0);
    const [x,y]=eye;
    shine(g,x,y,26,36,.27+.11*cos(t*1.71+id));
    shine(g,0,-6,45,22,.29+.13*sin(t*2.1));
    if(reduced||!graphics.particles)return;
    const alpha=g.globalAlpha;
    for(let j=0;j<4*graphics.particles/100;j++){
      const life=(t*(.27+j*.023)+j*.412+id*.19)%1;
      const u=x+sin(j*37+id)*16+sin(id+j*27+life*4)*life*9;
      const v=y+(1-life)*22-life*(28+11*sin(j*83));
      g.globalAlpha=alpha*sin(PI*life);
      g.fillStyle=j%2?'#ff8144':'#ffe497';
      g.fillRect(u,v,1.45,2.35);
    }
    g.globalAlpha=alpha;
  };
}
const veins=Array.from({length:8},(_,i)=>geode(i));
export function drawOre(g,p,t,reduced){
  g.scale(p.size/80,p.size/80);
  shine(g,0,-7,61,32,.47);
  veins[(p.variant+Math.floor(p.x/24))%veins.length](g,t,reduced);
}
