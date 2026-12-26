import {field} from '../maps/tong-mon/terrain-field.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {inscription} from '../maps/kiem-trung/inscriptions.js';
import {canvas, ellipse, polygon, randomFrom} from '../engine/pixels.js';

const area = {left:-260, top:-70, width:1480, height:820}, density = 2;
const seal = {x:480, y:322, size:208};

function gradient(g,x,y,w,h,colors) {
  const fill=g.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
  return fill;
}

// Nhuộm riêng bản in trên lụa, giữ nguyên ảnh gốc ở Tông Môn.
function print(image,ink) {
  const sheet=canvas(image.width,image.height), g=sheet.getContext('2d');
  g.drawImage(image,0,0);
  g.globalCompositeOperation='source-atop';
  g.fillStyle=ink;
  g.fillRect(0,0,image.width,image.height);
  return sheet;
}

// Dải núi vẽ theo từng nét dọc. Chân núi tan vào sương trên mặt giấy.
function ridge(g,random,pine,seed,base,height,fade,ink) {
  const top=x=>base-height*(field(x/92,0,seed)*.8+field(x/31,0,seed)*.32+
    field(x/9,0,seed)*.105+field(x/2,0,seed)*.05);
  const opacity=g.globalAlpha;
  g.save();
  g.fillStyle=gradient(g,0,base-height,0,height+fade,[ink,ink+'ed',ink+'aa',ink+'00']);
  for(let x=area.left;x<area.left+area.width;x++){
    const y=Math.floor(top(x)+random()*3);
    g.globalAlpha=opacity*(.64+.28*field(x/7,1,seed)+.08*random());
    g.fillRect(x,y,1,base+fade-y);
    if(random()<.15){
      const w=height*(.04+.13*field(x/32,4,seed))*random();
      g.drawImage(pine,x-w*.5,y-w*.45,w,w*.62);
    }
  }
  g.restore();
}

function sky(g,random,{pine,tower}) {
  g.fillStyle=gradient(g,0,-60,0,700,['#497071','#f6ddb2','#d1d2b6','#c8c8ab','#628781']);
  g.fillRect(-260,-70,1480,820);
  wash(g,691,135,225,165,'#fff4c9');

  g.save();
  g.globalAlpha=.39;
  ridge(g,random,pine,54,188,160,68,'#56726c');
  g.globalAlpha=.9;
  ellipse(g,'#db5032',712,144,36,36);
  g.globalAlpha=.76;
  g.drawImage(tower,143,68,153,82);
  g.fillStyle=gradient(g,0,137,0,104,['#223d3e','#426059a8','#56726c00']);
  for(let x=95;x<345;x++){
    const distance=Math.max(0,Math.abs(x-219)-73);
    const y=134+distance*1.65+field(x/13,0,28)*9+field(x/3,0,9)*3;
    g.fillRect(x,y,1,242-y);
    if(x%11===0)g.drawImage(pine,x-10,y-9,19,12);
  }
  g.restore();
  ridge(g,random,pine,31,230,105,55,'#486861');
  for(let i=0;i<120;i++){
    const x=random()*1040,y=126+random()*130;
    ellipse(g,'#fff6da38',x,y,random()*88,.25+random()*.92);
  }
  for(const [x,y,w] of [[551,147,10],[578,129,8],[593,142,6],[617,126,5],[538,163,5],[564,158,4]]){
    polygon(g,'#283b3c',[[x-w,y-3],[x-3,y-3],[x,y],[x+w*.5,y-5],[x+w,y-6],[x,y+2]]);
  }
  ridge(g,random,pine,78,623,114,105,'#345655');
  ridge(g,random,pine,12,726,179,42,'#142f36');
}

function binding(g,x) {
  g.save();g.translate(x,0);
  g.fillStyle=gradient(g,-25,0,50,0,['#07172000','#081a2499','#07172000']);
  g.fillRect(-25,-40,50,720);
  const jade=gradient(g,-10,0,20,0,['#0b1922','#356161','#193337','#12212a','#080f17']);
  const gold=gradient(g,-11,0,22,0,['#795136','#ffe1a0','#ba8345','#71402a']);
  g.fillStyle=jade;g.fillRect(-10,-30,20,700);
  g.fillStyle=gold;
  for(const y of [60,64,73,567,576,580])g.fillRect(-12,y,24,2);
  g.fillRect(-9,-30,.65,700);
  g.restore();
}

function landscape(g,random,art) {
  const pine=print(art.pine,'#0a2027df'), tower=print(art.tower,'#183436df');
  sky(g,random,{pine,tower});
  for(const side of [-1,1]){
    g.save();
    g.translate(480,0);g.scale(side,1);
    g.fillStyle=gradient(g,210,0,410,0,['#06233300','#1233332a','#071c26c9','#071523']);
    g.fillRect(210,-70,530,820);
    g.fillStyle='#0b2436a0';g.fillRect(410,-70,330,820);
    for(let i=0;i<16;i++){
      const w=68+random()*175;
      g.globalAlpha=.25+random()*.6;
      g.drawImage(pine,425+random()*240,random()*720-70,w,w*.65);
    }
    g.globalAlpha=1;
    wash(g,523,262,132,333,'#64989046');
    binding(g,405);
    for(const [x,y,w] of [[334,-74,298],[255,493,224],[370,377,312],[411,71,346]]){
      g.drawImage(pine,x,y,w,w*.66);
    }
    // Những cánh hoa son còn vương ngoài mép sổ.
    const petals=randomFrom(side+77);
    for(const [x,y] of [[442,125],[470,158],[533,118],[512,448],[482,478],[344,542]]){
      for(let j=0;j<52;j++){
        const a=petals()*6.28,r=petals()**2*42,u=x+r*Math.cos(a),v=y+r*Math.sin(a)*.6;
        ellipse(g,['#841f20','#c3412c','#f9794c','#ffca85'][j%4],u,v,petals()*2+.45,1.1);
      }
    }
    g.restore();
  }
}

