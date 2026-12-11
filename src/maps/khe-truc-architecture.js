import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../engine/pixels.js';

const masonry=['#777c70','#838578','#8d8f7c','#7c8475','#94927e'];
const tiles=['#466765','#537873','#638878','#466e6e'];

export function paintKheTrucHorizon(ctx) {
  const sky=ctx.createLinearGradient(0,36,0,188);
  sky.addColorStop(0,'#7d9e91');
  sky.addColorStop(1,'#a7afa0');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,ctx.canvas.width,186);
  polygon(ctx,'#668984',[[0,111],[72,80],[146,43],[212,96],[266,110],[345,61],
    [435,108],[558,82],[650,40],[743,94],[795,101],[921,53],[994,87],[1060,92],
    [1142,41],[1220,82],[1280,92],[1280,188],[0,188]]);
  polygon(ctx,'#527976',[[0,103],[88,117],[154,105],[220,122],[299,96],[402,118],
    [493,107],[564,126],[673,108],[728,103],[803,111],[894,94],[973,119],
    [1051,99],[1128,116],[1211,92],[1280,114],[1280,188],[0,188]]);
  const rng=randomFrom(992341);
  for(let x=-10;x<1290;x+=6+rng()*13){
    const tip=102+rng()*25, pitch=3+rng()*5, h=8+rng()*15;
    polygon(ctx,rng()>.45?'#385e59':'#446d63',[[x,tip],[x+pitch,tip+h*.56],
      [x+pitch*.62,tip+h*.5],[x+pitch*1.6,tip+h],[x-pitch*1.4,tip+h],
      [x-pitch*.72,tip+h*.5],[x-pitch,tip+h*.58]]);
  }
  const haze=ctx.createLinearGradient(0,106,0,161);
  haze.addColorStop(0,'#a8c0a716');
  haze.addColorStop(.48,'#a8c0a76b');
  haze.addColorStop(1,'#a8c0a700');
  ctx.fillStyle=haze;
  ctx.fillRect(0,106,ctx.canvas.width,60);
}

export function createKheTrucWallArt(width,height,variation,side) {
  const art=canvas(width,height),ctx=art.getContext('2d');
  const rng=randomFrom(width*71+height*924+variation*47);
  const apron=height>65?17:8;
  const cap=side?8:12;
  pixel(ctx,0,cap-2,width,height-cap+2,'#555f56');
  pixel(ctx,0,cap,width,height-cap-apron,'#889183');
  if(height>65) {
    const panelW=width-15;
    pixel(ctx,7,cap+11,panelW,height-cap-35,'#52685e');
    pixel(ctx,9,cap+13,panelW-4,height-cap-40,'#738378');
    pixel(ctx,12,cap+16,panelW-10,height-cap-46,'#939686');
    for(let y=cap+23;y<height-27;y+=12){
      pixel(ctx,12,y,panelW-10,1,'#697c71a8');
      for(let x=(y%2?16:22);x<width-18;x+=16) pixel(ctx,x,y-9,1,9,'#788578a0');
    }
    for(const [x,y,s,d] of [[11,cap+14,1,1],[width-12,cap+14,-1,1],[11,height-25,1,-1],[width-12,height-25,-1,-1]]) {
      detailLine(ctx,x,y,x+s*9,y,'#b7b49b');
      detailLine(ctx,x,y,x,y+d*7,'#b7b49b');
      detailLine(ctx,x+s*2,y+d*2,x+s*6,y+d*2,'#c8b496');
    }
    if(variation%2===0) {
      const x=Math.floor(width/2),y=56;
      const lozenge=[[x,y-9],[x+13,y],[x,y+9],[x-13,y]];
      polygon(ctx,'#556e66',lozenge);
      lozenge.forEach(([a,b],index)=>detailLine(ctx,a,b,...lozenge[(index+1)%4],'#b6b5a0'));
      detailLine(ctx,x-4,y+3,x+5,y-3,'#b3b59b');
      detailLine(ctx,x-2,y-2,x+4,y+3,'#8a9b89');
    }
  } else {
    for(let y=cap;y<height-apron;y+=8){
      for(let x=-(y%3)*5;x<width;x+=side?11:21){
        const w=side?10:20;
        pixel(ctx,x,y,w,7,masonry[Math.floor(rng()*masonry.length)]);
        pixel(ctx,x+1,y,w-2,1,'#b7b6a179');
      }
    }
  }
  pixel(ctx,0,height-apron,width,apron,'#626e63');
  pixel(ctx,0,height-apron,width,2,'#a2a591');
  pixel(ctx,0,height-3,width,3,'#454f49');
  for(let x=2;x<width;x+=side?12:17){
    pixel(ctx,x,height-apron+3,1,apron-4,'#4e5851');
    if(rng()>.53) pixel(ctx,x+2,height-6,4+rng()*4,2,'#748e69');
  }

  pixel(ctx,0,cap-2,width,4,'#293f40');
  pixel(ctx,0,2,width,cap-3,'#425a57');
  pixel(ctx,0,1,width,2,'#8a9882');
  for(let x=0;x<width;x+=5){
    const tone=tiles[Math.floor(rng()*tiles.length)];
    pixel(ctx,x,3,4,cap-4,tone);
    pixel(ctx,x+1,3,1,cap-3,'#a1a98e89');
    pixel(ctx,x,cap-1,3,2,'#304d4c');
  }
  pixel(ctx,0,0,Math.min(width,3),cap+1,'#495f59');
  pixel(ctx,width-3,1,3,cap+3,'#435b56');
  return art;
}

export function createKheTrucPennant(mirror) {
  const art=canvas(36,69), ctx=art.getContext('2d');
  if(mirror){ctx.translate(36,0);ctx.scale(-1,1);}
  ellipse(ctx,'#223b3652',12,63,8,2);
  pixel(ctx,9,59,7,4,'#7a7f70');
  pixel(ctx,11,7,3,54,'#644e3f');
  pixel(ctx,11,8,1,51,'#b89862');
  pixel(ctx,11,11,20,2,'#d3b871');
  ellipse(ctx,'#b49c62',12,7,3,3);
  polygon(ctx,'#4a3b31',[[13,12],[32,12],[29,34],[31,52],[21,58],[14,54],[14,34]]);
  polygon(ctx,'#88473f',[[15,14],[30,14],[27,35],[29,51],[21,56],[16,52],[16,34]]);
  polygon(ctx,'#a96c4d',[[16,15],[20,15],[19,39],[20,54],[17,51]]);
  detailLine(ctx,16,15,29,15,'#d1a364');
  detailLine(ctx,17,51,21,55,'#d3a261');
  detailLine(ctx,21,55,28,50,'#d3a261');
  detailLine(ctx,20,43,24,24,'#dbbb78',2);
  detailLine(ctx,22,36,18,31,'#dbbb78');
  detailLine(ctx,22,34,26,31,'#dbbb78');
  detailLine(ctx,23,29,20,26,'#dbbb78');
  return art;
}
