import {playCombatCue} from '../effects/combat-sound.js';

// Pixel coordinates, anchored to the furnace mouth. Time is in seconds.
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const fire={bronze:'#ff9d30',ember:'#ff4736',jade:'#19ebff'};
export const hues={ha:'#f2fcff',trung:'#4effac',thuong:'#c085ff',cuc:'#ffbf32'};
const sheets=new Map();
function potImage(id) {
  if (!sheets.has(id)) {
    const img=new Image();
    img.src=new URL('../../assets/ui/alchemy/'+id+'.webp',import.meta.url);
    sheets.set(id,img);
  }
  return sheets.get(id);
}
const ready=img=>img?.complete && img.naturalWidth>0;
const round=Math.round;

function paint(ctx,t,out,batch,pot,items,pill) {
  const w=ctx.canvas.width,x0=round(w/2),flame=fire[pot]??fire.bronze;
  const reveal=out>=0,success=reveal && batch.success;
  const color=success?hues[batch.quality]??hues.ha:flame;
  const heat=(.24+.76*ease(t/1.75))*(1-ease(out/.42));
  const shake=round(heat*heat*1.6*Math.sin(t*68));
  const mouth=70+round(heat*Math.cos(t*49));
  const img=potImage(pot);
  ctx.clearRect(0,0,w,144);
  ctx.save();
  ctx.translate(x0+shake,mouth);
  function pixel(x,y,c,size=1) {
    ctx.fillStyle=c;
    ctx.fillRect(round(x),round(y),size,size);
  }
  function glow(x,y,r,c,a) {
    if (a<=0 || r<=0) return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c+'00');
    ctx.globalAlpha=clamp(a);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
  }
  function star(x,y,r,c) {
    for(let j=-r;j<=r;j++){
      pixel(x+j,y,c);pixel(x,y+j,c);
    }
    pixel(x,y,'#fffbe5');
  }
  function oval(x,y,rx,ry,c) {
    for(let j=-ry;j<=ry;j++) {
      const d=round(rx*Math.sqrt(1-(j/ry)**2));
      ctx.fillStyle=c;ctx.fillRect(round(x)-d,round(y)+j,2*d+1,1);
    }
  }
  function icon(image,x,y,size) {
    if (ready(image)) ctx.drawImage(image,round(x-size/2),round(y-size/2),size,size);
  }
  // Trimmed stone plinth beneath the feet.
  oval(0,49,66,9,'#100f19');oval(0,46,65,9,'#94502d');
  oval(0,44,65,9,'#f6c673');oval(0,44,63,8,'#21332f');
  glow(0,9,93,flame,heat*.85);
  for(let i=0;i<42;i++) {
    const f=(i*.618+t*(.37+i%4*.093))%1;
    ctx.globalAlpha=Math.sin(f*Math.PI)*heat;
    pixel((i%2?-1:1)*(20+i*17%48)+6*Math.sin(i+t*4),40-f*98,i%3?flame:'#fff6bb',1+i%2);
  }
  ctx.globalAlpha=1;
  // The backs of the two trails pass behind the furnace.
  function trails(front) {
    if (!heat) return;
    for(let i=0;i<2;i++) for(let j=0;j<110;j++){
      const a=t*6+i*Math.PI-j*.026;
      if ((Math.sin(a)>0)!==front) continue;
      const r=72-22*heat+j*.2;
      const x=Math.cos(a)*r,y=Math.sin(a)*r*.27+15-j*.22;
      ctx.globalAlpha=heat*(1-j/110);
      pixel(x,y,flame,3);pixel(x,y,'#fff5ca',1);
      if (j===0) star(x,y,4,'#fff9ca');
    }
    ctx.globalAlpha=1;
  }
  trails(false);
  if(ready(img)) {
    const frame=Math.floor(t*12)%8;
    // Quench the animated fire on failure, keeping the metal body.
    const crop=reveal && !success?49:0;
    if(crop) ctx.filter='brightness(62%) saturate(50%)';
    ctx.drawImage(img,frame*128,crop,128,128-crop,-43,-34+crop*.68,87,(128-crop)*.68);
    ctx.filter='none';
  }
  trails(true);
  // The ingredient paths terminate at the mouth before the lid settles.
  items.forEach((item,i)=>{
    const delay=i*.075, u=clamp((t-delay)/.57);
    if (u<=0 || u>=1) return;
    const dx=(i%2?-1:1)*Math.min(w*.39,90+i*11);
    const pos=v=>[dx*(1-v),-Math.sin(v*Math.PI)*(32+6*(i%3))+9*(1-v)];
    for(let j=1;j<22;j++){
      const [x,y]=pos(Math.max(0,u-j*.012));
      ctx.globalAlpha=(1-j/22)*.8;pixel(x,y,'#ffd681',2);
    }
    ctx.globalAlpha=1;
    const [x,y]=pos(u);
    glow(x,y,21,'#ffcc6a',.65);
    icon(item,x,y,round(23*(1-ease((u-.7)/.3))));
  });
  const lid=ease((t-.67)/.32)*(1-ease(out/.2));
  if(lid>0) {
    ctx.globalAlpha=lid;
    const y=round(-36*(1-lid));
    oval(0,y,21,4,'#4e2323');oval(0,y-2,20,3,'#ffc35b');
    oval(0,y-4,16,4,'#743727');oval(0,y-6,12,2,'#ffc35b');
    oval(0,y-10,5,5,'#6b291b');oval(0,y-10,4,4,flame);
    star(0,y-11,2,'#fffbd0');ctx.globalAlpha=1;
    glow(0,y,35,flame,heat*.6);
  }
  if(t>.87 && !reveal) {
    for(let i=0;i<5;i++) for(let j=0;j<58;j++){
      const f=(i/5+t*.65-j*.0025)%1;
      const a=i*2.4+t*3-j*.013;
      ctx.globalAlpha=(1-j/58)*Math.sin(f*Math.PI)*heat;
      pixel(Math.cos(a)*78*(1-f),-57*(1-f)-7, j<6?'#ffffcf':flame,j<9?2:1);
    }
    ctx.globalAlpha=1;
  }
  if(success) {
    const open=ease(out/.52),height=-32*open;
    glow(0,height,91,color,.75);glow(0,height,52,'#fffee2',1-open);
    const rare=batch.quality==='cuc';
    // Golden lotus silhouette, petals unfold from the centre outward.
    if (rare) for(let i=-4;i<=4;i++){
      const theta=i*.36*open;
      for(let j=0;j<37;j++){
        const d=Math.sin(j*Math.PI/37)*6;
        for (const sign of [-1,1]){
          const x=j*Math.sin(theta)+sign*d*Math.cos(theta);
          const y=2-j*Math.cos(theta)+sign*d*Math.sin(theta);
          ctx.globalAlpha=open*.84;pixel(x,y,'#ffdf72',2);
          ctx.globalAlpha=open*.34;pixel(x*.83,y,'#ff8928',2);
        }
      }
    }
    for(let i=0;i<(rare?46:24);i++){
      const a=i*2.4,r=open*(29+i*23%58)+out*14;
      const x=Math.sin(a)*r,y=height+Math.cos(a)*r*.52;
      ctx.globalAlpha=clamp(Math.sin(out*4+i)*.36+.63);
      star(x,y,i%4?1:3,color);
    }
    ctx.globalAlpha=1;
    for(let i=0;i<batch.count;i++){
      const offset=i-(batch.count-1)/2;
      const x=offset*39*open,y=height+Math.abs(offset)*9*open+Math.sin(out*7+i)*2;
      glow(x,y,26,color,1);
      icon(pill,x,y,round((batch.count>1?34:42)*(open+.19*Math.sin(open*Math.PI))));
      if (open>.8) star(x-11,y-11,4,'#fffbc4');
    }
  } else if(reveal) {
    glow(0,0,56,'#ff461a',1-out*4);
    for(let i=0;i<28;i++){
      const f=clamp((out-i*.016)/.68);
      ctx.globalAlpha=Math.sin(f*Math.PI)*.85;
      const x=(i%7-3)*(3+3*f)+Math.sin(i+out*6)*5;
      oval(x,-f*53,round(4+f*8),round(4+f*6),['#202334','#474354','#766566'][i%3]);
      pixel(x*2,18-f*36,i%2?'#e56837':'#c4ada0',2);
    }
  }
  ctx.restore();
}

