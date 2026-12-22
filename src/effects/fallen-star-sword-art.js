import {Painter, WHITE, createFrame, hex} from './pixel-fx/painter.js';

const steel = ['#08121a','#112632','#203944','#32525c','#587580','#89a1a4','#bdcecb','#f2f0dc'].map(hex);
const bronze = ['#22181a','#4f3022','#805136','#b0804c','#e3b379','#fff0c4'].map(hex);
const ash = hex('#0a0e18');
const embers = bronze[5];

const silhouette = [[0,0],[-5,-10],[-9,-23],[-11,-51],[-12,-91],[-10,-104],[-5,-108],
  [5,-108],[10,-104],[12,-91],[11,-51],[9,-23],[5,-10]];

// Thân kiếm gồm vài chục mặt vát. Vẽ một lần cho mỗi mức sáng rồi chép điểm ảnh, thay vì tô lại mỗi khung hình.
const stamps = new Map(), heatSteps = 12;
function swordStamp(scale, step, reduced) {
  const key = `${scale}:${step}:${reduced}`;
  let stamp = stamps.get(key);
  if (stamp) return stamp;
  const side = Math.ceil(24*scale)+10, top = Math.ceil(152*scale)+12, below = 12;
  const frame = createFrame(2*side+1,top+below+1,-side,-top);
  paintSword(new Painter(frame),0,0,scale,1,step/heatSteps,reduced,0);
  const collect = layer => {
    const cells = [];
    layer.forEach((color,i)=>{ if (color) cells.push(i%frame.w+frame.ox,Math.floor(i/frame.w)+frame.oy,color); });
    return cells;
  };
  stamp = {color:collect(frame.color),light:collect(frame.light)};
  if (stamps.size>=40) stamps.clear();
  stamps.set(key,stamp);
  return stamp;
}

export function drawFallenStarSword(p, x, y, scale, alpha, heat, reduced, wobble=0, clipTop=-Infinity) {
  if (Math.abs(wobble)>.002) return paintSword(p,x,y,scale,alpha,heat,reduced,wobble);
  const {color,light} = swordStamp(scale,Math.round(Math.min(1,Math.max(0,heat))*heatSteps),reduced);
  const ox = Math.floor(x), oy = Math.floor(y);
  for (let i=0;i<color.length;i+=3) if (oy+color[i+1]>=clipTop) p.put(ox+color[i],oy+color[i+1],color[i+2],alpha);
  for (let i=0;i<light.length;i+=3) if (oy+light[i+1]>=clipTop) p.add(ox+light[i],oy+light[i+1],light[i+2],alpha);
}

