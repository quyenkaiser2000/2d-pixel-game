import {graphics} from '../../engine/graphics.js';
import {arc,diamond,wash,TAU} from '../tong-mon/inlay-art.js';
import {bronze,carve,gold,ink,line,pearl,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {etch,jewel,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {polygon,randomFrom} from '../../engine/pixels.js';

const jade='#7affed';
const tier=(g,w,d,b,h,m)=>stoneCourse(g,0,w,d,Math.min(w*.4,d*.7),b,h,m);

function steel(g,x,y,a,h,w,accent){
  g.save();g.translate(x,y);g.rotate(a);
  const neck=-h+3*w;
  shape(g,[[-w*.65,0],[-w,neck],[0,-h],[w,neck],[w*.65,0]],'#243549',2);
  polygon(g,tint(g,0,-h,0,0,pearl,'#7196a6','#36475f'),[[-w*.6,0],[-w+1,neck],[0,-h],[0,0]]);
  const edge=[[0,-h],[w,neck],[w*.65,0],[w*.47,0],[w*.65,neck]];
  polygon(g,tint(g,0,neck,0,0,'#effbfb','#608694','#263d51','#698593'),edge);
  polygon(g,'#d4e5de',[[-w*.65,0],[-w,neck],[0,-h],[-w*.7,neck],[-w*.47,0]]);
  line(g,[[w*.6,0],[w-1,neck],[0,-h]],'#97b5be',1.1);
  if(h>100){
    line(g,[[-w*.65,neck-3],[0,neck+15],[w*.65,neck-3]],ink,2.6);
    line(g,[[-w*.65,neck-3],[0,neck+15],[w*.65,neck-3]],gold,1.2);
    const rng=randomFrom(391+x*26+y);
    for(let i=0;i<21;i++){
      const u=(rng()-.5)*w*1.33,v=neck*.56-rng()*h*.31;
      line(g,[[u,v],[u-1,v+1+rng()*4]],i%2?'#132436a1':'#e7e9c899',.87);
    }
  }
  line(g,[[0,-5],[0,neck]],ink,w*.45);
  line(g,[[0,-5],[0,neck]],accent,1.3);
  diamond(g,0,neck+6,w*.36,w*.8,gold);
  diamond(g,0,neck+6,w*.2,w*.45,accent);
  for(const d of [-1,1]){
    const wing=[[0,0],[d*w*1.4,-7],[d*w*2,-17],[d*w*1.75,0],[0,8]];
    shape(g,wing,'#394256',1.6);line(g,wing.slice(0,3),gold,1.6);
  }
  jewel(g,0,1,5,7,accent);
  g.restore();
}

// The backrest meets the dais at its rear edge. The darker inset on
// the horizontal seat shares the chamfers of the courses beneath it.
function dais(g){
  stoneCourse(g,0,142,68,36,0,8,schist);
  tier(g,135,62,8,13,bronze);tier(g,129,59,13,31,schist);
  tier(g,120,54,31,36,bronze);tier(g,101,49,36,61,schist);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    line(g,[[3,-27],[66,-27],[84,-34]],ink,7);
    line(g,[[3,-26],[66,-26],[84,-33]],gold,1);
    for(let i=0;i<3;i++){
      const x=8+i*18;
      etch(g,[[x,-19],[x+6,-13],[x+16,-13],[x+16,-17],[x+12,-17]]);
    }
    line(g,[[0,10],[72,10],[110,-8]],'#203347',6);
    line(g,[[0,9],[72,9],[110,-9]],gold,1);
    g.restore();
  }
  jewel(g,0,-17,6,8,jade);
  tier(g,93,46,61,66,bronze);
  tier(g,88,42,66,68,['#152738','#23354a','#131f2e','#203446','#cb9f64']);
  wash(g,0,-79,87,19,'#040c1bff');
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    line(g,[[1,-54],[46,-54],[73,-67],[64,-75]],'#c79a61',1.25);
    etch(g,[[17,-66],[25,-61],[48,-61],[56,-65],[42,-69],[35,-66]]);
    g.restore();
  }
  for(const r of [22,18])arc(g,0,-65,r,r*.46,0,TAU,r===22?gold:'#648e98',1.1);
  diamond(g,0,-65,14,6,'#638a92');diamond(g,0,-65,8,3,gold);
}

