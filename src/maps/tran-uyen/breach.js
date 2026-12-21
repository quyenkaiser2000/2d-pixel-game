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

// Jagged, fire-scarred trunks. The spreading roots follow the contact shadow.
export function drawSnag(g,p){
  g.save();g.translate(p.x,p.y);g.scale(p.s*p.size,p.size);
  wash(g,0,0,54,14,'#170818ef');
  const branch=(points,w)=>{
    for(const [color,k,offset] of [['#110c1b',1.4,0],['#382134',1,0],['#96504c',.23,-.32]]){
      g.strokeStyle=color;
      for(let i=1;i<points.length;i++){
        const width=w*(1-(i-1)/points.length);
        g.lineWidth=width*k;
        g.beginPath();g.moveTo(points[i-1][0]+offset*width,points[i-1][1]);
        g.lineTo(points[i][0]+offset*width,points[i][1]);g.stroke();
      }
    }
  };
  g.lineCap='round';
  for(const s of [-1,1]){
    branch([[0,-14],[s*13,-3],[s*32,0],[s*42,6]],9);
    branch([[0,-14],[s*4,-2],[s*13,9],[s*21,11]],7);
  }
  branch([[0,-4],[-6,-31],[8,-63],[4,-86],[17,-103],[12,-126]],16);
  branch([[4,-52],[-22,-64],[-34,-89],[-52,-96],[-56,-109]],9);
  branch([[-28,-75],[-53,-73],[-68,-86]],4);
  branch([[6,-72],[32,-79],[45,-96],[68,-101]],8);
  branch([[39,-89],[34,-107],[42,-121]],4);
  branch([[10,-97],[-9,-111],[-13,-133],[-23,-139]],5);
  branch([[-6,-36],[19,-47],[33,-63]],6);
  for(let i=0;i<6;i++)pixel(g,-5+i,-30-i*2,2,3,'#ff653d');
  g.restore();
}
