import {canvas, clamp, ellipse, pixel, randomFrom} from '../../engine/pixels.js';
import {bossLock} from '../../net/boss-lock.js';
import {createHuntReactions,drawHuntHit,drawStruckBody,huntRecoil} from '../hunt-reactions.js';

import {projectY} from './layout.js';

const tile=88, frameCount=7, tau=Math.PI*2;
const windupLength=750, diveLength=420;
const sprayColors=['#ff5555','#e53246','#c4213d','#fa6b64'];

function paintCaveBat(sheet) {
  const art=canvas(sheet.width,sheet.height), g=art.getContext('2d');
  g.drawImage(sheet,0,0);
  const frame=g.getImageData(0,0,art.width,art.height);
  const pixels=frame.data;
  for(let y=0;y<art.height;y++) for(let x=0;x<art.width;x++) {
    const i=(y*art.width+x)*4;
    if(!pixels[i+3]) continue;
    const r=pixels[i];
    const upper=clamp((71-y)/60,0,1);
    const side=clamp((x%tile-14)/61,0,1);
    const grain=((x+y)&1)*2;
    // Carve a cold rim into the existing wing silhouette once, in atlas space.
    // Alpha is unchanged throughout this pass, including on the folded frames.
    const wing=Math.abs(x%tile-44)>8;
    const top=y>0&&!pixels[i-art.width*4+3];
    const edge=wing&&(x%tile>0&&!pixels[i-1] || x%tile<tile-1&&!pixels[i+7]);
    const rim=(top?1:edge?.47:0)*(.48+upper*.52);
    if(r>200) {
      pixels[i]=255;
      pixels[i+1]=grain?133:68;
      pixels[i+2]=grain?148:104;
    } else if(r>80) {
      pixels[i]=76+upper*46+side*12+grain+rim*60;
      pixels[i+1]=102+upper*56+side*12+grain+rim*84;
      pixels[i+2]=151+upper*64+side*16+grain+rim*64;
    } else {
      pixels[i]=22+upper*21+grain+rim*82;
      pixels[i+1]=24+upper*24+grain+rim*126;
      pixels[i+2]=52+upper*43+grain+rim*148;
    }
  }
  g.putImageData(frame,0,0);
  return art;
}

function ageOf(state,time) {
  return (state.phaseAgeMs ?? 0)+Math.max(0,time*1000-(state.receivedAt ?? time*1000));
}

function visible(bounds,x,y,pad) {
  return x+pad>=bounds.left && x-pad<=bounds.right && y+pad>=bounds.top && y-pad<=bounds.bottom;
}

const seen=()=>true;
const projected=p=>({...p,y:projectY(p.x,p.y)});

function projectBat(bat){
  const shown=projected(bat);
  if(bat.attack){
    const a=bat.attack;
    const end=projectY(a.x+a.dx*a.length,a.y+a.dy*a.length);
    const y=projectY(a.x,a.y);
    const length=Math.hypot(a.dx*a.length,end-y);
    shown.attack={...a,y,landing:a.landing&&projected(a.landing),
      ...(length>0?{length,dx:a.dx*a.length/length,dy:(end-y)/length}:{})};
  }
  return shown;
}

function batScale(bat) {
  return clamp(bat.radius/32,.85,1.35);
}

function chargeCue(g,bat,time) {
  const {x,y,dx,dy,length,halfWidth}=bat.attack;
  const diving=bat.phase==='dive';
  const age=ageOf(bat,time);
  const ready=diving ? 1 : clamp(age/(age+(bat.windupMs ?? 0)||windupLength),0,1);
  g.save();
  g.translate(x,y);
  g.rotate(Math.atan2(dy,dx));
  // Use the same width, length and axis as the damage check.
  g.fillStyle=`rgba(158,40,62,${.15+ready*.17})`;
  g.fillRect(0,-halfWidth,length,halfWidth*2);
  g.lineWidth=1.4;
  g.strokeStyle=diving?'#ffd9a9':'#f0a696';
  g.strokeRect(0,-halfWidth,length,halfWidth*2);

  const glow=g.createLinearGradient(0,0,length,0);
  glow.addColorStop(0,'#a9475177');
  glow.addColorStop(1,'#ff9d6377');
  g.fillStyle=glow;
  g.fillRect(0,-halfWidth,length*ready,halfWidth*2);
  g.strokeStyle='#ffcab1';
  g.lineWidth=2;
  const marks=Math.min(4,Math.max(1,Math.floor(length/42)));
  for(let i=1;i<=marks;i++) {
    const px=length*i/(marks+1), w=Math.min(length*.045,8), h=Math.min(halfWidth*.51,13);
    g.globalAlpha=.44+(px<length*ready?.42:0);
    g.beginPath();
    g.moveTo(px-w,-h);
    g.lineTo(px+w,0);
    g.lineTo(px-w,h);
    g.stroke();
  }
  g.restore();
}

