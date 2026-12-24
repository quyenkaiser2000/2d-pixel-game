import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {frames} from './atlas.js';

/* Vẽ cảnh vật cắt từ co-vat.webp. Vật cao che nhân vật thì mờ đi. */
const signs=new Map([[true,['KIẾM TRỦNG',15]],[false,['KHÓA KIẾM MÔN',11.5]]]);
export const frameOf=p=>frames[p.kind][p.variant%frames[p.kind].length];

export function covers(p,x,y) {
  if (p.kind==='sword' || p.kind==='lamp') return false;
  const [,,w,h]=frameOf(p), depth=p.y-y;
  if (depth<=2 || depth>h-14) return false;
  const dx=Math.abs(x-p.x);
  // Dưới vòm cổng vẫn thấy người, chỉ hai trụ và xà ngang mới che.
  if (p.kind==='gate') return dx<w/2+10 && (dx>112*p.size || depth>150*p.size);
  return dx<w/2+6;
}

export function drawProp(g,p,image,time,{cover=0,charge=0}={}) {
  const [x,y,w,h,foot]=frameOf(p), size=p.kind==='gate'?p.size:1;
  g.save();
  g.translate(p.x,p.y);
  if (graphics.shadows && p.kind!=='gate') {
    g.fillStyle='#070912'; g.globalAlpha=.34;
    g.beginPath(); g.ellipse(p.kind==='sword'?7:12,0,w*.42,Math.max(3,Math.min(18,w*.13)),0,0,Math.PI*2); g.fill();
    g.globalAlpha=1;
  }
  if (cover) g.globalAlpha=1-.68*cover;
  if (image?.naturalWidth) {
    g.save();
    if (p.flip) g.scale(-1,1);
    g.drawImage(image,x,y,w,h,Math.round(-foot*size),Math.round((3-h)*size),Math.round(w*size),Math.round(h*size));
    g.restore();
  }
  if (p.kind==='gate') {
    const [line,letter]=signs.get(p.y>2000);
    g.font=gameFont(Math.round(letter*size)); g.textAlign='center';
    g.fillStyle='#160c10'; g.fillText(line,0,(-h+50)*size+1);
    g.fillStyle='#ffe3a0'; g.fillText(line,0,(-h+50)*size);
  }
  const flame={lamp:[0,-54,30],forge:[14,-62,92],gate:[0,-h*size+12,38]}[p.kind];
  if (flame && graphics.light) {
    const [u,v,r]=flame, beat=1+.12*Math.sin(time*3.1+p.x)+.06*Math.sin(time*7.7+p.y);
    const light=g.createRadialGradient(u,v,0,u,v,r*beat);
    light.addColorStop(0,'#7ff5e066'); light.addColorStop(1,'#2aa7b000');
    g.globalCompositeOperation='lighter';
    g.fillStyle=light; g.fillRect(u-r*1.3,v-r*1.3,r*2.6,r*2.6);
  }
  // Cự kiếm quanh đài sáng lên khi Vạn Kiếm Khôi tỉnh dậy.
  if (charge && p.kind==='great') {
    g.globalCompositeOperation='lighter';
    g.globalAlpha=charge*(.3+.16*Math.sin(time*2.4+p.x*.02));
    const beam=g.createLinearGradient(0,-h,0,0);
    beam.addColorStop(0,'#5ae0d500'); beam.addColorStop(.5,'#5ae0d599'); beam.addColorStop(1,'#d6fff200');
    g.fillStyle=beam; g.fillRect(-w*.24,-h,w*.48,h);
  }
  g.restore();
}
