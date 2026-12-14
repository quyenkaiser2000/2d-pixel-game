import {loadAtlases} from '../engine/assets.js';
import {canvas,clamp,ellipse} from '../engine/pixels.js';

const guardian=new URL('../../assets/tower/thiet-bi-hung/guardian.webp',import.meta.url).href;
const {sin,cos,PI}=Math;

function ease(t) {
  t=clamp(t,0,1);
  return t*t*(3-2*t);
}

// Normalise preparation to the skill's actual windup (including weekly
// modifiers), but let the weight settle in real seconds after contact.
export function bearPose(attack) {
  if(!attack) return {crouch:0,raise:0,slam:0,coil:0,sweep:0,charge:0};
  const {age,windup,skill}=attack;
  const t=age/windup,after=age-windup;
  const settle=1-ease((after-.065)/.285);
  const charge=ease(t/.72)*(1-ease(after/.16));
  const crouch=ease(t/.19)*(1-ease((t-.19)/.3));
  if(skill==='quake') {
    const down=ease((t-.765)/.235);
    const up=ease((t-.12)/.56);
    return {crouch,charge,raise:up*(1-down),slam:down*settle,
      arc:4*down*(1-down)+1.45*up*(1-up),coil:0,sweep:0};
  }
  const slash=ease((t-.67)/.33);
  return {crouch,charge,raise:0,slam:0,coil:ease(t/.62)*(1-slash),sweep:slash*settle};
}

// Only advance the presentation clock between packets. Never play impact
// before confirmation or change the authoritative attack or target.
export function bearFrame(state,seconds,previous) {
  const dt=clamp(seconds,0,.066);
  const bear=state.enemies[0];
  if(previous && bear?.moving && previous.id===bear.id) {
    const f=dt/.066;
    const x=previous.x+(bear.x-previous.x)*f;
    const y=previous.y+(bear.y-previous.y)*f;
    return {...state,enemies:[{...bear,x,y}]};
  }
  if(!dt || !state.attacks.length) return state;
  const attacks=state.attacks.map(a=>({...a,age:a.resolved?a.age+dt:Math.min(a.age+dt,a.windup)}));
  return {...state,attacks};
}

function light(g,x,y,r,color) {
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,color);
  glow.addColorStop(1,'transparent');
  g.fillStyle=glow;
  g.fillRect(x-r,y-r,2*r,2*r);
}

