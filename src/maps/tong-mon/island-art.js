import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {herbIslandBeds,sealBeds,islandCompounds,islandCourts,islandPools,islandWaterAt,onIslandCourt} from './island-layout.js';
import {herbBeds,runeLocations} from './layout.js';
import {drawBrick,drawPondWalks} from './pond-walk-art.js';

const themes={
  sword:{mortar:'#7d8574',tiles:['#b0b29d','#bdbea7','#a2a791','#b6b8a2'],rim:'#e2d7a6',
    edge:'#325b65',inlay:'#236f7c',light:'#99eff0',flower:['#b4e1ea','#e7f6df','#65baa5']},
  herb:{mortar:'#8a825f',tiles:['#cbb68e','#d8bf93','#bbae85','#ddc9a1'],rim:'#ecdca5',
    edge:'#5b6849',inlay:'#38786c',light:'#fcdd7f',flower:['#f1ae67','#ffd68a','#db818a']},
  library:{mortar:'#83799f',tiles:['#b8aecb','#c9bdd5','#a89abc','#bbacd0'],rim:'#eed8a0',
    edge:'#5b5179',inlay:'#534780',light:'#dcafff',flower:['#eab1d9','#f6d2e8','#a79be2']},
  seal:{mortar:'#454752',tiles:['#6a6977','#76717f','#5c5b6b','#686571'],rim:'#b4a698',
    edge:'#343441',inlay:'#484054',light:'#d0b0c2',flower:['#90839c','#aba091','#9d8883']}
};

function ring(x,y,rx,ry,count=12,angle=Math.PI/12) {
  return Array.from({length:count},(_,i)=>{
    const a=angle+i*2*Math.PI/count;
    return [x+Math.cos(a)*rx,y+Math.sin(a)*ry];
  });
}



const tones={
  sword:{stone:c=>c,water:c=>c},
  herb:{stone:c=>c,water:c=>c},
  library:{stone:([r,g,b])=>[r*.92+6,g*.88+2,b*.96+22],water:([r,g,b])=>[r+22,g-24,b+30]},
  seal:{stone:([r,g,b])=>[r*.61+4,g*.59+5,b*.65+16],water:([r,g,b])=>[r+13,g*.68,b*.83+8]}
};
const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
const smoothstep=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
const vnoise=(x,y)=>{
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
};

/* Hào nước quanh sân kiếm: sâu ở giữa dải, nông và sáng gần bờ đá, có sóng, ánh sáng và lá sen. */
function moatWater(ctx,court,deck) {
  const {x,y,rx,ry}=court, pad=4;
  const w=Math.ceil(rx*2)+pad*2, h=Math.ceil(ry*2)+pad*2, left=Math.round(x-rx)-pad, top=Math.round(y-ry)-pad;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i,py=top+j,dx=(px-x)/rx,dy=(py-y)/ry,outer=Math.hypot(dx,dy);
    if(outer>1) continue;
    const inner=deck?Math.hypot((px-x)/deck.x,(py-y)/deck.y):9;          // 1 at the inner stone deck edge
    const band=(inner-1)/(outer>0?Math.max(.001,(1/outer*outer)):1);
    // distance from nearest bank, in pixels (outer rim or inner deck)
    const toOuter=(1-outer)*Math.min(rx,ry)*1, toInner=deck?(inner-1)*Math.min(deck.x,deck.y):99;
    const bank=Math.min(toOuter,toInner);
    const depth=smoothstep(0,26,bank);                              // 0 shallow .. 1 deep
    const n=vnoise(px*.045,py*.07), n2=vnoise(px*.12+9,py*.2);
    let r=44+(1-depth)*26, gg=108+(1-depth)*32, b=118+(1-depth)*24;
    r-=n*10; gg-=n*14; b-=n*12;
    // long soft light bands drifting diagonally
    const sheen=Math.sin((px*.55-py*1.15)*.07+n*5)*.5+.5;
    r+=sheen*9; gg+=sheen*12; b+=sheen*12;
    // ripple rings seen from above
    const rip=Math.sin(Math.hypot(dx*1.0,dy*1.9)*80+n2*6);
    if(rip>.92) {r+=14;gg+=19;b+=18;}
    // sky reflection and sparkles
    if(hash(px,py)>.992){r+=90;gg+=90;b+=80;}
    // dark contact shadow under stone edges, bright thin foam line at the bank
    if(bank<5){const k=(5-bank)/5;r-=18*k;gg-=12*k;b-=6*k;}
    if(bank>=5&&bank<6.6){r+=16;gg+=20;b+=18;}
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,r));d[p+1]=Math.max(0,Math.min(255,gg));d[p+2]=Math.max(0,Math.min(255,b));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

function lilyPads(ctx,court,deck,walks=[]) {
  const {x,y,rx,ry}=court, random=randomFrom(5521);
  const spots=[[-.80,-.30],[-.70,.30],[.78,-.28],[.74,.34],[-.28,-.82],[.34,-.78],[-.18,.86],[.30,.84],[-.88,.02],[.88,.06]];
  for(const [fx,fy] of spots) {
    const px=x+fx*rx,py=y+fy*ry;
    if(Math.hypot((px-x)/deck.x,(py-y)/deck.y)<1.08) continue;
    const n=1+Math.floor(random()*3);
    for(let k=0;k<n;k++) {
      const ox=px+(random()-.5)*26,oy=py+(random()-.5)*9,r=5+random()*3;
      if(walks.some(w=>ox>w.x-14&&ox<w.x+w.w+14&&oy>w.y-10&&oy<w.y+w.h+10)) continue;
      ellipse(ctx,'#12413f',ox+1,oy+2,r,r*.58);
      ellipse(ctx,'#2c7a5e',ox,oy,r,r*.56);
      ellipse(ctx,'#4fa67c',ox-r*.2,oy-r*.12,r*.66,r*.34);
      polygon(ctx,'#2b7c92',[[ox,oy],[ox+r*1.1,oy-r*.24],[ox+r*1.1,oy+r*.14]]);
      pixel(ctx,ox-r*.4,oy-r*.3,2,1,'#b8e8c4');
    }
    if(walks.some(w=>px>w.x-10&&px<w.x+w.w+10&&py>w.y-8&&py<w.y+w.h+8)) continue;
    if(random()<.7) {              // lotus flower
      pixel(ctx,px-1,py-4,3,3,'#f4e9ee');pixel(ctx,px-2,py-3,5,2,'#ffffff');pixel(ctx,px,py-5,1,2,'#f0c6d6');pixel(ctx,px-1,py-3,2,1,'#f2d57a');
    }
  }
}

