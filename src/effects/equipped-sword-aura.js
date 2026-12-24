import {swordVisuals} from '../characters/sword-visuals.js';
import { pixel, polygon } from '../engine/pixels.js';

const cycle = time => time - Math.floor(time);
const turn = Math.PI * 2;

function tungMoc(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < (reduced ? 1 : 3); i++) {
    const age = reduced ? .65 : cycle(time * .72 + (i + .55) / 3);
    const side = i === 1 ? -1 : 1;
    const x = length * (.44 + age * .6);
    const y = side * (5 + age * 7);
    const lean = side * (1 + Math.sin(age * Math.PI));
    ctx.globalAlpha = alpha * (reduced ? .77 : Math.sin(age * Math.PI) ** .65);
    polygon(ctx, '#473820', [[x - 3, y], [x - 1, y - 2], [x + 3.8, y - lean],
      [x + 2, y + 1.6], [x - 1, y + 2]]);
    polygon(ctx, '#ffd369', [[x - 2.2, y], [x - .6, y - 1.2], [x + 2.7, y - lean],
      [x + 1.4, y + .8], [x - .6, y + 1.1]]);
    pixel(ctx, x + 1.2, y - .5, 1, 1, '#c6ec9d');
  }
}

function thanhPhong(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  ctx.lineCap = 'round';
  for (let i = 0; i < (reduced ? 1 : 2); i++) {
    const phase = time * turn * .9 + i * Math.PI;
    const side = i === 0 ? 1 : -1;
    const x = length * (i === 0 ? .83 : .58) + Math.sin(phase) * 2.4;
    const y = side * (6.5 + Math.sin(phase + 1.3) * 1.5);
    const reach = reduced ? 4 : 7 - i;
    ctx.globalAlpha = alpha * (reduced ? .67 : .76 + Math.cos(phase) * .2);
    ctx.beginPath();
    ctx.moveTo(x - reach, y - side);
    ctx.quadraticCurveTo(x - reach * .55, y + side * 3, x, y);
    ctx.quadraticCurveTo(x + reach * .68, y - side * 3, x + reach, y - side * .4);
    ctx.lineWidth = 2.3;
    ctx.strokeStyle = '#234a40';
    ctx.stroke();
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = '#80e8bd';
    ctx.stroke();
  }
}

function hanSuong(ctx, length, time, reduced) {
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < (reduced ? 1 : 3); i++) {
    const age = reduced ? .6 : cycle(time * .58 + (i + .56) / 3);
    const side = i === 1 ? -1 : 1;
    const x = length * (.6 + age * .35) - i * 2.3;
    const y = side * (5 + age * 9);
    const height = i === 0 && !reduced ? 4.1 : 2.7;
    ctx.globalAlpha = alpha * (reduced ? .73 : Math.sin(age * Math.PI) ** .58);
    polygon(ctx, '#295b80', [[x - .5, y - height], [x + 2.4, y - .7],
      [x + .4, y + height], [x - 2.2, y + 1]]);
    polygon(ctx, '#a7e7ff', [[x - .35, y - height + 1], [x + 1.25, y - .4],
      [x + .3, y + height - 1], [x - 1.25, y + .75]]);
    pixel(ctx, x - .45, y - 1, 1, 1, '#f2fdff');
  }
}

function nguyetHoa(ctx, length, time, reduced) {
  const phase = time * turn * .69;
  const x = length * .86 + Math.sin(phase) * 2.2;
  const y = 8 + Math.cos(phase) * 1.6;
  const alpha = ctx.globalAlpha;
  const size = reduced ? .72 : 1;
  ctx.globalAlpha = alpha * (reduced ? .72 : .86 + Math.cos(phase + .4) * .14);
  ctx.beginPath();
  ctx.moveTo(x + 3.7 * size, y - 4.6 * size);
  ctx.quadraticCurveTo(x - 4.6 * size, y - 5.6 * size, x - 4.2 * size, y + .8 * size);
  ctx.quadraticCurveTo(x - 3.1 * size, y + 7 * size, x + 4.3 * size, y + 2.6 * size);
  ctx.quadraticCurveTo(x - .5 * size, y + 3.5 * size, x - .35 * size, y - .8 * size);
  ctx.quadraticCurveTo(x + .4 * size, y - 3.3 * size, x + 3.7 * size, y - 4.6 * size);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#523569';
  ctx.stroke();
  ctx.fillStyle = '#d2a3ff';
  ctx.fill();

  if (!reduced) {
    const starX = length * .54 - Math.sin(phase) * 2;
    const starY = -6 - Math.cos(phase) * 2;
    const height = 1.5 + .7 * Math.sin(phase + .8);
    ctx.globalAlpha = alpha * (.76 + Math.sin(phase) * .2);
    polygon(ctx, '#ecd9ff', [[starX - 1.5, starY], [starX, starY - height],
      [starX + 1.5, starY], [starX, starY + height]]);
  }
}

