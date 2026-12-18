import {drawTarget,drawTrainingDamage} from '../../src/npcs/training-target-art.js';
import {comboKnockdownMs} from '../../src/net/pvp-rules.js';
import {createEffects} from './effects.js';
import {dummy,scale} from './character.js';
import {bladePoint} from './sword-poses.js';
import {pick,paintPose} from '../../src/characters/thanh-lien/paint.js';
export {pick};
const clamp=t=>Math.min(1,Math.max(0,t));
function drawShade(ctx,x,y,radius,depth,opacity){
  ctx.save();
  ctx.translate(x,y);ctx.scale(radius,depth);
  const c=ctx.createRadialGradient(0,0,0,0,0,1);
  c.addColorStop(0,'#03121c');c.addColorStop(.62,'#10202aa6');c.addColorStop(1,'#10202a00');
  ctx.globalAlpha*=opacity;ctx.fillStyle=c;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

export function createActor(ctx,hero) {
  const fx=createEffects();
  let m,current;
  function reset(){fx.reset()}
  function update(dt,motion,clock,quiet){
    m=motion;
    const s=m.state;
    s.reducedEffects=quiet;
    current=pick(s,clock);
    fx.update(dt,hero,s,m.target,current);
  }
  function drawDummy(){
    const target=m.target;
    if(!target.enabled||target.live)return;
    const q=target.hurt/dummy.wobble;
    const amount=(target.heavy?.12:.08)*(m.state.reducedEffects?.4:1);
    const tilt=amount*q*q*Math.sin(10*(1-q));
    const remaining=target.down*1000/comboKnockdownMs;
    const give=clamp((1-remaining)*5)*clamp(remaining*2.8);
    const fall=m.state.reducedEffects?0:give*give*(3-2*give);
    ctx.save();
    // Avoid hiding the sword hand behind the near post when attacking south.
    if(target.y>hero.y){
      const overlap=clamp((50-Math.abs(hero.x-target.x))/35)*clamp((92-target.y+hero.y)/42);
      ctx.globalAlpha*=1-.58*overlap;
    }
    ctx.translate(target.x,target.y);
    ctx.scale(1.38,1.38);
    ctx.rotate((target.hitX||0)*(tilt+.63*fall));
    ctx.scale(1,1-(target.hitY||0)*tilt*.52-.39*fall);
    drawTarget(ctx,{x:0,y:0,theme:'sword',targeted:true},true);
    ctx.restore();
  }
  function drawHero(lift,fighter){
    if(!current)return;
    const {x,y}=hero,ground=y-lift;
    const behind=m.target.y<=hero.y;
    if(behind)drawDummy();
    const air=clamp(-current.y/4);
    ctx.save();
    ctx.translate(x,ground);
    ctx.scale(scale,scale);
    drawShade(ctx,current.soles?current.x:0,current.soles?current.y-2:-2,29+air*2,7,.62-.16*air);
    if(current.soles&&!current.altitude){
      for(const i of [0,2]){
        const foot=current.soles.slice(i,i+2);
        const [u,v]=bladePoint(current,foot);
        drawShade(ctx,u/scale+current.x,foot[1]/scale+current.y,8,2.1,.79*clamp(1+(v-foot[1])*.36));
      }
    }
    if(current.cel.soles){
      const {soles,ax,ay,k}=current.cel;
      for(const [sx,sy] of soles)drawShade(ctx,(sx-ax)*k,(sy-ay)*k,7.2,2.2,.87);
    }
    if(current.foot)drawShade(ctx,current.foot.x/scale,current.foot.y/scale,8.2,2,.85);
    ctx.restore();
    fx.drawBack(ctx);
    ctx.save();
    if(fighter?.down>0||fighter?.hero.hp===0){
      const remaining=fighter.down/(fighter.duration||comboKnockdownMs/1000);
      const q=clamp((1-remaining)*4)*(hero.hp?clamp(remaining*2.65):1);
      const fall=q*q*(3-2*q);
      const side=Math.sign(fighter.hitX||fighter.hitY||1);
      ctx.translate(x-13*side*fall,ground-8*fall);
      ctx.rotate(side*1.48*fall);ctx.translate(-x,-ground);
    }else if(fighter?.hurt&&!current.soles){
      const q=Math.sin(Math.PI*fighter.hurt/.16);
      ctx.translate(x,ground);ctx.rotate(q*.088*fighter.hitX);ctx.translate(-x,-ground);
    }
    paintPose(ctx,current,x,ground-(current.altitude??0));
    ctx.restore();
    if(!behind)drawDummy();
    fx.drawFront(ctx);
    if(!m.target.live&&m.target.enabled&&m.target.damageLabels.length){
      const near=m.target.hitY>0;
      const side=near?(Math.sign(m.target.hitX)||1):0;
      ctx.save();ctx.translate(side*47,near?-10:-19);
      drawTrainingDamage(ctx,[m.target],m.state.reducedEffects);
      ctx.restore();
    }
  }
  return {drawHero,update,reset,drawAfterimages(){},drawDashGhosts(){}};
}
