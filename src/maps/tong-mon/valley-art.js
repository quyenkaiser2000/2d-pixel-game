import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {islandPools} from './island-layout.js';
import {herbBeds,herbGarden,runeLocations} from './layout.js';
import {herbBrook,herbBrookCrossing} from './valley-layout.js';

const limestone={
  shade:'#475447',mortar:'#807961',rim:'#d7cb9d',
  slabs:['#b3a686','#a99f82','#b7ad8f','#a09a82','#bdb094'],wall:['#666554','#797664','#939078']
};
const slate={
  shade:'#343544',mortar:'#555460',rim:'#9c929b',
  slabs:['#77747e','#6e6d7b','#73717d','#656572','#7f7984'],wall:['#414350','#555563','#6b6875']
};
const wetRock={dark:'#3d463e',side:'#596258',top:'#939b81',face:'#777f69',light:'#afb399',growth:'#708351'};
const dryRock={dark:'#34323e',side:'#454351',top:'#75727e',face:'#605e6d',light:'#908996',growth:'#787561'};

function path(ctx,points) {
  ctx.beginPath();
  for(const [x,y] of points) ctx.lineTo(x,y);
}

function fieldstone(ctx,outline,stone,seed,scale=1) {
  const random=randomFrom(seed),[top,right,bottom,left]=outline.reduce(([t,r,b,l],[x,y])=>
    [Math.min(t,y),Math.max(r,x),Math.max(b,y),Math.min(l,x)],[Infinity,-Infinity,-Infinity,Infinity]);
  ctx.save();
  polygon(ctx,stone.mortar,outline);
  ctx.clip();
  const rowHeight=17*scale;
  for(let row=0,y=top-5;y<bottom;y+=rowHeight,row++) {
    let x=left-35+row%3*12;
    while(x<right){
      const w=(21+random()*22)*scale,h=(16+(random()-.5)*5)*scale;
      const lift=(random()-.5)*3.4;
      const shape=[[x,y+3+lift],[x+3,y+lift],[x+w-4,y+lift+1],[x+w-1,y+lift+4],
        [x+w-1,y+h-3],[x+w-4,y+h-1],[x+3,y+h],[x,y+h-2]];
      polygon(ctx,stone.slabs[Math.floor(random()*stone.slabs.length)],shape);
      pixel(ctx,x+4,y+lift+1,w-9,1,stone.rim+'61');
      pixel(ctx,x+w-3,y+lift+4,1,h-7,stone.shade+'37');
      if(random()<.27){
        const px=x+7+random()*(w-14),py=y+5+random()*6;
        detailLine(ctx,px,py,px+4,py+2,stone.shade+'48');
        pixel(ctx,px+1,py+3,3,1,stone.rim+'42');
      }
      x+=w;
    }
  }
  ctx.restore();
}

function retainingWall(ctx,edge,stone,height,seed) {
  const random=randomFrom(seed);
  for(let k=1;k<edge.length;k++) {
    const [ax,ay]=edge[k-1],[bx,by]=edge[k],length=Math.hypot(bx-ax,by-ay);
    const count=Math.ceil(length/18);
    polygon(ctx,stone.shade,[[ax,ay],[bx,by],[bx,by+height+3],[ax,ay+height+3]]);
    for(let row=0;row<2;row++){
      const y0=2+row*(height*.48),y1=(row+1)*height/2;
      for(let i=0;i<count;i++){
        const a=(i+row*.44)/count,b=Math.min(1,(i+.94+row*.44)/count);
        const x=ax+(bx-ax)*a,y=ay+(by-ay)*a,xx=ax+(bx-ax)*b,yy=ay+(by-ay)*b;
        polygon(ctx,stone.wall[Math.floor(random()*3)],[[x,y+y0],[xx,yy+y0],
          [xx,yy+y1],[x,y+y1]]);
        if(row===0) detailLine(ctx,x,y+2,xx,yy+2,stone.rim+'83');
        if(random()<.21) pixel(ctx,(x+xx)/2,y+y1-2,4,2,stone===slate?'#77745e8b':'#758449af');
      }
    }
    detailLine(ctx,ax,ay,bx,by,stone.rim);
  }
}

