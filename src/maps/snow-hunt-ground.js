import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {snowClearings} from './snow-camp-layout.js';
import {outline,TAU,wash} from './tong-mon/inlay-art.js';
import {drawStoneChip} from './tong-mon/rock-art.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const stone=['#3a4e69','#586781','#72859a','#90b0c1','#eaf7fd'];
const earth=['#493d49','#665769','#74656a','#9b7c6b','#d9be9c'];
const frost=['#374061','#396283','#618695','#62bed3','#d4ffff'];

// A continuous trail of paw marks curves away from each den. Use the
// local tangent for the toe prints and alternate the two sides of a stride.
function tracks(g,x,y,angle,hoof,rand) {
  const step=hoof?10:7;
  for(let i=0;i<10;i++) {
    angle+=.19*(rand()-.5)+.045;
    const dx=Math.cos(angle),dy=Math.sin(angle),s=i%2?-1:1;
    x+=dx*step;y+=dy*step*.55;
    g.save();g.translate(x+dy*s*2,y-dx*s);g.scale(1,.62);g.rotate(angle);
    g.globalAlpha*=.65-i*.046;
    for(const k of [-1,1]) {
      ellipse(g,'#efffff',0,k*1.25+1,hoof?2.7:1.7,1.1);
      ellipse(g,'#3d4f69',0,k*1.25,hoof?2.5:1.7,1.1);
    }
    if(!hoof) for(const k of [-1,0,1]) ellipse(g,'#2f4760',2.9,k*1.9,.8,.8);
    g.restore();
  }
}

function burrow(g,rand) {
  wash(g,0,1,24,9,'#375073c9');
  polygon(g,'#536479',[[-18,0],[-11,-7],[1,-10],[12,-6],[18,1],[9,4],[-11,4]]);
  polygon(g,'#9cb4c8',[[-17,0],[-11,-7],[0,-11],[13,-6],[16,1],[11,3],[1,-1],[-15,3]]);
  polygon(g,'#eafbff',[[-18,0],[-12,-7],[0,-12],[12,-7],[16,-2],[8,-5],[3,-3],[-7,-4],[-10,0]]);
  ellipse(g,'#506077',0,0,9,4.9);
  ellipse(g,'#1b3149',0,.5,7.8,3.9);
  ellipse(g,'#101e31',-1,0,5.6,2.4);
  for(let i=0;i<11;i++) {
    const a=rand()*Math.PI;
    drawStoneChip(g,Math.cos(a)*(10+rand()*4),Math.sin(a)*5,1+rand()*2,.25,stone);
  }
  pixel(g,-5,4,7,1,'#f2ffff');
}

export function silk(g,rand) {
  wash(g,0,0,23,11,'#70648bd6');
  for(let i=0;i<7;i++) {
    const x=rand()*30-15;
    line(g,[[0,2],[x*.67,-2],[x,-4-rand()*11]],'#4e536e',1.45);
    line(g,[[0,3],[x*.67,0],[x,-2-rand()*5]],'#cccfff',.85);
  }
  for(const [x,y,s] of [[-6,-2,.82],[2,-4,1.03],[7,1,.61],[-2,3,.68]]) {
    g.save();g.translate(x,y);g.scale(s,s);g.rotate((rand()-.5)*.9);
    ellipse(g,'#47456d',0,-6,5.8,8.3);
    ellipse(g,'#9284c1',0,-6.5,5,7.45);
    ellipse(g,'#dcd1ff',-.7,-7.8,4,5.9);
    for(let i=-1;i<=1;i++) {
      const h=-7+i*3;
      line(g,[[-4,h+1],[0,h],[4,h-2]],'#fcffff',1.3);
      line(g,[[-4,h-2],[4,h+2]],'#737fccaa',.85);
    }
    pixel(g,-3,-11,2,2,'#ffffff');
    g.restore();
  }
  for(let j=0;j<6;j++) {
    const w=12+rand()*12;
    line(g,[[-w,0],[-6,3+j*.62],[4,4],[w,rand()*7-2]],'#edfcffb3',.68);
  }
}

function seam(g,rand) {
  wash(g,0,0,29,14,'#56becec4');
  for(let j=0;j<4;j++) {
    const a=j*TAU/4+rand()*.85;
    const p=Array.from({length:6},(_,i)=>[i*7*Math.cos(a)+rand()*5,i*4*Math.sin(a)+rand()*3]);
    line(g,p,'#457398b0',1.7);
    line(g,p.map(([x,y])=>[x,y+.94]),'#c1ffff',.95);
  }
  for(let j=0;j<6;j++) {
    const x=rand()*24-12,h=4+rand()*10,w=h*.28;
    const tip=[x+x*.44,-h];
    polygon(g,'#305683',[[x-w,0],[x-w,-.58*h],tip,[x+w,-h*.57],[x+w,1],[x,2]]);
    polygon(g,'#5dd2e8',[[x-w+.5,0],[x-w+.5,-h*.52],tip,[x,.7]]);
    polygon(g,'#d4feff',[[x-w,-h*.58],tip,[x,-h*.4]]);
    line(g,[[x-w,0],[x,1],[x+w,0]],'#e7ffff');
  }
}

