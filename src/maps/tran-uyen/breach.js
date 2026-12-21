import {pixel} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';

// A shallow curtain behind the lintel. Keep the threshold and silhouettes readable.
export function drawBreach(g,p,time){
  g.save();
  g.translate(p.x,p.y);
  wash(g,0,-38,150,119,'#b9105e93');
  wash(g,0,-6,106,29,'#ff4e307d');
  for(let h=0;h<80;h+=2){
    const a=h*.105+time*2.7;
    const x=Math.round(Math.sin(a)*4+Math.sin(2.7*a)*2);
    const span=Math.round(7+Math.sin(a*1.4)*4+Math.cos(a*3)*2);
    const c=Math.round(34+Math.sin(a*.7)*3);
    pixel(g,-c,-h,2*c,2,'#230c29');
    for(const s of [-1,1]){
      pixel(g,s*c-2,-h,4,2,'#9c2556');
      pixel(g,s*(c-3)-1,-h,2,2,'#ec5867');
    }
    pixel(g,x-span,-h,span*2,2,'#941446');
    pixel(g,x-span*.5,-h,span,2,'#ec3854');
    pixel(g,x-1,-h,3,2,'#ffbc79');
  }
  for(let i=0;i<56;i++){
    const h=(i*17+time*(10+i%11))%118;
    const x=(i%2?1:-1)*(12+i*67%112)+9*Math.sin(i+h*.06);
    g.globalAlpha=1-h/118;
    pixel(g,x,-h,1+i%3,2+i%5,i%2?'#ffa149':'#fc6064');
  }
  g.restore();
}

// Each frame has its own ground contact and trunk pivot in the atlas.
const frames=[
  [14,10,604,590,311,548],[655,172,574,414,164,365],
  [10,646,605,586,296,505],[636,811,607,402,304,327]
];
export function drawRelic(g,p,atlas,viewer,shadow=false){
  const [sx,sy,w,h,ax,ay]=frames[p.variant];
  const k=p.w/w,dx=viewer.x-p.x,dy=p.y-viewer.y;
  g.save();
  g.translate(p.x,p.y);
  if(shadow)g.filter="brightness(0)";
  g.scale(p.s,1);
  if(dy>0&&dy<ay*k&&Math.abs(dx)<p.w*.43)g.globalAlpha=.41;
  g.drawImage(atlas,sx,sy,w,h,-ax*k,-ay*k,p.w,h*k);
  g.restore();
}
