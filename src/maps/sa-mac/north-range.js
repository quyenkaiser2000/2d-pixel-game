import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {mapWidth,monument,northEdgeAt,northRangeDepth} from './layout.js';

const stone={
  shadow:'#6e7069', shade:'#82867e', mid:'#9e9f91',
  light:'#b8b8a5', pale:'#cccbba'
};

function stoneGrain(x,y) {
  const chips=((Math.imul(x+23,5711)^Math.imul(y+89,1789)^Math.imul(x*y,43))>>>4)&15;
  const vein=(x+Math.round(2*Math.sin(y*.06)+y*.05))%19;
  const bed=(y+Math.round(3*Math.sin(x*.029)+5*Math.cos(x*.012)))%51;
  return (chips-7)*1.05+(vein<2?-6:vein>16?3:0)+(bed<2?-7:bed>47?6:0);
}

function cliffFaces(ctx) {
  const height=northRangeDepth+1, rock=canvas(mapWidth,height),g=rock.getContext('2d');
  const image=g.createImageData(mapWidth,height);
  const edges=Float32Array.from({length:mapWidth},(_,x)=>northEdgeAt(x));
  const minerals=Float32Array.from({length:mapWidth},(_,x)=>clamp((430-Math.abs(x-monument.x))/232,0,1));
  const random=randomFrom(86937),planes=new Float32Array(mapWidth);
  for(let x=0;x<mapWidth;){
    const span=16+Math.floor(random()*79),light=(random()-.5)*38;
    for(let u=0;u<span && x+u<mapWidth;u++){
      planes[x+u]=light+(u<3?-36:u<8?-17:u>span-5?13:0)+Math.cos(u/span*Math.PI)*11;
    }
    x+=span;
  }
  for(let y=0;y<height;y++){
    for(let x=0;x<mapWidth;x++){
      if(y>edges[x]) continue;
      const i=(y*mapWidth+x)*4;
      const seam=x+Math.round(5*Math.sin(y*.032+x*.008)+y*.028);
      const face=planes[clamp(seam,0,mapWidth-1)];
      const bed=(y+Math.round(8*Math.sin(x*.017)+7*Math.cos(x*.008)))%47;
      const stratum=bed<2?-19:bed>43?13:0;
      // The sides of the carving recede inside the same continuous cliff face.
      const offset=x-monument.x;
      const shoulder=Math.abs(offset+(offset<0?1:-1)*Math.sin(y*.019)*14);
      const cleft=Math.abs(shoulder-(146+(y-46)*.15+Math.sin(y*.041)*11));
      const recess=clamp((35-cleft)/35,0,1)*(18+6*Math.sin(y*.043));
      const value=face+stratum+stoneGrain(x,y)-recess;
      const depth=clamp((y-54)/370,0,1),toe=clamp(1-(edges[x]-y)/24,0,1);
      const cool=clamp(minerals[x]+Math.sin(y*.018+x*.035)*.13,0,1);
      const worn=11*Math.sin(x*.019+y*.028)*Math.sin(y*.012);
      image.data[i]=168-40*cool+value+worn-15*depth-24*toe;
      image.data[i+1]=92+28*cool+value*.72+worn-11*depth-19*toe;
      image.data[i+2]=61+49*cool+value*.56+worn-9*depth-14*toe;
      image.data[i+3]=255;
    }
  }
  g.putImageData(image,0,0);
  ctx.drawImage(rock,0,0);
}

function weathering(ctx,random) {
  for(let i=0;i<1500;i++){
    const x=random()*mapWidth,y=15+random()*(northEdgeAt(x)-34);
    const near=Math.abs(x-monument.x)<315;
    const color=near?['#c9c4a55c','#4a504977','#ded2a953','#535f5362']:
      ['#e1aa7755','#80483972','#edc28c55','#673d335c'];
    pixel(ctx,x,y,2+random()*12,1+random()*2,color[i%4]);
    if(i%17===0 && y+24<northEdgeAt(x)){
      detailLine(ctx,x,y,x-4,y+11,color[1],2);
      detailLine(ctx,x-4,y+11,x-2,y+23,color[1]);
      detailLine(ctx,x+1,y+2,x-2,y+8,color[2]);
    }
  }
  for(let x=0;x<mapWidth;x+=6+random()*5){
    const y=northEdgeAt(x);
    pixel(ctx,x,y+1,7,3+random()*5,'#6e523e6a');
    if(random()<.5) pixel(ctx,x-3,y+7+random()*9,3+random()*6,1+random()*3,'#ae8055a9');
  }
}

