import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {islandPools,herbIslandBeds} from './island-layout.js';
import {runeLocations} from './layout.js';
import {drawKilnTerrace} from './kiln-terrace.js';
import {herbBrookCrossing} from './valley-layout.js';
import {herbHallCanalCrossing} from './herb-hall-layout.js';
import {drawHerbFlight,drawHerbHallCourt,herbRetainingFace,herbStairStone,herbRosette} from './herb-court-art.js';
import {drawStoneChip} from './rock-art.js';
import {drawHerbGarden} from './herb-garden-art.js';
import {drawHerbPavedPaths,gardenLandings} from './herb-paths.js';
import {beveled,diamond,outline} from './inlay-art.js';
import {herbOverflowMouth} from './herb-garden-layout.js';
import {drawMasonryFlight,drawRetainingEdge,drawStairFootShadow,sealStone} from './masonry-art.js';

const limestone={
  shade:'#4e6555',mortar:'#8a8e77',rim:'#eee2b7',
  slabs:['#c9c2a4','#cac8aa','#d2c9ab','#bcbc9f','#ddd0b4'],wall:['#637266','#8a9277','#aca68a']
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

function ledge(ctx,outline,edge,stone,height,seed) {
  polygon(ctx,stone.shade+'57',outline.map(([x,y])=>[x+4,y+height+3]));
  fieldstone(ctx,outline,stone,seed);
  const masonry=stone===slate?sealStone:herbStairStone;
  for(const face of edge) {
    if(stone===slate) drawRetainingEdge(ctx,face,height,masonry,seed+17);
    else for(let i=1;i<face.length;i++) {
      const [a,b]=[face[i-1],face[i]].sort((u,v)=>u[0]-v[0]);
      herbRetainingFace(ctx,a,b,height,seed+i*107);
    }
  }
}

function steps(ctx,x,y,width,rows,stone) {
  const stair={x,top:y,bottom:y+rows*7,topWidth:width,width:width+(rows-1)*3,run:7,painted:true};
  const masonry=stone===slate?sealStone:herbStairStone;
  drawStairFootShadow(ctx,stair,0,masonry);
  if(stone===slate) drawMasonryFlight(ctx,stair,masonry);
  else drawHerbFlight(ctx,stair);
}

function rockRubble(ctx,x,y,rx,ry,colors,seed,count) {
  const random=randomFrom(seed),shell=[];
  const tones=[colors.dark,colors.side,colors.face,colors.top,colors.light];
  for(let i=0;i<14;i++){
    const a=i/14*Math.PI*2,rough=.85+random()*.15;
    shell.push([x+Math.cos(a)*rx*rough,y+Math.sin(a)*ry*rough]);
  }
  polygon(ctx,colors.dark+'63',shell);
  for(let i=0;i<count;i++){
    const a=random()*Math.PI*2,d=Math.sqrt(random()),px=x+Math.cos(a)*rx*d,py=y+Math.sin(a)*ry*d;
    const s=1.3+random()*5;
    drawStoneChip(ctx,px,py,s,(random()-.5)*.7,tones);
    if(i%5===0) pixel(ctx,px-s*.5,py,2,1,colors.growth);
  }
}

function slateWatercourse(ctx,points,wide) {
  const [bank,lip,waist,water,shine]=['#4a4857','#6e6a78','#383f57','#56657d','#a3b1bb'];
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

// The east mouth is seen edge-on. Return the two coping stones into
// the abutment and let the water darken beneath its projecting lip.
function overflowInlet(g) {
  const {x,y}=herbOverflowMouth;
  g.save();
  g.translate(x,y);
  const shade=g.createLinearGradient(0,0,10,0);
  shade.addColorStop(0,'#07171bf5');
  shade.addColorStop(.42,'#072b30a8');
  shade.addColorStop(1,'#07555a00');
  g.fillStyle=shade;
  g.fillRect(0,-4.4,10,9);
  outline(g,[[2,-4],[1,-2],[1,2.5],[2,4.5]],'#071a1c',2.3,false);
  outline(g,[[5,2],[8,2],[12,.1]],'#92ecd0',.7,false);
  for(const s of [-1,1]) {
    const v=s*7;
    const rim=beveled(1,v,5,3.4,1.4);
    polygon(g,'#163832',rim.map(([u,v])=>[u,v+2]));
    polygon(g,'#638573',rim);
    outline(g,rim,'#213934',1.1);
    outline(g,rim.slice(0,3),'#e5dbaf',.8,false);
    polygon(g,'#244641',beveled(1,v,3.5,2.2,1.2));
    diamond(g,1,v,2.3,1.55,'#eac17b');
    diamond(g,1,v,1.12,.78,'#489687');
  }
  g.restore();
}

// A single L-shaped landing joins the court to the pool walk. The
// culvert passes under the short leg, the open stream under the long one.
function springBridge(ctx) {
  const {x,y,w,h}=herbBrookCrossing;
  const {x:u,y:v,w:span}=herbHallCanalCrossing;
  const end=u+span,foot=y+h;
  const plan=[[u,v],[end,v],[end,foot-7],[end-8,foot],[x-7,foot],[x-7,y],[u-5,y],[u,y-4]];
  ledge(ctx,plan,[[plan[4],plan[3],plan[2]]],limestone,6,14351);
  for(const side of [x-5,u+span-7]) {
    const top=side<u?y:v;
    pixel(ctx,side,top,5,foot-top-3,'#465f51');
    pixel(ctx,side+1,top,2,foot-top-3,'#d4bd84');
  }
  for(const [a,b,py] of [[x-5,u,y],[x-5,end-5,foot-4]]) {
    pixel(ctx,a,py,b-a,4,'#3b5f51');
    pixel(ctx,a,py+1,b-a,1,'#e2c284');
    for(let i=a+6;i<b-3;i+=12) diamond(ctx,i,py+1.5,2.6,1.6,'#a1d9ae');
  }
  for(let i=0;i<4;i++) {
    const l=x+i*w/4;
    pixel(ctx,l,y+4,1,h-8,'#727e69');
    pixel(ctx,l+1,y+4,1,h-8,'#e7dbb8');
  }
  herbRosette(ctx,u+span/2,y+h/2-1,16);
  overflowInlet(ctx);
  for(const [a,b] of [[x,y],[x,foot-1],[u-2,y],[end-4,foot-5]]) {
    ellipse(ctx,'#2e493d79',a+1,b+1,6,2.5);
    polygon(ctx,'#355649',beveled(a,b-3,4,5,2));
    polygon(ctx,'#8ea184',beveled(a,b-6,5,3,2));
    outline(ctx,beveled(a,b-6,5,3,2),'#d6c593',.9);
    diamond(ctx,a,b-7,2.6,2.1,'#355e4a');
  }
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

export function drawHerbValley(ctx,land) {
  drawHerbPavedPaths(ctx,land);
  drawKilnTerrace(ctx);
  drawHerbHallCourt(ctx);
  gardenLandings(ctx);
  drawHerbGarden(ctx);
  springBridge(ctx);
}

export function drawHerbRubble(ctx) {
  for(const [x,y,rx,ry] of herbIslandBeds)
    rockRubble(ctx,x,y,rx*.86,ry*.83,wetRock,x+y,23);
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
  slateWatercourse(ctx,seep,6);
  spring(ctx,pond,slate,dryRock,96913);
  for(const [x,y,rx,ry] of [[2690,1179,42,16],[3000,1180,43,16],[2640,1490,35,18],
    [3170,1320,19,34],[2719,1427,24,9],[2987,1309,38,14],[3069,1481,32,19]])
    rockRubble(ctx,x,y,rx,ry,dryRock,x+y,24);
}