export function startBrew(hearth,items,pill,pot,skip) {
  const canvas=hearth.querySelector('canvas'),label=hearth.querySelector('.brew-phase');
  const ctx=canvas.getContext('2d');
  const start=performance.now(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame,batch,release,resolve,stopped=false;
  const done=new Promise(end=>resolve=end);
  const dialog=hearth.closest('dialog');
  const stop=()=>{
    stopped=true;
    cancelAnimationFrame(frame);
    delete hearth.dataset.brewing;
    dialog?.removeEventListener('close',stop);
    skip.removeEventListener('change',stop);
    resolve();
  };
  function draw(now) {
    if (skip.checked || motion.matches || !hearth.offsetWidth) return stop();
    const t=(now-start)/1000;
    if(batch && t>=1.85) release??=t;
    const out=release===undefined?-1:t-release;
    if(out>=1.05) return stop();
    const width=Math.round(144*hearth.clientWidth/hearth.clientHeight);
    if(canvas.width!==width) canvas.width=width;
    ctx.imageSmoothingEnabled=false;
    const phase=out>=0?(batch.success?batch.burst?'Bạo đan':'Thành đan':'Luyện thất bại'):
      t<.9?'Khai lò':t<1.85?'Ngưng đan':'Chờ kết quả';
    if (label.textContent!==phase) label.textContent=phase;
    paint(ctx,t,out,batch,pot,items,pill);
    frame=requestAnimationFrame(draw);
  }
  hearth.dataset.brewing='';
  playCombatCue('brew');
  if (!skip.checked && !motion.matches) hearth.scrollIntoView({block:'nearest',behavior:'instant'});
  dialog?.addEventListener('close',stop,{once:true});
  skip.addEventListener('change',stop,{once:true});
  draw(start);
  return {stop,finish(result){
    if (!result || stopped) stop();
    else batch=result;
    return done;
  }};
}
