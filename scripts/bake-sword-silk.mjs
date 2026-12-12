// Hand-keyed, indexed pixel cels for the two free layers behind a Kiếm Tu.
// Run from the repository root with Node and ImageMagick.
import {packWebp} from './sprite-pixels.mjs';
const looks=[
  ['171524 282338 47394b 73596a b49386', '1c1925 206062 57a78c c6deb3 fff0cd',.68,.74],
  ['150c1a 301121 602040 963550 d5747e', '181320 3b4751 707e7a bdc7ab e7ecc8',.94,.77],
  ['1a0e22 401736 722745 ad4364 ed9598', '29132c 763058 c05788 f29fbe ffe2e2',.96,.87],
  ['181327 231435 3b2442 644264 956586', '112032 095f60 19a893 7aeace f5dd89',1.04,1.18],
  ['191631 564777 8e7bb4 cbc5ee fbf7ff', '131334 112985 244ddf 4cafff b6f6ff',1.02,1.07]
];
// Each pose has independent length and two control points plus a curled tip.
// In the last poses the root is accelerating while the tail still drops.
const arcs=[
  [12,3,10,17,15,13],[13,4,10,16,16,12],[14,3,11,16,17,11],
  [13,2,12,15,18,10],[14,1,13,14,19,8],[13,0,15,13,20,7],
  [14,-1,15,11,21,7],[15,-2,16,10,23,6],[15,-3,17,9,24,4],
  [14,-4,18,8,25,3],[12,-4,20,6,26,1],[11,-5,21,4,27,-1]
];
const W=96,H=80,columns=arcs.length,width=W*columns,height=H*2*looks.length;
const pixels=Buffer.alloc(width*height*4);
function palette(colors) {
  return colors.split(' ').map(c=>Buffer.from(c+'ff','hex'));
}
for (const [look,[hair,silk,hairLength,silkLength]] of looks.entries()) {
  for (const [i,curve] of arcs.entries()) {
    for (const layer of [0,1]) {
      const colors=palette(layer ? silk : hair);
      const scale=layer ? silkLength : hairLength;
      const x0=i*W+90,y0=(look*2+layer)*H+16;
      const [x1,y1,x2,y2,x3,y3]=curve;
      function strand(dy,curl,lift,len,thickness) {
        const path=[];
        for (let n=0;n<=160;n++) {
          const u=n/160,v=1-u;
          const x=scale*len*(3*v*v*u*x1+3*v*u*u*x2+u**3*x3);
          const y=scale*len*(3*v*v*u*y1+3*v*u*u*(y2+curl)+u**3*(y3+lift))+
            dy*(1-v*v)+Math.sin((u*2-i/13)*Math.PI)*u*(layer?2:1.25);
          path.push({x:x0-2.65*x,y:y0+2.65*y});
        }
        // Paint overlapping strokes, then ink the silhouette. No filtering or alpha feather.
        for (const outline of [true,false]) {
          for (let n=0;n<path.length;n++) {
            const u=n/(path.length-1),{x,y}=path[n];
            const r=thickness*(layer ? .74+.22*Math.cos(u*8+i*.5) : (1-u)**.58);
            const radius=r+(outline ? 1.15:0);
            const first=Math.ceil(x-radius),last=Math.floor(x+radius);
            for(let px=first;px<=last;px++) for(let py=Math.ceil(y-radius);py<=y+radius;py++){
              if ((x-px)**2+(y-py)**2>radius*radius) continue;
              if (px<i*W || px>=(i+1)*W || py<y0-16 || py>=y0+64) throw Error('Silhouette out of cell');
              const fold=Math.cos(10*u-i*.28+dy*.35);
              let shade=(py-y)/r>.15 ? 1 : fold<-.46 ? 2:3;
              if ((py-y)/r<-.35 && fold>.65) shade=4;
              if (!layer && shade>=3 && fold<.28) shade--;
              colors[outline ? 0:shade].copy(pixels,4*(py*width+px));
            }
          }
        }
      }
      if (!layer) {
        strand(1,5,1,1,1.65);
        strand(-1,-2,-.6,.91,3.8);
        strand(-.3,1,-2,.72,2.3);
      } else {
        strand(0,1,1,.92,2.55);
      }
    }
  }
}
packWebp('assets/characters/kiem-tu-silk.webp',width,height,pixels);
