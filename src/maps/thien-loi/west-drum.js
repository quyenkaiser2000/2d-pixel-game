import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {roof} from './palace.js';
import {west,strikeAge} from './hall-circuit.js';

const {sin,cos,PI}=Math;
const ink='#111027',gold='#eebb69',ivory='#fff3c5',amethyst='#ce9aff';
const night=['#2c3151','#47577b','#191835','#414b71','#97aacf'];
const slate=['#485574','#7083a8','#282a4b','#61749b','#c7d7ee'];
const brass=['#a06241','#df9f5a','#6f3940','#de9a50','#fff2ad'];
function gradient(g,x,y,u,v,...tones){
  const paint=g.createLinearGradient(x,y,u,v);
  tones.forEach((c,i)=>paint.addColorStop(i/(tones.length-1),c));
  return paint;
}
const gilt=(g,y,b)=>gradient(g,0,y,0,b,ivory,'#c8753d','#814237',gold,ivory,'#a86439');
const slab=(g,w,d,b,t,c)=>stoneCourse(g,0,w,d,Math.min(w*.44,d*.64),b,t,c);
function stroke(g,path,c,w=1){
  g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(path));
}
function plate(g,path,c,w=1.8){
  g.fillStyle=c;g.fill(new Path2D(path));
  if(w)stroke(g,path,ink,w);
}
function speckle(g,w,h){
  const rng=randomFrom(h);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<w*h/14;i++){
    g.fillStyle=i%3?'#150c2742':'#ecd8af5d';
    g.fillRect((rng()-.5)*w,19-rng()*h,.5+2*rng(),.6);
  }
}

function dais(g){
  slab(g,137,82,0,6,night);
  slab(g,134,78,6,11,slate);
  slab(g,128,71,11,15,brass);
  slab(g,126,70,15,36,night);
  mirrored(g,()=>{
    for(let i=0;i<3;i++){
      g.save();g.translate(15+i*26,9);
      etch(g,[[-13,0],[-8,0],[0,-6],[8,0],[4,3],[0,0],[2,-1]]);
      etch(g,[[-10,2],[0,6],[11,0],[14,0]]);
      g.restore();
    }
    stroke(g,'M85 -1L122 -19V-8L85 10Z','#b08863',1.2);
    stroke(g,'M91 2L101 -6L108 -7L116 -14',gold,1.6);
  });
  slab(g,132,76,36,41,slate);
  slab(g,132,75,41,43,brass);
  slab(g,130,74,43,47,night);
  ellipse(g,'#121327c9',0,-46,100,23);
  jewel(g,0,9,8,10,amethyst);
}

function pier(g,x){
  g.save();g.translate(x,0);
  slab(g,24,26,47,52,slate);
  slab(g,20,21,52,65,night);
  slab(g,22,23,65,69,brass);
  slab(g,18,18,69,74,slate);
  jewel(g,0,-49,5,6,amethyst);
  g.fillStyle=gradient(g,-14,0,14,0,ink,'#664763','#bd7b65','#67394e','#301631','#542338',ink);
  g.fillRect(-14,-241,28,168);
  for(const y of [-77,-145,-210]){
    slab(g,17,17,-y-4,-y+4,brass);
    slab(g,17,17,-y+4,-y+7,night);
    jewel(g,0,y+7,4.5,6,amethyst);
  }
  for(const y of [-80,-148]){
    g.save();g.translate(0,y);
    plate(g,'M0 -53L8 -39V-8L0 2L-8 -8V-39Z','#282449');
    stroke(g,'M0 -49L6 -37V-9L0 -2L-6 -9V-37Z',gold);
    stroke(g,'M2 -39L-3 -24L2 -26L-2 -10',ivory,1.7);
    g.restore();
  }
  for(let i=0;i<4;i++)slab(g,18+4*i,19+i,214+6*i,220+6*i,i%2?night:brass);
  g.restore();
}