function fractures(ctx) {
  const x=monument.x;
  const seams=[
    [[-299,5],[-281,63],[-289,125],[-266,185],[-273,254],[-246,320],[-257,370],[-237,429]],
    [[-215,14],[-222,75],[-211,129],[-220,181],[-201,207],[-210,268],[-197,317],[-206,353],[-194,406],[-183,448]],
    [[-134,24],[-143,69],[-131,119],[-147,159],[-135,206],[-150,260],[-142,297],[-156,332],[-155,366]],
    [[126,7],[142,63],[137,106],[148,141],[142,189],[152,236],[144,287],[167,332],[160,376],[176,407]],
    [[226,22],[208,85],[218,135],[204,181],[211,211],[194,274],[209,316],[196,356],[215,402],[207,429]],
    [[311,11],[281,84],[293,141],[278,221],[292,284],[267,333],[277,384],[263,446]]
  ];
  for(const seam of seams) for(let i=1;i<seam.length;i++){
    const [u,y]=seam[i-1],[v,z]=seam[i];
    detailLine(ctx,x+u,y,x+v,z,'#544d463a',4);
    detailLine(ctx,x+u+3,y,x+v+3,z,'#c4b39144');
    if(i%3===1) {
      const a=x+v+(u<0?-26:26);
      detailLine(ctx,x+v,z-5,a,z+6,'#5f50484c');
    }
  }
}

