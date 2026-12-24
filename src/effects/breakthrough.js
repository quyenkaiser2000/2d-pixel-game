import {milestoneLevels} from '../characters/realm.js';

// The gameplay clock owns the rite. Rendering never decides its outcome.
export const failureTime=1650;
export const foundationGather=2100;
export const foundationRelease=3500;
// Mốc lớn của Trúc Cơ dùng cảnh Long Vân vàng, các tầng ở giữa dùng cảnh sen nở.
const look=stage=>stage<11?stage:milestoneLevels.includes(stage)?11:10;
export const gatherTime=stage=>look(stage)===11?foundationGather:950;
export const releaseTime=level=>releaseByLook(look(level));
const releaseByLook=stage=>stage===11?foundationRelease:stage===10?2600:stage===7?1850:stage===4?1550:950;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const tau=2*Math.PI;
const art={};
const paths={
  leaf:'effects/linh-can/thanh-moc-hoi-nguyen', ice:'effects/linh-can/han-thuy-an',
  dragon:'effects/ban-long-vuc-dragon-front',
  ...Object.fromEntries(['bud','half','lotus','stream','mote','shock'].map(n=>[n,'ui/ngu-hanh/'+n]))
};
export function prepareRite(level) {
  if (typeof Image==='undefined') return;
  const stage=look(level);
  const names=stage===11?['dragon','shock']:stage===10?['bud','half','lotus']:stage===7?['ice']:['leaf'];
  for (const name of [...names,'stream','mote']) {
    if (art[name]) continue;
    const image=new Image();
    image.src=new URL('../../assets/'+paths[name]+'.webp',import.meta.url).href;
    art[name]=image;
  }
}

export function riteFrame(rite,now,reduced) {
  if (!rite) return;
  const stage=look(rite.stage);
  const gather=rite.phase==='gather', failed=rite.phase==='failure';
  const age=Math.max(0,now-rite.start/1000);
  const duration=(failed?failureTime:gather?(stage===11?foundationGather:950):releaseTime(stage))/1000;
  if (!gather && age>=duration) return;
  const p=clamp(age/duration);
  const power=failed?1-ease((p-.18)/.82):gather?ease(p*1.45):(stage===10?ease(p*5):1)*(1-ease((p-.69)/.31));
  const height=stage===11?18:stage===10?12:6;
  const lift=reduced || stage<7 ? 0 : height*power*(gather || stage===10 ? 1 : 1+.27*Math.sin(p*Math.PI));
  return {stage,gather,age,p,power,lift:failed?lift*(1-ease(p*3)):lift,reduced,failed};
}

// Branches share their first point with the main discharge. Keep the bolt
// stable across frames, including at low mobile refresh rates.
function lightning(ctx,seed,alpha) {
  if (alpha<=0) return;
  const noise=i=>Math.sin(i*76.73+seed*13.12);
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.beginPath();
  ctx.moveTo(0,-27);
  for (let i=1;i<=24;i++) {
    const x=Math.round(noise(i)*(8+i*.7)+Math.sin(i*.5)*i);
    const y=-27-i*8;
    ctx.lineTo(x,y);
    if (i%4===0) {
      for (let j=1;j<=6;j++) ctx.lineTo(x+j*7*noise(i)+noise(j)*4,y+j*5);
      ctx.moveTo(x,y);
    }
  }
  ctx.lineJoin='round';
  for(const [color,width] of [['#548fff44',9],['#8acaffaa',3],['#f5ffff',1.15]]) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }
  ctx.restore();
}