// A horizontal axle seats in the two uprights. The barrel is viewed from
// above, so the far hoop clears the hide and its lacing follows the staves.
function barrel(g){
  const tone=gradient(g,-98,0,98,0,ink,'#784039','#d68750','#9d4a38','#4e2035','#201934',ink);
  g.save();g.translate(0,-131);g.scale(1,.875);
  for(const [y,r] of [[-43,91],[-23,100],[0,91]]){
    ellipse(g,tone,0,y,r,r);
    arc(g,0,y,r,r,0,TAU,ink,3);
    arc(g,0,y,r-3,r-3,PI,TAU,gold,2.1);
  }
  for(let i=0;i<24;i++){
    const a=PI+PI*i/24,b=a+PI/48;
    const stitches=[[91*cos(a),91*sin(a)-42],[99*cos(b),99*sin(b)-23],[91*cos(a),91*sin(a)]];
    outline(g,stitches,ink,4,false);
    outline(g,stitches,i<13?'#f7ce88':'#a56546',1.7,false);
  }
  const skin=g.createRadialGradient(-6,-11,7,0,0,93);
  for(const [f,c] of [[0,'#f7c3a0'],[.4,'#945069'],[.73,'#6d3460'],[.92,'#371e44'],[1,ink]])skin.addColorStop(f,c);
  ellipse(g,skin,0,0,92,92);
  for(const [r,c,w] of [[92,ink,5],[91,gilt(g,-90,90),3],[87,ink,5],[81,gold,2],[78,'#ffbd66',1],[68,'#42183e',3],[66,gold,1]]){
    arc(g,0,0,r,r,0,TAU,c,w);
  }
  for(let i=0;i<48;i++){
    g.rotate(TAU/48);
    ellipse(g,'#945039',86,0,3.4,3.4);
    ellipse(g,gold,85.3,-.45,2.6,2.6);
    ellipse(g,ivory,85,-1,1.3,1.3);
    if(i%2)etch(g,[[71,-9],[71,-3],[75,-3],[75,5],[71,5],[71,1],[73,1]]);
  }
  // Embossed guardian mask. Copper brows lead the eye to the thunder pearl.
  mirrored(g,()=>{
    const metal=gilt(g,-54,43);
    plate(g,'M2 -20Q19 -39 12 -58Q38 -47 23 -30Q38 -34 39 -50Q48 -34 29 -19L9 -8Z',metal);
    stroke(g,'M10 -20Q23 -34 17 -51M27 -24L39 -37',ivory,1.8);
    plate(g,'M0 -27Q10 -35 19 -22L53 -31L45 -14L58 -18Q57 5 37 9L48 12Q39 34 17 37L0 51Z',metal);
    plate(g,'M0 -19L13 -11L47 -26L39 -9L51 -12L32 9L38 14L17 25L0 19Z','#2e1d43');
    plate(g,'M7 0Q13 -9 39 -14Q27 6 7 0Z',amethyst,1.5);
    stroke(g,'M14 -3L32 -10',ivory,2.6);
    plate(g,'M2 8L24 5L19 12L33 15L28 33L18 32L0 40Z',metal);
    plate(g,'M18 22L34 19Q39 30 25 45Q29 29 18 22Z',ivory);
    stroke(g,'M20 19Q39 3 51 14C72 28 44 32 52 20',ink,4);
    stroke(g,'M20 18Q39 2 51 13C72 27 44 31 52 19',gold,2);
    scroll(g,9,50,1.2);
  });
  plate(g,'M0 -45L16 -16L0 10L-16 -16Z','#36234b');
  jewel(g,0,-17,10,18,amethyst);
  ellipse(g,ink,0,17,20,17);
  ellipse(g,gilt(g,0,32),0,17,17,15);
  ellipse(g,'#4f2442',0,17,14,12);
  plate(g,'M6 5L-8 19L0 18L-5 29L9 14L2 15Z',ivory,0);
  g.restore();
}

function crest(g){
  mirrored(g,()=>{
    plate(g,'M0 -304Q40 -307 57 -333L56 -321L76 -330Q67 -308 39 -306L49 -302Q22 -296 0 -299Z',gilt(g,-332,-298));
    plate(g,'M5 -304Q30 -311 52 -325L41 -314L63 -322Q46 -306 5 -304Z',ink,1);
    stroke(g,'M8 -305Q32 -311 50 -322',ivory,1.5);
    scroll(g,26,-310,1.25);
  });
  slab(g,23,16,303,310,night);
  slab(g,18,15,310,313,brass);
  plate(g,'M0 -360L17 -335L9 -311L0 -301L-9 -311L-17 -335Z',gilt(g,-360,-304));
  jewel(g,0,-334,11,22,amethyst);
  diamond(g,0,-334,2,15,ivory);
}

