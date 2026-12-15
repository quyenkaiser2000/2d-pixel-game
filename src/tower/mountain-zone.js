import {directions} from '../characters/directions.js';
import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {rockRelease} from './guardian-art.js';

const tau=Math.PI*2;
const light={leap:'#9feaff',rock:'#ffd379',root:'#ffcb72',vine:'#d6ff68',briar:'#ff9cea',mend:'#86ffc1',bloom:'#ffd45b',thicket:'#ff752d'};
const dark={leap:'#285078',rock:'#683128',root:'#713318',vine:'#245326',briar:'#6c1755',mend:'#156649',bloom:'#981714',thicket:'#84152d'};

function stroke(g,color,width) {
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}

function arc(g,r,start=0,end=tau) {
  g.beginPath();
  g.arc(0,0,r,start,end);
}

function glow(g,x,y,r,color) {
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);
  fill.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=fill;
  g.fillRect(x-r,y-r,r*2,r*2);
}

// Keep the outer edge exactly on the damage radius. Four segments fill as
// the windup progresses. The interior motif identifies the strike.
function seal(g,skill,r,t) {
  const healing=skill==='mend',color=light[skill];
  const fill=g.createRadialGradient(0,0,0,0,0,r);
  fill.addColorStop(0,healing?'#49ffa624':'#ec302338');
  fill.addColorStop(.77,healing?'#83ed6c60':'#c7192d65');
  fill.addColorStop(1,healing?'#35fa9a99':'#ff4e38ab');
  arc(g,r);
  g.fillStyle=fill;
  g.fill();
  stroke(g,healing?'#154431':'#5d171c',4);
  stroke(g,healing?'#35ef89':'#ff5535',2.4);
  stroke(g,healing?'#ceffc0':'#ffdd97',.9);
  arc(g,r-5);
  stroke(g,'#241b27a3',3);
  for(let i=0;i<4;i++) {
    g.rotate(tau/4);
    arc(g,r-5,.1,.1+(tau/4-.2)*t);
    stroke(g,color,2.6);
    polygon(g,dark[skill],[[r+2,0],[r-5,-5],[r-14,0],[r-5,5]]);
    polygon(g,color,[[r,0],[r-5,-3],[r-12,0],[r-5,3]]);
  }
  g.save();
  g.globalAlpha=.65;
  const petals=skill==='leap'?6:skill==='rock'?4:8;
  for(let i=0;i<petals;i++) {
    g.rotate(tau/petals);
    const d=(r-13)*(.45+.55*t);
    g.beginPath();
    if(skill==='leap') {
      g.moveTo(0,0);
      g.lineTo(d,0);
      g.moveTo(d*.76,-7);
      g.lineTo(d*.58,0);
      g.lineTo(d*.76,7);
    } else if(skill==='rock') {
      g.moveTo(r-12,-6);
      g.lineTo(r-21,0);
      g.lineTo(r-12,6);
    } else {
      g.moveTo(0,0);
      g.quadraticCurveTo(d*.54,-d*.38,d,0);
      g.quadraticCurveTo(d*.54,d*.38,0,0);
    }
    stroke(g,color,1.3);
  }
  g.restore();
}

function vine(g,a,t,hit) {
  const r=a.radius,length=Math.hypot(a.tx-a.x,a.ty-a.y);
  g.translate(a.x,a.y);
  g.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
  if(!hit) {
    g.beginPath();
    g.roundRect(-r,-r,length+2*r,2*r,r);
    g.fillStyle='#e532295e';
    g.fill();
    stroke(g,'#6c1e23',4.4);
    stroke(g,'#ff623d',2.8);
    stroke(g,'#ffdb94',1);
    for(const sign of [-1,1]) {
      g.beginPath();
      g.moveTo(0,sign*(r-5));
      g.lineTo(length*t,sign*(r-5));
      stroke(g,light.vine,2);
    }
    for(let x=25;x<length;x+=48) {
      g.beginPath();
      g.moveTo(x,-9);
      g.lineTo(x+9,0);
      g.lineTo(x,9);
      stroke(g,'#fff5a6c7',2);
    }
    return;
  }
  g.globalAlpha=1-t*t;
  for(const sign of [-1,1]) {
    const y=x=>sign*(8+Math.sin(x/19+t*7)*11)*(1-.5*t);
    g.beginPath();
    g.moveTo(0,0);
    for(let x=0;x<length;x+=4) g.lineTo(x,y(x));
    g.lineTo(length,0);
    stroke(g,'#263919',10);
    stroke(g,'#7fa223',7);
    stroke(g,light.vine,2.5);
    for(let x=9;x<length;x+=22) {
      const p=y(x);
      polygon(g,x%3?'#91df43':'#ffe691',[[x-3,p],[x+7,p-sign*9],[x+16,p-sign*11],[x+6,p]]);
    }
  }
}

