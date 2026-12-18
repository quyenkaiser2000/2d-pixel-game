import {directions} from './locomotion.js';
import {depth} from './stride.js';

// Approach the same post eight times. The next approach starts across the
// circle so the player can carry momentum past the pad instead of backpedalling.
export const order=[0,3,6,1,4,7,2,5];
export const pad={x:1700,y:1312};
const radius=166;
function axis(index){
  const [,,x,y]=directions[order[index]],r=Math.hypot(x,y);
  return [x/r,y/r];
}
function startAt(index){
  const [x,y]=axis(index);
  return {x:pad.x-radius*x,y:pad.y-radius*y};
}
export function startSparring(motion,hero){
  Object.assign(hero,startAt(0));
  motion.setTarget(pad.x,pad.y);
  let step=0,mode='ready',t=0,route;
  function steer(point){
    const x=point.x-hero.x,y=point.y-hero.y;
    motion.setMove(x,y/depth);
    return Math.hypot(x,y);
  }
  return function update(dt){
    t+=dt;
    const [dx,dy]=axis(step),s=motion.state;
    if(mode==='ready'&&t>.35)mode='approach';
    if(mode==='move'){
      while(route.length&&steer(route[0])<8)route.shift();
      if(!route.length)mode='approach';
    }
    if(mode==='approach'&&steer(pad)<95-18*dy*dy){
      if(motion.trigger('attack')){
        motion.holdAttack(true);
        mode='strike';
      }
    }
    if(mode==='strike'&&s.index===2&&s.age>=s.technique.strike){
      motion.holdAttack(false);
      mode='exit';t=0;
    }
    if(mode==='exit'){
      // Move to the outside shoulder as the blade withdraws. Keep steering
      // through the end of recovery, then run on to the next starting mark.
      const angle=Math.min(1,t/.115)*1.16;
      const c=Math.cos(angle),a=Math.sin(angle);
      motion.setMove(dx*c+dy*a,(dy*c-dx*a)/depth);
      if(t>.43){
        if(step===order.length-1){mode='out';t=0}
        else {
          // Round the turn into the next approach with a short look-ahead.
          // The samples steer ordinary input. They never move the actor.
          const [nx,ny]=axis(++step);
          const point=(x,b,d)=>Array.from({length:28},(_,i)=>{
            const u=(i+1)/28,v=1-u;
            return v**3*x+3*v*v*u*(x+89*b)+3*v*u*u*(-182*d)-u**3*120*d;
          });
          const xs=point(hero.x-pad.x,dx*c+dy*a,nx),ys=point(hero.y-pad.y,dy*c-dx*a,ny);
          route=xs.map((x,i)=>({x:x+pad.x,y:ys[i]+pad.y}));
          mode='move';
        }
      }
    }
    if(mode==='out'){
      motion.setMove(dx,dy/depth);
      if(t>.52){motion.setMove(0,0);mode='end';t=0}
    }
    return mode==='end'&&t>.32;
  };
}
