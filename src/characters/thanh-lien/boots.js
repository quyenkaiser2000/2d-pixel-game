import {standingHeight,scale} from './character.js';

// Joint sockets in the 1.5× model, relative to the hip's ground projection.
// Each row holds the two legs. Each leg has a landing and passing cuff
// [centre x, height, half width, left/right limits of the lower leg] and a
// rigid shoe [sole x/y, ankle x, half width]. Keep the far leg in the cel.
const boots=[
  [[11,12.4,3.1,2,16],[1.4,12.3,3,-6,6],[9.5,-.4,7.8,2],
   [4,12.2,3.1,-3,9],[.4,12,3,-7,6],[3,-.2,1.2,2.2]],
  [[6.3,12.1,3.2,1,12],[.5,12,3.1,-4,6],[6.3,-.2,5.1,2.4],
   [3.8,12,3.6,-4,7],[-1,12,3.9,-8,3],[1.9,-.4,.5,2.6]],
  [[-.6,12,3.2,-4,3],[-.7,11,3,-4,4],[-.5,-.6,-.2,2],
   [-3.4,12,3.3,-7,.8],[-1,12,3.5,-4,4],[-2.5,-.2,-2.9,2.2]],
  [[-3.3,12,3.9,-9,2],[-1.9,12,3.7,-6,3],[-3.7,-.2,-2.9,2.6],
   [-5.5,12,4.3,-15,-2],[-.5,11.4,3.3,-4,6],[-8.8,-.4,-7,2.7]],
  [[-4,11.2,3.7,-9,5],[-.1,12,3.3,-6,7],[-2,-.2,-.6,2.8],
   [-7.1,12,3.4,-16,-2],[-.3,12,3,-6,7],[-9.2,-.2,-6.9,2.3]],
  [[-9.4,12,3.4,-16,-3],[-3.1,12,3.2,-6,4],[-9.5,-.2,-8,2.5],
   [-5.3,12,3,-11,1.5],[5.1,12,2.7,2,12],[-5.2,0,-3.8,2.4]],
  [[2.8,10.5,2.6,-1.5,6],[-.5,11,3.1,-4,4],[2,-.2,2.1,2],
   [-4.3,12,3.3,-8,-1],[2.5,10,2.6,-.8,5],[-4.4,-.4,-4.4,2]],
  [[6,12,2.9,0,12],[1.8,12,3,-5,7],[5.9,-.8,4.4,2.3],
   [3.9,12,3.3,-4,9],[-.1,12,3.3,-8,4],[2.3,-.2,1.3,2.5]]
];
const model=standingHeight/68.103;
const ankleHeight=6.25;

// Draw the shin between the knee cuff and the planted ankle. The boot,
// toes and upper body retain their own artwork throughout the stance.
function shin(ctx,x,y,w,ax,ay,r,dir){
  const stripe=[.46,.38,0,-.36,-.48,.12,0,.24][dir];
  const dx=ax-x,dy=ay-y;
  const shade=ctx.createLinearGradient(x-w,y,x+w,y-dx*.65);
  shade.addColorStop(0,'#322036');
  shade.addColorStop(.48,'#65334e');
  shade.addColorStop(1,'#392136');
  // Use the normal to the shin for its profile, even at a steep angle.
  const n=Math.hypot(dx,dy)||1, nx=dy/n,ny=-dx/n;
  ctx.beginPath();
  ctx.moveTo(x-w,y-.35);
  ctx.lineTo(x+w,y-.35);
  const p=(t,side)=>[x+dx*t+side*nx*(w+(r-w)*t),y+dy*t+side*ny*(w+(r-w)*t)];
  ctx.bezierCurveTo(...p(.18,1),...p(.93,1),ax+r,ay+.3);
  ctx.lineTo(ax-r,ay+.3);
  ctx.bezierCurveTo(...p(.93,-1),...p(.18,-1),x-w,y-.35);
  ctx.closePath();
  ctx.fillStyle=shade;
  ctx.fill();
  ctx.strokeStyle='#261826';
  ctx.lineWidth=.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x+stripe*w,y-.3);
  ctx.lineTo(ax+stripe*r,ay+.6);
  ctx.strokeStyle='#ebb35c';
  ctx.lineWidth=.52;
  ctx.stroke();
}

export function drawSupport(ctx,img,{cel,boot,foot,passing,dir}){
  const row=boots[dir],i=foot.half*3;
  const [x,h,w,left,right]=row[i+Number(passing)];
  const [sx,sy,ankle,r]=row[i+2];
  const fx=foot.x/model,fy=foot.y/model;
  const k=cel.k*scale/model;
  // Work in the model's space. The caller has already applied actor scale.
  ctx.scale(model/scale,model/scale);
  const bx=fx+ankle-sx,by=fy-sy-ankleHeight;
  // A little suspension in the hips distributes the fore/aft projection
  // between the thigh and the boot instead of stretching only the calf.
  const hipX=(fx*.17),hipY=fy*.54;
  shin(ctx,x+hipX,-h+hipY,w,bx,by,r,dir);
  ctx.save();
  ctx.translate(hipX,hipY);
  ctx.beginPath();
  ctx.rect(-100,-110,200,145);
  ctx.moveTo(x-w-.5,-h);
  ctx.lineTo(x+w+.5,-h);
  ctx.lineTo(right,-ankleHeight);
  ctx.lineTo(right,2);
  ctx.lineTo(left,2);
  ctx.lineTo(left,-ankleHeight);
  ctx.closePath();
  ctx.clip('evenodd');
  ctx.drawImage(img,cel.x,cel.y,cel.w,cel.h,(cel.x-cel.ax)*k,(cel.y-cel.ay)*k,cel.w*k,cel.h*k);
  ctx.restore();
  const [, , ,l,rgt]=row[i];
  ctx.drawImage(img,boot.ax+l/k,boot.ay-ankleHeight/k,(rgt-l)/k,(ankleHeight+1)/k,
    fx+l-sx,by,rgt-l,ankleHeight+1);
}
