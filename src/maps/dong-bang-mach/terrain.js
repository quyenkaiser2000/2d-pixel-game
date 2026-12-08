import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {beds, cell, floorAt, gardenBridges, gardenStream, mapHeight, mapWidth, rooms, stairs} from './layout.js';

const colors = [
  [],
  ['#4d536d','#555974','#5b617b','#626680','#494f67'],
  ['#46546e','#53647f','#566984','#485c77'],
  ['#286b95','#2b729b','#347aa5','#397fac','#4389b3','#37739d'],
  ['#5a5465','#6b5b64','#766566','#645b63'],
  ['#374f36','#425b38','#4e6640','#596d43'],
  ['#424964','#4e5573','#585d7d','#515772'],
  ['#91afc4','#a6c2d4','#b4cbdc','#83a2bb']
];
const rock = ['#23304c','#2d3c59','#384763','#3d4c6f','#495a78'];

function drawAbyss(g,random) {
  const shade=g.createLinearGradient(0,0,mapWidth,mapHeight);
  shade.addColorStop(0,'#131e31');
  shade.addColorStop(.45,'#0c1525');
  shade.addColorStop(1,'#121d2e');
  g.fillStyle=shade;
  g.fillRect(0,0,mapWidth,mapHeight);
  const outside = [[117,147],[238,294],[1392,122],[1550,283],[232,487],[1512,498],
    [83,625],[1574,666],[596,744],[1084,759],[583,1012],[1089,1014],[1501,1041],[230,1060]];
  for (const [cx,cy] of outside) {
    for (let i=0;i<28;i++) {
      const angle=random()*Math.PI*2, spread=Math.sqrt(random());
      const x=Math.round(cx+Math.cos(angle)*spread*126), y=Math.round(cy+Math.sin(angle)*spread*72);
      const w=16+Math.floor(random()*34), h=20+Math.floor(random()*48);
      polygon(g,'#101a2b',[[x-w,y],[x+w,y],[x+w-6,y+h],[x+10,y+h+8],[x-w+3,y+h-5]]);
      polygon(g,i%3===0?'#273953':'#1c2b42',[[x-w,y],[x-w+9,y-9],[x+w-10,y-12],[x+w,y-1],[x+6,y+8]]);
      if (random()<.4) detailLine(g,x+5,y+9,x+2,y+h-5,'#2a3a55',2);
      if (random()<.16) pixel(g,x+4,y+8,2,12,'#39657f');
    }
  }
  for (const [x,y] of [[155,250],[1466,200],[134,974],[1518,996]]) {
    ellipse(g,'#113245',x,y,88,40);
    ellipse(g,'#184555',x,y,60,25);
    for (let i=0;i<27;i++) {
      const dx=random()*92-46,dy=random()*26-13;
      pixel(g,x+dx,y+dy,3+random()*12,1,i%3===0?'#337482':'#205667');
    }
  }
}

function drawCliffs(g,random) {
  for (let y=0;y<mapHeight;y+=cell) for (let x=0;x<mapWidth;x+=cell) {
    const cx=x+cell/2,cy=y+cell/2;
    if (!floorAt(cx,cy) || floorAt(cx,cy+cell)) continue;
    const drop=23+Math.floor(random()*29);
    polygon(g,'#10182a',[[x-5,y+8],[x+cell+4,y+8],[x+cell+2,y+drop],[x+3,y+drop+7],[x-3,y+drop]]);
    polygon(g,rock[Math.floor(random()*3)],[[x,y+9],[x+cell-1,y+10],[x+cell-2,y+drop-4],[x+2,y+drop]]);
    pixel(g,x+2,y+14,2,Math.max(7,drop-17),'#3d5471');
    if (random()<.16) {
      polygon(g,'#4bafca',[[x+3,y+11],[x+6,y+11],[x+5,y+26],[x+4,y+29]]);
      pixel(g,x+3,y+11,1,10,'#8dcee0');
    }
  }
}

