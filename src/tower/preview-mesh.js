import {canvas,clamp} from '../engine/pixels.js';

const step=8;

export function ease(value) {
  const u=clamp(value,0,1);
  return u*u*(3-2*u);
}

// Sample the pose once per output pixel. Adjacent cells share vertices so
// motion never opens cracks or doubles outlines along transparent fur.
function render(source,out,uv,width,height,columns) {
  for(let y=0;y<height;y++) {
    const row=Math.floor(y/step)*columns*2;
    const f=(y%step)/step;
    let dst=y*width*4;
    for(let i=row;i<row+(columns-1)*2;i+=2) {
      const next=i+columns*2;
      let u=uv[i]*(1-f)+uv[next]*f;
      let v=uv[i+1]*(1-f)+uv[next+1]*f;
      const du=(uv[i+2]*(1-f)+uv[next+2]*f-u)/step;
      const dv=(uv[i+3]*(1-f)+uv[next+3]*f-v)/step;
      for(let j=0;j<step;j++,u+=du,v+=dv,dst+=4) {
        if(u<0 || v<0 || u>=width-1 || v>=height-1) {
          out[dst+3]=0;
          continue;
        }
        const x0=Math.floor(u),y0=Math.floor(v);
        const a=(y0*width+x0)*4,b=a+width*4;
        const fx=u-x0,fy=v-y0;
        if(source[a+3]===255 && source[a+7]===255 && source[b+3]===255 && source[b+7]===255) {
          for(let c=0;c<3;c++) {
            const top=source[a+c]+fx*(source[a+4+c]-source[a+c]);
            const bottom=source[b+c]+fx*(source[b+4+c]-source[b+c]);
            out[dst+c]=top+fy*(bottom-top);
          }
          out[dst+3]=255;
          continue;
        }
        const wa=(1-fx)*(1-fy)*source[a+3],wb=fx*(1-fy)*source[a+7];
        const wc=(1-fx)*fy*source[b+3],wd=fx*fy*source[b+7];
        const alpha=wa+wb+wc+wd;
        out[dst+3]=alpha;
        if(alpha<.5) continue;
        for(let c=0;c<3;c++) {
          out[dst+c]=(source[a+c]*wa+source[a+4+c]*wb+source[b+c]*wc+source[b+4+c]*wd)/alpha;
        }
      }
    }
  }
}

// Find the screen position of an atlas detail in the animated grid.
function glint(ctx,uv,columns,pad,x,y,r,color) {
  let u=x,v=y+pad;
  for(let i=0;i<12;i++) {
    const col=Math.floor(u/step),row=Math.floor(v/step);
    const fx=u/step-col,fy=v/step-row;
    const a=2*(row*columns+col),b=a+columns*2;
    const sample=k=>(uv[a+k]*(1-fx)+uv[a+k+2]*fx)*(1-fy)
      +(uv[b+k]*(1-fx)+uv[b+k+2]*fx)*fy;
    u+=x-sample(0);
    v+=y+pad-sample(1);
  }
  light(ctx,u,v,r,color);
}

function light(ctx,u,v,r,color) {
  const glow=ctx.createRadialGradient(u,v,0,u,v,r);
  glow.addColorStop(0,color);
  glow.addColorStop(1,'transparent');
  ctx.fillStyle=glow;
  ctx.fillRect(u-r,v-r,2*r,2*r);
}

// Only the first standing pose is sampled. Build the joint weights and
// allocate the buffers once for the lifetime of this preview.
export function createPreviewMesh(image,width,height,pad,joint,pose) {
  const layer=canvas(width,height),g=layer.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0,width,height-pad,0,pad,width,height-pad);
  const source=g.getImageData(0,0,width,height).data;
  const output=g.createImageData(width,height);
  const columns=width/step+1,points=[];
  for(let y=-pad;y<=height-pad;y+=step) for(let x=0;x<=width;x+=step) {
    points.push(joint(x,y));
  }
  const uv=new Float32Array(points.length*2);
  return {
    draw(ctx,time) {
      pose(points,uv,time);
      render(source,output.data,uv,width,height,columns);
      g.putImageData(output,0,0);
      ctx.drawImage(layer,0,0);
    },
    glint(ctx,x,y,r,color) {
      glint(ctx,uv,columns,pad,x,y,r,color);
    }
  };
}