function groundBurst(g,bat,age) {
  if(age>420) return;
  const life=age/420;
  const {x,y,dx,dy}=bat.attack;
  const land=bat.attack.landing ?? {x,y};
  g.save();
  g.translate(land.x,land.y);
  g.rotate(Math.atan2(dy,dx));
  g.strokeStyle='#b0dcf1';
  g.globalAlpha=(1-life)**2*.55;
  g.lineWidth=1.7;
  g.beginPath();
  g.ellipse(0,0,5+life*41,3+life*19,0,0,tau);
  g.stroke();
  for(let i=0;i<7;i++) {
    const across=(i-3)*(5+life*5);
    pixel(g,life*(12+i*4),across-life*(1-life)*18,2+i%3,1,'#d0ecff');
  }
  g.restore();
}

function biteCue(g,bat,time) {
  const {x,y,dx,dy,length,halfAngle}=bat.attack;
  const striking=bat.phase==='bite';
  const age=ageOf(bat,time);
  const force=striking ? clamp(1-age/160,0,1) : clamp(age/(age+(bat.windupMs || 1)),0,1);
  g.save();
  g.translate(x,y);
  g.rotate(Math.atan2(dy,dx));
  g.beginPath();
  g.moveTo(0,0);
  g.arc(0,0,length,-halfAngle,halfAngle);
  g.closePath();
  g.fillStyle=`rgba(206,74,80,${.12+force*.22})`;
  g.fill();
  g.strokeStyle='#ffc4a1';
  g.lineWidth=1.4;
  g.stroke();
  if (striking) {
    g.globalAlpha=force*.90;
    g.lineWidth=2.4;
    g.strokeStyle='#ffe4d4';
    for (const side of [-1,1]) {
      g.beginPath();
      g.moveTo(length*.45,side*length*.31-9);
      g.quadraticCurveTo(length*.88,side*length*.20-9,length*.96,-9);
      g.stroke();
    }
  }
  g.restore();
}

function drawGust(g,bat,altitude,time) {
  const {dx,dy}=bat.attack;
  const age=ageOf(bat,time);
  const rate=clamp(age/diveLength,0,1);
  const strength=Math.sin(Math.PI*(.12+.72*rate))*.76;
  g.save();
  g.translate(bat.x,bat.y-altitude);
  g.rotate(Math.atan2(dy,dx));
  for(let i=0;i<8;i++) {
    const flicker=(age/120+i*.223)%1;
    const x=-22-i*6-flicker*41, y=(i-3.5)*6;
    g.globalAlpha=(1-flicker)*strength;
    pixel(g,x,y,9+flicker*19,1+(i%3===0),'#91c9ed');
    pixel(g,x+5,y,3+flicker*6,1,'#d9f2ff');
  }
  g.restore();
}

const particleSeeds=Array.from({length:19},(_,i)=>{
  const random=randomFrom(9241+i*197);
  return {angle:(random()-.5)*2.35,speed:55+random()*120,rise:53+random()*82,size:i%4===0?4:2+i%2};
});