function drawFloor(g,random) {
  for (let y=0;y<mapHeight;y+=cell) for (let x=0;x<mapWidth;x+=cell) {
    const cx=x+cell/2,cy=y+cell/2;
    const kind=floorAt(cx,cy);
    if (!kind) continue;
    const palette=colors[kind];
    const shade=palette[Math.floor(random()*palette.length)];
    pixel(g,x,y,cell,cell,shade);
    if (kind===3) {
      if (random()<.57) polygon(g,palette[(x+y)%palette.length],[[x,y+2],[x+7,y],[x+12,y+5],[x+9,y+9],[x+2,y+8]]);
      pixel(g,x+2,y+9,3,1,'#5f9bb8');
    } else if (kind===5 || kind===7) {
      pixel(g,x+3,y+2,2+random()*5,1,kind===5?'#678156':'#d1e1e9');
      pixel(g,x+7,y+7,4,2,kind===5?'#334a39':'#7897b0');
    } else {
      const mortar=kind===4?'#4c4556':'#3b425b';
      pixel(g,x,y+11,12,1,mortar);
      if ((x/cell+y/cell)%2===0) pixel(g,x,y+2,1,9,mortar);
      pixel(g,x+2,y+1,6,1,kind===4?'#8d7877':'#717b95');
    }
    if (random()<.4) pixel(g,x+random()*9,y+random()*9,2,1,'#9eb1ce45');
  }
}

function drawRim(g,random) {
  for (let y=0;y<mapHeight;y+=cell) for (let x=0;x<mapWidth;x+=cell) {
    const cx=x+cell/2,cy=y+cell/2;
    const kind=floorAt(cx,cy);
    if (!kind) continue;
    if (floorAt(cx+cell,cy) && floorAt(cx-cell,cy) && floorAt(cx,cy-cell) && floorAt(cx,cy+cell)) continue;
    const tint=kind===5?['#445840','#293d35']:['#5a6b89','#26344e'];
    const rise=3+Math.floor(random()*7);
    polygon(g,tint[1],[[x-2,y+4],[x+11,y+4],[x+13,y+10],[x+8,y+14],[x,y+11],[x-3,y+8]]);
    polygon(g,tint[0],[[x-3,y+4-rise],[x+2,y-rise],[x+10,y-rise],[x+13,y+4-rise],[x+8,y+7-rise],[x,y+7-rise]]);
    pixel(g,x+1,y+1-rise,7,1,kind===5?'#738057':'#8596b6');
    if (random()<.4 && kind!==5) pixel(g,x+Math.floor(random()*8),y-2-rise,3,2,'#bbcee1');
  }
}

function drawIceCracks(g,random) {
  const {x,y,rx,ry}=rooms.lake;
  g.save();
  g.beginPath();
  g.ellipse(x,y,rx-16,ry-16,0,0,Math.PI*2);
  g.clip();
  for (let i=0;i<102;i++) {
    const sx=x-rx+random()*rx*2,sy=y-ry+random()*ry*2;
    const dx=12+random()*32,dy=14+random()*21;
    const tint=i%3===0?'#8bd3ea':'#65b3d0';
    detailLine(g,sx,sy,sx+dx*.38,sy-dy*.6,tint);
    detailLine(g,sx+dx*.38,sy-dy*.6,sx+dx,sy-dy,tint);
    if(i%3===0) detailLine(g,sx+dx*.38,sy-dy*.6,sx+dx*.17,sy-dy,'#589bbf');
  }
  g.restore();
  for (const [radius,height,color] of [[67,42,'#1d425f'],[61,38,'#49738c'],[51,31,'#335873'],[38,23,'#557e97'],[33,19,'#355c79']]) {
    ellipse(g,color,x,y,radius,height);
  }
  for (let n=0;n<12;n++) {
    const angle=n*Math.PI/6;
    detailLine(g,x+Math.cos(angle)*43,y+Math.sin(angle)*27,x+Math.cos(angle)*60,y+Math.sin(angle)*37,'#1d405c');
  }
}

function drawGarden(g,random) {
  const stream=gardenStream;
  for (let i=1;i<stream.length;i++) {
    const [x,y]=stream[i-1], [nx,ny]=stream[i];
    detailLine(g,x-12,y,nx-12,ny,'#244d49',26);
    detailLine(g,x-8,y,nx-8,ny,'#2c8b91',16);
    detailLine(g,x,y,nx,ny,'#4badad',4);
  }
  for(const y of gardenBridges) {
    pixel(g,218,y,61,14,'#33494a');
    for(let row=0;row<3;row++) pixel(g,221,y+row*4,55,3,'#78827a');
  }
  for(const {x,y,w,h} of beds) {
    pixel(g,x-w/2-3,y-h/2-3,w+6,h+8,'#263937');
    pixel(g,x-w/2,y-h/2,w,h,'#91a483');
    pixel(g,x-w/2+5,y-h/2+4,w-10,h-8,'#283c2d');
    for(let n=0;n<47;n++) pixel(g,x-w/2+8+random()*(w-16),y-h/2+6+random()*(h-12),2,1,'#58694b');
  }
}

