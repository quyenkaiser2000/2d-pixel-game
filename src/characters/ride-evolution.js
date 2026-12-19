import {directions} from './directions.js';

// Per-species shadow, midtone, highlight and accent ramps. Keep the original
// shading of each pose and resolve costume layers separately, after the body.
const ramps={
  tiger:[
    ['10182f','253965','7794be','d3eeff','ffffff','6ee9ff'],
    ['160d25','421330','9f1840','ec4432','ffda89','ff6744']],
  deer:[
    ['102d31','206052','53ad70','c5ed97','fffcd6','ffca5a'],
    ['160e36','432667','8468c2','ccbcff','f8fcff','a1faff']],
  crane:[
    ['321838','7d3547','d58456','ffe1ac','fffef3','ffe592'],
    ['0b213c','164c7a','1ba9bb','89efe3','efffff','7bf5ff']],
  kun:[
    ['0c193b','154878','0f94b8','50e0e7','e9ffff','ffd985'],
    ['140e30','271944','553694','9872dc','eae0ff','89eaff']]
};
export function rideStyle(kind,path) {
  return path===1 || path===2 ? ramps[kind]?.[path-1] : undefined;
}
const lookup=new Map();
function gradient(colors) {
  if (lookup.has(colors)) return lookup.get(colors);
  const rgb=colors.map(hex=>hex.match(/../g).map(x=>parseInt(x,16)));
  const table=Array.from({length:256},(_,i)=>{
    const t=i*4/255, k=Math.min(3,Math.floor(t));
    return rgb[k].map((c,j)=>c+(rgb[k+1][j]-c)*(t-k));
  });
  lookup.set(colors,table);
  return table;
}

// Cache only visible crops, never duplicate entire 20–40 MB atlases.
const frames=new Map(),ids=new WeakMap();
let serial=0,pixels=0;
export function bodyFrame(ctx,colors,image,sx,sy,sw,sh,x,y,w,h) {
  if (!colors || typeof document==='undefined') {
    ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);
    return;
  }
  if (!ids.has(image)) ids.set(image,++serial);
  const key=[ids.get(image),sx,sy,sw,sh,colors[0]].join('/');
  let tile=frames.get(key);
  if (tile) frames.delete(key);
  else {
    tile=document.createElement('canvas');
    const scale=Math.min(1,480/Math.max(sw,sh));
    tile.width=Math.max(1,Math.round(sw*scale));
    tile.height=Math.max(1,Math.round(sh*scale));
    const c=tile.getContext('2d',{willReadFrequently:true});
    c.imageSmoothingQuality='high';
    c.drawImage(image,sx,sy,sw,sh,0,0,tile.width,tile.height);
    const bitmap=c.getImageData(0,0,tile.width,tile.height);
    const b=bitmap.data,table=gradient(colors);
    for(let i=0;i<b.length;i+=4) {
      if (!b[i+3]) continue;
      const r=b[i],g=b[i+1],blue=b[i+2];
      const rgb=table[(r*77+g*150+blue*29)>>8];
      // Preserve small areas of warm trim on green, violet and blue coats.
      const keep=r>g+15 && g>blue+45 && colors!==ramps.tiger[1] ? .55 : .12;
      b[i]=r*keep+rgb[0]*(1-keep);
      b[i+1]=g*keep+rgb[1]*(1-keep);
      b[i+2]=blue*keep+rgb[2]*(1-keep);
    }
    c.putImageData(bitmap,0,0);
    pixels+=tile.width*tile.height;
    while(pixels>8_000_000 && frames.size) {
      const first=frames.keys().next().value,old=frames.get(first);
      pixels-=old.width*old.height;
      frames.delete(first);
    }
  }
  frames.set(key,tile);
  ctx.drawImage(tile,x,y,w,h);
}

