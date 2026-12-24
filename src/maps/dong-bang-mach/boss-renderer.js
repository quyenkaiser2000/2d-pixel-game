import {drawIceRitual} from './ice-ritual.js';
import {drawBossLockRing} from '../../net/boss-lock.js';
import {drawImpact} from '../../effects/impact-art.js';
import {createHuntReactions,huntFlash,huntRecoil} from '../hunt-reactions.js';
import {bossShadow,bossTitle} from '../boss-title.js';
import {clamp,pixel} from '../../engine/pixels.js';
import {presence} from '../../net/presence.js';
import {iceBoss} from './boss-rules.js';
import {rooms} from './layout.js';

const frameWidth=336, frameHeight=184, frameBase=175;
const runFrames=[0,1,2,1];
// Dáng đứng thở và gục: ô 400x220, bàn chân ở y=200, trùng tâm thân với dáng chạy.
const poseWidth=400, poseHeight=220, poseCenter=220, poseBase=200;
const breath=[0,1,2,2,1,3];
const fallEnds=[150,290,430,570,760];
export const iceBossFallMs=2400;
export const breathFrame=(time,reduced)=>reduced?0:breath[Math.floor(time/.28)%breath.length];
// Tuổi tính từ lúc boss hết máu: ngã trong 0,76 giây, nằm yên rồi mờ dần nửa giây cuối.
export function fallPose(age) {
  const frame=fallEnds.findIndex(end=>age<end);
  return {frame:frame<0?fallEnds.length:frame, alpha:clamp((iceBossFallMs-age)/500,0,1)};
}
const attackTips={swipe:'Quét vuốt · Lùi xa',charge:'Lao húc · Né ngang',leap:'Nhảy bổ · Rời vòng'};

// Mức Khó và Cực hạn vận đòn nhanh hơn: lấy thời gian máy chủ báo thay vì con số gốc.
const windupOf=({phaseAgeMs,windupMs,attack})=>phaseAgeMs+windupMs || iceBoss[attack.kind].windup;

function poseFor(state,age) {
  const {phase,attack,gait}=state;
  if (phase==='chase' || phase==='charge') return [runFrames[Math.floor(gait/27)%runFrames.length],0];
  if (phase==='pounce') return [1,2];
  if (phase==='windup') {
    if (attack.kind==='leap' || attack.kind==='charge') return [0,2];
    return [age/windupOf(state)<.58?0:1,1];
  }
  if (phase==='recovery') {
    if (attack.kind==='leap' && age<380) return [2,2];
    if (attack.kind==='charge' && age<240) return [0,2];
    if (attack.kind!=='leap' && attack.kind!=='charge' && age<340) return [age<110?1:2,1];
  }
}

