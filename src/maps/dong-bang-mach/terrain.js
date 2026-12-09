import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {beds, cell, floorAt, mapHeight, mapWidth, rooms, stairs, toWorldPoint} from './layout.js';
import {drawGardenFloor, drawMineRails} from './branch-details.js';

const colors = [
  [],
  ['#4d536d','#555974','#5b617b','#626680','#494f67'],
  ['#46546e','#53647f','#566984','#485c77'],
  ['#27618e','#2e719c','#357fa9','#3a8cb1','#4795b8','#569dc0'],
  ['#5a5465','#6b5b64','#766566','#645b63'],
  ['#415939','#47603e','#4b6440','#506941'],
  ['#424964','#4e5573','#585d7d','#515772'],
  ['#91afc4','#a6c2d4','#b4cbdc','#83a2bb']
];
const rock = ['#23304c','#2d3c59','#384763','#3d4c6f','#495a78'];

function drawIceFace(g,x,y,width,height,tones) {
  const [edge,light,mid,shade]=tones;
  const tipX=x+width*.23,tipY=y+height;
  polygon(g,shade,[[x-width*.43,y],[x+width*.57,y-2],[x+width*.36,y+height*.77],[tipX,tipY]]);
  polygon(g,light,[[x-width*.43,y],[x-width*.05,y-2],[tipX,tipY],[tipX-width*.3,y+height*.65]]);
  polygon(g,mid,[[x-width*.05,y-2],[x+width*.25,y],[tipX,tipY]]);
  if(height>8) detailLine(g,x-width*.38,y+1,tipX-width*.31,y+height*.62,edge);
}

const darkIce=['#406c8a','#2e4d6c','#253f5b','#1c304b'];
const edgeIce=['#a4d5df','#6ab0c9','#437b9c','#2d5578'];

function drawAbyss(g,random) {
  const shade=g.createLinearGradient(0,0,mapWidth,mapHeight);
  shade.addColorStop(0,'#15283d');
  shade.addColorStop(.53,'#0a1427');
  shade.addColorStop(1,'#141e36');
  g.fillStyle=shade;
  g.fillRect(0,0,mapWidth,mapHeight);
  const outside = [[117,147],[238,294],[1392,122],[1550,283],[232,487],[1512,498],
    [83,625],[1574,666],[596,744],[1084,759],[583,1012],[1089,1014],[1501,1041],[230,1060]];
  for (const [x,y] of outside.map(toWorldPoint)) {
    const reflection=g.createRadialGradient(x,y,12,x,y,250);
    reflection.addColorStop(0,'#23556956');
    reflection.addColorStop(.46,'#2448632a');
    reflection.addColorStop(1,'#24486300');
    g.fillStyle=reflection;
    g.fillRect(x-250,y-250,500,500);
  }
  for (const [cx,cy] of outside.map(toWorldPoint)) {
    for (let i=0;i<58;i++) {
      const angle=random()*Math.PI*2, spread=Math.sqrt(random());
      const x=Math.round(cx+Math.cos(angle)*spread*205), y=Math.round(cy+Math.sin(angle)*spread*115);
      const w=16+Math.floor(random()*34), h=20+Math.floor(random()*48);
      polygon(g,'#101a2b',[[x-w,y],[x+w,y],[x+w-6,y+h],[x+10,y+h+8],[x-w+3,y+h-5]]);
      polygon(g,i%3===0?'#273953':'#1c2b42',[[x-w,y],[x-w+9,y-9],[x+w-10,y-12],[x+w,y-1],[x+6,y+8]]);
      if (random()<.4) detailLine(g,x+5,y+9,x+2,y+h-5,'#2a3a55',2);
      if (random()<.23) drawIceFace(g,x+6,y+7,6+random()*12,13+random()*24,darkIce);
    }
  }
  for (const [x,y] of [[155,250],[1466,200],[134,974],[1518,996]].map(toWorldPoint)) {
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
    const drop=Math.round(58+Math.sin(cx*.045+cy*.02)*13+random()*21);
    const tip=x+7+Math.sin(x*.07+y*.08)*5;
    polygon(g,'#0d1729',[[x-7,y+7],[x+cell+7,y+6],[x+cell+3,y+drop],[tip+1,y+drop+15],[x-4,y+drop+4]]);
    polygon(g,rock[Math.floor(random()*3)],[[x-3,y+8],[x+cell+2,y+9],[x+cell-1,y+drop-11],[tip,y+drop],[x-4,y+drop-13]]);
    polygon(g,'#1c2b46',[[x+6,y+9],[x+cell+2,y+9],[x+cell-1,y+drop-11],[tip,y+drop]]);
    polygon(g,'#395b77',[[x-3,y+11],[x+3,y+9],[tip-2,y+drop*.67],[x-1,y+drop*.64]]);
    for (const depth of [.33,.55]) {
      const py=y+drop*depth+Math.sin(cx*.025+cy*.13)*4;
      detailLine(g,x-3,py,x+cell+1,py+2,depth>.4?'#1d2c48':'#4d738a',depth>.4?2:1);
    }
    if (random()<.47) drawIceFace(g,x+random()*10,y+13,4+random()*9,12+random()*29,
      random()<.43?edgeIce:darkIce);
  }
}