const tau=Math.PI*2;
const styles={
  tiger:['storm','fire'],deer:['leaf','moon'],crane:['feather','wind'],kun:['fin','tide']
};
// Local longitudinal and transverse axes rotate with the eight facing directions.
// y is compressed on the ground plane, while the height of the ornaments is not.
export function rideMotion(ctx,actor,kind,time,reduced,seat,phase=0) {
  const path=actor.ridePath;
  const colors=rideStyle(kind,path);
  if (!colors) return;
  const style=styles[kind][path-1];
  const dir=directions[actor.direction]??directions[2];
  const moving=actor.stride>0;
  const t=reduced?0:time;
  const beat=(reduced?0:phase)*tau;
  const lift=moving?Math.sin(beat):Math.sin(t*2.8);
  // Fan the far feathers away from the rider's head in diagonal views.
  // In axial views both sets of fins still pivot symmetrically.
  const point=(back,side,height)=>{
    const x=-dir.x*back-dir.y*side;
    const far=-dir.y*back+dir.x*side;
    const sweep=far<0 && dir.x && dir.y ? Math.min(back*.46,-far*.4) : 0;
    return [x-dir.x*sweep,seat+far*.43-height+sweep*.33];
  };
  const hue='#'+colors[5],base='#'+colors[2],light='#'+colors[4];
  ctx.save();
  const opacity=ctx.globalAlpha;
  ctx.globalAlpha=opacity*.88;
  ctx.lineCap='round';
  function line(points,color,width) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function blade(a,b,c,width) {
    const dx=c[0]-a[0],dy=c[1]-a[1],len=Math.hypot(dx,dy)||1;
    ctx.beginPath();ctx.moveTo(...a);
    ctx.quadraticCurveTo(b[0]-dy*width/len,b[1]+dx*width/len,...c);
    ctx.quadraticCurveTo(b[0]+dy*width/len,b[1]-dx*width/len,...a);
    ctx.fillStyle=base;ctx.fill();
    ctx.strokeStyle=hue;ctx.lineWidth=.9;ctx.stroke();
    line([a,b,c],light,.6);
  }
  for(const sign of [-1,1]) {
    const origin=point(16,sign*9,-5);
    if (style==='fin' || style==='feather') {
      const fin=style==='fin';
      const count=fin?5:4;
      for(let j=0;j<count;j++) {
        const spread=(fin?68:47)-j*6;
        const rise=(fin?3:1)+(moving?9:4)*lift-j*3;
        const sweep=fin?65:45;
        blade(origin,point(sweep*.7+j*6,sign*spread*.62,rise+6),
          point(sweep+j*10,sign*spread,rise),fin?7:4);
      }
    } else if (style==='wind' || style==='tide') {
      for(let j=0;j<3;j++) {
        const ribbon=[];
        for(let i=0;i<=16;i++){
          const u=i/16, wave=Math.sin(8*u-t*(moving?7:3)+j);
          ribbon.push(point(12+u*(moving?88:59),sign*(10+u*(21+j*9)+wave*4),wave*u*10+6-j*6));
        }
        line(ribbon,base,3-j*.5);
        line(ribbon,j===1?light:hue,1);
      }
    } else if (style==='storm') {
      const bolt=[point(15,sign*9,-13)];
      for(let i=1;i<=8;i++) bolt.push(point(10+i*8,sign*(12+4*i+Math.sin(i*7.2+Math.floor(t*9))*6),
        i-12+Math.sin(i*13.7+Math.floor(t*9))*6));
      ctx.globalAlpha=opacity*(.8+.16*Math.sin(11*t));
      line(bolt,hue,2.7);line(bolt,light,1);
    } else if (style==='fire') {
      for(let i=0;i<10;i++) {
        const u=(t*(moving?1.8:.8)+i*.38197)%1;
        const s=sign*(15+(i%4)*8);
        blade(point(12+55*u,s,-22+12*u),point(23+55*u,s+7,-15+12*u),
          point(34+60*u,s,3+12*u+Math.sin(i+t*7)*6),7*(1-u));
      }
    } else if (style==='leaf') {
      for(let i=0;i<7;i++) {
        const angle=t*1.9+i*tau/7;
        const side=sign*(32+14*Math.cos(angle));
        const h=-3+18*Math.sin(angle);
        blade(point(32,side,h),point(36,side+4,h+5),point(42,side,h+8),4);
      }
    } else {
      const [x,y]=point(42,sign*47,2+3*Math.cos(t*2));
      ctx.beginPath();
      ctx.arc(x,y,9,.62*Math.PI,1.94*Math.PI);
      ctx.quadraticCurveTo(x-9,y-3,x+9*Math.cos(.62*Math.PI),y+9*Math.sin(.62*Math.PI));
      ctx.fillStyle=hue;ctx.fill();
    }
  }
  ctx.restore();
  // Shift the whole seated assembly. Contact frames on land must stay grounded.
  if (!reduced) {
    if (kind==='kun') ctx.translate(0,lift*(path===1?3:1.65));
    if (kind==='crane' && moving) ctx.translate(0,lift*(path===1?2:1));
  }
  return colors;
}
