import {canvas,clamp,randomFrom,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {field} from '../tong-mon/terrain-field.js';
import {wash} from '../tong-mon/inlay-art.js';
import {den,bossSeat} from './layout.js';

const {sin,cos,PI}=Math;
const fraction=n=>n-Math.floor(n);

// Tile the moving canopy on the ground plane. Blend the four edges of a
// periodic noise patch once instead of sampling the whole viewport each frame.
let shade;
function canopy(){
  if(shade)return shade;
  const w=256,h=192;
  shade=canvas(w,h);
  const g=shade.getContext('2d'),image=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,u=x/w,v=y/h;
    let amount=0;
    for(let a=0;a<=1;a++)for(let b=0;b<=1;b++){
      const p=u-a,q=v-b;
      amount+=(a?u:1-u)*(b?v:1-v)*(
        .55*field(p*5,q*5,17)+.28*field(p*15,q*14,420)+.17*field(p*44,q*47,98));
    }
    image.data.set([5,22,38,clamp((amount-.31)*235,0,88)],i);
  }
  g.putImageData(image,0,0);
  return shade;
}

function palette(x,y){
  if(x>3200&&y<1720||Math.hypot(x-den[0],y-den[1])<570)return twilight;
  if(Math.hypot(x-bossSeat[0],y-bossSeat[1])<614)return jade;
  if(x<2350&&y<3300||x>5100&&y<3910)return spring;
  return sun;
}

function lightSet(beam,mist,core,petal){
  const ray=smallSprite(720,550,92,g=>{
    const rand=randomFrom(561);
    g.save();
    g.transform(1,0,-.48,1,-104,0);
    // The openings high in the canopy cast clustered shafts, tapering
    // towards the tree tops and dissolving into elliptical pools.
    for(const [x,w,alpha] of [[0,136,.085],[-31,31,.126],[46,12,.063],[4,6,.112],[88,60,.04]]){
      g.globalAlpha=alpha;
      const shaft=g.createLinearGradient(0,-530,0,52);
      shaft.addColorStop(0,beam+'00');shaft.addColorStop(.42,beam);
      shaft.addColorStop(.79,beam+'bf');shaft.addColorStop(1,beam+'00');
      for(let i=1;i<=4;i++){
        const r=i*w/4;
        polygon(g,shaft,[[x*.68-r*.47,-530],[x*.68+r*.47,-530],[x+r,52],[x-r,52]]);
        g.globalAlpha*=.68;
      }
    }
    g.restore();
    wash(g,-103,0,156,75,beam+'3f');
    for(let i=0;i<26;i++)wash(g,-103+(rand()-.5)*201,rand()*63-30,6+rand()*29,3+rand()*9,beam+'26');
  },{density:.5});
  const veil=smallSprite(530,90,90,g=>{
    const rand=randomFrom(68);
    for(let i=0;i<25;i++){
      const x=rand()*298-149,y=12*sin(x/38)+rand()*22-11;
      wash(g,x,y,44+rand()*72,13+rand()*43,mist+'15');
    }
  },{density:.5});
  const pollen=smallSprite(28,14,14,g=>{
    wash(g,0,0,14,13,core+'54');
    wash(g,0,0,5,5,core+'8e');
    g.fillStyle=core;g.fillRect(-1,-1,2,2);
  },{density:1});
  return {ray,veil,pollen,core,petal};
}
const sun=lightSet('#fff4ad','#9ff5d2','#fff9a8','#e8d175');
const jade=lightSet('#acffe1','#57d6bf','#d4fff8','#72dabb');
const twilight=lightSet('#cdb4fc','#b692fb','#d9aaff','#be8fe0');
const spring=lightSet('#b1ffdf','#8aede3','#a0fff9','#93d494');

const patterns=new WeakMap();
export function leafShadows(g,b,t){
  if(!graphics.cloudShadow)return;
  const w=768,h=480,dx=sin(t*.36)*7+(t*4)%w,dy=cos(t*.29)*5+(t*1.6)%h;
  if(!patterns.has(g))patterns.set(g,g.createPattern(canopy(),'repeat'));
  g.save();g.imageSmoothingEnabled=true;
  g.translate(dx,dy);g.scale(w/256,h/192);
  g.fillStyle=patterns.get(g);
  g.fillRect((b.x-dx)*256/w,(b.y-dy)*192/h,b.width*256/w,b.height*192/h);
  g.restore();
}

const rand=randomFrom(812);
const motes=Array.from({length:16},(_,i)=>({
  u:rand()*396,v:rand()*270,z:rand()*6.28,speed:.083+rand()*.11,leaf:i%5===1
}));
function floaters(g,x,y,phase,t,style){
  const count=motes.length*graphics.particles/100;
  for(let i=0;i<count;i++){
    const {u,v,z,leaf,speed}=motes[i];
    const age=fraction(z+t*speed+phase);
    const wind=z+phase+age*7;
    const a=x+u+sin(wind)*13+age*32,b=y+v+(leaf?96:-68)*(age-.5)+4*cos(wind*2.1);
    g.globalAlpha=sin(age*PI)*(.68+.29*sin(wind*2.3));
    if(leaf){
      const span=cos(wind*1.6)*3.9,tilt=sin(wind)*2;
      polygon(g,style.petal,[[a-span,b-tilt],[a+.6,b-1.1],[a+span,b+tilt],[a-.6,b+1.1]]);
    }else{
      style.pollen(g,a,b);
      if(i%4===0){
        g.fillStyle=style.core;
        g.fillRect(a-.45,b-3,.9,6);g.fillRect(a-2.5,b-.45,5,.9);
      }
    }
  }
}

export function forestLight(g,b,t,reduced,grid){
  g.save();
  const right=b.x+b.width,bottom=b.y+b.height;
  if(graphics.rays&&grid)for(const [x,y,warm] of grid.rays){
    (warm?sun:spring).ray(g,x+103,y);
  }
  for(let j=Math.floor((b.y-180)/270);j*270<bottom+656;j++){
    for(let i=Math.floor((b.x-545)/396);i*396<right+527;i++){
      const phase=i*13.7+j*4.18,x=i*396,y=j*270;
      const style=grid?spring:palette(x+198,y+135);
      if(!grid&&graphics.rays&&(i+j*2)%3===0) {
        const a=x+154*sin(phase)+13*sin(t*.26+phase),v=y+106*cos(phase);
        if(a> b.x-360&&a<right+360&&v>b.y-95&&v<bottom+550){
          g.globalAlpha=.79+.18*sin(phase+t*.4);
          style.ray(g,a,v);
        }
      }
      if(x+510<b.x||x-154>right||y>bottom+180)continue;
      if(graphics.mist&&(i+j)%2===0){
        g.globalAlpha=(style===twilight?.77:.46)+.11*sin(t*.42+phase);
        style.veil(g,x+166+54*sin(t*.15+phase),y+73*sin(phase)+15*cos(t*.23+phase));
      }
      if(!reduced&&graphics.particles&&x<right+28&&y<bottom+68)floaters(g,x,y,phase,t,style);
    }
  }
  g.globalAlpha=1;
  g.translate(b.x,b.y);g.scale(b.width,b.height);
  const edge=g.createRadialGradient(.5,.48,.26,.5,.48,.735);
  edge.addColorStop(0,'#0b202900');edge.addColorStop(.74,'#0a1b302c');edge.addColorStop(1,'#08152c86');
  g.fillStyle=edge;g.fillRect(0,0,1,1);
  g.restore();
}
