import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

import {cliffBase,cliffFootAt,falls,mapWidth,pavilionAnchor} from './layout.js';

const rockColors=[
  ['#6b8586','#536f73','#405e67'],
  ['#7c9290','#627e81','#4d6b73'],
  ['#879c99','#6d8787','#526f74'],
  ['#728b85','#5a766f','#455f5f']
];

function cliffLedge(g,x,y,width,height,tone,seed) {
  const random=randomFrom(seed);
  const [light,mid,dark]=rockColors[tone];
  const u=x+width;
  const bottom=y+height;
  const crest=[
    [x,y+26],[x+width*.15,y+12],[x+width*.39,y+7],
    [x+width*.60,y],[x+width*.77,y+4],[u,y+14]
  ];
  const foot=[
    [u-11,bottom-17],[u-width*.20,bottom-5],[u-width*.32,bottom],
    [x+width*.45,bottom-3],[x+width*.27,bottom-13],[x+3,bottom-11],[x-7,bottom-26]
  ];
  g.save();
  g.beginPath();
  for(const [a,b] of [...crest,...foot]) g.lineTo(a,b);
  g.closePath();
  g.clip();
  pixel(g,x-8,y,width+9,height,dark);
  polygon(g,mid,[...crest,[u-width*.17,y+51],[u-width*.27,bottom],[x+width*.42,bottom],
    [x+width*.33,bottom-17],[x-7,bottom-22]]);
  polygon(g,light,[...crest,[u-4,y+24],[u-width*.31,y+37],[x+width*.48,y+25],
    [x+width*.22,y+43],[x,y+46]]);
  polygon(g,'#a5b1a138',[...crest,[u-4,y+17],[u-width*.44,y+20],[x+6,y+33]]);
  const beds=5+Math.floor(height/20);
  for(let row=0;row<beds;row++){
    const rowY=y+32+row*((height-36)/(beds-1));
    const r=random()*12-6;
    const seam=[
      [x-8,rowY+9],[x+width*.16,rowY+2],[x+width*.36,rowY+6+r],
      [x+width*.58,rowY+r],[x+width*.77,rowY-1],[u,rowY-10]
    ];
    for(let i=1;i<seam.length;i++){
      const [a,b]=seam[i-1],[c,d]=seam[i];
      detailLine(g,a,b,c,d,row%3?'#263e4b36':'#263f4970',row%3?1:2);
      detailLine(g,a,b-2,c,d-2,'#bac4af44');
    }
  }
  for(let i=0;i<9;i++){
    const a=x+width*(i+random())/9,b=y+12+random()*32;
    const c=a+(random()-.45)*20,d=b+(bottom-b)*(.27+random()*.73);
    polygon(g,i%2?'#263b483d':'#c1ccb333',[[a,b],[a+8,b+13],[a+3,(b+d)*.5],
      [c+3,d-8],[c,d],[c-4,d-13],[a-3,(b+d)*.5]]);
  }
  for(let i=0;i<width*height/92;i++){
    const a=x+random()*width;
    const b=y+random()*height;
    pixel(g,a,b,2+random()*9,1+(random()<.18),i%2?'#ced4bd35':'#263c452e');
  }
  g.restore();
}

function moss(g,x,y,width,depth,seed) {
  const random=randomFrom(seed);
  const shades=['#335951','#486b55','#5d7e5a','#769267','#91a575'];
  for(let layer=0;layer<shades.length;layer++){
    for(let i=0;i<width*.7;i++){
      const a=random()*width,edge=Math.sin(Math.PI*a/width)**.5;
      const b=random()*depth*edge*(1-layer*.13);
      pixel(g,x+a,y+Math.sin(a*.08)*3+b-layer,3+random()*5,2+random()*3,shades[layer]);
    }
  }
  for(let i=0;i<width/4;i++){
    const a=x+random()*width;
    const b=y+depth*.32+random()*depth*.5;
    const length=4+random()*16;
    detailLine(g,a,b,a-1,b+length,'#52725a85');
    if(i%3===0) pixel(g,a-1,b+4,3,2,'#92a371');
  }
}

