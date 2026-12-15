import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,TAU,wash} from './inlay-art.js';
import {artFrame,artTime,createArtCache} from '../../engine/art-cache.js';
// Redraw a quarter step apart from the other animated pieces.
const instrumentLane=0;

const pitch=.57, elevation=Math.sqrt(1-pitch*pitch), center=80;
const project=([x,depth,z])=>[x,depth*pitch-z*elevation];
const viewDepth=([,depth,z])=>depth*elevation+z*pitch;
const brass={back:['#283c51','#746d67','#a99a7b'],front:['#44363b','#c5a170','#fff0bc']};
const silver={back:['#25394f','#54828d','#91b6af'],front:['#2f4b5a','#8fd7da','#ddfff1']};

export function drawAstrolabeInlay(ctx,{x,y,rx,ry}) {
  ellipse(ctx,'#324e6480',x+1,y+2,rx,ry);
  ellipse(ctx,'#a1aba2',x,y,rx-1,ry-1);
  ellipse(ctx,'#4e7183',x,y,rx-3,ry-3);
  ellipse(ctx,'#5c8293',x,y,rx-9,ry-7);
  arc(ctx,x,y,rx-11,ry-8,0,TAU,'#ccb68b',1.4);
  arc(ctx,x,y,rx-17,ry-12,0,TAU,'#b7caca',1);
  arc(ctx,x,y,rx-4,ry-4,0,Math.PI,'#304f66',2);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32,u=Math.cos(a),v=Math.sin(a),major=i%4===0;
    detailLine(ctx,x+u*(rx-6),y+v*(ry-5),x+u*(rx-(major?16:10)),y+v*(ry-(major?12:7)),
      major?'#e1ca97':'#96aeb1');
    if(major) diamond(ctx,x+u*(rx-20),y+v*(ry-15),3.3,2,'#dbc698');
  }
  for(const points of [[[.73,.12],[.46,.50],[.18,.63],[.31,.42]],
    [[-.68,-.16],[-.50,-.54],[-.30,-.39],[-.16,-.60]]]) {
    const stars=points.map(([u,v])=>[x+u*(rx-11),y+v*(ry-8)]);
    outline(ctx,stars,'#a9ced28e',.8,false);
    for(const [px,py] of stars) diamond(ctx,px,py,1.9,1.35,'#f0e4ad');
  }
}

let pedestal,crystalGlow,socketGlow;

function stoneCourse(ctx,rx,ry,top,drop,colors) {
  const [face,side,edge,rim]=colors;
  const upper=beveled(0,top,rx,ry,rx*.28), lower=upper.map(([x,y])=>[x,y+drop]);
  for(const i of [2,3,4,5,6]) polygon(ctx,i===4?face:side,
    [upper[i],upper[i+1],lower[i+1],lower[i]]);
  polygon(ctx,rim,upper);
  outline(ctx,upper.slice(2,8),edge,1.15,false);
  outline(ctx,lower.slice(3,7),'#263e50',1.4,false);
}

function makePedestal() {
  const image=canvas(74,64),ctx=image.getContext('2d');
  ctx.translate(36,45);
  ellipse(ctx,'#233d5460',5,3,31,13);
  stoneCourse(ctx,26,11,-4,5,['#4d6475','#3c546a','#9db1af','#aeb9ac']);
  stoneCourse(ctx,22,9,-9,5,['#677f8b','#506a80','#d3d7bc','#8fa8a8']);
  stoneCourse(ctx,17,7,-12,4,['#456376','#3a536a','#d2ba86','#536a79']);
  const shaft=[[-12,-14],[-10,-29],[-7,-34],[7,-34],[10,-29],[12,-14],[8,-10],[-8,-10]];
  polygon(ctx,'#324c63',shaft);
  polygon(ctx,'#68879a',[[-10,-16],[-7,-31],[1,-32],[2,-11],[-7,-11]]);
  polygon(ctx,'#8ba7aa',[[-7,-29],[-3,-32],[-2,-12],[-6,-13]]);
  polygon(ctx,'#4f6376',[[3,-31],[8,-30],[11,-15],[7,-11],[3,-12]]);
  outline(ctx,[[-7,-26],[-8,-16],[-4,-13]],'#bcc5ac',1.15,false);
  outline(ctx,[[7,-26],[8,-16],[4,-13]],'#908e78',1.15,false);
  diamond(ctx,0,-20,3.2,5.6,'#bd9e70');
  diamond(ctx,0,-20,1.8,3.3,'#7aadb4');
  stoneCourse(ctx,15,6,-34,4,['#825f45','#5b4950','#ead4a0','#bfa577']);
  ellipse(ctx,'#364a5f',0,-34,10,4);
  arc(ctx,0,-34,8,3,0,TAU,'#89c7c6',1.2);
  return image;
}

