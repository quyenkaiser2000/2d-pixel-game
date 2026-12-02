import {detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {bellFootings, bridgesToRitual, courtAxis, courtRails, courtWalls, galleries, galleryPosts,
  gardens, gardenTrees, gatePavilions, hallFoundation, inRitualWater, lowerCourt, mainCourt,
  ring, ritual, ritualBridgeRails, skywalk, upperCourt} from './plaza-layout.js';

const pale=['#b9bdba','#bec3bd','#c4c7bd','#b4b9b7','#c9cabf'];
const slate=['#969fa3','#a0a9a9','#9da5a5','#a4abac','#a5aca9'];
const sand=['#c6bbaa','#c0b5a4','#cbc0ad','#c5baa6','#cdc5b2'];
const brass='#bc935a';

function flags(ctx,x,y,w,h,colors,seed,course=18) {
  const random=randomFrom(seed), span=course*2.4;
  pixel(ctx,x,y,w,h,'#777c7b');
  for(let py=0,row=0;py<h;py+=course,row++) {
    for(let px=row%2?-span/2:0;px<w;px+=span) {
      const left=Math.max(0,px), width=Math.min(px+span-1,w)-left;
      const depth=Math.min(h-py-1,course-1);
      if(width<2 || depth<2) continue;
      pixel(ctx,x+left,y+py,width,depth,colors[Math.floor(random()*colors.length)]);
      pixel(ctx,x+left,y+py,width,1,'#f1efdd73');
      pixel(ctx,x+left+width-2,y+py+1,2,depth-1,'#59616646');
      const fx=x+left+Math.floor(random()*width),fy=y+py+Math.floor(random()*depth);
      pixel(ctx,fx,fy,Math.min(5,width-(fx-x-left)),1,'#7a807b52');
      if(row%3===0 && width>25 && depth>8 && random()<.22) {
        const edgeX=x+left+6+Math.floor(random()*(width-12)),edgeY=y+py+3;
        detailLine(ctx,edgeX-4,edgeY,edgeX-1,edgeY+3,'#7c847f65');
        pixel(ctx,edgeX-1,edgeY+4,3,1,'#dad9c06b');
      }
    }
  }
}

function frame(ctx,x,y,w,h,color) {
  pixel(ctx,x,y,w,2,color);
  pixel(ctx,x,y+h-2,w,2,color);
  pixel(ctx,x,y,2,h,color);
  pixel(ctx,x+w-2,y,2,h,color);
}

function avenue(ctx,x,y,w,h,colors=sand) {
  flags(ctx,x,y,w,h,colors,x*59+y*13);
  frame(ctx,x,y,w,h,'#818584');
  frame(ctx,x+4,y+4,w-8,h-8,'#dcd7c4');
  for(const side of [x+8,x+w-10]) {
    pixel(ctx,side,y+5,2,h-9,brass);
  }
}

function landing(ctx,{x,y,w,h}) {
  flags(ctx,x,y,w,h,pale,x+y*19,14);
  frame(ctx,x,y,w,h,'#858d8d');
  pixel(ctx,x+2,y+2,w-4,1,'#e0dcc7');
}

function skywalkTerrace(ctx) {
  const {x,y,w,h}=skywalk.west, edge=x+w, foot=y+h;
  const wall=upperCourt.x+upperCourt.w;
  polygon(ctx,'#69777b',[[wall,y],[edge,y],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  polygon(ctx,'#53656a',[[wall,foot+1],[edge,foot+1],[edge,foot+9],[edge-5,foot+22],[wall,foot+17]]);
  for(let i=8;i<20;i+=5) detailLine(ctx,wall,foot+i,edge-4,foot+i+3,'#76868a');
  flags(ctx,wall,y,edge-wall,h,slate,y*19,14);
  pixel(ctx,wall,y,edge-wall,2,'#b7c3ba');
  pixel(ctx,wall,foot-2,edge-wall,2,'#b7c3ba');
}

function base(ctx,{x,y,w,h},palette) {
  flags(ctx,x,y,w,h,palette,x*7+y*31,21);
  frame(ctx,x+4,y+4,w-8,h-8,'#7b8485');
  frame(ctx,x+9,y+9,w-18,h-18,'#e1ddca');
}

function revetment(ctx,{x,y,w,h}) {
  if(w<h && w<=10) {
    pixel(ctx,x-2,y,w+8,h,'#5e6c7055');
    pixel(ctx,x,y,w,h,'#899597');
    pixel(ctx,x,y,3,h,'#c9cfc0');
    for(let i=4;i<h;i+=14) pixel(ctx,x+3,y+i,w-3,2,'#5e6c71');
    return;
  }
  pixel(ctx,x+6,y+5,w,h+11,'#424c5866');
  flags(ctx,x,y,w,h,['#6b777d','#758289','#7c8a8e','#849093'],y+x*2,10);
  pixel(ctx,x,y,w,4,'#bfc5b9');
  pixel(ctx,x,y+4,w,2,'#8b9898');
  pixel(ctx,x,y+h-2,w,2,'#52606a');
  for(let offset=24;offset<w-19;offset+=57) {
    const tall=h>31;
    pixel(ctx,x+offset,y+10,21,tall?22:14,'#616e77');
    pixel(ctx,x+offset+2,y+11,17,tall?19:11,'#94a09e');
    pixel(ctx,x+offset+5,y+14,11,tall?13:6,'#79888b');
    pixel(ctx,x+offset+8,y+16,5,3,'#b2b8ad');
  }
}

function stoneRail(ctx,{x,y,w,h}) {
  pixel(ctx,x+1,y+2,w,h,'#505d65');
  pixel(ctx,x,y-2,w,3,'#c3cac0');
  pixel(ctx,x,y+1,w,3,'#a1adad');
  for(let i=5;i<w;i+=14) {
    pixel(ctx,x+i,y+3,3,4,'#cad0c3');
    pixel(ctx,x+i+3,y+3,1,4,'#667379');
  }
}

export function plazaPillars() {
  return courtRails.flatMap(({x,y,w})=>{
    const count=Math.ceil(w/62);
    return Array.from({length:count+1},(_,i)=>({type:'plaza-pillar',
      x:x+i*w/count,y:y+5,decorated:i===0 || i===count}));
  });
}

export function drawPlazaPillar(ctx,{x,y,decorated}) {
  ellipse(ctx,'#33455068',x+4,y+2,9,3);
  pixel(ctx,x-6,y-4,12,6,'#809099');
  pixel(ctx,x-6,y-5,12,2,'#ced2c2');
  pixel(ctx,x-4,y-17,8,12,'#a7b2ac');
  pixel(ctx,x-4,y-17,2,11,'#d4d8c6');
  pixel(ctx,x+2,y-16,2,11,'#62727b');
  pixel(ctx,x-5,y-20,10,4,'#879799');
  pixel(ctx,x-5,y-21,10,2,'#d5d7c6');
  if(decorated) {
    polygon(ctx,'#d3d4c0',[[x-4,y-21],[x-3,y-25],[x,y-28],[x+3,y-25],[x+4,y-21]]);
  }
}

function octagon(x,y,rx,ry) {
  return [[x-rx*.63,y-ry],[x+rx*.63,y-ry],[x+rx,y-ry*.46],[x+rx,y+ry*.46],
    [x+rx*.63,y+ry],[x-rx*.63,y+ry],[x-rx,y+ry*.46],[x-rx,y-ry*.46]];
}

function stoneMedallion(ctx,x,y,rx,ry) {
  ellipse(ctx,'#5d6c72',x,y,rx,ry);
  ellipse(ctx,'#b8c1b6',x,y-2,rx-3,ry-3);
  ellipse(ctx,'#758986',x,y-2,rx-8,ry-7);
  ellipse(ctx,'#aebbae',x,y-2,rx-11,ry-10);
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    const dx=Math.cos(a),dy=Math.sin(a);
    pixel(ctx,x+dx*(rx-15),y-2+dy*(ry-13),i%4?2:4,2,i%4?'#778989':'#d7c396');
  }
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
    const cx=x+dx*(rx-28),cy=y-2+dy*(ry-20);
    polygon(ctx,'#748e8c',[[cx,cy-4],[cx+6,cy],[cx,cy+4],[cx-6,cy]]);
    pixel(ctx,cx-1,cy-1,2,2,'#d8c799');
  }
  ellipse(ctx,'#718888',x,y-1,43,26);
  ellipse(ctx,'#d1c192',x,y-2,40,23);
  ellipse(ctx,'#a4b6ac',x,y-2,37,21);
  ellipse(ctx,'#ede0b5',x,y-12,7,5);
  polygon(ctx,'#5b7479',[[x-29,y+9],[x-13,y-8],[x-4,y+1],[x+10,y-11],[x+29,y+9]]);
  polygon(ctx,'#ccd7c2',[[x+4,y-4],[x+10,y-11],[x+18,y-2],[x+10,y-5]]);
  detailLine(ctx,x-23,y+13,x+24,y+13,'#d7c898');
}

function ritualCourt(ctx) {
  const {x,y,rx,ry,deckX,deckY}=ritual;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x,y,rx+41,ry+24,0,0,Math.PI*2);
  ctx.strokeStyle='#6f8489';
  ctx.lineWidth=34;
  ctx.stroke();
  ctx.strokeStyle='#c4ccc4';
  ctx.lineWidth=28;
  ctx.stroke();
  ctx.strokeStyle='#a9b5b2';
  ctx.lineWidth=22;
  ctx.stroke();
  for(let i=0;i<82;i++) {
    const a=i/82*Math.PI*2,dx=Math.cos(a),dy=Math.sin(a);
    detailLine(ctx,x+dx*(rx+31),y+dy*(ry+14),x+dx*(rx+52),y+dy*(ry+35),'#819499');
  }
  ctx.restore();
  ellipse(ctx,'#55677370',x+4,y+8,rx+7,ry+4);
  ellipse(ctx,'#677984',x,y+3,rx+7,ry+4);
  ellipse(ctx,'#c5cfc1',x,y-2,rx+6,ry+2);
  ellipse(ctx,'#6d8792',x,y-1,rx,ry);
  ellipse(ctx,'#2f6575',x,y+1,rx-4,ry-3);
  ellipse(ctx,'#4c8794',x,y+7,rx-9,ry-11);
  const random=randomFrom(4836);
  for(let i=0;i<108;i++) {
    const a=random()*Math.PI*2, r=.59+random()*.32;
    pixel(ctx,x+Math.cos(a)*(rx-9)*r,y+7+Math.sin(a)*(ry-12)*r,3+random()*9,1,
      i%3===0?'#abd6c983':'#77a9a7a0');
  }
  for(const bridge of bridgesToRitual) {
    const {x:left,y:top,w,h}=bridge;
    pixel(ctx,left+2,top+3,w,h,'#28465591');
    landing(ctx,bridge);
    if(w>h) {
      pixel(ctx,left+7,top+h-6,w-14,1,'#9e976f');
    } else {
      pixel(ctx,left+5,top+4,1,h-8,'#b1a381');
      pixel(ctx,left+w-6,top+4,1,h-8,'#b1a381');
    }
  }
  for(const {x:left,y:top,w,h} of ritualBridgeRails) {
    pixel(ctx,left,top,w,h,'#7c8d8e');
    if(w>h) {
      pixel(ctx,left,top,w,1,'#d2d5c1');
      for(let i=7;i<w;i+=13) pixel(ctx,left+i,top+1,1,h-1,'#5d7279');
    } else {
      pixel(ctx,left,top,1,h,'#d2d5c1');
      for(let i=7;i<h;i+=11) pixel(ctx,left+1,top+i,w-1,1,'#5d7279');
    }
  }
  ellipse(ctx,'#4159619e',x+3,y+10,deckX+5,deckY+2);
  ellipse(ctx,'#7b8b89',x,y+6,deckX,deckY);
  stoneMedallion(ctx,x,y,deckX,deckY);
  for(const side of [-1,1]) {
    const fy=y+side*(deckY-2);
    pixel(ctx,x-29,fy-3,58,6,'#9aa8a7');
    pixel(ctx,x-29,fy-3,58,1,'#d1d6c7');
    const fx=x+side*(deckX-3);
    pixel(ctx,fx-3,y-17,7,34,'#9aa8a7');
    pixel(ctx,fx-3,y-17,1,34,'#d1d6c7');
  }
}