function fracture(g,r,t,color,rng) {
  const reach=r*Math.min(1,t*4+.18);
  for(let i=0;i<10;i++) {
    g.rotate(tau/10);
    g.beginPath();
    g.moveTo(0,0);
    for(let j=1;j<=5;j++) g.lineTo(reach*j*.18,(rng()-.5)*15);
    stroke(g,'#171826dc',4);
    stroke(g,color,1.1);
  }
}

// Sơn Hà is the inverse of other circular hits. Leave the safe area clear
// and mark the rest of the arena, including the corners, as dangerous.
function haven(g,a,t,reduced) {
  const {tx:x,ty:y,radius:r,resolved}=a;
  g.save();
  if(resolved) g.globalAlpha=1-t;
  g.beginPath();
  g.rect(0,0,960,640);
  g.moveTo(x+r,y);
  g.arc(x,y,r,0,tau);
  g.fillStyle=resolved?'#ff56256b':'#970a2657';
  g.fill('evenodd');
  g.translate(x,y);
  arc(g,r);
  g.fillStyle='#02bf916b';
  g.fill();
  stroke(g,'#082d36',7);
  stroke(g,'#34ffe2',4);
  stroke(g,'#faffc5',1.8);
  arc(g,r-6,-tau/4,t*tau-tau/4);
  stroke(g,'#ffed8a',3);
  if(!reduced) g.rotate(t*1.5);
  for(let i=0;i<8;i++) {
    g.rotate(tau/8);
    const d=r+13+(reduced?0:6*Math.sin(t*12));
    polygon(g,'#0a352e',[[d+9,-11],[d+9,11],[d-10,0]]);
    polygon(g,'#8affcd',[[d+7,-8],[d+7,8],[d-7,0]]);
  }
  g.restore();
}

function roar(g,r,t,reduced) {
  g.globalAlpha=1-t;
  const burst=r*(.32+.68*Math.min(1,t*2));
  arc(g,burst);
  stroke(g,'#ff6233',9);
  stroke(g,'#ffe994',3);
  if(reduced) return;
  for(let i=0;i<24;i++) {
    g.rotate(tau/24);
    const dx=burst*(i%2?.94:.74);
    polygon(g,'#fff3ac',[[dx,0],[dx-24,-3],[dx-12,0],[dx-24,3]]);
  }
}

export function drawMountainThreats(g,attacks,reduced) {
  for(const a of attacks) {
    if(a.cancelled || a.age<0) continue;
    const {skill,radius:r}=a;
    const t=clamp(a.resolved?(a.age-a.windup)/.37:a.age/a.windup,0,1);
    g.save();
    if(skill==='haven') haven(g,a,t,reduced);
    else if(skill==='vine') {
      if(!a.resolved) vine(g,a,t,false);
    } else {
      g.translate(a.tx,a.ty);
      if(!a.resolved) seal(g,skill,r,t);
      else {
        g.globalAlpha=1-t;
        glow(g,0,0,r*1.25,light[skill]+'c0');
        arc(g,r*(.56+.44*Math.min(1,t*3)));
        stroke(g,light[skill],4-t*3);
        if(!reduced && (skill==='leap' || skill==='rock')) fracture(g,r,t,light[skill],randomFrom(a.id));
      }
    }
    g.restore();
  }
}

function boulder(g,a,t,reduced) {
  const startX=a.x+directions[a.direction].x*25;
  const x=startX+(a.tx-startX)*t,y=a.y+(a.ty-a.y)*t;
  const z=94*(1-t)+Math.sin(t*Math.PI)*68;
  ellipse(g,'#130e1d83',x,y,13,5);
  g.translate(x,y-z);
  glow(g,0,0,31,'#ff9f47d0');
  g.rotate(reduced?0:t*6);
  polygon(g,'#411d20',[[-18,-4],[-9,-16],[5,-18],[16,-7],[17,8],[4,17],[-12,12]]);
  polygon(g,'#af7760',[[-16,-3],[-9,-14],[4,-16],[13,-7],[7,-2],[-4,2]]);
  polygon(g,'#70464a',[[-16,-3],[-4,2],[3,15],[-10,11]]);
  polygon(g,'#573943',[[-2,3],[14,-6],[15,7],[4,15]]);
  polygon(g,'#ffe09c',[[-14,-5],[-8,-14],[4,-16],[0,-13],[-7,-11]]);
  polygon(g,'#ffae44',[[-16,-3],[-4,1],[13,-7],[-1,3],[3,14],[-5,3]]);
}

