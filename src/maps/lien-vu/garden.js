import {canvas,clamp,ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,wash} from '../tong-mon/inlay-art.js';
import {drawMoonLotus,pad as moonPad} from '../tong-mon/moon-lotus.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {waterAt,waterDepthAt} from './layout.js';

// Anchor each crown at its trunk, not at the centre of its canopy.
// Downsample the small ornaments once before stamping the lake bed.
export function garden(sheet){
  const frames=[[316,461],[160,465],[166,447],[243,319],[245,407],[255,414]];
  const sprites=frames.map(([x,y],i)=>{
    const size=i<3?384:i===3?160:96;
    const image=canvas(size,size),g=image.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(sheet,i%3*512,Math.floor(i/3)*512,512,512,0,0,size,size);
    return {image,u:x/512,v:y/512};
  });
  return (g,i,x,y,w,h=w,flip=false)=>{
    const {image,u,v}=sprites[i];
    g.save();
    g.imageSmoothingEnabled=true;
    g.translate(x,y);
    if(flip)g.scale(-1,1);
    g.drawImage(image,-u*w,-v*h,w,h);
    g.restore();
  };
}

export function lakeTree(stamp,{kind,x,y,scale,seed}){
  const i=kind==='willow'?0:1,size=(i?133:146)*scale;
  // Turn the willow at the landing away from the eastern lantern.
  const flip=seed%3===0||seed===83;
  return {x,y,w:Math.ceil(.74*size),h:Math.ceil(size),draw(g,hero){
    g.save();
    if(hero&&hero.y<y){
      const dx=hero.x-x-(flip?-1:1)*(i?.18:-.12)*size;
      const overlap=clamp((size*.5-Math.abs(dx))/19,0,1)*clamp((hero.y-y+size*.91)/22,0,1);
      g.globalAlpha*=1-.72*overlap;
    }
    wash(g,x+9,y+1,size*.51,size*.14,'#061b23d9');
    stamp(g,i,x,y,size,size,flip);
    g.restore();
  }};
}

export function rock(stamp,g,x,y,size,flip,wet=false){
  wash(g,x+2,y+1,size*.72,size*.23,'#051f29e6');
  stamp(g,4,x,y,size,size*(flip?.54:.79),flip);
  if(wet){
    ellipse(g,'#103d4388',x,y+1,size*.47,size*.068);
    arc(g,x,y,size*.54,size*.12,.35,2.43,'#bae2c4a3',.8);
  }
}

export function meadow(stamp,g,x,y,size,flip){
  ellipse(g,'#0d30257d',x+1,y,size*.42,size*.12);
  stamp(g,5,x,y,size,size*(flip?.7:1),flip);
}

// Sunlit edge, midtone, shadow, rim and veins, from new to mature leaves.
const leafTones=[
  ['#e6ec89','#9ebc45','#396640','#f5f6ad','#eff5aa90'],
  ['#b5db75','#619e47','#24523d','#d6ec91','#c7ea8c80'],
  ['#8ac681','#378957','#16463d','#bde497','#9fda9980'],
  ['#6ab9a0','#287974','#123a4a','#a0e2bd','#84d6b580']
];

export function createLilies(stamp,beds){
  const rand=randomFrom(50731),tint=randomFrom(913),pads=[];
  for(const [x,y,rx,ry,count] of beds){
    // A few mother plants per bed, with younger pads following each runner.
    const tilt=rand()-.5;
    for(let j=0;j<count/5;j++){
      const u=rand()*2-1,v=(rand()*2-1)*Math.sqrt(1-u*u);
      const cx=x+u*rx,cy=y+(v*.78+tilt*u)*ry;
      const span=22+rand()*44,cluster=tint();
      for(let k=0;k<span*.23;k++){
        const r=k?span*Math.sqrt(rand()):0,a=rand()*Math.PI*2;
        const px=cx+r*Math.cos(a),py=cy+r*Math.sin(a)*.58;
        if(waterDepthAt(px,py)!==1||Math.hypot(px-1398,py-1250)<56)continue;
        const bloom=k===0&&rand()<.78;
        pads.push({x:px,y:py,r:bloom?18+rand()*15:3+rand()*6,bloom,roll:rand(),cluster});
      }
    }
  }
  // Share high-density pad sprites across beds. Keep the full flower art
  // until camera projection, including when the player zooms in.
  const leaves=new Map();
  for(const p of pads){
    if(p.bloom)continue;
    const radius=Math.round(p.r),variant=Math.floor(p.roll*8);
    // Neighbours share a hue, with brighter young pads on each runner.
    const age=.46*p.cluster+.34*(p.r-3)/6+.2*tint();
    const tone=age<.29?0:age<.47?1:age<.68?2:3;
    const key=(radius*8+variant)*leafTones.length+tone;
    if(p.roll<.045){
      p.bloom=true;
      p.r=15+radius;
      p.roll=.72;
      continue;
    }
    if(!leaves.has(key)){
      leaves.set(key,smallSprite(30,10,10,g=>{
        arc(g,0,1,radius*1.18,radius*.56,.58,2.65,'#87d5b666',.6);
        moonPad(g,0,0,radius,variant*.78,variant%3===0,leafTones[tone]);
      }));
    }
    p.draw=leaves.get(key);
  }
  const visible=pads.filter(({x,y,bloom,r})=>{
    const w=bloom?r*.52:r,h=w*.5;
    return waterAt(x-w,y)&&waterAt(x+w,y)&&waterAt(x,y-h)&&waterAt(x,y+h);
  }).sort((a,b)=>a.y-b.y);
  return (g,left,top,width,height)=>{
    const right=left+width+24,bottom=top+height+24;
    g.save();
    g.imageSmoothingEnabled=true;
    for(const {x,y,r,bloom,roll,draw} of visible){
      if(y>bottom)break;
      if(y<top-16||x<left-24||x>right)continue;
      if(!bloom)draw(g,x,y);
      else if(roll<.24)drawMoonLotus(g,x,y,r/38,Math.floor(roll*16));
      else{
        wash(g,x,y+1,r*.77,r*.36,'#04232bcc');
        arc(g,x,y+1,r*.53,r*.18,.23,2.18,'#a2dfcb80',.85);
        stamp(g,3,x,y,r,r*.81,roll<.6);
      }
    }
    g.restore();
  };
}
