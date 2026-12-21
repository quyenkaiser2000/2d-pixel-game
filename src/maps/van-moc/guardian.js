import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {arc,contour,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {gates,bossSeat,den} from './layout.js';
import {fixtures,drawInMs,releaseMs} from './landmarks.js';

const {sin,cos,PI}=Math;
const stone=['#505d50','#636d5a','#586b5a','#59645b','#697462'];
const ringPitch=.55;
const stroke=(g,line,c,w=1)=>outline(g,line,c,w,false);
function branch(g,path,c,width) {
  contour(g,path);
  g.strokeStyle=c;g.lineWidth=width;g.stroke();
}

// Weathered segments of a once continuous stone compass. All grooves and
// fittings share the same ground-plane projection as the arrival court.
function compass(g,r,rand,gaps) {
  const point=(a,d)=>[cos(a)*d,sin(a)*d*ringPitch];
  const n=r>100?48:20;
  for(let i=0;i<n;i++){
    if(gaps&&[1,2,9,12,13,22,23,36,43].includes(i))continue;
    const a=i*TAU/n,b=(i+1)*TAU/n-.9/r;
    const inner=r*.905+rand()*2,outer=r+rand()*3;
    const p=[point(a,inner+2),point(a+.012,inner),point(b,inner+1),point(b,outer-2),
      point(b-.013,outer),point(a+.02,outer),point(a,outer-3)];
    polygon(g,'#182d2ede',p.map(([x,y])=>[x+1,y+3]));
    polygon(g,'#283a36',p.map(([x,y])=>[x,y+1.8]));
    polygon(g,stone[i%5],p);
    stroke(g,sin(a)<0?p.slice(4):p.slice(0,3),'#bbb583b3',1.3);
    const edge=r*.954;
    arc(g,0,0,edge,edge*ringPitch,a,b,'#283630',3);
    arc(g,0,-.4,edge,edge*ringPitch,a,b,'#ceb573',.92);
    if(gaps){
      for(let j=0;j<15;j++){
        const [u,v]=point(a+(b-a)*rand(),inner+(outer-inner)*rand());
        g.fillStyle=j%2?'#182d2973':'#f6e79c62';g.fillRect(u,v,rand()*2+.5,.88);
      }
      if(rand()<.45){
        stroke(g,[point(a+.04,outer),point(a+.066,edge),point(a+.047,edge-3),point(a+.09,inner)],'#303f37',1.2);
      }
      for(let j=0;j<16;j++){
        const [u,v]=point(a+(b-a)*rand()*.49,outer+rand()*9-6);
        ellipse(g,'#24382e',u,v+1.4,4.2,2.4);
        ellipse(g,j%2?'#526e37':'#70834a',u,v,3.7,1.9);
        ellipse(g,'#afaf639c',u-1,v-1,1.8,.8);
      }
    }
  }
}

function bud(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  for(const d of [-1,1]){
    const wing=[[0,8],[6*d,2],[14*d,-2],[9*d,6],[0,10]];
    polygon(g,'#1b4c3b',wing);
    outline(g,wing,'#e9c278',1.2);
  }
  diamond(g,0,0,7,12,'#233638');
  diamond(g,0,0,6,10,'#ecbd69');
  diamond(g,0,0,4.6,8.4,'#20896d');
  polygon(g,'#abffbd',[[0,7],[0,-8],[-4.3,0]]);
  diamond(g,0,0,1.8,5,'#ffffd6');g.restore();
}

const glade=smallSprite(740,255,217,g=>{
  const rand=randomFrom(8152),r=268;
  wash(g,0,1,338,202,'#183a2abe');
  wash(g,0,-149,316,99,'#12272995');
  compass(g,r,rand,true);
  // An inlaid leaf rosette has grown into the cracks. Keep the fighting
  // surface matte and reserve the brighter metal for the perimeter.
  g.save();g.scale(1,ringPitch);
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    const turn=rand()*.36+.19;
    g.globalAlpha=.31+turn*.32;
    const shape=[[48,0],[93,-21],[132,-23],[178,-10],[217,0],[171,17],[117,20],[70,6],[48,0]];
    contour(g,shape);
    g.fillStyle='#2a4d41';g.fill();
    g.strokeStyle='#bfa355';g.lineWidth=1.8;g.stroke();
    branch(g,[[70,0],[126,4],[164,0],[212,0]],'#b9b371',1.6);
    for(const side of [-1,1])branch(g,[[144,side*25],[192,side*31],[217,side*51],[231,side*39],[222,side*26],[214,side*35]],'#c6a863',1.8);
  }
  g.restore();
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const x=cos(a)*r*.84,y=sin(a)*r*.84*ringPitch;
    ellipse(g,'#192e2f',x,y+1,13,7.5);
    ellipse(g,'#4b594a',x,y-1,12,6.3);
    arc(g,x,y-1,10,5,0,TAU,'#e4c376',1);
    diamond(g,x,y-1,8,4,'#87d698');
    diamond(g,x,y-2,4,2,'#ffedad');
  }
  for(let i=0;i<1450;i++){
    const a=rand()*TAU,d=rand()**.5*240;
    const x=cos(a)*d,y=sin(a)*d*ringPitch;
    g.fillStyle=i%2?'#0e262352':'#dae2993a';g.fillRect(x,y,rand()*2+1,.9);
  }
},{density:2});

