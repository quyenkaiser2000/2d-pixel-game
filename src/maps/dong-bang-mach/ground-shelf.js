import {clamp,ellipse,polygon,pixel,randomFrom} from '../../engine/pixels.js';
import {outline} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {projectY,unprojectY,bankField,rooms} from './layout.js';
import {iceCliffs,cliffFace} from './ice-crags.js';
import {iceShelves} from './ice-shelves.js';
import {frostBed,paintBed,groundPalette} from './frost-bed.js';

const unit=n=>clamp(n,0,1);
const lerp=(a,b,t)=>a+t*(b-a);
const {lake}=rooms;
const lakeY=projectY(lake.x,lake.y);

// Two broken ridgelines sit far below each shelf. Sample their contours
// once per column and use global positions so the fog has no tile seams.
const ridges=[-320,680,1850,2820,4080,5200,6400,7810,8890,9760];
function horizon(x,top,size){
  const bands=[];
  for(const [i,base] of ridges.entries()){
    if(base>top+size+408||base<top-830)continue;
    for(let far=1;far>=0;far--){
      const seed=271+i*191+far*37;
      const sample=u=>{
        const range=field(u/264,7,seed);
        const spur=field(u/71,5,seed+1);
        const crag=field(u/21,2,seed+2);
        return base+248-far*158-318*range-126*spur-38*crag-8*field(u/6,0,seed+3);
      };
      const summit=sample(x);
      const slope=clamp((sample(x+4)-summit)*.075,-1,1);
      bands.push({summit,far,slope});
    }
  }
  return bands;
}
function gulf(d,i,x,y,bands){
  const fog=field(x/385,y/181,716);
  const needle=field((x+.14*y)/74,y/259,719);
  const rift=field((x+.18*y)/18,y/208,771);
  const t=field(x/194,(y+x*.24)/56,711);
  const wave=unit((t+fog-1.05)*2.55);
  const glow=unit((3650-y)/1200);
  let light=10*fog+21*wave*wave+6*needle+glow*5;
  let ice=0;
  for(const {summit,slope,far} of bands){
    const h=y-summit;
    if(h<0||h>520)continue;
    const flank=unit(.48-slope*.55+(needle-.5)*.74);
    const plane=rift<.33?0:rift<.56?.18:rift<.7?.48:1;
    const snow=unit(1-h/(5+flank*65+25*plane))*unit((flank+plane*.4-.22)*1.7);
    const crag=6+far*13+flank*(6+plane*18)+snow*(17+17*flank);
    const haze=unit((h-65)/260);
    light=lerp(light,crag+wave*14+fog*12+haze*11,(1-haze*haze)*.91);
    ice=Math.max(ice,12*snow+4*plane*(1-haze));
  }
  const veil=glow*unit((needle+.31*rift-.76)*2.1);
  d[i]=6+light*.53+ice;d[i+1]=13+light+ice+veil*19;d[i+2]=30+light*1.29+ice+veil*20;
}

function glacier(d,i,x,y,r,coarse,chip){
  const caustic=field(x/97,y/56,782);
  const lacuna=field((x+.6*y)/42,(y-.5*x)/24,772);
  const fold=field((x+28*coarse)/72,(y+15*caustic)/44,752);
  const crack=Math.max(0,1-Math.abs(fold-.48)*26)**2;
  const rim=unit((r-.62)*2.68);
  const light=(9*chip+14*coarse+18*caustic+13*lacuna+
    19*crack*(rim+.22)+17*rim-23*unit((r-.94)*22));
  const sheen=unit((lacuna+coarse*.5-.86)*3)*unit(1.65-r)*unit((cyclicBand(x,y,caustic)-.62)*6);
  d[i]=11+light*.82+sheen*15;d[i+1]=57+light*1.35+sheen*24;d[i+2]=88+light*1.27+sheen*26;
}

function cyclicBand(x,y,warp){
  return field((x+.25*y)/175,(y-.23*x+warp*19)/8,731);
}

// The garden warms the cracks in the shale. Near the snow line only
// the low, white tips survive. Everything sits beneath the paving layer.
function sedges(g,x,y,w,rng){
  ellipse(g,'#0a243684',x+2,y,w*.93,w*.28);
  for(let i=0;i<10;i++){
    const t=rng()*2-1;
    const h=w*(.42+rng()*.66)*(1-.42*Math.abs(t));
    const u=x+t*w*.51,v=y+rng()*3;
    const tip=[u+w*(t*.43+.19),v-h];
    polygon(g,'#143c45',[[u-2,v],[u+t-2,v-h*.6],tip,[u+1,v-h*.28],[u+1,v]]);
    const blade=[[u,v-1],[u+t,v-h*.56],tip];
    outline(g,blade,i%3?'#77b0a1':'#518a80',1,false);
    if(i%3===0)pixel(g,...tip,1.6,1.5,'#cdfce2');
  }
}

