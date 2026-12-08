import {clamp,ellipse} from '../../engine/pixels.js';
import {kunBoss,tideRadius} from './boss-rules.js';

const tau=Math.PI*2;
const cells={
  kunWave:[224,104,112,86,39],
  kunGeyser:[184,168,92,146,44],
  kunSplash:[176,100,88,78,31],
  kunWhirlpool:[128,84,64,42,36]
};

const smooth=p=>{
  p=clamp(p,0,1);
  return p*p*(3-2*p);
};

function arc(g,r,start,end) {
  g.beginPath();
  g.arc(0,0,Math.max(1,r),start,end);
  g.stroke();
}

function pathStroke(g,color,width) {
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function band(g,inner,outer,start,end) {
  g.beginPath();
  g.arc(0,0,Math.max(1,outer),start,end);
  g.arc(0,0,Math.max(1,inner),end,start,true);
  g.closePath();
  g.fill();
}

function surfaceRing(g,r,time,angle=0,span=tau) {
  const end=angle+span;
  g.lineWidth=2;
  g.strokeStyle='#71b6ec83';
  arc(g,r,angle,end);
  g.strokeStyle='#c4f8ffbe';
  g.lineWidth=3;
  g.setLineDash([18,13,4,9]);
  g.lineDashOffset=-time*22;
  arc(g,r,angle,end);
  g.setLineDash([]);
}

function warningLane(g,length,halfWidth,p) {
  const gradient=g.createLinearGradient(0,-halfWidth,0,halfWidth);
  gradient.addColorStop(0,'#45bcca72');
  gradient.addColorStop(.5,'#14538229');
  gradient.addColorStop(1,'#45bcca72');
  g.fillStyle=gradient;
  g.fillRect(0,-halfWidth,length,halfWidth*2);
  g.strokeStyle='#9defffce';
  g.lineWidth=2;
  g.strokeRect(0,-halfWidth,length,halfWidth*2);
  g.strokeStyle='#daf8ffb0';
  g.lineWidth=3;
  for (let x=(p*112)%112;x<length-18;x+=112) {
    g.beginPath();
    g.moveTo(x-12,-10);
    g.lineTo(x+6,0);
    g.lineTo(x-12,10);
    g.stroke();
  }
}

function wake(g,head,halfWidth,opacity) {
  if (head<=0) return;
  const back=Math.max(0,head-370);
  const gradient=g.createLinearGradient(back,0,head,0);
  gradient.addColorStop(0,'#19769600');
  gradient.addColorStop(.6,'#168bbb8a');
  gradient.addColorStop(.87,'#39bddda1');
  gradient.addColorStop(1,'#b8f4fbd9');
  g.save();
  g.globalAlpha*=opacity;
  g.fillStyle=gradient;
  g.beginPath();
  g.moveTo(back,0);
  g.bezierCurveTo(back+48,-14,head-88,-halfWidth*.86,head,-halfWidth);
  g.quadraticCurveTo(head-12,0,head,halfWidth);
  g.bezierCurveTo(head-106,halfWidth*.94,back+60,23,back,0);
  g.fill();
  for (let i=0;i<8;i++) {
    const x=Math.max(back,head-32-i*40);
    const y=(i%2?1:-1)*halfWidth*(.49+.07*(i%4));
    g.beginPath();
    g.moveTo(Math.max(back,x-58),y*.8);
    g.quadraticCurveTo(x-13,y*.81,Math.min(x+32,head),y);
    pathStroke(g,i%2?'#aaf7ff9c':'#69cce6aa',i%3?2:4);
  }
  g.restore();
}

function radialWave(g,r,halfWidth,time,start,end,opacity,reduced) {
  const inner=Math.max(1,r-halfWidth);
  const outer=Math.max(inner+1,r+halfWidth);
  g.save();
  g.globalAlpha*=opacity;
  const gradient=g.createRadialGradient(0,0,inner,0,0,outer);
  gradient.addColorStop(0,'#1a7e9e00');
  gradient.addColorStop(.25,'#1a68b373');
  gradient.addColorStop(.6,'#198eccc9');
  gradient.addColorStop(.83,'#6edbebba');
  gradient.addColorStop(1,'#c6fbff24');
  g.fillStyle=gradient;
  band(g,inner,outer,start,end);
  g.strokeStyle='#a0ecfd92';
  g.lineWidth=2;
  arc(g,outer,start,end);
  const count=Math.ceil((end-start)*Math.max(5,r/44));
  const step=(end-start)/count;
  for (let i=0;i<count;i++) {
    const a=start+i*step;
    const wobble=Math.sin(i*1.77+time*8);
    const crest=r+wobble*halfWidth*.25;
    const mid=a+step*.5;
    const endAngle=a+step*(.82+.15*wobble);
    g.beginPath();
    g.moveTo(Math.cos(a)*(crest-5),Math.sin(a)*(crest-5));
    g.quadraticCurveTo(Math.cos(mid)*(crest+14),Math.sin(mid)*(crest+14),
      Math.cos(endAngle)*crest,Math.sin(endAngle)*crest);
    pathStroke(g,i%5===2?'#ecfefff2':'#abf5fbd9',i%5===2?6:3+2*wobble);
    if (reduced || i%2===0) continue;
    g.strokeStyle='#7bddf479';
    g.lineWidth=2;
    arc(g,r-halfWidth*.57,a+step*.26,a+step*.88);
    const aa=a+step*.42;
    const drift=crest+halfWidth*(.22+.41*Math.sin(i*2.7+time*5)**2);
    const size=2+i%4;
    g.fillStyle=i%3?'#b9f8ffbd':'#efffffeb';
    g.fillRect(Math.round(Math.cos(aa)*drift),Math.round(Math.sin(aa)*drift),size,size*.65);
  }
  g.restore();
}

export function createKunVfx(atlases) {
  function stamp(g,key,p,x,y,scaleX,scaleY=scaleX,opacity=1,flip=false) {
    const [w,h,px,py,n]=cells[key];
    const frame=Math.min(n-1,Math.floor(clamp(p,0,1)*n));
    g.save();
    g.globalAlpha*=opacity;
    g.translate(Math.round(x),Math.round(y));
    g.scale(flip?-1:1,1);
    g.imageSmoothingEnabled=false;
    g.drawImage(atlases[key],frame%8*w,Math.floor(frame/8)*h,w,h,-px*scaleX,-py*scaleY,w*scaleX,h*scaleY);
    g.restore();
  }

  function whirlpool(g,time,r,p,reduced) {
    const frame=reduced?.20:(time*.71)%1;
    stamp(g,'kunWhirlpool',frame,0,0,r/60,r/42,.28+.56*p);
  }

  function windup(g,attack,rule,p,time,reduced) {
    if (attack.kind==='surge') {
      g.save();
      g.rotate(Math.atan2(attack.dy,attack.dx));
      warningLane(g,attack.length,rule.halfWidth,p);
      g.restore();
      const charge=smooth(p*1.25);
      stamp(g,'kunSplash',.1+.17*charge,0,2,.75+charge,1.1,.72*charge);
    } else if (attack.kind==='tail') {
      const angle=Math.atan2(attack.dy,attack.dx);
      g.fillStyle='#8cb5e333';
      band(g,0,rule.range,angle-rule.halfAngle,angle+rule.halfAngle);
      surfaceRing(g,rule.range,reduced?0:time,angle-rule.halfAngle,rule.halfAngle*2);
      g.strokeStyle='#abd6f4a9';
      g.lineWidth=2;
      g.beginPath();
      for (const edge of [angle-rule.halfAngle,angle+rule.halfAngle]) {
        g.moveTo(0,0);
        g.lineTo(Math.cos(edge)*rule.range,Math.sin(edge)*rule.range);
      }
      g.stroke();
      radialWave(g,rule.range*(.27+.66*p),18,time,angle-rule.halfAngle,angle+rule.halfAngle,.15+.43*p,reduced);
    } else if (attack.kind==='breach') {
      whirlpool(g,time,rule.radius,p,reduced);
      surfaceRing(g,rule.radius,reduced?0:time);
    } else {
      whirlpool(g,time,188,p,reduced);
      radialWave(g,64+93*p,18,time,0,tau,.38+.33*p,reduced);
    }
  }

  function surge(g,attack,rule,p) {
    const head=attack.length*p;
    g.save();
    g.rotate(Math.atan2(attack.dy,attack.dx));
    wake(g,head,rule.halfWidth,1);
    g.restore();
    const x=head*attack.dx, y=head*attack.dy;
    const facingLeft=attack.dx<0;
    // The stock wave moves within its cell. Anchor its crest to the server's advancing hit front.
    const crestPhase=.19+.25*p+.18*p**3;
    const t=crestPhase*3.17;
    const crestX=t<1.2 ? -80+36*(1-Math.cos(Math.PI*t/1.2)) :
      -8+30*(1-(1-clamp((t-1.2)/1.4,0,1))**3);
    const scale=2.55;
    const size=smooth(p*8);
    ellipse(g,'#0830536e',x-attack.dx*40,y+7,112*size,26);
    stamp(g,'kunWave',crestPhase,x-Math.sign(attack.dx)*crestX*scale,y,scale,2.9,size,facingLeft);
    stamp(g,'kunSplash',.24+.23*p,x-attack.dx*31,y+3,1.45,1.35,.62*size);
  }

  function tail(g,attack,rule,p,time,reduced) {
    const q=clamp((p-.31)/.69,0,1);
    const angle=Math.atan2(attack.dy,attack.dx);
    const start=angle-rule.halfAngle, end=angle+rule.halfAngle;
    if (p<.31) {
      radialWave(g,rule.range*(.9+.1*p/.31),20,time,start,end,.57,reduced);
      return;
    }
    g.fillStyle='#307cb44b';
    band(g,0,rule.range,start,end);
    surfaceRing(g,rule.range,time,start,end-start);
    radialWave(g,rule.range*(.24+.73*smooth(q)),34,time,start,end,.94,reduced);
    const spread=reduced?[0]:[-.63,-.31,0,.31,.63];
    for (const offset of spread) {
      const a=angle+offset;
      const r=rule.range*(.36+.54*smooth(q))*(1-.13*Math.abs(offset));
      stamp(g,'kunSplash',.21+.54*q,Math.cos(a)*r,Math.sin(a)*r,2,1.9,.94-.45*q,offset<0);
    }
  }

  function breach(g,rule,p,time,reduced) {
    if (p<.43) {
      whirlpool(g,time,rule.radius,1,reduced);
      surfaceRing(g,rule.radius,reduced?0:time);
      return;
    }
    const q=(p-.43)/.57;
    radialWave(g,rule.radius*(.38+.62*smooth(q)),23,time,0,tau,1-q*.34,reduced);
    if (!reduced) {
      stamp(g,'kunGeyser',.11+.68*q,-73,-18,2,2.25,.63);
      stamp(g,'kunGeyser',.16+.62*q,70,-11,2.15,2.45,.77,true);
    }
    stamp(g,'kunGeyser',.025+.65*q,0,9,3.1,3.25,1);
    stamp(g,'kunSplash',.16+.65*q,0,10,3.2,2.1,.87);
  }

  function tide(g,rule,p,time,reduced) {
    const r=tideRadius(p);
    radialWave(g,r,rule.halfWidth,time,0,tau,.97,reduced);
    if (reduced) return;
    const count=Math.max(3,Math.ceil(tau*r/150));
    for (let i=0;i<count;i++) {
      const a=tau*(i+.30*Math.sin(i*4.7))/count;
      const cell=.22+.19*(.5+.5*Math.sin(i*2.4+p*32));
      const crest=r+rule.halfWidth*.26*Math.sin(i*1.45+p*11);
      const size=1.16+.44*Math.sin(i*3.17)**2;
      stamp(g,'kunSplash',cell,Math.cos(a)*crest,Math.sin(a)*crest,size,size*1.1,.46+(i%4)*.12,i%2===0);
    }
  }

  return (g,attack,phase,p,time,reduced)=>{
    g.save();
    g.translate(attack.x,attack.y);
    const rule=kunBoss[attack.kind];
    if (phase==='windup') windup(g,attack,rule,p,time,reduced);
    else if (phase==='attack') {
      if (attack.kind==='surge') surge(g,attack,rule,p);
      if (attack.kind==='tail') tail(g,attack,rule,p,reduced?0:time,reduced);
      if (attack.kind==='breach') breach(g,rule,p,reduced?0:time,reduced);
      if (attack.kind==='tide') tide(g,rule,p,reduced?0:time,reduced);
    }
    g.restore();
  };
}
