import {ascentArea, bodyAim, bodyTiming, longDomainArea} from '../skills/body-combat.js';
import {traceSkillArea} from '../skills/ground-aim.js';
import {drawBronzeDragon} from './bronze-dragon.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const tau=Math.PI*2;
const colors={black:'#1a1013',bronze:'#845635',gold:'#ffcf73',white:'#fff2cd'};

export function drawBodyAim(ctx,project,hero,world,{skill,center},seals,empowered) {
  const plan=bodyAim(skill,hero,center,world);
  if (!plan) return;
  const valid=plan.valid && seals>=(skill.minimumSeals ?? 0);
  const color=valid?'#ffc67b':'#ff776c';
  ctx.save();
  if (skill.aim==='direction') {
    const {end,axis}=plan;
    const side={x:-axis.y*skill.halfWidth,y:axis.x*skill.halfWidth};
    const points=[
      project(hero.x+side.x,hero.y+side.y),
      project(end.x+side.x,end.y+side.y),
      project(end.x+axis.x*9,end.y+axis.y*9),
      project(end.x-side.x,end.y-side.y),
      project(hero.x-side.x,hero.y-side.y)
    ];
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
    ctx.closePath();
  } else {
    traceSkillArea(ctx,project,hero,{shape:'circle',radius:skill.range});
    ctx.strokeStyle='#a5ddd5c0';
    ctx.setLineDash([4,5]);
    ctx.stroke();
    ctx.setLineDash([]);
    const area=skill.minimumSeals ? ascentArea(seals) : skill.area;
    traceSkillArea(ctx,project,center,area);
  }
  ctx.lineWidth=1.3;
  ctx.fillStyle=valid?'#ffb66a2e':'#e54f4438';
  ctx.strokeStyle=color;
  ctx.fill();
  ctx.stroke();
  if (skill.id==='tran-nhac' && empowered && valid) {
    traceSkillArea(ctx,project,center,{shape:'circle',radius:20});
    ctx.fillStyle='#ffda794a';
    ctx.fill();
    ctx.strokeStyle='#fff3b2';
    ctx.stroke();
  }
  ctx.restore();
}

function pointFx(ctx,color,x,y,w=2,h=w) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}

function groundRing(ctx,project,center,radius,color,alpha) {
  if (radius<=0) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  traceSkillArea(ctx,project,center,{shape:'circle',radius});
  ctx.strokeStyle=color;
  ctx.lineWidth=1.7;
  ctx.stroke();
  ctx.restore();
}

function burst(ctx,x,y,t,scale,reduced) {
  if (t>=.54) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.globalAlpha*=1-t/.54;
  const count=reduced?8:23;
  for (let i=0;i<count;i++) {
    const angle=i*2.39996, velocity=(37+i%7*11)*scale;
    const d=velocity*t, h=Math.sin(clamp(t/.54)*Math.PI)*(4+i%6*3)*scale;
    pointFx(ctx,i%6===0?colors.white:i%3?colors.gold:colors.bronze,
      Math.cos(angle)*d,Math.sin(angle)*d*.66-h,i%5===0?3:2,i%4===0?3:2);
  }
  ctx.restore();
}

function shockwave(ctx,project,hit,t,reduced) {
  const wave=1-(1-clamp(t/.36))**2.7;
  if (wave<=0 || wave>=1) return;
  const radius=hit.radius*wave;
  groundRing(ctx,project,hit,radius,colors.white,(1-wave)*.88);
  groundRing(ctx,project,hit,radius*.82,colors.gold,(1-wave)*.66);
  if (reduced) return;
  ctx.save();
  ctx.globalAlpha*=1-wave;
  for (let i=0;i<12;i++) {
    const angle=i*tau/12+.14*(i%3);
    const r=radius*(.80+.18*(i%4));
    const [x,y]=project(hit.x+Math.cos(angle)*r,hit.y+Math.sin(angle)*r,4+8*(i%3));
    flash(ctx,x,y,3+i%4,.63);
  }
  ctx.restore();
}