function drawRails(g) {
  const rails=[[1193,883],[1210,865],[1210,756],[1255,710],[1449,710],[1505,764],[1505,862],[1468,895],[1244,895]];
  for(let n=1;n<rails.length;n++) {
    const [x,y]=rails[n-1],[nx,ny]=rails[n];
    const length=Math.hypot(nx-x,ny-y);
    for(let d=0;d<length;d+=12) {
      const cx=x+(nx-x)*d/length, cy=y+(ny-y)*d/length;
      pixel(g,cx-5,cy-4,12,10,'#302932');
      pixel(g,cx-6,cy-4,15,2,'#795d56');
    }
    detailLine(g,x-4,y-3,nx-4,ny-3,'#a49b91',2);
    detailLine(g,x+4,y+3,nx+4,ny+3,'#a78f83',2);
  }
}

const footingColors = [
  ['#28374b','#435671','#788ba3'],
  ['#28384c','#495773','#7c8fa5'],
  ['#293e59','#47627b','#8099b2'],
  ['#205272','#46819d','#8ab8d0'],
  ['#413841','#665365','#9b8492'],
  ['#26382b','#53674b','#84936b'],
  ['#2c344c','#525c76','#8895b0'],
  ['#48627c','#748ea7','#afcad8']
];

export function footingPalette({x,y}) {
  return footingColors[floorAt(x,y)];
}

function drawFootings(g,objects) {
  for (const {x,y,w,sprite,rx,ry} of objects) {
    const natural=sprite==='boulder' || sprite==='crystals';
    const plant=sprite==='herb';
    const [shade,stone,light]=footingPalette({x,y});
    const width=natural ? w*.49 : (rx ?? w*.31) + 4;
    const depth=natural ? 10 : (ry ?? 3)*.65+2;
    const random=randomFrom(x*317+y*801);
    const step=plant?1:2;

    // Draw the footings into the ground raster, below every actor.
    for(let dy=-depth;dy<depth;dy+=step) {
      const half=width*Math.sqrt(1-(dy/depth)**2);
      for(let dx=-half;dx<half;dx+=step) {
        if (!floorAt(x+dx,y-4+dy)) continue;
        const edge=(dx/width)**2+(dy/depth)**2;
        if (edge<.73 || random()>.5) pixel(g,x+dx,y-4+dy,step,step,edge<.67?shade:stone);
      }
    }

    if (natural) {
      // Chips and small frost patches bridge the silhouette and the floor texture.
      for(let n=0;n<37;n++) {
        const angle=random()*Math.PI*2, offset=.63+random()*.56;
        const px=x+Math.cos(angle)*width*offset, py=y-4+Math.sin(angle)*depth*offset;
        if (!floorAt(px,py)) continue;
        const size=2+Math.floor(random()*5);
        pixel(g,px,py,size,2,n%4===0?light:stone);
        if(n%5===0) pixel(g,px+1,py+2,size-1,1,shade);
      }
    }
  }
}

export function createTerrain(objects) {
  const image=canvas(mapWidth,mapHeight);
  const g=image.getContext('2d');
  g.imageSmoothingEnabled=false;
  const random=randomFrom(40788);
  drawAbyss(g,random);
  drawCliffs(g,random);
  drawFloor(g,random);
  drawIceCracks(g,random);
  drawGarden(g,random);
  drawRails(g);
  for(const {x,y,w,h} of stairs) {
    const left=x-w/2, top=y-h/2;
    pixel(g,left-4,top-2,w+8,h+4,'#26334e');
    for(let step=0;step<h;step+=6) {
      pixel(g,left,top+step,w,5,'#53617f');
      pixel(g,left,top+step,w,1,'#8e9cb4');
    }
    pixel(g,left-3,top,3,h,'#8090a8');
    pixel(g,left+w,top,3,h,'#8090a8');
  }
  drawRim(g,random);
  drawFootings(g,objects);
  return image;
}