// Vân giấy và các thớ mực khô phủ chung lên cả tranh lẫn dấu son.
function grain(g,random){
  const {width,height,left,top}=area, layer=canvas(width,height), ctx=layer.getContext('2d');
  const data=ctx.createImageData(width,height);
  for(let y=0,i=0;y<height;y++){
    for(let x=0;x<width;x++,i+=4){
      const v=(field(x/48,y/27,3)-.5)*31+(field(x/7,y/5,9)-.5)*21+(random()-.5)*25;
      if(v>0)data.data[i]=data.data[i+1]=data.data[i+2]=255;
      data.data[i+3]=Math.abs(v);
    }
  }
  ctx.putImageData(data,0,0);
  g.imageSmoothingEnabled=false;
  g.drawImage(layer,left,top);
  for(let i=0;i<5200;i++){
    g.fillStyle=i%2?'#30221216':'#ffefd72e';
    g.fillRect(random()*960,random()*640,random()*4,.5);
  }
}
function paintSeal(g, random) {
  const {x, y, size} = seal, half = size/2, red = '#a3271f';
  g.save();
  g.translate(x, y);
  g.rotate(-.055); g.scale(.76, .47);
  g.globalAlpha = .25;
  g.lineJoin = 'round';
  g.strokeStyle = red;
  for (const [pad, width] of [[0, 9], [-15, 3]]) {
    g.lineWidth = width;
    g.strokeRect(-half - pad, -half - pad, size + pad * 2, size + pad * 2);
  }
  g.globalAlpha=.21;
  for(const [i,u,v] of [[0,42,-43],[5,42,43],[4,-42,-43],[3,-42,43]])
    inscription(g,i,u,v,69,red);
  // Mực son loang lỗ chỗ.
  g.globalAlpha = .22;
  for (let i = 0; i < 70; i++) ellipse(g, i % 3 ? '#e4d3a8' : red, (random() - .5) * size * 1.06, (random() - .5) * size * 1.06, 1 + random() * 3.4, 1 + random() * 2.4);
  g.restore();
}

function sheet(art) {
  const random=randomFrom(1322), page=canvas(area.width*density,area.height*density);
  const g=page.getContext('2d');
  g.scale(density,density);
  g.translate(-area.left,-area.top);
  landscape(g,random,art);
  g.fillStyle=gradient(g,0,155,0,420,['#97371900','#97371938','#97371922','#97371900']);
  for(let x=125;x<=835;x+=44)g.fillRect(x,155,.7,420);
  g.globalAlpha=.45;
  for(const [x,y,id] of [[150,227,0],[193,254,3],[810,211,4],[766,256,5]]){
    for(let j=0;j<3;j++)inscription(g,id+j,x,y+j*23,18,'#273837');
    g.fillStyle='#a22f19';
    g.fillRect(x-5,y+64,10,13);
  }
  g.globalAlpha=1;
  paintSeal(g,random);
  grain(g,random);
  return page;
}

export function ledgerGround(art){
  let paper;
  return (g,time,still)=>{
    paper??=sheet(art);
    g.fillStyle = '#0c0d14';
    g.fillRect(-700, -500, 2400, 1700);
    g.imageSmoothingEnabled = true;
    g.drawImage(paper, area.left, area.top, area.width, area.height);
    // Con dấu giả đập như mạch.
    const beat = still ? .3 : .5 + .5 * Math.sin(time * 1.8), glow = g.createRadialGradient(seal.x, seal.y, 8, seal.x, seal.y, 190);
    glow.addColorStop(0, `rgba(226,58,40,${.04 + beat * .07})`);
    glow.addColorStop(1, 'rgba(226,58,40,0)');
    g.fillStyle = glow;
    g.fillRect(seal.x - 190, seal.y - 190, 380, 380);
    if (still) return;
    for (let i = 0; i < 34; i++) {
      const t = (time * (.1 + i % 5 * .02) + i * .137) % 1, x = 120 + i * 197 % 720 + Math.sin(time + i) * 10, y = 560 - t * 470;
      g.globalAlpha = Math.sin(t * Math.PI) * .6;
      ellipse(g, i % 6 ? '#22222e' : '#b0342a', x, y, .8 + i % 3 * .35, 1 + i % 3);
    }
    g.globalAlpha = 1;
  };
}

// Vệt mực và ánh son quấn dưới chân kiếm tu ấn giả.
export function drawSealAura(g, foe, time, still, shown) {
  g.save();
  g.globalAlpha = shown * .8;
  const glow = g.createRadialGradient(foe.x, foe.y - 16, 3, foe.x, foe.y - 16, 46);
  glow.addColorStop(0, '#ff4a3870');
  glow.addColorStop(1, '#ff4a3800');
  g.fillStyle = glow;
  g.fillRect(foe.x - 46, foe.y - 62, 92, 92);
  for (let i = 0; i < 9; i++) {
    const t = still ? .4 : (time * .7 + i / 9) % 1, a = i * 2.2 + time * .8;
    g.globalAlpha = shown * Math.sin(t * Math.PI) * .75;
    ellipse(g, i % 3 ? '#181824' : '#c23a2c', foe.x + Math.cos(a) * (12 + t * 14), foe.y - t * 52, 3.4 - t * 2, 4.6 - t * 2.6);
  }
  g.restore();
}
