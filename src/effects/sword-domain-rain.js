import {Rng, TAU} from './pixel-fx/painter.js';
import {swordDomainEffect, swordDomainTiming} from '../skills/sword-domain.js';

const dropsPerPulse = 20;
export const stuckLife = .62;

// Điểm rơi rải đều trong trận, mỗi nhịp một tràng. Mỗi thanh rơi, cắm xuống đất một lúc rồi tan.
export function createSwordDomainRain(cast) {
  const random = new Rng(cast.id*12589+457);
  const drops = [];
  const {pulse,tilt} = swordDomainEffect, radius = swordDomainEffect.radius*(cast.point.scale ?? 1);
  const {pulses,pulseAt} = swordDomainTiming;
  for (let beat=0;beat<pulses;beat++) {
    const rotation = random.range(0,TAU);
    for (let index=0;index<dropsPerPulse;index++) {
      const sector = (index*7+beat*3)%dropsPerPulse;
      const angle = rotation+(sector+random.range(-.31,.31))*TAU/dropsPerPulse;
      const area = ((index*9+beat*5)%dropsPerPulse+random.next())/dropsPerPulse;
      const distance = radius*Math.sqrt(.17**2+(.93**2-.17**2)*area);
      const impact = pulseAt(beat)+pulse*(index+random.range(.15,.84))/dropsPerPulse;
      const duration = random.range(.17,.23);
      drops.push({
        x:cast.point.x+Math.cos(angle)*distance, y:cast.point.y+Math.sin(angle)*distance*tilt,
        birth:impact-duration, impact, duration, height:random.range(150,215), primary:index%2===0
      });
    }
  }
  return drops.sort((a,b)=>a.birth-b.birth);
}
