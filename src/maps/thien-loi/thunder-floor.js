import {ellipse,polygon} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

// Project the entire wheel once, including the sockets at the eight column feet.
// All the carvings below are in plan coordinates, before foreshortening.
const pitch=253/420,turn=TAU/8;
const ink='#11162e',gold='#d4ab6a',ivory='#ffe3a8',ice='#89eaff';
const line=(g,p,c,w)=>outline(g,p,c,w,false);
const circle=(g,r,c,w)=>arc(g,0,0,r,r,0,TAU,c,w);
const trigrams=[5,1,0,4,2,6,7,3];

function bezel(g,r,width){
  circle(g,r,ink,width+5);
  circle(g,r,'#704e40',width);
  circle(g,r-1,gold,width-2);
  arc(g,0,0,r-2,r-2,2.7,5.84,ivory,1.5);
  arc(g,0,0,r+1,r+1,.06,2.54,'#e3c499',1.2);
}

function facet(g,x,y,w,h){
  diamond(g,x,y,w+5,h+5,ink);
  diamond(g,x,y,w+3,h+3,gold);
  diamond(g,x,y,w+1,h+1,'#1d2549');
  diamond(g,x,y,w,h,'#41679c');
  polygon(g,ice,[[x-w,y],[x,y-h],[x+w,y],[x,y+h*.27]]);
  diamond(g,x,y,w*.54,h*.48,'#e3ffff');
}

function tablet(g,bits){
  // Raised faces on three bronze bars. The gaps distinguish yin and yang.
  for(let j=0;j<3;j++){
    const x=254+j*18;
    for(const [y,len] of bits&(1<<j)?[[-39,78]]:[[-39,32],[7,32]]){
      g.fillStyle=ink;g.fillRect(x-2,y-2,14,len+4);
      g.fillStyle='#89664c';g.fillRect(x,y,10,len);
      g.fillStyle=gold;g.fillRect(x,y,8,len-2);
      g.fillStyle=ivory;g.fillRect(x,y,2,len-3);
    }
  }
  for(const side of [1,-1]){
    g.save();g.scale(1,side);
    const scroll=[[233,21],[233,47],[246,60],[267,60],[276,51],[292,51],
      [302,61],[302,73],[293,81],[282,81],[277,76],[280,70],[289,70]];
    line(g,scroll,ink,5);line(g,scroll,'#b59667',2);
    line(g,[[249,48],[261,48],[266,44]],ivory,1.5);
    diamond(g,260,74,9,5,gold);
    g.restore();
  }
}

function conductor(g){
  for(const side of [1,-1]){
    g.save();g.scale(1,side);
    const border=[[121,3],[174,14],[199,9],[190,24],[242,9],[292,9],[327,20],[362,10],[408,10]];
    line(g,border,ink,6);line(g,border,gold,2.4);
    const fork=[[129,17],[173,30],[161,48],[197,29],[191,39],[202,31]];
    line(g,fork,ink,5);line(g,fork,'#bb9b68',2);
    g.restore();
  }
  line(g,[[112,0],[420,0]],ink,12);
  line(g,[[112,0],[420,0]],'#33678c',5.4);
  line(g,[[112,0],[420,0]],'#89cbe7',1.8);
  facet(g,328,0,24,12);
  facet(g,173,0,13,7);
  // The lower half of the socket remains visible around the foot of each spire.
  ellipse(g,ink,420,0,40,40);
  for(const [r,c,w] of [[38,'#8699b0',2],[33,gold,3],[27,'#294067',6]])
    arc(g,420,0,r,r,0,TAU,c,w);
}

function heart(g){
  // A flush glass seal. The back wall of its setting is visible through the
  // glass, while the near lip hides the bottom of the shallow recess.
  bezel(g,112,8);
  g.save();
  ellipse(g,ink,0,0,105,105);g.clip();
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    arc(g,0,7,104,104,a+.008,a+TAU/32-.008,i%2?'#353957':'#4c5470',14);
  }
  const lens=g.createRadialGradient(0,10,2,0,10,102);
  for(const [stop,col] of [[0,'#a2f7ff'],[.21,'#4284bf'],[.58,'#25396c'],[.88,'#18214b'],[1,'#0c1130']])
    lens.addColorStop(stop,col);
  ellipse(g,lens,0,10,102,102);
  arc(g,0,10,100,100,Math.PI,TAU,'#6aaee5',2);
  for(let j=0;j<8;j++){
    g.rotate(turn);
    const p=[[8,0],[33,-11],[j%2?63:86,0],[33,11]];
    polygon(g,'#354b86',p);outline(g,p,ice,2);
    polygon(g,'#83dfff',[[14,0],[34,-7],[j%2?56:78,0]]);
    diamond(g,52,20,7,2.7,ivory);
  }
  bezel(g,23,5);
  ellipse(g,'#d6ffff',0,0,16,16);
  g.restore();
}

