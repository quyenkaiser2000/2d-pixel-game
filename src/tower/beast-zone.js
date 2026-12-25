import {clamp,ellipse,polygon} from '../engine/pixels.js';
import {drawBearThreat} from './bear-zone.js';
import {drawWolfThreats,drawWolfImpacts} from './wolf-zone.js';

const tau=Math.PI*2;
const colors={
  pack:['#331124','#ff5067','#ffdb94'],
  howl:['#540a2a','#ff334b','#ffd794'],
  snare:['#053a32','#3be58c','#e7ffae'],
  frost:['#0a2f5c','#57c4ff','#eafcff']
};

function ring(g,r,color,width,angle=tau) {
  g.beginPath();
  g.arc(0,0,r,-Math.PI/2,angle-Math.PI/2);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

// Summon circles have a paw seal instead of a damaging red rim.
function seal(g,a,reduced) {
  const {skill,radius:r,age,windup,duration,resolved}=a;
  const [dark,bright,tip]=colors[a.tone??skill];
  const pack=skill==='pack',after=age-windup;
  const t=clamp(age/windup,0,1);
  const life=resolved?clamp(1-after/(duration??.37),0,1):1;
  g.save();
  g.translate(a.tx,a.ty);
  if(pack && resolved) g.globalAlpha*=life;
  const fill=g.createRadialGradient(0,0,1,0,0,r);
  fill.addColorStop(0,dark+'65');
  fill.addColorStop(.7,dark+'ac');
  fill.addColorStop(1,bright+'9c');
  ellipse(g,fill,0,0,r,r);
  ring(g,r,dark,5);
  ring(g,r,pack?tip:'#ff4b31',3);
  ring(g,r-3,bright,1.5);
  ring(g,r-6,tip,2.1,tau*(resolved?life:t));
  if(pack) {
    ellipse(g,bright,0,4,8,6);
    for(let i=-1.5;i<2;i++) ellipse(g,tip,7*i,-9+i*i*2,2.3,3.4);
  }
  if(!reduced) g.rotate(age*(resolved?.65:-.85));
  for(let i=0;i<8;i++) {
    g.rotate(tau/8);
    const x=r-8;
    polygon(g,dark,[[r+2,0],[x,-5],[x-8,0],[x,5]]);
    polygon(g,tip,[[r,0],[x,-3],[x-5,0],[x,3]]);
    if(!pack) {
      const u=r*(.52+.26*t);
      polygon(g,bright,[[u,-4],[u,4],[u-8,9],[u-21,10],[u-7,4]]);
    }
  }
  g.restore();
}

// The damaging patch stays on the ground for every tick. Put only the
// closest spikes over the actors so the player's silhouette stays readable.
function thorns(g,a,reduced) {
  const [dark,bright,tip]=colors[a.tone??a.skill];
  const elapsed=a.age-a.windup;
  const rise=reduced?1:clamp(elapsed/.15,0,1)*clamp((a.duration-elapsed)/.24,0,1);
  const pulse=reduced?0:Math.sin(Math.PI*(elapsed%.71)/.71);
  g.save();
  g.translate(a.tx,a.ty);
  g.globalAlpha*=rise;
  for(let i=0;i<11;i++) {
    const angle=i*tau/11;
    const x=Math.cos(angle)*a.radius*.78,y=Math.sin(angle)*a.radius*.78;
    const h=(13+(i*17)%16+pulse*6)*rise;
    const point=[x+x*.12,y-h];
    polygon(g,dark,[[x-7,y],[x-4,y-h*.5],point,[x+5,y-h*.64],[x+8,y]]);
    polygon(g,bright,[[x-4,y-2],point,[x+3,y-h*.62],[x+5,y-3]]);
    polygon(g,tip,[[x-3,y-h*.39],point,[x,y-h*.54]]);
  }
  if(!reduced) ring(g,a.radius*(.4+.48*pulse),bright,1.5);
  g.restore();
}

export function drawBeastThreats(g,attacks,reduced) {
  drawWolfThreats(g,attacks,reduced);
  for(const a of attacks) {
    if(a.age<0 || a.cancelled) continue;
    if(a.skill==='tremor') drawBearThreat(g,a,null,reduced);
    else if(colors[a.skill]) seal(g,a,reduced);
  }
}
export function drawBeastImpacts(g,attacks,reduced) {
  drawWolfImpacts(g,attacks,reduced);
  for(const a of attacks) {
    if(a.cancelled || a.age<0) continue;
    if(a.resolved && (a.skill==='snare' || a.skill==='howl')) thorns(g,a,reduced);
    if(a.skill==='ram' && !a.resolved) {
      // One horn on the outward pass, two on the return.
      g.save();
      g.translate(a.tx,a.ty);
      g.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
      for(let i=0;i<a.pass;i++) {
        const x=23-i*14;
        polygon(g,'#11363e',[[x,-13],[x+9,0],[x,13],[x-8,13],[x,0],[x-8,-13]]);
        polygon(g,'#86ffff',[[x,-11],[x+7,0],[x,11],[x-4,11],[x+2,0],[x-4,-11]]);
      }
      g.restore();
    }
  }
}
