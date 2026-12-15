import {canvas,clamp,pixel,randomFrom} from '../engine/pixels.js';
import {createFlameStamp} from './flame-stamp.js';

// Liên Tâm Hỏa. All coordinates are relative to the centre of the bowl.
// The closed cycle uses integer harmonics, including the travelling crests.
const tau=2*Math.PI,rate=30,frames=120;
const width=80,height=100,base=94;
export const lotusFireRise=base;
export const lotusTones={
  vermilion:['#a3173c','#df283b','#ff4925','#ff812c','#ffbd43','#fff085','#fff9cb','#fffefa'],
  gold:['#b84e27','#ef6522','#ff9420','#ffbc3d','#ffdf68','#fff6af','#fffbd8','#ffffff'],
  jade:['#15497a','#146689','#009a9f','#26d7c4','#70f7da','#c0ffed','#fff8c3','#fffff1']
};

const cycle=Array.from({length:frames},(_,index)=>{
  const angle=index*tau/frames;
  const pulse=.84+.072*Math.sin(angle*3)+.054*Math.sin(angle*7+.3)+.034*Math.cos(angle*13);
  return {index,angle,pulse};
});

export function flameFrame(time,offset=0,reduced=false) {
  const index=reduced?0:Math.floor(time*rate+offset+1e-7)%frames;
  return cycle[index];
}

function glow(color) {
  const image=canvas(64,64),g=image.getContext('2d');
  const light=g.createRadialGradient(32,32,0,32,32,32);
  light.addColorStop(0,color);
  light.addColorStop(.24,color+'a0');
  light.addColorStop(.60,color+'31');
  light.addColorStop(1,color+'00');
  g.fillStyle=light;
  g.fillRect(0,0,64,64);
  return image;
}

function pool(g,image,x,y,rx,ry,alpha) {
  g.globalAlpha=alpha;
  g.drawImage(image,x-rx,y-ry,rx*2,ry*2);
}

// Each petal is a tongue of fire. Its width and the arrival of its tip lag
// the root, so the motion travels up instead of bending the entire silhouette.
const tipAt=a=>39+3.4*Math.sin(3*a)+2.8*Math.sin(7*a+.5)+1.8*Math.sin(11*a);
const bendAt=(a,z)=>z*(4.7*Math.sin(3*a-5*z)+2.9*Math.sin(5*a-8*z)+1.7*Math.sin(8*a-13*z));

let petals;
function crown(g,p,{angle:a,pulse}) {
  petals??=createFlameStamp(width,height,width/2,base);
  const tip=tipAt(a);
  const heart=12+1.3*Math.sin(2*a);
  const span=(x,y,r,ink)=>{
    const left=Math.round(x-r);
    petals.span(left,-y,Math.max(1,Math.round(x+r)-left),p[ink]);
  };
  for(let y=0;y<tip;y++) {
    const z=y/tip,flow=6*a-y*.42;
    const x=bendAt(a,z);
    const width=(8.6+3.3*Math.sin(z*4.9)+1.2*Math.sin(flow)+.65*Math.sin(flow*2+y*.2))*(1-z)**.72;
    span(x,y,width+.65,1);
    span(x,y,width,2);
    span(x+.5*Math.sin(flow),y,width*.72,3);
    if(z<.90) span(x+.6*Math.cos(flow),y,width*.52,4);
    if(z<.78) span(x,y,width*.30,5);
    if(z<.71 && Math.sin(flow+.3)>-.5) span(x-width*.45,y,.67,6);
  }

  // Two unfurling outer petals, with small openings between the tips.
  for(const side of [-1,1]) {
    const phase=side*1.46;
    const peak=23+5*Math.sin(a*4+phase)+2.7*Math.sin(a*9+phase);
    for(let y=0;y<peak;y++) {
      const z=y/peak,flow=a*5-z*6+phase;
      const x=side*(6.3+z*9+2.4*Math.sin(z*4.4)+z*2.7*Math.sin(flow))+.5*bendAt(a,y/tip);
      const r=(5.8+.9*Math.cos(flow*2))*(1-z)**1.36;
      span(x,y,r+.42,1);
      span(x,y,r,3);
      if(z<.83) span(x+side*r*.27,y,r*.52,4);
      if(z<.64) span(x+side*r*.28,y,r*.28,5);
      if(z<.48 && Math.sin(flow)>.06) span(x+side*r*.42,y,.63,6);
    }
  }

  // An almond-shaped pocket protects a small white-gold floating seed.
  for(let y=1;y<=23;y++) {
    const z=(y-heart)/10;
    if(Math.abs(z)>=1) continue;
    const x=bendAt(a,y/tip)*.52, r=(1-Math.abs(z)**1.42)*5.3;
    span(x,y,r+1,5);
    span(x,y,r,1);
    span(x,y,r*.76,0);
    if(Math.abs(z)<.69) {
      const core=(1-Math.abs(z)/.69)*(3.25+pulse*.5);
      span(x,y,core,4);
      span(x,y,core*.81,7);
    }
  }
  petals.draw(g);
  for(let i=-12;i<=12;i++) {
    const y=Math.round(Math.cos(i*.12)*2);
    const fleck=Math.sin(7*a+i*3)+Math.sin(3*a+i*.8);
    pixel(g,i,y-2,1,3,p[fleck>.67?5:3]);
    pixel(g,i,y,1,1,p[fleck<0?2:4]);
    if(fleck>.32) pixel(g,i,y-2,1,1,p[6]);
  }
}

