import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';

const tau=Math.PI*2, hot='#fff6c7', gold='#ffbe52';

function stroke(g,width,color) {
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}

function circle(g,r) {
  g.beginPath();
  g.arc(0,0,r,0,tau);
}

function light(g,r,core,rim) {
  const fill=g.createRadialGradient(0,0,0,0,0,r);
  fill.addColorStop(0,core);
  fill.addColorStop(.64,'#ff631a24');
  fill.addColorStop(.86,rim);
  fill.addColorStop(1,'#ffa23500');
  g.fillStyle=fill;
  g.fillRect(-r,-r,r*2,r*2);
}

// Keep the damage boundary fixed. The four arcs are the cast timer.
function warning(g,r,t,quake) {
  const fill=g.createRadialGradient(0,0,0,0,0,r);
  fill.addColorStop(0,'#b81a2040');
  fill.addColorStop(.74,'#f02d1f64');
  fill.addColorStop(1,'#ff4c208e');
  circle(g,r);
  g.fillStyle=fill;
  g.fill();
  stroke(g,5,'#451526cf');
  stroke(g,3,'#ff4928');
  stroke(g,1,'#ffd485');
  circle(g,r-5);
  stroke(g,1.5,'#851e1a');
  g.save();
  for(let i=0;i<4;i++) {
    g.rotate(tau/4);
    g.beginPath();
    g.arc(0,0,r-5,.06,.06+t*(tau/4-.12));
    stroke(g,2.4,hot);
    if(quake) {
      polygon(g,'#651e21',[[r-1,0],[r-8,-5],[r-16,0],[r-8,5]]);
      polygon(g,gold,[[r-2,0],[r-8,-3],[r-14,0],[r-8,3]]);
      pixel(g,r-9,-1,2,2,hot);
    }
  }
  g.restore();
}

// Stable branching cuts, revealed only behind the leading edge of the wave.
function fissures(g,r,wave,t,rng) {
  g.save();
  circle(g,wave);
  g.clip();
  g.lineJoin='bevel';
  for(let i=0;i<10;i++) {
    const theta=(i+rng()*.62)*tau/10,length=(.57+rng()*.42)*r;
    const steps=6+Math.floor(rng()*5);
    g.save();
    g.rotate(theta);
    g.beginPath();
    g.moveTo(0,0);
    for(let j=1;j<=steps;j++) {
      const x=length*(j-.46*rng())/steps,y=(rng()-.5)*21;
      g.lineTo(x,y);
      if(j>1 && j<steps-1 && rng()<.33) {
        const fork=(rng()<.5?-1:1)*(9+rng()*14);
        g.lineTo(x+4,y+fork*.59);
        g.lineTo(x+13,y+fork*.63);
        g.lineTo(x+16,y+fork);
        g.moveTo(x,y);
      }
    }
    const w=2+rng()*3.5;
    stroke(g,w+2,'#241b20');
    stroke(g,w,'#993821');
    g.globalAlpha*=1-t*t;
    stroke(g,w*.55,gold);
    stroke(g,1,hot);
    g.restore();
  }
  g.restore();
}

function quake(g,r,t,rng) {
  const wave=r*(1-.86*(1-clamp(t*1.7,0,1))**3);
  fissures(g,r,wave,t,rng);
  g.save();
  g.globalAlpha*=1-t;
  light(g,wave*1.15,'#ffde6399','#ffae32bf');
  circle(g,wave);
  stroke(g,8,'#f98621af');
  stroke(g,4,gold);
  stroke(g,1.8,hot);
  for(let i=0;i<8;i++) {
    const start=i*tau/8+.17*t;
    g.beginPath();
    g.arc(0,0,wave*.85,start,start+.38+.24*rng());
    stroke(g,2,hot);
  }
  g.restore();

  // Dust stays on the floor while heavier pieces follow ballistic arcs.
  for(let i=0;i<28;i++) {
    const angle=(i+rng())*tau/28;
    const u=clamp((t-rng()*.13)/.85,0,1);
    const dist=r*(.24+rng()*.27+u*.43);
    const x=dist*Math.cos(angle),y=dist*Math.sin(angle);
    const size=2+rng()*5,lift=4*u*(1-u)*(10+rng()*34);
    if(!u || u>=1) continue;
    g.save();
    g.globalAlpha*=Math.min(1,(1-u)*3);
    ellipse(g,'#29182383',x,y,size*1.3,size*.56);
    const dust=size*(.6+u);
    ellipse(g,'#d07a4366',x,y-4*u,dust*1.65,dust);
    ellipse(g,'#efc28685',x+dust,y-5*u,dust,dust*.76);
    ellipse(g,'#ffe8bc85',x-dust*.4,y-8*u,dust*.75,dust*.68);
    for(let j=1;j<=3;j++) {
      const dx=Math.cos(angle+j*.57)*u*24,dy=Math.sin(angle+j*.57)*u*32;
      pixel(g,x+dx,y+dy-lift*.64,j,j,j===2?hot:gold);
    }
    g.translate(x,y-lift);
    g.rotate(angle+u*5);
    g.scale(size,size);
    polygon(g,'#29252b',[[-1,-.4],[0,-1],[1,-.65],[.8,.68],[-.3,.9],[-1,.36]]);
    polygon(g,'#b88a62',[[-1,-.4],[0,-1],[1,-.65],[.24,-.08]]);
    polygon(g,'#76534a',[[-1,-.4],[.24,-.08],[-.3,.9],[-1,.36]]);
    polygon(g,hot,[[-1,-.4],[0,-1],[.7,-.77],[-.1,-.64]]);
    g.restore();
  }
}

