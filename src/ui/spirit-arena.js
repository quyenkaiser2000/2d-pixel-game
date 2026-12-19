import {arenaNames,laneNames,warning} from '../characters/spirit-arena.js';
import {drawSpirit} from '../characters/spirit-sprites.js';

function surface(width,height,label) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  canvas.style.cssText='width:100%;height:auto;image-rendering:pixelated;grid-column:1/-1;border-radius:5px';
  canvas.role='img';
  canvas.setAttribute('aria-label',label);
  return canvas;
}
export function portraits(kind,paths) {
  const canvas=surface(180,40,paths.join(' · '));
  const ctx=canvas.getContext('2d');
  for(let i=0;i<2;i++){
    ctx.fillStyle=i?'#241c37':'#122b33';
    ctx.fillRect(90*i,0,89,40);
    drawSpirit(ctx,kind,i+1,45+i*90,37,2);
  }
  return canvas;
}
export function arenaView(stage,kind,s,move,fact) {
  const {arena:a}=s.quest;
  const {danger,sweep}=warning(s.quest);
  const foe=arenaNames[s.trial===3?'sky':kind];
  const alert=sweep?'Quét cả ba làn · Đỡ để phản công':'Đòn tới làn '+danger.map(i=>laneNames[i]).join(' và ');
  const canvas=surface(180,96,alert+' · Bạn ở làn '+laneNames[a.lane]);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#121f35';
  ctx.fillRect(0,0,180,96);
  for(let i=0;i<3;i++){
    const x=i*60;
    ctx.fillStyle=danger.includes(i)?'#733244':'#1d4648';
    ctx.fillRect(x+2,33,56,61);
    ctx.fillStyle=danger.includes(i)?'#ff996a':'#3d716b';
    for(let y=37;y<94;y+=8)ctx.fillRect(x+3,y,54,1);
    if (danger.includes(i)) {
      for(let n=0;n<5;n++) ctx.fillRect(x+21+n*2,38+n*2,18-4*n,2);
    }
  }
  ctx.save();
  ctx.translate(90,27);ctx.scale(-1,1);
  drawSpirit(ctx,s.trial===3?'crane':kind,2,0,0,1);
  ctx.restore();
  ctx.fillStyle='#f87171';
  ctx.fillRect(35,4,Math.round(110*a.boss/(5+2*s.trial)),3);
  drawSpirit(ctx,kind,s.path,30+a.lane*60,89,2);
  stage.append(canvas);
  fact(stage,foe+' · '+a.boss+' máu','Lượt '+(a.turn+1)+'/15',alert);
  fact(stage,'Làn '+laneNames[a.lane]+' · '+a.hp+' máu','Đánh −'+(1+a.charge),'Tránh làn đỏ để tích lực. Đỡ khi quét cả ba làn sẽ phản 1 sát thương. Hạ đối thủ trong 15 lượt.');
  if (a.lane>0) move('left','← Sang trái');
  if (a.lane<2) move('right','Sang phải →');
  move('guard','Đỡ');
  move('strike','Tấn công');
}