export function createIceBossRenderer({idle, motion, fall}, reducedEffects, crystals, hero) {
  let state;
  const reactions=createHuntReactions();

  function update(dt) {
    const next=presence.worldBoss();
    if (!next) { state=undefined; return; }
    if (!state || state.generation!==next.generation || Math.hypot(next.x-state.x,next.y-state.y)>140) {
      state={...next};
      return;
    }
    const blend=-Math.expm1(-22*dt);
    state={...next,x:state.x+(next.x-state.x)*blend,y:state.y+(next.y-state.y)*blend,
      gait:state.gait+(next.gait-state.gait)*blend,lift:state.lift+(next.lift-state.lift)*blend};
  }

  function phaseAge(time) {
    return state.phaseAgeMs+Math.max(0,time*1000-state.receivedAt);
  }

  function landingEffect(ctx,attack,age) {
    if (age>430) return;
    const progress=clamp(age/430,0,1);
    const {x,y}=attack.landing;
    const spread=iceBoss.leap.radius*(.43+progress*.57);
    ctx.save();
    ctx.globalAlpha=.9*(1-progress);
    ctx.beginPath();
    ctx.arc(x,y,spread,0,Math.PI*2);
    ctx.strokeStyle='#aff5ff';
    ctx.lineWidth=3;
    ctx.stroke();
    if (!reducedEffects.matches) {
      for(let i=0;i<16;i++) {
        const angle=i*Math.PI/8;
        const drift=spread*(.88+.10*Math.cos(i*2));
        const px=x+Math.cos(angle)*drift, py=y+Math.sin(angle)*drift;
        ctx.beginPath();
        ctx.moveTo(px,py);
        ctx.lineTo(px+Math.cos(angle+.26)*16,py+Math.sin(angle+.26)*16);
        ctx.lineTo(px+Math.cos(angle)*33,py+Math.sin(angle)*33);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function telegraph(ctx,time) {
    const attack=state?.attack;
    if (!attack || attack.kind==='bite') return;
    const age=phaseAge(time);
    if (attack.kind==='shelter' || attack.kind==='shards') {
      drawIceRitual(ctx,attack,age,state.phase==='windup',reducedEffects.matches,crystals,hero);
      return;
    }
    if (state.phase==='recovery' && attack.kind==='leap') {
      landingEffect(ctx,attack,age);
      return;
    }
    if (state.phase!=='windup' && state.phase!=='pounce') return;
    const rule=iceBoss[attack.kind];
    const progress=state.phase==='pounce'?1:clamp(age/windupOf(state),0,1);
    ctx.save();
    const lake=rooms.lake;
    ctx.beginPath();
    ctx.ellipse(lake.x,lake.y,lake.rx,lake.ry,0,0,Math.PI*2);
    ctx.clip();
    if (attack.kind==='leap') {
      const {x,y}=attack.landing;
      ctx.beginPath();
      ctx.arc(x,y,rule.radius,0,Math.PI*2);
      ctx.fillStyle='rgba(180,42,55,'+(.17+progress*.22)+')';
      ctx.fill();
      ctx.strokeStyle='#ffc197';
      ctx.lineWidth=2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x,y,Math.max(1,rule.radius*progress),0,Math.PI*2);
      ctx.strokeStyle='#ffb788a0';
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.translate(attack.x,attack.y);
    ctx.rotate(Math.atan2(attack.dy,attack.dx));
    ctx.beginPath();
    if (attack.kind==='swipe') {
      ctx.moveTo(0,0);
      ctx.arc(0,0,rule.range,-rule.halfAngle,rule.halfAngle);
      ctx.closePath();
    } else {
      ctx.rect(-18,-rule.halfWidth,attack.length+iceBoss.hitRadius+18,rule.halfWidth*2);
    }
    ctx.fillStyle='rgba(189,46,53,'+(.18+progress*.24)+')';
    ctx.fill();
    ctx.strokeStyle='#ffc197';
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle='#ffab6545';
    const width=attack.kind==='swipe'?rule.range:rule.halfWidth;
    ctx.fillRect(-18,-width,progress*(attack.kind==='swipe'?rule.range:attack.length+iceBoss.hitRadius)+18,width*2);
    ctx.restore();
  }

  function draw(ctx,time,entryAge=-1) {
    if (!state || !idle) return;
    const {x,y,lift,facing,phase,hp,attack}=state, now=time*1000, reduced=reducedEffects.matches;
    const struck=reactions.read({id:'ice-boss:'+state.generation,x,y,hp,maxHp:state.maxHp,dx:facing,dy:0},hero,now,
      {boss:true,critical:Boolean(hero?.lastImpact?.critical && performance.now()-hero.lastImpact.at<130)});
    const hitAge=struck ? now-struck.at : -1, recoil=struck && huntRecoil(struck,hitAge,reduced);
    const fallen=hp?undefined:fallPose(iceBoss.respawnMs-state.respawnMs);
    if (fallen && !fallen.alpha) return;
    const moving=phase==='chase'||phase==='charge';
    const pose=hp && motion && poseFor(state,phaseAge(time));
    const shadow=Math.max(.48,1-lift/280);
    ctx.save();
    ctx.globalAlpha=(fallen?.alpha??1)*shadow;
    // Nằm xuống thì bóng dài ra theo thân và lùi vào dưới bụng.
    const lying=fallen?.frame>=3;
    ctx.save();ctx.translate(x,lying?y-14:y);bossShadow(ctx,lying?142:104,lift);ctx.restore();
    drawBossLockRing(ctx,x,y,iceBoss.hitRadius,iceBoss.hitRadius,time);
    ctx.globalAlpha=fallen?.alpha??1;
    if(phase==='idle'&&!reducedEffects.matches&&entryAge>=0&&entryAge<1.15){
      const rise=clamp((entryAge-.23)/.92,0,1);
      ctx.beginPath();ctx.rect(x-220,y-236,440,246);ctx.clip();
      ctx.translate(0,196*(1-rise)**2-23*Math.sin(Math.PI*rise));
    }
    ctx.translate(Math.round(x+(recoil?.x ?? 0)),Math.round(y-lift+(recoil?.y ?? 0)));
    ctx.scale(facing,1);
    const body=()=>{
      if (pose) {
        const [column,row]=pose;
        ctx.drawImage(motion,column*frameWidth,row*frameHeight,frameWidth,frameHeight,
          -frameWidth/2,9-frameBase,frameWidth,frameHeight);
      } else {
        const frame=fallen?fallen.frame:breathFrame(time,reducedEffects.matches);
        ctx.drawImage(fallen?fall:idle,frame*poseWidth,0,poseWidth,poseHeight,
          -poseCenter,9-poseBase,poseWidth,poseHeight);
      }
    };
    body();
    const bright=struck && !reduced ? huntFlash(struck,hitAge) : 0;
    if (bright>.04) {
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha*=bright;
      body();
    }
    ctx.restore();
    if (struck && !reduced) drawImpact(ctx,struck.kind,struck.axis,x-struck.axis.x*46,y-lift-62-struck.axis.y*24,hitAge,1.5);
    if (hp && !(entryAge>=0 && entryAge<1.15)) {
      const cast=phase==='windup' && attackTips[attack?.kind];
      ctx.save();ctx.translate(Math.round(x),Math.round(y-lift));
      bossTitle(ctx,{name:iceBoss.name,hp,maxHp:state.maxHp,rage:state.enraged,light:'#e4f8ff',bar:'#5cc4ff',top:-216,tip:cast});
      ctx.restore();
    }
    if (hp && moving && !reducedEffects.matches) {
      for (let i=0;i<8;i++) {
        const t=(time*(phase==='charge'?3.5:2)+i/8)%1;
        ctx.save();
        ctx.globalAlpha=.6*(1-t);
        pixel(ctx,x-facing*(30+t*92),y+Math.sin(i*4.6)*20-t*13,2+5*t,2,'#a8dfed');
        ctx.restore();
      }
    }
  }

  return {update,telegraph,draw,get y(){ return state?.y; }};
}