function flash(ctx,x,y,r,alpha) {
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.translate(x,y);
  ctx.fillStyle=colors.white;
  ctx.beginPath();
  ctx.moveTo(-r,0);
  ctx.lineTo(-3,-3); ctx.lineTo(0,-r*.72); ctx.lineTo(3,-4);
  ctx.lineTo(r,0); ctx.lineTo(3,4); ctx.lineTo(0,r*.45); ctx.lineTo(-3,4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function groundDebris(ctx,x,y,t,scale,reduced) {
  if (t>=.78) return;
  ctx.save();
  ctx.globalAlpha*=1-t/.78;
  ctx.translate(x,y);
  for (let i=0;i<(reduced?5:14);i++) {
    const angle=i*2.39996, travel=t*(45+i%6*14)*scale;
    const dx=Math.cos(angle)*travel, dy=Math.sin(angle)*travel*.58;
    const lift=Math.max(0,t*(84+i%4*11)-t*t*172)*scale;
    const size=(2+i%4)*scale;
    ctx.save();
    ctx.translate(dx,dy-lift);
    ctx.rotate(angle+t*(i%2?5:-5));
    ctx.fillStyle=colors.black;
    ctx.fillRect(-size/2-1,-size/2-1,size+2,size+2);
    ctx.fillStyle=colors.bronze;
    ctx.fillRect(-size/2,-size/2,size,size);
    ctx.fillStyle=colors.gold;
    ctx.fillRect(-size/2,-size/2,size,1);
    ctx.restore();
  }
  ctx.restore();
}

function orbitingStars(ctx,x,y,t) {
  for (let i=0;i<3;i++) {
    const angle=t*6+i*tau/3;
    const depth=.53+.40*(1+Math.sin(angle))/2;
    flash(ctx,x+Math.cos(angle)*11,y-34+Math.sin(angle)*3,3.5,depth*Math.min(1,(1.5-t)*5));
  }
}

function groundScales(ctx,project,hit,t) {
  const {axis}=hit;
  ctx.save();
  ctx.globalAlpha*=.8*(1-clamp(t/.6));
  for (let i=0;i<11;i++) {
    const back=i*3+t*11, side=(i%2?1:-1)*(2+i%4*2);
    const [x,y]=project(hit.x-axis.x*back-axis.y*side,hit.y-axis.y*back+axis.x*side,1);
    pointFx(ctx,i%3===0?colors.white:colors.gold,x,y,2,1);
  }
  ctx.restore();
}

function fissures(ctx,project,hit,alpha) {
  ctx.save();
  ctx.globalAlpha*=alpha;
  const reach=hit.radius*.94;
  for (let n=0;n<8;n++) {
    const a=n*tau/8+n%2*.17;
    const [x,y]=project(hit.x,hit.y);
    ctx.beginPath();
    ctx.moveTo(x,y);
    for (let s=1;s<=5;s++) {
      const r=reach*s/5;
      const jitter=s%2 ? .11 : -.06;
      ctx.lineTo(...project(hit.x+Math.cos(a+jitter)*r,hit.y+Math.sin(a+jitter)*r));
    }
    ctx.lineWidth=3;
    ctx.strokeStyle=colors.black;
    ctx.stroke();
    ctx.lineWidth=1;
    ctx.strokeStyle=colors.gold;
    ctx.stroke();
  }
  ctx.restore();
}

function coil(project,point,angle,radius,z,span,count=32) {
  return Array.from({length:count},(_,i)=>{
    const t=i/(count-1), a=angle-t*span;
    return project(point.x+Math.cos(a)*radius,point.y+Math.sin(a)*radius,z(t));
  });
}

function strikeDragon(ctx,project,hit,reduced) {
  const t=hit.age, strength=hit.seals>=4?1.5:hit.seals>=2?1.16:.76;
  const size=strength*(hit.charged?1.18:1);
  const from=hit.from ?? hit;
  const {axis}=hit;
  const dx=hit.x-from.x,dy=hit.y-from.y;
  const advance=.62+.38*clamp(t/.11);
  const points=Array.from({length:11},(_,i)=>{
    const s=i/10;
    return project(from.x+dx*advance-axis.x*s*41+Math.sin(s*4)*axis.y*6,
      from.y+dy*advance-axis.y*s*41-Math.sin(s*4)*axis.x*6,16+s*8);
  });
  drawBronzeDragon(ctx,points,{time:t,size,seals:hit.seals,alpha:1-clamp(t/.35),reduced});
}

function horn(ctx,project,hit,reduced) {
  const t=hit.age, alpha=1-clamp(t/.27);
  if (!alpha) return;
  const axis=hit.axis, tip=hit.rear ?? hit;
  const [ox,oy]=project(hit.from.x,hit.from.y,15), [x,y]=project(tip.x,tip.y,11);
  const dx=x-ox,dy=y-oy, length=Math.hypot(dx,dy) || 1;
  ctx.save();
  ctx.translate(ox,oy);
  ctx.rotate(Math.atan2(dy||axis.y,dx||axis.x));
  ctx.globalAlpha*=alpha;
  ctx.fillStyle=colors.black;
  ctx.beginPath();
  ctx.moveTo(-9,-5); ctx.lineTo(-10,8); ctx.lineTo(length*.43,8);
  ctx.lineTo(length+16,0); ctx.lineTo(length*.38,-4); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle=colors.gold; ctx.lineWidth=1.6; ctx.stroke();
  ctx.strokeStyle=colors.white; ctx.beginPath(); ctx.moveTo(-3,3); ctx.lineTo(length+12,0); ctx.stroke();
  if (hit.charged&&!reduced) for(let i=0;i<8;i++) {
    pointFx(ctx,colors.gold,length*(i+1)/9,(i%2?-1:1)*(4+t*39+i%3*4),2,2);
  }
  ctx.restore();
}

function drawImpacts(ctx,project,hits,layer,reduced) {
  for (const hit of hits) {
    const t=hit.age, fade=1-clamp(t/.58);
    const [x,y]=project(hit.x,hit.y,hit.kind==='fist'||hit.kind==='horn'||hit.kind==='elbow'?13:0);
    const heavy=hit.kind==='slam'||hit.kind==='ascend'||hit.kind==='field-start';
    if (layer==='back') {
      if (hit.kind==='dragon-palm' && hit.seals>=4 && !reduced) groundScales(ctx,project,hit,t);
      if (hit.radius) {
        groundRing(ctx,project,hit,hit.radius*(1-(1-clamp(t/.31))**3),colors.gold,fade);
        if (heavy) {
          fissures(ctx,project,hit,fade*.86);
          shockwave(ctx,project,hit,t,reduced);
        }
      }
      continue;
    }
    if (hit.kind==='dragon-palm') strikeDragon(ctx,project,hit,reduced);
    else if (hit.kind==='horn') horn(ctx,project,hit,reduced);
    else if (hit.kind==='elbow' && t<.25) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(hit.axis.y,hit.axis.x));
      ctx.globalAlpha*=1-t/.25;
      ctx.beginPath();
      ctx.ellipse(0,0,20,12,0,-2,1.45);
      ctx.lineWidth=5;
      ctx.strokeStyle=colors.black;
      ctx.stroke();
      ctx.lineWidth=1.3;
      ctx.strokeStyle=colors.gold;
      ctx.stroke();
      ctx.restore();
    } else if (hit.kind==='slam' && hit.charged && t<.47) {
      const points=coil(project,hit,t*8,34*(1-t*.6),s=>7+s*62,5.7);
      drawBronzeDragon(ctx,points,{time:t,size:1.34,seals:5,alpha:1-t/.47,reduced});
    }
    if (hit.kind==='field-stun') orbitingStars(ctx,x,y,t);
    if (heavy) groundDebris(ctx,x,y,t,hit.kind==='ascend'?1.4:1,reduced);
    if (t<.13) flash(ctx,x,y,heavy?30:12,(1-t/.13)*(reduced?.52:.92));
    burst(ctx,x,y,t,heavy?1.32:1,reduced);
  }
}

