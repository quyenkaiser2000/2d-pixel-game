const artworkFiles={
  line:'kim-phong-tram.webp',
  heal:'thanh-moc-hoi-nguyen.webp',
  area:'han-thuy-an.webp',
  'cone-e':'hoa-chuong/e.webp',
  'cone-se':'hoa-chuong/se.webp',
  'cone-s':'hoa-chuong/s.webp',
  'cone-sw':'hoa-chuong/sw.webp',
  'cone-w':'hoa-chuong/w.webp',
  'cone-nw':'hoa-chuong/nw.webp',
  'cone-n':'hoa-chuong/n.webp',
  'cone-ne':'hoa-chuong/ne.webp',
  shield:'thach-giap-quyet.webp'
};

// Preload once across all map sessions. Each technique still has its procedural art while loading.
const images=new Map();
if (typeof Image==='function') {
  for (const [kind,file] of Object.entries(artworkFiles)) {
    const image=new Image();
    image.decoding='async';
    image.src=new URL(`../../assets/effects/linh-can/${file}`,import.meta.url).href;
    images.set(kind,image);
  }
}

export function drawSpiritArtwork(ctx,kind,{
  x,y,width,height,opacity,angle=0,tilt=1,anchorX=.5,anchorY=.5,portion='full',reveal=1
}) {
  const image=images.get(kind);
  if (!image?.complete || !image.naturalWidth) return false;
  if (!(opacity>0 && width>0 && height>0 && reveal>0)) return true;

  const {naturalWidth,naturalHeight}=image;
  const scale=Math.min(width/naturalWidth,height/naturalHeight);
  const displayWidth=naturalWidth*scale*tilt;
  const displayHeight=naturalHeight*scale;
  const left=-displayWidth*anchorX, top=-displayHeight*anchorY;
  const seam=Math.round(naturalHeight*anchorY);
  const from=portion==='front' ? seam : 0;
  const to=portion==='back' ? seam : naturalHeight;
  const rows=to-from;
  if (rows<=0) return true;
  ctx.save();
  try {
    ctx.globalAlpha=Math.min(1,opacity);
    ctx.imageSmoothingEnabled=false;
    ctx.translate(x,y);
    ctx.rotate(angle);
    if (reveal<1) {
      const crop=displayWidth*reveal;
      ctx.beginPath();
      ctx.rect(left+displayWidth-crop,top,crop,displayHeight);
      ctx.clip();
    }
    ctx.drawImage(image,0,from,naturalWidth,rows,left,top+from*scale,displayWidth,rows*scale);
  } finally {
    ctx.restore();
  }
  return true;
}