function ledge(ctx,outline,edge,stone,height,seed) {
  polygon(ctx,stone.shade+'57',outline.map(([x,y])=>[x+4,y+height+3]));
  fieldstone(ctx,outline,stone,seed);
  for(const face of edge) retainingWall(ctx,face,stone,height,seed+17);
}

function steps(ctx,x,y,width,rows,stone) {
  for(let row=0;row<rows;row++){
    const left=x-width/2-row*1.5,py=y+row*7,span=width+row*3;
    pixel(ctx,left-1,py+1,span+2,8,stone.shade);
    pixel(ctx,left,py,span,7,stone.slabs[row%stone.slabs.length]);
    pixel(ctx,left,py+5,span,2,stone.wall[1]);
    pixel(ctx,left,py+5,span,1,stone.rim);
    for(let joint=left+11+(row%2)*11;joint<left+span-6;joint+=25)
      pixel(ctx,joint,py+1,1,4,stone.mortar);
  }
}

function strata(ctx,rock,colors) {
  const {x,y,rx,ry,height,seed}=rock;
  const random=randomFrom(seed),lean=(random()-.55)*rx*.34;
  const shoulderL=y-height*(.45+random()*.18),scrapL=y-height*(.65+random()*.21);
  const shoulderR=y-height*(.26+random()*.22),scrapR=y-height*(.54+random()*.23);
  const peakX=rx*(-.39+random()*.40)+lean,peakY=y-height;
  const crownX=peakX+rx*(.23+random()*.22),crownY=peakY+height*(.02+random()*.14);
  const shell=[[-rx,y-5],[-rx*.82,shoulderL],[-rx*.61+lean,scrapL],[peakX,peakY],
    [crownX,crownY],[rx*.33,y-height*.76],[rx*.67,scrapR],
    [rx*.91,shoulderR],[rx,y-6],[rx*.77,y+ry*.72],[rx*.31,y+ry],[-rx*.57,y+ry*.83]];
  ellipse(ctx,colors.dark+'6b',x+rx*.18,y+ry*.25,rx*1.10,ry*1.12);
  const shape=(color,pts)=>polygon(ctx,color,pts.map(([r,v])=>[x+r,v]));
  shape(colors.dark,shell);
  ctx.save();
  ctx.clip();
  shape(colors.face,[[-rx,y],[-rx*.82,shoulderL],[-rx*.61+lean,scrapL],[peakX,peakY],
    [crownX,crownY],[rx*.37,y-height*.60],[rx*.14,y-height*.34],[rx*.27,y-height*.24],
    [rx*.10,y+ry],[-rx*.65,y+ry]]);
  shape(colors.top,[[-rx*.80,shoulderL],[-rx*.61+lean,scrapL],[peakX,peakY],
    [crownX,crownY],[rx*.20,y-height*.77],[-rx*.16,y-height*.74],[-rx*.42,y-height*.55],[-rx*.65,y-height*.52]]);
  shape(colors.side,[[rx*.27,y-height*.79],[rx*.67,scrapR],[rx*.91,shoulderR],
    [rx*.71,y-height*.28],[rx*.83,y-6],[rx*.55,y+ry],[rx*.13,y+ry],[rx*.27,y-height*.24],[rx*.14,y-height*.34],[rx*.37,y-height*.60]]);
  shape(colors.side,[[-rx*.60,y-height*.57],[-rx*.41,y-height*.35],[-rx*.45,y-height*.25],
    [-rx*.34,y-height*.10],[-rx*.43,y+ry*.8],[-rx*.68,y+ry*.8],[-rx*.61,y-height*.15],[-rx*.72,y-height*.30]]);
  for(let i=0;i<5;i++){
    const sy=y-height*(.83-i*.145)+(random()-.5)*3,slope=1+random()*5;
    const left=-rx*(.76+random()*.18),middle=rx*(-.23+random()*.15),end=rx*(.44+random()*.45);
    shape(colors.light+'53',[[left,sy+2],[middle,sy-3],[end,sy+slope],[middle,sy-1],[left,sy+4]]);
    shape(colors.dark+'56',[[left,sy+4],[middle,sy-1],[end,sy+slope+2],[middle,sy+3],[left,sy+6]]);
  }
  for(let i=0;i<9;i++){
    const sx=x+(i-4)*rx*.21+(random()-.5)*3,sy=y-height*(.49+random()*.41),
      dx=(random()-.42)*rx*.16,dy=height*(.16+random()*.17);
    detailLine(ctx,sx,sy,sx+dx,sy+dy,colors.dark+'87');
    detailLine(ctx,sx+dx,sy+dy,sx+dx+2,sy+dy+height*.21,colors.dark+'69');
    detailLine(ctx,sx-1,sy+1,sx+dx-1,sy+dy,colors.light+'73');
  }
  for(let i=0;i<rx*1.4;i++){
    const px=x+(random()-.5)*rx*2,py=y-height+random()*(height+ry);
    const shade=[colors.dark+'3e',colors.light+'41',colors.growth+'8f',colors.top+'49'][i%4];
    pixel(ctx,px,py,2+random()*5,1+random()*.5,shade);
  }
  ctx.restore();
}