export async function loadBearArt(){
  const {img}=await loadAtlases({img:guardian});
  // Each joint uses its own pivot in the atlas, independent of transparent
  // margins. Prepare the smaller layers once for both arena and portrait.
  function part(x,y,w,h,ax,ay,scale,mask) {
    const layer=canvas(Math.ceil(w*.5),Math.ceil(h*.5));
    const p=layer.getContext('2d');
    p.scale(.5,.5);
    p.translate(-x,-y);
    if(mask) p.clip(new Path2D(mask));
    p.drawImage(img,0,0);
    return g=>g.drawImage(layer,(x-ax)*scale,(y-ay)*scale,w*scale,h*scale);
  }
  const head=part(18,56,460,418,281,270,.094);
  const chest=part(482,0,634,516,808,418,.096);
  const shoulder=part(1128,0,382,520,1316,157,.085,'M1128 0 H1510 V520 H1230 L1128 450 Z');
  const paw=part(1018,494,292,530,1153,600,.085,'M1018 494 H1190 L1250 537 H1310 V1024 H1018 Z');
  const nearLeg=part(86,520,434,504,465,566,.083,'M86 520 H481 L424 771 L440 1024 H86 Z');
  const farLeg=part(456,520,434,504,465,566,.083,'M478 520 H890 V1024 H542 L500 740 Z');
  const sash=part(170,520,652,368,465,566,.083,'M170 520 H822 V670 L611 615 L628 769 L571 799 L553 839 L499 817 L472 887 L408 845 L454 769 L396 608 L218 745 L168 719 Z');

  function arm(g,x,y,upper,lower,far,charge,arc) {
    const size=far?.91:1;
    g.save();
    g.translate(x,y);
    // The paws travel towards the camera on the downswing.
    // Shorten the projected reach at mid-arc rather than swinging sideways.
    g.scale(size,size);
    g.rotate(-upper);
    g.save();
    g.scale(1,1-.27*arc);
    shoulder(g);
    g.restore();
    g.translate(0,277*.085*(1-.53*arc));
    g.rotate(upper-lower*(1-.35*arc));
    g.scale(1+.05*arc,1-.46*arc);
    paw(g);
    if(charge>0) {
      g.globalCompositeOperation='lighter';
      g.globalAlpha*=charge;
      light(g,1,10,13,'#ffa5349e');
      light(g,1,28,17,'#ff9229b0');
    }
    g.restore();
  }

  function body(g,t,pose,walk,aim) {
    const {crouch,raise,slam,coil,sweep,charge,arc=0}=pose;
    const breath=sin(t*2.41)+.15*sin(t*4.82);
    const stride=sin(t*8.6)*walk;
    const hip=-37+.65*breath+4*crouch-4*raise+10*slam+3*coil+5*sweep+2*stride*stride;
    const shift=-2-4*coil+6*sweep+3*slam-4*raise+stride;
    const lean=.065+.022*sin(t*2.41-.5)+.08*crouch-.12*raise+.13*slam-.24*coil+.31*sweep;
    const heft=1-.023*breath-.12*slam-.06*crouch;
    const swing=(.062*sin(t*2.41-.6)+stride*.27)*(1-charge);
    const twist=-6*coil+9*sweep;
    // Plant the feet, alternating the supporting foot on approach.
    g.save();
    g.translate(shift,hip);
    for(const side of [1,-1]) {
      const lift=4*Math.max(0,cos(t*8.6)*side)*walk+(side===1?7*raise:0);
      g.save();
      g.transform(1,0,(side*stride*8-shift)/37,(-hip-lift)/37,0,0);
      (side===1?farLeg:nearLeg)(g);
      g.restore();
    }
    sash(g);
    g.rotate(lean);
    const farX=21-twist*.45,nearX=-20+twist;
    const high=-26*heft-1.8*slam;
    arm(g,farX,high-3*slam,.35+swing+2.18*raise+.1*slam+.43*coil-.22*sweep,
      .55-swing+2.89*raise-.51*slam+.72*coil-.86*sweep,true,charge,arc);
    g.save();
    g.scale(1-.017*breath,heft);
    chest(g);
    g.restore();
    g.save();
    g.translate(8+3*slam+5*sweep-2*coil,-43*heft+4*slam+1.2*sin(t*2.41-.55));
    g.rotate(-lean*.58-.16*raise+.18*slam+.08*sweep+.023*sin(t*1.6)+aim*.12*(coil+sweep));
    head(g);
    g.globalCompositeOperation='lighter';
    light(g,5.6,-3.4,3+charge*3,'#ff8a21bc');
    light(g,12.9,-3.2,1.8+charge*2,'#ff9b2dc7');
    g.restore();
    arm(g,nearX,high,-.43-swing-2.05*raise+.22*slam-.96*coil+1.84*sweep,
      .24+swing-3.68*raise+.21*slam+2.85*coil+(.84-aim*.51)*sweep,false,charge,arc);
    g.restore();
  }

  let lastTime=0,walk=0;
  return (ctx,enemy,time,attack,reduced=false)=>{
    if(enemy.hp<=0) return;
    const {x,y,hurt=0,facing=1}=enemy;
    const t=reduced?0:time;
    const pose=bearPose(attack);
    if(reduced) pose.charge=0;
    const step=clamp((time-lastTime)*10,0,1);
    lastTime=time;
    walk=reduced?0:clamp(walk+(enemy.moving?step:-step),0,1);
    const aim=attack?.skill==='claw'?clamp((attack.ty-y)/43,-1,1):0;
    const direction=attack?.skill==='claw'?Math.sign(attack.tx-x)||facing:facing;
    ctx.save();
    ctx.translate(x,y);
    ellipse(ctx,'#071e257d',0,0,41,10);
    ellipse(ctx,'#06192280',0,0,31,7);
    ctx.scale(direction<0?-1:1,1);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='medium';
    if(!reduced) ctx.translate(-hurt*20,0);
    const draw=()=>body(ctx,t,pose,walk,aim);
    draw();
    if(hurt>0 && !reduced) {
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha*=clamp(hurt*2.2,0,.35);
      draw();
    }
    ctx.restore();
  };
}