// Điểm gốc ở mũi kiếm. Màu của kim loại nằm trong từng mặt vát; quầng chỉ ở ngấn lửa.
function paintSword(p, x, y, scale, alpha, heat, reduced, wobble) {
  p.place(x,y,false,wobble);
  const form = (vertices,color,opacity=1) =>
    p.poly(vertices.map(([u,v])=>[u*scale,v*scale]),color,alpha*opacity);
  const line = (ax,ay,bx,by,color,opacity=1) =>
    p.line(ax*scale,ay*scale,bx*scale,by*scale,color,alpha*opacity);

  form(silhouette,steel[0]);
  form([[-9.6,-95],[-7.6,-103],[0,-106],[.35,-5],[-7.5,-24],[-9.8,-54]],steel[4]);
  form([[0,-106],[8,-103],[10.8,-94],[9.2,-52],[7.7,-25],[.5,-5]],steel[2]);
  form([[-6.5,-102],[0,-105],[.35,-5],[-5.6,-26],[-7,-78]],steel[3]);
  form([[.25,-105],[4.9,-101],[5.5,-73],[4.5,-31],[.6,-8]],steel[1]);
  form([[.9,-103],[2.4,-99],[2.6,-58],[1.15,-40]],ash);

  // Vát cạnh bạc gấp ba mặt, có chỗ bắt sáng và chỗ sẫm theo góc.
  form([[-10.8,-91],[-9.1,-102],[-7.1,-103],[-9.1,-90],[-8.9,-57],[-7.4,-24],[-.6,-4],[-5.2,-11],[-8.5,-24],[-10.4,-53]],steel[6]);
  form([[8.9,-102],[10.8,-92],[10.4,-53],[8.5,-24],[5.2,-11],[.65,-4],[7.1,-24],[8.8,-54],[9.2,-93]],steel[4]);
  form([[-10.5,-89],[-9.5,-95],[-9,-54],[-7.7,-29],[-9,-43]],steel[7]);
  line(-8.2,-30,-5,-13,steel[7],.93);
  line(-5,-13,-.8,-4,steel[7],.72);
  line(9.7,-84,9,-59,steel[5],.8);
  line(8.9,-51,7.3,-29,steel[5],.70);
  line(0,-101,.2,-10,steel[6],.86);

  // Các vết rèn dài, chìm trong thân thép.
  for (const [ax,ay,bx,by,idx] of [
    [-8,-86,-5,-74,5],[-7,-68,-5.7,-54,4],[-6,-49,-4,-38,5],[-4.8,-27,-2.4,-18,5],
    [6.8,-83,5.1,-64,3],[6.6,-58,5.9,-43,3],[5.3,-41,3.9,-29,4],
    [-6.4,-93,-3.2,-91,5],[6.9,-75,8,-73,4],[-6,-61,-3,-59,4]
  ]) line(ax,ay,bx,by,steel[idx],.66);

  // Một rãnh đồng có ba dấu khắc, sáng thoáng qua khi kiếm rơi.
  line(-2.1,-97,-1.7,-31,bronze[1]);
  line(-1.8,-96,-1.45,-33,bronze[3],.74);
  for (const [i,ay] of [-88,-75,-63].entries()) {
    const u = -2, r = i===1 ? 3.3 : 2.45;
    form([[u,ay-r-1],[u+r,ay],[u,ay+r+1],[u-r,ay]],steel[1]);
    line(u-r+1,ay,u,ay-r,bronze[4],.78);
    line(u,ay-r,u+r-1,ay,heat>.55 ? embers : bronze[3],.9);
    line(u+r-1,ay,u,ay+r,bronze[2]);
    line(u,ay+r,u-r+1,ay,bronze[3]);
  }

  // Chuôi quấn sẫm và chắn tay cong, đúc thành hai cánh đồng nhỏ.
  form([[-4.4,-111],[-4.1,-138],[-2.9,-141],[3,-141],[4.2,-137],[4.2,-111]],ash);
  form([[-2.8,-112],[-2.8,-137],[2.3,-139],[3,-135],[2.8,-112]],steel[2]);
  for (let i=0;i<7;i++) {
    const yy = -115-3.15*i;
    line(-3.1,yy,2.9,yy-1.65,steel[i%3===0 ? 4 : 3],.92);
    line(-2.9,yy+1,2.5,yy-.5,ash,.84);
  }
  form([[-6,-140],[-4,-145],[0,-148],[4,-145],[6,-140],[2.8,-137],[-2.8,-137]],bronze[0]);
  form([[-4.4,-141],[-3,-144],[0,-147],[3,-144],[4.4,-141],[0,-139]],bronze[3]);
  form([[0,-145],[2.4,-142],[0,-140],[-2.4,-142]],steel[1]);
  line(-3.6,-143,0,-146,bronze[5],.95);
  line(0,-146,3.4,-143,bronze[4]);
  form([[-21,-115],[-13,-115],[-9,-112],[-4,-112],[0,-115],[4,-112],[9,-112],[13,-115],
    [21,-115],[15,-108],[8,-106],[6,-102],[-6,-102],[-8,-106],[-15,-108]],bronze[0]);
  form([[-19,-114],[-13,-114],[-9,-110],[-4,-110],[0,-114],[4,-110],[9,-110],
    [13,-114],[19,-114],[14,-110],[8,-108],[5,-104],[-5,-104],[-8,-108],[-14,-110]],bronze[2]);
  line(-19,-114,-13,-114,bronze[5],.86);
  line(-13,-114,-8,-110,bronze[4]);
  line(9,-110,13,-114,bronze[4]);
  line(13,-114,19,-114,bronze[5],.68);
  form([[0,-114],[5,-109],[0,-103],[-5,-109]],bronze[4]);
  form([[0,-112],[3,-109],[0,-106],[-3,-109]],steel[0]);
  line(-1.2,-110,0,-111,bronze[5]);
  line(0,-111,1.45,-109,bronze[4]);

  if (heat>.04) {
    const glow = alpha*heat;
    line(-7.7,-29,-.8,-4,WHITE,heat);
    line(-10,-89,-9.5,-61,steel[7],heat*.77);
    line(-1.8,-94,-1.6,-61,embers,heat*.71);
    if (!reduced) {
      p.glowLine(-8*scale,-28*scale,0,0,5*scale,steel[7],glow*.44);
      p.glow(-2*scale,-75*scale,6*scale,bronze[4],glow*.34);
      p.glow(0,0,9*scale,embers,glow*.62);
    }
  }
  p.place(0,0);
}