function arena(ctx) {
  const {x,y,rx,ry}=ring;
  polygon(ctx,'#414d5d71',octagon(x+3,y+10,rx+5,ry+3));
  polygon(ctx,'#795342',octagon(x,y+6,rx,ry));
  polygon(ctx,'#bf9d74',octagon(x,y,rx,ry));
  polygon(ctx,'#654f48',octagon(x,y,rx-5,ry-5));
  const points=octagon(x,y,rx-11,ry-9);
  polygon(ctx,'#9e7d5c',points);
  ctx.save();
  ctx.beginPath();
  for(const p of points) ctx.lineTo(...p);
  ctx.closePath();
  ctx.clip();
  for(let row=-ry;row<ry;row+=9) {
    pixel(ctx,x-rx,y+row,rx*2,1,'#5c4742');
    pixel(ctx,x-rx,y+row+1,rx*2,1,'#cfac7b72');
    for(let col=-rx+(row%2?26:0);col<rx;col+=54) pixel(ctx,x+col,y+row,1,8,'#6c5046');
  }
  ctx.restore();
  polygon(ctx,'#745748',octagon(x,y,37,21));
  polygon(ctx,'#b5a083',octagon(x,y,31,17));
  polygon(ctx,'#986755',[[x-22,y],[x,y-12],[x+22,y],[x,y+12]]);
}

