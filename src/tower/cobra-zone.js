import {directions} from '../characters/directions.js';
import {clamp,ellipse,polygon,randomFrom} from '../engine/pixels.js';

const tau=Math.PI*2;
function stroke(g,width,color) {
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}

function ring(g,r) {
  g.beginPath();
  g.arc(0,0,r,0,tau);
}

// The outer path stays identical to the capsule used by insideThreat.
// Only the inner lane and scale markings advance during the windup.
function lane(g,a,reduced) {
  const dx=a.tx-a.x,dy=a.ty-a.y;
  const length=Math.hypot(dx,dy),r=a.radius;
  const t=clamp(a.age/a.windup,0,1);
  g.translate(a.x,a.y);
  g.rotate(Math.atan2(dy,dx));
  g.beginPath();
  g.arc(0,0,r,Math.PI/2,Math.PI*1.5);
  g.arc(length,0,r,-Math.PI/2,Math.PI/2);
  g.closePath();
  g.fillStyle='#12361ec7';
  g.fill();
  stroke(g,5,'#172313');
  stroke(g,2.6,'#a6f453');
  stroke(g,.85,'#fff8bc');
  g.clip();
  const glow=g.createLinearGradient(0,-r,0,r);
  glow.addColorStop(0,'#bafa4670');
  glow.addColorStop(.5,'#61d73525');
  glow.addColorStop(1,'#bafa4670');
  g.fillStyle=glow;
  g.fillRect(-r,-r,length+2*r,r*2);
  g.fillStyle=a.resolved?'#efff7e9c':'#9ce53563';
  g.fillRect(-r,-r*t,length+2*r,r*2*t);
  for(const side of [-1,1]) {
    const y=side*(r-4);
    g.beginPath();
    g.moveTo(0,y);
    g.lineTo(length*t,y);
    stroke(g,1.5,'#fff8d5');
    for(let i=0;i<length;i+=16) {
      polygon(g,'#fff4959c',[[i,y],[i+5,y-side*3],[i+11,y],[i+5,y-side]]);
    }
  }
  for(let x=reduced?8:26*t;x<=length+12;x+=35) {
    polygon(g,'#143e2c',[[x-10,-10],[x+5,0],[x-10,10],[x-5,0]]);
    polygon(g,'#eeff9f',[[x-8,-8],[x+4,0],[x-8,8],[x-3,0]]);
  }
}

function pool(g,a,reduced) {
  const r=a.radius,t=clamp(a.age/a.windup,0,1);
  const after=Math.max(0,a.age-a.windup);
  g.translate(a.tx,a.ty);
  const ink=g.createRadialGradient(0,0,1,0,0,r);
  ink.addColorStop(0,a.resolved?'#3a0748c0':'#440d595e');
  ink.addColorStop(.79,a.resolved?'#8b20c5cc':'#ac44e660');
  ink.addColorStop(1,'#e677ff94');
  ring(g,r);
  g.fillStyle=ink;
  g.fill();
  stroke(g,5,'#260928aa');
  stroke(g,2.8,'#fa76ff');
  stroke(g,1,'#ffeaf6');
  if(!a.resolved) {
    ring(g,(r-5)*t);
    g.fillStyle='#d542f947';
    g.fill();
    stroke(g,1.3,'#ffedac');
    for(let i=0;i<8;i++) {
      g.rotate(tau/8);
      polygon(g,'#4e0d69',[[r,0],[r-8,5],[r-18,0],[r-8,-5]]);
      polygon(g,'#f4b9ff',[[r-2,0],[r-8,2],[r-14,0],[r-8,-2]]);
    }
    return;
  }
  // Shrinking rim tracks expiry. Bubbles stay inside the hazardous radius.
  g.beginPath();
  g.arc(0,0,r-4,-tau/4,-tau/4+tau*(1-clamp(after/a.duration,0,1)));
  stroke(g,2,'#fff0bf');
  const rng=randomFrom(a.id);
  for(let i=0;i<24;i++) {
    const angle=rng()*tau,distance=Math.sqrt(rng())*(r-11);
    const pulse=reduced?.5:(rng()+after*(.6+rng()))%1;
    const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance;
    const size=(2+4*rng())*Math.sin(pulse*Math.PI);
    ellipse(g,'#340640a1',x,y,size*1.35,size*.64);
    ellipse(g,'#e473ffe5',x,y-size,size,size);
    ellipse(g,'#952eba',x,y-size*.8,size*.83,size*.79);
    ellipse(g,'#fff1fd',x-size*.34,y-size*1.42,size*.26,size*.26);
  }
  if(!reduced) {
    const pulse=after/.71%1;
    ring(g,4+(r-10)*pulse);
    g.globalAlpha*=1-pulse;
    stroke(g,2.5,'#ffe1ff');
  }
}

export function drawCobraThreats(g,attacks,reduced) {
  for(const a of attacks) {
    if(a.age<0 || a.cancelled) continue;
    g.save();
    if(a.resolved && !a.duration) g.globalAlpha*=clamp(1-(a.age-a.windup)/.37,0,1);
    if(a.skill==='spit') lane(g,a,reduced);
    else if(a.skill==='venom') pool(g,a,reduced);
    g.restore();
  }
}

// Spit hits the whole lane at once. Connect the fang to the beam, leaving
// a short trail of droplets. The lob travels during windup, before the DoT.
export function drawCobraImpacts(g,enemy,attacks,reduced) {
  if(reduced) return;
  for(const a of attacks) {
    const axis=directions[a.direction];
    if(!axis || a.age<0 || a.cancelled || a.owner!==enemy.id || a.skill==='bond') continue;
    const t=clamp(a.age/a.windup,0,1);
    const after=a.age-a.windup;
    const frost=a.skill==='frost',spit=a.skill==='spit' || frost;
    if(spit?(!a.resolved || after>.32):(t<.57 || a.resolved)) continue;
    const twin=enemy.kind!=='cobra';
    const x=enemy.x+axis.x*(spit?(twin?46:34):20);
    const y=enemy.y-(spit?(twin?46:53):(twin?89:79))+axis.y*17;
    g.save();
    g.lineCap='round';
    if(spit) {
      const dx=a.tx-a.x,dy=a.ty-a.y;
      g.globalAlpha*=1-(after/.32)**2;
      g.beginPath();
      g.moveTo(x,y);
      g.bezierCurveTo(x+dx*.12,y+dy*.12,a.x+dx*.21,a.y+dy*.21-7,a.x+dx*.36,a.y+dy*.36-7);
      g.lineTo(a.tx,a.ty-7);
      stroke(g,15,frost?'#38dcff58':'#87ee3640');
      stroke(g,7,frost?'#83edff':'#9efe3b');
      stroke(g,2.8,'#ffffc7');
      const rng=randomFrom(a.id);
      for(let i=0;i<52;i++) {
        const u=.24+rng()*.76,spread=(rng()-.5)*45;
        const h=Math.sin(after*9)*(4+25*rng());
        ellipse(g,frost?(i%3?'#d5fcff':'#56c7ff'):i%3?'#b3ff35':'#fff4af',a.x+dx*u+axis.y*spread,a.y+dy*u-axis.x*spread-h,2,2);
      }
    } else {
      for(let i=8;i>=0;i--) {
        const u=clamp((t-.57)/.43-i*.021,0,1);
        const px=x+u*(a.tx-x),py=y+u*(a.ty-y)-Math.sin(u*Math.PI)*56;
        ellipse(g,'#b544ff7c',px,py,11-i,11-i);
        ellipse(g,'#ffdcff',px,py,5-i*.56,5-i*.56);
      }
    }
    g.restore();
  }
}