const random=randomFrom(20611);
const sparks=Array.from({length:42},(_,i)=>{
  const burst=i<18;
  return {burst,phase:burst?Math.floor(i/9)*.5+random()*.046:random(),
    dx:(i%2?1:-1)*(burst?11+random()*20:3+random()*16),
    rise:30+random()*48,sway:tau*random(),speed:burst?1:i%3===0?3:2};
});

function plume(g,art,{angle:a}) {
  const {colors:p,halo,glint}=art;
  for(let i=0;i<8;i++) {
    const life=(a/tau*2+i/8)%1;
    const x=6*Math.sin(a*2-life*7)+life*(5+6*Math.sin(a*3-life*8));
    const size=6+life*14;
    pool(g,halo,x,-29-life*48,size,size*1.5,.20*Math.sin(life*Math.PI)**2);
  }
  // A tip torn off by the updraft keeps its original launch position.
  for(let i=0;i<5;i++) {
    const u=(a/tau*2+i*.2)%1;
    if(u>.34) continue;
    const progress=u/.34,launch=a-u*Math.PI;
    const x=bendAt(launch,1)+Math.sin(progress*4+i)*progress*5;
    const y=-tipAt(launch)-20*progress;
    const size=Math.sin(progress*Math.PI);
    pool(g,glint,x,y,5,8,size*.38);
    g.globalAlpha=size*.93;
    pixel(g,x,y-2*size,1+size,4*size,p[4]);
    pixel(g,x+.7,y-size,1,2*size,p[6]);
  }
  for(const {burst,phase,dx,rise,sway,speed} of sparks) {
    const life=(a/tau*speed+phase)%1;
    if(burst && life>.32) continue;
    const u=burst?life/.32:life;
    const lift=u*(1.68-.68*u);
    const x=dx*(.22+.78*(burst?1-(1-u)**4:lift))+Math.sin(sway+u*6)*u*5;
    const y=-4-rise*lift;
    const power=Math.min(1,u*8)*(1-u*u);
    const size=burst?5:3;
    pool(g,glint,x,y,size,size,power*.67);
    g.globalAlpha=power;
    pixel(g,x,y,1,burst && u<.35?3:1,p[u<.55?7:4]);
    if(sway>4.8 && u>.29 && u<.7) {
      g.globalAlpha=power*Math.sin((u-.29)/.41*Math.PI);
      pixel(g,x,y-2,1,5,p[5]);
      pixel(g,x-1,y,3,1,p[6]);
      pixel(g,x,y,1,1,p[7]);
    }
  }
  g.globalAlpha=1;
}

const cache=new Map();
function artwork(colors) {
  if(!cache.has(colors)) {
    cache.set(colors,{colors,halo:glow(colors[2]),glint:glow(colors[4]),
      cells:new Array(frames)});
  }
  return cache.get(colors);
}

// Each cell is generated once on first use, shared by every lamp of this
// colour, then sampled at the map's pixel scale without external textures.
export function drawLotusFire(g,colors,frame,x,y,scale) {
  const art=artwork(colors),{index}=frame;
  // Keep completed frames immutable. A second brazier can request a new
  // phase while the previous draw is still queued by the browser.
  let cell=art.cells[index];
  if(!cell) {
    cell=art.cells[index]=canvas(width,height);
    const c=cell.getContext('2d');
    c.translate(width/2,base);
    plume(c,art,frame);
    crown(c,colors,frame);
  }
  g.drawImage(cell,x-width*.5*scale,y-base*scale,width*scale,height*scale);
}

// Add light after the front lip has occluded the base. The ground and
// the metal use the same pulse as the seed, on different depth planes.
export function drawLotusLight(g,colors,{pulse},x,y,scale,strength) {
  const {halo,glint}=artwork(colors);
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  g.imageSmoothingEnabled=true;
  g.globalCompositeOperation='lighter';
  const power=pulse*strength*g.globalAlpha;
  pool(g,halo,0,-16,48,56,power*.40);
  pool(g,glint,0,-9,25,24,power*.23);
  pool(g,glint,0,0,22,5,power*.46);
  g.restore();
}

export function drawLotusFloor(g,colors,{pulse},x,y,scale) {
  g.save();
  g.imageSmoothingEnabled=true;
  g.globalCompositeOperation='lighter';
  pool(g,artwork(colors).glint,x,y,54*scale,13*scale,g.globalAlpha*pulse*.38);
  g.restore();
}