function pondGarden(ctx,{x,y,w,h}) {
  const cx=x+w/2,cy=y+h/2,rx=w/2-5,ry=h/2-5;
  ellipse(ctx,'#425b5d73',cx+4,cy+5,rx+3,ry+3);
  ellipse(ctx,'#a4aea0',cx,cy,rx+3,ry+2);
  ellipse(ctx,'#c8cec0',cx,cy-3,rx,ry);
  ellipse(ctx,'#39646e',cx,cy,rx-6,ry-5);
  ellipse(ctx,'#49888a',cx,cy+4,rx-9,ry-11);
  const random=randomFrom(x*37+y);
  for(let i=0;i<28;i++) {
    const a=random()*6.28,r=Math.sqrt(random())*.76, px=cx+Math.cos(a)*rx*r,py=cy+Math.sin(a)*ry*r;
    ellipse(ctx,i%2?'#78985f':'#60996b',px,py,4+i%5,2.4);
    if(i%6===1) {
      pixel(ctx,px-1,py-3,3,2,'#e8a3a1');
      pixel(ctx,px,py-4,2,2,'#fae2cb');
    }
  }
}

function planter(ctx,{x,y}) {
  ellipse(ctx,'#3c505b62',x+4,y+4,21,11);
  polygon(ctx,'#697b7f',octagon(x,y+2,20,13));
  polygon(ctx,'#c9cab7',octagon(x,y-1,20,12));
  polygon(ctx,'#646649',octagon(x,y-1,16,8));
  polygon(ctx,'#788365',octagon(x-1,y-2,14,6));
  for(let i=-12;i<=12;i+=6) pixel(ctx,x+i,y+2,3,1,'#99a280');
}

