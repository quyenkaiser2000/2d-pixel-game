import {iceBoss} from './boss-rules.js';
import {rooms} from './layout.js';

const turn=Math.PI*2;

function chevron(ctx,x,y,angle,color){
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.rotate(angle);
  for(const outline of [true,false]){
    ctx.fillStyle=outline?'#091e38':color;
    const pad=outline?2:0;
    for(let i=-3;i<=3;i++){
      ctx.fillRect(-4*Math.abs(i)-pad,i*4-pad,10+2*pad,4+2*pad);
    }
  }
  ctx.restore();
}

// The outer border stays fixed at the server hit boundary. Only the timer moves.
export function drawIceRitual(ctx,attack,age,casting,reduced,crystals,hero){
  const safe=attack.kind==='shelter';
  const rule=iceBoss[attack.kind];
  if (!casting && age>=470) return;
  const progress=casting?Math.min(1,age/rule.windup):1;
  const radius=rule.radius;
  const rim=safe?'#64ffd7':'#ff7054';
  const light=safe?'#eaffee':'#ffedab';
  const lake=rooms.lake;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(lake.x,lake.y,lake.rx,lake.ry,0,0,turn);
  ctx.clip();
  if (!casting) ctx.globalAlpha=1-age/470;
  if (safe){
    ctx.beginPath();
    ctx.rect(lake.x-lake.rx,lake.y-lake.ry,lake.rx*2,lake.ry*2);
    ctx.moveTo(attack.x+radius,attack.y);
    ctx.arc(attack.x,attack.y,radius,0,turn);
    ctx.fillStyle='#4017396b';
    ctx.fill('evenodd');
  }
  const points=safe?[attack]:attack.marks;
  for(const {x,y} of points){
    ctx.save();
    ctx.translate(x,y);
    ctx.beginPath();
    ctx.arc(0,0,radius,0,turn);
    ctx.fillStyle=safe?'#10f5b143':'#ef241d53';
    ctx.fill();
    ctx.lineWidth=9;
    ctx.strokeStyle='#081426bc';
    ctx.stroke();
    ctx.strokeStyle=rim;
    ctx.lineWidth=5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0,0,radius-8,-Math.PI/2,turn*progress-Math.PI/2);
    ctx.strokeStyle=light;
    ctx.lineWidth=4;
    ctx.stroke();
    const wave=reduced?0:Math.cos(age/130)*6;
    for(let i=0;i<8;i++){
      const angle=i*turn/8;
      const dx=Math.cos(angle),dy=Math.sin(angle);
      if(i%2===0 && casting){
        const r=radius+25+wave;
        chevron(ctx,r*dx,r*dy,angle+(safe?Math.PI:0),light);
      }else if(crystals && (safe || !casting)){
        const h=casting?42:reduced?58:48+Math.round(72*Math.sin(age/470*Math.PI));
        ctx.drawImage(crystals,Math.round(radius*dx)-22,Math.round(radius*dy)-h+9,44,h);
      }
    }
    ctx.restore();
  }
  if(safe && casting && hero){
    const dx=attack.x-hero.x,dy=attack.y-hero.y;
    const d=Math.hypot(dx,dy);
    if(d>radius+120)chevron(ctx,hero.x+dx/d*90,hero.y+dy/d*90,Math.atan2(dy,dx),rim);
  }
  ctx.restore();
}
