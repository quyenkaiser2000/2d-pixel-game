import {clamp,pixel,randomFrom} from '../../engine/pixels.js';

const hot=['#ffac4a','#ffd16f','#ffecab'];
const cooling=['#c94022','#e46025','#f98b39'];
const shadow=['#963126','#b44222','#d55c28'];

function makeDrops(seed) {
  const random=randomFrom(seed);
  return Array.from({length:61},(_,i)=>{
    const side=(i%2===0?1:-1);
    const outer=i%5<2;
    const secondary=i>=44;
    const delay=secondary?.145+random()*.20:random()*(outer?.19:.14);
    const lift=(secondary?119:outer?148:176)+random()*(secondary?144:outer?118:128);
    const gravity=385+random()*90;
    return {
      delay,side,lift,gravity,life:2*lift/gravity,
      speed:(8+random()*(outer?66:37))*side,
      spill:(5+random()*24)*side,
      startX:(random()-.5)*13, floor:(random()-.5)*17,
      size:i%7===0?3+random():1+random()*1.5,
      light:i%3,split:i%4===0
    };
  });
}

function heightAt(drop,age,strength) {
  return (drop.lift-.5*drop.gravity*age)*age*strength;
}

function travelAt(drop,age,strength) {
  return (drop.startX+drop.speed*age+drop.spill*age*age*.43)*strength;
}

function drawFallout(g,drop,age,strength,opacity) {
  const landing=age-drop.life;
  if (landing>.18 || !drop.split) return;
  const x=travelAt(drop,drop.life,strength), y=drop.floor*drop.life;
  const progress=landing/.18, fade=opacity*(1-progress);
  g.globalAlpha=fade*.67;
  pixel(g,x-3-progress*3,y,6+progress*6,1,cooling[1]);
  if (landing<.05) pixel(g,x-1,y-1,3,2,hot[0]);
  for (const side of [-1,1]) {
    const rebound=4*progress*(1-progress)*(3+drop.size*1.4);
    pixel(g,x+side*(2+progress*8),y-rebound,1,1,cooling[2]);
  }
}

export function createIslandSpray() {
  const streams=[makeDrops(60401),makeDrops(15863),makeDrops(38519)];
  return (g,phase,strength,variant=0)=>{
    if (phase<0 || phase>1.95) return;
    const drops=streams[variant%streams.length] ?? streams[0];
    g.save();
    const opacity=g.globalAlpha;
    for (const drop of drops) {
      const age=phase-drop.delay;
      if (age<0) continue;
      if (age>=drop.life) {
        drawFallout(g,drop,age,strength,opacity);
        continue;
      }
      const air=heightAt(drop,age,strength);
      const progress=age/drop.life;
      const x=travelAt(drop,age,strength), y=drop.floor*age-air;
      const fade=(1-progress*.65)*clamp(age/.033,0,1);
      const size=Math.round(Math.max(1,drop.size*(1-progress*.36)*strength));
      const rising=progress<.5;
      const elongated=rising && drop.lift-drop.gravity*age>78;
      const height=elongated?size+2:size;
      for (let i=1;i<=3;i++) {
        const back=Math.max(0,age-(elongated?.014:.008)*i);
        const tx=travelAt(drop,back,strength);
        const ty=drop.floor*back-heightAt(drop,back,strength);
        g.globalAlpha=opacity*fade*(.51-i*.1);
        pixel(g,tx,ty,Math.max(1,size-i),i===1&&elongated?4:2,cooling[drop.light]);
      }
      g.globalAlpha=opacity*fade;
      pixel(g,x-size*.5-1,y-height*.44,size+1,height+1,shadow[drop.light]);
      pixel(g,x-size*.5,y-height*.54,size,height,progress<.36?hot[drop.light]:cooling[drop.light]);
      if (size>=3 && progress<.56) pixel(g,x-size*.5,y-height*.54,1,Math.max(1,height-2),hot[1]);
      if (drop.split && progress>.40) {
        const separation=(progress-.40)*drop.side*10;
        g.globalAlpha*=.67;
        pixel(g,x+separation,y+Math.abs(separation)*.74,1,2,cooling[2]);
      }
    }
    g.restore();
  };
}