/* Bồn hoa rõ khối: gò cỏ có bóng, hoa có thân + cánh + nhụy, thay cho chấm li ti. */
function flowerBedsClear(ctx,theme,patches) {
  const colors=themes[theme], random=randomFrom(patches[0][0]*73);
  for(const [x,y,rx,ry] of patches) {
    ellipse(ctx,'#17352f66',x+2,y+ry*.45,rx*1.05,ry*.7);
    ellipse(ctx,'#2c6657',x,y,rx,ry);
    ellipse(ctx,'#3f8269',x-rx*.08,y-ry*.12,rx*.86,ry*.76);
    ellipse(ctx,'#5aa27e',x-rx*.22,y-ry*.3,rx*.5,ry*.38);
    for(let i=0;i<Math.round(rx*ry/26);i++) {
      const a=random()*Math.PI*2,r=Math.sqrt(random())*.84;
      const px=Math.round(x+Math.cos(a)*rx*r),py=Math.round(y+Math.sin(a)*ry*r);
      if(islandWaterAt(px,py,12) || onIslandCourt(px,py,6)) continue;
      const petal=colors.flower[i%3];
      pixel(ctx,px,py-1,1,3,'#245244');                              // stem
      pixel(ctx,px-1,py-3,3,1,petal);pixel(ctx,px-2,py-2,5,1,petal);pixel(ctx,px-1,py-1,3,1,petal);
      pixel(ctx,px,py-2,1,1,'#f7dd84');                              // centre
      pixel(ctx,px-1,py-3,1,1,'#ffffffc0');
    }
  }
}


/* Bồn đá bầu dục cùng chất đá với sân kiếm: bó vỉa có khối, bên trong là nước hoặc đất. */
function stoneBasin(ctx,cx,cy,rx,ry,fill,theme='sword') {
  const R=rx+9, RY=ry+7, left=Math.floor(cx-R-2), top=Math.floor(cy-RY-2), w=Math.ceil(R*2)+5, h=Math.ceil(RY*2)+8;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  const tiles=(theme==='herb'?herbStone:themes.sword.tiles).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  ellipse(ctx,'#22403550',cx+2,cy+5,R+2,RY+2);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5,py=top+j+.5,dx=px-cx,dy=py-cy,dist=Math.hypot(dx,dy)||.001;
    const oN=Math.hypot(dx/R,dy/RY); if(oN>1) continue;
    const edge=dist*(1/oN-1), n=vnoise(px*.07,py*.1), fine=hash(Math.floor(px),Math.floor(py));
    const iN=Math.hypot(dx/rx,dy/ry);
    let c, wet=false;
    if(iN>1) {                                                      // bó vỉa
      const ang=Math.atan2(dy/RY,dx/R), seg=ang*R/16, inside=dist*(1-1/iN);
      if(edge<1.4) c=[70,84,74];
      else if(inside<1.4) c=[92,100,86];
      else if(edge<3) c=[214,210,186];
      else {c=tiles[Math.floor(hash(Math.floor(seg),11)*4)].slice(); if(((seg%1)+1)%1<.08) c=[112,118,102]; if(dy<0) c=c.map(v=>v-10);}
      c=c.map(v=>v+(n-.5)*8);
    } else {
      const bank=dist*(1/iN-1);
      if(fill==='water') {
        wet=true;
        if(bank<3) c=[38,74,78];
        else {
          const depth=smoothstep(0,16,bank-3);
          c=[44+(1-depth)*26-n*10,108+(1-depth)*32-n*14,118+(1-depth)*24-n*12];
          const sheen=Math.sin((px*.55-py*1.15)*.09+n*5)*.5+.5; c[0]+=sheen*9;c[1]+=sheen*12;c[2]+=sheen*12;
          if(bank<5){c[0]+=12;c[1]+=16;c[2]+=14;}
          if(fine>.992){c[0]+=70;c[1]+=70;c[2]+=60;}
          if(theme==='herb'){c[0]+=14;c[1]+=20;c[2]-=4;}
        }
      } else {
        c=bank<3?[52,48,40]:[86-n*14,72-n*12,56-n*10];
        if(fine>.96) c=c.map(v=>v+22);
      }
    }
    c=wet?tones[theme].water(c):tones[theme].stone(c);
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

const bushLeaves={sword:['#1d3a2c','#2f6247','#43805a','#64a170'],herb:['#2a3a1c','#4a6a2c','#6a8c3a','#93b252'],
  library:['#283a40','#3e5c5e','#577e7a','#7ea398'],seal:['#2a3a3c','#3e5a58','#56786e','#7ea08c']};
function swordBed(ctx,x,y,rx,ry,theme='sword') {
  stoneBasin(ctx,x,y,rx,ry,'soil',theme);
  const random=randomFrom(x*31+y*17), flowers=themes[theme].flower.concat(['#f3d27a']);
  const bushes=[];
  for(let row=-1;row<=1;row++) {
    const span=rx*(row===0?.8:.62), count=Math.max(2,Math.round(span*2/13));
    for(let k=0;k<count;k++) {
      const bx=x-span+(k+.5)*span*2/count+(random()-.5)*3, by=y+row*ry*.42+(random()-.5)*2;
      bushes.push([bx,by,6.5+random()*2.5]);
    }
  }
  bushes.sort((a,b)=>a[1]-b[1]);
  for(const [bx,by,r] of bushes) {
    const leaf=bushLeaves[theme]??bushLeaves.sword;
    ellipse(ctx,leaf[0],bx+1,by+3,r+1,r*.62);
    ellipse(ctx,leaf[1],bx,by,r,r*.8);
    ellipse(ctx,leaf[2],bx-r*.18,by-r*.2,r*.78,r*.6);
    ellipse(ctx,leaf[3],bx-r*.35,by-r*.38,r*.42,r*.3);
    const petal=flowers[Math.floor(random()*flowers.length)];
    for(let f=0;f<5;f++) {
      const fx=Math.round(bx+(random()-.5)*r*1.3), fy=Math.round(by-r*.25+(random()-.5)*r*.8);
      pixel(ctx,fx-1,fy,3,1,petal);pixel(ctx,fx,fy-1,1,3,petal);pixel(ctx,fx,fy,1,1,'#f7dd84');
    }
  }
}

function swordPool(ctx,{x,y,rx,ry,theme}) {
  stoneBasin(ctx,x,y,rx,ry,'water',theme);
  if(theme==='seal') return;
  const big=rx>60?1.5:1;
  for(const [fx,fy,r0] of [[-.45,-.15,5],[.4,.3,4.5],[.05,.42,3.6],...(big>1?[[.55,-.35,4.6],[-.2,.5,4]]:[])]) {
    const r=r0*big;
    const ox=x+fx*rx, oy=y+fy*ry;
    ellipse(ctx,'#14403c',ox+1,oy+1.5,r,r*.56);
    ellipse(ctx,'#2c7a5e',ox,oy,r,r*.55);
    ellipse(ctx,'#4fa67c',ox-r*.2,oy-r*.12,r*.62,r*.32);
    polygon(ctx,'#3d7f86',[[ox,oy],[ox+r,oy-r*.22],[ox+r,oy+r*.14]]);
  }
  const fx=x-.45*rx, fy=y-.15*ry;
  pixel(ctx,fx-1,fy-4,3,3,'#f4e9ee');pixel(ctx,fx-2,fy-3,5,2,'#ffffff');pixel(ctx,fx-1,fy-3,2,1,'#f2d57a');
}

const herbStone=['#b6a584','#c0b28f','#a99e81','#bbaa88'];
const herbAxisStone=['#d6c49c','#cdbb96','#d9c8a3','#d0bf99'];
export const rgb=list=>list.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));

