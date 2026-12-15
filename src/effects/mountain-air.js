import {canvas,pixel,randomFrom} from '../engine/pixels.js';
import {createCloudLight,createSoftLayer,vaporNoise} from './cloud-light.js';

const tau=Math.PI*2;
const colors={
  dawn:'#ffda8e',jade:'#74fbe0',ice:'#9fdbff',lilac:'#dfabff',peach:'#ff9b89',leaf:'#d9f18c'
};

// Gusts travel from the northwest. Near neighbours bend in sequence.
export function breezeAt(x,y,time) {
  const phase=time-x*.012-y*.004;
  const gust=.5+.5*Math.sin(phase*.73);
  return gust*(.46+.42*Math.sin(phase*1.82)+.12*Math.cos(time*3.1+x*.051));
}

function visible(b,x,y,rx,ry) {
  return x+rx>b.x && y+ry>b.y && x-rx<b.x+b.width && y-ry<b.y+b.height;
}

function radial(color) {
  const image=canvas(80,80),g=image.getContext('2d');
  const light=g.createRadialGradient(40,40,0,40,40,40);
  light.addColorStop(0,color);
  light.addColorStop(.27,color+'ad');
  light.addColorStop(.62,color+'39');
  light.addColorStop(1,color+'00');
  g.fillStyle=light;
  g.fillRect(0,0,80,80);
  return image;
}

function paintShaft(tint) {
  const image=canvas(144,140),g=image.getContext('2d');
  const tex=g.createImageData(image.width,image.height);
  const color=parseInt(colors[tint].slice(1),16);
  const split=(color%7-3)*.034;
  // Light scattered by the air between irregular gaps in the canopy. The
  // gaps diverge towards the receiving surface but keep a common direction.
  for(let y=0;y<image.height;y++) {
    const t=(y+.5)/image.height;
    const length=Math.min(1,t*4)**2*(1-t**3)**1.6;
    for(let x=0;x<image.width;x++) {
      const u=((x+.5)/image.width-.5)/(.34+.16*t);
      const edge=Math.max(0,1-u*u);
      const gap=(at,span)=>Math.exp(-(((u-at)/span)**2));
      const light=.18+.53*gap(-.39+split,.125)+.72*gap(-.16+split,.05)+.61*gap(.035,.14)
        +.35*gap(.23-split,.034)+.38*gap(.46,.092);
      const k=(y*image.width+x)*4;
      tex.data[k]=110+(color>>16)*.57;
      tex.data[k+1]=110+((color>>8)&255)*.57;
      tex.data[k+2]=110+(color&255)*.57;
      tex.data[k+3]=145*light*length*edge;
    }
  }
  g.putImageData(tex,0,0);
  return image;
}

function paintMist(index) {
  const image=canvas(216,62),g=image.getContext('2d');
  const tex=g.createImageData(image.width,image.height);
  const noise=vaporNoise(675+index*81);
  for(let x=0;x<image.width;x++) {
    const u=(x+.5)/image.width;
    const curl=Math.sin(u*8+index*2)*.081+(noise(u*.65,.3)-.5)*.45;
    const span=Math.sin(u*Math.PI)**1.45;
    for(let y=0;y<image.height;y++) {
      const v=(y+.5)/image.height;
      const billow=noise(u,v*.43);
      const d=(v-.5-curl+(billow-.5)*.33)/(.08+.21*billow);
      const mass=Math.exp(-d*d*1.29);
      const strand=Math.exp(-((d*.8-.76+Math.sin(14*u+index)*.54)**2)*12);
      const edge=Math.min(1,v*7,(1-v)*7);
      const k=(y*image.width+x)*4;
      tex.data[k]=[176,155,202][index]+billow*32;
      tex.data[k+1]=[209,229,194][index]+billow*28;
      tex.data[k+2]=[245,221,244][index];
      tex.data[k+3]=(mass*(50+155*billow)+strand*60)*span*edge;
    }
  }
  g.putImageData(tex,0,0);
  return image;
}

