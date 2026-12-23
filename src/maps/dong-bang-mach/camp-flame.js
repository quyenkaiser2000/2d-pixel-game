import {canvas,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {TAU,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const noise=(t,k)=>field(t,k,7263)*2-1;
const breeze=t=>.18+.19*noise(t*.88,27)+.13*noise(t*2.3,16);
export function campHeat(time,reduced){
  return reduced?1:.985+.072*noise(time*3,1)+.047*noise(time*7,2)+.016*noise(time*14,3);
}

// Fuel pockets in the gaps between the logs. x, y, rise, spread, draft.
const back=[[-18,-5,32,6,-.23],[-10,-6,50,9,-.08],[-3,-4,68,11,.02],
  [7,-4,55,9,-.01],[16,-6,39,7,.11],[21,-7,23,4,.25]];
const near=[[-14,2,14,3,-.24],[-6,4,23,4.6,.09],[1,2,16,3,.17],[15,1,17,3.3,.13]];
const palette=Uint32Array.from([
  [0,0,0,0],[205,46,21,96],[227,53,19,181],[251,74,21,229],[255,102,23,245],
  [255,133,26,255],[255,159,38,255],[255,191,53,255],[255,213,76,255],
  [255,230,108,255],[255,240,153,255],[255,250,197,255],[255,255,233,255]
],rgba=>new Uint32Array(Uint8Array.from(rgba).buffer)[0]);

// Resolve intersecting tongues in a tiny temperature field. Only the
// transparent edges cool at the join, so the core remains incandescent.
function fireLayer(fuel,w,h){
  const image=canvas(w,h),ctx=image.getContext('2d');
  const frame=ctx.createImageData(w,h),rgba=new Uint32Array(frame.data.buffer);
  const heat=new Float32Array(w*h);
  const base=h-6;
  let last,lastPower;
  return (g,t,power)=>{
    if(last!==t||lastPower!==power){
      last=t;lastPower=power;
      heat.fill(0);
      for(const [x,y,rise,r,draft] of fuel){
        const key=x+51,velocity=101+1.7*x;
        const peak=rise*(power+.13*noise(t*3.4,key));
        for(let j=0;j<peak+6;j++){
          // Follow each eddy up from its launch time. Narrow necks can
          // pinch shut below a lick, leaving a detached, cooling tip.
          const launch=t-j/velocity,z=j/peak;
          const curl=noise(launch*4.3,key),flicker=noise(launch*10,key+1);
          const cx=w*.5+x+j*(draft*(1-z*.59)+breeze(launch)*z*.74)
            +(.21+.79*z)*(8*curl+3.2*flicker);
          const pinch=noise(launch*6.4,key+2);
          const width=r*(1-z*.86+.125*Math.sin(z*4.6)+(.14+.27*z)*pinch+.13*flicker);
          if(width<=0)continue;
          const l=Math.max(0,Math.ceil(cx-width)),end=Math.min(w,cx+width);
          const strength=(.95-.57*z+.16*pinch)*Math.min(1,(peak+6-j)/10)*Math.min(1,(j+2)/6);
          const row=(base+y-j)*w;
          for(let u=l;u<end;u++){
            const dx=(u-cx)/width;
            const v=strength*(1-dx*dx);
            const i=row+u;
            heat[i]=Math.max(heat[i],v)+.51*Math.min(heat[i],v);
          }
        }
      }
      for(let i=0;i<rgba.length;i++)rgba[i]=palette[Math.min(12,Math.floor(heat[i]*11))];
      ctx.putImageData(frame,0,0);
    }
    g.imageSmoothingEnabled=false;
    g.drawImage(image,-w/2,-base);
  };
}

const glow=smallSprite(128,64,64,g=>{
  wash(g,0,0,64,64,'#fa6b20ca');
  wash(g,0,0,32,37,'#ffb037bd');
},{density:1});
const smoke=smallSprite(64,32,32,g=>{
  const rng=randomFrom(21);
  for(let i=0;i<17;i++){
    const x=28*(rng()-.5),y=20*(rng()-.5),r=8+8*rng();
    wash(g,x,y,r,r*1.19,i%3?'#8795afb0':'#e1c4aa9e');
  }
},{density:1});

function plume(g,t,alpha){
  for(let i=0;i<12;i++){
    const f=(t*.47+i/12)%1,launch=t-f/.47;
    const x=3+f*25+breeze(launch)*20+7*Math.sin(launch*4+f*2);
    const y=-43-96*f;
    const size=.39+.69*f;
    g.save();
    g.globalAlpha=alpha*.20*Math.sin(Math.PI*f);
    g.translate(x,y);g.rotate(launch+i*2.4);g.scale(size,size);
    smoke(g,0,0);
    g.restore();
  }
}

const rng=randomFrom(8322);
const sparks=Array.from({length:30},(_,i)=>{
  const burst=i%3===0;
  return {burst,phase:burst?.4+.037*rng():rng(),speed:burst?.38:.49+rng()*.67,
    x:rng()*33-17,dx:(rng()-.5)*(burst?70:39),rise:37+97*rng(),turn:rng()*TAU};
});

function embers(g,t,alpha){
  for(let i=0;i<sparks.length*graphics.particles/100;i++){
    const s=sparks[i],age=(t*s.speed+s.phase)%1,f=s.burst?age*3.2:age;
    if(f>=1)continue;
    const launch=t-age/s.speed;
    const lift=f*(1.65-.65*f);
    const x=s.x+s.dx*lift+breeze(launch)*f*f*33+5*f*Math.sin(s.turn+f*7);
    const y=-7-lift*s.rise;
    const power=alpha*Math.min(1,f*11)*(1-f*f);
    const a=f*TAU+s.turn;
    g.save();
    g.translate(x,y);
    if(graphics.light){
      g.save();g.globalAlpha=power*.7;g.scale(.11,.12);
      glow(g,0,0);g.restore();
    }
    g.rotate(.43*Math.sin(a)+s.dx/s.rise);
    g.globalAlpha=power;
    g.fillStyle=f<.23?'#ffffdc':f<.53?'#ffdb63':f<.76?'#ff9035':'#ef5529';
    const length=(s.burst?5:3)*(1-.73*f);
    g.fillRect(-.72,-length,1.44,length+.45);
    g.restore();
  }
}

let rearLayer,frontLayer;
export function drawCampFlame(g,{time,reduced},front){
  const t=reduced?0:time,alpha=g.globalAlpha,power=campHeat(t,reduced);
  g.save();
  if(front){
    frontLayer??=fireLayer(near,72,58);
    frontLayer(g,t,power);
    if(!reduced&&graphics.particles)embers(g,t,alpha);
  }else{
    if(graphics.mist&&!reduced)plume(g,t,alpha);
    if(graphics.light){
      g.save();
      g.globalCompositeOperation='screen';
      g.globalAlpha=alpha*.71*power;
      g.scale(1.14,1.29);glow(g,1,-20);g.restore();
    }
    rearLayer??=fireLayer(back,100,110);
    rearLayer(g,t,power);
  }
  g.restore();
}
