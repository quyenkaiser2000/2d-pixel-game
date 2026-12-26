import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {arc,diamond,outline,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {etch,jewel,mirrored,stoneCourse} from '../tong-mon/seal-stone-art.js';
import {bronze,carve,gold,ink,jade,line,marble,pearl,sample,schist,tint} from './halls-stone.js';
import {spawn,temple} from './layout.js';

const origin=spawn[1]-temple.y;
const pitch=.53,centre=-46;
const rim=(g,r,color,w)=>arc(g,0,0,r,r,0,TAU,color,w);
const down=(p,d)=>p.map(([u,v])=>[u,v+d]);
const chalk='#d5f2fa',lapis='#183654';

function gild(g,p,w){
  line(g,p,ink,w+2);line(g,p,'#895b43',w+1);
  line(g,down(p,-.4),gold,w*.7);line(g,down(p,-1),pearl,.7);
}

// Both inlays share a six-fold snow lotus. The arrival stone has a deep
// outer lip; the smaller flower is flush with the tiles beneath the arch.
export function rosette(g,y,r,raised){
  g.save();g.translate(0,y);g.scale(1,pitch);
  if(raised){
    wash(g,3,12,r+27,r+22,'#021127f2');
    for(const [dy,tone] of [[15,ink],[12,'#364964'],[7,'#68859f'],[5,ink]]){
      ellipse(g,tone,0,dy,r,r);
    }
  }
  ellipse(g,ink,0,0,r,r);
  const rand=randomFrom(7538);
  for(let i=0;i<24;i++){
    const a=i*TAU/24,b=a+TAU/24;
    arc(g,0,0,r-9,r-9,a+.008,b-.008,['#718fa8','#5b718e','#4e6d8a'][Math.floor(rand()*3)],15);
    arc(g,0,0,r-2,r-2,a+.01,b-.01,chalk,1.6);
    if(i%3===0){
      g.save();g.rotate(a+TAU/48);jewel(g,r-9,0,5,6,jade);g.restore();
    }
  }
  g.scale((r-17)/100,(r-17)/100);
  if(raised){
    ellipse(g,tint(g,-60,-90,70,100,'#1a3051','#2b6477','#0c2039'),0,0,99,99);
    for(const l of [98,93,69,64,31])rim(g,l,l===64?'#91d8ed':gold,1.6);
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      const leaf=[[33,0],[62,-14],[85,0],[62,14]];
      polygon(g,'#174061',leaf);outline(g,leaf,ink,4);
      outline(g,leaf,gold,1.5);
      polygon(g,'#6ab4cc',[[37,0],[62,-11],[80,0],[63,-4]]);
      gild(g,[[34,0],[76,0]],2.5);
      for(const s of [-1,1]){
        line(g,[[41,0],[53,13*s],[48,18*s],[44,16*s]],jade,1.5);
        etch(g,[[74,14*s],[80,20*s],[80,33*s],[75,36*s],[71,35*s],[70,30*s]]);
      }
      g.save();g.rotate(Math.PI/6);
      jewel(g,80,0,7,9,jade);
      for(const x of [7,13,19])diamond(g,86,x,1.6,1.6,chalk);
      g.restore();
    }
    rim(g,29,ink,4);
    rim(g,27,jade,1);
    for(let i=0;i<6;i++){
      g.rotate(TAU/6);
      diamond(g,12,0,12,5,'#9ee9ed');
    }
    g.restore();return;
  }
  ellipse(g,tint(g,-78,-82,67,64,'#13263f','#275570','#11273f'),0,0,99,99);
  for(const radius of [99,94,80,30])rim(g,radius,gold,1.6);
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    const petal=[[13,0],[43,-14],[59,-12],[79,0],[59,12],[43,14]];
    polygon(g,i%2?'#11657a':'#334b72',petal);outline(g,petal,ink,4);outline(g,petal,gold,1.5);
    polygon(g,i%2?'#92e6e9':'#82b0cf',[[18,0],[44,-11],[58,-10],[75,0],[51,-4]]);
    polygon(g,i%2?'#4da8bf':'#446790',[[18,0],[55,2],[75,0],[49,10]]);
    line(g,[[33,0],[51,-4],[69,0]],chalk,.95);
    jewel(g,55,0,7,4,i%2?pearl:jade);
    if(i%2){
      gild(g,[[29,0],[48,0],[52,-4],[62,-4],[67,0],[87,0]],1.6);
      for(const s of [-1,1])line(g,[[83,s*18],[87,s*14],[87,s*6]],'#8ee7ff',1.7);
    }
    diamond(g,87,0,i%2?5:3,i%2?5:3,i%2?jade:gold);
  }
  ellipse(g,lapis,0,0,24,24);
  rim(g,23,gold,2);
  for(let i=0;i<6;i++){
    g.rotate(TAU/6);diamond(g,14,0,8,3,jade);
  }
  ellipse(g,'#ecffff',0,0,6,6);
  g.restore();
}