const seat=carve(410,318,48,g=>{
  wash(g,0,-146,181,150,'#071329ed');
  for(const r of [100,92,77])arc(g,0,-130,r,r,0,TAU,r===92?gold:'#465f75',r===92?2:8);
  // Two outward fans frame a second course of closely set upright blades.
  for(const d of [-1,1]){
    for(let i=6;i>=0;i--)steel(g,d*(48+i*6),-91+i*7,d*(.18+.105*i),183-i*7,9+i%3,i%2?gold:jade);
    for(let j=0;j<5;j++)steel(g,d*(17+17*j),-75,d*.04*j,194-j*17,8,'#82b4bd');
  }
  steel(g,0,-83,0,217,16,jade);
  shape(g,[[-86,-55],[-76,-152],[0,-204],[76,-152],[86,-55]],'#172539',4);
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=d*(20+i*15);
      line(g,[[x,-64],[x,-171+i*10]],'#354963',10);
      line(g,[[x-3,-65],[x-3,-171+i*10]],'#658797',1);
    }
    line(g,[[0,-202],[d*75,-151],[d*80,-60]],gold,3);
    line(g,[[0,-193],[d*68,-147],[d*71,-60]],'#709ca5',2);
  }
  for(const [r,c] of [[31,gold],[28,ink],[22,'#547584'],[18,ink],[13,jade]])diamond(g,0,-151,r,r*1.44,c);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    for(let j=0;j<3;j++){
      const x=10+j*15,y=-130-j*1.5;
      line(g,[[x,y+8],[x+13,y+21],[x+13,-95]],ink,6);
      line(g,[[x,y+8],[x+13,y+21],[x+13,-95]],gold,1.6);
    }
    etch(g,[[13,-139],[30,-129],[49,-138],[36,-151],[31,-146]]);
    g.restore();
  }
  dais(g);
  for(const d of [-1,1]){
    g.save();g.translate(d*99,2);
    tier(g,22,38,32,82,schist);tier(g,25,42,82,89,bronze);
    tier(g,23,37,89,99,schist);jewel(g,0,-69,9,15,jade);
    for(let i=-1;i<=1;i++)steel(g,i*13,-101,i*.11,48-10*Math.abs(i),5,jade);
    g.restore();
  }
  for(let j=-4;j<=4;j++)jewel(g,j*18,2,4,6,j%2?gold:jade);
});

export function drawThrone(g,t,charge){
  seat(g,0,0);
  const accent='#'+[122+133*charge,255-126*charge,237-198*charge].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  if(graphics.light){
    g.save();g.globalAlpha*=.6+charge*.32+.07*Math.sin(t*3);
    wash(g,0,-151,83,107,accent+'99');
    for(const d of [-1,1])wash(g,d*102,-134,90,142,accent+'64');
    g.restore();
  }
  g.save();g.globalAlpha*=charge;
  for(const d of [-1,1]){
    for(let i=0;i<7;i++){
      const a=d*(.18+.105*i),x=d*(48+i*6),y=-91+i*7,h=147-i*7;
      line(g,[[x+Math.sin(a)*74,y-Math.cos(a)*74],[x+Math.sin(a)*h,y-Math.cos(a)*h]],'#ff9848',2);
    }
    jewel(g,d*99,-67,8,13,'#ff842b');
  }
  diamond(g,0,-151,13,19,'#ff882e');diamond(g,0,-151,6,12,'#fff3af');
  line(g,[[0,-204],[0,-248]],'#ff8b3e',3);
  g.restore();
}

export function drawPillar(g){
  tier(g,24,22,0,5,schist);tier(g,20,18,5,24,schist);
  tier(g,23,21,24,27,bronze);tier(g,24,22,27,31,schist);
  jewel(g,0,-7,4,6,jade);
}
