import {detailLine,ellipse,pixel,polygon} from '../../engine/pixels.js';

export const TAU=Math.PI*2;

export function path(ctx,points,closed=true) {
  ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
  if(closed) ctx.closePath();
}

// At .5 neighbouring quadratic segments share their tangent at the midpoint.
// Shorter transitions retain points on carved details such as horns and leaves.
export function contour(g,points,closed=false,round=.5) {
  const n=points.length;
  g.beginPath();
  if(closed) g.moveTo((points[0][0]+points[n-1][0])/2,(points[0][1]+points[n-1][1])/2);
  else g.moveTo(...points[0]);
  for(let i=closed?0:1;i<(closed?n:n-1);i++) {
    const [x,y]=points[i],[a,b]=points[(i+n-1)%n],[u,v]=points[(i+1)%n];
    if(round<.5) g.lineTo(x+(a-x)*round,y+(b-y)*round);
    g.quadraticCurveTo(x,y,x+(u-x)*round,y+(v-y)*round);
  }
  if(closed) g.closePath();
  else g.lineTo(...points[n-1]);
}

export function outline(ctx,points,color,width=1,closed=true) {
  path(ctx,points,closed);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

export function beveled(x,y,rx,ry,cut) {
  return [[x-rx+cut,y-ry],[x+rx-cut,y-ry],[x+rx,y-ry+cut],[x+rx,y+ry-cut],
    [x+rx-cut,y+ry],[x-rx+cut,y+ry],[x-rx,y+ry-cut],[x-rx,y-ry+cut]];
}

// Gradient của wash luôn nằm trong ô đơn vị (đã scale theo rx, ry), nên mỗi màu chỉ cần
// tạo một lần rồi dùng lại thay vì tạo mới hàng chục gradient mỗi khung hình.
const washGradients=new Map();
export function wash(ctx,x,y,rx,ry,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(rx,ry);
  let gradient=washGradients.get(color);
  if(!gradient) {
    gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'transparent');
    // Màu tính theo thời gian có thể sinh nhiều giá trị: giữ bộ nhớ đệm nhỏ.
    if(washGradients.size>=256) washGradients.clear();
    washGradients.set(color,gradient);
  }
  ctx.fillStyle=gradient;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

export function arc(ctx,x,y,rx,ry,start,end,color,width=1) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,start,end);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

export function diamond(ctx,x,y,rx,ry,color) {
  polygon(ctx,color,[[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]]);
}

export function sealInlay(ctx,x,y,rx,ry,colors,ticks=8) {
  const [stone,edge,metal,light]=colors;
  ellipse(ctx,stone,x,y,rx,ry);
  arc(ctx,x,y,rx,ry,0,TAU,edge,3);
  arc(ctx,x,y,rx-2,ry-2,0,TAU,metal,1.3);
  arc(ctx,x,y,rx*.76,ry*.76,0,TAU,metal);
  for(let i=0;i<ticks;i++) {
    const a=i*TAU/ticks,dx=Math.cos(a),dy=Math.sin(a);
    const px=x+dx*rx,py=y+dy*ry;
    detailLine(ctx,px,py,x+dx*rx*.80,y+dy*ry*.80,metal);
    diamond(ctx,x+dx*rx*.87,y+dy*ry*.87,4,3,light);
  }
}

export function poolGlints(ctx,x,y,rx,ry,random,count,color) {
  for(let i=0;i<count;i++) {
    const a=random()*TAU,r=Math.sqrt(random());
    const px=x+Math.cos(a)*r*rx,py=y+Math.sin(a)*r*ry;
    const length=3+random()*16;
    pixel(ctx,px,py,length,1,color);
    if(i%5===0) pixel(ctx,px+length*.45,py-1,2,1,'#e3f2d59a');
  }
}

export function cloudMark(ctx,x,y,size,color) {
  const points=[[-1,.3],[-.78,0],[-.50,0],[-.32,-.34],[.06,-.36],
    [.25,-.70],[.69,-.61],[.89,-.32],[.68,-.06],[.37,-.16],[.34,-.34],[.53,-.37]];
  outline(ctx,points.map(([a,b])=>[x+a*size,y+b*size]),color,1.4,false);
}

export function landingInlay(ctx,landing) {
  const {x,y,w,h,exits}=landing;
  const pine=exits[0]<exits[1];
  const cx=pine?exits[0]+3:x+w/2,cy=y+h/2-3;
  const border=beveled(x+w/2,cy,w/2-12,h/2-13,9);
  outline(ctx,border,'#365552',3);
  outline(ctx,border,'#d4bd83');
  for(const side of [-1,1]) {
    const end=side<0?x+30:x+w-30;
    const start=cx+side*34;
    outline(ctx,[[start,cy-3],[end-side*8,cy-3],[end,cy],[end-side*8,cy+3],[start,cy+3]],
      '#41645c',2,false);
    for(let px=start+side*12;side*(end-px)>8;px+=side*23) {
      diamond(ctx,px,cy,5,3,'#876e49');
      diamond(ctx,px,cy,3,2,'#e1c488');
    }
  }
  ellipse(ctx,'#192d35',cx,cy+1.5,36,14);
  ellipse(ctx,'#30494b',cx,cy,36,14);
  for(const r of [35,27,25]) arc(ctx,cx,cy,r,r*.39,0,TAU,r===27?'#172735':'#c8a36a',1);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24,c=Math.cos(a),s=Math.sin(a);
    outline(ctx,[[cx+28*c,cy+10.9*s],[cx+34*c,cy+13.3*s]],'#162834',.85,false);
    if(i%3===0) {
      diamond(ctx,cx+31*c,cy+12*s,4,2.4,'#ca9c63');
      diamond(ctx,cx+31*c,cy+12*s,2,1.3,'#99e8c5');
    }
  }
  ellipse(ctx,'#143436',cx,cy,24,9);
  if(pine) {
    outline(ctx,[[cx-2,cy+7],[cx+1,cy+2],[cx-1,cy-4]],'#e4bd75',1.5,false);
    for(let i=0;i<3;i++) {
      const py=cy-6+i*4,r=7+i*4;
      for(const side of [-1,1]) {
        const branch=[[0,-1],[r*.4,0],[r,2],[r*.55,2.5],[r*.7,3.5],[2,2]];
        outline(ctx,branch.map(([u,v])=>[cx+side*u,py+v]),'#e0ba74',.95,false);
      }
    }
  } else {
    cloudMark(ctx,cx-3,cy+3,13,'#ecd59c');
    arc(ctx,cx+6,cy-2,6,4,3.5,TAU,'#9de6ce',1);
    outline(ctx,[[cx+2,cy+5],[cx+9,cy+5],[cx+14,cy+1],[cx+19,cy+1]],'#dcbd78',1,false);
  }
}