export function valleyRockSprite(rock,dry) {
  const {rx,ry,height}=rock;
  const w=Math.ceil(rx*2.7),h=Math.ceil(height+ry*1.6+7), anchor=Math.ceil(ry*1.6+3);
  const image=canvas(w,h),ctx=image.getContext('2d');
  strata(ctx,{...rock,x:w/2,y:h-anchor},dry?dryRock:wetRock);
  return {type:'valley-rock',x:rock.x,y:rock.y,w,h,anchor,image};
}

function rockRubble(ctx,x,y,rx,ry,colors,seed,count) {
  const random=randomFrom(seed),shell=[];
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2,rough=.85+random()*.15;
    shell.push([x+Math.cos(a)*rx*rough,y+Math.sin(a)*ry*rough]);
  }
  polygon(ctx,colors.dark+'63',shell);
  for(let i=0;i<count;i++){
    const a=random()*Math.PI*2,d=Math.sqrt(random()),px=x+Math.cos(a)*rx*d,py=y+Math.sin(a)*ry*d;
    const s=1.3+random()*5;
    polygon(ctx,colors.dark,[[px-s,py],[px-s*.47,py-s*.68],[px+s*.45,py-s*.56],[px+s,py],[px+s*.72,py+2],[px-s*.55,py+2]]);
    pixel(ctx,px-s*.36,py-s*.49,s*.8,1,colors.top);
    if(i%5===0) pixel(ctx,px-s*.5,py,2,1,colors.growth);
  }
}

function watercourse(ctx,points,wide,material='brook') {
  const [bank,lip,waist,water,shine]={
    formal:['#5f6559','#b4a782','#527d70','#4e9a88','#89ba9e'],
    brook:['#5b6c57','#8a9a76','#356e64','#4c9080','#83b5a5'],
    slate:['#4a4857','#6e6a78','#383f57','#56657d','#a3b1bb']
  }[material];
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const [thickness,color] of [[wide+7,bank],[wide+5,lip],[wide+1,waist],[wide-2,water]]){
    path(ctx,points);ctx.lineWidth=thickness;ctx.strokeStyle=color;ctx.stroke();
  }
  ctx.restore();
  const random=randomFrom(points[0][0]*7+points[0][1]*17);
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[b,c]=points[i],d=Math.hypot(b-x,c-y);
    for(let t=0;t<d;t+=7+random()*7){
      const u=t/d;
      pixel(ctx,x+(b-x)*u+(random()-.5)*wide*.6,y+(c-y)*u,2+random()*5,1,shine+'a8');
    }
  }
}

function culvert(ctx,x,y,span) {
  pixel(ctx,x-span/2-3,y-3,span+6,9,'#576457');
  pixel(ctx,x-span/2-2,y-4,span+4,3,'#c3b792');
  pixel(ctx,x-span/2,y-1,span,5,'#365e55');
  pixel(ctx,x-span/2+2,y+4,span-4,2,'#86b4a1');
  for(let p=x-span/2+3;p<x+span/2;p+=3) pixel(ctx,p,y,1,4,'#818a68');
}