function makeGlow(rx,ry,color) {
  const image=canvas(rx*2,ry*2);
  wash(image.getContext('2d'),rx,ry,rx,ry,color);
  return image;
}

function orbit({radius,width,metal,marks,hasFittings},azimuth,incline,spin) {
  const c=Math.cos(azimuth),s=Math.sin(azimuth),flat=Math.cos(incline);
  const axis=[c,s,0], orthogonal=[-s*flat,c*flat,Math.sin(incline)];
  const facing=Math.atan2(viewDepth(orthogonal),viewDepth(axis));
  function point(angle,distance=radius) {
    const u=distance*Math.cos(angle),v=distance*Math.sin(angle);
    return project([u*axis[0]+v*orthogonal[0],u*axis[1]+v*orthogonal[1],center+v*orthogonal[2]]);
  }
  return {radius,width,facing,point,metal,marks,spin,hasFittings};
}

const outerRing={radius:46,width:3.9,metal:brass,marks:24,hasFittings:true};
const middleRing={radius:40.5,width:3.9,metal:brass,marks:32};
const innerRing={radius:32,width:2.8,metal:silver,marks:16};

function movingRings(time) {
  const outer=time%26/26*TAU, middle=time%17.5/17.5*TAU, inner=time%10.5/10.5*TAU;
  return [
    orbit(outerRing,-.43+.29*Math.sin(outer+.2),1.46+.20*Math.sin(outer-.4),
      outer+.34*Math.sin(outer+.5)),
    orbit(middleRing,.54-middle+.19*Math.sin(middle*2),.46+.23*Math.sin(middle+.3),
      -middle+.23*Math.sin(middle-.9)),
    orbit(innerRing,.50+inner+.54*Math.sin(inner-.2),1.09+.25*Math.sin(inner+.74),
      inner-.32*Math.sin(inner*2+.5))
  ];
}

function drawRing(ctx,{radius,width,facing,point,metal,marks,spin,hasFittings},near) {
  const [edge,body,light]=near?metal.front:metal.back;
  const start=facing+(near?-Math.PI/2:Math.PI/2), end=start+Math.PI;
  const rail=(at,drop=0)=>Array.from({length:25},(_,i)=>{
    const [x,y]=point(start+(end-start)*i/24,at);
    return [x,y+drop];
  });
  const outer=radius+width/2,inner=radius-width/2;
  polygon(ctx,edge,[...rail(outer,2.2),...rail(inner,2.2).reverse()]);
  polygon(ctx,body,[...rail(outer),...rail(inner).reverse()]);
  outline(ctx,rail(outer-.32),light,1,false);
  outline(ctx,rail(inner+.45),edge,1,false);
  for(let i=0;i<marks;i++) {
    const a=i*TAU/marks+spin;
    if((Math.cos(a-facing)>=0)!==near) continue;
    const major=i%4===0;
    const [x,y]=point(a,outer-.85),[tipX,tipY]=point(a,outer-(major?width-.65:width*.49));
    detailLine(ctx,x,y,tipX,tipY,major?light:edge);
    if(major && near) diamond(ctx,...point(a,radius),1.9,1.4,light);
  }
  if(!hasFittings) return;
  for(const angle of [spin,spin+Math.PI]) {
    if((Math.cos(angle-facing)>=0)!==near) continue;
    const [x,y]=point(angle);
    ellipse(ctx,'#483c45',x,y+1,3.8,3.1);
    ellipse(ctx,near?'#d7b378':'#918370',x,y,3,2.5);
    diamond(ctx,x-.2,y-.2,1.2,1.2,near?'#fff0b2':'#c2b69a');
  }
}

function horizonLight(ctx,{facing,point},angle,near) {
  for(let i=4;i>0;i--) {
    const a=angle-i*.044;
    if((Math.cos(a-facing)>=0)!==near) continue;
    const [x,y]=point(a);
    pixel(ctx,x,y,2,1,near?'#a8d6c3':'#8ca3a0');
  }
  if((Math.cos(angle-facing)>=0)!==near) return;
  const [x,y]=point(angle);
  diamond(ctx,x,y,2.8,2.6,near?'#eddaa4':'#b3b49c');
  diamond(ctx,x,y,1.3,1.3,'#fffbe1');
}