const silk=smallSprite(680,249,207,g=>{
  const rand=randomFrom(832);
  wash(g,3,-150,257,92,'#0e1325ce');
  wash(g,0,7,319,184,'#5226578c');
  // Irregular spans pulled between the foot of the cave and the rock fans.
  const anchors=Array.from({length:19},(_,i)=>{
    const a=i*TAU/19+rand()*.16,d=208+rand()*121;
    return [cos(a)*d,sin(a)*d*.56];
  });
  function on(i,t){
    const [x,y]=anchors[i%anchors.length];
    return [x*t,y*t];
  }
  for(let i=0;i<anchors.length;i++){
    stroke(g,[on(i,.26+rand()*.23),on(i,1)],'#ded3fd46',.95);
    for(let j=3;j<9;j++){
      if(rand()>.67)continue;
      const t=j*.11,a=on(i,t),b=on(i+1,t);
      const line=[a,[(a[0]+b[0])*.413,(a[1]+b[1])*.408],b];
      branch(g,line,j%2?'#9e99c83b':'#d5c5ff59',.78);
      if(rand()>.79){
        const [x,y]=a;
        ellipse(g,'#c2b7ecb3',x,y,1.15,.9);
        wash(g,x,y,6,5,'#cdbdff85');
      }
    }
  }
},{density:2});

function petals(g,fill,rim,vein){
  for(let i=0;i<8;i++){
    const a=i*TAU/8,point=(u,v)=>[cos(a)*u-sin(a)*v,(sin(a)*u+cos(a)*v)*ringPitch];
    const edge=[point(6,0),point(20,-7),point(29,-6),point(44,0),point(29,6),point(20,7)];
    polygon(g,fill,edge);outline(g,edge,rim);
    stroke(g,[point(12,0),point(38,0)],vein);
  }
}
const seal=smallSprite(166,56,55,g=>{
  wash(g,0,0,79,49,'#0b2122b9');
  ellipse(g,'#22423ee6',0,0,53,29);
  compass(g,57,randomFrom(340),false);
  petals(g,'#386253','#ad9a67','#78b58b');
},{density:2});
const bloom=smallSprite(122,36,36,g=>{
  petals(g,'#57ebb3','#fff7b9','#ffffff');
  arc(g,0,0,54,54*ringPitch,0,TAU,'#ffda92',1.6);
  diamond(g,0,0,8,6,'#fff7ce');
},{density:2});
const emblem=smallSprite(118,58,58,g=>{
  wash(g,0,0,56,55,'#62ffb38e');
  ellipse(g,'#113933cd',0,0,20,20);
  for(const [r,c] of [[20,'#ffd588'],[18,'#6eb886']])arc(g,0,0,r,r,0,TAU,c,1.15);
  for(let i=0;i<4;i++)diamond(g,cos(i*PI/2)*20,sin(i*PI/2)*20,2.5,3,'#fff4ba');
  bud(g,0,0,1.04);
},{density:2});

