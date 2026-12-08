import {clamp,ellipse,pixel} from '../../engine/pixels.js';
import {presence} from '../../net/presence.js';
import {iceBoss} from './boss-rules.js';
import {rooms} from './layout.js';

export function createIceBossRenderer(image, reducedEffects) {
  let state;
  const shouldReduce=()=>reducedEffects.matches;

  function update(dt) {
    const next=presence.iceBoss();
    if (!next) { state=undefined; return; }
    if (!state || state.generation!==next.generation || Math.hypot(next.x-state.x,next.y-state.y)>140) {
      state={...next};
      return;
    }
    const blend=-Math.expm1(-22*dt);
    state={...next,x:state.x+(next.x-state.x)*blend,y:state.y+(next.y-state.y)*blend};
  }

  function telegraph(ctx,time) {
    const attack=state?.attack;
    if (!attack || state.phase!=='windup') return;
    const rule=iceBoss[attack.kind];
    const remaining=Math.max(0,state.windupMs-(time*1000-state.receivedAt));
    const charge=1-clamp(remaining/rule.windup,0,1);
    ctx.save();
    const lake=rooms.lake;
    ctx.beginPath();
    ctx.ellipse(lake.x,lake.y,lake.rx,lake.ry,0,0,Math.PI*2);
    ctx.clip();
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
    ctx.fillStyle='rgba(189,46,53,'+(.18+charge*.24)+')';
    ctx.fill();
    ctx.strokeStyle='#ffc197';
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle='#ffab6545';
    const width=attack.kind==='swipe'?rule.range:rule.halfWidth;
    ctx.fillRect(-18,-width,charge*(attack.kind==='swipe'?rule.range:attack.length+iceBoss.hitRadius)+18,width*2);
    ctx.restore();
  }

  function draw(ctx,time) {
    if (!state || !image || (!state.hp && state.respawnMs<43_000)) return;
    const {x,y,facing,phase,flash,hp}=state;
    const moving=phase==='chase'||phase==='charge';
    const wave=shouldReduce()?0:Math.sin(time*(moving?15:3));
    const crouch=phase==='windup'? .84 : phase==='charge'? .87 : 1;
    const fall=hp?1:clamp((state.respawnMs-43_500)/1500,0,1);
    const w=295+(moving?wave*6:wave*2);
    const h=w*image.height/image.width*crouch*(.52+fall*.48);
    ctx.save();
    ctx.globalAlpha=hp?1:fall;
    ellipse(ctx,'#0d2b457d',x,y+4,95,22);
    ellipse(ctx,'#132d4749',x,y+7,110,27);
    ctx.translate(Math.round(x),Math.round(y-wave*(moving?4:1.3)));
    ctx.scale(facing,1);
    if (flash && !shouldReduce()) ctx.filter='brightness(1.34)';
    ctx.drawImage(image,-w*.56,-h+9,w,h);
    ctx.restore();
    if (hp && moving && !shouldReduce()) {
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
