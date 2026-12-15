import {clamp,ellipse,polygon} from '../engine/pixels.js';
import {drawCobraImpacts,drawCobraThreats} from './cobra-zone.js';
import {drawBeastImpacts,drawBeastThreats} from './beast-zone.js';

const tau=2*Math.PI;
function stroke(g,color,width) {
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}
function ring(g,r,color,width,fraction=1) {
  g.beginPath();
  g.arc(0,0,r,-tau/4,tau*(fraction-.25));
  stroke(g,color,width);
}

function ambush(g,a,reduced) {
  const t=clamp(a.age/a.windup,0,1),r=a.radius;
  const veil=a.skill==='veil';
  if(a.resolved) return;
  g.save();
  if(veil && !reduced) {
    g.globalAlpha=1-t;
    for(let i=0;i<9;i++) {
      const angle=i*tau/9+t;
      ellipse(g,'#48ffecaa',a.fromX+Math.cos(angle)*t*56,a.fromY-27+Math.sin(angle)*t*48,4,2);
    }
    g.globalAlpha=1;
  }
  g.translate(a.tx,a.ty);
  ellipse(g,veil?'#14243cd6':'#720f39b0',0,0,r,r);
  ring(g,r,'#171c3e',6);
  ring(g,r,veil?'#40eae3':'#ff5742',3);
  ring(g,r-5,'#fff3ab',2.2,t);
  if(veil) {
    ellipse(g,'#92ffff',0,5,11,9);
    for(let i=-1.5;i<2;i++) ellipse(g,'#e0ffff',i*9,-10+i*i*2,3.5,5);
    ring(g,r+20*(1-t),'#64ffffaa',1);
  } else {
    for(let i=0;i<8;i++) {
      g.rotate(tau/8);
      polygon(g,'#ffe9b0',[[r+3,0],[r-10,4],[r-18,0],[r-10,-4]]);
    }
    ring(g,Math.max(1,(r-7)*t),'#ff9261',1.8);
  }
  g.restore();
}

function claws(g,a,reduced) {
  if(reduced || !a.resolved) return;
  const t=clamp((a.age-a.windup)/.36,0,1);
  g.save();
  g.translate(a.tx,a.ty-7);
  g.globalAlpha=1-t*t;
  for(const side of [-1,1]) {
    g.save();
    g.rotate(side*.82);
    const end=a.radius*(Math.min(1,t*7)*2-1);
    for(const off of [-12,0,12]) {
      g.beginPath();
      g.moveTo(off-4,-a.radius);
      g.quadraticCurveTo(off+9,0,off-4,end);
      stroke(g,'#241b49',8);
      stroke(g,'#0fdbfe',5);
      stroke(g,'#eafff9',2);
    }
    g.restore();
  }
  g.restore();
}

// Ice follows the same capsule as the authoritative line hit, including both caps.
function ice(g,a,reduced) {
  const len=Math.hypot(a.tx-a.x,a.ty-a.y),r=a.radius;
  const t=clamp(a.age/a.windup,0,1);
  g.save();
  g.translate(a.x,a.y);
  g.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
  if(a.resolved) g.globalAlpha=clamp(1-(a.age-a.windup)/.37,0,1);
  g.beginPath();
  g.arc(len,0,r,-tau/4,tau/4);
  g.arc(0,0,r,tau/4,3*tau/4);
  g.closePath();
  g.fillStyle=a.resolved?'#64cfffce':'#213e96aa';
  g.fill();
  stroke(g,'#132449',5);
  stroke(g,'#66dfff',3);
  stroke(g,'#f6ffff',1);
  g.clip();
  g.fillStyle='#64d6ff75';
  g.fillRect(-r,-r*t,len+2*r,2*r*t);
  for(let x=reduced?18:34*t;x<len+r;x+=34) {
    polygon(g,'#164798',[[x-15,0],[x,-9],[x+16,0],[x,9]]);
    polygon(g,'#9cffff',[[x-13,0],[x,-8],[x+14,0],[x,7]]);
    polygon(g,'#ffffff',[[x-13,0],[x,-8],[x+14,0]]);
  }
  if(a.resolved) {
    g.beginPath();
    g.moveTo(0,0);
    g.lineTo(len,0);
    stroke(g,'#baffff',11);
    stroke(g,'#ffffff',5);
  }
  g.restore();
}

function bond(g,a,reduced) {
  const t=clamp(a.age/a.windup,0,1);
  const dx=a.tx-a.x,dy=a.ty-a.y;
  g.save();
  if(a.resolved) g.globalAlpha=clamp(1-(a.age-a.windup)/.37,0,1);
  g.translate(a.x,a.y-44);
  g.beginPath();
  g.moveTo(0,0);
  g.quadraticCurveTo(dx/2,dy/2-68,dx,dy);
  stroke(g,'#0d452da1',10);
  stroke(g,'#64ffab',4);
  stroke(g,'#fffbd3',1.5);
  for(let i=0;i<6;i++) {
    const k=(i/6+(reduced?0:t))%1;
    ellipse(g,'#ffffa9',dx*k,dy*k-136*k*(1-k),4,4);
  }
  g.translate(dx,dy);
  ellipse(g,'#06342fc9',0,0,16,16);
  ring(g,17,'#ffeb96',2.4,t);
  g.fillStyle='#82ffae';
  g.fillRect(-3,-10,6,20);
  g.fillRect(-10,-3,20,6);
  g.restore();
}

export function drawEliteThreats(g,state,reduced) {
  const {attacks,enemies}=state;
  if(enemies[0].kind==='panther') drawBeastThreats(g,attacks,reduced);
  else drawCobraThreats(g,attacks,reduced);
  for(const a of attacks) {
    if(a.cancelled || a.age<0) continue;
    if(a.skill==='veil' || a.skill==='rake') ambush(g,a,reduced);
    if(a.skill==='frost') ice(g,a,reduced);
  }
}
// A dodge or a shield can prevent the root. Show the ice cuffs only while
// the server confirms that the character is actually unable to move.
function frozen(g,hero,seconds) {
  g.save();
  g.translate(hero.x,hero.y);
  g.globalAlpha=clamp(seconds*5,0,1);
  ellipse(g,'#47d7ff9a',0,0,21,7);
  for(const dx of [-14,12,-7,5]) {
    const tip=[dx*1.45,Math.abs(dx)>10?-22:-12];
    polygon(g,'#165dad',[[dx-6,1],tip,[dx+5,0],[dx,4]]);
    polygon(g,'#87eaff',[[dx-5,0],tip,[dx,2]]);
    polygon(g,'#f2ffff',[[dx,0],tip,[dx+3,-3]]);
  }
  g.restore();
}

export function drawEliteImpacts(g,state,reduced,hero) {
  const {attacks,enemies}=state;
  if(enemies[0].kind==='panther') drawBeastImpacts(g,attacks,reduced);
  else {
    drawCobraImpacts(g,enemies[0],attacks,reduced);
    drawCobraImpacts(g,enemies[1],attacks,reduced);
    if(state.status.root>0) frozen(g,hero,state.status.root);
  }
  for(const a of attacks) {
    if(a.cancelled || a.age<0) continue;
    if(a.skill==='rake') claws(g,a,reduced);
    if(a.skill==='bond') bond(g,a,reduced);
  }
}