/* Lát một vùng bằng lưới gạch toàn cục (48×15) – các mảng lát cạnh nhau tự khớp mạch. */
export function paveRegion(ctx,left,top,w,h,edgeAt,paletteAt,tone=c=>c,warm=true) {
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, edge=edgeAt(px,py);
    if(edge<0) continue;
    const n=vnoise(px*.05,py*.08), fine=hash(Math.floor(px),Math.floor(py)), tiles=paletteAt(px,py);
    let c;
    if(edge<1.5) c=warm?[94,84,64]:[70,84,74];
    else if(edge<3) c=warm?[232,220,186]:[210,206,182];
    else if(edge<7) {const seg=Math.floor((px+py*.7)/22); c=tiles[Math.floor(hash(seg,5)*4)].map(v=>v-12); if(edge<4) c=c.map(v=>v+10);}
    else {
      const row=Math.floor(py/15), ly=py-row*15, shift=((row%2)+2)%2*24, col=Math.floor((px+shift)/48), lx=px+shift-col*48;
      if(lx>=46 || ly>=14) c=warm?[138,124,98]:[125,133,116];
      else {
        c=tiles[Math.floor(hash(col,row)*4)].slice();
        if(ly<1) c=c.map(v=>v+20); else if(ly>=13) c=c.map(v=>v-24);
        else if(lx>=45) c=c.map(v=>v-16); else if(lx<1) c=c.map(v=>v+10);
        if(hash(col*3+1,row*5+2)<.08 && Math.abs(lx-12-hash(col,row+9)*20-ly*.6)<.8) c=c.map(v=>v-28);
        if(warm && hash(col*7,row*3)<.07 && ly>9) c=[c[0]-30,c[1]-8,c[2]-34];
      }
    }
    c=tone(c.map(v=>v+(n-.5)*10+(fine-.5)*5));
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

function terraceEdge(points) {
  const edges=points.map(([ax,ay],i)=>{
    const [bx,by]=points[(i+1)%points.length], dx=bx-ax,dy=by-ay;
    return {ax,ay,by,dx,dy,inv:1/(dx*dx+dy*dy),
      left:Math.min(ax,bx)-7,right:Math.max(ax,bx)+7,top:Math.min(ay,by)-7,bottom:Math.max(ay,by)+7};
  });
  return (x,y)=>{
    let inside=false,near=49;
    for(const {ax,ay,by,dx,dy,inv,left,right,top,bottom} of edges) {
      if((ay>y)!==(by>y) && x<ax+dx*(y-ay)/dy) inside=!inside;
      if(x<left || x>right || y<top || y>bottom) continue;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)*inv));
      near=Math.min(near,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
    }
    return inside?Math.sqrt(near):-1;
  };
}