function bloom(g,a,t,reduced) {
  const y=-62-7*t;
  glow(g,0,y,52,light.mend+'9a');
  if(!reduced) {
    for(let i=0;i<16;i++) {
      const p=(a.age*.7+i*.67)%1,x=Math.sin(i*12+p)*50;
      const h=-p*114;
      g.globalAlpha=Math.sin(p*Math.PI);
      pixel(g,x-3,h,7,1,'#fbff9c');
      pixel(g,x,h-3,1,7,'#d4ffad');
    }
    g.globalAlpha=1;
  }
  g.translate(0,y);
  for(let i=-2;i<=2;i++) {
    g.save();
    g.rotate(i*.65);
    const h=9+12*t;
    polygon(g,'#1e8c6d',[[0,0],[-6,-h*.5],[0,-h],[6,-h*.5]]);
    polygon(g,'#b4ff98',[[0,0],[-4,-h*.5],[0,-h],[2,-h*.5]]);
    g.restore();
  }
  ellipse(g,'#fffacd',0,0,8,2);
}

function eruption(g,a,t,reduced) {
  const {skill,radius:r}=a;
  const rng=randomFrom(a.id),wood=skill==='root' || skill==='briar' || skill==='thicket';
  const count=reduced?4:wood?10:16;
  g.globalAlpha=1-t*t;
  for(let i=0;i<count;i++) {
    const angle=(i+rng()*.5)*tau/count;
    const d=r*(.38+rng()*.46);
    const x=d*Math.cos(angle),y=d*Math.sin(angle);
    g.save();
    g.translate(x,y);
    if(wood) {
      const h=(25+rng()*31)*Math.min(1,.4+t*5)*(1-t*t);
      const dx=skill==='root'?-x*.57:(rng()-.5)*24;
      const points=[[-7,1],[-8,-h*.4],[dx,-h],[3,-h*.41],[8,1]];
      polygon(g,dark[skill],points);
      stroke(g,'#341832',1.5);
      polygon(g,light[skill],[[-7,-h*.36],[dx,-h],[-2,-h*.48],[-3,0]]);
      polygon(g,skill==='root'?'#a9df57':skill==='thicket'?'#ffbc4b':'#ef5ca6',[[0,-h*.48],[10,-h*.78],[4,-h*.31]]);
    } else {
      const height=(10+35*rng())*Math.sin(t*Math.PI);
      g.translate(x*(t-.32),y*(t-.32)-height);
      g.rotate(angle+t*3);
      const h=6+10*rng();
      polygon(g,dark[skill],[[-4,0],[0,-h],[6,2],[0,5]]);
      polygon(g,light[skill],[[-4,0],[0,-h],[1,0],[0,5]]);
    }
    g.restore();
  }
}

export function drawMountainImpacts(g,attacks,reduced) {
  for(const a of attacks) {
    if(a.cancelled || a.age<0) continue;
    const {skill}=a;
    const t=clamp(a.resolved?(a.age-a.windup)/.37:a.age/a.windup,0,1);
    g.save();
    if(skill==='haven') {
      if(a.resolved) {
        g.translate(a.tx,a.ty);
        arc(g,a.radius+233*(1-t));
        g.globalAlpha=1-t;
        stroke(g,'#ffab6e',5);
      }
    } else if(skill==='rock' && !a.resolved && t>=rockRelease) boulder(g,a,(t-rockRelease)/(1-rockRelease),reduced);
    else if(skill==='vine') {
      if(a.resolved) vine(g,a,t,true);
    } else {
      g.translate(a.tx,a.ty);
      if(skill==='mend') {
        if(a.resolved) g.globalAlpha=1-t;
        bloom(g,a,a.resolved?1:t,reduced || a.resolved);
      } else if(a.resolved && skill==='bloom') roar(g,a.radius,t,reduced);
      else if(a.resolved) eruption(g,a,t,reduced);
    }
    g.restore();
  }
}