function drawFlight(ctx,project,flight,reduced) {
  const trail=[flight,...flight.trail];
  const age=flight.age;
  const raw=trail.slice(0,22);
  if (raw.length<2) raw.push({x:flight.x-flight.axis.x*13,y:flight.y-flight.axis.y*13});
  const points=raw.map(({x,y},i)=>project(x+Math.sin(age*13+i*.6)*3,y,23+Math.sin(age*9+i*.58)*6));
  drawBronzeDragon(ctx,points,{time:age,size:1.36,seals:4,reduced});
}

function drawField(ctx,project,field,layer,reduced) {
  const t=field.age, opacity=Math.min(1,t*4,(6-t)*1.2), radius=longDomainArea.radius;
  if (layer==='back') {
    ctx.save();
    ctx.globalAlpha*=opacity;
    traceSkillArea(ctx,project,field,longDomainArea);
    ctx.fillStyle='#97702a34';
    ctx.fill();
    ctx.restore();
    groundRing(ctx,project,field,radius,colors.gold,opacity);
    groundRing(ctx,project,field,radius-8,colors.bronze,opacity*.72);
    return;
  }
  const emergence=Math.min(1,t*2.25,(6-t)*2);
  const points=coil(project,field,-Math.PI*.51+t*.11,radius-7,
    s=>emergence*(10+(1-s)**9*42),tau*.93,80);
  drawBronzeDragon(ctx,points,{time:t,size:1.58,seals:4,alpha:opacity,reduced});
  ctx.save();
  ctx.globalAlpha*=opacity;
  for (let i=0;i<(reduced?7:19);i++) {
    const a=i*2.39996+t*.55,r=30+(i*19)%90;
    const [x,y]=project(field.x+Math.cos(a)*r,field.y+Math.sin(a)*r,7+(i*5+t*18)%28);
    pointFx(ctx,colors.gold,x,y,i%4===0?3:1,2);
  }
  ctx.restore();
}

