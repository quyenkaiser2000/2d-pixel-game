import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path} from './inlay-art.js';
import {citadelFlights,citadelLandings,citadelPlatform,citadelStairCheek,citadelView,citadelWallFootY,
  citadelWallHeight,courtAxis} from './plaza-layout.js';
import {drawApproach} from './van-kiem-architecture.js';

const stairStone={
  wall:['#42464a','#76776c','#686b62','#b3b19c','#a09f8d','#dfd2b0','#777a70','#979989','#666d66','#c1bda3'],
  finial:['#565951','#a5a38c','#c4bf9d','#d6caa5','#6e5743','#c49b53','#fae2a1'],
  tread:['#bab8a2','#c2bda5','#b1b29e'],riser:['#626a63','#70746a'],nose:'#e4d8b8',
  shadow:'#4e5752',joint:'#8d9182',riserJoint:'#575e55',fleck:'#767d6a50',
  landing:['#b3b39f','#94998b','#8b9080','#656c63','#d9bb79'],groundShadow:'#353e426c'
};
const widthAtTop=citadelFlights[0].topWidth/2;
const paleStone=['#9a9f90','#9da193','#919a8d','#a2a394','#969a8d'];
const darkStone=['#7e8b82','#808e84','#74847c','#869188','#78857d'];
const deckStone=['#a6afa2','#acb3a5','#a9b0a1','#b2b6a5'];

function deck(ctx,points,seed) {
  const random=randomFrom(seed);
  const left=Math.min(...points.map(([x])=>x)),right=Math.max(...points.map(([x])=>x));
  const top=Math.min(...points.map(([,y])=>y)),bottom=Math.max(...points.map(([,y])=>y));
  polygon(ctx,'#788980',points);
  ctx.save();
  path(ctx,points);
  ctx.clip();
  for(let y=top,row=0;y<bottom;y+=14,row++) {
    for(let x=left-17*(row%2);x<right;x+=34) {
      pixel(ctx,x,y,33,13,deckStone[Math.floor(random()*deckStone.length)]);
      pixel(ctx,x+1,y,30,1,'#dfdfc77b');
      pixel(ctx,x+5+random()*13,y+6+random()*5,3+random()*7,1,'#70857955');
    }
  }
  ctx.restore();
}

function wallFace(ctx,a,b,height,stones,seed) {
  const [left,right]=a[0]<b[0]?[a,b]:[b,a];
  const span=right[0]-left[0],random=randomFrom(seed);
  ctx.save();
  ctx.transform(1,(right[1]-left[1])/span,0,1,...left);
  ctx.beginPath();
  ctx.rect(0,0,span,height);
  ctx.clip();
  pixel(ctx,0,0,span,height,'#53635f');
  const block=span<40?15:39;
  for(let y=7,row=0;y<height-4;y+=9,row++) {
    for(let x=-(row%2)*Math.floor(block*.45);x<span;x+=block) {
      const shade=stones[Math.floor(random()*stones.length)];
      pixel(ctx,x,y,block-1,8,shade);
      pixel(ctx,x+1,y,block-3,1,'#e0d7b848');
      pixel(ctx,x+block-2,y+1,1,7,'#40565355');
      pixel(ctx,x+3+random()*(block-10),y+4,3+random()*3,1,'#c3c8ad55');
    }
  }
  pixel(ctx,0,0,span,2,'#c5c7ab');
  pixel(ctx,0,2,span,3,stones[0]);
  pixel(ctx,0,5,span,2,'#435952');
  pixel(ctx,0,height-6,span,2,'#b3b8a4');
  pixel(ctx,0,height-4,span,3,stones[1]);
  pixel(ctx,0,height-1,span,1,'#546660');
  ctx.restore();
}

