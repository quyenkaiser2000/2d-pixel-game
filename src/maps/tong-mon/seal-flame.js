import {canvas,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,TAU,wash} from './inlay-art.js';
import {createFlameStamp} from '../../effects/flame-stamp.js';

// U Minh Chân Hỏa. Heights are positive above the water in the seal bowl.
const sin=Math.sin,cos=Math.cos;
const tide=['#234493','#1266bc','#16b8ed','#54f3ff','#c2ffff'];
const dusk=['#3f307e','#5246c2','#787aff','#afaaff','#e6ebff'];

function stroke(g,x,h,r,color) {
  const l=Math.round(x-r),right=Math.round(x+r);
  g.span(l,-h,right-l+1,color);
}

function tongue(g,a,height,power) {
  for(let h=0;h<height;h++) {
    const z=h/height,wave=4*a-8*z;
    const drift=sin(2*a-6*z)+.5*sin(5*a-10*z);
    const x=z*(5.2*drift+3.6*sin(7*z-.7))*(1-power*.4);
    const r=(7.3+3.6*sin(5.5*z)+sin(wave)+.7*cos(7*a-14*z))*(1-z)**.75;
    // Cool shadow under the crest, a broken hot edge, then a twisting inner sheet.
    stroke(g,x,h,r+.8,tide[0]);
    stroke(g,x,h,r,tide[1]);
    stroke(g,x+.25*r*sin(wave),h,r*.74,tide[2]);
    stroke(g,x+.32*r*cos(wave),h,r*.42,tide[3]);
    if(z>.22) stroke(g,x-r,h,.35,z>.64 || sin(wave)>.5?tide[4]:tide[3]);
    if(cos(wave)>.15) stroke(g,x+r,h,.36,tide[3]);
    if(z>.43 && z<.96) stroke(g,x+.27*r*cos(wave),h,r*.16,tide[4]);
  }
}

// The two streams curl in opposite directions. Their tips lag behind the
// foot, leaving pockets of air between the tongues and the central flame.
function current(g,a,side,height,power) {
  const palette=side<0?tide:dusk;
  const phase=a*3+side*1.9;
  const peak=height*(.63+side*.07+.12*sin(phase)+.06*sin(a*5+side));
  for(let h=0;h<peak;h++) {
    const z=h/peak,wave=phase-z*5;
    const x=side*(4+10.8*sin(2.8*z+.10)+z*(3.4*cos(wave)+2.5*sin(8*z))+
      3.2*power*sin(z*Math.PI));
    const r=(3.8+.85*sin(phase*2-9*z))*(1-z)**1.35;
    stroke(g,x,h,r+.45,palette[1]);
    stroke(g,x+side*.36*r,h,r*.76,palette[2]);
    stroke(g,x+side*.66*r,h,r*.38,palette[3]);
    if(z>.12 && (z<.62 || cos(wave)>.12)) stroke(g,x+side*r,h,.38,palette[4]);
    const fork=z+.10*sin(phase*2);
    if(fork>.19 && fork<.58) {
      stroke(g,x+side*(r+9*(fork-.19)),h,1.9*(.58-fork),palette[3]);
    }
  }
}

function heart(g,a,height,power) {
  // A white wisp spiralling out of an ink-blue hollow.
  const peak=height*(.54+.04*cos(3*a)) + 4*power;
  for(let h=0;h<peak;h++) {
    const z=h/peak;
    const x=z*(2.9*sin(6*z+3*a)+1.8*sin(7*z));
    const r=(4.6+3.1*sin(4.4*z))*(1-z)**.81;
    stroke(g,x,h,r+1,'#9cffff');
    stroke(g,x,h,r,'#14367f');
    stroke(g,x-.26*r,h,r*.70,'#006fb5');
    if(z>.06) {
      const curl=.53*sin(6*z+2*a);
      stroke(g,x+r*curl,h,r*.61,'#42edff');
      stroke(g,x+r*curl,h,r*.43,'#fdffff');
    }
  }
}

const rng=randomFrom(28451375);
const motes=Array.from({length:18},(_,i)=>({
  side:i%2?1:-1,offset:rng(),speed:i%3?2:3,radius:13+11*rng(),height:24+31*rng(),phase:TAU*rng()
}));

function star(g,x,y,size,color) {
  pixel(g,x-size,y,2*size+1,1,color);
  pixel(g,x,y-size-1,1,3+size*2,color);
  pixel(g,x,y,1,1,'#ffffff');
}

