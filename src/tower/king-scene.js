import {clamp,ellipse,polygon} from '../engine/pixels.js';
import {gameFont} from '../engine/game-font.js';
import {kingChangeSeconds,kingIntroSeconds} from './enemies.js';

const tau=Math.PI*2;
function ease(t) {
  const x=clamp(t,0,1);
  return x*x*(3-2*x);
}
function stroke(g,color,width) {
  g.lineWidth=width;
  g.strokeStyle=color;
  g.stroke();
}
function light(g,x,y,r,color) {
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);
  fill.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=fill;
  g.fillRect(x-r,y-r,r*2,r*2);
}
function leaf(g,x,y,a,size,color) {
  const dx=Math.cos(a)*size,dy=Math.sin(a)*size;
  polygon(g,color,[[x-dx,y-dy],[x+dy*.36,y-dx*.36],[x+dx,y+dy],[x-dy*.36,y+dx*.36]]);
}

// Nested tracery on the title card and the summoning circle share a motif.
function seal(g,x,y,r,tilt,angle,color) {
  g.save();
  g.translate(x,y);
  g.scale(1,tilt);
  g.rotate(angle);
  for(const d of [1,.974,.81]) {
    g.beginPath();
    g.arc(0,0,r*d,0,tau);
    stroke(g,color,1.3);
  }
  g.beginPath();
  for(let i=0;i<12;i++) {
    g.rotate(tau/12);
    g.moveTo(0,-r*.38);
    g.quadraticCurveTo(r*.24,-r*.65,0,-r*.94);
    g.quadraticCurveTo(-r*.24,-r*.65,0,-r*.38);
    g.moveTo(0,-r*.81);
    g.lineTo(0,-r*.98);
  }
  stroke(g,color,1.35);
  g.restore();
}

function legend(g,y,size,words,ink,maxWidth) {
  g.font=gameFont(size);
  g.fillStyle=ink;
  g.textAlign='center';
  g.textBaseline='middle';
  g.fillText(words,0,y,maxWidth);
}

// The painted cut-in recedes to reveal a live, separately animated sprite.
// Its clock comes from the room. A stalled render cannot advance the fight.
export function kingOpening(g,image,remaining,reduced,floor) {
  const age=kingIntroSeconds-remaining;
  const {width:w,height:h}=g.canvas;
  const portrait=w<h;
  const unit=Math.min(w/960,h/520)*(portrait?1.55:1);
  const t=reduced?2:age;
  const enter=ease((t-.1)/.7),out=ease((age-2.73)/.71);
  if(out>=1) return;
  g.save();
  g.setTransform(1,0,0,1,0,0);
  g.globalAlpha=1-out;
  const bg=g.createLinearGradient(0,0,w,h);
  bg.addColorStop(0,'#062626e0');
  bg.addColorStop(.56,'#042422f9');
  bg.addColorStop(1,'#07171ef5');
  g.fillStyle=bg;
  g.fillRect(0,0,w,h);
  const cx=portrait?w*.5:w*.265,cy=h*(portrait?.32:.51);
  const size=Math.min(h*(portrait?.57:.96),w*(portrait?1:.59));
  light(g,cx,cy,size*.72,'#57bc7380');
  seal(g,cx,cy,size*.473,1,t*.12,'#ffe49a93');
  seal(g,cx,cy,size*.385,1,-t*.18,'#bdfcc39e');
  const x=cx-size*(.53+(1-enter)*.28),y=cy-size*.49+(1-enter)*size*.09;
  g.save();
  g.globalAlpha*=enter;
  g.imageSmoothingEnabled=true;
  g.drawImage(image,x,y,size,size);
  g.globalCompositeOperation='lighter';
  light(g,x+size*.378,y+size*.50,size*(.1+.035*Math.sin(t*5)),'#a4ff729d');
  g.restore();
  for(let i=0;i<58;i++) {
    const px=w*((i*.618+t*(.031+i%6*.009))%1);
    const py=h*(1-(i*.379+t*.09)%1);
    if(!portrait && px>w*.53 && py>h*.25 && py<h*.75) continue;
    leaf(g,px,py,i+t*2,unit*(2+i%6),['#ffc765aa','#76df9480','#fff6b6ca'][i%3]);
  }
  g.fillStyle='#031417';
  const bar=h*.056;
  g.fillRect(0,0,w,bar);
  g.fillRect(0,h-bar,w,bar);
  g.fillStyle='#c69750';
  g.fillRect(0,bar,w,1.5);
  g.fillRect(0,h-bar-1.5,w,1.5);
  const reveal=ease((t-.53)/.45);
  g.globalAlpha*=reveal;
  g.translate(w*(portrait?.5:.745),h*(portrait?.735:.5)+15*(1-reveal)*unit);
  g.scale(unit,unit);
  for(const sign of [-1,1]) {
    const y=sign*94;
    const line=g.createLinearGradient(-203,0,203,0);
    line.addColorStop(0,'#e8c27400');
    line.addColorStop(.5,'#ffe19b');
    line.addColorStop(1,'#e8c27400');
    g.fillStyle=line;
    g.fillRect(-203,y,406,1.3);
    for(const dx of [-20,0,20]) leaf(g,dx,y,0,dx?6:12,'#ffe0a4');
  }
  legend(g,-65,16,'THÔNG THIÊN THÁP   ·   TẦNG '+floor,'#b3ebc8',390);
  const gold=g.createLinearGradient(0,-42,0,40);
  gold.addColorStop(0,'#fffbda');gold.addColorStop(.65,'#ffdb86');gold.addColorStop(1,'#eaa654');
  legend(g,-19,39,'Thanh Mộc',gold,400);
  legend(g,24,43,'Yêu Vương',gold,400);
  legend(g,68,18,'Trấn Tháp Chi Chủ','#f7d7a3',380);
  g.restore();
}

