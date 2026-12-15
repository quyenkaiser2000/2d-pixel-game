import {canvas,clamp} from '../../engine/pixels.js';

function isolateCanopies(image,w,h,{sourceWidth,sourceHeight,clusters,foliage}) {
  const body=canvas(w,h),ctx=body.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,w,h);
  const art=ctx.getImageData(0,0,w,h);
  const {data}=art;
  const sx=w/sourceWidth,sy=h/sourceHeight;
  const canopies=clusters.map(({pivot,patches,phase,reach})=>{
    const left=Math.max(0,Math.floor(Math.min(...patches.map(([x,,rx])=>x-rx))*sx));
    const top=Math.max(0,Math.floor(Math.min(...patches.map(([,y,,ry])=>y-ry))*sy));
    const right=Math.min(w,Math.ceil(Math.max(...patches.map(([x,,rx])=>x+rx))*sx));
    const bottom=Math.min(h,Math.ceil(Math.max(...patches.map(([,y,,ry])=>y+ry))*sy));
    const patch=canvas(right-left,bottom-top),layer=patch.getContext('2d');
    const cut=layer.createImageData(patch.width,patch.height);
    for(let py=top;py<bottom;py++) {
      for(let px=left;px<right;px++) {
        const i=(py*w+px)*4;
        if(!data[i+3]) continue;
        const x=px/sx,y=py/sy;
        let shape=0;
        for(const [cx,cy,rx,ry] of patches) {
          const distance=((x-cx)/rx)**2+((y-cy)/ry)**2;
          shape=Math.max(shape,clamp((1-distance)*3.3,0,1));
        }
        // Foliage carries most of the displacement; the wood holds the hinge steady.
        const red=data[i],green=data[i+1],blue=data[i+2];
        const leaf=foliage(red,green,blue);
        const distance=clamp(Math.hypot(x-pivot[0],y-pivot[1])/130,0,1);
        const alpha=Math.round(data[i+3]*shape*leaf*distance);
        if(!alpha) continue;
        const index=((py-top)*patch.width+px-left)*4;
        cut.data[index]=red;
        cut.data[index+1]=green;
        cut.data[index+2]=blue;
        cut.data[index+3]=alpha;
        data[i+3]-=alpha;
      }
    }
    layer.putImageData(cut,0,0);
    return {image:patch,left,top,x:pivot[0]*sx,y:pivot[1]*sy,phase,reach};
  });
  ctx.putImageData(art,0,0);
  return {body,canopies};
}