function spring(ctx,pond,stone,colors,seed) {
  const {x,y,rx,ry}=pond,random=randomFrom(seed);
  const outline=Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12,loose=(random()-.5)*4;
    return [x+Math.cos(a)*(rx+loose+3),y+Math.sin(a)*(ry+loose+3)];
  });
  polygon(ctx,stone.shade+'79',outline.map(([px,py])=>[px+3,py+3]));
  polygon(ctx,colors.top,outline);
  const depth=ctx.createRadialGradient(x,y+7,3,x,y,rx);
  const dry=stone===slate;
  for(const [at,tone] of [[0,dry?'#333753':'#25595b'],[.69,dry?'#414868':'#316c67'],[1,dry?'#777b90':'#73a798']])
    depth.addColorStop(at,tone);
  ellipse(ctx,'#414b52',x,y,rx+1,ry+1);
  ellipse(ctx,depth,x,y,rx-2,ry-2);
  for(let i=0;i<86;i++){
    const a=random()*Math.PI*2,r=random()*.87,px=x+Math.cos(a)*rx*r,py=y+Math.sin(a)*ry*r;
    pixel(ctx,px,py,1+random()*5,1,dry?'#9297a65a':'#a5c9ab55');
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,px=x+Math.cos(a)*(rx-1),py=y+Math.sin(a)*(ry-1),r=2+random()*4;
    polygon(ctx,colors.side,[[px-r-1,py],[px-r*.50,py-r*.81],[px+r*.57,py-r*.70],[px+r+1,py+1],
      [px+r*.72,py+3],[px-r*.53,py+2]]);
    pixel(ctx,px-r*.42,py-r*.57,r*.90,1,colors.light);
    if(!dry && i%3===1){
      detailLine(ctx,px,py,px-2,py-8,'#5c7748');
      detailLine(ctx,px,py,px+2,py-6,'#839b59');
      pixel(ctx,px-3,py-9,2,2,'#aeb578');
    }
  }
}

function crops(ctx,{x,y,w,h,kind}) {
  const left=x-w/2,right=x+w/2,top=y-h/2,bottom=y+h/2;
  const palette=[['#596044','#6f6945','#435c37','#6e8e4c','#acc367'],
    ['#4d6656','#647367','#455f51','#659280','#a6c3a8'],
    ['#715747','#886555','#623d40','#9e6158','#d8a588']][kind];
  const {rim,wall}=limestone,random=randomFrom(x*17+y*31);
  polygon(ctx,'#514b3f73',[[left-5,top+4],[right+6,top+4],[right+8,bottom+7],[left-6,bottom+7]]);
  polygon(ctx,wall[1],[[left-4,top+3],[left+1,top-3],[right-2,top-3],[right+4,top+2],
    [right+4,bottom+4],[left-4,bottom+4]]);
  pixel(ctx,left+3,top,w-6,h,palette[0]);
  pixel(ctx,left+1,top-2,w-2,2,rim);
  pixel(ctx,left-3,top+5,2,h-7,rim+'91');
  for(let row=top+9;row<bottom-3;row+=10){
    pixel(ctx,left+3,row-3,w-6,5,palette[1]);
    for(let place=left+8;place<right-4;place+=7+random()*3){
      if(random()<.08) continue;
      const px=place+(random()-.5)*3,py=row+(random()-.5)*3,spread=2+random()*2;
      pixel(ctx,px-2,py+2,5,1,palette[2]);
      for(const side of [-1,1]){
        detailLine(ctx,px,py+1,px+side*spread,py-spread,palette[2]);
        pixel(ctx,px+side*spread-1,py-spread,3,2,palette[3]);
        if(random()<.65) pixel(ctx,px+side*spread-1,py-spread,2,1,palette[4]);
      }
      pixel(ctx,px,py-5,1,4,palette[3]);
      if(kind===2 || random()<.29) pixel(ctx,px-1,py-6,3,2,palette[4]);
    }
  }
  retainingWall(ctx,[[left-4,bottom],[right+4,bottom]],limestone,6,x+y);
}

