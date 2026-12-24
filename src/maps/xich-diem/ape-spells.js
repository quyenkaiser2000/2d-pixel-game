import {graphics} from '../../engine/graphics.js';
import {bake, place} from '../../effects/pixel-fx/bake.js';
import {flame} from '../../effects/pixel-fx/flame.js';
import {hex} from '../../effects/pixel-fx/painter.js';

/* Cột lửa phụt lên từ các khe nứt khi Xích Diễm Ma Viên ra chiêu. Vết nứt dưới đất do impact.js vẽ. */
const LAVA=['#3a0d0c','#8c2212','#dd4a1a','#ff8f2e','#ffd56a','#fff6d2'].map(hex);
const tau=Math.PI*2, frames=8;
const noise=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
let plumes;
const art=()=>plumes??=Array.from({length:frames},(_,i)=>bake(58,104,29,100,p=>{
  flame(p,LAVA,0,0,92,14,i*.11,i*1.7,1);
  flame(p,LAVA,-7,1,58,9,i*.13+2,i*2.3+1,.95);
  flame(p,LAVA,8,1,50,8,i*.12+4,i*1.9+3,.95);
}));

function spots(skill,z) {
  if (skill.shape==='line') {
    const n=Math.max(3,Math.round(skill.reach/(skill.basic?34:42)));
    return Array.from({length:n},(_,i)=>[(i+.7)/n*skill.reach,(noise(z,i)-.5)*skill.width*1.1,i/n]);
  }
  const inner=skill.inner??0, n=skill.inner?22:skill.linger?7:skill.aim?9:14;
  return Array.from({length:n},(_,i)=>{
    const a=i*tau/n+noise(i,z)*.4, r=skill.inner?inner+20+(skill.reach-inner-36)*noise(i,z+4):skill.reach*(.3+.58*noise(i,z+4));
    return [r*Math.cos(a),r*Math.sin(a),(r-inner)/(skill.reach-inner)];
  });
}

export function apeSpell(g,skill,{casting,age,zones,time,reduced}) {
  if (casting) return;
  const list=[], burn=skill.linger, keep=!graphics.particles || reduced ? .5 : 1;
  zones.forEach(({point},z)=>spots(skill,z).forEach(([u,v,far],i)=>{
    if (i%2 && keep<1) return;
    const t=(age-far*(skill.basic?70:190))/(burn?burn*.9:360);
    if (t<=0 || t>=1) return;
    const rise=Math.min(1,t*(burn?9:4.5)), fall=burn?Math.min(1,(1-t)*4):Math.min(1,(1-t)*1.8);
    list.push({at:point(u,v),size:(skill.basic?.5:burn?.62:.8+.3*noise(i,z))*rise*fall,frame:i+z*3+Math.floor((reduced?0:time)/70)});
  }));
  list.sort((a,b)=>a.at[1]-b.at[1]);
  for (const {at:[x,y],size,frame} of list) place(g,art()[frame%frames],x,y+3,{scale:Math.max(.12,size),alpha:.95,glow:.5});
}
