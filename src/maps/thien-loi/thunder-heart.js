import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel,mirrored,scroll} from '../tong-mon/seal-stone-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {fracture,heartY} from './thunderstroke.js';

const {sin,cos,PI}=Math;
const ink='#10132f',gold='#ecb970',ivory='#fff0b5',ice='#9df7ff';
const line=(g,p,c,w)=>outline(g,p,c,w,false);
function plate(g,path,fill,edge=ink,w=2){
  const p=new Path2D(path);
  g.fillStyle=fill;g.fill(p);
  g.lineWidth=w;g.strokeStyle=edge;g.stroke(p);
}

// The dark edge is the shadow of the brass mounting, seen through the glass.
const glass=smallSprite(132,66,66,g=>{
  const stone=g.createRadialGradient(-19,-23,4,0,0,61);
  for(const [f,c] of [[0,'#6da0f0'],[.33,'#4348be'],[.62,'#272474'],[.81,'#11194e'],
    [.91,'#45369c'],[.965,'#54bdf4'],[1,'#dcffff']])stone.addColorStop(f,c);
  ellipse(g,ink,0,0,63,63);
  ellipse(g,stone,0,0,61,61);
  const rng=randomFrom(546);
  for(let i=0;i<210;i++){
    const a=rng()*TAU,r=Math.sqrt(rng())*54;
    ellipse(g,i%3?'#a7d7ff69':'#e2d0ffb5',cos(a)*r,sin(a)*r,rng()+.16,.67);
  }
  arc(g,0,0,57,57,3.29,5.52,'#b2eaff9e',1.6);
  arc(g,0,0,58,58,.07,1.63,'#cfb3ffbf',2.2);
  g.save();g.rotate(-.64);
  ellipse(g,'#d8fbff85',-4,-49,17,3.8);
  ellipse(g,'#faffffb5',-11,-48,6,1.7);
  ellipse(g,'#f9ffffa3',-26,-42,2.3,1.4);
  g.restore();
},{density:2.5});

// Curl successive bands up into the luminous eye. The outer filaments
// thin and fragment along the curvature of the sphere.
const vortex=smallSprite(120,60,60,g=>{
  const rng=randomFrom(9021);
  for(let i=0;i<85;i++){
    const start=i*TAU/3+rng()*.82,r0=4+rng()*27,r1=42+rng()*14;
    const edge=[];
    for(let k=0;k<=25;k++){
      const f=k/25,r=r0+(r1-r0)*f,a=start+r*.046+.05*rng();
      edge.push([cos(a)*r,sin(a)*r]);
    }
    line(g,edge,i%3?'#a07bff24':'#5dcfff47',.5+rng()*2.1);
  }
  wash(g,0,0,49,49,'#6ce5ffcf');
  wash(g,0,0,24,24,'#ceffffed');
},{density:2});

const cradle=smallSprite(222,56,98,g=>{
  g.lineJoin='round';
  const bronze=g.createLinearGradient(0,-44,0,85);
  for(const [f,c] of [[0,ivory],[.18,'#b57743'],[.37,'#754037'],[.63,gold],[.72,ivory],[.9,'#9d583a'],[1,gold]])
    bronze.addColorStop(f,c);
  mirrored(g,side=>{
    plate(g,'M0 58Q57 53 68 12L79 -5L76 10Q88 5 99 -21Q97 15 73 31L80 32Q53 65 8 73Z',bronze);
    plate(g,'M19 59Q55 48 71 18L87 8Q80 22 63 31L68 33Q50 54 19 59Z','#273664',ink,1.2);
    line(g,[[33,54],[55,40],[52,38],[65,31],[79,16]],'#96bbef',1.5);
    line(g,[[55,39],[68,16],[77,0]],side>0?gold:ivory,1.6);
    plate(g,'M38 47Q63 23 60 -1L66 -21L73 -14Q74 -31 92 -45Q78 -20 82 -12L68 9L66 24Z',bronze);
    line(g,[[49,38],[64,14],[65,-9],[69,-3],[79,-17],[87,-38]],ivory,1.6);
    plate(g,'M0 59Q42 56 55 29L58 36L71 23Q57 56 34 61L15 77L0 73Z','#243061');
    line(g,[[2,61],[32,54],[49,43],[57,41],[68,28]],ivory,1.6);
    line(g,[[7,71],[33,57],[40,56],[58,43]],gold,1.8);
    scroll(g,33,57,1.13);
    jewel(g,62,27,5.5,9,ice);
    jewel(g,25,58,4,5,'#c2b2ff');
  });
  plate(g,'M-26 49L-12 52L0 36L12 52L26 49L16 63L0 94L-16 63Z',bronze);
  plate(g,'M-14 60L0 40L14 60L0 83Z','#24335f');
  jewel(g,0,60,9.8,17,ice);
  diamond(g,0,60,2.8,10,'#fff');
},{density:2.5});

const aura=smallSprite(398,196,196,g=>{
  wash(g,0,0,198,196,'#562cff94');
  wash(g,0,0,115,110,'#595afaad');
  wash(g,0,0,82,82,'#42d9fff2');
},{density:1});

