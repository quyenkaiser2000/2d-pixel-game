// Draw on the preview's logical pixel grid so the seal follows the mount at any viewport size.
const palette={tiger:['#ffb455','#fc6156'],crane:['#ffeaa2','#81edff'],deer:['#74ffb1','#bfa6ff'],con:['#7befff','#888dff']};
const marks={
 tiger:['10001','11111','00100','11111','00100','11111'],
 crane:['10001','01010','10101','01110','00100','00100'],
 deer:['01010','11011','01010','01110','00100','00100'],
 con:['00100','01110','11011','10001','01010','00100']
};
export function seal(ctx,kind,path,time,burst) {
  if (!path && !burst) return;
  const colors=palette[kind];
  if (!colors) return;
  ctx.save();
  ctx.fillStyle=colors[path===2?1:0];
  const r=49+burst*18;
  for(let i=0;i<72;i++) {
    const angle=i*Math.PI/36+time*.34;
    ctx.globalAlpha=i%6===0 ? .96:.47;
    ctx.fillRect(Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r*.17),i%6===0?4:2,2);
  }
  marks[kind].forEach((row,y)=>[...row].forEach((dot,x)=>{
    if (dot==='1') ctx.fillRect(-7+x*3,-94+y*3+Math.round(2*Math.sin(time*2)),3,3);
  }));
  for(let i=0;i<(burst?40:8);i++){
    const u=(time*.45+i*.381966)%1;
    ctx.globalAlpha=Math.sin(Math.PI*u);
    ctx.fillRect(Math.round(Math.cos(i*2.4+time)*r),-Math.round(u*(55+burst*65)),2,3);
  }
  ctx.restore();
}
