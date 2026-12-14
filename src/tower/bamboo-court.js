import {centeredView} from '../engine/player-camera.js';
import {ellipse,pixel,polygon} from '../engine/pixels.js';

const lamps=[[74,64],[886,64],[35,539],[925,539]];
const mountainLamps=[[55,35],[905,35],[55,570],[905,570]];
const groveLamps=[[71,35],[889,35],[71,565],[889,565]];
const left=-32, top=-54, width=1024, height=784;
const right=left+width,bottom=top+height;

// The reflected foliage on both sides is part of the drawable court.
const rimWidth=214;
export function courtView(w,h,hero) {
  const density=Math.max(w/1160,h/780,Math.min(w/936,h/449));
  return {density,...centeredView(hero,w/density,h/density,right+rimWidth,bottom,density,top,left-rimWidth)};
}

function lanterns(ctx,time,points) {
  for(const [x,y] of points) {
    const r=31+2*Math.sin(time*4+x);
    const glow=ctx.createRadialGradient(x,y,1,x,y,r);
    glow.addColorStop(0,'#ffdd87af');
    glow.addColorStop(.43,'#ff9a342b');
    glow.addColorStop(1,'#ffaf3a00');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
}

export function drawCourt(ctx,art,time,reduced,kind) {
  const img=art.court;
  // Align the inner border of the paving with the movement limits.
  const y0=kind==='ape' || kind==='treant'?-92:top;
  const h=bottom-y0;
  ctx.save();
  ctx.fillStyle='#07262a';
  ctx.fillRect(-450,-450,1900,1600);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(img,left,y0,width,h);
  // Continue the edge foliage into the dark periphery on extra-wide screens.
  for(const side of [-1,1]) {
    ctx.save();
    ctx.translate(side===1?right:left,y0);
    ctx.scale(-1,1);
    ctx.drawImage(img,side===1?img.width-128:0,0,128,img.height,side===1?-rimWidth:0,0,rimWidth,h);
    ctx.scale(-side,1);
    const rim=ctx.createLinearGradient(-26,0,190,0);
    rim.addColorStop(0,'#07262a00');
    rim.addColorStop(.45,'#07262ab8');
    rim.addColorStop(1,'#07262a');
    ctx.fillStyle=rim;
    ctx.fillRect(-26,0,245,h);
    ctx.restore();
  }
  for(const upper of [true,false]){
    const edge=upper?y0:bottom;
    const rim=ctx.createLinearGradient(0,edge,0,edge+(upper?86:-86));
    rim.addColorStop(0,'#07262a');
    rim.addColorStop(1,'#07262a00');
    ctx.fillStyle=rim;
    ctx.fillRect(left-220,upper?y0-1:bottom-86,width+440,87);
  }
  lanterns(ctx,reduced?0:time,kind==='ape'?mountainLamps:kind==='treant'?groveLamps:lamps);
  if(!reduced) {
    for(let i=0;i<24;i++){
      const x=i%2?40:918,y=(i*119+time*5)%657;
      const beam=Math.sin(time*2+i);
      ellipse(ctx,'#ffe99b66',x+27*beam,y,2+beam,1);
      pixel(ctx,x+27*beam,y,1,1,'#fff6b5');
    }
  }
  ctx.restore();
}

export function drawFlurries(ctx,time,kind) {
  const snow=kind==='ape';
  for(let i=0;i<(snow?92:38);i++) {
    const phase=i+time*(.7+i%4*.16);
    const x=(i*281)%1024-32+Math.sin(phase)*22;
    const y=(i*157+time*(18+i%5*6))%800-70;
    if(snow) ellipse(ctx,'#eeffffa0',x,y,1+i%3*.35,1);
    else {
      const d=4*Math.cos(phase*2);
      polygon(ctx,i%3?'#ffb8a6b3':'#fff6a7a0',[[x-d,y-2],[x+2,y],[x+d,y+2],[x-2,y]]);
    }
  }
}

export function spiritLeaves(ctx,wolf,t) {
  ctx.save();
  for(let i=0;i<36;i++) {
    const a=i*2.4+t,r=8+t*(25+(i*17)%50);
    const x=wolf.x+Math.sin(a)*r,y=wolf.y-35+Math.cos(a)*r*.45-t*t*57;
    ctx.globalAlpha=1-t*t;
    const dx=6*Math.cos(a+t*8);
    polygon(ctx,i%2?'#ffe19e':'#91fed5',[[x-dx,y-3],[x-2,y+1],[x+dx,y+3],[x+2,y-1]]);
    pixel(ctx,x,y,2,2,'#fffbe2');
  }
  ctx.restore();
}