function buttress(ctx,x,y,foot,half) {
  const width=half+2;
  polygon(ctx,'#6879717a',[[x+half,y],[x+half+6,y+5],[x+width+6,foot],[x+width,foot]]);
  polygon(ctx,'#636e64',[[x-half,y],[x+half,y],[x+width,foot],[x-width,foot]]);
  polygon(ctx,'#aeb3a0',[[x-half+1,y],[x+half-3,y],[x+width-3,foot-4],[x-width+2,foot-4]]);
  outline(ctx,[[x-half+2,y+4],[x-width+3,foot-4]],'#c8cbad',1,false);
  pixel(ctx,x-width,foot-5,width*2,4,'#879489');
  pixel(ctx,x-width,foot-5,width*2,1,'#c7cbb1');
  pixel(ctx,x-half-1,y,2*half+2,3,'#b7baa3');
}

function relief(ctx,x,y,width) {
  const groove=[[x-width/2+3,y],[x+width/2-3,y],[x+width/2,y+3],[x+width/2,y+9],
    [x+width/2-3,y+12],[x-width/2+3,y+12],[x-width/2,y+9],[x-width/2,y+3]];
  polygon(ctx,'#788479',groove);
  outline(ctx,groove,'#aeb39f',1);
  for(let dx=-width/2+9;dx<=width/2-7;dx+=8) {
    outline(ctx,[[x+dx-3,y+6],[x+dx,y+3],[x+dx+3,y+6],[x+dx,y+9]],'#c4b993',.85);
  }
}

const footprintLeft=Math.min(...citadelPlatform.map(([x])=>x));
const footprintBack=Math.min(...citadelPlatform.map(([,y])=>y));
const footprintHalfWidth=courtAxis-footprintLeft,footprintHalfDepth=(citadelWallFootY-footprintBack)/2;
const footprintCenterY=footprintBack+footprintHalfDepth;

function rampartOutline(inset,depthInset,rise) {
  const widthScale=1-inset/footprintHalfWidth,depthScale=1-depthInset/footprintHalfDepth;
  return citadelPlatform.map(([x,y])=>[courtAxis+(x-courtAxis)*widthScale,
    footprintCenterY+(y-footprintCenterY)*depthScale-rise]);
}

// Every course is projected from the same plan as the walkability footprint.
const footing=rampartOutline(1,1,5);
const footBevel=rampartOutline(7,5,9);
const wallBase=rampartOutline(7,5,12);
const wallTop=rampartOutline(21,13,citadelWallHeight-11);
const cornice=rampartOutline(12,8,citadelWallHeight-11);
const corniceTop=rampartOutline(12,8,citadelWallHeight-6);
const terraceDeck=rampartOutline(18,15,citadelWallHeight-4);
const visibleFaces=[4,5,6];
const join=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

function rampartCourse(ctx,upper,lower,materials) {
  for(const [n,i] of visibleFaces.entries()) {
    const j=i+1;
    polygon(ctx,materials[n],[upper[i],upper[j],lower[j],lower[i]]);
  }
}

function rampartMasonry(ctx,i,stones) {
  const random=randomFrom(1660+i),j=i+1;
  const courseCount=5,blockCount=i===5?25:3;
  polygon(ctx,'#4e5b59',[wallTop[i],wallTop[j],wallBase[j],wallBase[i]]);
  for(let row=0;row<courseCount;row++) {
    const top=row/courseCount,bottom=(row+.88)/courseCount;
    const a=join(wallTop[i],wallBase[i],top),b=join(wallTop[j],wallBase[j],top);
    const c=join(wallTop[i],wallBase[i],bottom),d=join(wallTop[j],wallBase[j],bottom);
    const stagger=row%2?.48:0;
    for(let block=0;block<=blockCount;block++) {
      const left=Math.max(0,(block-stagger)/blockCount),right=Math.min(1,(block+.95-stagger)/blockCount);
      if(right<=left) continue;
      const topLeft=join(a,b,left),topRight=join(a,b,right);
      const bottomLeft=join(c,d,left),bottomRight=join(c,d,right);
      polygon(ctx,stones[Math.floor(random()*stones.length)],[topLeft,topRight,bottomRight,bottomLeft]);
      outline(ctx,[topLeft,topRight],'#ded7bd46',.85,false);
      const joint=join(topLeft,bottomLeft,.62),grain=join(joint,join(topRight,bottomRight,.62),.42+random()*.35);
      outline(ctx,[join(joint,grain,.48),grain],'#495e5652',.85,false);
    }
  }
  const shade=ctx.createLinearGradient(0,wallTop[i][1],0,wallBase[i][1]);
  shade.addColorStop(0,'#263d4a8c');
  shade.addColorStop(.38,'#314d540e');
  shade.addColorStop(1,'#18374225');
  polygon(ctx,shade,[wallTop[i],wallTop[j],wallBase[j],wallBase[i]]);
}