function createCanopyPainter(image,width,height,profile) {
  const w=Math.ceil(width*1.5),h=Math.ceil(height*1.5),padding=9;
  const sx=w/width,sy=h/height;
  const {wind=1,sway=1}=profile;
  let frame,paint,parts,lastTick,lastX,lastY,painted;
  function drawCanopies(time) {
    parts??=isolateCanopies(image,w,h,profile);
    paint.drawImage(parts.body,padding,padding);
    // The original alpha was divided between the layers. Add it back at the moving edges.
    paint.globalCompositeOperation='lighter';
    time*=wind;
    const gust=Math.sin(time*.93)*.66+Math.sin(time*.51+2.1)*.34;
    for(const {image,left,top,x,y,phase,reach} of parts.canopies) {
      const shake=Math.sin(time*2.14+phase)*.35+Math.sin(time*3.7+phase*1.29)*.13;
      const drift=(gust+shake)*reach;
      paint.save();
      paint.translate(padding+x+drift*2.65*sway,padding+y+Math.sin(time*1.74+phase)*1.18);
      paint.rotate(drift*.024*sway);
      paint.drawImage(image,left-x,top-y);
      paint.restore();
    }
    paint.globalCompositeOperation='source-over';
  }
  function clearPlayer(x,y) {
    paint.save();
    paint.translate(padding+x*sx,padding+(y-36)*sy);
    paint.scale(59*sx,80*sy);
    paint.globalCompositeOperation='destination-out';
    const edge=paint.createRadialGradient(0,0,.26,0,0,1);
    edge.addColorStop(0,'#000000ee');
    edge.addColorStop(.51,'#000000d9');
    edge.addColorStop(.80,'#00000044');
    edge.addColorStop(1,'#00000000');
    paint.fillStyle=edge;
    paint.fillRect(-1,-1,2,2);
    paint.restore();
  }
  return {
    paddingX:padding/sx,paddingY:padding/sy,
    render(target,left,top,time,reduced,playerX,playerY) {
      const tick=reduced?-1:Math.floor(time*30);
      const {a,b,c,d,e,f}=target.getTransform();
      const fw=w+2*padding,fh=h+2*padding;
      let x0=0,y0=0,x1=fw,y1=fh;
      if(a>0 && d>0 && !b && !c) {
        // Invert the final drawImage placement in the padded source grid.
        x0=Math.max(0,Math.floor((-e/a-left)*sx)+padding);
        y0=Math.max(0,Math.floor((-f/d-top)*sy)+padding);
        x1=Math.min(fw,Math.ceil(((target.canvas.width-e)/a-left)*sx)+padding);
        y1=Math.min(fh,Math.ceil(((target.canvas.height-f)/d-top)*sy)+padding);
        if(x1<=x0 || y1<=y0) return null;
      }
      if(tick===lastTick && playerX===lastX && playerY===lastY &&
        x0>=painted.x0 && y0>=painted.y0 && x1<=painted.x1 && y1<=painted.y1) return frame;
      if(!frame) {
        frame=canvas(fw,fh);
        paint=frame.getContext('2d');
        paint.imageSmoothingQuality='high';
      }
      const partial=(x1-x0)*(y1-y0)<fw*fh*.8;
      if(partial) {
        // Leave room for camera movement between two 30 Hz leaf updates.
        x0=Math.max(0,x0-14); y0=Math.max(0,y0-14);
        x1=Math.min(fw,x1+14); y1=Math.min(fh,y1+14);
        paint.save();
        paint.beginPath();
        paint.rect(x0,y0,x1-x0,y1-y0);
        paint.clip();
      } else {
        x0=y0=0; x1=fw; y1=fh;
      }
      paint.clearRect(x0,y0,x1-x0,y1-y0);
      if(reduced) paint.drawImage(image,padding,padding,w,h);
      else drawCanopies(tick/30);
      if(playerX!==undefined) clearPlayer(playerX,playerY);
      if(partial) paint.restore();
      painted={x0,y0,x1,y1};
      lastTick=tick;
      lastX=playerX;
      lastY=playerY;
      return frame;
    }
  };
}

export function sacredCanopySprite(image,{width,height,left,top},profile) {
  const mask=canvas(80,70),ctx=mask.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,mask.width,mask.height);
  const {data}=ctx.getImageData(0,0,mask.width,mask.height);
  function obscures(x,y) {
    const col=Math.floor((x-left)*mask.width/width);
    if(col<0 || col>=mask.width) return false;
    for(const lift of [7,20,32]) {
      const row=Math.floor((y-lift-top)*mask.height/height);
      if(row>=0 && row<mask.height && data[(row*mask.width+col)*4+3]>87) return true;
    }
    return false;
  }
  const canopy=createCanopyPainter(image,width,height,profile);
  function drawCanopyBody(target,x,y,time,reduced) {
    const inFront=y>=0 || !obscures(x,y);
    if(reduced && inFront) {
      target.drawImage(image,left,top,width,height);
      return;
    }
    const frame=canopy.render(target,left,top,time,reduced,
      inFront?undefined:Math.round(x-left),inFront?undefined:Math.round(y-top));
    if(!frame) return;
    const {paddingX,paddingY}=canopy;
    target.drawImage(frame,left-paddingX,top-paddingY,width+2*paddingX,height+2*paddingY);
  }
  return {image,w:width,h:height,anchor:top+height,spriteLeft:left,obscures,drawCanopyBody};
}
