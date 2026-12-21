import {canvas,ellipse} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';
import {basics,roster} from './enemies.js';

const tau=Math.PI*2,ivory='#fff6da';
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
function line(g,points,c,w=2,fill=false){
  g.beginPath();
  for(const [x,y] of points)g.lineTo(Math.round(x),Math.round(y));
  if(fill){g.fillStyle=c;g.fill();}
  else{g.strokeStyle=c;g.lineWidth=w;g.stroke();}
}
function arc(g,r,start,end,c,w){
  g.beginPath();g.arc(0,0,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function spark(g,x,y,r,c){
  g.fillStyle=c;
  g.fillRect(x-r,y-1,2*r,3);g.fillRect(x-1,y-r,3,2*r);
  g.fillStyle=ivory;g.fillRect(x-1,y-1,3,3);
}
function seal(g,r,p,c){
  g.save();g.rotate(p*.6);
  for(let i=0;i<8;i++){
    g.rotate(tau/8);
    arc(g,r*.91,.09,.7,c,2);
    line(g,[[r*.78,0],[r*.9,-5],[r,0],[r*.9,5],[r*.78,0]],ivory);
    line(g,[polar(.28,r*.82),polar(.39,r*.89),polar(.5,r*.82)],c);
  }
  g.restore();
}
function flame(g,x,y,r,t,c){
  wash(g,x,y,r*2,r*2,c+'bb');
  for(let j=0;j<4;j++){
    const s=r*(1-j*.21);
    const dx=s*Math.sin(6*t+j);
    line(g,[[x,y+s],[x-s,y],[x-s*.62,y-s*1.5],[x-s*.42,y-s*.65],
      [x+dx,y-s*2.3],[x+s*.72,y-s*.4],[x+s,y],[x+s*.55,y+s*.7]],
    ['#105765',c,'#91ffed',ivory][j],0,true);
  }
}
function eye(g,p,c){
  const h=5+14*Math.sin(p*Math.PI*.85);
  wash(g,0,0,76,51,c+'aa');
  for(const s of [-1,1]){
    line(g,[[-43,0],[-16,h*s],[2,(h+3)*s],[21,h*.85*s],[43,0]],c,5);
    line(g,[[-50,0],[0,1.65*h*s],[50,0]],ivory,1.8);
  }
  ellipse(g,'#200831',0,0,14,h);ellipse(g,c,0,0,9,h*.9);
  ellipse(g,ivory,0,0,3,h*.76);
}
function rupture(g,r,f){
  for(let i=0;i<12;i++){
    g.rotate(tau/12);
    const x=r*(.58+i%3*.14)*Math.min(1,.55+f*2);
    const h=(25+i%4*11)*Math.sin(Math.PI*f);
    const crack=[[0,0],[x*.44,-9],[x*.48,6],[x,-3]];
    line(g,crack,'#6c211e',9);line(g,crack,'#ff8315',5);line(g,crack,ivory);
    g.save();g.translate(x,0);g.rotate(-(i+1)*tau/12);
    line(g,[[-14,0],[4,-h],[15,-h*.23],[11,3]],'#301c33',0,true);
    line(g,[[-14,0],[4,-h],[-1,-7]],'#ff9734',0,true);
    line(g,[[4,-h],[15,-h*.23],[9,-h*.35]],'#fb4928',0,true);g.restore();
  }
}
function reap(g,r,f,spin){
  const edge=spin?tau*f:2.6*f-1.3;
  for(let j=0;j<3;j++){
    const points=[],radius=r*(1-.18*j);
    for(let i=0;i<=32;i++)points.push(polar(edge-i*(spin?.08:Math.min(.08,f*2.6/32)),radius-i*.75));
    for(let i=32;i>=0;i--)points.push(polar(edge-i*(spin?.08:Math.min(.08,f*2.6/32)),radius-i*.75-24*Math.sin(i*Math.PI/32)));
    line(g,points,'#ff3924',0,true);line(g,points.slice(0,33),'#ffad36',7);
    line(g,points.slice(0,27),ivory,3);
  }
}
function impact(g,m,z,f,c){
  const r=z.r;
  g.globalAlpha=Math.min(1,(1-f)*3);
  if(m.kind==='huyet-nga'){
    g.rotate(z.angle);
    for(const y of [-22,0,22]){
      const x=r+f*8;
      line(g,[[6,y],[x*.63,y-8],[x,y],[x*.65,y+6]],'#ec132e',0,true);
      line(g,[[24,y],[x*.7,y-3],[x,y]],ivory,3);
      spark(g,x-13,y,9,c);
    }
    return;
  }
  if(m.kind==='do-hon'){g.rotate(z.angle);reap(g,r,f,m.follow);return;}
  arc(g,r*(.5+.5*f),0,tau,c,7);arc(g,r*(.47+.5*f),0,tau,ivory,2);
  if(m.kind==='thiet-giap')rupture(g,r,f);
  if(m.kind==='nhiep-hon'){
    for(let i=0;i<8;i++){
      const [x,y]=polar(i*tau/8+f,r*.6);flame(g,x,y-20*f,15,f+i,c);
    }
    flame(g,0,-24*f,32,f,c);
  }
  if(m.kind==='ma-quan'){
    wash(g,0,0,r,r*.8,c+'cd');
    for(let i=-1;i<=1;i++){
      const points=[[0,0]];
      for(let j=1;j<=12;j++)points.push([i*j*5+Math.sin(j*4+i+Math.floor(f*8))*15,-j*23]);
      line(g,points,'#6325df',19);line(g,points,c,9);line(g,points,ivory,3);
    }
  }
  for(let i=0;i<28;i++){
    const [x,y]=polar(i*2.4,r*(.42+f*.56)*(1-i%3*.12));
    spark(g,x,y-f*(i%5)*12,3+i%6,c);
  }
}

// Keep hard edges on a two-world-unit pixel grid. Reuse one scratch surface.
let buffer;
export function drawAbyss(g,m,reduced){
  if(reduced||!m.zones.length)return;
  buffer??=canvas(240,288);
  const b=buffer.getContext('2d'),c=roster[m.kind].color;
  const hit=m.state==='hit',p=hit?1-m.timer/m.recovery:1-m.timer/m.duration;
  for(const z of m.zones){
    b.clearRect(0,0,240,288);b.save();b.setTransform(.5,0,0,.5,120,168);
    if(hit)impact(b,m,z,p,c);
    else if(m.kind==='ma-quan'){
      seal(b,z.r,p,c);eye(b,p,c);
    }else if(m.kind==='nhiep-hon'){
      seal(b,z.r,p,c);
      for(let i=0;i<3;i++){
        const [x,y]=polar(i*tau/3+p*4,z.r*(1-p)*.86);
        flame(b,x,y,7+7*p,p+i,c);
      }
    }else if(m.kind==='thiet-giap'||m.follow)seal(b,z.r,p,c);
    else{
      b.rotate(z.angle);
      for(let i=0;i<3;i++){
        const r=z.r*((p+i/3)%1);
        line(b,[[r-12,-12],[r,0],[r-12,12]],ivory,3);
      }
    }
    b.restore();
    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(buffer,z.x-240,z.y-336,480,576);g.restore();
  }
}

// Draw after the actors so the strike stays visible over large silhouettes.
export function drawBasic(g,m,reduced){
  const a=m.basic,p=a.progress,c=roster[m.kind].color;
  const dx=a.x-m.x,dy=a.y-m.y-21;
  const ranged=basics[m.kind].ranged;
  const t=Math.min(1,Math.max(0,(p-(ranged?.25:.39))/(ranged?.4:.26)));
  const fade=Math.min(1,(1-p)*3.8);
  g.save();g.translate(m.x,m.y);
  if(!reduced){
    g.save();g.globalAlpha=fade;
    if(ranged){
      const boss=m.kind==='ma-quan',sx=m.hand*(boss?62:23),sy=boss?-105:-52;
      const heading=Math.atan2(dy-sy,dx-sx);
      const point=u=>[sx+(dx-sx)*u,sy+(dy-sy)*u-Math.sin(u*Math.PI)*(boss?15:40)];
      if(p<.65){
        for(let i=12;i>=0;i--){
          const [x,y]=point(Math.max(0,t-i*.022));
          g.globalAlpha=(1-i/13)*Math.min(1,p*6);
          ellipse(g,c,x,y,9-i*.65,8-i*.56);
        }
        const [x,y]=point(t);
        g.translate(x,y);wash(g,0,0,42,42,c+'b8');
        if(boss){
          g.rotate(heading);
          for(const j of [-1,1]){
            line(g,[[-24,j*15],[10,0],[-17,j*5]],'#9950fb',0,true);
            line(g,[[-26,j*15],[10,0]],c,2);
          }
          line(g,[[-22,0],[-3,-9],[30,0],[-3,9]],c,0,true);
          line(g,[[-15,0],[0,-4],[25,0],[0,4]],ivory,0,true);
        }else flame(g,0,0,11,p,c);
      }
    }else if(p>.34){
      g.rotate(m.angle);g.scale(1,m.hand);
      const r=Math.hypot(dx,dy+21);
      g.translate(-21*Math.sin(m.angle),-21*Math.cos(m.angle)*m.hand);
      if(m.kind==='huyet-nga'){
        for(const offset of [-12,0,12]){
          const x=r+offset,y=-34+68*t;
          const pts=[[x-8,-34],[x+4,-34+29*t],[x+9,y],[x-3,y-9],[x-6,y-22]];
          line(g,pts,'#bc1235',0,true);line(g,pts.slice(0,3),c,7);
          line(g,pts.slice(0,3),ivory,2);spark(g,x+9,y,5,c);
        }
      }else if(m.kind==='do-hon'){
        const edge=-1.02+1.85*t;
        for(let i=0;i<20;i++){
          const f=i/20,angle=-1.08+(edge+1.08)*f;
          const next=angle+(edge+1.08)/20+.012;
          const w=2+Math.sin(f*2.6)*18;
          arc(g,r+7-w*.5,angle,next,'#cd2430',w);
          arc(g,r+8-w*.25,angle,next,'#ff8127',w*.5);
          arc(g,r+9,angle,next,ivory,1+f*4);
          if(i%3===1){
            const [x,y]=polar(angle,r-w*.6);
            line(g,[[x,y],polar(angle-.1,r-w*1.45),polar(next,r)],'#f54117',0,true);
          }
        }
        const [x,y]=polar(edge,r+9);spark(g,x,y,13,c);
        for(let i=0;i<15;i++){
          const [x,y]=polar(edge-i*.10,r+19+i%4*4);
          g.fillStyle=i%3?c:ivory;g.fillRect(x,y,4,4);
        }
      }else{
        g.translate(r*t,0);
        for(let i=-2;i<=2;i++)line(g,[[-54-i*i*6,i*8],[1,i*7]],i?c:ivory,3);
        wash(g,0,0,40,40,'#ff8106ad');
        for(let i=0;i<2;i++){
          g.rotate(Math.PI/8);
          line(g,Array.from({length:9},(_,k)=>polar(k*tau/8,20-i*7)),i?ivory:c,4);
        }
      }
    }
    g.restore();
  }
  if(a.hit){
    const k=(p-.65)/.35;
    g.translate(dx,dy);g.globalAlpha=fade;
    wash(g,0,0,42,42,c+'cf');
    spark(g,0,0,Math.max(3,18-16*k),ivory);
    if(!reduced)for(let i=0;i<12;i++){
      const [x,y]=polar(i*2.4,12+(i%4+1)*11*k);
      line(g,[[x*.68,y*.68],[x,y]],i%3?c:ivory,3);
    }
  }
  g.restore();
}
