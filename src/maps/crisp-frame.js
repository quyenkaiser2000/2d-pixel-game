// Work once at the source resolution. Enlarging a small crop into an
// intermediate smoothed canvas blurs the edges before the camera sees it.
export function crispFrame(ctx,w,h,strength){
  const pixels=ctx.getImageData(0,0,w,h),dst=pixels.data,src=dst.slice(),row=w*4;
  const offsets=[-row,row,-4,4,-row-4,-row+4,row-4,row+4];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*row+x*4;
    if(src[i+3]<128)continue;
    let weight=0,r=0,g=0,b=0;
    for(const offset of offsets){
      const j=i+offset;
      const a=src[j+3];
      weight+=a;r+=src[j]*a;g+=src[j+1]*a;b+=src[j+2]*a;
    }
    if(!weight)continue;
    // Limit contrast at ink outlines so no bright fringe appears on dark roofs.
    const delta=((src[i]-r/weight)*.3+(src[i+1]-g/weight)*.59+(src[i+2]-b/weight)*.11)*strength;
    const shift=Math.max(-42,Math.min(42,delta));
    dst[i]+=shift;dst[i+1]+=shift;dst[i+2]+=shift;
  }
  ctx.putImageData(pixels,0,0);
}
