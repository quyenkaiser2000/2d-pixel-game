import {directions} from '../characters/directions.js';

export const lotusStyles=[
  {name:'Bích Liên',light:'#8affda',dark:'#116856'},
  {name:'Lam Vũ',light:'#95eaff',dark:'#194c9b'},
  {name:'Tử Liên Trận',light:'#edbaff',dark:'#6536ad'},
  {name:'Hồng Liên',light:'#ffbfde',dark:'#bb285e'},
  {name:'Kim Liên Song Trận',light:'#fff398',dark:'#b27013'}
];
let flower,base;
const tau=Math.PI*2;
// Rasterize in half units. Rotate in the ground plane before foreshortening.
// Eight identical sectors repeat every 4 seconds at 12 fps.
const seals=new Map();
function seal(style,frame) {
  const key=style.name+frame;
  if(seals.has(key)) return seals.get(key);
  const sheet=document.createElement('canvas');
  sheet.width=176; sheet.height=80;
  const g=sheet.getContext('2d');
  const point=(angle,r,c,size=1)=>{
    g.fillStyle=c;
    g.fillRect(Math.round(88+r*Math.cos(angle)),Math.round(40+.45*r*Math.sin(angle)),size,size);
  };
  for(let i=0;i<8;i++) {
    const a=(i+frame/48)*tau/8;
    for(let j=-36;j<=36;j++) {
      const t=j/96;
      point(a+t,76,style.dark,2);
      point(a+t,76,style.light);
      point(a+t,53+17*(1-Math.abs(t)*2.65),'#ffe599');
      if(Math.abs(j)>9) point(a+t,82,'#ffdc8d');
    }
    for(let k=-6;k<=6;k++) {
      for(const s of [-1,1]) point(a+k/80,77+s*(6-Math.abs(k)),'#fff1ad',2);
    }
    point(a,77,'#ffffff',3);
  }
  seals.set(key,sheet);
  return sheet;
}

function petal(ctx,x,y,style) {
  x=Math.round(x); y=Math.round(y);
  ctx.fillStyle=style.dark;
  ctx.fillRect(x-1,y,3,2);
  ctx.fillStyle=style.light;
  ctx.fillRect(x-1,y,2,1);
  ctx.fillRect(x,y-1,2,1);
  ctx.fillStyle='#fffce1';
  ctx.fillRect(x+1,y-1,1,1);
}

export function drawLotusFlight(ctx,direction,time,level,moving) {
  if(!flower) {
    base=new Image();
    base.src=new URL('../../assets/effects/lotus-base.png',import.meta.url).href;
    flower=new Image();
    flower.src=new URL('../../assets/effects/lotus-flight.png?v=2',import.meta.url).href;
  }
  const style=lotusStyles[level-1];
  if(!flower.naturalWidth || !base.naturalWidth || !style) return;
  const tick=Math.floor(time*12);
  const frame=tick%48;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.save();
  ctx.translate(0,1);
  ctx.scale(1.38,1.22);
  ctx.globalAlpha*=.84;
  ctx.drawImage(seal(style,frame),-44,-2,88,40);
  if(level>=3) ctx.drawImage(seal(style,(48-frame)%48),-35,3,70,32);
  ctx.restore();
  if(moving) {
    const {x,y}=directions[direction]??directions[2];
    for(let i=0;i<8+level;i++) {
      const p=(time*.85+i/(8+level))%1;
      const d=16+p*51, drift=Math.sin(i*3.5+p*5)*16;
      ctx.save();
      ctx.globalAlpha*=1-p;
      petal(ctx,-x*d-y*drift,8+.62*(-y*d+x*drift),style);
      ctx.restore();
    }
  }
  // The painted base completes a full turn in 32 seconds. Only the
  // eightfold seal repeats every 4 seconds; the seat stays stationary.
  ctx.save();
  ctx.translate(0,5);
  ctx.scale(1,.46);
  ctx.rotate((tick%384)*tau/384);
  ctx.drawImage(base,0,(level-1)*160,160,160,-53,-53,106,106);
  ctx.restore();
  drawSeat(ctx,level);
  for(let i=0;i<4+2*level;i++) {
    const a=tau*i/(4+2*level)+time*(level===5?-.34:.4);
    const x=Math.round(Math.cos(a)*51),y=Math.round(Math.sin(a)*18-2);
    if(level>=2 && i%2) petal(ctx,x,y,style);
    else {
      ctx.fillStyle=style.light;
      ctx.fillRect(x-1,y,3,1);
      ctx.fillStyle='#fffbd8';
      ctx.fillRect(x,y-1,1,3);
    }
  }
  if(level>=4) for(let i=0;i<12;i++) {
    const p=(time*.48+i/12)%1;
    const x=(i%2?1:-1)*(39+Math.cos(i*15+5*p)*7);
    ctx.save();
    ctx.globalAlpha*=Math.sin(p*Math.PI);
    petal(ctx,x,9-38*p,style);
    ctx.restore();
  }
  ctx.restore();
}

// The cushion and its front lip share the same pixel grid.
function drawSeat(ctx,level) {
  ctx.drawImage(flower,0,(level-1)*92,240,92,-48,-27,96,36.8);
}

export function drawLotusFront(ctx,level) {
  if (!flower?.naturalWidth || !base?.naturalWidth) return;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  // Reveal only the painted tip in front of the rider's lap.
  ctx.beginPath();
  ctx.moveTo(-7,-.4);
  ctx.lineTo(-1.4,-4);
  ctx.lineTo(0,-5.4);
  ctx.lineTo(1.4,-4);
  ctx.lineTo(7,-.4);
  ctx.closePath();
  ctx.clip();
  drawSeat(ctx,level);
  ctx.restore();
}
