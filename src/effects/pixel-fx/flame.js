import {hash} from './painter.js';

// Nhiễu mượt lưới 64x64 tính sẵn, để lửa xé rách tự nhiên mà không phải băm số ở từng điểm ảnh.
const size = 64;
const lattice = Float32Array.from({length:size*size},(_,i)=>hash(i,917)/4294967296);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x-xi, fy = y-yi;
  const sx = fx*fx*(3-2*fx), sy = fy*fy*(3-2*fy);
  const x0 = xi&63, x1 = xi+1&63, y0 = (yi&63)*size, y1 = (yi+1&63)*size;
  const a = lattice[y0+x0], b = lattice[y1+x0];
  return a+(lattice[y0+x1]-a)*sx+(b+(lattice[y1+x1]-b)*sx-a-(lattice[y0+x1]-a)*sx)*sy;
}

/* Ngọn lửa pixel: thân tụ ở gốc, lên cao thì nhiễu cuộn ngược xé thành nhiều lưỡi và đốm rời.
   Chân lửa xòe bám mặt đất; pinch thì chụm lại một điểm, dùng cho lửa bọc mũi kiếm.
   ramp gồm sáu màu từ rìa nguội tới lõi nóng trắng. */
export function flame(p, ramp, x, y, height, width, time, phase, alpha, pinch=false) {
  if (height<2 || width<1 || alpha<=0) return;
  const reach = width*1.75, coarse = 1/Math.max(3.2,width*.62), scroll = time*5.2+phase*7.3;
  p.shade(x-reach,y-height,x+reach,y+1,(px,py,o)=>{
    const u = (y-py)/height;
    if (u<0 || u>1) return;
    const dx = px-x, rise = (y-py)*coarse*.55;
    const n = noise(dx*coarse+phase*3,rise*-1+scroll)*.66+noise(dx*coarse*2.3-phase,rise*-2.2+scroll*1.9)*.34;
    const side = Math.abs(dx+(n-.5)*width*1.5*u)/(width*(1.12-.62*u)*(pinch ? Math.min(1,.12+Math.sqrt((y-py)/(width*1.5))) : 1));
    if (side>=1.25 || (!pinch && y-py<dx*dx/width*.42)) return;
    const heat = (1-side*side*.8)*(1.18-.98*u)+(n-.5)*(.45+1.5*u)-.10*u;
    if (heat<.20) return;
    o.c = ramp[heat>.94 ? 5 : heat>.74 ? 4 : heat>.53 ? 3 : heat>.34 ? 2 : 1];
    o.a = alpha*Math.min(1,.55+u*9);
  });
}
