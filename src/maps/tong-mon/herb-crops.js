import {ellipse,polygon} from '../../engine/pixels.js';
import {contour,diamond} from './inlay-art.js';

// Each leaf bends over a raised midrib. The upper lip catches the light
// while the turned-under half stays in shadow, even on mirrored shoots.
const green=['#123c33','#24603a','#498840','#7ab944','#bfdc64','#f6f8a6'];
const jade=['#0c343a','#115353','#197b68','#3cb68a','#88e8b6','#d8ffdb'];

function leaf(g,x,y,dx,dy,width,colors,light) {
  const side=Math.sign(dx)||1;
  const tx=x+dx,ty=y+dy;
  const u=x+dx*.39,v=y+dy*.65;
  const nx=side*dy*width/Math.hypot(dx,dy),ny=-Math.abs(dx)*width/Math.hypot(dx,dy);
  const base=[x,y],tip=[tx,ty],fold=[u,v];
  const edge=[u+nx,v+ny],curl=[tx-dx*.25+nx*.51,ty-dy*.12+ny*.72];
  polygon(g,colors[light],[base,[u-nx,v-ny],[tx-dx*.25-nx*.4,ty-dy*.2-ny*.5],tip,curl,edge]);
  polygon(g,colors[light+2],[base,edge,curl,tip,fold]);
  polygon(g,colors[light+3],[fold,[u+nx*.35,v+ny*.35],tip]);
}

function thanhDiep(g,n) {
  const side=n%2?-1:1;
  const tip=side*(n===1?3:1);
  leaf(g,0,0,-side*7,-12+n,2.1,green,0);
  leaf(g,0,0,side*9,-8,2.3,green,0);
  polygon(g,'#b8cd50',[[-1,0],[tip*.4-1,-9],[tip,-17],[tip*.4+.5,-9],[.5,0]]);
  leaf(g,tip*.5,-8,-side*5,-6,1.5,green,1);
  leaf(g,tip*.5,-10,side*4,-5-n*.6,1.5,green,2);
  if(n<2) leaf(g,tip*.5,-9,tip,-7,1.4,green,2);
  else {
    for(let i=0;i<5;i++) {
      const x=tip+(i%2?1:-1)*(5-i)*.38,y=-13-i*1.43;
      diamond(g,x,y,1.55,2,'#b08b2f');
      diamond(g,x-.2,y-.45,1.3,1.45,i%2?'#ffd655':'#fff2a0');
      g.fillStyle='#ffffdc';
      g.fillRect(x-.75,y-1.6,1,.9);
    }
  }
  leaf(g,0,-4,-side*8,-5+n*.6,2.1,green,1);
  leaf(g,0,-3,side*6,-7,2,green,1);
  leaf(g,0,0,-side*9,-3,1.7,green,0);
  leaf(g,0,0,side*8,-4,2,green,1);
  leaf(g,0,0,-side*3,-7,1.5,green,1);
}

const petals=['#12546c','#258a9c','#51b9c4','#81e5eb','#c2fff0','#fffde3'];
function ngocLo(g,n) {
  const x=[-2,2,0,1][n],y=[-8,-9,-11,-10][n];
  for(const s of [-1,1]) {
    leaf(g,0,0,s*9,-5-s,2.4,jade,0);
    leaf(g,0,0,s*(5+n*.5),-8+s,2,jade,1);
  }
  polygon(g,'#7ac99a',[[-1,0],[x-.8,y],[x+.6,y],[.5,0]]);
  leaf(g,0,0,-8,-2,1.8,jade,1);
  leaf(g,0,0,9,-2.5,1.8,jade,1);
  leaf(g,0,0,2,-5,1.5,jade,0);
  // Far petals sit higher on screen. Short, tipped-forward petals
  // overlap the near rim of the flower and leave its stamens exposed.
  const open=n===0?.48:n===1?.79:1;
  leaf(g,x,y,.5,-8,1.6,petals,2);
  for(const s of [-1,1]) {
    leaf(g,x,y,s*4.6*open,-6.8,1.7,petals,1);
    leaf(g,x,y,s*7*open,-3.3,1.75,petals,0);
    leaf(g,x,y,s*3.5*open,-4.2,1.45,petals,2);
  }
  ellipse(g,'#ffb339',x,y-1.8,2,1.2);
  diamond(g,x-.3,y-2.4,1.1,1.6,'#fffbc2');
  for(const s of [-1,1]) leaf(g,x,y+.7,s*5*open,-1.8,1.2,petals,1);
  diamond(g,x,y+.1,1.15,1.7,'#65dbd9');
  g.fillStyle='#e6fffd';
  g.fillRect(x-.8,y-1,.9,1.2);
}

// A kidney-shaped shelf curls back at the stalk. Rings recede toward
// the attachment point, leaving a thicker growing edge on the near side.
const shelf=[[-6,0],[-5,-2.6],[-2,-3.3],[.5,-2.8],[3,-3.2],[6,-1.8],[6,1],
  [4,2.6],[1.9,2.5],[.5,1.4],[-1.4,2.8],[-4,2.4]];
function lingzhi(g,x,y,r,tilt) {
  polygon(g,'#532331',[[-1.5,0],[x-1.2,y],[x+1.5,y],[1.5,0]]);
  polygon(g,'#ca6434',[[-1,0],[x-1.2,y],[x,y],[-.2,-1]]);
  g.save();
  g.translate(x,y);
  g.scale(r/6,r/6);
  g.transform(1,tilt,0,1,0,0);
  for(const [scale,drop,tint] of [[1.05,1.7,'#471e30'],[1,1,'#9c452d'],[1,0,'#ffd58a'],
    [.88,-.2,'#ed7637'],[.73,-.22,'#bb302a'],[.49,-.1,'#e45227'],[.34,.1,'#832132']]) {
    g.save();
    g.translate(0,drop);
    g.scale(scale,scale);
    contour(g,shelf,true);
    g.fillStyle=tint;
    g.fill();
    g.restore();
  }
  g.fillStyle='#fff4bf';
  g.fillRect(-4,-2,2,.85);
  g.fillRect(-4.75,-1,1,.75);
  g.restore();
}

function xichChi(g,n) {
  const side=n%2?-1:1;
  leaf(g,0,0,side*8,-4,1.8,green,0);
  leaf(g,0,0,-side*7,-3,1.6,green,1);
  lingzhi(g,-side*1.5,-11-n%2,6.4,-side*.12);
  if(n!==1) lingzhi(g,side*4.8,-6,4.6,side*.21);
  if(n>=2) lingzhi(g,-side*4,-3.8,4.2,-side*.18);
}

const plants=[thanhDiep,ngocLo,xichChi];
export function crop(ctx,x,y,kind,size,variation) {
  ctx.save();
  ctx.translate(Math.round(x*2)/2,Math.round(y*2)/2);
  ctx.scale(size,size);
  ellipse(ctx,'#121d2580',1.6,.45,8,2.1);
  ellipse(ctx,'#0c191acc',0,0,4.3,1.35);
  plants[kind](ctx,variation);
  ctx.restore();
}