export function kingAura(g,state,reduced,remaining) {
  const [king]=state.enemies;
  const {x,y,phase,phaseAt}=king;
  const time=reduced?0:state.elapsed;
  const red=phase>=3;
  if(phase===4) {
    const pulse=.19+.07*Math.sin(time*3);
    const rim=g.createRadialGradient(480,320,168,480,320,494);
    rim.addColorStop(0,'#aa250000');
    rim.addColorStop(1,'rgba(217,38,5,'+pulse+')');
    g.fillStyle=rim;
    g.fillRect(-50,-100,1100,900);
  }
  if(king.shield) {
    for(const e of state.enemies) {
      if(e.boss || !e.hp) continue;
      const dx=x-e.x,dy=y-e.y-41;
      g.beginPath();
      g.moveTo(e.x,e.y-21);
      g.quadraticCurveTo(e.x+dx*.5,e.y-68+dy*.5,x,y-62);
      stroke(g,'#0e422bad',5);
      stroke(g,'#97ffb2bd',1.7);
      for(let i=0;i<4;i++) {
        const k=(i*.25+time*.65)%1;
        ellipse(g,'#fff7a0',e.x+dx*k,e.y-21+dy*k-94*k*(1-k),3,3);
      }
      seal(g,e.x,e.y,37,.4,time*.65,'#a6ffccda');
    }
  }
  if(remaining || king.shield || red) {
    const color=phase===4?'#ff8255dd':red?'#ffc062a5':'#91ffb2c7';
    seal(g,x,y,red?94:77,.34,time*.53+remaining,color);
    light(g,x,y-12,99,red?'#ff622a3d':'#8cff6040');
  }
  if(phaseAt!=null && !reduced) {
    const t=(state.elapsed-phaseAt)/kingChangeSeconds[phase];
    if(t<1) seal(g,x,y,82+74*t,.47,t*1.42,red?'#ffbc7fe3':'#c2ffc1da');
  }
}

export function kingBurst(g,state,reduced,remaining) {
  const {x,y,phase,phaseAt,shield}=state.enemies[0];
  const age=state.elapsed-phaseAt;
  if(shield) {
    g.save();
    g.beginPath();
    g.ellipse(x,y-64,78,89,0,0,tau);
    stroke(g,'#5cf4bebd',2);
    const glass=g.createRadialGradient(x,y-64,48,x,y-64,87);
    glass.addColorStop(0,'#c5ffd200');
    glass.addColorStop(1,'#5effb18c');
    g.fillStyle=glass;g.fill();
    g.restore();
  }
  const t=remaining?clamp(1-remaining/.92,0,1):age/kingChangeSeconds[phase];
  if(!(t>0 && t<1)) return;
  const transform=phase===3,hot=phase>=3;
  const pulse=Math.sin(Math.PI*t);
  g.save();
  g.translate(x,y-65);
  if(reduced) {
    g.globalAlpha=pulse*.35;
    light(g,0,0,126,hot?'#ff9b45':'#96ff79');
  } else {
    const switchAt=.5;
    const surge=1-ease(Math.abs(t-switchAt)*4);
    g.globalAlpha=pulse;
    const green=!hot || (transform && t<switchAt);
    const color=green?'#a3ff89':'#ff823d';
    light(g,0,0,148,color+'a1');
    for(let i=0;i<38;i++) {
      const a=i*2.4+t*4;
      const r=transform?(22+Math.abs(t-switchAt)*215):t*126;
      const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.6+48-(i*31%63)-t*68;
      leaf(g,dx,dy,a+1.5,i%5+6,i%2?color:'#ffe490');
    }
    if(transform) {
      const half=14+93*surge;
      const shaft=g.createLinearGradient(-half,0,half,0);
      shaft.addColorStop(0,color+'00');shaft.addColorStop(.5,'#fffee3');shaft.addColorStop(1,color+'00');
      g.fillStyle=shaft;g.fillRect(-half,-500,half*2,575);
      g.globalAlpha=surge;
      light(g,0,0,178,'#fff9c8');
      ellipse(g,'#fffde3',0,0,93*surge,94*surge);
    }
  }
  g.restore();
}
