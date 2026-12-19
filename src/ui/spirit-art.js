// Draw on the preview's logical pixel grid so the seal follows the mount at any viewport size.
const palette={tiger:['#ffb455','#fc6156'],crane:['#ffeaa2','#81edff'],deer:['#74ffb1','#bfa6ff'],con:['#7befff','#888dff']};
// Lift sparks behind the silhouette, leaving the existing floor artwork clear.
export function seal(ctx,kind,path,time,burst) {
  const tint=palette[kind][path===2?1:0];
  ctx.save();
  const age=1-burst;
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<32;i++){
    const u=age*1.4-(i%8)*.055;
    if (u<=0 || u>=1) continue;
    const x=Math.round(Math.sin(i*2.4)*(38+u*42)+6*Math.cos(time*3+i));
    const y=-Math.round(u*(72+i%6*13));
    const size=Math.ceil(3*Math.sin(Math.PI*u));
    ctx.globalAlpha=.8*Math.sin(Math.PI*u);
    ctx.fillStyle=tint;
    ctx.fillRect(x,y,1,size*4);
    ctx.fillRect(x-size,y+size,2*size+1,1);
    ctx.fillStyle='#fff8dc';
    ctx.fillRect(x,y,1,size);
  }
  ctx.restore();
}