function drawBackWalls(g,random) {
  for (let y=0;y<mapHeight;y+=cell) for (let x=0;x<mapWidth;x+=cell) {
    const cx=x+cell/2, cy=y+cell/2;
    if (!floorAt(cx,cy) || floorAt(cx,cy-cell)) continue;
    const rise=26+(Math.sin(cx*.043+cy*.09)*.5+.5)*27+random()*19;
    const high=y-rise, split=x+1+random()*8;
    const ledge=[[x-4,y+2],[x-4,high+9],[split,high],[x+cell+4,high+10],[x+cell+4,y+5],[split,y+12]];
    polygon(g,'#253a57',ledge);
    polygon(g,'#476b88',[ledge[0],ledge[1],ledge[2],[split-1,high+20],[split-2,y+4]]);
    polygon(g,'#20324c',[ledge[2],ledge[3],ledge[4],ledge[5],[split-1,high+20]]);
    detailLine(g,x-3,high+10,split,high,'#7399ab');
    if(random()<.57) drawIceFace(g,split,high+12,9+random()*9,14+random()*22,edgeIce);
    if(random()<.37) detailLine(g,x,high+rise*.69,x+cell,high+rise*.71,'#568397');
  }
}

function drawFloor(g,random) {
  for (let y=0;y<mapHeight;y+=cell) for (let x=0;x<mapWidth;x+=cell) {
    const cx=x+cell/2,cy=y+cell/2;
    const kind=floorAt(cx,cy);
    if (!kind) continue;
    const palette=colors[kind];
    const grain=random();
    const ice=.49+Math.cos((x-rooms.lake.x)*.0058-y*.009)*.21+Math.sin(y*.018+x*.009)*.12;
    const shade=kind===3 ? palette[Math.min(palette.length-1,Math.floor((ice+grain*.19)*palette.length))]
      : kind===5
      ? palette[Math.floor((1.5+Math.sin(x*.024+y*.017)*.65+Math.cos(y*.034-x*.014)*.75+grain*.6))]
      : palette[Math.floor(grain*palette.length)];
    pixel(g,x,y,cell,cell,shade);
    if (kind===3) {
      if (random()<.42) polygon(g,'#aee7ed1b',[[x,y+3],[x+9,y],[x+12,y+5],[x+7,y+8]]);
      if (grain>.83) pixel(g,x+2,y+9,3,1,'#83c0d187');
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
    const tint=kind===5?['#445840','#293d35']:['#648ca2','#2b4b66'];
    const rise=3+Math.floor(random()*7);
    polygon(g,tint[1],[[x-2,y+4],[x+11,y+4],[x+13,y+10],[x+8,y+14],[x,y+11],[x-3,y+8]]);
    polygon(g,tint[0],[[x-3,y+4-rise],[x+2,y-rise],[x+10,y-rise],[x+13,y+4-rise],[x+8,y+7-rise],[x,y+7-rise]]);
    pixel(g,x+1,y+1-rise,7,1,kind===5?'#738057':'#a2cad5');
    if (random()<.4 && kind!==5) pixel(g,x+Math.floor(random()*8),y-2-rise,3,2,'#bbcee1');
  }
}

function drawIceCracks(g,random) {
  const {x,y,rx,ry}=rooms.lake;
  g.save();
  g.beginPath();
  g.ellipse(x,y,rx-16,ry-16,0,0,Math.PI*2);
  g.clip();
  const glow=g.createRadialGradient(x-rx*.38,y-ry*.53,4,x-rx*.38,y-ry*.53,rx*.79);
  glow.addColorStop(0,'#82dadd5e');
  glow.addColorStop(.56,'#569eb830');
  glow.addColorStop(1,'#438bae00');
  g.fillStyle=glow;
  g.fillRect(x-rx,y-ry,rx*2,ry*2);
  for(let i=0;i<56;i++) {
    const sx=x-rx+random()*rx*2, sy=y-ry+random()*ry*2;
    const width=40+random()*94,height=12+random()*44;
    polygon(g,i%3?'#aad6df15':'#1b497b2d',[
      [sx-width,sy+height*.22],[sx+width*.27,sy-height],[sx+width,sy-height*.25],
      [sx+width*.54,sy+height*.46],[sx-width*.51,sy+height]
    ]);
    if(i%4===0) detailLine(g,sx-width*.72,sy+height*.10,sx+width*.27,sy-height*.84,'#b6e3e533');
  }
  for(let i=0;i<39;i++) {
    let sx=x-rx+random()*rx*2,sy=y-ry+random()*ry*2;
    const heading=random()<.5?1:-1;
    const pieces=3+Math.floor(random()*5);
    for(let section=0;section<pieces;section++) {
      const dx=heading*(8+random()*35), dy=(random()-.64)*30;
      detailLine(g,sx,sy+2,sx+dx,sy+dy+2,'#25568580',2);
      detailLine(g,sx,sy,sx+dx,sy+dy,section%3===0?'#b9e6eb9a':'#83bfd39a');
      if(section%3===0) {
        detailLine(g,sx,sy,sx+dx*.27,sy-10-random()*14,'#8fcbd68c');
      }
      sx+=dx;
      sy+=dy;
    }
  }
  for(let i=0;i<123;i++) {
    const sx=x-rx+random()*rx*2, sy=y-ry+random()*ry*2;
    const length=4+random()*12;
    detailLine(g,sx,sy,sx+length,sy-length*.52,'#bde5e65e');
  }
  g.restore();
  ellipse(g,'#133b586f',x+4,y+9,110,68);
  for (const [radius,height,color] of [[106,66,'#2e5e79'],[100,62,'#659aae'],[83,52,'#436f89'],[64,39,'#6d9aab'],[58,34,'#345f7d']]) {
    ellipse(g,color,x,y,radius,height);
  }
  for (let n=0;n<12;n++) {
    const angle=n*Math.PI/6;
    detailLine(g,x+Math.cos(angle)*69,y+Math.sin(angle)*43,x+Math.cos(angle)*98,y+Math.sin(angle)*61,'#1d405c');
  }
  g.save();
  g.translate(x,y);
  g.scale(1,.62);
  g.beginPath();
  g.arc(0,0,102,Math.PI*1.02,Math.PI*1.82);
  g.strokeStyle='#c0deea';
  g.lineWidth=2;
  g.stroke();
  g.restore();
}

function drawBeds(g,random) {
  for(const {x,y,w,h} of beds) {
    const l=x-w/2, r=x+w/2, t=y-h/2, b=y+h/2;
    polygon(g,'#293f34',[[l-4,t+7],[l+6,t-3],[r-8,t-3],[r+4,t+5],[r+3,b-1],[r-5,b+5],[l+5,b+5],[l-4,b-2]]);
    polygon(g,'#394537',[[l,t+6],[l+8,t],[r-8,t],[r,t+8],[r,b-6],[r-7,b],[l+7,b],[l,b-7]]);
    for (const edge of [t,b-4]) for(let px=l+7;px<r-5;px+=10) {
      const top=edge+Math.floor(random()*3)-1;
      polygon(g,'#64725c',[[px-2,top+1],[px+2,top-2],[px+7,top-1],[px+9,top+2],[px+6,top+4],[px-2,top+3]]);
      pixel(g,px+1,top-1,5,1,'#899077');
    }
    for(const edge of [l,r-5]) for(let py=t+7;py<b-4;py+=8) {
      ellipse(g,'#566752',edge+2,py,4,4);
      pixel(g,edge,py-2,3,1,'#7d896e');
    }
    for(let n=0;n<47;n++) pixel(g,x-w/2+8+random()*(w-16),y-h/2+6+random()*(h-12),2,1,'#58694b');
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
  drawBackWalls(g,random);
  drawFloor(g,random);
  drawIceCracks(g,random);
  drawGardenFloor(g,random);
  drawBeds(g,random);
  drawMineRails(g,random);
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