function rampartPillar(ctx,x) {
  const top=corniceTop[5][1]-2,foot=citadelWallFootY;
  const head=[[x-8,top-7],[x+8,top-7],[x+12,top-3],[x+9,top+2],[x-9,top+2],[x-12,top-3]];
  const boot=[[x-10,foot-11],[x+10,foot-11],[x+14,foot-8],[x+11,foot-4],[x-11,foot-4],[x-14,foot-8]];
  polygon(ctx,'#43565480',[[x+4,top],[x+19,top+10],[x+21,foot-4],[x+7,foot-2]]);
  polygon(ctx,'#52625c',[...boot.slice(2,6),...boot.slice(2,6).reverse().map(([px,y])=>[px,y+4])]);
  polygon(ctx,'#b9bda8',boot);
  polygon(ctx,'#6b7970',[[x+4,top],[x+9,top],[x+10,foot-8],[x+5,foot-5]]);
  polygon(ctx,'#9fa899',[[x-7,top],[x+4,top],[x+5,foot-5],[x-8,foot-5]]);
  outline(ctx,[[x-7,top+4],[x-8,foot-7]],'#c3c6ad',1.15,false);
  polygon(ctx,'#728178',[...head.slice(2,6),...head.slice(2,6).reverse().map(([px,y])=>[px,y+4])]);
  polygon(ctx,'#c4c8af',head);
  outline(ctx,head.slice(2,6),'#dcd6b6',1.1,false);
}

function lowerRampart(ctx) {
  const edge=citadelPlatform.slice(4);
  const contact=ctx.createLinearGradient(0,citadelWallFootY-5,0,citadelWallFootY+15);
  contact.addColorStop(0,'#253c4491');
  contact.addColorStop(.43,'#32494d60');
  contact.addColorStop(1,'#3a535300');
  polygon(ctx,contact,[...edge,...edge.map(([x,y])=>[x+6,y+14]).reverse()]);

  deck(ctx,terraceDeck,25184);
  rampartCourse(ctx,footing,citadelPlatform,['#4c615e','#63756e','#5b7068']);
  rampartCourse(ctx,footBevel,footing,['#849990','#b1b6a4','#9fae9d']);
  rampartCourse(ctx,wallBase,footBevel,['#5d746e','#75877d','#687d72']);
  rampartMasonry(ctx,4,['#647b77','#718780','#677f79','#6c827a']);
  rampartMasonry(ctx,5,['#88998e','#7f9289','#81948a','#90a096']);
  rampartMasonry(ctx,6,['#758a80','#80968a','#799087','#71867d']);
  rampartCourse(ctx,cornice,wallTop,['#3d5356','#546963','#546d66']);
  rampartCourse(ctx,corniceTop,cornice,['#627d77','#81968b','#7e9587']);
  rampartCourse(ctx,terraceDeck,corniceTop,['#a0b4a5','#c3c9b3','#b1c1ad']);
  outline(ctx,corniceTop.slice(4),'#d5d6b681',1,false);
  outline(ctx,terraceDeck.slice(4),'#73877d',1,false);
  for(const i of visibleFaces) {
    const count=i===5?24:2;
    for(let mark=1;mark<count;mark++) {
      outline(ctx,[join(terraceDeck[i],terraceDeck[i+1],mark/count),
        join(corniceTop[i],corniceTop[i+1],mark/count)],'#75887a',.8,false);
    }
  }
  for(const side of [-1,1]) {
    for(const offset of [172,280,389]) relief(ctx,courtAxis+side*offset,wallTop[5][1]+12,62);
    for(const offset of [119,226,334,430]) rampartPillar(ctx,courtAxis+side*offset);
  }
}

