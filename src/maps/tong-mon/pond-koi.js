import {ellipse} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,contour,TAU,wash} from './inlay-art.js';

// Convert artist-authored map offsets to the horizontal water plane once.
// Length, heading, fin strokes and wakes all use this same metric.
export const koiPitch=.6;
export function pondFish(palette,scale,beats,phase,points) {
  return {palette,scale,beats,phase,route:points.map(([x,y])=>[x,y/koiPitch])};
}

// A periodic cubic B-spline has continuous velocity and curvature even as
// the clock crosses the final knot. Its derivative gives the true bearing.
function course(route,u) {
  const i=Math.floor(u),b=u-i,a=1-b,n=route.length,j=(i%n+n)%n;
  const p=route[(j+n-1)%n],q=route[j],r=route[(j+1)%n],s=route[(j+2)%n];
  const k=a*a*a,l=4-6*b*b+3*b*b*b,m=4-6*a*a+3*a*a*a,h=b*b*b;
  const x=(k*p[0]+l*q[0]+m*r[0]+h*s[0])/6;
  const y=(k*p[1]+l*q[1]+m*r[1]+h*s[1])/6;
  const da=.5*a*a,db=.5+a*b,dc=.5*b*b;
  const dx=da*(q[0]-p[0])+db*(r[0]-q[0])+dc*(s[0]-r[0]);
  const dy=da*(q[1]-p[1])+db*(r[1]-q[1])+dc*(s[1]-r[1]);
  return {x,y,heading:Math.atan2(dy,dx),speed:Math.hypot(dx,dy)};
}

const dive=(cycle,phase)=>.5+.31*Math.sin(3*cycle+phase)+.19*Math.sin(5*cycle-phase);

export function koiPose({route,scale,phase,beats},t) {
  const cycle=TAU*t/(2*route.length);
  let u=t/2;
  const nose=course(route,u);
  const beat=beats*cycle+phase+.68*Math.sin(7*cycle+phase)+.38*Math.sin(3*cycle);
  const effort=.36+Math.min(1,nose.speed/43)*.52+.12*Math.cos(7*cycle+phase);
  const depth=dive(cycle,phase);
  // Trace the path backwards by distance, not by fixed time. Each link keeps
  // its length as the fish coasts. A muscle wave travels down to the fork.
  let {x,y}=nose;
  const spine=[];
  for(let i=0;i<=20;i++) {
    const guide=i===0?nose:course(route,u);
    const bend=effort*(.035+.63*(i/20)**1.75)*Math.sin(beat-i*.31);
    const angle=guide.heading+bend,dx=Math.cos(angle),dy=Math.sin(angle);
    spine.push({x,y,dx,dy});
    x-=2*scale*dx;
    y-=2*scale*dy;
    u-=2*scale/guide.speed;
  }
  return {spine,depth,beat,effort,scale};
}

// Pigment, reflective scales and the translucent edges of the fins.
const colors={
  sun:{
    flank:'#db783c',belly:'#ffa953',back:'#ffda80',silk:'#fff4cc',
    spot:'#cb3d20',tip:'#ff6c2a',shade:'#84352f',ray:'#ffd47a',veil:'#ffab44aa',aura:'#fe902b49'
  },
  moon:{
    flank:'#6466ae',belly:'#959fdf',back:'#d0e6ff',silk:'#f3ffff',
    spot:'#484496',tip:'#8476d5',shade:'#313667',ray:'#aee6ff',veil:'#998affab',aura:'#988aff55'
  },
  cinnabar:{
    flank:'#b03d24',belly:'#ff8853',back:'#ffbb78',silk:'#fff8cf',
    spot:'#b61d21',tip:'#ff4c21',shade:'#772638',ray:'#ffcd66',veil:'#ff9348bf',aura:'#ff964038'
  },
  jade:{
    flank:'#117469',belly:'#5ac898',back:'#bbffc7',silk:'#fffde3',
    spot:'#086563',tip:'#159777',shade:'#134650',ray:'#f9df86',veil:'#74e8bfaf',aura:'#7dffab43'
  },
  amber:{
    flank:'#bb5521',belly:'#ffa536',back:'#ffe786',silk:'#fffbd6',
    spot:'#cb5619',tip:'#ffae19',shade:'#703231',ray:'#ffe98c',veil:'#ffb638c4',aura:'#ffd1624a'
  },
  sapphire:{
    trim:'#82fcff',
    flank:'#3064b0',belly:'#65bfff',back:'#97f4ff',silk:'#f3ffff',
    spot:'#12317c',tip:'#2588f1',shade:'#10265a',ray:'#b4fbff',veil:'#6ebdffc9',aura:'#48ceff66'
  },
  silver:{
    trim:'#ffd581',
    flank:'#7894cd',belly:'#c8e7ff',back:'#f6fcff',silk:'#fffdf1',
    spot:'#283d88',tip:'#6088ce',shade:'#253473',ray:'#ffe7a0',veil:'#addaffcc',aura:'#95cfff56'
  }
};