function snow(g,x,y,w,rand){
  const crust=sample(18,f=>[x+w*(f-.5),y+Math.sin(f*9)*1.6+rand()*1.6]);
  line(g,down(crust,1.6),'#23394eaa',5);
  line(g,crust,'#b7d5e3',4);line(g,down(crust,-1),'#f1fcff',2);
  for(const [u,v] of crust)ellipse(g,'#e2f6ffbe',u,v-rand()*4,rand()*6+1,rand()*2);
}

// The stair run starts on the front edge of the terrace. Each next tread
// begins exactly at the foot of the previous riser.
function stairs(g,rand){
  const top=47,n=5,step=12.6,drop=5.4,half=i=>96+2.1*i;
  const end=top+step*n;
  wash(g,2,end,156,30,'#061a32e4');
  for(let i=0;i<n;i++){
    const y=top+i*step,v=y+step-drop;
    const w=half(i),b=half(i+1);
    const face=[[-b,v],[b,v],[b,v+drop],[-b,v+drop]];
    polygon(g,tint(g,0,v,0,v+drop,'#102034','#465675','#263950'),face);
    const tread=[[-w,y],[w,y],[b,v],[-b,v]];
    polygon(g,tint(g,0,y,0,v,'#445d78','#93adbd','#728da7'),tread);
    for(const s of [-1,1]){
      const x=s*(i%2?43:69);
      line(g,[[x,y],[x,v],[x,v+drop]],'#253a5c',1.4);
      line(g,[[x+1,y],[x+1,v]],'#c4e0e7',.8);
      if(rand()>.46)snow(g,(b-7)*s,v-2,6+rand()*8,rand);
    }
    line(g,[[-b,v],[b,v]],chalk,1.3);
    polygon(g,'#0e2946',[[-25,y],[25,y],[25,v+drop],[-25,v+drop]]);
    polygon(g,'#224963',[[-25,y],[25,y],[25,v],[-25,v]]);
    for(const x of [-23,23])line(g,[[x,y],[x,v+drop]],gold,1.5);
    line(g,[[-22,v],[22,v]],'#7da9b9');
    diamond(g,0,v-3,10,2.9,gold);diamond(g,0,v-3,6,1.8,jade);
  }
  mirrored(g,()=>{
    const edge=[[95,42],[109,42],[125,end-7],[107,end-7]];
    polygon(g,ink,edge.concat(down(edge,11).reverse()));
    polygon(g,'#354863',[edge[3],edge[2],[125,end+5],[107,end+5]]);
    polygon(g,slabTop(g),edge);outline(g,edge,ink,1.6);
    gild(g,[[101,43],[115,end-9]],2.5);
    jewel(g,116,end-2,3.4,4.5,jade);
    for(const [x,y] of [[102,45],[115,end-11]]){
      g.save();g.translate(x,y);
      stoneCourse(g,0,11,12,4,0,10,schist);
      stoneCourse(g,0,12,13,5,10,13,bronze);
      stoneCourse(g,0,11,12,4,13,15,marble);
      jewel(g,0,-15,5,3,jade);g.restore();
    }
  });
}
function slabTop(g){return tint(g,98,0,125,0,'#aac5d7','#7894b1','#526f8e');}