function statue(ctx,random) {
  const width=448,height=468,carving=canvas(width,height),g=carving.getContext('2d');
  const x=width/2;
  const poly=(color,points)=>polygon(g,color,points.map(([u,v])=>[x+u,v]));
  const px=(u,y,w,h,color)=>pixel(g,x+u,y,w,h,color);
  const line=(u,y,v,z,color,w=1)=>detailLine(g,x+u,y,x+v,z,color,w);

  // Outer relief, left and right sides of the stone mandorla and shoulder mass.
  poly('#696d60',[[-171,436],[-182,421],[-180,387],[-156,363],[-132,349],[-117,319],[-123,273],
    [-111,225],[-90,207],[-65,195],[-57,175],[-69,131],[-68,92],[-49,69],[-23,60],
    [28,63],[57,78],[70,102],[69,142],[61,188],[90,198],[122,217],[136,249],
    [139,318],[152,344],[178,371],[192,393],[188,425],[170,446],[-158,446]]);
  poly(stone.shadow,[[-162,430],[-177,409],[-166,382],[-132,350],[-114,316],[-114,252],
    [-96,219],[-52,203],[-34,178],[42,177],[63,197],[99,208],[123,236],
    [132,307],[143,349],[171,371],[183,400],[179,428],[158,446],[-154,446]]);
  poly(stone.mid,[[-109,316],[-101,241],[-84,221],[-58,211],[-36,198],[39,193],
    [68,209],[99,222],[111,241],[122,318],[97,347],[56,360],[-29,366],[-78,347]]);
  poly(stone.light,[[-98,254],[-87,227],[-55,213],[-30,207],[-29,232],[-7,258],
    [25,281],[52,284],[49,317],[24,353],[-24,354],[-58,327],[-82,299]]);
  poly(stone.shade,[[22,207],[60,211],[93,226],[108,243],[121,322],[104,339],
    [79,341],[67,321],[65,291],[45,269],[27,239]]);
  poly('#849080',[[-113,316],[-87,333],[-52,351],[-15,351],[30,353],[75,334],
    [100,318],[123,327],[145,355],[154,378],[105,399],[26,385],[-65,389],[-144,385]]);

  // Fine robe folds are cut into the surface rather than bands painted across it.
  for(let fold=0;fold<8;fold++){
    const left=-34-fold*8,right=33+fold*8,base=209+fold*4,depth=22+fold*14;
    let priorX=left,priorY=base+4;
    for(let i=1;i<=22;i++){
      const t=i/22,u=left+(right-left)*t,v=base+4+Math.sin(Math.PI*t)**1.26*depth+t*5;
      line(priorX,priorY,u,v,fold<3?'#778173':'#68766b',fold<4?2:3);
      line(priorX,priorY+3,u,v+3,fold%2?'#c6c6ad':'#bdc1a8',fold<4?1:2);
      priorX=u;priorY=v;
    }
  }
  for(const [u,y,v,z] of [[-102,243,-114,322],[-94,234,-103,312],[-88,252,-94,306],
    [88,242,101,316],[97,247,114,319],[83,267,91,304]]){
    line(u,y,v,z,'#6a7469',2);
    line(u-3,y,v-3,z,'#c8c6ac',2);
  }

  // Crossed legs. Stepped facets follow the lap and fold inward toward the hands.
  poly(stone.shade,[[-176,395],[-154,369],[-119,354],[-84,363],[-49,381],[-9,383],
    [52,369],[98,355],[133,360],[168,383],[181,409],[168,433],[127,447],[61,441],
    [1,429],[-64,442],[-130,447],[-163,433]]);
  poly(stone.light,[[-167,393],[-139,378],[-118,370],[-91,374],[-61,392],[-28,402],
    [-1,411],[-33,427],[-66,432],[-134,431],[-160,418]]);
  poly(stone.mid,[[19,399],[47,386],[91,376],[120,369],[152,384],[172,398],[168,416],
    [149,431],[112,433],[67,428],[34,416]]);
  poly('#778277',[[-158,421],[-127,435],[-82,435],[-30,423],[-1,413],[39,422],
    [71,430],[142,433],[170,418],[160,436],[132,445],[57,441],[2,431],[-59,443],[-135,445],[-163,434]]);
  for(let fold=0;fold<5;fold++){
    const spread=9*fold;
    for(const side of [-1,1]){
      const tip=side*(161-spread*.4),knee=side*(127-spread),inner=side*(52+spread*.5);
      line(tip,396+fold*4,knee,406+fold*3,'#748174',2);
      line(knee,406+fold*3,inner,408+fold*3,'#818a79',2);
      line(tip,399+fold*4,knee,409+fold*3,'#c4c7ad');
      line(knee,409+fold*3,inner,411+fold*3,'#b9c0a5');
    }
  }
  poly('#818476',[[-98,322],[-81,328],[-60,343],[-39,349],[-7,348],[11,354],
    [45,349],[65,337],[93,319],[108,332],[86,358],[55,373],[11,380],[-42,374],[-78,359],[-105,338]]);
  poly(stone.light,[[-104,326],[-91,321],[-62,346],[-39,353],[-26,354],
    [-22,362],[-40,365],[-68,353],[-94,339]]);
  poly(stone.light,[[22,353],[46,352],[70,339],[94,322],[103,328],
    [86,345],[61,358],[39,367],[23,366]]);
  poly('#c1c2a7',[[-42,353],[-27,352],[-10,356],[7,356],[20,360],[22,366],
    [5,372],[-18,369],[-35,368]]);
  poly('#acb29a',[[-9,349],[8,348],[31,350],[43,354],[34,361],[11,362],[-4,358]]);
  line(-41,354,-35,365,'#7e8979',2);
  line(36,351,35,360,'#798675',2);
  for(let i=0;i<4;i++){
    line(-31+i*9,359,-15+i*9,361+i%2,'#6c786a');
    line(18+i*7,357,25+i*7,355-i*.5,'#87927f');
  }

  // Head planes, long ears, lowered gaze and nose relief.
  poly(stone.shadow,[[-47,140],[46,140],[43,183],[52,207],[28,225],[-4,228],[-33,219],[-50,204]]);
  poly(stone.light,[[-35,151],[26,152],[32,184],[35,201],[17,211],[-9,216],[-31,207],[-40,198]]);
  line(-29,190,27,194,'#828a79',2);
  line(-24,199,19,200,'#9b9f8a',2);
  poly('#828b7d',[[-53,120],[-64,112],[-69,119],[-65,150],[-56,171],[-43,173],[-44,118]]);
  poly('#879185',[[49,116],[62,110],[69,119],[65,147],[59,164],[47,171],[43,130]]);
  poly(stone.light,[[-63,121],[-58,116],[-53,137],[-53,159],[-58,159],[-64,137]]);
  poly('#9da58e',[[55,120],[63,118],[64,125],[59,149],[52,156]]);
  const face=[[-52,97],[-36,82],[-14,77],[17,79],[40,85],[53,100],[53,133],[43,159],
    [27,177],[8,187],[-13,184],[-34,173],[-48,151],[-54,124]];
  poly(stone.mid,face);
  poly(stone.pale,[[-49,105],[-31,91],[-12,86],[10,88],[29,97],[31,111],[22,124],
    [16,138],[20,153],[11,173],[-9,178],[-29,166],[-42,147],[-48,128]]);
  poly('#828f81',[[27,88],[43,91],[52,105],[53,131],[42,158],[25,178],[9,185],
    [19,173],[26,157],[27,144],[24,133],[33,118],[34,101]]);
  poly('#d4d3b8',[[-40,113],[-31,101],[-16,98],[5,100],[10,108],[-5,112],[-23,111]]);
  poly('#d0d1b7',[[-44,138],[-35,131],[-23,130],[-16,138],[-22,148],[-35,147]]);
  poly('#879486',[[3,114],[9,115],[12,131],[18,141],[14,149],[1,151],[-9,146],[-5,137]]);
  poly('#d7d6ba',[[-1,114],[4,115],[4,128],[10,139],[7,145],[-8,143],[-5,136]]);
  poly('#7a897e',[[-7,144],[2,143],[7,145],[13,142],[15,145],[8,150],[-2,149]]);
  poly('#77877b',[[-42,117],[-33,111],[-20,110],[-12,113],[-8,118],[-19,116],[-29,115]]);
  poly('#738176',[[10,116],[19,111],[29,111],[40,115],[45,120],[31,116],[22,115]]);
  line(-40,125,-29,128,'#758076',3);
  line(-29,128,-16,127,'#667469',2);
  line(14,126,27,128,'#647368',2);
  line(27,128,41,124,'#728275',2);
  line(-40,121,-22,121,'#dcdbc0');
  line(15,122,37,121,'#cdd1b6');
  px(-3,104,5,4,'#a2a48e');
  poly('#9ba48e',[[-19,159],[-9,155],[-1,156],[9,155],[18,159],[13,163],[-11,163]]);
  line(-16,160,15,160,'#6e7b70',2);
  line(-11,165,10,166,'#d6d6b9',2);
  line(-11,173,12,175,'#a6ab95',2);

  // The hairline and individually shaded curls.
  poly('#727d71',[[-56,108],[-58,84],[-49,65],[-32,55],[-13,52],[-9,43],[-1,39],
    [10,43],[16,52],[32,54],[48,63],[57,82],[57,104],[43,98],[27,94],[-10,92],[-37,97]]);
  poly('#a3a890',[[-54,85],[-45,70],[-25,59],[-8,57],[-3,45],[6,44],[13,58],
    [32,62],[45,69],[51,83],[36,79],[-34,80]]);
  for(let row=0;row<7;row++){
    const half=[8,16,31,42,49,52,52][row];
    for(let u=-half;u<=half;u+=6){
      const y=49+row*7+Math.round(random()*2);
      px(u,y,5,5,'#758174');
      px(u,y,4,2,'#b7baa0');
      px(u+1,y+2,2,1,'#909780');
    }
  }

  // Lotus plinth carved into the same ledge.
  poly('#666c5d',[[-197,443],[-168,431],[166,431],[197,441],[194,457],[171,464],
    [-171,464],[-199,456]]);
  poly('#b0af94',[[-196,443],[-167,435],[164,435],[193,443],[172,453],[-173,453]]);
  for(let u=-166;u<=166;u+=17){
    poly('#697466',[[u-7,452],[u,445],[u+7,452],[u+5,460],[u-5,460]]);
    poly('#9ca28a',[[u-5,452],[u,447],[u+5,452],[u+4,458],[u-4,458]]);
    px(u-1,450,2,6,'#c2c1a4');
  }
  line(-178,459,175,459,'#6a7161',2);

  // Shared bedrock grain, highlight chips and long pale mineral stains.
  const bitmap=g.getImageData(0,0,width,height);
  for(let y=0;y<height;y++) for(let u=0;u<width;u++){
    const index=(y*width+u)*4;
    if(!bitmap.data[index+3]) continue;
    const wx=monument.x-width/2+u;
    const weather=stoneGrain(wx,y)+Math.sin(wx*.031+y*.018)*4;
    const drip=3*Math.sin(wx*.19+y*.014)*Math.sin(y*.064);
    bitmap.data[index]+=weather*.72+drip;
    bitmap.data[index+1]+=weather*.81+drip;
    bitmap.data[index+2]+=weather*.66;
  }
  g.putImageData(bitmap,0,0);
  ctx.drawImage(carving,monument.x-width/2,24,width,height-24);
}