function drawInflow(g,a,power) {
  // Sparks sink and accelerate into the bowl while the fire climbs.
  for(const {side,offset,speed,radius,height,phase} of motes) {
    const u=(a/TAU*speed+offset)%1;
    const x=side*((radius+4*sin(phase+4*u))*(1-u**4)+3);
    const y=-height*(1-u*u)-2;
    const strength=sin(Math.PI*u);
    g.globalAlpha=strength*(.84+power*.16);
    wash(g,x,y,4,6,side<0?'#35d8ff79':'#8877ff9a');
    if(phase>4.9 && strength>.73) star(g,Math.round(x),Math.round(y),1,side<0?tide[3]:dusk[3]);
    else pixel(g,x,y,1,u>.65?2:1,side<0?tide[4]:dusk[4]);
  }
  g.globalAlpha=1;
}

// Each lit socket contributes one star. Project its trail in two passes so
// it disappears behind the fire, then rises with the expanding floor wave.
function sealStars(g,a,runes,front,lift,opacity) {
  if(opacity<=0) return;
  g.globalCompositeOperation='lighter';
  for(let i=0;i<runes.length;i++) {
    if(!runes[i]) continue;
    for(let j=12;j>=0;j--) {
      const u=Math.max(0,lift-j*.014);
      const angle=a+i*TAU/3+u*3.8-.052*j;
      const depth=sin(angle);
      if((depth>=0)!==front) continue;
      const x=(20+8*u)*cos(angle);
      const y=-10+depth*(7+4*u)-x*.16-58*u;
      g.globalAlpha=Math.min(1,2*runes[i])*opacity*(1-j/13);
      if(j) pixel(g,x,y,1,1+u,j>5?dusk[3]:tide[3]);
      else {
        wash(g,x,y,6,8,'#58dfffaa');
        star(g,Math.round(x),Math.round(y),1+Math.round(u),'#d6ffff');
      }
    }
  }
  g.globalCompositeOperation='source-over';
  g.globalAlpha=1;
}

function drawStars(g,a,{runes,release},front) {
  const flight=Math.min(1,release*9,(1-release)*3);
  sealStars(g,a,runes,front,0,1-flight);
  if(flight>0) sealStars(g,a,runes,front,1-(1-release)**2,flight);
}

// Flatten opaque overlapping strokes before fading behind the player.
// Reuse one pixel surface across frames, even during an activation.
let surface,flame;
function drawSpirit(ctx,a,height,power,state) {
  surface??=canvas(80,96);
  const g=surface.getContext('2d');
  g.setTransform(1,0,0,1,40,90);
  g.clearRect(-40,-90,80,96);
  if(!state.reduced) drawInflow(g,a,power);
  drawStars(g,a,state,false);
  flame??=createFlameStamp(80,96,40,90);
  current(flame,a,1,height,power);
  tongue(flame,a,height,power);
  current(flame,a,-1,height,power);
  heart(flame,a,height,power);
  flame.draw(g);
  for(let x=-10;x<=10;x++) {
    const y=Math.round(2*cos(x*.15));
    pixel(g,x,y-1,1,2,sin(5*a+x)>.3?tide[2]:tide[3]);
    if(Math.abs(x)<6) pixel(g,x,y-1,1,1,tide[4]);
  }
  drawStars(g,a,state,true);
  g.globalCompositeOperation='lighter';
  wash(g,0,-height*.30,11,14+10*power,'#32eaff57');
  if(power>0) {
    g.globalAlpha=power;
    wash(g,0,-height*.43,15,height*.64,'#45a8ff86');
    g.globalAlpha=1;
  }
  g.globalCompositeOperation='source-over';
  ctx.drawImage(surface,-40,-90);
}

export function drawSealFlame(ctx,y,time,state) {
  const {arrival,charge,flare,reduced}=state;
  ctx.save();
  ctx.translate(0,y);
  const a=reduced?.65:(time%5)/5*TAU;
  const power=Math.max(.46*arrival,flare);
  const height=33+4*charge+22*power+3*sin(3*a)+1.8*cos(7*a);
  const light=.72+.06*sin(3*a)+.10*charge+.18*power;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha*=Math.min(1,light);
  wash(ctx,2,-height*.56,37+9*power,height*.54+10,'#5660ff9f');
  wash(ctx,-1,-height*.36,25+6*power,height*.69,'#12e2ffae');
  wash(ctx,0,1,40,16,'#38c9eeae');
  ctx.restore();

  ellipse(ctx,'#087aafad',0,0,16,4.8);
  ellipse(ctx,'#53f1ffcc',0,0,11+power*2,3);
  arc(ctx,0,0,17.3,5.5,.37,2.72,'#92eaff',.85);
  if(!reduced) {
    const u=(time*3/5)%1;
    ctx.save();
    ctx.globalAlpha*=sin(Math.PI*u)*.87;
    arc(ctx,0,0,17-u*11,5.3-u*3.4,.12,2.96,'#d7ffff',.92);
    ctx.restore();
  }
  drawSpirit(ctx,a,height,power,state);
  ctx.restore();
}