export function paintShelf(g,left,top,size){
  const bed=frostBed(left,top,size),profiles=iceCliffs();
  const image=g.createImageData(size,size),d=image.data;
  const packed=new Uint32Array(d.buffer,d.byteOffset,d.length/4);
  for(let u=0;u<size;u+=2){
    const x=left+u,walls=profiles[x/2]??[];
    const bands=horizon(x,top,size);
    let wallIndex=0;
    for(let v=0;v<size;v+=2){
      const y=top+v,row=v/2+1,k=row*bed.stride+u/2+1;
      const p=v*size+u,i=p*4;
      if(bed.margin[k]<0){
        gulf(d,i,x,y,bands);
        while(wallIndex<walls.length&&walls[wallIndex].base<=y)wallIndex++;
        const wall=walls[wallIndex];
        if(wall&&y>wall.lip&&y<wall.lip+wall.reach)cliffFace(d,i,x,y,wall);
      }else{
        const r=Math.abs(y-lakeY)<lake.ry+20?
          Math.sqrt(((x-lake.x)/lake.rx)**2+((y-lakeY)/lake.ry)**2):2;
        if(r<1.01)glacier(d,i,x,y,r,field((x+y*.48)/185,y/125,724),field(x/10,y/6,737));
        else paintBed(d,i,x,y,bed,k,row);
      }
      d[i+3]=255;
      // Copy the entire pixel at once, keeping the 2px brush at every zoom.
      packed[p+1]=packed[p+size]=packed[p+size+1]=packed[p];
    }
  }
  iceShelves(d,left,top,size,profiles);
  g.putImageData(image,0,0);
  // Scatter by world cells, including neighbouring cells that cast across a
  // tile boundary. Keep the arena free of rubble so combat cues stay legible.
  const step=83;
  for(let row=Math.floor((top-50)/step);row*step<=top+size+50;row++){
    const y0=unprojectY(left,row*step);
    if(Math.abs(y0-lake.y)<lake.ry+90)continue;
    const zone=groundPalette(y0);
    for(let col=Math.floor((left-73)/step);col*step<=left+size+73;col++){
      const rng=randomFrom(277581+17777*row+839*col);
      const x=step*(col+rng()),y=step*(row+rng());
      const depth=bankField(x,unprojectY(x,y));
      if(depth<23)continue;
      const near=depth<86;
      const px=x-left,py=y-top;
      if(zone.herb>.36&&rng()<zone.herb*.62){
        sedges(g,px,py,6+rng()*9,rng);
        if(rng()<.6)sedges(g,px+rng()*18-9,py+5,5+rng()*5,rng);
        if(rng()<.54)continue;
      }
      if(!near&&rng()<.43)continue;
      const scale=(near?1.38:.82)*(.61+.72*rng());
      const drift=field(x/146,y/85,616);
      for(let i=0;i<(near?7:4);i++){
        const u=px+31*(rng()-.5),v=py+17*(rng()-.5);
        const w=(2+rng()**2*5)*scale,h=w*(.42+rng()*.28);
        if(near&&bankField(left+u,unprojectY(left+u,top+v))<w+6)continue;
        const stone=[[u-w,v],[u-w*.6,v-h],[u+w*.32,v-h*1.25],[u+w,v-.5*h],[u+w*.84,v],[u,v+h*.4]];
        ellipse(g,'#091a304f',u+2,v+1,w+2,.67*h);
        const tint=zone.ore>.6?'#685f86':zone.herb>.5?'#416c6b':drift>.59?'#748ba4':'#435e77';
        polygon(g,tint,stone);
        const brow=[u-w*.25,v-.11*h];
        polygon(g,zone.powder>.7?'#cdf0ffad':'#b8e0f95a',[...stone.slice(1,4),brow]);
        polygon(g,'#091e3971',[stone[3],stone[4],stone[5],brow]);
        outline(g,stone.slice(0,3),'#def7ffaf',1,false);
        for(let j=0;j<4;j++)pixel(g,u-13+rng()*27,v+rng()*9,1+rng()*4,1,
          j%2?'#c9f0ff7c':'#09243591');
      }
      if(near||drift<.55)continue;
      for(let j=0;j<4;j++){
        const a=px+rng()*25-29,b=py+rng()*13+4;
        const flakes=[[a,b],[a+13,b-2],[a+19,b-1],[a+42,b-3]];
        outline(g,flakes,'#c4f0ff46',1.3,false);
      }
    }
  }
}