function foundation(ctx,{x,y,w,h}) {
  pixel(ctx,x+3,y+5,w,h,'#4457646b');
  flags(ctx,x,y,w,h,pale,x*7+y*31,12);
  pixel(ctx,x,y,w,2,'#dae0d2');
  pixel(ctx,x,y+h-3,w,3,'#748792');
  for(let i=8;i<w-6;i+=15) pixel(ctx,x+i,y+h-3,1,3,'#596e7a');
}

export function drawGallery(ctx,{x,y,w,h}) {
  pixel(ctx,x+7,y+4,w,h,'#273a454f');
  for(const base of galleryPosts({x,y,w,h})) {
    const left=base.x, foot=base.y+base.h;
    pixel(ctx,left+2,y+15,6,foot-y-15,'#65483e');
    pixel(ctx,left+2,y+17,2,foot-y-18,'#a87459');
    pixel(ctx,left+1,y+39,8,3,'#98765b');
    pixel(ctx,left,base.y,base.w,base.h,'#839594');
    pixel(ctx,left,base.y,base.w,2,'#c1c6b5');
  }
  polygon(ctx,'#263a48',[[x-10,y+7],[x-4,y+4],[x+7,y-18],[x+w-7,y-18],
    [x+w+4,y+4],[x+w+10,y+7],[x+w+4,y+16],[x-4,y+16]]);
  polygon(ctx,'#56717b',[[x-8,y+8],[x+1,y+6],[x+10,y-18],[x+w-10,y-18],
    [x+w-1,y+6],[x+w+8,y+8],[x+w+3,y+12],[x-3,y+12]]);
  for(let i=10;i<w-10;i+=6) {
    detailLine(ctx,x+i,y-16,x+i+(i<w/2?-2:2),y+9,'#344f5d');
    pixel(ctx,x+i+2,y-11,1,18,'#769096');
  }
  pixel(ctx,x+8,y-19,w-16,3,'#87948d');
  pixel(ctx,x-6,y+13,w+12,2,brass);
  detailLine(ctx,x-10,y+6,x+6,y+11,'#bfb192',2);
  detailLine(ctx,x+w+10,y+6,x+w-6,y+11,'#bfb192',2);
}

export function drawRitualRipples(ctx,time) {
  const {x,y,rx,ry}=ritual;
  for(let i=0;i<30;i++) {
    const angle=i*2.399, radius=.59+(i%9)*.043;
    const px=x+Math.cos(angle)*rx*radius+Math.sin(time*.8+i)*3;
    const py=y+Math.sin(angle)*ry*radius;
    if(!inRitualWater(px,py) || !inRitualWater(px+7,py)) continue;
    ctx.globalAlpha=.24+.35*(.5+.5*Math.sin(time*1.7+i*1.49));
    pixel(ctx,px,py,4+i%4,1,'#b3d6cf');
  }
  ctx.globalAlpha=1;
}