// This is baked straight into the existing worker-generated plaza bitmap.
export function paintThunderFloor(g,rng){
  g.save();g.scale(1,pitch);g.lineJoin='round';
  wash(g,0,0,459,459,'#0f1634f5');
  ellipse(g,'#11152b99',2,6,365,365);
  ellipse(g,ink,0,0,363,363);
  // Stagger the joints of concentric voussoirs. Keep a cool lit bevel along
  // the north-west edge, including where a radial seam crosses the light.
  for(const [r,width,n,offset] of [[338,44,40,.5],[266,96,24,.5],[166,100,16,0]]){
    for(let j=0;j<n;j++){
      const a=(j+offset)*TAU/n+.004,b=a+TAU/n-.009;
      const stone=['#364668','#384565','#303e60','#3a4965'][Math.floor(rng()*4)];
      arc(g,0,0,r,r,a,b,stone,width-2);
      arc(g,-1,-2,r+width/2-3,r+width/2-3,a,b,'#7d94b49b',1.6);
      arc(g,0,0,r-width/2+3,r-width/2+3,a,b,'#11162d8a',2);
    }
  }
  circle(g,267,'#171f409c',82);
  for(const [r,w] of [[359,5],[343,4],[313,6],[219,7],[124,4]])bezel(g,r,w);
  circle(g,208,ink,7);circle(g,208,'#72bee2',2);
  for(let i=0;i<96;i++){
    g.rotate(TAU/96);
    if(i%4)line(g,[[348,0],[354,0]],'#8c9bb3',2);
    else diamond(g,351,0,5,8,ivory);
  }
  for(let i=0;i<8;i++){
    tablet(g,trigrams[i]);
    // Long, forked bronze points converge on the centre.
    const dart=[[123,0],[173,-31],[164,-17],[206,0],[164,17],[173,31]];
    polygon(g,'#1b2b53',dart);outline(g,dart,ink,6);outline(g,dart,gold,2);
    facet(g,164,0,26,10);
    g.rotate(turn/2);conductor(g);g.rotate(turn/2);
  }
  heart(g);
  for(let j=0;j<8;j++){
    g.rotate(turn/2);facet(g,112,0,7,5);g.rotate(turn/2);
  }
  // Pitting also breaks the uniform edges of the bronze and surrounding tiles.
  for(let j=0;j<7900;j++){
    const x=rng()*902-451,y=rng()*866-433;
    if(Math.abs(x)+pitch*Math.abs(y)>590||x*x+y*y<108**2)continue;
    g.fillStyle=j%3?'#14132a39':'#ffebbf34';
    g.fillRect(x,y,1+rng()*4,1+rng()*1.6);
  }
  g.restore();
}

const reflection=smallSprite(328,164,164,g=>{
  wash(g,0,0,164,164,'#584ff99a');
  wash(g,0,0,83,83,'#3799fba8');
},{density:1});
const spark=smallSprite(92,22,22,g=>{
  wash(g,0,0,46,21,'#407fffaf');
  wash(g,0,0,22,9,'#5af1ffee');
  diamond(g,0,0,16,2,'#b9ffff');
},{density:1});

// The upper courses block the diagonal skylight. When the core discharges
// a second, shorter shadow falls outward from each post.
const cast=smallSprite(142,34,66,g=>{
  const fade=g.createLinearGradient(0,0,0,62);
  fade.addColorStop(0,'#060927bc');
  fade.addColorStop(1,'#1616320d');
  polygon(g,fade,[[-28,4],[-17,-6],[20,-5],[34,5],[62,48],[65,57],[20,62]]);
  wash(g,6,4,47,22,'#090c28ae');
},{density:1.5});

export function lightThunderFloor(g,t,pulse){
  if(graphics.shadows){
    g.save();
    g.globalAlpha=1-.55*(pulse?.power??0);
    for(let j=0;j<8;j++){
      const a=(j+.5)*turn;
      cast(g,420*Math.cos(a),253*Math.sin(a));
    }
    g.restore();
  }
  if(!pulse)return;
  const {power,charge,energy,wave}=pulse;
  g.scale(1,pitch);
  g.globalCompositeOperation='lighter';
  g.globalAlpha=.24+.32*charge+.41*power;
  reflection(g,0,0);
  if(wave>0&&wave<1){
    const r=49+wave*352;
    g.globalAlpha=Math.sin(wave*Math.PI)*.58;
    circle(g,r,'#573ffc42',22);
    circle(g,r,'#79dfff8a',3);
  }
  for(let j=0;j<8;j++){
    const lit=energy[j],f=(t*.56+j*.125)%1;
    g.save();g.rotate((j+.5)*turn);
    if(power&&graphics.shadows){
      g.save();g.globalCompositeOperation='source-over';g.globalAlpha=power;
      polygon(g,'#0f123d90',[[416,-26],[479,-19],[490,15],[418,28]]);
      g.restore();
    }
    g.globalAlpha=.16+.65*lit;
    g.fillStyle='#558aff78';g.fillRect(107,-6,281,12);
    g.fillStyle='#adffff';g.fillRect(107,-1.6,281,3.2);
    g.globalAlpha=(.42+.56*lit)*Math.sin(Math.PI*f);
    spark(g,389-282*f,0);
    if(lit>.05){
      g.globalAlpha=lit;
      spark(g,328,0);spark(g,173,0);
    }
    if(wave>0&&wave<1){
      g.globalAlpha=Math.sin(wave*Math.PI);
      spark(g,94+wave*326,0);
    }
    g.restore();
  }
}