function jar(ctx,x,y,variant) {
  const clay=variant?['#56493e','#9a7557','#c29a70']:['#4e6958','#718979','#a3ac83'];
  ellipse(ctx,'#393d3755',x+2,y,7,2.7);
  polygon(ctx,clay[0],[[x-5,y],[x-7,y-4],[x-5,y-10],[x-3,y-12],[x+3,y-12],
    [x+6,y-8],[x+7,y-4],[x+4,y+1]]);
  polygon(ctx,clay[1],[[x-5,y-3],[x-5,y-8],[x-3,y-10],[x+3,y-9],[x+5,y-5],
    [x+3,y],[x-3,y]]);
  ellipse(ctx,clay[2],x,y-11,4,2);
  ellipse(ctx,clay[0],x,y-11,2.5,1);
  pixel(ctx,x-4,y-6,2,4,clay[2]);
}

export function herbKilnSprite({x,y}) {
  const w=52,h=55,anchor=6,image=canvas(w,h),ctx=image.getContext('2d');
  ctx.translate(25,h-anchor);
  ellipse(ctx,'#343d354c',3,1,20,5);
  polygon(ctx,'#555748',[[-17,-5],[-11,-11],[9,-11],[17,-5],[16,2],[-15,2]]);
  polygon(ctx,'#9c9679',[[-17,-5],[-11,-11],[9,-11],[16,-5],[13,-3],[-15,-3]]);
  pixel(ctx,-14,-4,27,1,'#c3b695');
  polygon(ctx,'#5c5041',[[-12,-6],[-13,-17],[-10,-29],[6,-29],[11,-17],[11,-6]]);
  polygon(ctx,'#8c785a',[[-11,-6],[-11,-16],[-7,-27],[2,-25],[6,-17],[6,-6]]);
  polygon(ctx,'#42443a',[[-7,-6],[-7,-15],[-4,-21],[1,-21],[4,-16],[4,-6]]);
  polygon(ctx,'#654d3a',[[-5,-7],[-5,-14],[-2,-18],[1,-16],[2,-13],[2,-7]]);
  pixel(ctx,-4,-9,6,2,'#b26f43');
  pixel(ctx,-2,-11,3,3,'#eeb773');
  pixel(ctx,-10,-14,2,1,'#b5a481');
  pixel(ctx,4,-15,4,1,'#9c8c6d');
  polygon(ctx,'#5b5546',[[0,-22],[2,-32],[1,-40],[11,-40],[11,-22],[9,-18]]);
  pixel(ctx,3,-38,3,15,'#9b8c73');
  pixel(ctx,7,-34,3,3,'#747058');
  pixel(ctx,1,-41,12,3,'#776a55');
  pixel(ctx,2,-42,10,1,'#a89779');
  ellipse(ctx,'#4e5a4a',-5,-26,10,5);
  polygon(ctx,'#718879',[[-14,-27],[-11,-24],[-9,-19],[-1,-19],[3,-24],[4,-27]]);
  pixel(ctx,-11,-24,2,3,'#b0b89a');
  ellipse(ctx,'#a6ae8a',-5,-27,9,3.5);
  ellipse(ctx,'#485349',-5,-28,6,2);
  jar(ctx,15,-6,false);
  jar(ctx,18,0,true);
  return {type:'valley-rock',x,y,w,h,anchor,image};
}

