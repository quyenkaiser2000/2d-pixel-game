import {clamp,pixel,randomFrom} from '../../engine/pixels.js';

const vents = [
  [555,143,53,.2],[449,253,60,.8],[675,231,52,2.4],
  [356,522,57,1.2],[627,556,71,2.1],[783,546,62,3.5]
];

export function createAtmosphere() {
  const random=randomFrom(38561);
  const embers=vents.flatMap(([x,y,width,phase])=>Array.from({length:8},()=>{
    const size=random();
    return {x:x+(random()-.5)*width*.95,y:y+random()*14-4,phase:random()+phase,
      age:.12+random()*.33,height:35+random()*58,drift:10+random()*40,
      size:size<.22?2:1,bright:size>.66};
  }));

  function drawEmbers(g,time) {
    for (const ember of embers) {
      const age=(time*ember.age+ember.phase)%1;
      const x=ember.x+age*ember.drift+Math.sin(age*8+ember.phase)*9;
      const y=ember.y-age*ember.height;
      const intensity=Math.sin(age*Math.PI);
      g.globalAlpha=clamp(intensity*(ember.bright?.57:.31)+.1*Math.sin(time*14+ember.phase),0,1);
      pixel(g,x,y,ember.size,ember.size,ember.bright?'#ffc069':'#f46b3a');
    }
    g.globalAlpha=1;
  }

  return {drawEmbers};
}
