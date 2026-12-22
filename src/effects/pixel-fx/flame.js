// Ngọn lửa pixel uốn theo thời gian. ramp gồm sáu màu từ rìa nguội tới lõi nóng trắng.
export function flame(p, ramp, x, y, height, width, time, phase, alpha) {
  if (height<2 || width<1 || alpha<=0) return;
  const reach = width*1.7;
  p.shade(x-reach,y-height,x+reach,y+1,(px,py,o)=>{
    const u = (y-py)/height;
    if (u<0 || u>1) return;
    const half = width*(1-u)**.62*(1+.17*Math.sin(u*10-time*23+phase))*Math.min(1,.25+Math.sqrt(u*6));
    const d = Math.abs(px-x-width*.6*u*Math.sin(u*6.5-time*15+phase))/half;
    if (!(d<1)) return;
    const heat = (1-d)*(1.12-.78*u);
    o.c = ramp[heat>.72 ? 5 : heat>.48 ? 4 : heat>.29 ? 3 : heat>.13 ? 2 : 1];
    o.a = alpha*Math.min(1,1.35-u*1.05);
  });
}