export function drawBrazier(ctx,{x,y},time,reduced) {
  ellipse(ctx,'#40536273',x+4,y+4,19,8);
  polygon(ctx,'#75868a',octagon(x,y+2,17,9));
  polygon(ctx,'#b5c0b4',octagon(x,y,17,8));
  pixel(ctx,x-9,y-5,18,6,'#71808a');
  pixel(ctx,x-8,y-5,16,2,'#b0bbb4');
  pixel(ctx,x-5,y-26,10,21,'#606b71');
  pixel(ctx,x-4,y-23,3,17,'#9facaa');
  polygon(ctx,'#3b4144',[[x-15,y-31],[x+15,y-31],[x+9,y-23],[x-9,y-23]]);
  ellipse(ctx,'#895644',x,y-30,14,5);
  ellipse(ctx,'#432c2c',x,y-32,11,3.5);
  const wind=reduced?0:Math.sin(time*7+x)*3;
  polygon(ctx,'#dd7b42',[[x-9,y-32],[x-5,y-41],[x-4+wind,y-48],[x+3+wind,y-41],
    [x+6,y-45],[x+9,y-35],[x+5,y-31],[x-5,y-31]]);
  polygon(ctx,'#ffd677',[[x-6,y-32],[x-4,y-37],[x+wind,y-44],[x+3,y-37],[x+5,y-33]]);
  pixel(ctx,x-2,y-35,4,3,'#fff2b5');
}

export function drawRitualTablet(ctx,{x,y}) {
  ellipse(ctx,'#394f5863',x+4,y+2,14,4);
  pixel(ctx,x-9,y-3,18,5,'#829498');
  polygon(ctx,'#5e747b',[[x-7,y-2],[x-7,y-21],[x-3,y-27],[x+5,y-28],[x+8,y-22],[x+8,y-2]]);
  polygon(ctx,'#b3c3bc',[[x-7,y-21],[x-3,y-27],[x+4,y-27],[x+6,y-21],[x-5,y-20],[x-5,y-3],[x-7,y-3]]);
  for(let row=0;row<4;row++) pixel(ctx,x-2,y-19+row*3,5-row%2,1,'#d6c9a4');
  pixel(ctx,x+6,y-22,2,20,'#405862');
}

export function drawPlaza(ctx) {
  base(ctx,lowerCourt,sand);
  base(ctx,mainCourt,pale);
  base(ctx,upperCourt,slate);
  avenue(ctx,courtAxis-63,1130,126,205);
  avenue(ctx,courtAxis-80,795,160,335,pale);
  avenue(ctx,courtAxis-80,555,160,248);
  foundation(ctx,hallFoundation);
  polygon(ctx,'#6b7b80',[[courtAxis-95,546],[courtAxis+95,546],[courtAxis+81,573],[courtAxis-81,573]]);
  polygon(ctx,'#b3b9ad',[[courtAxis-92,546],[courtAxis+92,546],[courtAxis+78,570],[courtAxis-78,570]]);
  for(const [y,w] of [[553,88],[563,83],[570,78]]) detailLine(ctx,courtAxis-w,y,courtAxis+w,y,'#7e8d8b');
  for(const x of [1305,2095]) {
    landing(ctx,{x:x-34,y:728,w:68,h:75});
    landing(ctx,{x:x-35,y:841,w:70,h:33});
  }
  landing(ctx,{x:1170,y:891,w:98,h:42});
  landing(ctx,{x:2200,y:939,w:30,h:48});
  landing(ctx,{x:1285,y:1242,w:98,h:51});
  landing(ctx,{x:2043,y:1141,w:72,h:41});
  landing(ctx,{x:ring.x-38,y:ring.y+ring.ry+8,w:76,h:29});
  for(const garden of gardens) pondGarden(ctx,garden);
  for(const tree of gardenTrees) planter(ctx,tree);
  for(const footing of bellFootings) foundation(ctx,footing);
  for(const gallery of galleries) foundation(ctx,{x:gallery.x-3,y:gallery.y+19,w:gallery.w+6,h:37});
  for(const pavilion of gatePavilions) {
    foundation(ctx,{x:pavilion.x-57,y:pavilion.y-26,w:114,h:32});
    landing(ctx,{x:pavilion.x-27,y:pavilion.y+3,w:54,h:19});
  }
  for(const wall of courtWalls) revetment(ctx,wall);
  for(const rail of courtRails) stoneRail(ctx,rail);
  skywalkTerrace(ctx);
  ritualCourt(ctx);
  arena(ctx);
}