function drawCrystal(ctx,phase,lift) {
  const z=center+lift,ring=Array.from({length:6},(_,i)=>{
    const angle=phase+TAU/6*i;
    return [Math.cos(angle)*10.5,Math.sin(angle)*9.5,z+1];
  });
  const tip=[0,0,z+22],bottom=[0,0,z-21];
  const facets=ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length];
    return {a,b,depth:(viewDepth(a)+viewDepth(b))*.5,i};
  }).sort((a,b)=>a.depth-b.depth);
  for(const {a,b,i,depth} of facets) {
    const [top,left,right,toe]=[tip,a,b,bottom].map(project);
    const lit=depth>viewDepth([0,0,z])-1;
    polygon(ctx,lit?['#c9fffa','#7fdde8','#42a4c7'][i%3]:'#32638b',[top,left,right]);
    polygon(ctx,lit?['#62c2de','#438cbe','#72cddc'][i%3]:'#33587e',[left,toe,right]);
    if(lit) outline(ctx,[top,left,toe],'#c2ffef',.8,false);
  }
  const [,cy]=project([0,0,z]);
  diamond(ctx,0,cy-1,2.1,8.5,'#f6fff2');
  pixel(ctx,-.4,cy-8,1,9,'#fff7ce');
}

const sparks=Array.from({length:9},(_,i)=>{
  const random=randomFrom(81671+i*117);
  return {start:random(),turn:random()*TAU,reach:13+random()*20,rise:9+random()*22,bright:i%3===0};
});

function drawSparks(ctx,cycle,near) {
  for(const {start,turn,reach,rise,bright} of sparks) {
    const age=(cycle*7+start)%1,a=turn+age*1.35,dist=7+age*reach;
    const p=[Math.cos(a)*dist,Math.sin(a)*dist,center-12+age*rise];
    if((viewDepth(p)>=center*pitch)!==near) continue;
    const [x,y]=project(p);
    ctx.save();
    ctx.globalAlpha*=Math.sin(Math.PI*age)**2*.83;
    if(bright) diamond(ctx,x,y,1.8,2.5,'#bdfaf1');
    else pixel(ctx,x,y,1.5,1.5,'#f9db9f');
    ctx.restore();
  }
}

function drawInstrument(ctx,time,reducedMotion) {
  const cycle=reducedMotion?.11:time%16/16,phase=cycle*TAU;
  const [outer,middle,inner]=movingRings(reducedMotion?1.4:time);
  const glint=phase*2+middle.spin;
  const pulse=.76+.24*Math.sin(phase*3);
  const instrumentAlpha=ctx.globalAlpha;
  ctx.globalAlpha*=pulse;
  ctx.drawImage(socketGlow,-30,-49);
  ctx.drawImage(crystalGlow,-41,-39-center*elevation);
  ctx.globalAlpha=instrumentAlpha;
  // The rings are concentric. Their back halves nest inward, and the fronts reverse that order.
  drawRing(ctx,outer,false);
  drawRing(ctx,middle,false);
  horizonLight(ctx,middle,glint,false);
  drawRing(ctx,inner,false);
  if(!reducedMotion) drawSparks(ctx,cycle,false);
  outline(ctx,[[0,-40],[Math.sin(phase)*2.2,-47],[0,-54]],'#8ceee95c',1.4,false);
  drawCrystal(ctx,phase+Math.PI/6,reducedMotion?0:1.65*Math.sin(phase*2));
  drawRing(ctx,inner,true);
  drawRing(ctx,middle,true);
  horizonLight(ctx,middle,glint,true);
  drawRing(ctx,outer,true);
  if(!reducedMotion) drawSparks(ctx,cycle,true);
}

// The rings, crystal and sparks are a few thousand strokes. They turn slowly,
// so they are redrawn into a copy a few times a second and the copy is shown.
const instrumentCache=createArtCache({left:-54,top:-114,width:108,height:132});

export function drawAstrolabe(ctx,{x,y},time,reducedMotion,opacity=1) {
  pedestal??=makePedestal();
  crystalGlow??=makeGlow(41,39,'#7ce4f58c');
  socketGlow??=makeGlow(30,15,'#a2ecee9a');
  const frame=reducedMotion?-1:artFrame(time,instrumentLane);
  ctx.save();
  ctx.translate(x,y);
  ctx.drawImage(pedestal,-36,-45);
  ctx.globalAlpha*=opacity;
  instrumentCache(ctx,frame,g=>drawInstrument(g,reducedMotion?0:artTime(frame,instrumentLane),reducedMotion));
  ctx.restore();
}