function runnel(ctx,points) {
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const [width,color] of [[10,'#7e7660'],[8,'#c3b994'],[5,'#3f6359'],[2,'#74988b']]) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const point of points.slice(1)) ctx.lineTo(...point);
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHerbIrrigation(ctx,garden,court,pond) {
  const {x:gx,y:gy,h}=garden, {x,y}=court;
  const drainX=x-86,drainY=y+52,branchX=gx+12;
  const westBeds=herbBeds.filter(({x})=>x<garden.axis);
  runnel(ctx,[[drainX,drainY+5],[x-70,y+42],[x-11,y+41],[x+76,y+41],[branchX,y+49],[branchX,gy+h-18]]);
  runnel(ctx,[[branchX,y+49],[branchX,gy+22]]);
  for(const bed of westBeds) {
    runnel(ctx,[[branchX,bed.y],[bed.x-bed.w/2+2,bed.y]]);
    pixel(ctx,branchX-2,bed.y-1,5,2,'#abc1ac');
  }

  // Flush crossing stones carry the aisle over the shallow channels.
  for(const crossing of [x-2,x+63]) {
    pixel(ctx,crossing-8,y+35,17,13,'#756f59');
    pixel(ctx,crossing-7,y+35,15,11,'#c2b795');
    pixel(ctx,crossing-7,y+35,15,1,'#e1d1a4');
    pixel(ctx,crossing-1,y+36,1,9,'#9b9075');
  }
  for(let i=1;i<westBeds.length;i++) {
    const py=(westBeds[i-1].y+westBeds[i].y)/2;
    pixel(ctx,branchX-6,py-7,12,13,'#766d55');
    pixel(ctx,branchX-6,py-7,12,11,'#b3a685');
    pixel(ctx,branchX-5,py-7,10,1,'#e1d1a4');
  }
  for(const py of [gy+23,gy+h-18]){
    pixel(ctx,branchX-7,py-4,14,9,'#a69a7c');
    pixel(ctx,branchX-5,py-2,10,5,'#514f43');
    for(let x=branchX-4;x<branchX+5;x+=3) pixel(ctx,x,py-2,1,5,'#9a947d');
  }

  const collar=(px,py)=>{
    polygon(ctx,'#5f604f',[[px-14,py-3],[px+13,py-3],[px+11,py+7],[px-12,py+7]]);
    polygon(ctx,'#2d5a52',[[px-8,py-1],[px+7,py-1],[px+9,py+8],[px-9,py+8]]);
    pixel(ctx,px-14,py-4,28,3,'#cec4a1');
    pixel(ctx,px-12,py+1,4,6,'#a39779');
    pixel(ctx,px+8,py+1,5,6,'#a39779');
    pixel(ctx,px-4,py+5,7,1,'#8abbab');
  };
  collar(drainX,drainY+1);
  collar(pond.x+32,pond.y-50);
}

/* Linh Dược shares one terrace outline and paving grid across the hall and crop beds. */
export function drawHerbIsland(ctx,garden) {
  for(const [bx,by,brx,bry] of herbIslandBeds) swordBed(ctx,bx,by,brx,bry,'herb');
  const pond=islandPools.find(water=>water.theme==='herb');
  swordPool(ctx,pond);
  const court=islandCourts.herb, {x,y,rx,ry}=court;
  const {x:gx,y:gy,w:gw,h:gh,axis}=garden;
  const apron=[
    [x-132,y-10],[x-112,y-38],[x-76,y-55],[x-38,y-64],[x+15,y-67],
    [x+62,y-62],[x+93,y-49],[gx+18,gy],[gx+gw-13,gy],[gx+gw,gy+13],
    [gx+gw,gy+gh-13],[gx+gw-13,gy+gh],[gx+13,gy+gh],[gx,gy+gh-13],
    [gx,y+77],[gx-15,y+64],[x+39,y+65],[x-22,y+66],[x-72,y+60],
    [x-111,y+41],[x-132,y+13]
  ];
  const left=x-134,top=y-69,right=gx+gw+2,bottom=gy+gh+2;
  polygon(ctx,'#3a4a2c55',apron.map(([px,py])=>[px+2,py+5]));
  const base=rgb(herbStone), lane=rgb(herbAxisStone);
  paveRegion(ctx,left,top,right-left,bottom-top,terraceEdge(apron),
    (px,py)=>Math.abs(px-axis)<24 && py>gy+6?lane:base);
  drawHerbIrrigation(ctx,garden,court,pond);
  mosaic(ctx,x,y,rx,ry,'herb',true,false);
}

/* Suối nhỏ từ mạch nước sau Linh Dược Các chảy xuống hồ: lòng nước + bờ đá cùng chất đá đảo. */
export function drawHerbStream(ctx,stream,segments) {
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  const path=()=>{ctx.beginPath();stream.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));};
  for(const [color,width] of [['#3a4a2c40',34],['#5e5644',29],['#cdbf9c',26],['#9e9078',22],['#3a6b5e',18],['#4f8c78',15],['#62a08a',10]]) {
    path();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  ctx.restore();
  const random=randomFrom(4413);
  for(const seg of segments) for(let t=0;t<seg.length;t+=4) {
    const px=seg.ax+seg.dx*t/seg.length+(random()-.5)*8, py=seg.ay+seg.dy*t/seg.length;
    if(random()<.5) pixel(ctx,px,py,2+random()*3,1,'#a9d3c0b0');
    if(random()<.08) pixel(ctx,px,py,1,1,'#ffffff');
  }
  stoneBasin(ctx,stream[0][0],stream[0][1]+2,16,9,'water','herb');
}

