import {models} from './beast-models.js';
import {directions} from './directions.js';
import {drawMountedRider} from './mounted-rider.js';
import {craneFlightHeight} from './crane.js';

const W=224,H=192,X=112,Y=144;
const facing=[2,3,1,4,-2,-3,-1,-4];
const cache=new Map();
const clock=new WeakMap();
const tau=2*Math.PI;
const {sin,cos,sqrt,min,max,round}=Math;

// Orthographic projection with a depth buffer. The far wing, saddle and near
// wing are split at the seat, so the same frame can take any rider costume.
export function raster(kind,path,direction,step,run,tier) {
 const model=models[kind][path-1],axis=directions[direction];
 const {x:dx,y:dy}=axis;
 const t=step*tau/16,zoom=tier===4 ? .9 : 1;
 const bob=kind==='kun'?4*sin(t):kind==='crane'?run*(16+4*sin(t))+.8*cos(t):
   run*(path===1?3:4)*sin(t*2)+(1-run)*cos(t);
 const seat=round((model.seat+bob)*zoom);
 const depth=new Float32Array(W*H).fill(-1000);
 const image=new Uint8ClampedArray(W*H*4);
 const palette=model.coat.map(hex=>hex.match(/../g).map(v=>parseInt(v,16)));
 function ball(x,y,z,rx,ry,rz,color) {
  const u=X+(dx*x-dy*y)*zoom,v=Y+((dy*x+dx*y)*.36-z)*zoom;
  const d=(dy*x+dx*y+.36*z)*zoom;
  const w=max(.65,Math.hypot(dx*rx,dy*ry)*zoom),h=max(.65,rz*zoom);
  const r=Math.hypot(dy*rx,dx*ry)*zoom;
  const rgb=palette[color];
  for(let j=max(0,Math.ceil(v-h));j<=min(H-1,v+h);j++){
   const b=(j-v)/h,span=sqrt(max(0,1-b*b))*w;
   for(let i=max(0,Math.ceil(u-span));i<=min(W-1,u+span);i++){
    const a=(i-u)/w,c=sqrt(max(0,1-a*a-b*b)),p=j*W+i;
    if(d+c*r<=depth[p]) continue;
    depth[p]=d+c*r;
    const light=Math.round((.73+c*.26-b*.32-a*.14)*6)/6;
    for(let k=0;k<3;k++) image[p*4+k]=rgb[k]*light;
    image[p*4+3]=255;
   }
  }
 }
 function rod(a,b,from,to,color) {
  const count=Math.ceil(Math.hypot(...a.map((v,k)=>v-b[k]))/max(1,(from+to)*.31))+1;
  for(let j=0;j<=count;j++){
   const u=j/count,r=from+(to-from)*u;
   ball(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,r,r,r,color);
  }
 }
 function stream(a,length,rise,r,color,offset){
  let p=a;
  for(let i=1;i<=14;i++){
   const u=i/14,q=[a[0]-u*length,a[1]+u*9*sin(t-5*u+offset),a[2]+u*(rise+11*sin(t-6*u+offset))];
   rod(p,q,r*(1-u*u)+1,r*(1-u*u),color);
   if(i>6) rod([p[0],p[1],p[2]+r*(1-u)], [q[0],q[1],q[2]+r*(1-u)],.75,.55,5);
   p=q;
  }
 }
 function fan(a,b,n,color,edge) {
  for(let i=n-1;i>=0;i--){
   const u=i/n;
   const tip=[b[0]+32-u*51,b[1]*(1-u*.47),b[2]+12-u*36+5*sin(u*Math.PI)];
   const joint=[(a[0]+tip[0])/2+6,(a[1]+tip[1])/2,(a[2]+tip[2])/2+8];
   rod(a,joint,7,5,color);
   rod(joint,tip,6,.2,i%3?color:edge);
   const quill=[joint[0],joint[1],joint[2]+5];
   rod(quill,tip,1,.2,1);
   rod([a[0]+3,a[1],a[2]+3],quill,3,1,4);
   rod([joint[0],joint[1],joint[2]+4],tip,1,.2,edge);
  }
 }
 model.pose({ball,rod,fan,stream,t,bob,run});
 // Quilted saddlecloth, metal piping, paired jade pendants and flank guards.
 const width={deer:11,tiger:15,kun:path===1?21:25,crane:11}[kind];
 for(const s of [-1,1]){
  const z=model.seat+bob;
  for(let i=-10;i<=10;i+=2){
   const drop=12+(10-Math.abs(i))*.65;
   const end=[i,s*(width+1),z-drop];
   rod([i,s*6,z-3],end,1.6,1.5,1);
   ball(...end,1.6,1.8,1.7,5);
  }
  for(const i of [-10,10]){
   rod([i,s*5,z-2],[i,s*(width+2),z-12],1,1.4,5);
   const end=[i-2-run*4+sin(t)*2,s*(width+2),z-18+cos(t)];
   rod([i,s*(width+2),z-12],end,.8,.6,5);
   ball(...end,1.8,1.6,2.8,6);
  }
  if(kind==='kun') {
   for(let j=0;j<5;j++) {
    const x=12+j*4;
    rod([x,s*width,z-21],[x-4,s*(width-1),z-31],1.4,.5,4);
   }
   stream([36,s*17,z-22],55,-9,1,5,s*.6);
   ball(27,s*14,z-10,4,3,3,5);
  }
  if(kind==='deer'||kind==='tiger'){
   const x=kind==='deer'?21:29;
   for(let i=0;i<6;i++){
    const h=z-6-i*2;
    rod([x-i,s*(width+2),h],[x-i-8,s*(width+4),h-3],3,.5,i%2?5:1);
   }
  }
 }
 ball(0,0,model.seat+bob-5,14,12,5,1);
 ball(0,0,model.seat+bob-3,13,11,3,5);
 ball(0,0,model.seat+bob-1,11,10,3,0);
 const back=new Uint8ClampedArray(image.length),front=new Uint8ClampedArray(image.length);
 for(let p=W;p<W*(H-1);p++){
  if(depth[p]===-1000) {
   if(depth[p-1]+depth[p+1]+depth[p-W]+depth[p+W]>-3999) back.set([19,20,42,225],p*4);
   continue;
  }
  const layer=depth[p]>seat*.36+19 && p/W<Y-seat+17 ? front : back;
  layer.set(image.subarray(p*4,p*4+4),p*4);
 }
 return {back,front,seat};
}
function frame(...args){
 const key=args.join('/');
 if(cache.has(key)) return cache.get(key);
 const {back,front,seat}=raster(...args);
 const sheet=document.createElement('canvas');
 sheet.width=W*2;sheet.height=H;
 const ctx=sheet.getContext('2d');
 ctx.putImageData(new ImageData(back,W,H),0,0);
 ctx.putImageData(new ImageData(front,W,H),W,0);
 if(cache.size>=96) cache.delete(cache.keys().next().value);
 const result={sheet,seat};
 cache.set(key,result);
 return result;
}
export function drawBeast(ctx,atlases,hero,kind,tier,time,reduced,rider=true) {
 const path=hero.ridePath,model=models[kind][path-1];
 const flight=Number.isFinite(hero.craneFlight);
 const moving=hero.stride>0||flight;
 const sprint=hero.kunMode==='sprint'||hero.deerBoost>1||hero.tigerBoost>1||hero.lootSpeedBoost;
 const previous=clock.get(hero);
 const dt=previous?max(0,min(.1,time-previous.time)):0;
 const phase=reduced?0:((previous?.phase??0)+dt*(moving?(sprint?1.34:1)/model.period:.53))%1;
 const run=reduced||!previous?Number(moving):max(0,min(1,previous.run+(moving?4:-4)*dt));
 clock.set(hero,{phase,time,run});
 const direction=hero.direction||2;
 const {sheet,seat}=frame(kind,path,direction,Math.floor(phase*16),round(run*4)/4,tier);
 ctx.save();
 ctx.fillStyle='#14233964';ctx.beginPath();ctx.ellipse(0,0,34,8,0,0,tau);ctx.fill();
 if(flight)ctx.translate(0,-craneFlightHeight(hero.craneFlight));
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,0,0,W,H,-X,-Y,W,H);
 if(rider) drawMountedRider(ctx,atlases,hero.player,facing.indexOf(direction),0,-seat,
   run*(.075+.022*sin(phase*tau)),1,kind);
 ctx.drawImage(sheet,W,0,W,H,-X,-Y,W,H);
 ctx.restore();
}
