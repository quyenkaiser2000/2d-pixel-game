import {directions} from '../characters/directions.js';

export const windSwordUrl=new URL('../../assets/effects/thanh-phong-kiem.png?v=6',import.meta.url).href;
export const flightViews=[1,2,3,4,-1,-2,-3,-4];
export const bladeWidth=88, bladeHeight=56, bladeDensity=2, projection=.62;
// Fourfold symmetry lets one quarter turn loop without a visible seam.
export const sealFrames=96, sealColumns=2, sealWidth=42, sealHeight=26;
const turnSeconds=32;
// Palette shared by the baked atlas and the live particles.
export const windStyles=[
  {name:'Thanh Phong',teal:0x11556a,jade:0x17b499,mint:0x73e4cc,white:0xdafbf1,facet:0x3688a1},
  {name:'Vân Dực',teal:0x173b83,jade:0x309aff,mint:0x81e5ff,white:0xe3fbff,facet:0x4464cd},
  {name:'Tử Lôi',teal:0x412070,jade:0x9953ff,mint:0xda9fff,white:0xffeeff,facet:0x6847b9},
  {name:'Xích Diệm',teal:0x811c34,jade:0xff492a,mint:0xffad45,white:0xfff5ad,facet:0xc23130},
  {name:'Kim Quang Kiếm Trận',teal:0x824407,jade:0xffb723,mint:0xffe573,white:0xfffede,facet:0xdb7815}
].map(style=>({...style,trail:'#'+style.jade.toString(16),light:'#'+style.mint.toString(16)}));
let blade;

// Short glints follow the blade, snapped to half units like the atlas.
function glints(ctx,{x,y},time,level,style) {
  const dot=(a,b,r)=>{
    const u=Math.round(2*(x*a-y*b))/2, v=Math.round(2*projection*(y*a+x*b))/2;
    ctx.fillStyle=style.light;
    ctx.fillRect(u-r,v-.5,r*2,1);
    ctx.fillRect(u-.5,v-r,1,r*2);
    ctx.fillStyle='#fffde0';
    ctx.fillRect(u-.5,v-.5,1,1);
  };
  const tick=Math.floor(time*12)/12;
  for(const side of [-1,1]) {
    const phase=(tick*.45+(side>0?.5:0))%1;
    const pulse=Math.sin(phase*Math.PI);
    ctx.save();
    ctx.globalAlpha*=pulse;
    if(level===1) dot(13+24*phase,side*4,1);
    if(level===2) dot(-13-22*phase,side*(9+10*phase),1.5);
    if(level===3) dot(phase<.5?20:-30,side*13,1+Math.round(2*pulse));
    if(level===4) for(let i=0;i<4;i++) dot(32-i*17-phase*12,side*(7+phase*11+i%2*4),1);
    if(level===5) {
      dot(-28+24*phase,side*18,2);
      dot(-11+24*phase,side*24,2);
      dot(40,side*2,1.5);
    }
    ctx.restore();
  }
}

// Only the trail rotates. The blade is already projected in each view.
export function drawWindSword(ctx,direction,time,level,moving) {
  if (!blade) {
    blade=new Image();
    blade.src=windSwordUrl;
  }
  if (!blade.naturalWidth) return;
  const style=windStyles[level-1];
  if (!style) return;
  const axis=directions[direction]??directions[2];
  ctx.save();
  if (moving) {
    const {x,y}=axis;
    ctx.save();
    ctx.scale(1,projection);
    ctx.rotate(Math.atan2(y,x));
    const length=32+level*4;
    const trail=ctx.createLinearGradient(-length-24,0,-14,0);
    trail.addColorStop(0,style.trail+'00');
    trail.addColorStop(1,style.light+'dd');
    ctx.fillStyle=trail;
    for (let i=-1;i<=1;i++) {
      ctx.fillRect(-length-24+Math.abs(i)*10,i*4-1,length+10-Math.abs(i)*10,2);
    }
    ctx.fillStyle=style.light;
    for (let i=0;i<9;i++) {
      const phase=(time*1.4+i/9)%1;
      ctx.globalAlpha=1-phase;
      ctx.fillRect(-20-Math.round(length*phase),Math.round(Math.sin(i*12+phase*4)*8),1,2);
    }
    ctx.restore();
  }
  const view=flightViews.indexOf(direction);
  const w=bladeWidth*bladeDensity, h=bladeHeight*bladeDensity;
  const column=(level-1)*w;
  ctx.imageSmoothingEnabled=false;
  // Time is in seconds and stays at zero with reduced effects enabled.
  const frame=Math.floor(time*4*sealFrames/turnSeconds)%sealFrames;
  const sw=sealWidth*bladeDensity, sh=sealHeight*bladeDensity;
  ctx.drawImage(blade,column+(frame%sealColumns)*sw,h*flightViews.length+Math.floor(frame/sealColumns)*sh,
    sw,sh,-sealWidth/2,-sealHeight/2,sealWidth,sealHeight);
  ctx.drawImage(blade,column,(view<0?1:view)*h,w,h,-bladeWidth/2,-bladeHeight/2,bladeWidth,bladeHeight);
  glints(ctx,axis,time,level,style);
  ctx.restore();
}
