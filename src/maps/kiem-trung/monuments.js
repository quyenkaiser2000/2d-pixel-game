import {sentinel} from './necropolis.js';
import {inscription} from './inscriptions.js';
import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {gameFont} from '../../engine/game-font.js';
import {arc,beveled,diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {bronze,carve,gold,ink,line,pearl,sample,schist,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {jewel,mirrored,scroll,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {carving,footing} from '../thien-loi/qilin-art.js';
import {brokenSword} from './layout.js';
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

function prayer(g,x,y,h,rng){
  g.save();g.translate(x,y);g.rotate(rng()*.44-.22);
  const p=[[0,0],[7,-1],[6,h-1],[3,h-3],[-1,h]];
  shape(g,p,'#dbbb79',.8);
  diamond(g,3,7,2,3,'#993729');
  g.restore();
}
// Lazy sprites are shared by all stones with the same text and erosion.
const texts=['劍心','劍塚','劍魂','劍銘','心道','劍道'];
const tablets=new Map();
function drawTablet(g,p){
  const {row,variant,lean,fallen}=p;
  const key=[row,variant,lean,fallen].join('/');
  if(!tablets.has(key))tablets.set(key,carve(150,180,24,ctx=>{
    if(fallen){
      shape(ctx,[[-39,-5],[22,-23],[39,-10],[39,4],[-20,16],[-39,8]],'#192434');
      shape(ctx,[[-39,-5],[22,-23],[39,-10],[-19,9]],'#536877');
      line(ctx,[[-37,-5],[22,-22],[37,-10]],'#9bafa8',2);
      ctx.transform(.28,.24,-.63,.17,0,-7);
      inscription(ctx,variant,0,0,26,'#77bcaa');
    }else tablet(ctx,variant,row,lean);
  }));
  tablets.get(key)(g,0,0);
}
function tablet(g,index,row,lean){
  const rng=randomFrom(1936+index*249);
  cornice(g,42,0);base(g,34,17,10,25,basalt);cornice(g,36,25);
  for(let i=-2;i<=2;i++)jewel(g,10*i,-10,2,3,i?gold:jade);
  g.transform(1,0,-lean,1,-lean*32,0);
  const face=[[-27,-32],[-26,-132],[-21,-142],[0,-156],[23,-141],[27,-137],[27,-32]];
  shape(g,[[23,-141],[32,-136],[35,-39],[27,-32]],'#182638');
  shape(g,face,tint(g,-25,0,29,0,'#607887','#394d62','#445969','#25354b'));
  line(g,face.slice(0,5),'#a4bcbd',1.6);
  for(let j=0;j<350;j++)pixel(g,rng()*46-23,-34-rng()*103,1+rng()*2,1,j%2?'#c8dde529':'#1213284d');
  shape(g,beveled(0,-87,19,48,7),'#0d2231');
  outline(g,beveled(0,-87,17,46,6),'#a48855',1);
  const text=row>=2?'劍塚魂銘心道'[index]:texts[index];
  wash(g,0,-87,35,59,'#26dbb94a');
  [...text].forEach((ch,i)=>inscription(g,'劍塚魂銘心道'.indexOf(ch),0,-87+(i-(text.length-1)/2)*35,28,jade));
  if(text.length===1)for(const y of [-118,-56])jewel(g,0,y,3,6,gold);
  for(let i=0;i<3;i++){
    const x=i%2?26:-26,y=-130+rng()*70;
    line(g,[[x,y],[x*.74,y+3],[x*.84,y+6],[x*.6,y+9]],ink,1.1);
  }
  if(row<2){
    mirrored(g,()=>{
      shape(g,[[0,-152],[18,-143],[40,-146],[33,-137],[8,-137],[0,-130]],basalt[0]);
      line(g,[[0,-151],[19,-142],[38,-145],[31,-139],[9,-138]],gold,1.7);
      scroll(g,22,-141,.83);
      for(let i=0;i<5;i++)line(g,[[21,-140+i*2],[30,-139+i*2]],'#866546',1);
    });
    jewel(g,0,-145,8,11,jade);
  }else{
    shape(g,[[-26,-132],[-21,-142],[0,-156],[27,-137],[15,-135],[6,-141],[-9,-130]],'#698184');
    line(g,[[4,-141],[-4,-131],[2,-125],[-6,-113]],ink,3);
  }
  for(let j=0;j<row*19;j++){
    const x=rng()*48-24,y=j%2?-137+rng()*14:-34-rng()*18;
    pixel(g,x,y,2+rng()*7,2+rng()*6,j%3?'#38594b':'#809863');
  }
  for(let i=0;i<26;i++){
    const x=(i%2?1:-1)*(28+rng()*15);
    polygon(g,i%3?'#326453':'#8aa973',[[x,3],[x+rng()*14-9,4-rng()*22],[x+2,5]]);
  }
}

// A frayed votive rope ties the outer pair of stelae on each side of the lane.
const cord=carve(214,153,8,g=>{
  const rng=randomFrom(316032);
  const point=t=>[t*104-52,-130+102*t*(1-t)];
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
    signs.set(label,carve(128,65,12,c=>{
      const w=label.length*3+13;
      base(c,14,12,0,5,basalt);base(c,6,7,5,38,bronze);
      shape(c,beveled(0,-36,w,12,6),ink);
      outline(c,beveled(0,-36,w-2,10,5),gold,1);
      jewel(c,0,-51,3,5,jade);
      c.font=gameFont(11);c.textBaseline="middle";c.textAlign='center';c.fillStyle=pearl;
      c.fillText(label,0,-36,2*w-16);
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

// Both pieces use the same cross section in blade coordinates.
const cut=[[-22,0],[-14,-6],[-10,3],[-1,-9],[5,1],[12,-3],[17,6],[22,1]];
function severed(g,tip,t){
  const length=brokenSword.length,rng=randomFrom(tip?323:522);
  g.save();
  if(tip){
    g.rotate(Math.PI/2+brokenSword.angle);
    for(let i=0;i<56;i++){
      const y=i*4,w=34-y*.065+rng()*8;
      line(g,[[-w,y],[w,y]],'#503d34',6);
      line(g,[[-w+6,y],[w-6,y]],'#251f27',6);
      for(const d of [-1,1]){
        const x=d*(w+rng()*7);
        ellipse(g,i%3?'#79553b':'#a57a4b',x,y,2+rng()*4,2+rng()*5);
      }
    }
    g.scale(.76,1);
  }else{
    wash(g,0,1,55,18,'#080f1bec');
    for(let i=0;i<18;i++){
      const a=i*TAU/18;
      line(g,[[0,0],[Math.cos(a)*(23+rng()*21),Math.sin(a)*14]],'#181f28',3);
    }
    g.rotate(.32);
  }
  const end=tip?length:-133;
  const body=[...cut,...(tip?[[17,129],[10,177],[0,length],[-11,177],[-17,129]]:
    [[26,-98],[33,-119],[19,end],[-19,end],[-33,-119],[-26,-98]])];
  shape(g,body,'#304359',3);
  g.save();g.clip();
  const steel=g.createLinearGradient(-26,0,26,0);
  for(const [at,c] of [[0,'#577083'],[.13,'#e2f9f6'],[.3,'#83a3ab'],[.49,'#b6d0ce'],[.5,'#314556'],[.81,'#597185'],[1,'#b4d9d9']])steel.addColorStop(at,c);
  polygon(g,steel,body);
  for(let i=0;i<125;i++){
    const x=rng()*46-23,y=rng()*end;
    pixel(g,x,y,1+rng()*2,1+rng()*6,i%2?'#14273655':'#f6f3d94d');
  }
  shape(g,[[0,0],[6,end*.36],[0,end*.89],[-6,end*.36]],'#1b3746',1);
  line(g,[[0,0],[0,end*.69]],'#82dacf',1.5);
  for(const d of [-1,1]){
    line(g,[[d*10,0],[d*13,end*.24],[d*8,end*.41],[d*10,end*.59]],'#846443',2);
    line(g,[[d*17,0],[d*19,end*.22]],'#dfc389');
  }
  g.restore();
  if(!tip){
    shape(g,[[-10,-132],[-7,-196],[7,-196],[10,-132]],'#672f2a');
    for(let j=0;j<8;j++)line(g,[[-7,-145-6*j],[7,-150-6*j]],j%2?gold:'#ad6740',3);
    mirrored(g,()=>{
      const wing=[[0,-149],[23,-130],[47,-137],[72,-161],[66,-130],[53,-117],[25,-110],[0,-121]];
      shape(g,wing,'#243449',3);outline(g,wing,gold,2);
      line(g,[[11,-130],[31,-120],[50,-125],[65,-144]],'#ba8043',4);
      line(g,[[12,-133],[31,-124],[50,-129],[65,-146]],pearl,1);
      jewel(g,40,-127,5,6,jade);
    });
    for(const [y,r] of [[-196,13],[-130,22]]){
      diamond(g,0,y,r+3,r+3,ink);diamond(g,0,y,r,r,gold);
      diamond(g,0,y,r*.8,r*.8,'#193444');jewel(g,0,y,r*.45,r*.65,jade);
    }
  }
  if(graphics.light)wash(g,0,0,54,37,'#31fadd88');
  line(g,cut,'#0d464a',9);line(g,cut,'#24ebcf',6);line(g,cut,'#edffff',2);
  for(let i=0;i<9;i++)diamond(g,38*rng()-19,(tip?-1:1)*(4+((t*9+i*7)%19)),1,2,jade);
  g.restore();
}

// The blade sinks further with each course. Its exposed tang follows the
// radial axis of the burial, with a little individual subsidence.
function grave(g,{x,y,row,angle},t){
  const rng=randomFrom(x*19+y),h=14+Math.floor(rng()*9);
  const top=-h+4;
  ellipse(g,'#31252a',0,0,32,11);
  for(let j=0;j<5;j++){
    const w=32-j*3,v=top*j/4;
    ellipse(g,['#3b3032','#503c37','#685043','#83634a','#99795a'][j],-j,v,w,9-j*.7);
  }
  for(let i=0;i<52;i++){
    const a=rng()*TAU,d=Math.sqrt(rng()),u=Math.cos(a)*d*29,v=Math.sin(a)*d*9;
    pixel(g,u,v+top*(1-d),2+rng()*4,1+rng()*2,i%3?'#402d2999':'#c79b69aa');
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      const u=s*(17+rng()*14),v=rng()*6;
      line(g,[[u,v],[u+s*3,v-4],[u+s*rng()*10,v-6-rng()*7]],i%2?'#ab8654':'#705339',1.4);
    }
  }
  g.save();g.translate(-3,top);
  g.rotate((.09+row*.19)*Math.cos(angle)+(rng()-.5)*.14);
  const v=-[48,32,17,3][row]+rng()*4;
  shape(g,[[-4,1],[-7,v],[7,v],[5,-8],[3,-6],[5,-4],[4,1]],'#775040',2);
  polygon(g,'#afa38a',[[-4,0],[-6,v],[0,v],[0,-2]]);
  for(let i=0;i<-v*.45;i++)pixel(g,rng()*8-4,rng()*v,2,3,i%2?'#86402a':'#442f2a');
  shape(g,[[-16,v-6],[-6,v-3],[0,v-7],[6,v-3],[16,v-6],[12,v+1],[0,v+4],[-12,v+1]],'#885737',2);
  line(g,[[-15,v-5],[-7,v-2],[0,v-5],[8,v-2]],'#d6a667',1.5);
  g.fillStyle='#302329';g.fillRect(-3,v-21,6,16);
  for(let i=0;i<4;i++)line(g,[[-2,v-8-i*3],[2,v-10-i*3]],'#a26844',1.5);
  diamond(g,0,v-22,5,5,'#bd8952');
  g.restore();
  if(graphics.mist){
    for(let i=0;i<3;i++)wash(g,18*Math.sin(t*.4+x)+i*26-22,10+i*4,86+i*15,11+i*3,'#e5dcdf38');
  }
}
export function monument(g,p,t,reduced){
  if(p.kind==='sentinel')return sentinel(g,0,0);
  if(p.kind==='rack'){
    for(const x of [-68,64]){g.fillStyle='#36262b';g.fillRect(x,-49,7,55);}
    for(const y of [-39,-12]){g.fillStyle='#532f27';g.fillRect(-74,y,148,8);g.fillStyle='#c09765';g.fillRect(-74,y,148,2);}
    for(let i=0;i<6;i++){
      g.save();g.translate(i*23-58,4);g.rotate(.08);g.scale(.28,.28);blade(g,i%2);g.restore();
    }
    return;
  }
  if(p.kind==='grave')return grave(g,p,t);
  if(p.kind==='marker')marker(g,p.label);
  if(p.kind==='guardian')guardian(g,t);
  if(p.kind==='hilt'||p.kind==='tip')severed(g,p.kind==='tip',t);
  if(p.kind==='cord')cord(g,0,0);
  if(p.kind==='tablet')drawTablet(g,p);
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