export function drawNorthernCliffs(g) {
  g.save();
  g.beginPath();
  g.moveTo(0,0);
  g.lineTo(mapWidth,0);
  for(const [x,y] of [...cliffBase].reverse()) g.lineTo(x,y);
  g.closePath();
  g.clip();

  const depth=Math.max(...cliffBase.map(([,y])=>y));
  const wall=g.createLinearGradient(0,0,0,depth);
  wall.addColorStop(0,'#849b98');
  wall.addColorStop(.48,'#657f7e');
  wall.addColorStop(1,'#3f6064');
  pixel(g,0,0,mapWidth,depth+1,wall);
  for(let i=0;i<cliffBase.length-1;i++){
    const [x,y]=cliffBase[i], [u,v]=cliffBase[i+1];
    detailLine(g,x,y-2,u,v-2,'#375761',3);
  }

  const ledges=[
    [-55,-126,262,260,0],[153,-87,288,232,2],[337,-121,272,295,1],
    [570,-148,309,281,0],[792,-87,258,255,2],[963,-118,244,295,0],
    [1140,-66,251,220,1],[1364,-115,239,265,0],[1543,-68,202,217,3],
    [1663,-105,273,282,0],[1841,-64,260,232,2],[2067,-103,276,290,1],
    [2295,-104,265,268,0],[2497,-119,185,296,1],
    [-102,42,243,201,2],[107,98,198,166,0],[250,58,210,216,2],[409,120,205,160,1],
    [583,65,232,191,2],[797,112,171,147,0],[928,54,174,206,1],[1060,104,168,164,2],
    [1206,64,190,221,0],[1323,103,194,178,1],[1423,55,151,206,3],
    [1561,103,116,161,1],[1635,74,171,174,2],[1762,121,182,161,0],
    [1896,74,233,195,2],[2098,103,176,177,1],[2204,59,205,198,0],
    [2370,106,196,163,1],[2500,73,204,206,2]
  ];
  for(let i=0;i<ledges.length;i++) cliffLedge(g,...ledges[i],49371+i*89);

  const seamRandom=randomFrom(47331);
  for(const x of [151,393,682,962,1191,1419,1683,1864,2093,2327,2532]) {
    const foot=cliffFootAt(x);
    const seam=Array.from({length:6},(_,i)=>[x+(seamRandom()-.5)*45,foot*i/5]);
    const ridge=seam.map(([u,y],i)=>[u+(i%2?20:8),y]);
    polygon(g,'#253f4c45',[...seam,...ridge.reverse()]);
    for(let i=1;i<seam.length;i++) {
      const [u,y]=seam[i-1],[v,z]=seam[i];
      detailLine(g,u,y,v,z,'#2a46564c',3);
      detailLine(g,u-2,y,v-2,z,'#a0b2a448');
    }
  }

  const patches=[
    [0,47,78,16],[122,48,79,14],[250,93,101,16],[430,112,119,14],
    [602,70,116,20],[806,122,104,16],[935,62,105,17],[1075,114,69,22],
    [1218,66,117,18],[1377,113,93,16],[1455,70,54,15],[1623,85,43,18],
    [1690,96,86,17],[1787,127,103,17],[1939,91,101,20],[2114,122,111,16],
    [2242,73,102,18],[2380,120,113,18],[2513,93,87,15]
  ];
  for(let i=0;i<patches.length;i++) moss(g,...patches[i],62539+i*79);
  for(let i=2;i<cliffBase.length-1;i+=3){
    const [x,y]=cliffBase[i];
    moss(g,x-15,y-13,24+(i%4)*11,10,43409+i*17);
  }

  for(const {x,top,bottom,width} of falls) {
    const w=width*.62;
    const outlet=Math.min(bottom,cliffFootAt(x)+6);
    const midpoint=top+(outlet-top)*.52;
    polygon(g,'#24485085',[[x-w*.75,top],[x+w*.52,top],[x+w*.45,top+31],
      [x+w*.8,midpoint],[x+w,outlet],[x-w,outlet],[x-w*.69,midpoint],[x-w*.54,top+42]]);
    detailLine(g,x-w*.72,top+37,x-w*.95,outlet,'#98ac9865',2);
    polygon(g,'#2e4a56a0',[[x-w-12,top-5],[x-w-4,top-11],[x-w*.28,top-13],
      [x+w*.7,top-10],[x+w+10,top-6],[x+w+6,top+1],[x+w*.64,top+6],[x-w*.68,top+5]]);
    polygon(g,'#517579',[[x-w-8,top-3],[x-w*.41,top-8],[x+w*.37,top-8],
      [x+w+5,top-3],[x+w*.65,top+1],[x-w*.69,top+3]]);
    detailLine(g,x-w-4,top-2,x+w*.62,top-3,'#99bdb3a8',2);
    detailLine(g,x-w*.28,top-7,x+w*.4,top-6,'#b0c3ac8c');
  }
  g.restore();

  const random=randomFrom(52427);
  for(let i=0;i<cliffBase.length-1;i++) {
    const [x,y]=cliffBase[i],[u,v]=cliffBase[i+1];
    for(let a=x+2;a<u-1;a+=4+random()*10){
      const b=y+(v-y)*(a-x)/(u-x)+random()*3;
      pixel(g,a,b,3+random()*7,2+random()*2,'#425f5d9e');
      if(random()<.6) pixel(g,a,b+2,2+random()*4,1,'#8a9a75');
    }
  }
}