// The equatorial band is split at the two silhouettes. Both sides follow
// the same plane, with a slowly precessing normal and inset star sockets.
function band(g,t,near){
  const tilt=-.28+.18*sin(t*.52),r=107,h=36+9*sin(t*.7);
  g.save();g.rotate(tilt);
  const start=near?0:PI;
  for(const [offset,color,width] of [[2,ink,7],[2,'#8c5547',4],[0,gold,3],[-1,ivory,1.2]]){
    arc(g,0,offset,r,h,start,start+PI,color,width);
  }
  for(let i=0;i<24;i++){
    const a=i*TAU/24+t*.36;
    if((sin(a)>=0)!==near)continue;
    const x=cos(a)*r,y=sin(a)*h;
    if(i%4===0)jewel(g,x,y,6,8,i%8?ice:'#d5baff');
    else diamond(g,x,y,1.5,2.6,ivory);
  }
  g.restore();
}

const streams=Array.from({length:6},(_,i)=>fracture(0,0,55,0,673+i*213,.24));
function plasma(g,t,power){
  g.save();g.rotate(-t*.63);vortex(g,0,0);g.restore();
  g.save();g.lineJoin='round';
  for(let i=0;i<streams.length;i++){
    const a=i*TAU/6+.39*t+.35*sin(i+t*.87);
    const c=cos(a),s=sin(a);
    const points=streams[i].map(([x,y,f])=>{
      const v=y+sin(f*PI)*(4*sin(f*32-t*9+i)+4*cos(f*7+t*3));
      return [x*c-v*s,x*s+v*c];
    });
    g.save();g.globalAlpha*=.38+.46*sin(i*23+t*2.1)**2+.16*power;
    line(g,points,'#7661ffa4',5.5);
    line(g,points,i%2?'#a4faff':'#e4ddff',1.35+power);
    g.restore();
  }
  // A split seal suspended within the plasma, distinct from the orbit.
  const rune=[[12,-43],[-8,-15],[-4,-16],[-23,7],[-3,4],[-12,42],[9,12],[5,14],[21,-10],[3,-6]];
  outline(g,rune,'#32278c',4);
  polygon(g,'#4ab7f8',rune);
  polygon(g,'#fffef3',[[10,-39],[-5,-13],[-1,-15],[-18,4],[0,1],[-10,38],[15,-6],[0,-3]]);
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    wash(g,-2,0,32+14*power,41,'#559fffd9');
    diamond(g,-6,1,24,1.2,'#d5ffff');
  }
  g.restore();
}

// Light reaching the floor belongs behind a cultivator standing under the orb.
export function drawField(g,t,pulse){
  const y=heartY(t),power=pulse?.power??0,charge=pulse?.charge??0;
  g.save();
  if(graphics.shadows)wash(g,11,9,88,36,'#14133778');
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    wash(g,0,0,68,32,'#648cffe6');
    wash(g,0,-35,29,88,'#586effb0');
    for(let i=0;i<3;i++){
      const p=[];
      for(let j=0;j<=22;j++){
        const f=j/22,a=t*2.1+TAU*i/3-f*6.4;
        const r=sin(f*PI)*(9+4*cos(t*.74))+3*f;
        p.push([r*cos(a),f*(y+83)+.38*r*sin(a)]);
      }
      line(g,p,'#5575ff53',5);
      line(g,p,'#9adfff98',1.25+power);
    }
    g.translate(0,y);g.globalAlpha*=.54+.25*charge+.21*power;
    aura(g,0,0);
  }
  g.restore();
}

function paintHeart(g,t,pulse,reduced){
  const y=heartY(t),power=pulse?.power??0;
  g.save();
  g.translate(0,y);
  band(g,t,false);glass(g,0,0);plasma(g,t,power);
  band(g,t,true);cradle(g,0,0);
  if(!reduced&&graphics.particles){
    for(let i=0;i<graphics.particles*.22;i++){
      const f=(t*(.27+.07*sin(i))+i*.618)%1,a=t*.91+i*2.4;
      const r=82+39*sin(i*17+f*PI),size=sin(f*PI);
      diamond(g,cos(a)*r,109-205*f+sin(a)*22,1.5*size,3.8*size,i%3?ice:ivory);
    }
  }
  if(power){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=power;
    wash(g,0,-55,95,57,'#87c6ffea');
    diamond(g,0,-59,6,42,ice);diamond(g,0,-59,84,2.5,'#fff');
    g.restore();
  }
  g.restore();
}

// A translucent stack of strokes would still hide a player behind it.
// Flatten the layers only during an overlap, then fade the entire object.
let buffer;
export function drawHeart(g,t,pulse,reduced){
  if(g.globalAlpha>.995)return paintHeart(g,t,pulse,reduced);
  buffer??=canvas(576,608).getContext('2d');
  buffer.setTransform(2,0,0,2,288,608);
  buffer.clearRect(-144,-304,288,304);
  paintHeart(buffer,t,pulse,reduced);
  g.imageSmoothingEnabled=true;
  g.drawImage(buffer.canvas,-144,-304,288,304);
}