// All accents live in blade coordinates. This keeps the same motion on a
// mirrored actor, an attack mask and the small sword painted into a costume.
const classic = {pine:tungMoc, wind:thanhPhong, frost:hanSuong, moon:nguyetHoa};
const intensity = {ha:0, trung:1, thuong:2, cuc:3};

function glint(ctx,x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x-r,y);
  ctx.lineTo(x-.22*r,y-.22*r);
  ctx.lineTo(x,y-r*1.35);
  ctx.lineTo(x+.22*r,y-.22*r);
  ctx.lineTo(x+r,y);
  ctx.lineTo(x+.22*r,y+.22*r);
  ctx.lineTo(x,y+r*1.35);
  ctx.lineTo(x-.22*r,y+.22*r);
  ctx.fill();
}

function signature(ctx,visual,length,time,reduced,level) {
  const {motif,light,enamel}=visual;
  const alpha=ctx.globalAlpha;
  const phase=time*turn*.56;
  const x=length*.71, y=6+.75*Math.sin(phase);
  if (Object.hasOwn(classic,motif)) {
    classic[motif](ctx,length,time,reduced);
    return;
  }
  if (motif==='sun') {
    // A small rotating solar crown, with an open centre over the fuller.
    ctx.save();
    ctx.translate(length*.44,0);
    ctx.rotate(phase*.42);
    ctx.strokeStyle='#ffc648';
    ctx.lineWidth=.9;
    ctx.beginPath();
    ctx.arc(0,0,5.1,0,turn);
    ctx.stroke();
    for(let i=0;i<8;i++) {
      ctx.rotate(turn/8);
      polygon(ctx,i%2?enamel:light,[[5,-.9],[i%2?6.4:8,0],[5,.9]]);
    }
    ctx.restore();
  } else if(motif==='origin') {
    // Năm đốm linh quang của năm hành nối nhau xoay quanh thân kiếm.
    ['#ffd75e','#5ce08a','#4fb8ff','#ff6a4a','#d99a4e'].forEach((color,i)=>{
      const angle=phase*.9+turn*i/5;
      glint(ctx,length*(.3+.14*i),6.2*Math.sin(angle),1.5+.5*Math.cos(angle),color);
    });
  } else if(motif==='tomb') {
    // Tàn ảnh của những thanh kiếm đã chôn bay song song thân kiếm.
    for(let i=0;i<(reduced?1:2);i++) {
      const age=reduced ? .5 : cycle(time*.5+i/2), side=i?-1:1;
      const u=length*(.3+.5*age), v=side*(6.5+Math.sin(phase+i));
      ctx.globalAlpha=alpha*Math.sin(age*Math.PI);
      polygon(ctx,light,[[u-5,v-.9],[u+4,v-.7],[u+7,v],[u+4,v+.7],[u-5,v+.9]]);
      polygon(ctx,'#eafffa',[[u-6.2,v-2],[u-5,v-2],[u-5,v+2],[u-6.2,v+2]]);
    }
  } else if(motif==='storm'||motif==='thunder') {
    const offset=1.1*Math.sin(phase*3);
    ctx.beginPath();
    ctx.moveTo(length*.22,0);
    ctx.lineTo(length*.54,-5+offset);
    ctx.lineTo(length*.48,-1+offset);
    ctx.lineTo(length*.81,-6-offset);
    ctx.lineTo(length*.75,-3-offset);
    ctx.lineTo(length,0);
    ctx.lineWidth=2.1;
    ctx.strokeStyle=enamel;
    ctx.stroke();
    ctx.lineWidth=.85;
    ctx.strokeStyle=light;
    ctx.stroke();
  } else if(motif==='wave'||motif==='tide') {
    ctx.beginPath();
    ctx.moveTo(length*.23,1);
    ctx.bezierCurveTo(x-4,y+2,x+6,y+1,x+3,y-2);
    ctx.quadraticCurveTo(x+1,y-4,x,y-1);
    ctx.lineWidth=1.5;
    ctx.strokeStyle=light;
    ctx.stroke();
    glint(ctx,x+5,y,1.4,'#eeffff');
  } else {
    for(let i=0;i<(reduced?1:level+1);i++) {
      const age=reduced ? .48 : cycle(time*.65+(i+.5)/(level+1));
      const u=length*(.36+.59*age), v=(i%2?-1:1)*(4+age*4);
      ctx.globalAlpha=alpha*Math.sin(age*Math.PI);
      if(motif==='flame') {
        polygon(ctx,enamel,[[u-2,v],[u,v-2],[u+4,v-2.8],[u+1,v+.9]]);
        glint(ctx,u,v,1.7,light);
      } else if(motif==='lotus'||motif==='bamboo') {
        polygon(ctx,light,[[u-2.5,v+1],[u-1,v-1],[u+2.6,v-1.7],[u+1,v+.5]]);
        pixel(ctx,u,v,1,1,'#ffffed');
      } else {
        glint(ctx,u,v,motif==='ice'?2.8:1.8,light);
      }
    }
  }
}