function sealRubble(ctx,x,y,rx,ry) {
  const random=randomFrom(x*17+y*41);
  const patch=ring(x,y,rx+9,ry+7,24).map(([px,py])=>{
    const erosion=.81+random()*.29;
    return [x+(px-x)*erosion,y+(py-y)*erosion];
  });
  polygon(ctx,'#3e3e5044',patch.map(([px,py])=>[px+2,py+4]));
  polygon(ctx,'#666473',patch);
  for(let i=0;i<92;i++){
    const a=random()*Math.PI*2,r=Math.sqrt(random());
    const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*(ry+4)*r;
    const w=1+random()*4;
    pixel(ctx,px,py,w,1,['#494958','#72717b','#8a838b','#625e6b'][i%4]);
  }
  const broken=[];
  for(let i=0;i<10;i++){
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.81;
    broken.push([x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r, i<4?11+random()*5:4+random()*6]);
  }
  for(const [px,py,w] of broken.sort((a,b)=>a[1]-b[1])) {
    const h=4+random()*6;
    ellipse(ctx,'#30344266',px+1,py+1,w+2,3);
    polygon(ctx,'#454654',[[px-w,py],[px-w*.7,py-h*.7],[px-2,py-h],[px+w*.63,py-h*.76],[px+w,py-1],[px+w*.57,py+2],[px-w*.65,py+2]]);
    polygon(ctx,'#85808d',[[px-w*.76,py-2],[px-w*.64,py-h*.68],[px-2,py-h],[px+w*.56,py-h*.73],[px+w*.12,py-h*.4],[px-4,py-h*.42]]);
    detailLine(ctx,px-3,py-h*.36,px+2,py-1,'#686777');
  }
  for(let i=0;i<9;i++){
    const a=random()*Math.PI*2,r=.6+random()*.32;
    const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    const h=3+random()*5;
    detailLine(ctx,px,py,px-2,py-h,'#777866');
    detailLine(ctx,px,py,px+3,py-h+1,'#888674');
    pixel(ctx,px-2,py-h,1,1,'#a49a83');
  }
}

/* The Trấn Uyên court uses exposed basalt, eroded margins and faded ritual markings. */
export function drawSealIsland(ctx) {
  for(const [bx,by,brx,bry] of sealBeds) sealRubble(ctx,bx,by,brx,bry);
  for(const water of islandPools.filter(water=>water.theme==='seal')) swordPool(ctx,water);
  const {x,y,rx,ry}=islandCourts.seal, pts=ring(x,y,rx,ry,8);
  const edges=pts.map((p,i)=>{const q=pts[(i+1)%pts.length],dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy);return [p,dx/L,dy/L];});
  const sign=Math.sign((pts[1][0]-pts[0][0])*(y-pts[0][1])-(pts[1][1]-pts[0][1])*(x-pts[0][0]));
  const edgeAt=(px,py)=>{let m=1e9;for(const [p,ux,uy] of edges){const d=sign*(ux*(py-p[1])-uy*(px-p[0]));if(d<m)m=d;}return m<0?-1:m;};
  ctx.save();ctx.fillStyle='#1a122a66';ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a+2,b+6):ctx.moveTo(a+2,b+6));ctx.fill();ctx.restore();
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const left=Math.floor(Math.min(...xs))-2, top=Math.floor(Math.min(...ys))-2;
  const slate=rgb(themes.seal.tiles);
  paveRegion(ctx,left,top,Math.ceil(Math.max(...xs))-left+3,Math.ceil(Math.max(...ys))-top+3,edgeAt,
    ()=>slate,([r,g,b])=>[r*.79+8,g*.76+9,b*.85+9],false);
  const random=randomFrom(84413);
  for(let i=0;i<76;i++){
    const px=x+(random()-.5)*rx*2,py=y+(random()-.5)*ry*2;
    if(edgeAt(px,py)<6) continue;
    const w=2+random()*7;
    if(i%5===0) {
      detailLine(ctx,px,py,px+w,py+3,'#41424f');
      detailLine(ctx,px+w,py+3,px+w+3,py+7,'#41424f');
    } else {
      pixel(ctx,px,py,w,1,i%3===0?'#aaa7a72e':'#36374650');
    }
  }
  mosaic(ctx,x,y,rx,ry,'seal',true,false);
  for(const [px,py] of runeLocations) {
    ellipse(ctx,'#353341',px,py+1,22,7);
    ellipse(ctx,'#a29a9d',px,py,19,5);
    ellipse(ctx,'#545361',px,py,17,4);
  }
}

function mosaic(ctx,x,y,rx,ry,theme,emblem=true,face=true) {
  const rounded=theme==='sword' || theme==='library';
  const colors=themes[theme];
  if(face) {
  const outer=ring(x,y,rx,ry,rounded?32:theme==='seal'?8:12);
  const random=randomFrom(x*31+y*71);
  polygon(ctx,colors.edge,outer.map(([a,b])=>[a+4,b+7]));
  polygon(ctx,colors.rim,outer);
  const border=ring(x,y,rx-4,ry-4,outer.length);
  polygon(ctx,colors.edge,border);
  const face=ring(x,y,rx-10,ry-8,outer.length);
  polygon(ctx,colors.mortar,face);
  ctx.save();
  ctx.clip();
  for(let row=0;row*15<ry*2;row++) {
    const py=y-ry+15*row;
    for(let px=x-rx-24*(row%2);px<x+rx;px+=48) {
      drawBrick(ctx,px,py,colors.tiles);
      if(theme==='sword' && random()<.14) {const cx=px+6+random()*30,cy=py+3;pixel(ctx,cx,cy,1,4,'#2d4f5a66');pixel(ctx,cx+1,cy+3,1,3,'#2d4f5a55');pixel(ctx,cx+3,cy+6,1,3,'#2d4f5a40');}
      if(theme==='sword' && random()<.1) {pixel(ctx,px+3+random()*35,py+11,6,2,'#5f9a7a99');pixel(ctx,px+5+random()*30,py+10,3,1,'#8fc79b99');}
      pixel(ctx,px+8+random()*30,py+5+random()*6,6,1,'#34314338');
    }
  }
  ctx.restore();
  }
  if(!emblem) return;
  const radius=theme==='herb'?31:theme==='seal'?96:75;
  const flat=radius*(theme==='herb'?.52:.64);
  polygon(ctx,colors.rim,ring(x,y,radius+5,flat+4));
  polygon(ctx,colors.edge,ring(x,y,radius+2,flat+2));
  polygon(ctx,colors.inlay,ring(x,y,radius,flat));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,flat/radius);
  for(let i=0;i<12;i++) {
    ctx.save();
    ctx.rotate(i*Math.PI/6);
    polygon(ctx,i%3===0?colors.rim:colors.tiles[0],[[0,-radius+5],[5,-radius+13],[0,-radius+21],[-5,-radius+13]]);
    detailLine(ctx,0,-radius+23,0,-radius+29,colors.light);
    ctx.restore();
  }
  polygon(ctx,colors.rim,ring(0,0,radius*.46,radius*.46,8));
  polygon(ctx,colors.edge,ring(0,0,radius*.41,radius*.41,8));
  medallion(ctx,theme,radius,colors);
  ctx.restore();
}

