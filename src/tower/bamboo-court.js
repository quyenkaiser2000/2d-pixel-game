import {clamp,ellipse,pixel,polygon} from '../engine/pixels.js';

const lamps=[[74,64],[886,64],[35,539],[925,539]];
const left=-32, top=-54, width=1024, height=784;
const right=left+width,bottom=top+height;

// Keep the camera still in the centre of the arena. Follow the player near the
// edges so that the boss meter and touch controls don't cover the character.
export function courtView(w,h,hero) {
  const density=Math.max(w/1160,h/780,Math.min(w/936,h/449));
  const visibleW=w/density,visibleH=h/density;
  const half=visibleW/2;
  const x=clamp(480,hero.x-half*.57,hero.x+half*.57);
  const y=clamp(309,hero.y-visibleH*.32,hero.y+visibleH*.18);
  return {density,cx:Math.round(x-half),cy:Math.round(y-visibleH/2)};
}

function lanterns(ctx,time) {
  for(const [x,y] of lamps) {
    const r=31+2*Math.sin(time*4+x);
    const glow=ctx.createRadialGradient(x,y,1,x,y,r);
    glow.addColorStop(0,'#ffdd87af');
    glow.addColorStop(.43,'#ff9a342b');
    glow.addColorStop(1,'#ffaf3a00');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
}

export function drawCourt(ctx,art,time,reduced) {
  const img=art.court;
  ctx.save();
  ctx.fillStyle='#07262a';
  ctx.fillRect(-450,-450,1900,1600);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(img,left,top,width,height);
  // Continue the edge foliage into the dark periphery on extra-wide screens.
  for(const side of [-1,1]) {
    ctx.save();
    ctx.translate(side===1?right:left,top);
    ctx.scale(-1,1);
    ctx.drawImage(img,side===1?img.width-128:0,0,128,img.height,side===1?-214:0,0,214,height);
    ctx.scale(-side,1);
    const rim=ctx.createLinearGradient(-26,0,190,0);
    rim.addColorStop(0,'#07262a00');
    rim.addColorStop(.45,'#07262ab8');
    rim.addColorStop(1,'#07262a');
    ctx.fillStyle=rim;
    ctx.fillRect(-26,0,245,height);
    ctx.restore();
  }
  for(const upper of [true,false]){
    const edge=upper?top:bottom;
    const rim=ctx.createLinearGradient(0,edge,0,edge+(upper?86:-86));
    rim.addColorStop(0,'#07262a');
    rim.addColorStop(1,'#07262a00');
    ctx.fillStyle=rim;
    ctx.fillRect(left-220,upper?top-1:bottom-86,width+440,87);
  }
  lanterns(ctx,reduced?0:time);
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

// A trail in the wolf's wake. It follows the same swept segment as Lang Đột.
export function drawWolfWind(ctx,state) {
  const a=state.attacks.find(hit=>hit.skill==='rush' && hit.age>=hit.windup);
  if(!a) return;
  const t=(a.age-a.windup)/a.travel;
  const length=Math.hypot(a.tx-a.x,a.ty-a.y);
  const head=length*Math.min(t,1),tail=Math.max(0,length*t-149);
  if(tail>=head) return;
  ctx.save();
  ctx.translate(a.x,a.y);
  ctx.rotate(Math.atan2(a.ty-a.y,a.tx-a.x));
  for(let i=0;i<12;i++){
    const side=i%2?-1:1;
    const h=head-i*3;
    const y=side*(13+1.7*i);
    const x=tail+((i*41)%72);
    if(x>=h) continue;
    polygon(ctx,i%3?'#96f5cbaa':'#ffe08a',[[x,y],[h,y-side*4],[h,y+side*1.7]]);
    ellipse(ctx,'#fff1aa',x,y,2.8,1);
  }
  ctx.restore();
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
