import {directions} from '../directions.js';
import {techniques} from './character.js';
import {heading} from './locomotion.js';
import {advanceStride,depth} from './stride.js';
import {pick,paintPose} from './paint.js';

// Consume the live or replicated combat state. The renderer owns only gait
// and foot contacts, never movement, damage or cooldowns.
export function createLotusRenderer(ctx,atlas,hero,combat){
  const s={phase:.175,age:0,action:'idle',index:-1};
  let x=hero.x,y=hero.y,time;
  function look(direction){
    const {x:dx,y:dy}=directions[direction]??directions[1];
    return {dx,dy,heading:heading(dx,dy)};
  }
  function ghost(direction,progress,lunge){
    const pose=pick({...look(direction),action:lunge?'skill':'dash',progress,age:progress*.32},0);
    paintPose(ctx,pose,0,0,atlas);
  }
  function draw(now,lift,gesture,hit){
    const {fight,dash}=combat;
    const dt=now-time,mx=hero.x-x,my=hero.y-y;
    time=now;x=hero.x;y=hero.y;
    const tech=techniques[fight.index];
    const action=dash.active?(dash.swordLunge?'skill':'dash'):tech?'attack':
      hero.stride&&!gesture&&!hero.ko&&!hero.stunned?'run':'idle';
    if(action!==s.action||fight.index!==s.index||tech&&fight.age<s.age){
      const previous=s.action;
      Object.assign(s,{action,previous,lastStrike:s.index,index:fight.index,age:0,
        continued:previous==='attack',fromRun:previous==='run',plant:null,brace:null});
    }
    Object.assign(s,look(gesture?.direction??(dash.active?dash.direction:tech?fight.direction:hero.direction)));
    s.technique=tech;s.gesture=gesture;s.freeze=fight.freeze;s.buffer=fight.queued?.length;
    s.age=tech?fight.age:dash.active?dash.age:s.age+(dt||0);
    s.progress=dash.active?s.age/(dash.duration||combat.dashDuration||.225):0;
    s.braking=!hero.stride;
    if((tech||action==='run')&&dt>0&&dt<.2&&Math.hypot(mx,my)<32&&(mx||my)){
      advanceStride(s,mx,my,dt,heading(mx,my/depth,s.runDir));
    }else if(action!=='run'){
      s.support=s.runDir=null;s.pace=0;
      if(!tech)s.phase=.175;
    }
    if(tech){
      for(const [key,at] of [['brace',[.052,.038,.092][s.index]],['plant',tech.strike]]){
        if(s.age<at)continue;
        const foot=s[key]??={x,y};
        foot.dx=x-foot.x;foot.dy=y-foot.y;
      }
    }
    const pose=pick(s,now);
    ctx.save();
    if(hero.ko||hit?.down){
      const q=hero.ko?1:Math.max(0,Math.min(1,(now*1000-hit.at)/90,(hit.until-now*1000)/110));
      ctx.translate(0,-9*q);ctx.rotate((Math.sign(hit?.axis?.x)||1)*1.47*q);
    }
    paintPose(ctx,pose,0,-lift,atlas);
    ctx.restore();
  }
  return {draw,ghost};
}
