import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {kunAtlas} from '../src/maps/bac-minh/boss-motion.js';
import {imageMagick,smoothEdge,writeSample} from './sprite-pixels.mjs';

const {width,height,columns,idle,perSkill}=kunAtlas;
const root=fileURLToPath(new URL('../assets/maps/bac-minh/',import.meta.url));
const source=imageMagick([root+'kun-ancestor.webp','-filter','Lanczos2Sharp','-resize',`${width}x${height}!`,
  '-depth','8','rgba:-']);
const tau=Math.PI*2;
const roll=(value,min,max)=>smoothEdge((value-min)/(max-min));

function render(phase,tailPulse,finPulse,jawPulse,bodyPulse) {
  const output=Buffer.alloc(width*height*4);
  const columns=Array.from({length:width},(_,x)=>{
    const u=x/(width-1);
    return {
      u,
      body:roll(u,.22,.64),tail:roll(u,.61,.94),
      far:roll(u,.52,.79),near:roll(u,.31,.82),
      whisker:1-roll(u,.20,.29),jaw:1-roll(u,.18,.32),
      wave:Math.sin(phase-u*4),
      swish:Math.sin(phase-u*6.7+.65),
      outer:Math.sin(phase-u*7.5-1.4),
      inner:Math.sin(phase-u*6.3+.21)
    };
  });
  for(let y=0;y<height;y++) {
    const v=y/(height-1);
    const bodyY=1-roll(v,.56,.78), tailY=1-roll(v,.47,.56);
    const farY=roll(v,.52,.64)*(1-roll(v,.70,.76)), nearY=roll(v,.59,.83);
    const whiskerY=roll(v,.44,.68), jawY=roll(v,.38,.58)*(1-roll(v,.59,.66));
    for(let x=0;x<width;x++) {
      const col=columns[x];
      const tail=col.tail*tailY, near=col.near*nearY, whisker=col.whisker*whiskerY;
      const ruffle=whisker?Math.sin(phase-v*9+col.u*3):0;
      const dX=tail*col.swish*.008+near*col.inner*.009-whisker*(ruffle*.012+jawPulse*.019);
      const dY=col.body*bodyY*(col.wave*.014+bodyPulse*.016)+tail*(col.swish*.032+tailPulse*.066)
        +col.far*farY*(col.outer*.029+finPulse*.033)+near*(col.inner*.036+finPulse*.044)
        +whisker*ruffle*.007+col.jaw*jawY*jawPulse*.018;
      writeSample(source,width,height,x+dX*width,y-dY*height,output,(y*width+x)*4);
    }
  }
  return output;
}

function skill(kind,i) {
  const phase=i*.67;
  const pulse=[0,.30,.52,1,.68,.16][i];
  if (kind==='tail') return render(phase,pulse*(i>3?-.65:1),-pulse*.38,0,0);
  if (kind==='surge') return render(phase,0,pulse*.30,pulse,0);
  if (kind==='breach') return render(phase,0,pulse*.71,0,pulse);
  return render(phase,pulse*.33,-pulse,0,0);
}

function atlas(name,count,getFrame) {
  const w=width*columns,h=height*Math.ceil(count/columns);
  const pixels=Buffer.alloc(w*h*4);
  for(let frame=0;frame<count;frame++) {
    const data=getFrame(frame);
    const x=frame%columns*width,y=Math.floor(frame/columns)*height;
    for(let row=0;row<height;row++) {
      data.copy(pixels,((y+row)*w+x)*4,row*width*4,(row+1)*width*4);
    }
  }
  execFileSync('convert',['-size',`${w}x${h}`,'-depth','8','rgba:-',
    '-define','webp:alpha-quality=100','-define','webp:method=5','-quality','90',root+name],{input:pixels});
}

const group=process.argv[2];
if (group==='rest') atlas('kun-ancestor-rest.webp',idle,i=>render(tau*i/idle,0,0,0,0));
if (group==='front') atlas('kun-ancestor-front.webp',perSkill*2,i=>skill(i<perSkill?'tail':'surge',i%perSkill));
if (group==='rear') atlas('kun-ancestor-rear.webp',perSkill*2,i=>skill(i<perSkill?'breach':'tide',i%perSkill));
