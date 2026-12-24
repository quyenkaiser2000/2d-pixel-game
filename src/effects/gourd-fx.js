import {spellFrame} from './lotus-fx.js';
import {createTreasureArt,ease,span} from './treasure-art.js';

const art=createTreasureArt('hl',{bau:[128,128,8,64,64],bay:[288,136,4,274,68],quan:[360,300,6,180,202]});
export const loadGourdArt=art.load;
const leave=.1, dive=.4, coil=.36, full=.92, fade=1.1, high=112, length=.62*274;

// Rồng chỉ hiện đoạn đã chui ra khỏi miệng hồ lô và chưa lặn xuống đất.
function flight(g,t,x,y) {
  const reach=Math.hypot(x,y), nose=(reach+length)*span(t,leave,dive+.12);
  if (nose<=0 || nose>=reach+length) return;
  g.save();
  g.translate(x,y);
  g.rotate(Math.atan2(-y,-x));
  if (x>0) g.scale(1,-1);
  g.beginPath();
  g.rect(0,-60,reach,120);
  g.clip();
  art.cell(g,'bay',Math.floor(t*22)%8,1,.62,{x:nose});
  g.restore();
}

/* Xích Long Phún Hỏa: hồ lô trên đầu người dùng nghiêng miệng, rồng lửa lao ra, lặn xuống đất dưới chân mục tiêu rồi
   trồi lên quấn quanh từ đuôi tới đầu. Khúc thân ngang gối vẽ trước mục tiêu, phần còn lại vẽ phía sau. */
export function drawGourd(g,t,{reduced,layer,sx=0,sy=0}) {
  g.imageSmoothingEnabled=false;
  const frame=reduced ? 11 : spellFrame(t,coil,full,fade);
  const wrap=(y,h)=>{
    g.save();
    g.beginPath();
    g.rect(-190,y,380,h);
    g.clip();
    art.cell(g,'quan',frame,1,.92);
    if (t>=full && t<full+.16 && !reduced) {
      g.globalCompositeOperation='lighter';
      art.cell(g,'quan',11,.6*(1-(t-full)/.16),.92);
      g.globalCompositeOperation='source-over';
    }
    g.restore();
  };
  if (frame>=0 && layer!=='air') wrap(-190,172);
  if (layer==='ground') return;
  if (frame>=0) wrap(-18,122);
  if (reduced || t>=.72) return;
  // Người dùng đứng trùng mục tiêu thì lùi hồ lô sang bên để thấy đường bay.
  const x=Math.abs(sx)<40 ? sx-90 : sx, y=sy-high, side=x>0 ? -1 : 1;
  const tilt=side*(Math.PI/2+Math.atan2(high,Math.abs(x)))*ease(span(t,0,leave)), gone=span(t,.54,.72);
  flight(g,t,x,y);
  g.save();
  g.translate(x,y-10*gone);
  g.rotate(tilt);
  // Miệng hồ lô nằm ở gốc toạ độ, thân ở phía sau miệng.
  art.cell(g,'bau',Math.floor(t*20)%8,span(t,0,.08)*(1-gone),.6,{lift:-26});
  g.restore();
}