function newWisp(random) {
  const a=random()*tau,r=Math.sqrt(random());
  return {dx:Math.cos(a)*r,dy:Math.sin(a)*r,phase:random(),speed:.09+random()*.13,
    drift:random()*34+10,rise:random()*33+14,size:random()};
}

function drawWisps(g,b,sky,group) {
  const {x,y,rx,ry,tint,points,glow}=group;
  if(!visible(b,x,y,rx+45,ry+60)) return;
  for(const {dx,dy,phase,speed,drift,rise,size} of points) {
    const life=(phase+sky.time*speed)%1,angle=(life+phase)*tau;
    const px=x+rx*dx+(life-.5)*drift+Math.sin(angle)*7;
    const py=y+ry*dy-life*rise+Math.cos(angle*1.28)*5;
    if(!visible(b,px,py,14,14)) continue;
    const intensity=Math.sin(life*Math.PI)**2*(.78+.22*Math.sin(angle*2.3));
    if(intensity<.055) continue;
    if(size>.57) {
      const radius=5+size*8;
      g.globalAlpha=intensity*.54;
      g.drawImage(glow,px-radius,py-radius,radius*2,radius*2);
    }
    g.globalAlpha=intensity;
    pixel(g,px,py,size>.7?2:1,1,size>.48?'#fffce2':colors[tint]);
    if(size>.89 && intensity>.6) {
      g.globalAlpha=(intensity-.6)*1.4;
      pixel(g,px,py-2,1,5,colors[tint]);
      pixel(g,px-1,py,4,1,colors[tint]);
    }
  }
}