function scrape(g,rand) {
  g.rotate((rand()-.5)*1.35);
  wash(g,0,0,28,12,'#59495e99');
  for(let i=0;i<4;i++) {
    const x=i*4-9,y=rand()*4-1;
    const p=[[x-10,y+7],[x-3,y+1],[x+3,y-2],[x+8,y-7]];
    line(g,p,'#cce1eb',3);
    line(g,p.map(([u,v])=>[u,v+.89]),'#735955',1.34);
    drawStoneChip(g,x-8,y+8,1.5+rand()*2.4,.2,earth);
  }
  for(let i=0;i<6;i++) {
    const a=rand()*TAU;
    drawStoneChip(g,Math.cos(a)*18,Math.sin(a)*8,1.2+rand()*3.8,.05,earth);
  }
}

// Lư đồng đổ và giấy phù cháy dở quanh vệt mực.
function ashes(g,rand) {
  wash(g,0,1,34,15,'#1c1826b8');
  for(let i=0;i<9;i++) {
    const a=rand()*TAU,r=12+rand()*20;
    ellipse(g,'#17131fa0',Math.cos(a)*r,Math.sin(a)*r*.5,3+rand()*6,1.5+rand()*2.4);
  }
  polygon(g,'#33241c',[[-13,2],[-10,-9],[8,-12],[13,-3],[9,5],[-6,7]]);
  polygon(g,'#8d6331',[[-12,1],[-9,-9],[7,-12],[11,-4],[7,3],[-5,5]]);
  polygon(g,'#c89a4c',[[-9,-9],[7,-12],[9,-8],[-9,-5]]);
  ellipse(g,'#1b1418',9,-4,3,5.4);
  for(let i=0;i<13;i++) {
    const a=rand()*TAU,r=17+rand()*26;
    g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r*.55);g.rotate(rand()*TAU);
    polygon(g,'#6f5426',[[-3,-4.4],[3,-4],[3.2,4.4],[-2.6,4.8]]);
    polygon(g,'#e9c867',[[-3,-5],[3,-4.6],[2.8,3.6],[-2.6,4]]);
    line(g,[[0,-3.6],[-.2,2.8]],'#b3261e',.9);
    line(g,[[-1.6,-1.8],[1.6,-1.6]],'#b3261e',.7);
    if(i%3===0) polygon(g,'#1c1512',[[-3,1],[2.8,2.4],[2.8,3.8],[-2.8,4.2]]);
    g.restore();
  }
}

const signs={
  'tuyet-dinh-trung':seam,'tuyet-dinh-tinh-anh':seam,'han-nha-thu':burrow,
  'bach-vi-thu':burrow,'bang-tam':silk,'suong-bi-tru':scrape,'han-son-tru':scrape,'phu-anh':ashes
};

// Small, passable details on the perimeter leave the combat silhouettes clear.
// Seed by site, independently of monster spawn counts and obstacle generation.
export function paintHuntGround(g,trailDistance,snow) {
  for(const {id,x,y} of snowClearings) {
    const paint=signs[id],rand=randomFrom(7381*x+y);
    const tone=paint===seam?frost:paint===scrape?earth:stone;
    const colour=paint===silk?'#8461c45b':paint===seam?'#338bb477':paint===scrape?'#85695450':paint===ashes?'#4a405e55':'#658aad47';
    wash(g,x,y,125,83,colour);
    const phase=rand()*TAU;
    for(let i=0;i<24;i++) {
      const a=i*TAU/24+phase,r=85+rand()*27;
      const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.71;
      if(trailDistance(u,v)<27 || !snow(u,v)) continue;
      wash(g,u,v,27,11,colour);
      for(let j=0;j<7;j++) {
        const dx=rand()*35-17,dy=rand()*15-7;
        drawStoneChip(g,u+dx,v+dy,.7+rand()**2*3,.25,tone);
      }
      if(i%5!==0) continue;
      g.save();g.translate(u,v);
      const scale=.73+rand()*.42;
      g.scale(scale,scale);
      paint(g,rand);
      g.restore();
      if(paint===scrape || paint===burrow) tracks(g,u,v+6,a+Math.PI,paint===scrape,rand);
    }
  }
}
