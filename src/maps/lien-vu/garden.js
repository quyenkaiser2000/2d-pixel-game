import {canvas,clamp,ellipse,randomFrom} from '../../engine/pixels.js';
import {arc,wash} from '../tong-mon/inlay-art.js';
import {drawMoonLotus} from '../tong-mon/moon-lotus.js';
import {lotus} from '../van-moc/banks.js';
import {waterDepthAt} from './layout.js';

// Anchor each crown at its trunk, not at the centre of its canopy.
// Downsample the small ornaments once before stamping the lake bed.
export function garden(sheet){
  const frames=[[316,461],[160,465],[166,447],[243,319],[245,407],[255,414]];
  const sprites=frames.map(([x,y],i)=>{
    const size=i<3?384:96;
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

export function lilies(stamp,g,beds){
  const rand=randomFrom(50731),pads=[];
  for(const [x,y,rx,ry,count] of beds){
    // A few mother plants per bed, with younger pads following each runner.
    const tilt=rand()-.5;
    for(let j=0;j<count/5;j++){
      const u=rand()*2-1,v=(rand()*2-1)*Math.sqrt(1-u*u);
      const cx=x+u*rx,cy=y+(v*.78+tilt*u)*ry;
      const span=22+rand()*44;
      for(let k=0;k<span*.23;k++){
        const r=k?span*Math.sqrt(rand()):0,a=rand()*Math.PI*2;
        const px=cx+r*Math.cos(a),py=cy+r*Math.sin(a)*.58;
        if(waterDepthAt(px,py)!==1||Math.hypot(px-1398,py-1250)<56)continue;
        const bloom=k===0&&rand()<.78;
        pads.push({x:px,y:py,r:bloom?18+rand()*15:3+rand()*6,bloom,roll:rand()});
      }
    }
  }
  g.save();
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  for(const {x,y,r,bloom,roll} of pads.sort((a,b)=>a.y-b.y)){
    if(!bloom)lotus(g,x,y,r,roll<.045,roll>.35);
    else if(roll<.24)drawMoonLotus(g,x,y,r/38,Math.floor(roll*16));
    else{
      wash(g,x,y+1,r*.77,r*.36,'#04232bcc');
      arc(g,x,y+1,r*.53,r*.18,.23,2.18,'#a2dfcb80',.85);
      stamp(g,3,x,y,r,r*.81,roll<.6);
    }
  }
  g.restore();
}
