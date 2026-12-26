import {arc,diamond,wash} from '../tong-mon/inlay-art.js';
import {ellipse} from '../../engine/pixels.js';
import {drawSluice} from '../../story/water-court.js';

// Tạ Hành canh nước, vẽ bằng scripts/bake-encounter-lords.py: hai khung 256x288, chân ở (128,276).
const height = 57, width = height * 256 / 288;
export function drawSwordsman(g, sheet, {x, y}, time, still) {
  if (!sheet) return;
  const frame = still ? 0 : Math.floor(time * 1.1) % 2;
  ellipse(g, '#15202888', x, y, 15, 5);
  g.save();
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sheet, frame * 256, 0, 256, 288, x - width / 2, y - height * 276 / 288, width, height);
  g.restore();
}

// Cửa van phụ dưới chân bậc đá, chỉ lộ ra khi nước sông đã rút. open: hôm nay Xà Quân đang ở trong, cửa hé và nước phun.
export function drawFloodGate(g,{x,y},time,still,open){
  g.save();
  g.translate(x,y);
  ellipse(g,'#0b1e28a6',1,1,43,8);
  if(open)wash(g,0,7,49,19,'#49c9c599');
  drawSluice(g,0,0,time,still,open ? .3 : 0,.6);
  // Oxidised bronze trim and stone footings match the bell on the riverbed.
  for(const d of [-1,1]){
    g.save();
    g.scale(d,1);
    for(let i=0;i<4;i++){
      const w=i===0||i===3?10:7,v=-7-i*10;
      g.fillStyle='#182636';g.fillRect(25,v,w+2,11);
      g.fillStyle=i%2?'#416068':'#4e696c';g.fillRect(26,v+1,w,8);
      g.fillStyle='#94ae9f';g.fillRect(26,v+1,w,1);
      g.fillStyle='#28424d';g.fillRect(26+w-2,v+2,2,7);
    }
    diamond(g,29,-16,2.6,5,'#d19e54');
    diamond(g,29,-16,1.4,2.6,open?'#ddffff':'#30434b');
    g.restore();
  }
  for(const [y,h,c] of [[-46,10,'#152330'],[-45,7,'#496367'],[-45,1,'#acc3ac'],[-41,1,'#c0985a']]){
    g.fillStyle=c;g.fillRect(-37,y,74,h);
  }
  diamond(g,0,-41,7,7,'#1c303c');
  diamond(g,0,-41,5.5,5.5,'#cf9a50');
  diamond(g,0,-41,4,4,open?'#78ffe3':'#305053');
  if(open){
    wash(g,0,-41,16,16,'#8ffff084');
    for(let i=0;i<3;i++){
      const f=(i/3+(still?0:time*.62))%1;
      g.globalAlpha=1-f;
      arc(g,0,5+f*6,21+f*15,3+f*5,.18,2.96,'#d5fff6',1);
    }
  }
  g.restore();
}