function medallion(ctx,theme,radius,{rim,light,inlay}) {
  ctx.save();
  ctx.scale(radius/40,radius/40);
  if(theme==='sword') {
    for(const turn of [-.59,.59]) {
      ctx.save();ctx.rotate(turn);
      polygon(ctx,light,[[0,-19],[3,-11],[2,10],[-2,10],[-3,-11]]);
      detailLine(ctx,-6,8,6,8,rim,2);
      detailLine(ctx,0,8,0,16,rim,2);
      ctx.restore();
    }
  } else if(theme==='herb') {
    for(const turn of [-.68,.68]) {
      ctx.save();ctx.rotate(turn);
      polygon(ctx,light,[[0,12],[-4,7],[-4,-3],[0,-14],[5,-3],[5,7]]);
      detailLine(ctx,0,-7,0,12,inlay);
      ctx.restore();
    }
  } else if(theme==='library') {
    polygon(ctx,light,[[0,-16],[3,-4],[15,0],[3,4],[0,16],[-3,4],[-15,0],[-3,-4]]);
    ellipse(ctx,rim,0,0,2,2);
    for(const [x,y] of [[-8,-8],[8,-8],[8,8],[-8,8]]) pixel(ctx,x,y,1,1,rim);
  } else {
    polygon(ctx,rim,ring(0,0,14,14,6));
    polygon(ctx,inlay,ring(0,0,12,12,6));
    detailLine(ctx,0,-10,0,10,light,2);
    detailLine(ctx,-7,-4,7,-4,light,2);
    detailLine(ctx,-5,4,5,4,light,2);
  }
  ctx.restore();
}

function pool(ctx,{x,y,rx,ry,theme}) {
  const {rim,edge,inlay,light,flower}=themes[theme], random=randomFrom(x*17+y*23);
  ellipse(ctx,edge,x+3,y+5,rx+11,ry+9);
  ellipse(ctx,rim,x,y,rx+9,ry+7);
  ellipse(ctx,'#465d68',x,y,rx+3,ry+3);
  ellipse(ctx,inlay,x,y,rx,ry);
  if(theme==='sword') {moatWater(ctx,{x,y:y+1,rx:rx-3,ry:ry-3},null);lilyPads(ctx,{x,y,rx:rx-4,ry:ry-3},{x:1,y:1});}
  else ellipse(ctx,theme==='seal'?'#775999':theme==='library'?'#6b71ad':'#3bada6',x,y+3,rx-5,ry-5);
  for(let i=0;i<(theme==='sword'?0:Math.round(rx*1.3));i++) {
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.9;
    const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    pixel(ctx,px,py,3+random()*11,1,i%3?light+'77':'#ecf1d9a0');
    if(theme!=='seal' && i%8===0) {
      ellipse(ctx,theme==='library'?'#a78eac':'#558167',px,py,6,3);
      pixel(ctx,px-1,py-3,3,3,flower[i%3]);
      pixel(ctx,px-2,py-1,5,1,'#f9e4bb');
    }
  }
}

function flowerBeds(ctx,theme,patches) {
  const colors=themes[theme],random=randomFrom(patches[0][0]*73);
  for(const [x,y,rx,ry] of patches) {
    ellipse(ctx,colors.edge+'48',x,y+1,rx,ry);
    for(let i=0;i<rx*1.7;i++) {
      const a=random()*Math.PI*2,r=Math.sqrt(random());
      const px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
      if(islandWaterAt(px,py,12) || onIslandCourt(px,py,6)) continue;
      pixel(ctx,px,py,1,2,colors.edge);
      pixel(ctx,px-1,py-2,3,2,colors.flower[i%3]);
      if(i%4===0) pixel(ctx,px+1,py-3,1,1,colors.rim);
    }
  }
}

export function drawIslandCourt(ctx,theme,patches) {
  flowerBeds(ctx,theme,patches);
  for(const water of islandPools.filter(water=>water.theme===theme)) pool(ctx,water);
  const {x,y,rx,ry}=islandCourts[theme];
  mosaic(ctx,x,y,rx,ry,theme);
}


