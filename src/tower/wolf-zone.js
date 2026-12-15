import {clamp,polygon} from '../engine/pixels.js';

const tau=Math.PI*2, ivory='#fff4c2';
function stroke(g,color,width) {
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function rim(g) {
  stroke(g,'#811829cb',5);
  stroke(g,'#ff542c',3.2);
  stroke(g,'#ffe7a2',1.25);
}

function spark(g,x,y,size) {
  const r=size*.25;
  polygon(g,ivory,[[x-size,y],[x-r,y-r],[x,y-size*1.4],[x+r,y-r],
    [x+size,y],[x+r,y+r],[x,y+size*1.4],[x-r,y+r]]);
}

function capsule(g,start,end,r) {
  g.beginPath();
  g.arc(end,0,r,-Math.PI/2,Math.PI/2);
  g.arc(start,0,r,Math.PI/2,Math.PI*1.5);
  g.closePath();
}

// The damaging segment contracts behind the moving wolf. The jade wake is safe.
function rush(g,a,reduced) {
  const length=Math.hypot(a.tx-a.x,a.ty-a.y);
  const t=clamp(a.age/a.windup,0,1),travel=Math.max(0,(a.age-a.windup)/a.travel);
  const head=length*Math.min(travel,1),r=a.radius;
  g.save();
  g.translate(a.x,a.y);
  g.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
  if(travel>0 && !reduced) {
    const tail=Math.max(0,length*travel-174);
    for(let i=0;i<12 && tail<head;i++) {
      const x=tail+(head-tail)*((i*7)%13)/21;
      const sign=i%2?-1:1,y=sign*(6+2.35*i),end=head-i*1.5;
      if(x>end) continue;
      g.beginPath();
      g.moveTo(x,y*1.45);
      g.quadraticCurveTo((x+end)*.5,y*.58,end,y);
      g.lineTo(end,y+sign*3.4);
      g.quadraticCurveTo((x+end)*.5,y*.74,x,y*1.45);
      g.fillStyle=i%3?'#81ffd2cc':'#ffea90';
      g.fill();
      if(i%3===0) spark(g,x,y*1.45,3);
    }
  }
  if(travel<1) {
    const fill=g.createLinearGradient(0,-r,0,r);
    fill.addColorStop(0,'#ff4516dd');
    fill.addColorStop(.22,'#e532247e');
    fill.addColorStop(.5,'#98132e6a');
    fill.addColorStop(.78,'#e532247e');
    fill.addColorStop(1,'#ff4516dd');
    capsule(g,head,length,r);
    g.fillStyle=fill;
    g.fill();
    rim(g);
    g.clip();
    const front=length*t;
    g.fillStyle='#ff601e42';
    g.fillRect(head-r,-r,front-head+r,r*2);
    capsule(g,head,length,r-5);
    stroke(g,'#ffb852c9',1);
    for(const side of [-1,1]) {
      const y=side*(r-3);
      g.beginPath();
      g.moveTo(head,y);
      g.lineTo(front,y);
      stroke(g,ivory,2.2);
      spark(g,front,y,5);
    }
    // Sweep the blades along the committed heading, fading before the point.
    const shift=reduced?0:t*68;
    for(let x=shift-48;x<length-28;x+=56) {
      if(x<head-r-26) continue;
      g.globalAlpha=clamp((length-28-x)/24,0,1);
      for(const side of [-1,1]) {
        const h=side*(r-10);
        g.beginPath();
        g.moveTo(x-8,h);
        g.quadraticCurveTo(x+13,h*.75,x+26,0);
        g.lineTo(x+14,0);
        g.quadraticCurveTo(x+11,h*.47,x-8,h);
        g.fillStyle=a.skill==='gust'?'#47fff9':'#ff912f';
        g.fill();
        polygon(g,ivory,[[x-8,h],[x+12,h*.68],[x+26,0],[x+20,0],[x+10,h*.58]]);
        polygon(g,'#ffe89cb8',[[x-19,h*.64],[x+5,h*.37],[x+11,0]]);
      }
    }
    g.globalAlpha=1;
    const x=length+4;
    polygon(g,'#fda733',[[x-12,-16],[x+13,0],[x-12,16],[x-6,0]]);
    polygon(g,ivory,[[x-12,-16],[x+13,0],[x-12,16],[x+6,0]]);
  }
  g.restore();
}

function circle(g,r,from=0,to=tau) {
  g.beginPath();
  g.arc(0,0,r,from,to);
}

// Draw the two opposing jaws in local coordinates around the strike point.
function jaws(g,r,closure) {
  for(const side of [-1,1]) {
    g.save();
    g.scale(side,side);
    g.translate(0,-r*.81+closure*r*.53);
    g.beginPath();
    g.moveTo(-r*.69,13);
    g.quadraticCurveTo(0,-14,r*.69,13);
    g.quadraticCurveTo(0,-4,-r*.69,13);
    g.fillStyle='#ffb341';
    g.fill();
    for(const x of [-.51,-.19,.19,.51]) {
      const long=Math.abs(x)>.3;
      const y=long?7:2,tip=x*r*(long?.69:.85);
      g.beginPath();
      g.moveTo(x*r-4.6,y);
      g.lineTo(x*r+4.6,y);
      g.quadraticCurveTo(x*r+4,y+10,tip,y+(long?18:9));
      g.quadraticCurveTo(x*r-4,y+9,x*r-4.6,y);
      g.fillStyle=ivory;
      g.fill();
      stroke(g,'#cd5318',.9);
    }
    g.restore();
  }
}

function bite(g,a,reduced,showFangs) {
  const r=a.radius, t=a.age/a.windup;
  g.save();
  g.translate(a.tx,a.ty);
  const fill=g.createRadialGradient(0,0,0,0,0,r);
  fill.addColorStop(0,'#a5152e5a');
  fill.addColorStop(.55,'#d8152788');
  fill.addColorStop(.85,'#fc4711bf');
  fill.addColorStop(1,'#ea1822bb');
  circle(g,r);
  g.fillStyle=fill;
  g.fill();
  rim(g);
  circle(g,r-5);
  stroke(g,'#ffae53',1);
  if(showFangs) jaws(g,r,reduced?0:t*t*.27);
  g.rotate(reduced?0:t*.55);
  for(let i=0;i<4;i++) {
    g.rotate(tau/4);
    circle(g,r-3,.1,tau/4-.1);
    stroke(g,'#a80c23',2);
    circle(g,r-3,.1,.1+t*(tau/4-.2));
    stroke(g,ivory,2.5);
    spark(g,r-3,0,5);
  }
  g.restore();
}

// Keep the second warning visible as the first bite closes, with only
// one set of fangs per wolf, even if two wolves attack together.
const biteDuration=.17;
const pendingBite=a=>!a.cancelled && a.skill==='bite' && a.age>=0 && a.age<a.windup;
const striking=a=>!a.cancelled && a.skill==='bite' && a.age>=a.windup && a.age<a.windup+biteDuration;

function nextBite(a,attacks) {
  return pendingBite(a) && attacks.find(b=>b.owner===a.owner && pendingBite(b))===a;
}

export function drawWolfThreats(g,attacks,reduced) {
  for(const a of attacks) {
    if(a.age<0 || a.cancelled) continue;
    if(a.skill==='rush' || a.skill==='ram' || a.skill==='gust') rush(g,a,reduced);
    if(nextBite(a,attacks)) {
      bite(g,a,reduced,reduced || !attacks.some(b=>b.owner===a.owner && striking(b)));
    }
  }
}

// Keep the near arc readable in melee even when the wolf covers the ground.
export function drawWolfImpacts(g,attacks,reduced) {
  for(const next of attacks) {
    if(!nextBite(next,attacks)) continue;
    g.save();
    g.translate(next.tx,next.ty);
    circle(g,next.radius,.12,Math.PI-.12);
    rim(g);
    g.restore();
  }
  if(reduced) return;
  for(const a of attacks) {
    if(!striking(a)) continue;
    const t=(a.age-a.windup)/biteDuration;
    g.save();
    g.translate(a.tx,a.ty);
    g.globalAlpha*=1-t*t;
    g.rotate(a.id%2?.23:-.23);
    jaws(g,a.radius,.38+Math.min(1,t*3)*.62);
    for(let i=0;i<10;i++) {
      g.rotate(tau/10);
      spark(g,(.32+.66*t)*a.radius,0,3.5-i%2);
    }
    g.restore();
  }
}