// A tapered crescent follows each talon. The short dark cut remains after
// the bright leading edge has passed.
function rake(g,length,width,begin,end,color) {
  const x=u=>length*(2*u-1),y=u=>length*(u-.5)**2;
  const mid=(begin+end)*.5;
  const cy=2*y(mid)-(y(begin)+y(end))*.5;
  width*=Math.min(1,(end-begin)*3);
  g.beginPath();
  g.moveTo(x(begin),y(begin));
  g.quadraticCurveTo(x(mid),cy-width,x(end),y(end));
  g.quadraticCurveTo(x(mid),cy+width,x(begin),y(begin));
  g.fillStyle=color;
  g.fill();
}

function claw(g,r,angle,t,rng,reduced) {
  g.save();
  g.rotate(angle);
  if(Math.cos(angle)<0) g.scale(1,-1);
  g.rotate(.78);
  if(t>=0 && !reduced) light(g,r,'#ffbc4688','#ff631a1c');
  for(let i=-1;i<=1;i++) {
    const length=r*(i===0?.94:.8);
    g.save();
    g.translate(i*2,r*(i*.24-.11));
    if(t<0) {
      rake(g,length,4,0,1,'#69102fa3');
      rake(g,length,1.4,0,1,'#ffb869d9');
    } else {
      const head=reduced?1:clamp(.5+t*3-i*.06,0,1);
      const tail=reduced?0:clamp((t-.17)*1.5,0,1);
      rake(g,length,7,0,head,'#49162b');
      rake(g,length,2,0,head,'#ff6939');
      if(head>tail) {
        rake(g,length,20,tail,head,'#ff451d4a');
        rake(g,length,12,tail,head,'#ff541dab');
        rake(g,length,7,tail,head,gold);
        rake(g,length,3.4,tail,head,hot);
      }
      if(!reduced) for(let j=0;j<9;j++) {
        const point=.25+.62*rng(),u=clamp((t-point*.24)*1.6,0,1);
        const x=(point*2-1)*length+u*(9+13*rng());
        const y=(point-.5)**2*length+(rng()-.5)*u*65;
        if(u<=0 || u>=1) continue;
        pixel(g,x-4,y,5,2,'#fa6718');
        pixel(g,x,y,2,2,hot);
      }
    }
    g.restore();
  }
  g.restore();
}

export function drawBearThreat(g,a,bear,reduced=false) {
  if(a.age<0) return;
  const r=a.radius,slam=a.skill==='quake' || a.skill==='tremor';
  const t=a.resolved?clamp((a.age-a.windup)/.37,0,1):-1;
  const angle=bear?Math.atan2(a.ty-bear.y,a.tx-bear.x):0;
  g.save();
  g.translate(a.tx,a.ty);
  if(t<0) warning(g,r,clamp(a.age/a.windup,0,1),slam);
  else {
    g.globalAlpha*=1-t*t;
    circle(g,r);
    stroke(g,2.5,gold);
  }
  if(slam) {
    if(t>=0 && !reduced) quake(g,r,t,randomFrom(a.id));
  } else claw(g,r,angle,t,randomFrom(a.id),reduced);
  g.restore();
}
