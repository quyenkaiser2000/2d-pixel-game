import {directions} from '../characters/directions.js';

export const mirrorStyles=['Tinh Kính','Bích Hải','Tử Vi Lưu Tinh','Nguyệt Ảnh','Nhật Nguyệt Đồng Huy'];
const tau=2*Math.PI;
let images;
function loadImages() {
  return ['thai-hu','mirror-body','mirror-sky','mirror-lights'].map(name=>{
    const image=new Image();
    image.src=new URL(`../../assets/effects/${name}.png`,import.meta.url).href;
    return image;
  });
}

export function drawMirror(ctx,direction,t,level,moving) {
  images??=loadImages();
  if(!mirrorStyles[level-1] || images.some(image=>!image.naturalWidth)) return;
  const [face,body,sky,lights]=images;
  const phase=Math.floor(t*16)%512*tau/512;
  const star=(x,y,size)=>ctx.drawImage(lights,0,0,32,32,x-size/2,y-size/2,size,size);
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(0,-1);
  if(moving) {
    const {x,y}=directions[direction]??directions[2];
    for(let i=0;i<level+3;i++){
      const p=(t+i/(level+3))%1;
      const d=32+34*p,side=12*Math.sin(i*4+t);
      star(-x*d-y*side,(-y*d+x*side)*.48,(1-p)*5);
    }
  }
  // Single, solid bronze backing. The face covers all but the lower lip.
  ctx.drawImage(body,-44,-18.7,88,39.2);
  ctx.save();
  ctx.scale(1,38/88);
  ctx.drawImage(face,-44,-44,88,88);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0,0,26.4,0,tau);
  ctx.clip();
  ctx.drawImage(sky,0,(level-1)*156,156,156,-26.8,-26.8,53.6,53.6);
  ctx.restore();
  // Keep the jade fittings and sky still while the inscriptions turn.
  ctx.beginPath();
  ctx.arc(0,0,35.4,0,tau);
  ctx.moveTo(27.7,0);
  ctx.arc(0,0,27.7,0,tau);
  ctx.clip('evenodd');
  ctx.rotate(phase);
  ctx.drawImage(face,-44,-44,88,88);
  ctx.restore();
  for(let i=0;i<5;i++) {
    const a=i*2.4;
    star(Math.cos(a)*18,Math.sin(a)*7,2+1.6*Math.sin(3*t+i*4));
  }
  if(level>=2) for(let i=0;i<level*3;i++) {
    const a=i*tau/(level*3)-phase*2;
    star(48*Math.cos(a),21*Math.sin(a),4+2*Math.sin(t*3+i));
  }
  if(level>=3) for(let i=0;i<(level===5?4:2);i++){
    const a=phase*4+i*tau/(level===5?4:2);
    ctx.save();
    ctx.translate(51*Math.cos(a),23*Math.sin(a));
    ctx.rotate(Math.atan2(23*Math.cos(a),-51*Math.sin(a)));
    ctx.drawImage(lights,32,0,96,36,-21,-3,24,9);
    ctx.restore();
  }
  if(level>=4) for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    ctx.translate(-38,-18+2*Math.sin(2*t));
    ctx.drawImage(lights,128,0,32,54,-5,-8,10,16);
    ctx.restore();
  }
  if(level===5) {
    for(let i=0;i<12;i++){
      const a=phase+i*tau/12;
      star(39*Math.cos(a),-18+33*Math.sin(a),i%3===0?7:3);
    }
    ctx.drawImage(lights,128,0,32,54,-4,18,8,13);
  }
  ctx.restore();
}
