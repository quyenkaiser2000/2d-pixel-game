import {canvas,pixel,randomFrom} from '../../engine/pixels.js';
import {spring} from './layout.js';
import {drawWaterRing} from './terrain.js';

const turn=Math.PI*2, period=5.6, fronts=4;
const throat=5, travel=114, projection=.43;
const {x,y}=spring;

// A cold, diffuse light under the inlay and a much smaller hot spot at the vent.
// Distort the outer falloff like the patches of light on the pool bed.
function paintSpring() {
  const art=canvas(164,92),g=art.getContext('2d');
  const image=g.createImageData(art.width,art.height);
  for(let j=0;j<art.height;j++) for(let i=0;i<art.width;i++) {
    const u=(i+.5)/art.width*2-1,v=(j+.5)/art.height*2-1;
    const d=u*u+v*v;
    if(d>=1) continue;
    const fold=Math.sin(v*15+u*9)+.6*Math.sin(u*19-v*6);
    const edge=(1-d)**2*Math.exp(-d*(2.7+fold*.84));
    const heart=Math.exp(-d*38),core=Math.exp(-d*458);
    const k=(j*art.width+i)*4;
    image.data[k]=10+heart*50+core*109;
    image.data[k+1]=172+heart*83;
    image.data[k+2]=165+heart*42+core*27;
    image.data[k+3]=edge*78+heart*71+core*85;
  }
  g.putImageData(image,0,0);
  return art;
}

export function createSpringLight() {
  const glow=paintSpring(),random=randomFrom(62074);
  // Perspective widens the strip of reflections towards the near bank.
  const facets=Array.from({length:62},()=>{
    const depth=random()**1.7;
    return {depth,offset:(random()+random()-1)*(12+depth*47),
      phase:random(),speed:.38+random()*.49,width:2+random()*9};
  });
  const waves=Array.from({length:fronts},()=>Array.from({length:6},(_,i)=>({
    angle:(i+random()*.48)*turn/6,span:.23+random()*.48,phase:random()*turn
  })));

  return (g,bounds,time,reduced,sunlightAt)=>{
    if(x+164<=bounds.x || x-164>=bounds.x+bounds.width ||
      y+134<=bounds.y || y-92>=bounds.y+bounds.height) return;
    const t=reduced?0:time;
    const pulse=Math.cos(t*turn*fronts/period);
    const sun=sunlightAt(x,y);
    g.save();
    g.globalCompositeOperation='lighter';
    g.imageSmoothingEnabled=true;
    g.globalAlpha=(reduced?.56:.74+.055*pulse+.07*Math.sin(t*.82))*(1.13-sun*.13);
    g.drawImage(glow,x-164,y-92,328,184);
    g.globalCompositeOperation='source-over';

    // The strongest glints sit on the approaching crests. The same phase
    // displaces the reflected light below, even when the sky is overcast.
    for(let i=0;i<fronts;i++) {
      const age=(t/period+i/fronts)%1,radius=throat+age*travel;
      const strength=Math.sin(age*Math.PI)**.68*(1-age)*(.49+.24*sun);
      if(strength<.018) continue;
      for(const {angle,span,phase} of waves[i]) {
        const a=angle+.13*Math.sin(age*turn+phase);
        g.globalAlpha=strength*(.72+.28*Math.sin(age*turn*2+phase));
        drawWaterRing(g,x,y,radius,radius*projection,a,a+span,'#9cf6dd');
        g.globalAlpha*=.63;
        drawWaterRing(g,x,y+2,radius,radius*projection,a+.07,a+span-.03,'#125969');
      }
    }
    for(const {depth,offset,phase,speed,width} of facets) {
      const age=(phase+t*speed)%1;
      const dx=offset+Math.sin(phase*turn+t*1.85)*3,dy=depth*123+age*4;
      const waveAge=(Math.hypot(dx,dy/projection)-throat)/travel;
      const crest=Math.cos((t/period-waveAge)*turn*fronts);
      const shine=Math.sin(age*Math.PI)**2*(1-depth**1.9)*(.75+.25*crest);
      if(shine<.06) continue;
      const px=x+dx,py=y+dy+crest*1.3;
      const w=width*(.35+shine);
      g.globalAlpha=shine*(.56+.33*sunlightAt(px,py));
      pixel(g,px-w/2,py,w,1,'#97efdd');
      if(shine>.5) pixel(g,px-w*.24,py,w*.45,1,'#e2ffde');
    }
    g.restore();
  };
}