function paint(g,points,fill,edge,width=.6) {
  contour(g,points,true);
  g.fillStyle=fill;
  g.fill();
  if(edge) {g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
}

function thread(g,points,color,width) {
  contour(g,points);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

// Both the markings and the fin roots ride on the moving spine.
// The local normal changes from the gill cover to the tail.
function onSpine({spine,scale}) {
  return (u,v)=>{
    const i=Math.floor(u),p=spine[i],q=spine[i+1]??p,t=u-i;
    const dx=p.dx+(q.dx-p.dx)*t,dy=p.dy+(q.dy-p.dy)*t;
    // The rounded trunk keeps some height in side view. At the tail
    // the fins lie almost flat and take the full foreshortening.
    const side=v*scale*(1+.24*dx*dx*Math.min(1,Math.max(0,(14-u)/5)));
    return [p.x+(q.x-p.x)*t-dy*side,p.y+(q.y-p.y)*t+dx*side];
  };
}

function fins(g,at,{beat,effort},c) {
  for(const side of [-1,1]) {
    const p=(u,v)=>at(u,v*side);
    const fan=1+.12*Math.sin(beat-1.6+side*.41);
    const tip=6.5+.7*effort*Math.sin(beat+.25*side);
    // The two silk lobes have a shared base and stream behind the tail beat.
    const end=19.35+.58*side*Math.cos(beat-1.1);
    paint(g,[p(10.8,.2),p(13,2),p(15,5.3*fan),p(17.7,6.1*fan),p(end,tip),
      p(end-.25,4.25),p(16.5,1.2),p(15,-.35),p(12,-.65)],c.veil,c.ray+'ca',.56);
    paint(g,[p(11.4,0),p(14,1.1),p(16.6,3.6*fan),p(end-.2,tip-.15),
      p(17.5,4.8*fan),p(15,4.6*fan)],c.silk+'b7');
    thread(g,[p(12,.48),p(14.8,3.8*fan),p(17,4.65*fan),p(end,tip)],c.silk,.62);
    thread(g,[p(13,.3),p(15.5,1.8),p(end-1,tip-2.7)],c.ray,.5);
    // Small pelvic fins follow the broad, slower paddling of the pectorals.
    paint(g,[p(6.8,2.3),p(8.8,6),p(10.2,5.8),p(9.1,1.9)],c.ray+'bf',c.silk+'ad');
    const flap=Math.sin(beat-.9+side*.34);
    const reach=8.4+flap*1.1,tipU=7.55-.65*flap;
    paint(g,[p(3.5,3),p(4.2,reach-.35),p(6,reach+.45),p(tipU,reach-.4),
      p(tipU-.75,6),p(6,3.5)],c.veil,c.silk+'dc',.56);
    thread(g,[p(4.15,4),p(4.95,reach),p(6,reach)],c.silk,.85);
    thread(g,[p(4.7,4),p(5.45,reach-1.62),p(tipU-.15,reach-.6)],c.ray,.54);
  }
}

const profile=[[0,1.1],[.7,2.94],[2,4.05],[4,5.1],[5.8,4.97],[8.4,3.75],
  [10,2.42],[11.8,1.58],[13.1,1.1],[13.7,.45]];
function body(g,at,hull,c,{spine,depth,beat}) {
  paint(g,hull,c.flank,c.shade,.83);
  g.save();g.clip();
  // The pale dorsal band follows the same bends as the body's silhouette.
  const band=(size,offset,color)=>{
    const edge=s=>profile.map(([u,v])=>at(u,v*(s*size+offset)));
    paint(g,[...edge(-1),...edge(1).reverse()],color);
  };
  // Keep the highlight facing the skylight as the fish turns around.
  const light=.55*spine[4].dy-.83*spine[4].dx;
  band(.88,.1*light,c.belly);
  band(.65,.22*light,c.back);
  const patch=(color,...uv)=>paint(g,uv.map(([u,v])=>at(u,v)),color);
  patch(c.silk,[.75,2],[0,0],[.5,-4],[2.5,-4.5],[4,-3],[3,1],[4,4],[2,4.8]);
  if(c.trim) {
    // A bright blade between two blue markings echoes the sword court crest.
    patch(c.spot,[1.1,-.12],[2.3,-2.8],[4.4,-1.8],[3,.05],[4.1,2.25],[2.1,2.72]);
    patch('#ffd478',[.7,0],[2.5,-1.5],[3.91,0],[2.5,1.5]);
  } else if(c===colors.sun || c===colors.cinnabar || c===colors.amber) {
    patch(c.spot,[1.1,-.3],[1.6,-2.2],[3.2,-2.6],[3.6,-.5],[3.2,1.5],[2,1.98]);
    patch(c.tip,[1.28,-.75],[2.1,-2.46],[3.3,-1.72],[3,.18],[2,.66]);
  } else {
    patch(c.spot,[1.8,-2.5],[3,-1],[4.1,-2.5],[3.7,2.3],[2.7,2.8],[3.2,.5]);
    patch(c.ray,[1.4,-.6],[2.1,-1.4],[3,0],[2.3,1.4]);
  }
  patch(c.silk,[4,-5],[5.7,-2],[6.9,-3.3],[8,-1.8],[7.4,1.7],[6.4,5],[4.9,5],[5.1,1.2]);
  patch(c.spot,[4.1,5.2],[4.35,2.5],[5.6,.5],[6.5,1.9],[6,5.22]);
  patch(c.tip,[5.4,-3.5],[6.3,-5],[8.8,-3.34],[9.05,.56],[8,1.89],[7.4,-.6],[6,-.7]);
  patch(c.silk,[9,-3],[10,-3.3],[11.7,-1.4],[11.4,2],[9.5,3.1],[10,1.6]);
  patch(c.tip,[10.7,1.34],[11.6,-1.81],[12.8,-.85],[12,1.8]);
  for(const s of [-1,1]) {
    const side=a=>profile.map(([u,v])=>at(u,v*s*a));
    paint(g,[...side(1.1),...side(.64+.16*light*s).reverse()],'#261f524d');
  }
  // A short dorsal fin and staggered rows of scales catch the light.
  thread(g,[at(4,.3),at(6,.47),at(8.5,.45),at(10.6,.2)],c.shade+'9a',1.35);
  thread(g,[at(4,0),at(6.6,.65*light),at(8.4,.41*light),at(10.7,0)],c.silk,1.03);
  if(c.trim) {
    thread(g,[at(4.3,-1),at(6,-2.65),at(8,-2.25),at(9.7,-1)],c.trim,1.22);
    thread(g,[at(5,.75),at(7,.9),at(9,.37)],c.trim,.86);
  }
  for(const [u,v] of [[3.8,-2.4],[4.6,-2.75],[5.5,-2],[6.45,-2.65],[7.4,-1.8],[8.6,-1.18],[7,1.74],[8.3,2.3],[9.4,1.26]]) {
    thread(g,[at(u,v-.6),at(u+.4,v),at(u,v+.6)],c.silk+'d6',.58);
  }
  if(graphics.light) {
    const u=5.4+2.7*Math.sin(beat);
    thread(g,[at(u,light),at(u+.75,light*1.7),at(u+1.5,light*1.3)],'#ffffffce',.95);
  }
  g.globalAlpha*=depth*.21;
  g.fillStyle='#224676';
  contour(g,hull,true);g.fill();
  g.restore();
}

function head(g,at,c) {
  for(const side of [-1,1]) {
    const p=(u,v)=>at(u,v*side);
    thread(g,[p(3.05,1.66),p(3.7,3.04),p(3.1,4.3)],c.shade+'b0',.7);
    thread(g,[p(3,1.82),p(3.53,3.1),p(3,4.07)],c.silk,.59);
    const [x,y]=p(1.56,3.12);
    ellipse(g,c.ray,x,y,1.07,1.1);
    ellipse(g,'#161933',x,y,.81,.88);
    ellipse(g,'#fffbdd',x-.2,y-.21,.32,.34);
    thread(g,[p(.33,1.58),p(.1,3.23),p(1.18,4.8)],c.silk+'ce',.55);
  }
  thread(g,[at(.33,-1.19),at(0,0),at(.33,1.19)],c.shade,.65);
  thread(g,[at(1.4,-1.2),at(2.5,-1.97),at(3,-1.5)],c.silk+'dd',.65);
}

function drawKoi(g,pose,c) {
  const {depth,scale,spine}=pose,at=onSpine(pose);
  const hull=[...profile.map(([u,v])=>at(u,v)),...profile.map(([u,v])=>at(u,-v)).reverse()];
  const {x,y}=spine[4];
  g.save();
  g.translate(2.4-depth,6.7-3*depth);
  paint(g,hull,'#040d2d47','#0b132f24',2.6);
  g.restore();
  if(graphics.light) wash(g,x,y,21*scale,17*scale,c.aura);
  g.save();
  g.globalAlpha*=.98-depth*(c.trim ? .1 : .18);
  fins(g,at,pose,c);
  body(g,at,hull,c,pose);
  head(g,at,c);
  g.restore();
}

// A short bow wave spreads from the place the snout actually visited.
// Near the bottom the fish only cast a shadow, leaving the surface quiet.
function wake(g,{route,phase,beats},t) {
  const period=2*route.length,interval=period/beats;
  const pulse=t/interval+phase,age=pulse-Math.floor(pulse);
  const start=t-age*interval;
  const proximity=Math.max(0,1-dive(TAU*start/period,phase)*1.8);
  if(!proximity) return;
  const {x,y,heading,speed}=course(route,start/2);
  const r=3.6+14*age*(2-age);
  g.save();
  g.translate(x,y);
  g.rotate(heading);
  g.globalAlpha*=proximity*Math.sin(Math.PI*age)*(1-age)*Math.min(1,speed/31);
  for(const s of [-1,1]) {
    const a=s*1.35;
    arc(g,0,0,r,r,a-.52,a+.52,'#152850bf',1.5);
    arc(g,0,0,r+.65,r+.65,a-.48,a+.37,'#bce4ffdc',.79);
    arc(g,0,0,r-2,r-2,a-.09,a+.43,'#84aeff88',.6);
  }
  g.restore();
}

export function drawPondKoi(g,x,y,fish,t,reduced) {
  g.save();
  g.translate(x,y);
  g.scale(1,koiPitch);
  g.lineJoin='round';
  g.lineCap='round';
  for(const koi of fish) {
    drawKoi(g,koiPose(koi,t),colors[koi.palette]);
    if(!reduced) wake(g,koi,t);
  }
  g.restore();
}