function drawAscent(ctx,project,action,layer,reduced) {
  const t=action.age;
  const radius=ascentArea(action.seals).radius;
  if (layer==='back') {
    if (t<bodyTiming.ascentImpact) {
      const charge=clamp(t/bodyTiming.ascentImpact);
      ctx.save();
      traceSkillArea(ctx,project,action.end,{shape:'circle',radius});
      ctx.globalAlpha*=.13+.16*charge;
      ctx.fillStyle=colors.bronze;
      ctx.fill();
      ctx.restore();
      groundRing(ctx,project,action.end,radius,colors.gold,.75+.24*charge);
      groundRing(ctx,project,action.end,radius*(1-charge),colors.white,.50+.50*charge);
    }
    return;
  }
  if (t>=bodyTiming.ascentRelease && t<.64) {
    const u=clamp((t-bodyTiming.ascentRelease)/.35);
    const points=Array.from({length:22},(_,i)=>project(action.from.x+Math.sin(i*.42+t*12)*7,action.from.y,23+u*220-i*7.5));
    const [bx,by]=project(action.from.x,action.from.y,19);
    const [tx,ty]=project(action.from.x,action.from.y,25+u*217);
    ctx.save();
    ctx.globalAlpha*=.78*(1-u);
    for (const [color,width] of [[colors.black,12],[colors.bronze,6],[colors.gold,2]]) {
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.beginPath();
      ctx.moveTo(bx,by);
      ctx.lineTo(tx,ty);
      ctx.stroke();
    }
    ctx.restore();
    drawBronzeDragon(ctx,points,{time:t,size:1.22,seals:action.seals,alpha:Math.min(1,(1-u)*4),reduced});
  }
  if (t>=.84 && t<bodyTiming.ascentImpact) {
    const u=clamp((t-.84)/(bodyTiming.ascentImpact-.84)), z=(1-u)*236;
    const points=Array.from({length:24},(_,i)=>project(action.end.x+Math.sin(i*.33)*7,action.end.y,z+i*7));
    drawBronzeDragon(ctx,points,{time:t,size:1.17+(action.seals-3)*.54,seals:action.seals,reduced});
  }
}