function upperRampart(ctx,side) {
  const x=offset=>courtAxis+side*offset,door=citadelView.doorY,height=44;
  const offsets=[[widthAtTop,door],[224,door],[249,415],[354,415],[383,398],[450,398]];
  const edge=offsets.map(([offset,y])=>[x(offset),y]);
  const shadow=edge.map(([px,y])=>[px+3,y+height+5]);
  polygon(ctx,'#4259515e',[...edge,...shadow.reverse()]);
  deck(ctx,[...edge,[x(450),328],[x(widthAtTop),315]],7500+side);
  for(let i=0;i<edge.length-1;i++) {
    wallFace(ctx,edge[i],edge[i+1],height,i%2?darkStone:paleStone,71830+i);
  }
  for(const [offset,y] of [[109,door],[218,door],[255,415],[349,415],[391,398],[443,398]])
    buttress(ctx,x(offset),y,y+height,5);
  for(const [u,y,w] of [[165,door,72],[301,415,65],[417,398,29]]) relief(ctx,x(u),y+10,w);
}

function balustrade(ctx,a,b,y) {
  pixel(ctx,a,y-13,b-a,12,'#414a4b');
  pixel(ctx,a,y-3,b-a,3,'#aaa996');
  for(let x=a+5;x<b;x+=6) {
    pixel(ctx,x,y-12,2,9,'#b7b5a0');
    pixel(ctx,x+2,y-12,1,9,'#747d75');
  }
  pixel(ctx,a,y-15,b-a,3,'#9da194');
  pixel(ctx,a,y-16,b-a,1,'#d5cbb1');
  for(let x=a;x<=b;x+=(b-a)/4) {
    pixel(ctx,x-2,y-20,5,19,'#bcb9a3');
    pixel(ctx,x+2,y-19,1,18,'#717972');
    ellipse(ctx,'#d8c494',x+.4,y-21,2.9,2);
  }
}

export function drawCitadelGround(ctx) {
  lowerRampart(ctx);
  for(const side of [-1,1]) upperRampart(ctx,side);
  const x=courtAxis,door=citadelView.doorY;
  polygon(ctx,'#aca995',[[x-61,door-4],[x+61,door-4],[x+widthAtTop,door],[x-widthAtTop,door]]);
  drawApproach(ctx,citadelFlights,citadelLandings,citadelStairCheek,stairStone,71831,(g,x,top,bottom,ink,trim)=>{
    const y=(top+bottom)/2;
    const mark=[[x-15,y],[x-8,y-5],[x+8,y-5],[x+15,y],[x+8,y+5],[x-8,y+5]];
    polygon(g,ink,mark);
    outline(g,mark,trim,1.2);
    outline(g,[[x-6,y+2],[x-4,y-2],[x+4,y-2],[x+6,y+2]],trim,1,false);
  });
  const {top,bottom,topWidth}=citadelFlights[0];
  const shine=ctx.createLinearGradient(0,top,0,bottom);
  shine.addColorStop(0,'#ffc98140');
  shine.addColorStop(.55,'#f6b86b20');
  shine.addColorStop(1,'#e6a75400');
  polygon(ctx,shine,[[x-33,top],[x+33,top],[x+topWidth/2-12,bottom],[x-topWidth/2+12,bottom]]);
}

export function drawCitadelRails(ctx) {
  const x=courtAxis;
  for(const [left,right,y] of [[-442,-388,398],[-355,-249,415],[-225,-70,434],
    [70,225,434],[249,355,415],[388,442,398]]) balustrade(ctx,x+left,x+right,y);
}