export function createEquippedSwordAura(ctx) {
  return function draw(weaponId, gripX, gripY, tipX, tipY, timeSeconds, reducedMotion, grade) {
    const visual=swordVisuals[weaponId];
    if(!visual) return;
    const dx=tipX-gripX, dy=tipY-gripY, span=Math.hypot(dx,dy);
    if(span<1) return;
    const unit=Math.min(1,span/19);
    const length=span/unit;
    const level=intensity[grade]??0;
    const time=reducedMotion?0:timeSeconds;
    const alpha=ctx.globalAlpha;
    const pulse=.5+.5*Math.sin(time*3.2);
    ctx.save();
    ctx.transform(dx/length,dy/length,-dy/length,dx/length,gripX,gripY);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    // Feather the light towards the outline, without a blur pass on every actor.
    ctx.beginPath();
    ctx.moveTo(length*.24,0);
    ctx.lineTo(length*.94,0);
    ctx.strokeStyle=visual.enamel;
    for (let band=0;band<=level;band++) {
      ctx.globalAlpha=alpha*(.085-.018*band);
      ctx.lineWidth=4.4+2.15*band;
      ctx.stroke();
    }
    ctx.strokeStyle=visual.light;
    ctx.globalAlpha=alpha*(.13+level*.042+pulse*.065);
    ctx.lineWidth=2.1+level*.32;
    ctx.stroke();
    if(level>=2) {
      // Twisting wisps taper into the point. Freeze at a readable phase
      // under reduced motion rather than running particles in a tight loop.
      for(const side of [-1,1]) {
        const arc=side*(3+level+1.7*Math.sin(4*time+side));
        ctx.beginPath();
        ctx.moveTo(length*.17,0);
        ctx.bezierCurveTo(length*.45,arc*1.65,length*.71,-arc*.5,length*1.04,0);
        ctx.globalAlpha=alpha*(.51+.10*pulse);
        ctx.strokeStyle=side>0?visual.light:'#fffbdc';
        ctx.lineWidth=level===3?1.1:.7;
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.globalAlpha=alpha*(.58+level*.14);
    const scale=.58+level*.125;
    ctx.scale(scale,scale);
    signature(ctx,visual,length/scale,time,reducedMotion,level);
    ctx.restore();
    if(level>0) {
      const phase=reducedMotion ? .75 : cycle(.54*time);
      ctx.globalAlpha=alpha*Math.sin(phase*Math.PI);
      glint(ctx,length*(.24+phase*.74),0,1.1+level*.65,'#fffef0');
    }
    if(level===3) {
      ctx.globalAlpha=alpha*(.78+.2*pulse);
      glint(ctx,length,0,1.65+pulse*.7,visual.light);
      glint(ctx,length,0,1.15,'#ffffef');
      glint(ctx,length*.17,0,1.7,'#fffde4');
    }
    ctx.restore();
  };
}