export function drawHerbValley(ctx) {
  const pond=islandPools.find(({theme})=>theme==='herb');
  watercourse(ctx,herbBrook,13);
  spring(ctx,pond,limestone,wetRock,4441);
  for(const [x,y] of [[539,1422],[544,1442],[518,1524]]){
    for(let k=-2;k<=2;k++) pixel(ctx,x+k*2,y+k%2,2+k%2,1,'#a8d0b5bc');
  }
  // A narrow forebay and control sill lead through the herb hall's service apron.
  ledge(ctx,[[532,1441],[556,1429],[623,1427],[665,1434],[689,1452],[702,1496],
    [683,1525],[651,1536],[577,1541],[545,1531],[532,1515]],
  [[[544,1531],[577,1541],[584,1541]],[[636,1537],[652,1536],[683,1525]]],limestone,11,9131);
  const foundation=[[521,1447],[699,1447],[705,1454],[701,1465],[519,1465],[515,1454]];
  fieldstone(ctx,foundation,limestone,610,.75);
  retainingWall(ctx,[[519,1464],[701,1464]],limestone,5,611);
  steps(ctx,610,1535,52,3,limestone);
  const supply=[[543,1420],[570,1440],[665,1440],[690,1447],[716,1463]];
  watercourse(ctx,supply,7,'formal');
  for(const [x,y] of [[541,1422],[569,1440],[690,1448]]) culvert(ctx,x,y,12);
  for(const [x,y] of [[553,1467],[560,1472],[567,1470],[657,1478],[664,1471],[671,1476]]) jar(ctx,x,y,x%2);
  // The crossing spans the brook from bank to bank on one level.
  const {x,y,w:span,h}=herbBrookCrossing;
  const crossing=[[x,y],[x+span,y],[x+span,y+h],[x,y+h]];
  fieldstone(ctx,crossing,limestone,1481,.65);
  detailLine(ctx,x,y,x+span,y,limestone.rim);
  retainingWall(ctx,[[x,y+h],[x+span,y+h]],limestone,4,1483);

  const {x:gx,w,axis}=herbGarden;
  const west=gx+8,east=gx+w-8;
  const decks=[[1454,1549,6],[1550,1641,0],[1642,1733,-6]];
  for(const [top,bottom,shift] of decks){
    const l=gx+shift,r=gx+w-shift;
    const outline=[[l+14,top],[r-16,top],[r,top+17],[r,bottom-9],[r-13,bottom+2],
      [l+13,bottom+2],[l,bottom-8],[l,top+16]];
    ledge(ctx,outline,[[[l,bottom-8],[l+13,bottom+2],[axis-29,bottom+2]],
      [[axis+29,bottom+2],[r-13,bottom+2],[r,bottom-9]]],limestone,12,top);
    const aisle=[[axis-24,top],[axis+24,top],[axis+26,bottom+3],[axis-26,bottom+3]];
    fieldstone(ctx,aisle,{...limestone,slabs:['#c0b28f','#c6b89b','#b6aa92','#d0c19e']},top+5,.83);
    detailLine(ctx,axis-24,top+4,axis-26,bottom,'#9d9275');
    detailLine(ctx,axis+23,top+4,axis+25,bottom,'#d9c79d');
  }
  watercourse(ctx,[[west,1462],[west,1744]],6,'formal');
  watercourse(ctx,[[west,1463],[east,1463],[east,1744]],6,'formal');
  for(const bed of herbBeds){
    const bank=bed.x<axis?west:east;
    watercourse(ctx,[[bank,bed.y-2],[bed.x+Math.sign(bank-axis)*(bed.w/2-2),bed.y-2]],5,'formal');
    crops(ctx,bed);
  }
  for(const [,bottom] of decks){
    steps(ctx,axis,bottom-1,48,2,limestone);
    for(const channel of [west,east]) culvert(ctx,channel,bottom+1,14);
  }
  for(const x of [704,1077]) jar(ctx,x,1523,x%2);
  for(const [x,y,rx,ry] of [[399,1400,43,15],[630,1660,34,13],[1119,1530,17,35],[985,1775,37,11]])
    rockRubble(ctx,x,y,rx,ry,wetRock,x+y,23);
}

function inlay(ctx,x,y,rx,ry) {
  const corners=[[-.58,-1],[.58,-1],[1,-.52],[1,.52],[.58,1],[-.58,1],[-1,.52],[-1,-.52]];
  for(const scale of [1,.74,.43]){
    const pts=corners.map(([dx,dy])=>[x+dx*rx*scale,y+dy*ry*scale]);
    pts.forEach(([a,b],i)=>{
      const [c,d]=pts[(i+1)%pts.length],fragment=.69+(i%4)*.10;
      detailLine(ctx,a,b+1,a+(c-a)*fragment,b+(d-b)*fragment+1,'#4f464f');
      detailLine(ctx,a,b,a+(c-a)*fragment,b+(d-b)*fragment,'#aca08e');
    });
  }
  for(const [a,b] of [[x-rx-4,y],[x+rx+4,y],[x,y-ry-5],[x,y+ry+4]]){
    polygon(ctx,'#494552',[[a-6,b],[a,b-4],[a+7,b],[a,b+4]]);
    polygon(ctx,'#a99d85',[[a-5,b],[a,b-3],[a+4,b],[a,b+2]]);
  }
}