function bracket(g){
  plate(g,'M82 -164L120 -174L134 -166V-144L120 -136L82 -143Z',gilt(g,-172,-137));
  plate(g,'M93 -165L118 -171L129 -164V-146L118 -140L93 -144Z',night[0]);
  stroke(g,'M129 -164L134 -166M129 -146L134 -144M123 -168V-143',gold,1.2);
  jewel(g,111,-155,10,12,amethyst);
  plate(g,'M92 -53L26 -99L63 -102L102 -74L121 -78L123 -60Z',gilt(g,-103,-56));
  plate(g,'M56 -86L77 -88L105 -66L117 -70L116 -62L95 -59Z',night[2],1.1);
  stroke(g,'M78 -79L96 -64L104 -64L99 -68',ivory,1.2);
  scroll(g,96,-62,.94);
}

// Eyelets and gilt bronze bells are hung below the lip, in front of the side braces.
function bell(g){
  g.translate(163,-240);
  stroke(g,'M0 -6V12',ink,5);
  stroke(g,'M0 -6V12',gold,1.8);
  jewel(g,0,6,3,5,amethyst);
  plate(g,'M-12 32Q-7 27 -7 21Q-8 12 0 12Q8 12 7 21Q7 27 12 32Z',
    gradient(g,-9,0,10,0,'#6b3541',gold,ivory,'#a95735','#643749'));
  stroke(g,'M-7 21Q0 24 7 21M-8 26Q0 29 8 26','#593446',1.2);
  ellipse(g,ink,0,32,12,3);
  arc(g,0,32,10,2,0,TAU,gold,1);
  stroke(g,'M0 32V45',ink,3);
  stroke(g,'M0 32V45',gold,1.3);
  jewel(g,0,45,4,7,amethyst);
}

const drum=smallSprite(408,365,46,g=>{
  g.lineJoin='round';g.lineCap='round';
  dais(g);
  for(const s of [-1,1])pier(g,s*109);
  mirrored(g,()=>{
    bracket(g);
    plate(g,'M103 -214L152 -259L45 -245L89 -199Z',night[1]);
    stroke(g,'M95 -223L111 -228H127L142 -244',gold,3);
  });
  barrel(g);
  for(let i=0;i<3;i++)slab(g,146+6*i,19+i,219+7*i,226+7*i,i===1?brass:night);
  roof(g,-245,193,64,.52);
  mirrored(g,()=>bell(g));
  crest(g);
  speckle(g,408,380);
},{density:2.5});

function shaft(g){
  g.fillStyle=gradient(g,-8,0,8,0,ink,'#a68bb6','#643f61','#241c3b',ink);
  g.fillRect(-8,-114,16,115);
  for(let i=0;i<11;i++){
    const y=-73+i*5;
    outline(g,[[-7,y],[0,y+3],[7,y+2]],ink,2.7,false);
    outline(g,[[-7,y-1],[0,y+2],[7,y+1]],i%3?'#be8996':gold,1.5,false);
  }
  for(const b of [4,13,20,78,84]){
    slab(g,11,11,b,b+4,brass);
    if(b===4||b===84)slab(g,15,14,b-2,b+1,night);
  }
}
function hammerHead(g){
  // Broad impact cheeks extend in front of the inset centre band.
  slab(g,53,21,0,46,night);
  for(const s of [-1,1]){
    g.save();g.translate(s*45,0);
    slab(g,14,25,-3,49,brass);
    slab(g,12,24,-2,48,night);
    slab(g,9,20,48,51,slate);
    jewel(g,0,-12,6,15,amethyst);
    g.restore();
  }
  slab(g,26,26,-4,51,brass);
  slab(g,23,27,-3,52,night);
  slab(g,16,16,52,58,brass);
  slab(g,12,12,58,62,slate);
  mirrored(g,()=>{
    plate(g,'M0 14L25 10L35 -1L29 -15L38 -30L24 -21L18 -34L4 -25Z',gilt(g,-30,14));
    plate(g,'M6 9L26 4L19 -7L29 -21L12 -14Z',ink,1.3);
    stroke(g,'M14 4L24 0L18 -6L26 -16',ivory,1.3);
    stroke(g,'M34 -33L38 -37H51L56 -41M34 9L38 13H51L56 9',ivory,1.2);
    scroll(g,16,-25,1.08);
  });
  plate(g,'M0 -46L19 -14L0 22L-19 -14Z',gilt(g,-46,22));
  jewel(g,0,-14,14,26,amethyst);
  diamond(g,0,-14,3,13,'#fff5ea');
}
const hammer=smallSprite(170,225,24,g=>{
  g.lineJoin='round';g.lineCap='round';
  slab(g,56,40,0,6,night);
  slab(g,54,38,6,9,slate);
  slab(g,48,32,9,25,night);
  mirrored(g,()=>{
    etch(g,[[5,-4],[10,0],[21,0],[26,-3],[24,-6],[18,-6],[17,-4],[20,-3]]);
    stroke(g,'M30 -8L45 -15V-7L30 0Z','#cd985a');
  });
  slab(g,52,37,25,29,brass);
  slab(g,54,38,29,34,slate);
  for(const [r,c] of [[44,ink],[42,gold],[38,night[0]]])arc(g,0,-34,r,r*.35,0,TAU,c,1.4);
  for(const s of [-1,1])diamond(g,s*42,-34,6,3,ivory);
  slab(g,34,24,34,42,night);
  slab(g,29,21,42,45,brass);
  slab(g,23,19,45,52,night);
  jewel(g,0,-1,5,7,amethyst);
  ellipse(g,ink,0,-52,16,7);
  g.translate(0,-52);g.rotate(-.155);
  shaft(g);g.translate(0,-94);hammerHead(g);
  speckle(g,154,90);
},{density:2.5});

