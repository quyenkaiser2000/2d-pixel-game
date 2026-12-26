import {smallSprite} from '../tong-mon/static-sprite.js';
import {diamond,outline,wash} from '../tong-mon/inlay-art.js';
import {pixel, polygon, randomFrom} from '../../engine/pixels.js';

// Động phủ vùi dưới cát, ngay phía bắc chỗ đứng. Hôm nào có cơ duyên thì cát trôi đi, lộ bậc đá; hôm khác chỉ còn gò cát.
const wide = 46, back = -76, lip = -18;

const entry=smallSprite(170,112,18,g=>{
  const rng=randomFrom(1873);
  function block(x,y,w,h){
    const cut=1+rng()*2;
    const face=[[x,y+cut],[x+cut,y],[x+w-1,y],[x+w,y+2],[x+w-1,y+h],[x+1,y+h]];
    polygon(g,'#613622',face.map(([u,v])=>[u+1,v+2]));
    polygon(g,rng()<.5?'#b97444':'#c68754',face);
    polygon(g,'#854526',[face[2],face[3],face[4],[x+w-3,y+h-2]]);
    outline(g,face.slice(0,3),'#ffda8d',1.3,false);
    for(let i=0;i<w;i++)pixel(g,x+2+rng()*(w-4),y+2+rng()*(h-4),1+rng(),.7,i%2?'#8c482e89':'#ffe4a575');
  }
  wash(g,4,-45,76,49,'#6a351d9c');
  wash(g,1,lip,69,9,'#76411fc4');
  polygon(g,'#281922',[[-49,lip],[49,lip],[47,back],[-47,back]]);
  const treads=['#da9c62','#bf7745','#925337','#733e2b','#532c25','#392123'];
  for(let i=0;i<6;i++){
    const y=lip-i*8,w=44-i*3;
    polygon(g,treads[i],[[-w,y],[w,y],[w-3,y-7],[-w+3,y-7]]);
    pixel(g,-w+3,y-7,w*2-6,1,i<3?'#ffca82':'#a46136');
    pixel(g,i%2?-w*.4:w*.5,y-6,1,6,'#4a242488');
  }
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    polygon(g,'#663828',[[26,-69],[47,-75],[47,lip],[43,lip]]);
    for(let i=0;i<4;i++)block(42,-72+14*i,12,13);
    block(39,-28,18,11);
    block(39,-76,18,9);
    for(let i=0;i<3;i++)diamond(g,48,-38-i*10,2,3,'#693628');
    g.restore();
  }
  for(let i=0;i<7;i++)block(-56+i*16,-86,15.6,12);
  block(-59,-90,118,5);
  polygon(g,'#613325',[[-10,-89],[10,-89],[6,-71],[0,-67],[-6,-71]]);
  diamond(g,0,-79,7,9,'#ffcd77');
  diamond(g,0,-79,5,7,'#275352');
  diamond(g,0,-79,2,4,'#a8ffec');
  for(let n=0;n<56;n++){
    const x=(n%2?1:-1)*(44+rng()*24),y=-12-rng()*66;
    pixel(g,x,y,1+rng()*3,1,n%3?'#984e2e8f':'#ffe198bc');
  }
});

// Đụn cát thấp: mép lượn, sáng ở sườn tây bắc, thoải dần vào nền.
function drift(g, x, y, rx, ry, seed) {
  const random = randomFrom(seed), lumps = Array.from({length:24}, () => .88 + random() * .2);
  const shape = (scale, dx, dy) => lumps.map((lump, i) => { const a = i / 24 * Math.PI * 2; return [x + dx + Math.cos(a) * rx * lump * scale, y + dy + Math.sin(a) * ry * lump * scale]; });
  polygon(g, '#9c6f3f55', shape(1.08, 2, 3));
  polygon(g, '#c99a5e', shape(1, 0, 0));
  polygon(g, '#d6a96c', shape(.82, -rx * .06, -ry * .14));
  polygon(g, '#e0b67b', shape(.52, -rx * .16, -ry * .28));
  for (let i = 0; i < rx * .5; i++) pixel(g, x + (random() - .5) * rx * 1.5, y + (random() - .5) * ry * 1.2, 1 + random() * 3, 1, i % 2 ? '#b88a52' : '#ecc68c');
}

export function drawSunkenStairs(g, {x, y}, time, still, open) {
  g.save();
  g.translate(x, y);
  if (!open) {
    // Góc lanh tô đá còn nhô khỏi gò cát.
    drift(g, 0, -42, 56, 21, 11);
    polygon(g, '#6b4630', [[-27, -40], [-23, -57], [7, -62], [13, -47], [9, -38]]);
    polygon(g, '#b98556', [[-23, -57], [7, -62], [13, -54], [-17, -48]]);
    polygon(g, '#8f6140', [[-17, -48], [13, -54], [13, -46], [9, -38], [-17, -36]]);
    pixel(g, -10, -46, 1, 8, '#6b4630');
    drift(g, -14, -34, 30, 8, 12);
    drift(g, 20, -33, 24, 6, 13);
    g.restore();
    return;
  }
  entry(g,0,0);
  wash(g,0,-79,20,25,'#ffce735e');
  g.save();
  g.globalAlpha=still ? .65 : .65+.16*Math.sin(time*1.8);
  wash(g,0,back+14,37,19,'#ff931e66');
  g.restore();
  // Cát còn đọng hai bên miệng bậc, chảy dần xuống.
  drift(g, -wide - 9, lip + 1, 25, 9, 21);
  drift(g, wide + 11, lip - 6, 21, 10, 22);
  drift(g, wide + 1, back - 7, 19, 6, 23);
  if (!still) for (let i = 0; i < 12; i++) {
    const t = (time * (.5 + i % 3 * .14) + i * .37) % 1;
    g.globalAlpha = Math.sin(t * Math.PI) * .8;
    pixel(g, wide - 10 - t * 6 - i % 4 * 3, back + 2 + t * 34, 1, 3, '#f1cf94');
    // Kiếm ý bay lên thành đốm sáng.
    pixel(g, -32 + i * 23.7 % 64, back + 30 - t * 70, 1, 5, '#ffeab0');
  }
  g.restore();
}

// Thanh kiếm gãy cắm bên miệng động, hôm nào cũng thấy: khung thứ ba trong assets/story/dong-phu.webp.
export function drawBrokenSword(g, sheet, {x, y}) {
  if (!sheet) return;
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, 2 * 264, 0, 264, 272, x - 27, y - 52, 54, 55.6);
  g.restore();
}