/* Sân kiếm vẽ thành MỘT mặt lát: một lưới gạch phủ cả sân + lối, hào được khoét vào với một kiểu bờ đá duy nhất. */
function swordPlaza(ctx,court,deckX,deckY,walks,colors,hall,theme='sword') {
  const tone=tones[theme];
  const {x,y,rx,ry}=court, SX=rx+18, SY=ry+13, OX=rx-8, OY=ry-6, IX=deckX+6, IY=deckY+5;
  const TL=hall.x-hall.width/2+5, TR=hall.x+hall.width/2-5, TT=hall.y-17, TF=hall.y+6, TB=hall.y+15;
  const left=Math.floor(x-SX-2), top=Math.floor(Math.min(y-SY,TT)-2), w=Math.ceil(SX*2)+4, h=Math.ceil(y+SY-top)+4;
  const art=typeof document!=='undefined'?document.createElement('canvas'):new OffscreenCanvas(w,h);
  art.width=w;art.height=h;
  const g=art.getContext('2d'), img=g.createImageData(w,h), d=img.data;
  const tiles=themes.sword.tiles.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  const gridTop=y-deckY, gridLeft=x-deckX;
  const rectDist=(px,py,r)=>Math.hypot(Math.max(r.x-px,0,px-r.x-r.w),Math.max(r.y-py,0,py-r.y-r.h));
  ctx.save();ctx.beginPath();ctx.rect(x-SX-20,TT+4,SX*2+40,SY*2+40);ctx.rect(x-SX-20,y-SY-20,TL-(x-SX-20),TT+24-(y-SY-20));ctx.rect(TR,y-SY-20,x+SX+20-TR,TT+24-(y-SY-20));ctx.clip();
  ellipse(ctx,'#22403544',x+2,y+7,SX+3,SY+3);
  ctx.restore();
  pixel(ctx,TL-1,TT+4,TR-TL+5,TB-TT+3,'#22403544');
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const px=left+i+.5, py=top+j+.5, dx=px-x, dy=py-y, dist=Math.hypot(dx,dy)||.001;
    const slabN=Math.hypot(dx/SX,dy/SY), inEll=slabN<=1 && !(px>=TL && px<=TR && py<TT+7);
    const inRect=px>=TL && px<=TR && py>=TT && py<=TB;
    if(!inEll && !inRect) continue;
    const edge=Math.max(inEll?dist*(1/slabN-1):-1, inRect?Math.min(px-TL,TR-px,py-TT):-1);
    const inFace=inRect && py>=TF && py<TB;
    const outN=Math.hypot(dx/OX,dy/OY), inN=Math.hypot(dx/IX,dy/IY);
    let walkD=99, onWalk=false;
    for(const r of walks) {const k=rectDist(px,py,r); if(k===0) onWalk=true; walkD=Math.min(walkD,k);}
    const basin=outN<1 && inN>1 && !onWalk && !(px>=TL-8 && px<=TR+8 && py<TB+1);
    const n=vnoise(px*.05,py*.08), fine=hash(Math.floor(px),Math.floor(py));
    let c, wet=false;
    if(basin) {
      const bank=Math.min(dist*(1/outN-1), dist*(1-1/inN), walkD, px>=TL-8&&px<=TR+8?py-TB-1:99);
      if(bank<1.5) c=[78,86,74];                                   // khe nối bờ
      else if(bank<3.5) c=[214,210,186];                           // mặt bờ đá sáng
      else if(bank<5.5) c=[150,152,134];                           // má bờ
      else if(bank<7.5) c=[38,74,78];                              // bóng bờ trên nước
      else {
        wet=true;
        const depth=smoothstep(0,22,bank-7.5);
        c=[44+(1-depth)*26-n*10, 108+(1-depth)*32-n*14, 118+(1-depth)*24-n*12];
        const sheen=Math.sin((px*.55-py*1.15)*.07+n*5)*.5+.5;
        c[0]+=sheen*9;c[1]+=sheen*12;c[2]+=sheen*12;
        if(Math.sin(Math.hypot(dx/rx,dy*1.9/ry)*80+vnoise(px*.12,py*.2)*6)>.93){c[0]+=14;c[1]+=19;c[2]+=18;}
        if(fine>.993){c[0]+=70;c[1]+=70;c[2]+=60;}
        if(bank<9.5){c[0]+=12;c[1]+=16;c[2]+=14;}
      }
    } else if(inFace) {                                             // mặt đứng bệ điện: hàng đá khối cùng lưới cột
      const ly=py-TF, col=Math.floor((px-gridLeft)/48), lx=px-gridLeft-col*48;
      if(ly<1.5) c=[221,216,190];
      else if(ly>=TB-TF-2) c=[64,76,68];
      else if(lx>=46) c=[92,98,86];
      else {c=tiles[Math.floor(hash(col,77)*4)].map(v=>v-34); if(ly<3) c=c.map(v=>v+14);}
      c=c.map(v=>v+(n-.5)*8);
    } else if(edge<7 && !onWalk && !(inRect && py>=TB-1)) {                                  // bó vỉa ngoài cùng, cùng chất đá
      const seg=Math.floor(Math.atan2(dy/SY,dx/SX)*SX/22);
      if(edge<1.5) c=[70,84,74];
      else if(edge<3) c=[210,206,182];
      else c=tiles[Math.floor(hash(seg,7)*4)].slice();
      if(edge>=3 && Math.abs(((Math.atan2(dy/SY,dx/SX)*SX/22)%1+1)%1)<.06) c=[110,116,100];
    } else {                                                        // lưới gạch chung
      const row=Math.floor((py-gridTop)/15), ly=py-gridTop-row*15;
      const shift=((row%2)+2)%2*24, col=Math.floor((px-gridLeft+shift)/48), lx=px-gridLeft+shift-col*48;
      if(lx>=46 || ly>=14) c=[125,133,116];
      else {
        c=tiles[Math.floor(hash(col,row)*4)].slice();
        if(ly<1) c=c.map(v=>v+22); else if(ly>=13) c=c.map(v=>v-24);
        else if(lx>=45) c=c.map(v=>v-16); else if(lx<1) c=c.map(v=>v+10);
        if(hash(col*3+1,row*5+2)<.08 && Math.abs(lx-12-hash(col,row+9)*20-ly*.6)<.8) c=c.map(v=>v-28);
      }
      c=c.map(v=>v+(n-.5)*10+(fine-.5)*5);
      if(!onWalk && inN>1 && outN<1.12) {}                          // không có ở đây: hào đã chiếm vùng này
    }
    c=wet||(basin&&c[2]>c[0]+20)?tone.water(c):tone.stone(c);
    const p=(j*w+i)*4;
    d[p]=Math.max(0,Math.min(255,c[0]));d[p+1]=Math.max(0,Math.min(255,c[1]));d[p+2]=Math.max(0,Math.min(255,c[2]));d[p+3]=255;
  }
  g.putImageData(img,0,0);
  ctx.drawImage(art,left,top);
}

export const poolWater=(ctx,p)=>moatWater(ctx,p,null);