// Shafts, mist, and light pools are specified in map coordinates. Composite
// just the soft layers on a coarse world-aligned grid, never the pixel art.
export function createMountainAir({seed,ambient,shafts,banks,lights=[],wisps=[]}) {
  const frame=createCloudLight(seed,ambient),random=randomFrom(seed);
  const glow={},rays={},mist=[0,1,2].map(paintMist);
  const halo=tint=>glow[tint]??=radial(colors[tint]);
  const beams=shafts.map(([x,y,w,h,tint,opacity,tilt=.54,phase=random()*tau])=>({
    x,y,w,h,opacity,tilt,phase,glow:halo(tint),art:rays[tint]??=paintShaft(tint)
  }));
  const fog=banks.map(([x,y,w,h,index,opacity])=>({
    x,y,w,h,opacity,art:mist[index],phase:random(),period:19+random()*15
  }));
  const pools=lights.map(([x,y,rx,ry,tint,power])=>({
    x,y,rx,ry,power,glow:halo(tint),phase:random()*tau
  }));
  const groups=wisps.map(([x,y,rx,ry,tint,count])=>({
    x,y,rx,ry,tint,glow:halo(tint),points:Array.from({length:count},()=>newWisp(random))
  }));
  const gap=canvas(80,80),mask=gap.getContext('2d');
  const fade=mask.createRadialGradient(40,40,16,40,40,40);
  fade.addColorStop(0,'#000');
  fade.addColorStop(1,'#0000');
  mask.fillStyle=fade;
  mask.fillRect(0,0,80,80);

  // Quầng sáng dưới cột nắng và quanh đèn là ảnh 80 px kéo giãn rất lớn, toàn bộ là cộng sáng.
  // Vẽ chúng vào lớp mềm (2 đơn vị thế giới mỗi điểm) chỉ trong vùng có quầng sáng, rồi cộng
  // lên cảnh một lần, thay vì cộng từng quầng lớn chồng lên nhau ở độ phân giải màn hình.
  const glowLayer=createSoftLayer((g,b,sky)=>{
    g.imageSmoothingEnabled=true;
    g.globalCompositeOperation='lighter';
    for(const {x,y,w,glow,opacity,phase} of beams) {
      if(!visible(b,x,y,w+8,w*.42)) continue;
      const sway=Math.sin(sky.time*.24+phase)*8;
      g.globalAlpha=opacity*sky.sunlightAt(x,y)**3*.37;
      g.drawImage(glow,x+sway-w,y-w*.42,w*2,w*.84);
    }
    for(const {x,y,rx,ry,power,glow,phase} of pools) {
      if(!visible(b,x,y,rx,ry)) continue;
      g.globalAlpha=power*(.94+.06*Math.sin(sky.time*1.4+phase));
      g.drawImage(glow,x-rx,y-ry,2*rx,2*ry);
    }
  },{blend:'lighter'});

  function glowExtent(b) {
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    const add=(x,y,rx,ry)=>{
      if(!visible(b,x,y,rx,ry)) return;
      x0=Math.min(x0,x-rx);
      x1=Math.max(x1,x+rx);
      y0=Math.min(y0,y-ry);
      y1=Math.max(y1,y+ry);
    };
    for(const {x,y,w} of beams) add(x,y,w+8,w*.42);
    for(const {x,y,rx,ry} of pools) add(x,y,rx,ry);
    x0=Math.max(x0,b.x);
    y0=Math.max(y0,b.y);
    x1=Math.min(x1,b.x+b.width);
    y1=Math.min(y1,b.y+b.height);
    if(!(x1>x0 && y1>y0)) return;
    return {x:x0,y:y0,width:x1-x0,height:y1-y0};
  }

  function drawGround(g,b,sky) {
    g.save();
    sky.drawGround(g,b);
    g.restore();
    const part=glowExtent(b);
    if(part) glowLayer(g,part,sky);
  }

  function drawMist(g,b,sky) {
    for(const {x,y,w,h,art,phase,opacity,period} of fog) {
      if(!visible(b,x,y,w*.96,h*.9)) continue;
      for(let i=0;i<(sky.reduced?1:2);i++) {
        const age=sky.reduced?.5:(sky.time/period+phase+i*.5)%1;
        const px=x+(age-.5)*w*.59,py=y+Math.sin(age*tau+phase*7)*h*.13-h*age*.12;
        const width=w*(.77+age*.55),height=h*(.74+age*.48);
        g.globalAlpha=opacity*Math.sin(age*Math.PI)**2*(.64+.36*sky.sunlightAt(px,py));
        g.drawImage(art,px-width/2,py-height/2,width,height);
      }
    }
  }

  const drawAir=createSoftLayer((air,b,sky,hero)=>{
    sky.drawCanopy(air,b);
    drawMist(air,b,sky);
    for(const {x,y,w,h,art,tilt,phase,opacity} of beams) {
      const offset=h*tilt;
      if(!visible(b,x-offset*.4,y-h*.36,(w+offset)*.5+10,h*.5)) continue;
      const sway=Math.sin(sky.time*.24+phase)*8;
      air.save();
      air.translate(x+sway,y);
      air.transform(1,0,tilt,1,0,0);
      air.globalAlpha=opacity*sky.sunlightAt(x,y)**2*(sky.reduced?.66:.90+.10*Math.sin(sky.time*.33+phase));
      air.drawImage(art,-w*.5,-h*.86,w,h);
      air.restore();
    }
    if(hero) {
      air.globalCompositeOperation='destination-out';
      air.globalAlpha=1;
      const lift=hero.jumpHeight??0;
      air.drawImage(gap,hero.x-74,hero.y-122-lift,148,160+lift);
    }
  });

  function drawWispsBehindPlayer(g,b,sky) {
    if(sky.reduced) return;
    g.save();
    g.imageSmoothingEnabled=true;
    g.globalCompositeOperation='lighter';
    for(const group of groups) drawWisps(g,b,sky,group);
    g.restore();
  }
  return {frame,drawGround,drawAir,drawWisps:drawWispsBehindPlayer};
}