function steps(ctx) {
  const {x,y}=monument;
  ellipse(ctx,'#6d624b59',x,y+16,211,22);
  for(let row=0;row<4;row++){
    const v=y+row*8,w=398+row*6;
    pixel(ctx,x-w/2,v,w,8,'#797867');
    pixel(ctx,x-w/2,v,w,3,'#aba68a');
    pixel(ctx,x-w/2,v,w,1,'#c7bd98');
    for(let dx=-w/2+11+(row%2)*12;dx<w/2;dx+=26){
      pixel(ctx,x+dx,v+2,1,5,'#747667');
      pixel(ctx,x+dx+3,v+4,5,1,'#979783');
    }
  }
  for(let row=0;row<8;row++){
    const v=y+4+row*6,w=123+row*5;
    pixel(ctx,x-w/2,v,w,6,'#848472');
    pixel(ctx,x-w/2,v,w,3,'#b8b198');
    pixel(ctx,x-w/2,v,w,1,'#e0ceaa');
    pixel(ctx,x-44+(row%4)*25,v+3,5,1,'#9c9981');
  }
}

export function drawNorthRange(ctx) {
  const random=randomFrom(845207);
  cliffFaces(ctx);
  weathering(ctx,random);
  fractures(ctx);
  statue(ctx,random);
  steps(ctx);
}