const pavilionScale=.58;

export function drawPavilionFooting(g) {
  g.save();
  g.translate(...pavilionAnchor);
  g.scale(pavilionScale,pavilionScale);
  polygon(g,'#283f4561',[[-115,-18],[-89,-50],[83,-53],[115,-23],[126,2],
    [91,13],[-86,13],[-126,5]]);
  polygon(g,'#526a68',[[-111,-28],[-86,-52],[86,-52],[111,-28],[111,0],
    [87,10],[-87,10],[-111,0]]);
  polygon(g,'#819187',[[-112,-30],[-86,-53],[86,-53],[112,-30],[112,-6],
    [86,4],[-86,4],[-112,-6]]);
  polygon(g,'#a5ad97',[[-107,-31],[-84,-51],[84,-51],[106,-31],[106,-10],
    [84,0],[-84,0],[-107,-10]]);
  polygon(g,'#8f9a87',[[-100,-32],[-80,-49],[79,-49],[99,-32],[99,-14],
    [79,-4],[-79,-4],[-101,-14]]);
  for(let row=0;row<3;row++){
    const y=-38+row*11;
    detailLine(g,-94,y,94,y,'#657c6d');
    for(let x=-81+(row%2)*10;x<95;x+=23){
      detailLine(g,x,y,x-1,y+8,'#718478');
      pixel(g,x+3,y+2,5,1,'#a9b298');
    }
  }
  pixel(g,-43,-7,86,6,'#aab4a3');
  pixel(g,-48,-1,96,5,'#687d70');
  pixel(g,-50,3,100,4,'#b9bba2');
  pixel(g,-53,7,106,4,'#6d8478');
  pixel(g,-55,10,110,2,'#a2ad99');
  g.restore();
}

const roofFaces=[
  ['#466969','#26484f','#668981','#84a093'],
  ['#3a5e64','#27434d','#557983','#6f9291'],
  ['#304d55','#203941','#486970','#5e7b7d']
];

function edgePoint(edge,t) {
  const n=t*(edge.length-1),i=Math.min(Math.floor(n),edge.length-2),f=n-i;
  return [edge[i][0]*(1-f)+edge[i+1][0]*f,edge[i][1]*(1-f)+edge[i+1][1]*f];
}

function roofPoint(top,edge,t,v) {
  const [x0,y0]=edgePoint(top,t),[x1,y1]=edgePoint(edge,t);
  return [x0*(1-v)+x1*v,y0+(y1-y0)*(v*(1.65-.65*v))];
}