export function createBatCampArt(sheet,reducedEffects,hero) {
  const hits=createHuntReactions();
  const art=sheet&&paintCaveBat(sheet);
  const bats=new Map();

  function update(next,dt) {
    const blend=-Math.expm1(-19*dt);
    const incoming=new Set();
    for(const bat of next ?? []) {
      incoming.add(bat.id);
      const previous=bats.get(bat.id);
      if(!previous || bat.generation!==previous.generation || Math.hypot(bat.x-previous.x,bat.y-previous.y)>130) {
        bats.set(bat.id,bat);
        continue;
      }
      const heading=bat.heading ?? (bat.facing===-1?Math.PI:0);
      const turn=heading-(previous.heading ?? heading);
      const shownHeading=(previous.heading ?? heading)+Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
      bats.set(bat.id,{...bat,heading:shownHeading,x:previous.x+(bat.x-previous.x)*blend,
        y:previous.y+(bat.y-previous.y)*blend,lift:previous.lift+(bat.lift-previous.lift)*blend});
    }
    for(const id of bats.keys()) if(!incoming.has(id)) bats.delete(id);
  }

  function drawGround(g,bounds,time) {
    for(const source of bats.values()) {
      const bat=projectBat(source);
      const {x,y,phase,hp,attack}=bat;
      const scale=batScale(bat);
      const near=visible(bounds,x,y,138*scale);
      if(near && (hp>0 || ageOf(bat,time)<720)) {
        const lift=clamp(bat.lift/120,0,.65);
        g.save();
        g.globalAlpha=(hp>0?1:1-ageOf(bat,time)/720)*(1-lift*.57);
        ellipse(g,'#131a3165',x+9,y+7,49*scale,13*scale);
        ellipse(g,'#17203c94',x+3,y+2,34*scale,8*scale);
        g.restore();
      }
      if(!attack || !(near || visible(bounds,attack.landing?.x??attack.x,attack.landing?.y??attack.y,64))) continue;
      if(phase==='windup' || phase==='dive') chargeCue(g,bat,time);
      if(phase==='bite-windup' || phase==='bite') biteCue(g,bat,time);
      if(phase==='recovery' && attack.kind!=='bite' && !reducedEffects.matches) groundBurst(g,bat,ageOf(bat,time));
    }
  }

  function drawBats(g,bounds,time,minY=-Infinity,maxY=Infinity,canSee=seen) {
    if(!art) return;
    for(const source of bats.values()) {
      if(source.y<minY||source.y>=maxY||!canSee(source.x,source.y))continue;
      const bat=projectBat(source);
      const {x,y,phase,hp,maxHp,attack}=bat;
      const batSize=batScale(bat);
      if(!visible(bounds,x,y,160*batSize))continue;
      const age=ageOf(bat,time);
      if(!hp && age>720) continue;
      const reduced=reducedEffects.matches;
      const now=performance.now(), last=hero?.lastImpact;
      const struck=hits.read({id:bat.id,x:source.x,y:source.y,hp,maxHp,dx:Math.cos(bat.heading ?? 0),dy:Math.sin(bat.heading ?? 0)},hero,now,
        {critical:Boolean(last?.critical && now-last.at<130 && Math.hypot(source.x-hero.x,source.y-hero.y)<330)});
      const hitAge=struck ? now-struck.at : -1, recoil=struck ? huntRecoil(struck,hitAge,reduced) : undefined;
      const diving=phase==='dive' && attack;
      const biting=phase==='bite' && attack;
      const winding=phase==='windup' || phase==='bite-windup';
      const motion=reduced ? 0 : time;
      const sway=motion*2.8+(x+y)*.027;
      const flap=motion*(winding?3.7:phase==='chase'?3.4:2.35)+(x+y)*.045;
      const lift=hp ? bat.lift+(reduced?0:Math.sin(sway)*3.7) : bat.lift*(1-clamp(age/480,0,1));
      const feet=y-Math.max(0,lift);
      if(diving && !reduced) drawGust(g,bat,lift,time);

      const heading=bat.heading ?? (bat.facing===-1?Math.PI:0);
      const attacking=diving||winding||biting;
      const dirX=attacking ? attack?.dx ?? Math.cos(heading) : Math.cos(heading);
      const dirY=attacking ? attack?.dy ?? Math.sin(heading) : Math.sin(heading);
      const facing=dirX<0?-1:1;
      const turn=Math.atan2(dirY*facing,Math.abs(dirX))*.72;
      const frame=biting ? 3 : diving ? 4 : !hp ? 5 : Math.floor(((flap%1+1)%1)*frameCount);
      const folded=diving ? .76 : !hp ? .62 : 1;
      const snap=biting ? 11*Math.max(0,1-age/160) : 0;
      const artSize=151*batSize;
      g.save();
      g.imageSmoothingEnabled=false;
      if(!hp) g.globalAlpha=clamp(1-age/720,0,1);
      g.translate(x+dirX*snap+(recoil?.x ?? 0),feet+dirY*snap+(recoil?.y ?? 0)-(recoil?.lift ?? 0));
      g.rotate(turn+(diving?.23*facing:Math.sin(sway)*.045));
      g.scale(facing,folded);
      drawStruckBody(g,reduced ? undefined : struck,hitAge,()=>g.drawImage(art,frame*tile,0,tile,tile,-artSize/2,-artSize*.58,artSize,artSize));
      g.restore();
      if(struck && !reduced) drawHuntHit(g,struck,hitAge,x-struck.axis.x*10,feet-10-struck.axis.y*8,Math.max(.8,batSize));

      if(!hp) continue;
      if(bossLock.targetId===bat.id) {
        g.save();
        g.strokeStyle='#ffc39e';
        g.lineWidth=1.8;
        g.beginPath();
        g.ellipse(x,y+3,42*batSize,13*batSize,0,0,tau);
        g.stroke();
        g.restore();
      }
      if(phase!=='idle' || hp<maxHp) {
        const bar=48*batSize;
        const top=feet-53*batSize;
        pixel(g,x-bar/2-1,top-1,bar+2,6,'#172336');
        pixel(g,x-bar/2,top,bar,4,'#342934');
        pixel(g,x-bar/2,top,bar*clamp(hp/maxHp,0,1),4,'#9f516f');
        pixel(g,x-bar/2,top,bar*clamp(hp/maxHp,0,1),1,'#e995a1');
      }
    }
  }

  function drawBleeding(g,hero,hit,bleed,time) {
    const reduced=reducedEffects.matches;
    if(!hit&&!bleed)return;
    hero=projected(hero);
    if(hit&&Number.isFinite(hit.y))hit=projected(hit);
    const hipY=hero.y-(hero.jumpHeight??hero.lift??0)-16;
    g.save();
    if(hit) {
      const elapsed=(hit.ageMs??0)+Math.max(0,time*1000-(hit.receivedAt??time*1000));
      const t=elapsed/1000;
      if(t<.88) {
        const impactX=hit.x??hero.x;
        const groundY=hit.y??hero.y;
        const impactY=groundY-16;
        const angle=Math.atan2(hit.dy,hit.dx);
        const count=reduced?6:particleSeeds.length;
        if(t<.18) {
          g.globalAlpha=(1-t/.18)*.88;
          ellipse(g,'#7b172c',impactX,impactY,8+t*24,5+t*15);
          pixel(g,impactX-3,impactY-2,6,4,'#ff6a65');
        }
        for(let i=0;i<count;i++) {
          const seed=particleSeeds[i];
          const a=angle+seed.angle;
          const travel=Math.min(t,.52)*seed.speed;
          const x=impactX+Math.cos(a)*travel;
          const y=Math.min(groundY+1,impactY+Math.sin(a)*travel*.53-seed.rise*t+235*t*t);
          g.globalAlpha=Math.min(1,.55+t*12)*(1-t/.88);
          if(t<.27 && !reduced) pixel(g,x-Math.cos(a)*5,y-Math.sin(a)*3,3,2,'#9e1939');
          pixel(g,x-1,y-1,seed.size+2,t<.46?seed.size+2:3,'#451423');
          pixel(g,x,y,seed.size,t<.46?seed.size:1,sprayColors[i%sprayColors.length]);
        }
      }
    }
    if(bleed && !hero.ko && hero.hp!==0) {
      const since=Math.max(0,time*1000-(bleed.receivedAt??time*1000));
      if(bleed.remainingMs>since) {
        const timeInEffect=((bleed.ageMs??0)+since)/1000;
        const pulse=.6+.4*Math.sin(timeInEffect*7)**2;
        g.globalAlpha=pulse;
        pixel(g,hero.x-3,hipY-2,6,5,'#78152c');
        pixel(g,hero.x-2,hipY-2,4,2,'#ff5357');
        for(let i=0;i<(reduced?2:6);i++) {
          const fall=(timeInEffect*(1.7+i*.11)+i*.27)%1;
          const x=hero.x+(i-2.35)*2.9+(i%2?1:-1)*fall*11;
          const y=Math.min(hero.y+3,hipY+fall*fall*27+i%2*3);
          g.globalAlpha=.28+Math.sin(fall*Math.PI)*.70;
          pixel(g,x-1,y-1,4,5,'#641329');
          pixel(g,x,y,2,fall<.73?4:2,i%2?'#f14a50':'#ff6a63');
        }
      }
    }
    g.restore();
  }

  return {update,drawGround,drawBats,drawBleeding};
}