export function drawIslandCompound(ctx,theme,patches) {
  const {hall,court,deckX,deckY,walks}=islandCompounds[theme];
  const {x,y,rx,ry}=court, colors=themes[theme];
  if(theme==='sword' || theme==='library') {
    for(const [bx,by,brx,bry] of patches) swordBed(ctx,bx,by,brx,bry,theme);
    for(const water of islandPools.filter(water=>water.theme===theme)) swordPool(ctx,water);
  } else {
    flowerBeds(ctx,theme,patches);
    for(const water of islandPools.filter(water=>water.theme===theme)) pool(ctx,water);
  }
  if(theme==='sword' || theme==='library') {
    swordPlaza(ctx,court,deckX,deckY,walks,colors,hall,theme);
    lilyPads(ctx,{x,y,rx:rx-10,ry:ry-8},{x:deckX+8,y:deckY+7},
      [...walks,{x:hall.x-hall.width/2,y:hall.y-17,w:hall.width,h:40}]);
    mosaic(ctx,x,y,deckX,deckY,theme,true,false);
  } else {
    mosaic(ctx,x,y,rx+24,ry+16,theme,false);
    ellipse(ctx,colors.edge,x,y,rx+6,ry+5);
    ellipse(ctx,colors.rim,x,y-1,rx+3,ry+3);
    ellipse(ctx,colors.inlay,x,y,rx,ry);
    ellipse(ctx,'#544e85',x,y+3,rx-4,ry-5);
    const random=randomFrom(x*19);
    for(let i=0;i<240;i++) {
      const angle=random()*Math.PI*2,r=Math.sqrt(random())*.96;
      const px=x+Math.cos(angle)*rx*r,py=y+Math.sin(angle)*ry*r;
      pixel(ctx,px,py,3+random()*8,1,i%3?colors.light+'54':'#eae1c1a0');
    }
    mosaic(ctx,x,y,deckX,deckY,theme);
    drawPondWalks(ctx,{...court,deckX,deckY},walks,
      {floor:colors.tiles[0],trim:colors.rim,joint:colors.mortar});
  }
  if(theme==='sword' || theme==='library') return;
  const left=hall.x-hall.width/2+5, right=hall.x+hall.width/2-5, base=hall.y;
  polygon(ctx,colors.edge,[[left,base-12],[right,base-12],[right-4,base+14],[left+4,base+14]]);
  polygon(ctx,colors.tiles[1],[[left,base-17],[right,base-17],[right-3,base+8],[left+3,base+8]]);
  for(let px=left+12;px<right-10;px+=21) {
    pixel(ctx,px,base+2,1,6,colors.mortar);
    pixel(ctx,px+1,base+2,1,6,'#f4ecce7c');
  }
  detailLine(ctx,left+3,base+1,right-3,base+1,colors.mortar);
  detailLine(ctx,left+4,base+9,right-4,base+9,colors.rim,2);
  for(let px=left+13;px<right-12;px+=23) pixel(ctx,px,base+11,1,3,colors.mortar);
}

export function drawIslandMarker(ctx,{x,y,theme}) {
  const {rim,edge,tiles,light,inlay}=themes[theme];
  const tower=theme==='sword'?48:theme==='seal'?43:29;
  const platform=ring(x,y,13,7,8);
  polygon(ctx,edge,platform.map(([px,py])=>[px+3,py+3]));
  polygon(ctx,rim,platform);
  polygon(ctx,tiles[2],ring(x,y-2,10,5,8));
  polygon(ctx,edge,[[x-6,y-1],[x-8,y-tower+8],[x,y-tower],[x+8,y-tower+8],[x+6,y-1]]);
  polygon(ctx,tiles[1],[[x-5,y-3],[x-6,y-tower+8],[x,y-tower+2],[x+1,y-3]]);
  polygon(ctx,inlay,[[x+1,y-3],[x,y-tower+3],[x+6,y-tower+8],[x+5,y-3]]);
  polygon(ctx,light,[[x,y-tower+8],[x+4,y-tower+16],[x,y-tower+23],[x-3,y-tower+16]]);
  detailLine(ctx,x-6,y-6,x+5,y-6,rim);
}

export function drawPoolMonument(ctx,{x,y,theme}) {
  const {rim,edge,tiles,inlay,light}=themes[theme];
  ellipse(ctx,edge,x,y+3,31,11);
  ellipse(ctx,rim,x,y,29,10);
  ellipse(ctx,tiles[1],x,y-2,24,7);
  if(theme==='herb') {
    polygon(ctx,edge,[[x-11,y-2],[x-14,y-19],[x+14,y-19],[x+10,y-2]]);
    ellipse(ctx,rim,x,y-19,19,6);
    ellipse(ctx,inlay,x,y-19,15,3);
    ellipse(ctx,light,x,y-23,2,7);
    detailLine(ctx,x-9,y-19,x-15,y-7,'#b9f2df',2);
    detailLine(ctx,x+9,y-19,x+15,y-7,'#b9f2df',2);
    return;
  }
  const top=y-31;
  if(theme==='library') {
    for(const tilt of [-.64,.64,0]) {
      ctx.beginPath();
      ctx.ellipse(x,top,24,11,tilt,0,Math.PI*2);
      ctx.strokeStyle=tilt?rim:light;
      ctx.lineWidth=1.5;
      ctx.stroke();
    }
    polygon(ctx,light,[[x,top-8],[x+5,top],[x,top+8],[x-5,top]]);
  } else {
    polygon(ctx,'#41424f',[[x-9,y-2],[x-6,top+9],[x+7,top+9],[x+12,y-2]]);
    detailLine(ctx,x-5,top+12,x-7,y-4,'#82808b',2);
    polygon(ctx,edge,[[x-17,top+10],[x-20,top-6],[x-4,top-24],[x+12,top-16],
      [x+19,top+2],[x+6,top+14]]);
    polygon(ctx,tiles[0],[[x-17,top+9],[x-20,top-6],[x-4,top-24],[x+6,top-8],[x+1,top+12]]);
    detailLine(ctx,x-6,top-15,x+3,top-8,light,2);
    detailLine(ctx,x+3,top-8,x-3,top+4,light,2);
  }
}
