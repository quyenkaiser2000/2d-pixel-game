import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {bronze,carve,gold,ink,line,pearl,sample,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {carving,footing} from '../thien-loi/qilin-art.js';
import {blade,relic} from './relics.js';

const basalt=['#213044','#475467','#121a2d','#354a59','#73919c'];
const jade='#9effe5';
const base=(g,w,d,y,h,m)=>stoneCourse(g,0,w,d,w*.32,y,h,m);
const {sin}=Math;

function cornice(g,w,y){
  base(g,w,22,y,y+5,basalt);
  base(g,w-3,20,y+5,y+7,bronze);
  base(g,w+1,23,y+7,y+10,schist);
}

// The sword forest — different cutters' seals, individual chips and split crowns.
// Strokes are paths so their appearance does not depend on local CJK fonts.
const seals=[
  'M-13 -5L0 -16L10 -7 M-6 -5H6 M-9 0H7 M-8 5L-4 12 M5 4L0 13 M12 -7V11L7 16 M-1 1V10',
  'M-12 -12H11 M-8 -6H8L6 2H-8L-8 -6 M-13 8H13 M0 -13V15 M-8 3L-13 14 M9 4L12 13',
  'M-11 -12H11 M-7 -5H8 M-12 4H12 M0 -12V4L-11 14 M0 4L10 15 M6 10L14 10',
  'M-10 -12H10L-6 -5L11 0H-12L-8 -8 M-12 6H12 M0 1V15 M-7 8L-12 14 M7 8L11 14'
];
function prayer(g,x,y,h,rng){
  g.save();g.translate(x,y);g.rotate(rng()*.44-.22);
  const p=[[0,0],[7,-1],[6,h-1],[3,h-3],[-1,h]];
  shape(g,p,'#dbbb79',.8);
  line(g,[[2,3],[5,6],[1,10],[4,11],[2,h-4]],'#993729',1.25);
  g.restore();
}
const tablets=seals.map((_,index)=>carve(120,185,20,g=>{
  const rng=randomFrom(1936+index*249);
  cornice(g,42,0);base(g,34,17,10,25,basalt);cornice(g,36,25);
  for(let i=-2;i<=2;i++)jewel(g,10*i,-10,2,3,i?gold:jade);
  const face=[[-27,-32],[-26,-132],[-21,-142],[0,-156],[23,-141],[27,-137],[27,-32]];
  shape(g,[[23,-141],[32,-136],[35,-39],[27,-32]],'#182638');
  shape(g,face,tint(g,-25,0,29,0,'#607887','#394d62','#445969','#25354b'));
  line(g,face.slice(0,5),'#a4bcbd',1.6);
  for(let j=0;j<350;j++)pixel(g,rng()*46-23,-34-rng()*103,1+rng()*2,1,j%2?'#c8dde529':'#1213284d');
  shape(g,beveled(0,-87,19,48,7),'#0d2231');
  outline(g,beveled(0,-87,17,46,6),'#a48855',1);
  for(let i=0;i<3;i++){
    g.save();g.translate(0,-116+i*28);g.scale(.79,.69);
    const rune=new Path2D(seals[(i+index)%4]);
    for(const [c,w] of [[ink,6],['#785335',3.5],[i===0?jade:gold,2]]){g.strokeStyle=c;g.lineWidth=w;g.stroke(rune);}
    g.restore();
  }
  for(let i=0;i<3;i++){
    const x=i%2?26:-26,y=-130+rng()*70;
    line(g,[[x,y],[x*.74,y+3],[x*.84,y+6],[x*.6,y+9]],ink,1.1);
  }
  mirrored(g,()=>{
    shape(g,[[0,-152],[18,-143],[40,-146],[33,-137],[8,-137],[0,-130]],basalt[0]);
    line(g,[[0,-151],[19,-142],[38,-145],[31,-139],[9,-138]],gold,1.7);
    scroll(g,22,-141,.83);
    for(let i=0;i<5;i++)line(g,[[21,-140+i*2],[30,-139+i*2]],'#866546',1);
  });
  jewel(g,0,-145,8,11,jade);
  for(let i=0;i<3;i++)prayer(g,i%2?-29:23,-137+10*i,20+rng()*8,rng);
  for(let i=0;i<26;i++){
    const x=(i%2?1:-1)*(28+rng()*15);
    polygon(g,i%3?'#326453':'#8aa973',[[x,3],[x+rng()*14-9,4-rng()*22],[x+2,5]]);
  }
}));

// A frayed votive rope ties the outer pair of stelae on each side of the lane.
const cord=carve(214,153,8,g=>{
  const rng=randomFrom(316032);
  const point=t=>[t*136-68,-128+26*t+106*t*(1-t)];
  const p=sample(32,point);
  line(g,p,ink,5);line(g,p,'#b48c52',3);
  for(let i=0;i<32;i+=2)line(g,p.slice(i,i+2),'#f0c990',2);
  for(let i=0;i<7;i++){
    const [x,y]=point((i+.52)/7);
    if(i%2===0)prayer(g,x,y-2,18+rng()*13,rng);
    else{
      line(g,[[x,y],[x,y+13]],gold);
      jewel(g,x,y+14,3,6,'#b6322e');
      for(let j=-2;j<3;j++)line(g,[[x,y+19],[x+j*1.4,y+29+rng()*6]],j%2?'#81192b':'#cf3838',1.5);
    }
  }
});

const censer=carve(90,74,20,g=>{
  cornice(g,27,0);
  mirrored(g,()=>{
    line(g,[[10,-19],[16,-7]],ink,7);line(g,[[10,-19],[16,-7]],gold,3);
    arc(g,21,-28,9,8,0,TAU,ink,5);arc(g,21,-28,9,8,0,TAU,gold,2);
  });
  shape(g,[[-18,-14],[-24,-24],[-21,-33],[21,-33],[24,-24],[18,-14]],tint(g,-25,0,24,0,'#965833','#cd9650','#633d34','#263039'));
  ellipse(g,gold,0,-32,24,7);ellipse(g,ink,0,-32,21,5);
  ellipse(g,'#a39b8a',0,-31,18,3);
  jewel(g,0,-20,3,5,jade);
  for(let j=-1;j<=1;j++){
    const x=j*7,y=-61+4*j*j;
    line(g,[[x*.45,-31],[x,y]],'#841f19',2);line(g,[[x*.59,-41],[x,y]],'#dba962',1.2);
    wash(g,x,y,6,6,'#ffa23dbb');pixel(g,x,y,2,2,'#fff0b9');
  }
});

const signs=new Map();
function marker(g,label){
  if(!signs.has(label)){
    signs.set(label,carve(174,92,14,c=>{
      const w=label.length*3.55+15;
      base(c,19,15,0,6,basalt);base(c,9,9,6,57,bronze);
      shape(c,beveled(0,-46,w,14,7),ink);
      outline(c,beveled(0,-46,w-2,12,6),gold,1);
      jewel(c,0,-64,4,6,jade);
      c.font=gameFont(12);c.textAlign='center';c.fillStyle=pearl;
      c.fillText(label,0,-42,2*w-10);
    }));
  }
  signs.get(label)(g,0,0);
}

function guardian(g,t){
  footing(g,0,0);carving(g,0,0);
  g.translate(-80,-176);
  if(graphics.light){
    wash(g,114,128,33,33,'#6dffdcb0');
    wash(g,99,53,20,14,'#78fffd6e');
  }
  diamond(g,114,128,3,5,jade);
  ellipse(g,pearl,99,53,2.3+sin(t*.9)*.35,1.5);
}

// Two fractured halves face across the roadway. The split edges glow in unison.
function split(g,p,t){
  const upper=p.flip,h=upper?-93:-98;
  g.save();g.translate(-3,0);g.rotate(.15);
  g.save();
  if(upper)g.translate(0,75);
  const seam=[[-54,h-7],[-7,h+4],[1,h-7],[5,h],[54,h-11]];
  g.beginPath();
  for(const pt of [...seam,[54,upper?-255:5],[-54,upper?-255:5]])g.lineTo(...pt);
  g.clip();g.scale(1.68,1);blade(g,0);g.restore();
  const edge=seam.slice(1,4).map(([x,y])=>[x,y+(upper?75:0)]);
  line(g,edge,'#e0fff8',2);
  if(graphics.light)wash(g,0,h+(upper?75:0),30,22,'#4defdec9');
  g.restore();
  base(g,31,22,0,7,basalt);base(g,27,20,7,11,bronze);base(g,24,19,11,15,basalt);
  ellipse(g,ink,0,-15,16,4);
  for(let i=-3;i<=3;i++)diamond(g,i*6,-4,1.5,2,gold);
  for(let i=0;i<4;i++)diamond(g,-4+i*5,-20-(12*t+i*17)%46,1,2,jade);
}

export function monument(g,p,t,reduced){
  if(p.kind==='marker')marker(g,p.label);
  if(p.kind==='guardian')guardian(g,t);
  if(p.kind==='split')split(g,p,t);
  if(p.kind==='cord')cord(g,0,0);
  if(p.kind==='tablet'){
    tablets[p.variant%4](g,0,0);
    if(graphics.light)wash(g,0,-145,34,36,'#4fe6db66');
  }
  if(p.kind==='censer'){
    censer(g,0,0);
    if(!reduced)for(let i=0;i<3;i++){
      const smoke=sample(18,s=>[(i-1)*6+sin(s*8-t*2+i*.55)*s*12+14*s,-57-s*62]);
      line(g,smoke,'#bcddd830',1.5);
    }
  }
  if(p.kind==='votive'){
    g.save();g.scale(.79,.79);relic(g,'cairn',2);g.restore();
    censer(g,0,0);
  }
}
