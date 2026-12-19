const colors={
 tiger:[['52669a','cde4ff','fffbe5','ffc549'],['8f254b','ed5056','ffd097','ffc241']],
 deer:[['25795f','74de8d','fff5ac','ffae60'],['614cb0','bcaaff','f9fcff','7fffff']],
 crane:[['bb7043','ffd992','fffef0','ef4747'],['276898','5bcce7','e4feff','fcbb74']],
 kun:[['216692','37cfd2','bffff7','ffe372'],['463e89','8876df','f1dcff','78faff']]
};

// Four species × two paths, fourteen poses sampled from the mounted renderers.
let sheet,moon;
export function moonSheet() {
  if (!moon && typeof Image!=='undefined') {
    moon=new Image();
    moon.src=new URL('../../assets/mounts/nguyet-loc.webp',import.meta.url).href;
  }
  return moon;
}
export function spiritSheet() {
  if (!sheet && typeof Image!=='undefined') {
    sheet=new Image();
    sheet.src=new URL('../../assets/mounts/linh-anh.webp',import.meta.url).href;
  }
  return sheet;
}

export function drawSpirit(ctx,kind,path,x,y,scale=1,frame=0,atlas) {
  const lunar=kind==='deer' && path===2;
  atlas??=lunar?moonSheet():spiritSheet();
  const row=['crane','deer','tiger','kun'].indexOf(kind)*2+(path===2?1:0);
  if (!atlas?.naturalWidth || row<0) return;
  const w=Math.round(40*scale),h=Math.round(30*scale);
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const crop=lunar?[(8+frame%8)*192,312,192,156]:[(frame%14)*128,row*96,128,96];
  ctx.drawImage(atlas,...crop,Math.round(x-w/2),Math.round(y-h),w,h);
  ctx.restore();
}

export function drawLinkPulse(ctx,hero,project,time,reduced) {
  const pulse=hero.linkPulse;
  if (!pulse) return;
  const t=(time-pulse.start)/.65;
  if (t<0 || t>=1) return;
  const {kind,path}=pulse;
  const [x,y]=project(pulse.x,pulse.y);
  ctx.save();
  ctx.globalAlpha*=Math.min(1,(1-t)*3);
  if (!reduced) {
    ctx.fillStyle='#'+colors[kind][path===2?1:0][2];
    for(let j=0;j<24;j++) {
      const u=j/24,phase=u*Math.PI*2+t,r=9+t*22;
      let dx=Math.cos(phase)*r,dy=Math.sin(phase)*r*.55;
      if(kind==='tiger'){dx=(j%3-1)*7+Math.floor(j/3)*3-11;dy=Math.floor(j/3)*3-20+t*12;}
      if(kind==='deer') dy-=32*t;
      if(kind==='crane') {dx*=1.5;dy-=dx*.4;}
      ctx.fillRect(Math.round(x+dx),Math.round(y+dy),3,2);
    }
  }
  drawSpirit(ctx,kind,path,x,y-29-(reduced?0:Math.sin(t*Math.PI)*9),1.5,reduced?0:Math.floor(t*14));
  ctx.restore();
}