function tileRoof(g,top,edge,shade,tileCount) {
  const [base,shadow,light,glint]=roofFaces[shade];
  polygon(g,base,[...top,...[...edge].reverse()]);
  for(let i=0;i<tileCount;i++){
    const t=(i+.25)/tileCount;
    for(let j=0;j<7;j++){
      const v=j/7,u=(j+1)/7;
      const [a,b]=roofPoint(top,edge,t,v),[c,d]=roofPoint(top,edge,t,u);
      detailLine(g,a,b,c,d,shadow,2);
      detailLine(g,a-1,b,c-1,d,i%4===0?glint:light);
      pixel(g,c,d,2,1,shadow);
      if((i+j*3)%13===0) pixel(g,c-1,d-3,1,2,glint);
    }
  }
  for(let j=1;j<edge.length;j++){
    const [x,y]=edge[j-1],[a,b]=edge[j];
    detailLine(g,x,y+2,a,b+2,'#402e2b',4);
    detailLine(g,x,y,a,b,'#789388',2);
  }
  for(let i=0;i<tileCount;i++){
    const [x,y]=edgePoint(edge,(i+.25)/tileCount);
    pixel(g,x-1,y,2,2,'#9eaa8e');
    pixel(g,x-1,y+2,2,2,'#395659');
  }
}

function roof(g,x,y,s,low) {
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  const left=[[-132,39],[-117,54],[-100,57],[-81,59]];
  const middle=[[-81,59],[-41,63],[0,65],[41,63],[81,59]];
  const right=[[81,59],[102,55],[122,50],[132,39]];
  const topLeft=[[-58,6],[-38,14],[-24,9]];
  const topMid=[[-24,9],[0,5],[24,9]];
  const topRight=[[24,9],[37,14],[58,6]];
  polygon(g,'#263b43',[[-133,36],[-119,47],[-102,46],[-64,12],[-62,1],[-43,12],
    [-22,7],[0,3],[22,7],[44,12],[61,1],[65,13],[103,46],[116,47],[133,36],
    [134,45],[120,56],[82,66],[41,70],[-41,70],[-82,66],[-121,57],[-135,44]]);
  tileRoof(g,topLeft,left,0,11);
  tileRoof(g,topRight,right,2,11);
  tileRoof(g,topMid,middle,1,29);
  for(const [ridge,side] of [[[-24,9],-1],[[24,9],1]]){
    const target=[81*side,59];
    detailLine(g,...ridge,...target,'#2a4246',3);
    detailLine(g,ridge[0]-1,ridge[1]-2,target[0]-1,target[1]-2,'#8a9d8f',2);
    pixel(g,target[0]-2,target[1]-2,5,3,'#baa583');
  }
  detailLine(g,-58,6,-24,9,'#a6aa91',2);
  detailLine(g,-24,9,0,5,'#a7b19b',2);
  detailLine(g,0,5,24,9,'#8f9f94',2);
  detailLine(g,24,9,58,6,'#8f9f94',2);
  for(const side of [-1,1]){
    const x=131*side;
    detailLine(g,x-2*side,42,x,38,'#b3a17f',2);
    pixel(g,x-2,35,4,4,'#b6a786');
    pixel(g,x-1,33,2,3,'#d1be94');
    if(low) {
      const tip=111*side;
      pixel(g,tip,57,1,8,'#8c7354');
      pixel(g,tip-1,64,3,3,'#bc9262');
      pixel(g,tip-2,67,5,1,'#685446');
    }
  }
  g.restore();
}

function timberPost(g,x,top,foot,rear=false) {
  const width=rear?8:11;
  pixel(g,x-width/2-1,foot-5,width+3,6,'#4c605c');
  pixel(g,x-width/2-2,foot-8,width+5,4,'#a4a795');
  pixel(g,x-width/2,top,width,foot-top-7,rear?'#513d36':'#723f35');
  pixel(g,x-width/2+1,top+1,width*.28,foot-top-9,rear?'#8b6653':'#b97e5c');
  pixel(g,x+width/2-2,top+1,2,foot-top-8,'#493330');
  pixel(g,x-width/2-1,top+6,width+2,3,'#99785b');
  pixel(g,x-width/2+1,foot-11,width-2,2,'#93684d');
}

