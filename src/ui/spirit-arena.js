import {arenaNames,laneNames,warning} from '../characters/spirit-arena.js';
import {drawSpirit,spiritSheet,moonSheet} from '../characters/spirit-sprites.js';

function surface(width,height,label) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  canvas.style.cssText='width:100%;height:auto;image-rendering:pixelated;grid-column:1/-1;border-radius:5px';
  canvas.role='img';
  canvas.setAttribute('aria-label',label);
  return canvas;
}
function animate(canvas,kind,paint) {
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let request,last=-100,visible=false;
  function tick(now) {
    if (!canvas.isConnected) { observer.disconnect(); return; }
    if (now-last>=65 || reduced.matches) {
      last=now;
      ctx.setTransform(2,0,0,2,0,0);
      paint(ctx,reduced.matches?0:Math.floor(now/78));
    }
    if (visible && !reduced.matches) request=requestAnimationFrame(tick);
  }
  const observer=new IntersectionObserver(([entry])=>{
    cancelAnimationFrame(request);
    visible=entry.isIntersecting;
    if (!canvas.isConnected) observer.disconnect();
    else if (visible) request=requestAnimationFrame(tick);
  });
  const sheets=kind==='deer'?[spiritSheet(),moonSheet()]:[spiritSheet()];
  Promise.allSettled(sheets.map(sheet=>sheet.decode())).then(()=>{if(canvas.isConnected) observer.observe(canvas);});
}
export function portraits(kind,paths) {
  const canvas=surface(360,132,paths.join(' · '));
  animate(canvas,kind,(ctx,frame)=>{
    for(let i=0;i<2;i++){
      const x=45+i*90;
      const sky=ctx.createRadialGradient(x,30,4,x,32,54);
      sky.addColorStop(0,i?'#634365':'#406663');
      sky.addColorStop(1,'#091827');
      ctx.fillStyle=sky;
      ctx.fillRect(90*i,0,90,66);
      drawSpirit(ctx,kind,i+1,x,66,2.2,frame);
    }
  });
  return canvas;
}
export function arenaView(stage,kind,s,move,fact) {
  const {arena:a}=s.quest;
  const {danger,sweep}=warning(s.quest);
  const foe=arenaNames[s.trial===3?'sky':kind];
  const alert=sweep?'Quét cả ba làn · Đỡ để phản công':'Đòn tới làn '+danger.map(i=>laneNames[i]).join(' và ');
  const canvas=surface(360,192,alert+' · Bạn ở làn '+laneNames[a.lane]);
  const backdrop=new Image();
  backdrop.src=new URL('../../assets/ui/character-creation-stage.webp',import.meta.url).href;
  animate(canvas,kind,(ctx,frame)=>{
    ctx.fillStyle='#121f35';
    ctx.fillRect(0,0,180,96);
    if (backdrop.naturalWidth) {
      ctx.globalAlpha=.6;
      ctx.drawImage(backdrop,0,0,180,96);
      ctx.globalAlpha=1;
    }
    for(let i=0;i<3;i++){
      const x=i*60;
      ctx.fillStyle=danger.includes(i)?'#892e3cbc':'#113e47a6';
      ctx.fillRect(x+2,33,56,61);
      ctx.fillStyle=danger.includes(i)?'#ff996a':'#3d716b';
      ctx.fillRect(x+2,33,56,1);
      ctx.fillRect(x+2,93,56,1);
      if (danger.includes(i)) {
        for(let n=0;n<5;n++) ctx.fillRect(x+21+n*2,38+n*2,18-4*n,2);
      }
    }
    ctx.save();
    ctx.translate(90,34);ctx.scale(-1,1);
    drawSpirit(ctx,s.trial===3?'crane':kind,2,0,0,1,frame);
    ctx.restore();
    ctx.fillStyle='#170f1c';
    ctx.fillRect(34,3,112,5);
    ctx.fillStyle='#f87171';
    ctx.fillRect(35,4,Math.round(110*a.boss/(5+2*s.trial)),3);
    drawSpirit(ctx,kind,s.path,30+a.lane*60,91,1.55,frame);
    for(let i=0;i<3;i++){
      ctx.fillStyle=i<a.hp?'#81efbf':'#0b1c28';
      ctx.fillRect(14+a.lane*60+i*11,87,10,3);
    }
  });
  stage.append(canvas);
  fact(stage,foe+' · '+a.boss+' máu','Lượt '+(a.turn+1)+'/15',alert);
  const actions=document.createElement('div');
  actions.className='spirit-actions';
  stage.append(actions);
  fact(stage,'Làn '+laneNames[a.lane]+' · '+a.hp+' máu','Đánh −'+(1+a.charge),'Tránh làn đỏ để tích lực. Đỡ khi quét cả ba làn sẽ phản 1 sát thương. Hạ đối thủ trong 15 lượt.');
  if (a.lane>0) actions.append(move('left','← Trái'));
  if (a.lane<2) actions.append(move('right','Phải →'));
  actions.append(move('guard','Đỡ'),move('strike','Tấn công'));
}
