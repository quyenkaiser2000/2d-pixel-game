import {clamp,ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {drawBearThreat} from './bear-zone.js';

const tau=Math.PI*2;
const poison=new Set(['spit','venom']);
const spikes=new Set(['root','snare','howl','briar','thicket']);
const helpful=new Set(['haven','bond','mend','pack']);
const projectile=new Set(['rock','leap']);

function trail(g,points,color,width) {
  g.beginPath();
  for(const [x,y] of points) g.lineTo(x,y);
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function jadeWhip(g,a,age,rng) {
  const angle=Math.atan2(a.ty-a.y,a.tx-a.x);
  const length=Math.hypot(a.tx-a.x,a.ty-a.y);
  const reach=length*Math.min(1,age*8);
  g.save();
  g.translate(a.x,a.y);
  g.rotate(angle);
  const points=[[0,0]];
  for(let x=4;x<=reach;x+=5) {
    const y=Math.sin(x*.055-age*26)*8;
    points.push([x,y]);
    if(rng()>.47) continue;
    const d=rng()>.5?1:-1;
    polygon(g,'#eba767',[[x-3,y],[x+4,y],[x-5,y+17*d]]);
    polygon(g,'#9bcc65',[[x-5,y],[x+16,y-9*d],[x+30,y-11*d],[x+9,y]]);
  }
  trail(g,points,'#213124',10);
  trail(g,points,'#429356',7);
  trail(g,points.map(([x,y])=>[x,y-2]),'#eaff90',2);
  g.restore();
}

function burst(g,a,age,rng) {
  const {tx:x,ty:y,radius:r,skill}=a;
  const t=clamp(age/.37,0,1);
  if(skill==='vine') jadeWhip(g,a,age,rng);
  if(skill==='spit' || skill==='frost') {
    const ice=skill==='frost';
    trail(g,[[a.x,a.y],[x,y]],ice?'#2f91aa':'#9150ae',9);
    trail(g,[[a.x,a.y],[x,y]],ice?'#e0ffff':'#f7dedb',2);
    for(let i=0;i<30;i++) {
      const fraction=(rng()+t*.72)%1;
      const u=a.x+(x-a.x)*fraction+(rng()-.5)*r*1.6;
      const v=a.y+(y-a.y)*fraction+(rng()-.5)*r*1.6;
      if(ice) polygon(g,'#c4feff',[[u,v-8],[u-3,v],[u,v+4],[u+2,v]]);
      else ellipse(g,'#c489f6',u,v,3,3);
      pixel(g,u,v-2,2,2,'#fffac4');
    }
  }
  if(['tremor','leap','rock'].includes(skill)) {
    for(let i=0;i<10;i++) {
      const theta=i*2.41;
      const dx=Math.cos(theta)*r,dy=Math.sin(theta)*r;
      const fissure=[[x,y],[x+dx*.28+5,y+dy*.28],[x+dx*.5,y+dy*.5+9],[x+dx*t,y+dy*t]];
      trail(g,fissure,'#2e201c',4);
      trail(g,fissure,'#ffbd57',1.4);
      const u=x+dx*(t*.55+.3),v=y+dy*(t*.55+.3)-Math.sin(t*Math.PI)*(rng()*39+10);
      polygon(g,'#38434b',[[u-6,v],[u-1,v-6],[u+6,v-2],[u+2,v+6],[u-2,v+5]]);
      pixel(g,u-3,v-3,6,3,'#b6b294');
    }
  }
  if(skill==='rake' || skill==='bite') {
    g.save();
    g.translate(x,y);
    g.rotate(a.id%2?.81:-.81);
    for(let j=-1;j<=1;j++) {
      const u=j*r*.28;
      const slash=[[u+7,-r*.86],[u-2,-r*.28],[u,r*.23],[u+14,r*.84]];
      trail(g,slash,'#ef6636',6);
      trail(g,slash,'#fff4ac',2);
    }
    g.restore();
  }
  if(skill==='bloom' || skill==='haven') {
    for(let i=0;i<12;i++) {
      const angle=i*tau/12+t*.8;
      const point=(ratio,offset)=>[x+Math.cos(angle+offset)*r*ratio,y+Math.sin(angle+offset)*r*ratio];
      const petal=[point(.28,0),point(.62,-.2),point(.99,0),point(.64,.15)];
      polygon(g,'#c2f48185',petal);
      trail(g,petal,'#fff892',2);
    }
  }
}

function path(g,x,y,tx,ty,r) {
  const dx=tx-x,dy=ty-y;
  const angle=Math.atan2(dy,dx);
  g.beginPath();
  if(!dx && !dy) g.arc(x,y,r,0,tau);
  else {
    g.arc(x,y,r,angle+Math.PI/2,angle+Math.PI*1.5);
    g.arc(tx,ty,r,angle-Math.PI/2,angle+Math.PI/2);
  }
  g.closePath();
}

function danger(g,a,reduced) {
  const {x,y,tx,ty,radius:r,age,windup,skill}=a;
  if(age<0) return;
  const t=clamp(age/windup,0,1);
  const small=projectile.has(skill);
  const startX=small?tx:x,startY=small?ty:y;
  const safe=skill==='haven';
  const tint=helpful.has(skill)?'#61ffba':poison.has(skill)?'#db87ff':
    skill==='frost'?'#6fddff':spikes.has(skill)?'#ff963d':'#ff5440';
  const end=age-windup-(a.travel??0);
  const after=a.resolved?clamp(end/(a.duration??.37),0,1):0;
  g.save();
  g.globalAlpha*=1-after**3;
  path(g,startX,startY,tx,ty,r);
  if(safe) {
    g.rect(110,88,740,464);
    g.fillStyle='#86213f59';
    g.fill('evenodd');
    path(g,tx,ty,tx,ty,r);
  }
  g.fillStyle=tint+'41';
  g.fill();
  g.strokeStyle='#281831a8';
  g.lineWidth=4;
  g.stroke();
  g.strokeStyle=tint;
  g.lineWidth=2.2;
  g.stroke();
  if(!a.resolved) {
    path(g,startX,startY,tx,ty,Math.max(1,r*t));
    g.fillStyle=tint+'48';
    g.fill();
    g.strokeStyle='#fff2ba';
    g.lineWidth=1.4;
    g.stroke();
    const angle=Math.atan2(ty-y,tx-x);
    if(!small && (x!==tx || y!==ty)) {
      g.save();
      g.translate(x,y);
      g.rotate(angle);
      for(let i=18;i<Math.hypot(tx-x,ty-y);i+=35) {
        polygon(g,'#fff2baaa',[[i-6,-7],[i+4,0],[i-6,7],[i-3,0]]);
      }
      g.restore();
    }
    if(skill==='rock') {
      const p=clamp((t-.21)/.79,0,1);
      const u=x+(tx-x)*p,v=y+(ty-y)*p-48*(1-p)-Math.sin(p*Math.PI)*77;
      ellipse(g,'#171f2a',u,v,11,10);
      ellipse(g,'#697578',u,v-1,9,8);
      pixel(g,u-6,v-6,8,4,'#b6bd9e');
    }
  }
  const time=reduced?0:age;
  const rng=randomFrom(a.id);
  if(spikes.has(skill) || poison.has(skill) || safe || helpful.has(skill)) {
    for(let i=0;i<16;i++) {
      const angle=i*2.4;
      const px=tx+Math.cos(angle)*r*rng(),py=ty+Math.sin(angle)*r*rng();
      const u=(rng()+time*.88)%1;
      if(a.resolved && spikes.has(skill)) {
        const lift=(12+rng()*27)*Math.min(1,end*12)*(1-after*.6);
        polygon(g,'#4e302b',[[px-6,py+1],[px+6,py+1],[px+4,py-lift]]);
        polygon(g,'#ab5c33',[[px-4,py],[px+1,py-4],[px+4,py-lift]]);
        pixel(g,px+3,py-lift,2,5,'#ffe19d');
      } else {
        pixel(g,px,py-16*u,2,4,tint);
        pixel(g,px,py-16*u,1,2,'#fff9b3');
      }
    }
  }
  if(a.resolved && !a.duration) {
    if(!reduced) burst(g,a,end,rng);
    g.lineWidth=4*(1-after)+.5;
    g.strokeStyle='#fff2bf';
    path(g,startX,startY,tx,ty,r*(.75+after*.34));
    g.stroke();
    for(let i=0;i<12;i++) {
      const angle=i*tau/12;
      const radius=r*(.65+after*.47);
      pixel(g,tx+Math.cos(angle)*radius,ty+Math.sin(angle)*radius-26*after,3,3,tint);
    }
  }
  g.restore();
}

export function drawTowerThreats(ctx,snapshot,reduced=false) {
  for(const a of snapshot.attacks) {
    if(a.skill==='quake' || a.skill==='claw') {
      drawBearThreat(ctx,a,snapshot.enemies.find(e=>e.id===a.owner),reduced);
    } else danger(ctx,a,reduced);
  }
  const king=snapshot.enemies.find(enemy=>enemy.shield);
  if(!king) return;
  ctx.save();
  ctx.strokeStyle='#64ffbaae';
  ctx.lineWidth=2;
  ctx.setLineDash([5,5]);
  ctx.lineDashOffset=reduced?0:-snapshot.elapsed*20;
  for(const e of snapshot.enemies) {
    if(e.kind!=='sapling' || !e.hp) continue;
    ctx.beginPath();
    ctx.moveTo(e.x,e.y-8);
    ctx.lineTo(king.x,king.y-9);
    ctx.stroke();
  }
  ctx.restore();
}