const court=carve(670,212,286,g=>{
  const rand=randomFrom(92482);
  wash(g,0,13,321,169,'#05192fdb');
  g.save();g.translate(0,centre+27);
  // A common cut through all courses keeps the returns at a 1:2 slope.
  let plane;
  for(const [w,d,b,h,material] of [[272,193,0,5,schist],[269,190,5,9,marble],[265,184,9,20,schist],
    [268,188,20,22,bronze],[271,190,22,25,schist],[270,186,25,27,marble]]){
    plane=stoneCourse(g,0,w,d,67,b,h,material);
  }
  mirrored(g,()=>{
    for(const x of [124,149,174,199]){
      jewel(g,x,77,6,4,jade);
      etch(g,[[x-10,77],[x-6,74],[x,73],[x+6,74],[x+10,77]]);
    }
  });
  g.save();path(g,plane);g.clip();
  for(let i=0;i<8;i++){
    const y=-120+i*24;
    for(let j=-5;j<5;j++){
      const x=63*j+(i%2?31:0);
      g.fillStyle=['#496780','#617d96','#54738f','#4d6c88'][Math.floor(rand()*4)];
      g.fillRect(x,y,63,24);
      line(g,[[x,y+24],[x,y],[x+63,y]],'#1b314b',1.2);
      line(g,[[x+1,y+22],[x+1,y+1],[x+63,y+1]],'#c7effe86',1);
      for(let k=0;k<17;k++) {
        g.fillStyle=k%2?'#c3e8fa31':'#0e294533';
        g.fillRect(x+rand()*58,y+rand()*23,1+rand()*5,1);
      }
    }
  }
  polygon(g,tint(g,0,-115,0,66,'#15274263','#091a36ad','#07213316'),plane);
  for(const d of [0,7,11]){
    const f=plane.map(([x,y])=>[x*(1-d/270),(y+27)*(1-d/93)-27]);
    outline(g,f,d===7?gold:ink,d===7?1.7:3);
  }
  g.restore();g.restore();
  rosette(g,centre,133,false);
  // The road continues behind the lintel at the same height as the landing.
  // Interrupt the perimeter inlay where the road enters the court.
  for(let j=0;j<2;j++){
    const v=-140+j*11;
    g.fillStyle=j?'#4c657e':'#637991';g.fillRect(-91,v,182,11);
    line(g,[[-91,v],[91,v]],ink,1.3);
    line(g,[[-91,v+1],[91,v+1]],'#c2d7ed',1);
    for(const x of [-72,-27,27,72])line(g,[[x,v],[x,v+11]],ink);
  }
  mirrored(g,()=>{
    etch(g,[[113,29],[157,29],[166,20],[212,20],[250,1],[250,-72],[215,-91]]);
    etch(g,[[130,-76],[155,-92],[216,-92],[240,-80]]);
    jewel(g,149,29,7,4,jade);
    for(const x of [136,165,198])snow(g,x,42,16+rand()*16,rand);
    for(const x of [165,206])snow(g,x,-119,22+rand()*21,rand);
    wash(g,196,4,74,33,'#041124e3');
    wash(g,159,114,62,25,'#041124c9');
  });
  const landing=[[-108,98],[108,98],[109,135],[77,152],[-77,152],[-109,135]];
  polygon(g,ink,down(landing,6));polygon(g,'#58738b',landing);
  outline(g,landing,ink,2);line(g,landing.slice(1,6),gold,1.6);
  for(let j=0;j<3;j++){
    const v=111+j*12;
    line(g,[[-106,v],[106,v]],ink,1.1);
    line(g,[[-106,v+1],[106,v+1]],'#a0bcd6',.8);
  }
  rosette(g,origin,123,true);
  stairs(g,rand);
});

const flare=carve(80,40,40,g=>wash(g,0,0,40,40,'#66ecffd5'),1);
function radiance(g,x,y,w,h,alpha){
  g.save();g.translate(x,y);g.scale(w/40,h/40);g.globalAlpha*=alpha;flare(g,0,0);g.restore();
}
export function entranceFloor(g,x,y){court(g,x,y);}
export function threshold(g,x,y,{hero,time:t,reduced}){
  const close=clamp(1-Math.hypot((hero.x-x)*.8,hero.y-y-44)/368,0,1);
  const wave=reduced?.5:.5+.5*Math.sin(t*1.6);
  g.save();g.translate(x,y);
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    radiance(g,0,origin,127,74,.15+close*.26);
    radiance(g,0,centre,169,87,.15+close*(.16+.24*wave));
    for(const s of [-1,1]){
      wash(g,s*159,114,86,43,'#ffb95543');
      radiance(g,s*195,-5,90,40,.16+.1*wave);
    }
    for(let i=0;i<5;i++){
      const f=reduced?.3:Math.sin(t*1.37+i*.38)**6;
      radiance(g,0,51+12.6*i,27,6,close*f*.58);
    }
  }
  g.translate(0,centre);g.scale(1,pitch);
  g.globalAlpha=.38+close*.58;
  for(let i=0;i<6;i++){
    const a=i*TAU/6+t*.24;
    arc(g,0,0,109,109,a,a+.43,'#a1ffffa3',2.2);
    diamond(g,109*Math.cos(a),109*Math.sin(a),3.8,4.8,'#eaffff');
  }
  g.restore();
  if(reduced||close<.01)return;
  g.save();g.translate(x,y+centre);
  const amount=graphics.particles*.32;
  for(let i=0;i<amount;i++){
    const f=(t*(.18+i%5*.011)+i*.618)%1,a=i*2.4+f*1.7;
    const r=113-53*f,u=r*Math.cos(a),v=pitch*r*Math.sin(a)-f*(69+i%7*8);
    g.globalAlpha=close*Math.sin(f*Math.PI);
    if(graphics.light)radiance(g,u,v,9,12,.71);
    diamond(g,u,v,1.4,3,'#deffff');
  }
  g.restore();
}
