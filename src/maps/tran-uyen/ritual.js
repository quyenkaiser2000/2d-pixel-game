import {resetMs} from './event.js';
import {sealPlaza} from '../tong-mon/island-layout.js';
import {wash} from '../tong-mon/inlay-art.js';
import {drawBreach} from './breach.js';
import {drawChains} from './gate.js';

const unit=x=>Math.min(1,Math.max(0,x));
const tau=2*Math.PI;
export function ritual(state,reduced){
  if(!state)return;
  const now=Date.now()+(state.offset??0);
  const won=state.status==='won',lost=state.status==='lost';
  const end=won||lost?unit((now-state.deadline+resetMs)/4000):0;
  const opening=state.status==='gather'?unit(1-(state.deadline-now)/5000):1;
  const boss=state.bossAt&&!won&&!lost?unit((now-state.bossAt)/3300):0;
  const flash=Math.max(Math.sin(opening*Math.PI),Math.sin(end*Math.PI),Math.sin(boss*Math.PI));
  const opened=unit((opening-.28)*1.6)*(won?1-unit(end*1.5):1);
  return {won,lost,end,opening,boss,opened,flash:reduced?0:flash,reduced,
    hp:won?1:state.hp/12000,broken:state.reason==='altar'};
}

function ring(g,x,y,r,color,width=2){
  g.beginPath();g.ellipse(x,y,r,.62*r,0,0,tau);
  g.lineWidth=width;g.strokeStyle=color;g.stroke();
}
function sparks(g,x,y,r,p,color){
  for(let i=0;i<46;i++){
    const a=i*2.4,d=r*(.4+.6*((i*73)%47)/47);
    g.fillStyle=i%4?color:'#fff0cd';
    g.fillRect(Math.round(x+d*Math.cos(a)),Math.round(y+.54*d*Math.sin(a)-p*(i%11)*4),2,2+i%5);
  }
}
export function chains(g,p,viewer,fx,t){
  if(!fx)return drawChains(g,p,viewer);
  const split=unit(fx.opened*2);
  if(split===1)return;
  g.save();
  const shake=fx.flash*Math.sin(t*44)*2;
  g.translate(shake,split*split*34);
  g.globalAlpha=1-split;
  drawChains(g,p,viewer);
  g.restore();
}
export function portal(g,p,fx,t){
  if(!fx)return drawBreach(g,p,t);
  const pulse=fx.reduced?0:Math.sin(fx.boss*Math.PI);
  if(fx.opened){
    g.save();g.translate(p.x,p.y);g.scale(fx.opened*(1+.27*pulse),1);g.translate(-p.x,-p.y);
    drawBreach(g,p,t);
    g.restore();
  }
  if(fx.flash>.02){
    g.save();g.globalAlpha=fx.flash;
    sparks(g,p.x,p.y-15,85,fx.won?1-fx.end:fx.opened,fx.won?'#7cfff0':'#ff6b4e');
    g.restore();
  }
}
export function barrier(g,fx,t){
  if(!fx)return;
  const {x,y}=sealPlaza;
  const damage=[.75,.5,.25,.1].filter(n=>fx.hp<=n).length;
  const color=fx.lost?'#ff474c':damage>1?'#ffad50':'#6fe6ff';
  g.save();g.translate(x,y);
  g.globalAlpha=(fx.lost?1-fx.end:.55+fx.flash*.4)*(fx.reduced?1:.88+.12*Math.sin(t*(2+damage*2)));
  ring(g,0,0,143,color);
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    g.save();g.translate(Math.cos(a)*143,Math.sin(a)*89);g.rotate(Math.PI/4);
    g.fillStyle=color;g.fillRect(-2,-2,5,5);g.restore();
  }
  g.globalAlpha=.9;
  for(let i=0;i<(fx.broken?12:damage*2);i++){
    g.save();g.scale(1,.62);g.rotate(i*2.4);
    g.beginPath();g.moveTo(150,0);g.lineTo(126,-9);g.lineTo(110,6);g.lineTo(82,-2);
    g.strokeStyle='#351537';g.lineWidth=5;g.stroke();
    g.strokeStyle='#ff625a';g.lineWidth=1.7;g.stroke();g.restore();
  }
  if(fx.flash>.02){
    g.globalAlpha=fx.flash;
    const phase=fx.won||fx.lost?fx.end:fx.opening;
    ring(g,0,0,15+phase*420,color,4);
    sparks(g,0,0,150*phase,phase,color);
  }
  g.restore();
}

// Screen-space accents stay visible on any lane. No camera lock or combat pause.
export function atmosphere(g,b,fx,t){
  if(!fx)return;
  const {x,y,width:w,height:h}=b;
  const danger=fx.hp<=.25&&!fx.won;
  const storm=fx.reduced?0:Math.sin(fx.boss*Math.PI);
  const intensity=fx.flash*.54+(fx.lost?.38:danger?.24:0);
  if(intensity<.01)return;
  const color=fx.won?'#56fff0':danger||fx.lost?'#ff2943':'#bc39db';
  g.save();g.translate(x,y);
  const fog=g.createRadialGradient(w/2,h/2,h*.21,w/2,h/2,Math.hypot(w,h)*.52);
  fog.addColorStop(0,color+'00');fog.addColorStop(1,color);
  g.globalAlpha=intensity;g.fillStyle=fog;g.fillRect(0,0,w,h);
  if(storm>.03){
    g.globalAlpha=storm*.85;
    for(const side of [-1,1]){
      let u=w*(.5+side*.35);
      g.beginPath();g.moveTo(u,0);
      for(let i=1;i<14;i++){
        u+=Math.sin(i*51+Math.floor(t*7))*32-side*6;
        g.lineTo(Math.round(u),Math.round(h*i/24));
      }
      g.lineWidth=8;g.strokeStyle='#ad29bc';g.stroke();
      g.lineWidth=2;g.strokeStyle='#ffe2ec';g.stroke();
      wash(g,u,h*13/24,90,48,'#e645a188');
    }
  }
  g.restore();
}