// Tie the inner strands to the two braziers. The light on the ground
// still traces the entire width of the area blocked by the server.
const thresholds=gates.map(([x,y,w,h],index)=>{
  const lamps=fixtures.filter(p=>p.gate===index);
  const span=h?lamps[1].y-lamps[0].y:lamps[1].x-lamps[0].x;
  return {x,y,w,h,half:span/2,lamps};
});

// Pin the bars to the two collision thresholds. Keep the lock in screen
// pixels so that it remains readable when the whole dungeon fits in view.
export function drawSealedPasses(g,left,top,scale,whole){
  for(const {x,y,w,h} of thresholds){
    const u=left+x*scale,v=top+y*scale,dx=w*scale/2,dy=h*scale/2;
    if(u+dx<-14||v+dy<-14||u-dx>g.canvas.width+14||v-dy>g.canvas.height+14)continue;
    g.save();
    g.translate(Math.round(u),Math.round(v));
    g.lineCap='round';
    const ends=[[-dx,-dy],[dx,dy]];
    stroke(g,ends,'#0a222a',whole?5:7);
    stroke(g,ends,'#78ecc1',whole?2:3);
    for(const [a,b] of ends)diamond(g,a,b,2.5,3,'#ffe09a');
    if(!whole)g.scale(1.35,1.35);
    ellipse(g,'#112932',0,0,9,9);
    arc(g,0,0,8,8,0,TAU,'#81ebbe',1.2);
    arc(g,0,-1,3,4,Math.PI,TAU,'#ffde95',1.8);
    g.fillStyle='#ffde95';g.fillRect(-4,-1,8,6);
    g.fillStyle='#183032';g.fillRect(-1,.5,2,3);
    g.restore();
  }
}

function curtain(g,vertical,len,half,t,fade,reduced){
  // Project the seal across the path. Height always points up on screen,
  // including the east gate, which is seen almost edge-on.
  const point=(s,z)=>vertical?[.27*z,s-z]:[s,-z];
  const width=vertical?32:72;
  const gradient=g.createLinearGradient(0,0,vertical?width:0,vertical?0:-width);
  gradient.addColorStop(0,'#91ffbcac');gradient.addColorStop(.24,'#29cc9184');
  gradient.addColorStop(1,'#36d49500');
  polygon(g,gradient,[point(-half,0),point(half,0),point(half,116),point(-half,116)]);
  const edge=g.createLinearGradient(...point(-len,0),...point(len,0));
  for(const [at,c] of [[0,'#77ffbf00'],[.13,'#a8ffcd'],[.87,'#a8ffcd'],[1,'#77ffbf00']])edge.addColorStop(at,c);
  stroke(g,[point(-len,0),point(len,0)],edge,2);
  for(let row=0;row<3;row++){
    const strand=[];
    for(let i=-48;i<=48;i++){
      const s=i/48;
      const z=(row===0?41:22)+sin(s*PI*3+t*1.4+row*2.6)*(row===0?8:13);
      strand.push(point(s*half*(1-fade*fade),(z*(1-s*s)+4)*(1-fade)));
    }
    branch(g,strand,row?'#b0ffb9aa':'#ffe4a7d9',row?1:1.55);
  }
  if(!reduced)for(let i=0;i<60*graphics.particles/100;i++){
    const seed=i*13.31,age=(t*(.37+.18*sin(seed))+i*.619)%1;
    const [u,v]=point(half*(i*.763%1*2-1),age*(46+30*cos(seed))+fade*63);
    const x=u+sin(age*5+seed)*6;
    g.globalAlpha=(1-fade)*sin(PI*age);
    diamond(g,x,v,1+sin(seed)*.54,2.1+sin(age*PI),i%3?'#f5ffd5':'#76ffce');
  }
  g.globalAlpha=1-fade;
  emblem(g,0,(-31+sin(t*1.87)*2)*(1-fade*fade));
  if(fade)return;
  g.font=gameFont(13);g.textAlign='center';g.lineWidth=4;g.strokeStyle='#10292c';
  const label='Kết giới Cổ Thụ';
  g.strokeText(label,0,-67);g.fillStyle='#fff4cb';g.fillText(label,0,-67);
}