const shine=smallSprite(258,363,20,g=>{
  wash(g,0,-335,29,27,'#b693ffda');
  wash(g,0,-142,112,96,'#8346ff99');
  wash(g,0,-143,49,41,'#eda5ff99');
  wash(g,0,-115,24,25,'#fe884769');
  mirrored(g,()=>{
    stroke(g,'M16 -133L28 -139','#ffecd4',3);
    wash(g,21,-136,20,12,'#fb9fffbb');
    wash(g,112,-154,16,24,'#ed98ffad');
  });
},{density:1.5});
const contact=smallSprite(314,46,46,g=>{
  wash(g,9,0,148,46,'#0a0d23ed');
  ellipse(g,'#11122a82',2,3,133,40);
},{density:1});

// The storm clock hits the upper collector first. The drum responds before
// the pair of mallets, then the impulse passes into the court below them.
function resonance(t,delay){
  const d=strikeAge(west,t)-delay;
  return d<0?0:Math.exp(-4.2*d)*(.84+.16*cos(d*36));
}
function filament(g,t,x,y,u,v){
  const points=[];
  for(let i=0;i<=24;i++){
    const f=i/24,s=sin(f*PI);
    points.push([x+(u-x)*f+s*(6*sin(4.3*i+t*28)+3*cos(i+t*37)),
      y+(v-y)*f+4*s*cos(i*7+t*23)]);
  }
  outline(g,points,'#9760ff91',5,false);
  outline(g,points,'#f2dcff',1.45,false);
}
export function drawWestDrum(g,p,t,reduced,open,hero,age,power=1){
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows)contact(g,0,0);
  drum(g,0,0);
  if(graphics.light&&power>0){
    const impact=reduced?0:resonance(t,.07);
    g.globalCompositeOperation='lighter';
    const alpha=g.globalAlpha*power;
    g.globalAlpha=alpha*(.47+(reduced?0:.11*sin(t*2))+.42*impact);
    shine(g,0,0);
    const d=strikeAge(west,t)-.07;
    if(!reduced&&d>=0&&d<.85){
      g.globalAlpha=alpha*impact;
      mirrored(g,()=>filament(g,t,0,-334,110,-154));
      for(const lag of [0,.18]){
        const r=(d-lag)*154;
        if(r>0&&r<90){
          g.globalAlpha=alpha*(1-r/90);
          arc(g,0,-131,r,r*.875,0,TAU,'#ad77ff9e',8);
          arc(g,0,-131,r,r*.875,0,TAU,'#ffd6b8',2);
        }
      }
    }
  }
  g.restore();
}
export function drawWestHammer(g,p,t,reduced,open,hero,age,power=1){
  g.save();g.translate(p.x,p.y);
  if(graphics.shadows){
    g.save();g.scale(.43,.51);contact(g,0,0);g.restore();
  }
  if(p.flip)g.scale(-1,1);
  hammer(g,0,0);
  if(graphics.light&&power>0){
    const impact=reduced?0:resonance(t,.27);
    g.translate(0,-52);g.rotate(-.155);g.translate(0,-108);
    g.globalCompositeOperation='lighter';
    g.globalAlpha*=power;
    if(impact>.035){
      g.save();g.globalAlpha*=impact;
      mirrored(g,()=>filament(g,t+p.x,44,3,0,92));
      g.restore();
    }
    g.globalAlpha*=.44+(reduced?0:.12*sin(2*t+p.x))+.44*impact;
    wash(g,0,0,52,48,'#8c53ffcf');wash(g,0,0,20,29,'#f5acffcd');
    for(const s of [-1,1])wash(g,s*45,2,14,21,'#9763ffaf');
  }
  g.restore();
}