function pavilion(g) {
  for(const x of [-87,-43,43,88]) timberPost(g,x,-116,-39,true);
  polygon(g,'#323c3a91',[[-92,-107],[91,-107],[91,-77],[82,-47],[-78,-47],[-92,-52]]);
  pixel(g,-87,-52,174,3,'#574641');
  pixel(g,-87,-54,174,2,'#896a54');
  pixel(g,-87,-67,174,3,'#765c46');
  for(let x=-82;x<87;x+=8){
    pixel(g,x,-64,2,10,'#8a6e55');
    pixel(g,x+2,-62,4,1,'#725d4c');
    pixel(g,x+4,-61,1,5,'#725d4c');
  }
  for(const side of [-1,1]){
    const x=side*79;
    polygon(g,'#593c33',[[x-10,-118],[x+11,-118],[x+11,-111],[x+8,-103],[x-7,-103]]);
    pixel(g,x-13,-119,26,4,'#a27755');
  }

  polygon(g,'#45322d',[[-113,-94],[-87,-111],[87,-111],[111,-95],[86,-81],[-86,-81]]);
  pixel(g,-91,-96,182,8,'#634235');
  pixel(g,-91,-95,182,2,'#aa7958');
  for(let x=-85;x<90;x+=13){
    pixel(g,x,-90,10,4,'#825640');
    pixel(g,x,-89,8,1,'#ba9067');
  }
  for(const x of [-103,-51,51,103]) timberPost(g,x,-92,-13);
  for(const side of [-1,1]){
    const x1=side*103,x2=side*53;
    detailLine(g,x1,-31,x2,-31,'#5e3e36',4);
    detailLine(g,x1,-34,x2,-34,'#b08a65',2);
    detailLine(g,x1,-20,x2,-20,'#67473b',3);
    for(let i=1;i<=6;i++){
      const x=x1+(x2-x1)*i/7;
      pixel(g,x,-30,2,10,'#805d48');
      pixel(g,x+2,-26,4,1,'#a38160');
    }
    const lanternX=side*75;
    pixel(g,lanternX,-88,1,9,'#ad8761');
    ellipse(g,'#bf8050',lanternX,-75,4,5);
    ellipse(g,'#e8b978',lanternX-1,-76,2,4);
    pixel(g,lanternX-2,-70,5,1,'#8a5945');
  }

  roof(g,0,-154,1,true);
  polygon(g,'#5c4136',[[-62,-138],[-54,-144],[53,-144],[62,-138],[59,-128],[-59,-128]]);
  for(let x=-52;x<=51;x+=13){
    pixel(g,x,-146,8,13,'#7c5642');
    pixel(g,x+1,-144,2,9,'#c08d64');
    pixel(g,x+5,-143,2,8,'#3f3532');
  }
  pixel(g,-62,-132,124,2,'#9a7d5e');
  roof(g,0,-173,.64,false);
  polygon(g,'#bea481',[[0,-182],[-2,-178],[-5,-174],[-4,-169],[4,-169],[5,-174],[2,-178]]);
  pixel(g,-1,-181,2,6,'#dbbf91');
  pixel(g,-6,-169,13,2,'#977c5c');
}

let pavilionSprite;
export function drawPavilion(g) {
  if(!pavilionSprite){
    pavilionSprite=canvas(276,186);
    const sprite=pavilionSprite.getContext('2d');
    sprite.translate(138,184);
    pavilion(sprite);
  }
  const [x,y]=pavilionAnchor;
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(pavilionSprite,Math.round(x-138*pavilionScale),Math.round(y-184*pavilionScale),
    Math.round(pavilionSprite.width*pavilionScale),Math.round(pavilionSprite.height*pavilionScale));
  g.restore();
}