// Each spark leaves the glass of a real lamp and arcs into the floor socket.
// The eastern pass runs into the screen, so bend its two trails sideways.
function drawIn(g,gate,level,heightAt,phase){
  const head=phase*phase,tail=Math.max(0,head-.45);
  g.globalAlpha=sin(phase*PI);
  for(const p of gate.lamps){
    const dx=p.x-gate.x,dy=p.y-(heightAt?.(p.x,p.y)??0)-level-54;
    const path=[];
    for(let j=0;j<=16;j++){
      const f=tail+(head-tail)*j/16,bend=sin(PI*f);
      path.push([dx*(1-f)+(gate.h?Math.sign(dy)*bend*44:0),dy*(1-f)-bend*42]);
    }
    const [x,y]=path.at(-1);
    if(graphics.light){
      branch(g,path,'#73ffc451',8);
      wash(g,x,y,28,26,'#ffd97dc9');
    }
    branch(g,path,'#ffdf94',1.7);
    diamond(g,x,y,4,7,'#ffffda');
  }
}

function release(g,age){
  const start=drawInMs-100;
  if(age<=start)return;
  const u=(age-start)/(releaseMs-start),spread=1-(1-u)**3;
  const power=Math.min(1,u*7)*(1-u)**1.6;
  g.globalAlpha=power;
  if(graphics.light){
    g.globalCompositeOperation='lighter';
    wash(g,0,0,156,156*ringPitch,'#51efae9c');
    wash(g,0,-18,42,72,'#ffe88b93');
    g.globalCompositeOperation='source-over';
  }
  bloom(g,0,0);
  // The first wave follows the compass pitch. A second, broken wave curls
  // out under the rising leaves, never above the player or their name.
  const r=15+spread*161;
  arc(g,0,0,r,r*ringPitch,0,TAU,'#96ffd9',2.2);
  for(let i=0;i<8;i++){
    const a=i*TAU/8+spread*.9;
    arc(g,0,0,r*.81,r*.81*ringPitch,a,a+.5,'#ffe3a5',1.7);
  }
  for(let i=0;i<40*graphics.particles/100;i++){
    const seed=i*13.31,f=(u-.105*(i*.643%1))/(.76+.13*sin(seed));
    if(f<=0||f>=1)continue;
    const a=seed+f*1.8,d=12+(1-(1-f)**2)*(81+41*cos(seed*4));
    const x=d*cos(a),y=d*sin(a)*ringPitch-f*(93+40*sin(seed));
    g.globalAlpha=sin(PI*f);
    if(i%3)diamond(g,x,y,1.3,2.8,'#ffedaf');
    else{
      const dx=cos(a*2)*5,dy=sin(a*2)*5;
      polygon(g,'#81ffc4',[[x-dx,y-dy],[x+dy*.55,y-dx*.55],[x+dx,y+dy],[x-dy*.2,y+dx*.2]]);
    }
  }
}

export function sanctuaries(g,b,t,reduced,age=0,heightAt){
  const near=(x,y,w,h)=>x+w>b.x&&x-w<b.x+b.width&&y+h>b.y&&y-h<b.y+b.height;
  if(near(...den,346,259))silk(g,...den);
  if(near(...bossSeat,380,260)){
    g.save();
    g.translate(0,-(heightAt?.(...bossSeat)??0));
    glade(g,...bossSeat);
    if(graphics.treeAura){
      g.save();
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        g.globalAlpha=.67+.31*sin(2*t-i*TAU/6);
        wash(g,bossSeat[0]+cos(a)*225,bossSeat[1]+sin(a)*124,32,18,
          i%2?'#eaff913f':'#79ffaf63');
      }
      g.restore();
    }
    g.restore();
  }
  for(const gate of thresholds){
    const {x,y,w,h,half}=gate;
    if(!near(x,y,w/2+184,h/2+210))continue;
    const level=y-(heightAt?.(x,y)??0);
    seal(g,x,level);
    if(age>=releaseMs)continue;
    g.save();g.translate(x,level);
    if(age<drawInMs){
      const fade=age/drawInMs;
      g.globalAlpha=1-fade;
      curtain(g,h,(w||h)/2,half,t,fade,reduced);
      if(age>0)drawIn(g,gate,level,heightAt,fade);
    }
    release(g,age);
    g.restore();
  }
}
