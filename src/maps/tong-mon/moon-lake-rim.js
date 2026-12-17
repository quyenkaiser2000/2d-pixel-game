import {pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,outline} from './inlay-art.js';
import {moonLake,moonPitch as pitch} from './moon-layout.js';

export const moonWaterDepth=4.4;
const lip=6.5,width=12.8;
const ink='#15263f',gilt='#ecc782',pearl='#e2f3ee';
const line=(g,points,c,w=1)=>outline(g,points,c,w,false);

// Offset the coping in the ground plane, then project its top, foot and
// water contact separately. A vertical face is only visible on one bank.
const rim=moonLake.map(([x,y],i)=>{
  const [a,b]=moonLake.at(i-1),[u,v]=moonLake[(i+1)%moonLake.length];
  const dx=u-a,dy=(v-b)/pitch,length=Math.hypot(dx,dy);
  const nx=-dy/length,ny=dx/length;
  // Ease the far reveal down towards the tangents. This keeps the water
  // mask single-valued around the two narrow bends on the western shore.
  const reveal=(lip+moonWaterDepth)*Math.max(0,Math.min(1,ny/.82));
  return {x,y,nx,ny,reveal};
});

function edge(i,r,drop=0) {
  const {x,y,nx,ny}=rim[i%rim.length];
  return [x+nx*r,y+ny*r*pitch-lip+drop];
}
const ring=r=>rim.map((_,i)=>edge(i,r));
export const moonWaterline=rim.map(({reveal},i)=>edge(i,width+.28,reveal));

// One voussoir follows a complete bend or straight of the source outline.
const course=(i,r)=>Array.from({length:7},(_,j)=>edge(i+j,r));
const strip=(g,i,a,b,c)=>polygon(g,c,[...course(i,a),...course(i,b).reverse()]);

export function drawLakeFoundation(g) {
  g.save();
  g.lineJoin='round';
  outline(g,moonLake,'#07173343',8);
  outline(g,moonLake,'#0c192f9c',3.2);
  polygon(g,ink,moonLake);
  polygon(g,ink,ring(0));
  g.restore();
}

function wall(g,i,inside,shade) {
  const r=inside?width:0;
  const at=(j,t)=>edge(i+j,r,t*(inside?rim[(i+j)%rim.length].reveal:lip));
  const row=t=>Array.from({length:7},(_,j)=>at(j,t));
  const face=(a,b,c)=>polygon(g,c,[...row(a),...row(b).reverse()]);
  const {nx,ny}=rim[i+3];
  const lit=inside?nx<0:nx>0;
  const stone=inside?(lit?'#446789':'#334966'):(lit?'#627e9b':'#455b7d');
  face(0,1,ink);
  face(.18,.86,stone);
  face(.18,.42,'#0e203a85');
  face(.42,.86,shade);
  if(inside) {
    face(.65,1,'#0d354aa6');
    line(g,row(.92),'#68bfc9b8',1.15);
    line(g,row(1),'#9bf5efaf',.68);
  } else {
    line(g,row(.79),'#98b0bddb',.93);
  }
  if(Math.abs(ny)<.26) return;
  line(g,row(.24),lit?'#9aafbc':'#61839b',.8);
  line(g,[at(0,0),at(0,1)],'#10213dd9',1.12);
  const [x,y]=at(0,.4),[u,v]=at(0,.84);
  line(g,[[x+.8,y],[u+.8,v]],'#cce6eb80',.7);
}

// The stone bed and the gold wire follow the bend, while the small
// moonstone settings are mounted in the local tangent plane.
function cap(g,i,rand) {
  const {nx,ny}=rim[i+3];
  const [x,y]=edge(i+3,0),[u,v]=edge(i+3,width);
  const tone=g.createLinearGradient(x,y,u,v);
  const stones=['#839cb0','#93aabb','#758fac','#9baebb','#889fb5'];
  tone.addColorStop(0,'#b3c9d2');
  tone.addColorStop(.45,stones[Math.floor(rand()*stones.length)]);
  tone.addColorStop(1,'#647c98');
  strip(g,i,0,width,tone);
  strip(g,i,0,1.55,nx+ny>0?'#d4e4e4':'#758aa1');
  strip(g,i,width-1.7,width,nx+ny>0?'#4b6681':'#c8dce2');
  strip(g,i,2.5,4.85,'#324566');
  line(g,course(i,3.65),gilt,.8);
  line(g,course(i,10.65),'#ddf5f5b0',.8);
  for(let j=0;j<6;j++) {
    const [px,py]=edge(i+1+Math.floor(rand()*5),5+rand()*5);
    pixel(g,px,py,1+rand()*1.7,1,rand()<.5?'#1d405345':'#f0fff251');
  }
  // One continuous keyed seam from the outer bevel to the inner face.
  line(g,[edge(i,0),edge(i,width)],'#283a55',1.1);
  const [a,b]=edge(i,1),[c,d]=edge(i,width-1);
  line(g,[[a+ny,b-nx*pitch],[c+ny,d-nx*pitch]],'#dae6e5b0',.84);
  if(i%18!==0) return;
  g.save();
  g.translate(...edge(i+3,width*.53));
  g.transform(ny,-nx*pitch,nx,ny*pitch,0,0);
  for(const s of [-1,1]) {
    line(g,[[s*2,2.4],[s*5,2.4],[s*7,0],[s*6,-1.2]],ink,1.65);
    line(g,[[s*2,2.2],[s*5,2.2],[s*7,0]],gilt,.86);
  }
  diamond(g,0,0,5.3,5,ink);
  diamond(g,0,0,4.25,3.96,gilt);
  diamond(g,0,0,3.1,2.9,'#22547c');
  diamond(g,0,0,1.72,1.8,'#86eafa');
  diamond(g,-.4,-.4,.92,.95,pearl);
  g.restore();
}

export function drawLakeRim(g) {
  const rand=randomFrom(73428);
  g.save();
  g.lineJoin='round';
  for(let i=0;i<rim.length;i+=6) {
    const shade=rand()>.5?'#aecfd520':'#14294435';
    if(rim[i+3].ny<0) wall(g,i,false,shade);
    if(rim.slice(i,i+6).some(p=>p.reveal>0)) wall(g,i,true,shade);
  }
  for(let i=0;i<rim.length;i+=6) cap(g,i,rand);
  outline(g,ring(0),ink,1.5);
  outline(g,ring(1.24),pearl,.76);
  outline(g,ring(width),ink,1.33);
  g.restore();
}
