import {clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {cell,cols,rows,RIDGE,ASH,LAVA} from './layout.js';

const unit=v=>clamp(v,0,1);
const rise=172,step=4;

// Chamfer distances to the pass, including both banks of the magma. Keep a
// separate northward clearance so even a tall spur cannot hide a road above it.
let relief;
function rockField(at){
  const distance=new Uint8Array(rows*cols),north=new Uint8Array(rows*cols);
  const heat=new Uint8Array(rows*cols);
  for(let y=0,i=0;y<rows;y++)for(let x=0;x<cols;x++,i++){
    const kind=at(x*cell,y*cell);
    heat[i]=kind===LAVA?0:255;
    if(kind===RIDGE){
      distance[i]=255;
      north[i]=y?Math.min(255,north[i-cols]+cell):255;
    }
  }
  for(const d of [distance,heat]){
    for(let y=1,i=cols;y<rows;y++)for(let x=0;x<cols;x++,i++){
      if(!d[i])continue;
      d[i]=Math.min(d[i],d[i-cols]+8,x?d[i-1]+8:255,
        x?d[i-cols-1]+11:255,x<cols-1?d[i-cols+1]+11:255);
    }
    for(let y=rows-2,i=rows*cols-cols-1;y>=0;y--)for(let x=cols-1;x>=0;x--,i--){
      if(!d[i])continue;
      d[i]=Math.min(d[i],d[i+cols]+8,x<cols-1?d[i+1]+8:255,
        x<cols-1?d[i+cols+1]+11:255,x?d[i+cols-1]+11:255);
    }
  }
  return {at,distance,north,heat};
}

function sample(v,k,u,t){
  const a=v[k]+(v[k+1]-v[k])*u;
  return a+(v[k+cols]+(v[k+cols+1]-v[k+cols])*u-a)*t;
}

// Piecewise planar noise keeps fractures angular across adjoining tile edges.
function fracture(x,y,seed){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,t=y-j;
  const a=fieldNode(i,j,seed),b=fieldNode(i+1,j+1,seed);
  return u>t?a*(1-u)+fieldNode(i+1,j,seed)*(u-t)+b*t:
    a*(1-t)+fieldNode(i,j+1,seed)*(t-u)+b*u;
}

function height(x,y,d){
  const fold=fracture(x/257,y/182,209);
  const flank=fracture((x+y*.27)/87,(y-x*.17)/78,562)-.5;
  const crack=fracture((x-y*.33)/27,(y+x*.4)/24,951)-.5;
  const lip=fracture(x/11,y/9,137)-.5;
  const rough=flank*51+crack*15+lip*5;
  const mass=Math.min(d*(.97+fold*.78),58+fold*107);
  const raw=mass+rough*unit(d/33);
  const pitch=37+field(x/171,y/216,587)*27;
  const band=raw/pitch,level=Math.floor(band),t=band-level;
  const shelf=level+.19*t+.81*unit((t-.44)/.16);
  return clamp(pitch*shelf+rough*.13+lip*2,0,rise);
}

// Sample the surface in plan space and fill its front-facing spans in depth
// order. A nearer shelf replaces the one behind it. The extra rows to the
// south and on the sides give neighbouring tiles identical projections and
// normals. Only the collision mask determines where the cliff meets the road.
const margin=12;
function projectRock(left,top,n,{distance,heat,north}){
  const z=new Float32Array(n*n),fire=new Float32Array(n*n);
  for(let i=0;i<n;i++){
    const x=left+2*(i-margin),u=clamp(x/cell,0,cols-1.001),ix=Math.floor(u);
    let old=0;
    for(let j=-step;j<=2*n+rise+step;j+=step){
      const y=top+j-2*margin,v=clamp(y/cell,0,rows-1.001),k=Math.floor(v),t=v-k,key=k*cols+ix;
      const d=sample(distance,key,u-ix,t)-4;
      if(d<=0&&!old)continue;
      const limit=sample(north,key,u-ix,t)-4;
      const h=d<=0?0:Math.min(height(x,y,d),limit*.83);
      const end=j-h,start=j-step-old;
      const a=Math.max(0,Math.round(start/2)),b=Math.min(n,Math.round(end/2));
      if(a<b){
        const warmth=unit(1-sample(heat,key,u-ix,t)/173);
        const slope=(h-old)/(end-start);
        for(let p=a;p<b;p++){
          z[p*n+i]=old+slope*(2*p+1-start);
          fire[p*n+i]=warmth;
        }
      }
      old=h;
    }
  }
  return {z,fire};
}

// Broken shards gather against the low side of a ledge. Overscan the tile
// so a fragment split across two worker jobs has exactly the same silhouette.
function scree(g,left,top,span,at){
  for(let v=top-16;v<=top+span+16;v+=16)for(let u=left-32;u<=left+span+32;u+=16){
    if(at(u,v)!==RIDGE)continue;
    const down=at(u,v+16)===ASH,side=at(u-16,v)===ASH?-1:at(u+16,v)===ASH?1:0;
    if(!down&&!side)continue;
    const rand=randomFrom(Math.imul(u,37871)^Math.imul(v,43217)^5177);
    if(rand()>.55)continue;
    for(let j=0;j<8;j++){
      const x=u+side*6+rand()*18-9,y=v+(down?7:0)+j;
      const w=(2+rand()*8)*(1-j*.09),d=w*(.27+rand()*.31);
      if(at(x,y)!==ASH&&at(x,y)!==RIDGE)continue;
      const a=[x-w,y],b=[x-.3*w,y-d],c=[x+.62*w,y-d*.54],e=[x+w,y];
      const f=[x+w*.42,y+d],h=[x-w*.52,y+d*.61];
      polygon(g,'#15101d99',[[x-w,y],[x+w*1.31,y],[x+w*.63,y+d*1.53],[x-.71*w,y+d]]);
      polygon(g,'#231b29',[a,b,c,e,f,h]);
      polygon(g,j%2?'#503846':'#453443',[a,b,c,e,[x,y+.19*d]]);
      polygon(g,'#b0887263',[a,b,[x+w*.15,y-.44*d]]);
      polygon(g,'#87615b57',[a,[x,y+.19*d],h]);
    }
  }
}

export function drawRidges(g,left,top,span,at,surface){
  let active=false;
  for(let y=top;y<=top+span&&!active;y+=cell)for(let x=left;x<=left+span;x+=cell){
    if(at(x,y)===RIDGE){active=true;break;}
  }
  if(!active)return;
  if(relief?.at!==at)relief=rockField(at);
  const width=span/2,n=width+2*margin;
  const {z,fire}=projectRock(left,top,n,relief);
  const image=surface(span,span),ctx=image.getContext('2d');
  const pixels=ctx.createImageData(span,span),data=pixels.data;
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const s=(j+margin)*n+i+margin,h=z[s];
    if(!h)continue;
    // Invert the foreshortening to recover the surface normal. On steep
    // vertical faces the up component approaches zero.
    const x=left+i*2,y=top+j*2,dx=(z[s+1]-z[s-1])/4,dy=(z[s+n]-z[s-n])/4;
    const side=unit(-dy),up=1+dy;
    const light=(.75*up+.61*dx+.43*dy)/Math.sqrt(.05+up*up+dx*dx+dy*dy);
    const peak=4*h-z[s+2]-z[s-2]-z[s+2*n]-z[s-2*n];
    const hollow=(z[s-9]+z[s+9]+z[s-9*n]+z[s+9*n])*.25-h;
    const shadow=unit((z[s-9*n-9]-h-9)/16);
    const edge=unit((peak-1)/6)*(.58+.37*light);
    const tone=Math.floor(light*5)*8+edge*29-shadow*18-clamp(hollow*2,-14,17)+h*.045;
    const rough=fracture((x-y*.27)/43,(y+x*.68)/27,31)-.5;
    const chip=fracture(x/9,y/6,730)-.5;
    const fault=rough*9+chip*2;
    const seam=fracture((x+y*.18+fault)/29,(y+x*.27)/77,212);
    const joint=Math.abs(seam-.5);
    const crack=joint<.019?-23:seam<.54&&seam>.5?13:0;
    const bed=fracture((x-y*.3)/97,(y+x*.21+fault)/22,963);
    const band=Math.abs(bed-.51);
    const split=band<.035?-17:band<.08?11:0;
    const grain=fieldNode(x,y,480)-.5;
    const mineral=grain*7+Math.floor(chip*5)*4+Math.floor(rough*5)*4;
    const lit=clamp(tone+mineral+crack+split*side,-28,77);
    const hot=fire[s]*fire[s];
    const vein=unit((field(x/75,y/78,729)-.74+hot*.36)*7);
    const glow=hot*(.32+side)*(.59+light*.33)+vein*(.15+unit(1-joint*13)**2);
    const k=(j*span+i)*8,below=k+span*4;
    data[k]=data[k+4]=data[below]=data[below+4]=43+lit+glow*139+edge*12;
    data[k+1]=data[k+5]=data[below+1]=data[below+5]=32+lit*.77+glow*42;
    data[k+2]=data[k+6]=data[below+2]=data[below+6]=47+lit*.71+glow*6;
    data[k+3]=data[k+7]=data[below+3]=data[below+7]=255*unit(h/4);
    const sparkle=edge*(grain+.35)*62+vein*unit(1-joint*29)*76;
    if(sparkle>8){
      data[k]+=sparkle;data[k+1]+=sparkle*.65;data[k+2]+=sparkle*.37;
      const pair=dy<-.44?k+4:below;
      data[pair]+=sparkle*.81;data[pair+1]+=sparkle*.55;data[pair+2]+=sparkle*.27;
    }
  }
  ctx.putImageData(pixels,0,0);
  g.drawImage(image,left,top);
  scree(g,left,top,span,at);
}
