const views = {
  1:'', 2:'-front', 3:'-front-diagonal', 4:'-rear-diagonal',
  '-1':'', '-2':'-rear', '-3':'-rear-diagonal', '-4':'-front-diagonal'
};
let images;
let wardImage, smoke;
const heads=new WeakMap();
const smokePieceWidth=18, smokePieces=9;

export function loadBodySpirits() {
  if (images || typeof Image==='undefined') return;
  images=new Map();
  for (const view of new Set(Object.values(views))) {
    const image=new Image();
    image.src=new URL(`../../assets/effects/ban-long-vuc-dragon${view}.webp`,import.meta.url).href;
    images.set(view,image);
  }
  wardImage=new Image();
  wardImage.src=new URL('../../assets/effects/kim-cuong-the-scales.webp',import.meta.url).href;
}

export function spiritImage(direction) {
  return images?.get(views[direction] ?? views[2]);
}

export function spiritFlipped(direction) {
  return direction<0 && direction!==-2;
}

function spiritHead(image) {
  if (typeof OffscreenCanvas==='undefined') return image;
  let head=heads.get(image);
  if (head) return head;
  const w=image.naturalWidth,h=Math.round(image.naturalHeight*.55);
  head=new OffscreenCanvas(w,h);
  const ctx=head.getContext('2d');
  ctx.drawImage(image,0,0,w,h,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h);
  for (let i=3;i<data.data.length;i+=4) {
    const alpha=data.data[i]/255;
    data.data[i]=Math.round(255*Math.min(.93,alpha*2.6+alpha**.72*.27));
  }
  ctx.putImageData(data,0,0);
  heads.set(image,head);
  return head;
}

export function drawSpiritHead(ctx, x, y, direction, width, alpha, angle=0) {
  const image=spiritImage(direction);
  if (!image?.naturalWidth || alpha<=0) return;
  const height=Math.round(image.naturalHeight*.55);
  const ratio=width/image.naturalWidth;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if (angle) ctx.rotate(angle);
  if (spiritFlipped(direction)) ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha*=alpha;
  ctx.drawImage(spiritHead(image),0,0,image.naturalWidth,height,
    -Math.round(width*.5),-Math.round(height*ratio*.66),Math.round(width),Math.round(height*ratio));
  ctx.restore();
}

// Unroll the lower portion of the original spirit into a texture for the moving body.
function smokeTexture() {
  if (smoke || typeof OffscreenCanvas==='undefined') return smoke;
  const image=spiritImage(1);
  if (!image?.naturalWidth) return;
  const w=image.naturalWidth,h=image.naturalHeight;
  const source=new OffscreenCanvas(w,h).getContext('2d');
  source.drawImage(image,0,0);
  const pixels=source.getImageData(0,0,w,h).data;
  const centers=Array.from({length:h},(_,y)=>{
    let sum=0, weighted=0;
    for (let x=0;x<w;x++) {
      const strength=pixels[(y*w+x)*4+3];
      sum+=strength;
      weighted+=x*strength;
    }
    return sum ? weighted/sum : w*.5;
  });
  smoke=new OffscreenCanvas(smokePieces*smokePieceWidth,54);
  const paint=smoke.getContext('2d'), texture=paint.createImageData(smoke.width,smoke.height);
  for (let x=0;x<smoke.width;x++) {
    const u=x/(smoke.width-1), row=Math.floor(h*(.46+u*.53));
    const across=(x%smokePieceWidth+.5)/smokePieceWidth;
    const edge=Math.min(1,Math.sin(Math.PI*across)*2.3);
    for(let y=0;y<smoke.height;y++) {
      const v=2*y/(smoke.height-1)-1;
      const col=Math.round(centers[row]+w*v*.36);
      if (col<0 || col>=w) continue;
      const src=(row*w+col)*4, dst=(y*smoke.width+x)*4;
      const alpha=pixels[src+3]/255;
      texture.data[dst]=pixels[src];
      texture.data[dst+1]=pixels[src+1];
      texture.data[dst+2]=pixels[src+2];
      texture.data[dst+3]=Math.round(234*Math.min(1,alpha**.55*1.65)*(1-v*v)*edge);
    }
  }
  paint.putImageData(texture,0,0);
  return smoke;
}

export function drawSpiritBody(ctx, points, {width, alpha, time=0, near, reduced=false}) {
  const texture=smokeTexture();
  if (!texture || points.length<2 || alpha<=0) return;
  const distance=[0];
  for (let i=1;i<points.length;i++) {
    distance.push(distance[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  }
  const length=distance.at(-1);
  if (length<2) return;
  const count=Math.max(2,Math.min(reduced?9:15,Math.ceil(length/13)));
  const step=length/count;
  let segment=1;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const base=ctx.globalAlpha;
  for (let i=0;i<count;i++) {
    const position=(i+.5)*step;
    while (distance[segment]<position) segment++;
    const a=points[segment-1],b=points[segment];
    const t=(position-distance[segment-1])/(distance[segment]-distance[segment-1]);
    if (near!==undefined && (t<.5?a[2]:b[2])!==near) continue;
    const u=i/count, angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const breath=reduced?0:Math.sin(time*12-i*1.6), drift=breath*width*.085;
    const x=a[0]+(b[0]-a[0])*t-Math.sin(angle)*drift, y=a[1]+(b[1]-a[1])*t+Math.cos(angle)*drift;
    const h=width*(1-.65*u), w=step*(.83+(i%3)*.055);
    const source=Math.floor(u*smokePieces)*smokePieceWidth;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(angle);
    ctx.globalAlpha=base*alpha*(1-.67*u)*(.94+.06*breath);
    ctx.drawImage(texture,source,0,smokePieceWidth,texture.height,-w/2,-h/2,w,h);
    ctx.restore();
  }
  ctx.restore();
}

export function drawWardScales(ctx,x,y,size,alpha,angle=0) {
  if (!wardImage?.naturalWidth || alpha<=0) return;
  const width=size*wardImage.naturalWidth/wardImage.naturalHeight;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if (angle) ctx.rotate(angle);
  ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha*=alpha;
  ctx.drawImage(wardImage,-width/2,-size/2,width,size);
  ctx.restore();
}
