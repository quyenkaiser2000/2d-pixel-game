import {canvas,clamp,ellipse} from '../engine/pixels.js';

// Coordinates refer to the standing pose in guardian.webp. Keep a transparent
// margin above the ears and to the left of the tail as they swing.
const width=448,height=272,pad=32,step=8;
const columns=width/step+1;
const rows=height/step+1;

function ease(value) {
  const u=clamp(value,0,1);
  return u*u*(3-2*u);
}

function joints() {
  const points=[];
  for(let row=0;row<rows;row++) for(let col=0;col<columns;col++) {
    const x=col*step,y=row*step-pad;
    const body=ease((210-y)/83);
    const tail=ease((180-x)/60)*ease((210-y)/48);
    const neck=ease((x-238)/92)*ease((119-y)/59);
    const mane=ease((318-x)/94)*ease((93-y)/57)*ease((x-145)/38);
    const chest=body*ease((x-145)/132);
    points.push({x,y,tail,neck,mane,chest,body});
  }
  return points;
}

// Keep the whole standing sprite intact and taper the breathing motion
// to zero above the paws.
function pose(points,uv,t) {
  const breath=Math.sin(t*2.3)+.16*Math.sin(t*4.6-.6);
  const tilt=.035*Math.sin(t*1.57);
  const cos=Math.cos(tilt)-1,sin=Math.sin(tilt);
  let index=0;
  for(const {x,y,tail,neck,mane,chest,body} of points) {
    const swing=.15*Math.sin(t*1.76+x*.006)+.038*Math.sin(t*3.52+y*.012);
    const tx=Math.cos(swing)-1,ty=Math.sin(swing);
    const wind=Math.sin(t*2.7+x*.022);
    uv[index++]=x+tail*((x-166)*tx-(y-126)*ty)
      +neck*((x-346)*cos-(y-68)*sin)-chest*breath*1.6+body*1.5*Math.sin(t*1.15);
    uv[index++]=y+pad+tail*((x-166)*ty+(y-126)*tx)
      +neck*((x-346)*sin+(y-68)*cos)+chest*breath*4+body*breath*1.2+mane*wind*5;
  }
}

// Sample the pose once per output pixel. Adjacent cells share vertices so
// motion never opens cracks or doubles outlines along transparent fur.
function render(source,out,uv) {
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
function glint(ctx,uv,x,y,r,color) {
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

export function createWolfPreview(image) {
  const layer=canvas(width,height),g=layer.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,0,0,width,height-pad,0,pad,width,height-pad);
  const source=g.getImageData(0,0,width,height).data;
  const output=g.createImageData(width,height);
  const points=joints(),uv=new Float32Array(points.length*2);
  return (ctx,x,y,time)=>{
    pose(points,uv,time);
    render(source,output.data,uv);
    g.putImageData(output,0,0);
    ctx.save();
    ctx.translate(x+21,y);
    ellipse(ctx,'#081b24a6',-8,0,106,14);
    ellipse(ctx,'#05152266',4,0,75,9);
    ctx.imageSmoothingEnabled=true;
    ctx.scale(.69,.69);
    ctx.translate(-260,-232-pad);
    ctx.drawImage(layer,0,0);
    ctx.globalCompositeOperation='lighter';
    glint(ctx,uv,375,65,10,'#ff9a2399');
    glint(ctx,uv,360,140,17+4*Math.sin(time*2.3-.6),'#53ff9580');
    ctx.restore();
  };
}