function wornSeams(ctx,outline) {
  const random=randomFrom(7382);
  ctx.save();
  path(ctx,outline);ctx.closePath();ctx.clip();
  for(let i=0;i<115;i++){
    const x=2660+random()*370,y=1250+random()*217,w=3+random()*9;
    if(i%6===0){
      detailLine(ctx,x,y,x+w,y+2,'#454550bb');
      detailLine(ctx,x+w,y+2,x+w+2,y+6,'#414252');
    } else pixel(ctx,x,y,w,1,i%3===0?'#aaa7a649':'#42434e44');
  }
  ctx.restore();
}

export function drawSealValley(ctx) {
  const sanctuary=[[2730,1230],[2771,1213],[2925,1213],[2964,1234],[2984,1264],[3004,1306],
    [2983,1332],[2970,1380],[2952,1428],[2909,1450],[2801,1450],[2751,1437],
    [2721,1408],[2699,1354],[2690,1316],[2710,1272]];
  const approach=[[2799,1184],[2886,1189],[2905,1224],[2924,1266],[2768,1266],[2780,1220]];
  const rightCleft=[[2989,1197],[3051,1211],[3074,1264],[3053,1298],[3071,1317],
    [3064,1345],[3031,1331],[3006,1361],[2983,1347],[2996,1318],[2981,1270]];
  const leftCleft=[[2661,1193],[2686,1184],[2738,1204],[2734,1258],[2718,1284],[2722,1324],
    [2706,1377],[2700,1424],[2691,1441],[2630,1452],[2615,1421],[2634,1375],
    [2617,1342],[2624,1305],[2609,1278],[2637,1247]];
  for(const shape of [leftCleft,rightCleft]){
    polygon(ctx,'#383b4b77',shape.map(([x,y])=>[x+6,y+9]));
    polygon(ctx,'#525360',shape);
  }
  fieldstone(ctx,approach,slate,818,.86);
  ledge(ctx,sanctuary,[[[2699,1354],[2721,1408],[2751,1437],[2801,1450],[2814,1450]],
    [[2876,1450],[2909,1450],[2952,1428],[2970,1380],[2983,1332]]],slate,12,4921);
  wornSeams(ctx,sanctuary);
  steps(ctx,2845,1236,68,4,slate);
  steps(ctx,2845,1447,60,3,slate);
  const center=[[2807,1270],[2883,1270],[2905,1300],[2896,1378],[2881,1409],[2810,1409],
    [2792,1382],[2784,1308]];
  fieldstone(ctx,center,{...slate,slabs:['#838089','#777582','#837d88','#747180']},517,.92);
  for(const [x,y] of [[2808,1300],[2883,1300],[2800,1377],[2893,1377]]){
    detailLine(ctx,x,y,x+(x<2845?5:-5),y+26,'#aca08d8d');
    detailLine(ctx,x+1,y+2,x+(x<2845?6:-4),y+22,'#4c4a5a');
  }
  inlay(ctx,2845,1354,61,49);
  for(const [x,y] of runeLocations){
    ellipse(ctx,'#41434f',x+1,y+3,24,9);
    ellipse(ctx,'#a39a9d',x,y,21,7);
    ellipse(ctx,'#64616e',x,y,19,5);
    pixel(ctx,x-13,y-3,20,1,'#c5b6ab');
  }
  const pond=islandPools.find(({theme})=>theme==='seal');
  const seep=[[2941,1482],[2951,1505],[2960,1517]];
  watercourse(ctx,seep,6,'slate');
  spring(ctx,pond,slate,dryRock,96913);
  for(const [x,y,rx,ry] of [[2690,1179,42,16],[3000,1180,43,16],[2640,1490,35,18],
    [3170,1320,19,34],[2719,1427,24,9],[2987,1309,38,14],[3069,1481,32,19]])
    rockRubble(ctx,x,y,rx,ry,dryRock,x+y,24);
}
