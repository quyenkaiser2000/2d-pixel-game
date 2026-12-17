import {canvas,ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from './inlay-art.js';
import {moonPitch,moonStairs} from './moon-layout.js';
import {moonLanternPulse,moonPavilionLanterns} from './moon-pavilion.js';
import {drawLakeFoundation,drawLakeRim,moonWaterDepth,moonWaterline} from './moon-lake-rim.js';
import {drawMoonLotus} from './moon-lotus.js';
import {createLakeWaves,lakeBounds,wakeRadius} from './moon-ripples.js';

export {moonWaterline};
const {x:left,y:top,w,h}=lakeBounds;
const moonX=2527,moonY=639;
let mask;
function clipWater(g) {
  if(!mask) {
    mask=new Path2D();
    for(const [x,y] of moonWaterline) mask.lineTo(x,y);
    mask.closePath();
  }
  g.clip(mask);
}
const lilies=[
  [2447,624,1],[2474,604,.64],[2555,705,.85],[2674,660,.86],[2623,718,.55]
];
// Basin coordinates, period, start phase and radius of the wake.
const drops=[
  [2461,629,8.4,.07,23],[2519,664,10.2,.53,31],
  [2552,704,7.6,.43,25],[2627,717,9.3,.79,21],
  [2665,664,8.1,.11,27],[2588,634,12.5,.68,23]
];

function bed(g,rng) {
  const sky=g.createLinearGradient(left,top,left+30,top+h);
  for(const [at,tone] of [[0,'#0b203f'],[.3,'#142958'],[.61,'#163972'],[1,'#167590']]) {
    sky.addColorStop(at,tone);
  }
  g.fillStyle=sky;g.fillRect(left,top,w,h);
  wash(g,2594,647,161,63,'#081336e3');
  wash(g,2461,612,101,58,'#433b8580');
  wash(g,2630,719,98,49,'#3bdbff75');
  wash(g,2501,709,61,40,'#4856b960');
  // A shelf of translucent stones follows the real shore. Offset them
  // along its ground normal, not a scaled copy of the lake outline.
  const shallows=canvas(w*2,h*2),art=shallows.getContext('2d');
  art.setTransform(2,0,0,2,-2*left,-2*top);
  for(let i=0;i<moonWaterline.length;i++) {
    const [x,y]=moonWaterline[i],[a,b]=moonWaterline.at(i-1),[u,v]=moonWaterline[(i+1)%moonWaterline.length];
    const dx=u-a,dy=(v-b)/moonPitch,n=Math.hypot(dx,dy);
    const d=6+Math.sin(i*.27)*2.7+rng()*7;
    const px=x-d*dy/n,py=y+d*moonPitch*dx/n;
    if(i%4===0) wash(art,px,py,22+rng()*11,14+rng()*7,i%12?'#43cbbb81':'#38a7e896');
    for(let j=0;j<3;j++) {
      const r=1+rng()**2*4.7;
      const sx=px+rng()*8-4,sy=py+rng()*4-2;
      ellipse(art,'#08234282',sx+.5,sy+.8,r,r*.46);
      ellipse(art,j?'#32799686':'#4c99aa99',sx,sy,r,r*.46);
      arc(art,sx,sy,r*.82,r*.39,3.6,4.9,'#91d5d594',.65);
    }
  }
  g.save();g.globalAlpha=.83;g.drawImage(shallows,left,top,w,h);g.restore();
  for(const [x,y,s] of lilies) {
    wash(g,x+1,y+2,27*s,14*s,'#00102ed1');
    wash(g,x,y+4,11*s,7*s,'#9098ea8e');
  }
}

// Mirror the actual façade about the water level under the foot of the
// stairs. The receding tiers occupy less depth than the vertical frontage.
const plane=moonStairs[0].bottom+moonWaterDepth;
const compression=.74;
const reflectionY=y=>plane+(plane-y)*compression;
function reflectHall(g,{image,x,y,w:rw,h:rh,anchor}) {
  const sheet=canvas(w*2,h*2),r=sheet.getContext('2d');
  r.setTransform(2,0,0,2,-2*left,-2*top);
  r.save();
  r.translate(x,reflectionY(y+anchor));
  r.scale(1,-compression);
  r.imageSmoothingQuality='high';
  r.drawImage(image,-rw/2,-rh,rw,rh);
  r.restore();
  r.globalCompositeOperation='source-atop';
  r.fillStyle='#124b8045';r.fillRect(left,top,w,h);
  r.globalCompositeOperation='destination-in';
  const mask=r.createLinearGradient(0,575,0,735);
  for(const [at,c] of [[0,'#00000098'],[.35,'#000000af'],[.67,'#00000087'],[.9,'#00000059'],[1,'#00000012']]) {
    mask.addColorStop(at,c);
  }
  r.fillStyle=mask;r.fillRect(left,top,w,h);
  r.globalCompositeOperation='destination-out';
  wash(r,moonX,moonY,89,74,'#000000f9');
  for(const [px,py,s] of lilies) wash(r,px,py,30*s,17*s,'#000000d0');
  g.drawImage(sheet,left,top,w,h);
  for(const [u,v,s] of moonPavilionLanterns) {
    const px=x+u,py=reflectionY(moonStairs[0].top+v);
    wash(g,px,py,12*s,18*s,'#ffb464ad');
    wash(g,px,py+6*s,4*s,21*s,'#ffe3a085');
    ellipse(g,'#ffdf98d9',px,py,1.8*s,4.6*s);
  }
}

function moon(g,rng) {
  wash(g,moonX,moonY,90,63,'#4641c584');
  wash(g,moonX,moonY,62,51,'#219fed9a');
  wash(g,moonX,moonY,36,31,'#8ff7ffc2');
  wash(g,moonX,moonY+32,24,43,'#7ee1ff77');
  g.save();
  g.translate(moonX,moonY);
  // A lit limb and a much dimmer earthlit disc stay one reflected object.
  ellipse(g,'#1a3078ae',0,0,22.5,21.3);
  arc(g,0,0,22.5,21.3,-1.57,.18,'#cdfaff6b',.69);
  g.beginPath();g.moveTo(-.5,-21.3);
  g.bezierCurveTo(-30,-21,-30,21.3,0,21.3);
  g.bezierCurveTo(12,21.3,21,13,22.5,2);
  g.bezierCurveTo(7,17,-19,-4,-.5,-21.3);
  const frost=g.createLinearGradient(-16,-20,10,23);
  frost.addColorStop(0,'#b1dfff');frost.addColorStop(.47,'#ffffff');
  frost.addColorStop(.75,'#d8ffff');frost.addColorStop(1,'#91daff');
  g.fillStyle=frost;g.fill();g.strokeStyle='#f4ffff';g.lineWidth=1.15;g.stroke();
  g.save();g.clip();
  for(let i=0;i<25;i++) {
    const a=rng()*TAU,r=rng()*17;
    ellipse(g,'#7cc5fb45',r*Math.cos(a),r*Math.sin(a),rng()*3.1+.2,rng()*2.1+.2);
  }
  for(let i=0;i<18;i++) {
    const sy=-17+rng()*38,sx=7-rng()*36;
    g.fillStyle=i%2?'#3d7fbd85':'#61a6da73';
    g.fillRect(sx,sy,4+rng()*12,.38+rng()*.69);
  }
  g.restore();
  wash(g,9,-7,8,8,'#bdeeffcc');
  diamond(g,9,-7,1.2,5.5,'#fffde8');
  diamond(g,9,-7,4.5,1,'#ecffff');
  g.restore();
}

function skyMap(g,pavilion) {
  const rng=randomFrom(69307);
  bed(g,rng);
  if(pavilion?.image) reflectHall(g,pavilion);
  for(let i=0;i<132;i++) {
    const x=left+rng()*w,y=top+rng()*h;
    const r=.28+1.04*rng()**3;
    if(r>1.1) wash(g,x,y,5,4,'#7fc9ff72');
    ellipse(g,i%6?'#c5f5ff83':'#f6e1b7bb',x,y,r,r*.67);
  }
  moon(g,rng);
  for(const [d,color] of [[17,'#0b345b43'],[9,'#09224987'],[4,'#061b3bbf']]) outline(g,moonWaterline,color,d);
}

const glitter=(()=>{
  const rand=randomFrom(17071),flecks=[];
  // Broken light broadens along the sight line towards the viewer.
  function trail(x,y,reach,spread,count,tint) {
    for(let i=0;i<count;i++) {
      const d=rand(),u=rand()+rand()-1;
      flecks.push({
        x:x+u*spread*(.72+d*.55),y:y+reach*d,phase:rand(),rate:.21+rand()*.26,
        length:(1+rand()**2*spread*.63)*(.73+.49*d),alpha:(1-d*.68)*(1-Math.abs(u)*.62),tint
      });
    }
  }
  trail(moonX,moonY+14,59,27,71,'#c7fcff');
  for(const [u,v,s] of moonPavilionLanterns) {
    const x=moonStairs[0].x+u;
    if(Math.abs(x-moonX)>32) trail(x,reflectionY(moonStairs[0].top+v)-4,30*s,9,14,'#ffdb94');
  }
  return flecks;
})();

function glints(g,t) {
  const initial=g.globalAlpha;
  for(const {x,y,phase,rate,length,alpha,tint} of glitter) {
    const age=(phase+t*rate)%1;
    const crest=Math.sin(age*Math.PI)**2;
    const px=x+Math.sin(t*1.3+y*.38)*2+(age-.5)*5,py=y+age*2.4;
    const extent=length*(.3+crest*.7);
    g.globalAlpha=initial*alpha*crest*.85;
    g.fillStyle=tint;
    g.fillRect(px-extent*.5,py,extent,.8);
    if(crest>.76 && length>7) {
      g.fillRect(px+extent*.16,py-.8,extent*.17,1.25);
      g.fillRect(px-extent*.68,py+.7,1.4,.68);
    }
  }
  g.globalAlpha=initial;
}

// Specular light sits above cloud shadows and below the player. Faint
// reflections from the eaves follow the very same lamps, even in motion.
export function drawMoonSheen(g,view,time,reduced) {
  if(view.x>left+w || view.x+view.width<left || view.y>top+h || view.y+view.height<top) return;
  const t=reduced?1.8:time;
  g.save();
  clipWater(g);
  g.globalCompositeOperation='lighter';
  const a=g.globalAlpha;
  g.globalAlpha=a*.61;
  wash(g,moonX-8,moonY+4,36,30,'#79dfff9b');
  wash(g,moonX-11,moonY+6,16,19,'#d6ffff99');
  wash(g,moonX+9,moonY-7,5,6,'#9bf7ffd5');
  for(const [u,v,s] of moonPavilionLanterns) {
    g.globalAlpha=a*moonLanternPulse(u,t);
    wash(g,moonStairs[0].x+u,reflectionY(moonStairs[0].top+v),9*s,16*s,'#ffb863b8');
  }
  g.globalAlpha=a*.71;
  glints(g,t);
  g.restore();
}

function flowers(g,t) {
  const a=g.globalAlpha;
  // Catch a short glint on the crest where the reflection bends. Leave
  // the two ends open so the wave dies away before reaching the bank.
  for(const [x,y,period,phase,radius] of drops) {
    const age=(t/period+phase)%1*period/3.1;
    if(age>=1 || age<.03) continue;
    const r=wakeRadius(radius,age);
    g.globalAlpha=a*Math.min(1,(age-.03)*9)*(1-age)**1.45;
    arc(g,x,y,r,r*moonPitch,.36,1.96,'#87d9ff89',.72);
    arc(g,x,y,r,r*moonPitch,3.59,4.51,'#67b1da94',.65);
  }
  g.globalAlpha=a;
  for(const [index,[x,y,s]] of lilies.entries()) {
    const swell=t*1.14+index*2.27;
    const dx=.67*Math.sin(.68*swell),dy=.46*Math.sin(swell)+.16*Math.sin(2*swell+1);
    const u=x+dx,v=y+dy;
    arc(g,u,v+1,22*s,9*s,.34,2.77,'#96efff7a',.78);
    arc(g,u,v+1,25*s,10*s,1.65,3.37,'#8bc8e767',.66);
    drawMoonLotus(g,u,v,s,index);
  }
}

export function createMoonSurface(pavilion) {
  let waves;
  function draw(g,time,reduced) {
    waves??=createLakeWaves(plate=>skyMap(plate,pavilion),drops);
    g.save();
    clipWater(g);
    waves.draw(g,time,reduced);
    g.imageSmoothingEnabled=g.getTransform().a<3;
    flowers(g,reduced?1.8:time);
    g.restore();
  }
  return {draw,dispose:()=>waves?.dispose()};
}

export function drawMoonLake(g,pavilion) {
  drawLakeFoundation(g);
  // The minimap has no live water pass. Put the same calm frame there.
  if(pavilion?.image) createMoonSurface(pavilion).draw(g,0,true);
  drawLakeRim(g);
}