function aura(ctx,project,hero,state,layer,reduced) {
  const {action,empowered,seals,formTime}=state;
  const guard=action?.skill.id==='kim-cuong-the';
  const axis=action?.axis;
  const age=action?.age ?? 0;
  if (layer==='back') {
    if (formTime || seals>=4) {
      const opacity=formTime?Math.min(formTime*2,.91):.46;
      const elapsed=performance.now()/1000;
      const points=coil(project,hero,-Math.PI*.56+elapsed*.65,formTime?35:26,
        s=>12+Math.sin((1-s)*Math.PI*.8)*21,Math.PI*1.66,31);
      drawBronzeDragon(ctx,points,{time:elapsed,size:formTime?1.08:.60,seals,alpha:opacity,reduced});
    }
    return;
  }
  if (axis && action.skill.id==='tan-bo-chan-quyen' && action.struck===undefined && age>bodyTiming.rushWindup) {
    const [x,y]=project(hero.x,hero.y,9);
    const [tx,ty]=project(hero.x-axis.x*48,hero.y-axis.y*48,3);
    ctx.save();
    ctx.lineCap='round';
    for (const [color,width] of [[colors.black,9],[colors.bronze,5],[colors.gold,1]]) {
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.beginPath();
      ctx.moveTo(x,y); ctx.quadraticCurveTo((x+tx)/2,(y+ty)/2+5,tx,ty);
      ctx.stroke();
    }
    ctx.restore();
    if(!reduced) burst(ctx,tx,ty,.18+age%.22,.5,reduced);
  }
  if (guard || empowered || formTime || action && age<.37) {
    const lift=action?.skill.id==='tran-nhac' ? Math.sin(clamp((age-.08)/.4)*Math.PI)*23 : 0;
    const [x,y]=project(hero.x,hero.y,15+lift);
    ctx.save();
    ctx.translate(x,y);
    const count=formTime?21:guard?Math.ceil(clamp(age/.26)*11):empowered?7:seals>=2?6:3;
    const formFade=formTime?clamp(formTime/.65)*clamp((10-formTime)*4):1;
    for(let i=0;i<count;i++) {
      const side=i%2?1:-1, dx=side*(6+Math.floor(i/2)%3*3), dy=4-i*.77;
      const w=formTime?5:4;
      ctx.globalAlpha=(.72+.24*Math.cos(age*13-i*.7))*formFade;
      pointFx(ctx,colors.black,dx-w/2,dy,w,4);
      pointFx(ctx,i%3===0||empowered?colors.gold:colors.bronze,dx-w/2+1,dy,w-1,1);
    }
    if (formTime) {
      ctx.globalAlpha=formFade;
      for (const side of [-1,1]) {
        ctx.beginPath();
        ctx.moveTo(side*4,-23);
        ctx.lineTo(side*7,-29);
        ctx.lineTo(side*8,-35);
        ctx.moveTo(side*7,-29);
        ctx.lineTo(side*11,-32);
        ctx.lineWidth=3;
        ctx.strokeStyle=colors.black;
        ctx.stroke();
        ctx.lineWidth=1;
        ctx.strokeStyle=colors.gold;
        ctx.stroke();
      }
      if (hero.direction!==-2) {
        ctx.globalAlpha*=.65;
        pointFx(ctx,colors.black,-5,-18,10,5);
        pointFx(ctx,colors.black,-4,-13,8,2);
        pointFx(ctx,colors.bronze,-4,-13,2,1);
        pointFx(ctx,colors.bronze,2,-13,2,1);
        pointFx(ctx,'#ff633a',-4,-18,2,1);
        pointFx(ctx,'#ff633a',3,-18,2,1);
      }
    }
    ctx.restore();
  }

  if (axis && ((action.skill.id==='tran-nhac' && age<bodyTiming.slamImpact) ||
      (action.skill.id==='phi-long-quyen' && age<bodyTiming.flyingRelease))) {
    const airborne=action.skill.id==='tran-nhac';
    const lift=airborne?Math.sin(clamp((age-.08)/.4)*Math.PI)*23:0;
    const hand={x:hero.x+axis.x*(airborne?9:-8),y:hero.y+axis.y*(airborne?9:-8)};
    const points=coil(project,hand,-age*17,4,s=>17+lift+s*14,Math.PI*1.8,9);
    drawBronzeDragon(ctx,points,{time:age,size:.31,seals,alpha:.87,reduced});
  }
}

export function drawBodyEffects(ctx,project,hero,state,layer,reduced) {
  for (const field of state.fields) drawField(ctx,project,field,layer,reduced);
  if (layer==='front') for (const flight of state.flights) drawFlight(ctx,project,flight,reduced);
  if (state.action?.skill.id==='thang-long-giang-the') drawAscent(ctx,project,state.action,layer,reduced);
  drawImpacts(ctx,project,state.hits,layer,reduced);
  aura(ctx,project,hero,state,layer,reduced);
}