const blade=[104,4,220,410],sun=[420,4,414,405],seal=[16,1270,388,386];
const shard=[544,2105,158,332],flare=[838,831,413,391],jade=[32,2091,358,364];
const colors=['#fcd463','#5bffae','#63dcff','#ff674d','#efac71'];
export function drawBreakthrough(ctx,frame,atlas,front) {
  if (!frame) return;
  const {stage,gather,age,p,power,lift,reduced}=frame;
  const gold=stage===11, bloom=stage===10, frost=stage===7;
  const hue=gold?'#ffb42c':bloom?'#ff6db3':frost?'#46bcff':'#55ffad';
  const t=reduced?0:age;
  const impact=gather?0:ease(age/.35);
  const strength=power*(gather?.75:1);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const alpha=ctx.globalAlpha;
  function paint(source,x,y,w,h,opacity=1,angle=0,light=false) {
    const img=typeof source==='string'?art[source]:atlas;
    if (!img || img.complete===false || img.naturalWidth===0 || opacity<=0 || w<.2 || h<.2) return;
    ctx.save();
    ctx.globalAlpha=alpha*clamp(opacity);
    if (light) ctx.globalCompositeOperation='lighter';
    ctx.translate(x,y);
    if (angle) ctx.rotate(angle);
    if (img===atlas) ctx.drawImage(img,...source,-w/2,-h/2,w,h);
    else ctx.drawImage(img,-w/2,-h/2,w,h);
    ctx.restore();
  }
  function glow(x,y,r,c,opacity) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c+'00');
    ctx.globalAlpha=alpha*clamp(opacity);
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
    ctx.globalAlpha=alpha;
  }
  if (frame.failed) {
    // The seal shatters at the chest. Fragments fan out, then fall below the feet.
    if (!front) {
      glow(0,-21,76,'#d63423',power*.68);
      paint(seal,0,-21,67,67,clamp(1-p*4),p*2);
      if (!reduced) lightning(ctx,11,clamp(1-p*4));
    } else if (!reduced) {
      paint(flare,0,-21,68,68,clamp(1-p*5),0,true);
    }
    if (!reduced) for (let i=0;i<32;i++) {
      if ((i%2===0)!==front) continue;
      const theta=i*2.4, speed=50+(i%7)*13;
      const x=Math.round(Math.cos(theta)*speed*p);
      const y=Math.round(-21+(Math.sin(theta)*speed-66)*p+154*p*p);
      const a=power*clamp((28-y)/28);
      if (i%4===0) paint(shard,x,y,7,15,a,theta+p*6);
      else {
        ctx.globalAlpha=alpha*a;
        ctx.fillStyle=i%3?'#ff6842':'#ffdb8c';
        ctx.fillRect(x,y,2+i%3,3);
        ctx.globalAlpha=alpha;
      }
    }
    ctx.restore();
    return;
  }
  if (!front) {
    if (!reduced && (gold || bloom || frost || stage===4)) {
      ctx.globalAlpha=alpha*power*(gold?.75:bloom?.48:frost?.35:.23);
      ctx.fillStyle=gold?'#060d28':'#12132c';
      ctx.fillRect(-2000,-2000,4000,4000);
      ctx.globalAlpha=alpha;
    }
    glow(0,-18-lift,gold?95:64,hue,strength*.62);
    if (gold) {
      if (!reduced && gather) {
        for (const [i,at] of [.42,.72,.94].entries())
          lightning(ctx,i+1,clamp(1-Math.abs(p-at)*18));
      }
      const s=power*(.45+.55*impact);
      paint(seal,0,0,146,55,strength);
      if (!gather) {
        if (!reduced) {
          lightning(ctx,4,1-age*3);
          const beam=ctx.createLinearGradient(0,-190,0,2);
          beam.addColorStop(0,'#ffb83800');beam.addColorStop(.78,'#ffe49e');beam.addColorStop(1,'#fffcef00');
          ctx.fillStyle=beam;
          for(let i=0;i<21;i++) {
            const x=Math.sin(i*17)*35;
            ctx.globalAlpha=alpha*s*(.14+.12*Math.sin(i*2+t*6));
            ctx.fillRect(x,-190,1+i%5,192);
          }
          ctx.globalAlpha=alpha;
          const wave=1-(1-clamp(age/.92))**3;
          paint('shock',0,0,260*wave,90*wave,1-wave);
        }
        // A single blade descends with the strike, then six guards rise.
        if (!reduced) paint(blade,0,-204+140*ease(age/.34),48,95,1-ease((age-.3)/.22));
        paint(sun,0,-82,106,106,s*.38,t*.35);
        const dragonY=-66-18*impact-2*Math.sin(t*3);
        paint('dragon',0,dragonY,110,137,s);
        paint('dragon',0,dragonY,110,137,s*.58,0,true);
        for(let i=-3;i<=3;i++) {
          if (!i) continue;
          const rank=Math.abs(i);
          const rise=reduced?1:ease((age-.10*rank)/.58);
          const x=Math.sign(i)*(28+rank*17);
          const y=7-rise*(77-rank*15)+Math.sin(t*3+rank)*2;
          paint(blade,x,y,25,49,s*rise,i*.17);
          glow(x,y-20,13,hue,s*rise*.65);
        }
      }
    } else if (bloom) {
      const open=reduced?1:ease(p*2.2);
      const w=46+66*open;
      const flower=p<.18?'bud':p<.34?'half':'lotus';
      paint(flower,0,-lift+6,w,w*.71,strength);
      for(let i=0;i<5;i++) {
        const a=i*tau/5+t*1.85;
        const x=Math.cos(a)*(67-32*open), y=Math.sin(a)*22-29;
        glow(x,y,14,colors[i],power);
        paint('mote',x,y,11,11,power,a);
      }
    } else if (frost) {
      paint('ice',0,-2,119,75,strength);
      for(let i=-3;i<=3;i++) {
        const a=i*.44+.12*Math.sin(t*3);
        const r=31+9*impact+Math.sin(t*4+i)*2;
        paint(shard,Math.sin(a)*r,-12-Math.cos(a)*r,10,25,strength,a);
      }
    } else {
      const w=(stage===4?86:54)*(.6+.4*strength);
      paint('leaf',0,-5,w,w*.65,strength);
      paint(jade,0,-18,44,44,strength*.55,t);
    }
    if (!gather && !reduced) paint(flare,0,-18,76,76,1-age*2.9,0,true);
  }
  if (!reduced) {
    // Rising filaments and fragments pass alternately behind and in front.
    const count=gold?50:26;
    for(let i=0;i<count;i++) {
      const f=(i*.618+t*(.42+i%4*.08))%1;
      const angle=i*2.4+t*(gather?2.8:1.4)+f*2;
      if ((Math.sin(angle)>0)!==front) continue;
      const r=(gold?79:48)*(gather?1-f*.91:.27+f*.9);
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.36-f*(gold?96:56)+7;
      const a=Math.sin(f*Math.PI)*strength;
      if (i%6===0) paint('mote',x,y,8,8,a,t+i,true);
      else {
        ctx.globalAlpha=alpha*a;
        ctx.fillStyle=i%3?hue:'#fffce0';
        ctx.fillRect(Math.round(x),Math.round(y),1,i%4?2:5);
      }
    }
    ctx.globalAlpha=alpha;
    for(let i=0;i<3;i++) {
      const a=i*tau/3+t*4;
      if ((Math.sin(a)>0)!==front) continue;
      const x=Math.cos(a)*(gold?52:32);
      paint('stream',x,Math.sin(a)*10-10-lift,38,8,.72*strength,
        Math.atan2(10*Math.cos(a)-4,-32*Math.sin(a)),true);
    }
  }
  ctx.restore();
}
