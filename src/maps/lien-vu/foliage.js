import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const willowTones=['#254846','#305751','#39665a','#497762','#5a8869','#70986d','#8eaa76'];
const blossomTones=['#674c67','#875971','#a06b81','#ba7d91','#cf90a1','#e3a5b2','#f0bdc5','#f6d4d3'];
const leafTones=['#2a5148','#426e54','#609064','#81a973','#a9c28a'];
const willows=new Map();
const blossoms=new Map();
let lotusPaint;

function treeSprite(g,x,y,scale,seed,cache,draw) {
  let sprite=cache.get(seed);
  if(!sprite){
    sprite=canvas(138,136);
    const paint=sprite.getContext('2d');
    paint.translate(69,124);
    draw(paint,randomFrom(seed));
    cache.set(seed,sprite);
  }
  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(sprite,Math.round(x-69*scale),Math.round(y-124*scale),
    Math.round(sprite.width*scale),Math.round(sprite.height*scale));
  g.restore();
}

function roots(g,wide) {
  ellipse(g,'#1f37365c',4,1,wide,8);
  ellipse(g,'#243e349e',0,0,wide*.64,4);
  polygon(g,'#3e4239',[[-20,3],[-11,-2],[-9,-8],[-5,-22],[4,-22],[5,-10],[10,-5],[22,1],[11,3],[3,-1],[-6,3]]);
  detailLine(g,-12,1,-2,-8,'#777254',2);
  detailLine(g,0,-5,14,1,'#605b47',2);
  detailLine(g,-4,0,-10,4,'#858064',1);
}

function branchingTrunk(g,random) {
  polygon(g,'#3b4238',[[-10,1],[-8,-8],[-7,-26],[-12,-42],[-25,-57],[-40,-66],[-39,-70],[-20,-63],
    [-7,-53],[0,-47],[2,-58],[-1,-72],[2,-82],[8,-83],[9,-72],[15,-53],[38,-63],
    [40,-58],[20,-46],[11,-34],[5,-15],[6,0],[2,3]]);
  polygon(g,'#666251',[[-8,-2],[-5,-19],[-8,-33],[-20,-52],[-36,-64],[-21,-59],[-10,-50],[-4,-46],
    [7,-44],[16,-50],[17,-47],[8,-38],[1,-24],[-3,-5]]);
  polygon(g,'#51483d',[[2,1],[0,-13],[3,-29],[8,-41],[16,-47],[11,-37],[8,-23],[5,-7],[6,0]]);
  detailLine(g,-6,-8,-3,-20,'#89816a',2);
  detailLine(g,-8,-31,-15,-43,'#91816b',1);
  detailLine(g,3,-57,4,-71,'#85755e',2);
  detailLine(g,7,-39,1,-27,'#3b3e33');
  for(let i=0;i<28;i++){
    const y=-random()*45,x=(random()-.46)*(y<-26?13:8);
    detailLine(g,x,y,x+Math.sign(x),y+2+random()*4,i%3===0?'#8e80685e':'#3b40397d');
  }
}

function willowCrown(g,random) {
  const lean=random()<.5?-1:1;
  g.save();
  g.scale(lean,1);
  roots(g,23);
  branchingTrunk(g,random);
  const tresses=[
    [-44,-81,18,39],[-28,-94,19,43],[-13,-104,20,48],[5,-99,21,51],[22,-87,18,45],
    [40,-75,16,37],[49,-63,13,43],[-45,-68,16,47],[-25,-77,18,49],[11,-76,19,41],[31,-67,15,46]
  ];
  for(const [cx,cy,wide,drop] of tresses){
    const high=cy-Math.round(random()*7),low=cy+drop;
    const tip=cx+(random()-.4)*15;
    const shape=[
      [cx-wide,cy+10],[cx-wide*.82,cy],[cx-wide*.5,high-3],[cx-wide*.13,high-5],
      [cx+wide*.52,high-3],[cx+wide*.83,cy+2],[cx+wide,cy+13],[cx+wide*.72,low-8],
      [cx+wide*.34,low-1],[tip,low+3],[cx-wide*.29,low-5],[cx-wide*.62,low-13]
    ];
    polygon(g,willowTones[0],shape);
    g.save();
    g.clip();
    polygon(g,willowTones[2],[
      [cx-wide,cy+5],[cx-wide*.2,high-8],[cx+wide*.68,high-1],[cx+wide*.58,cy+17],
      [cx+wide*.29,cy+24],[cx,low-7],[cx-wide*.26,cy+20],[cx-wide*.55,cy+34]
    ]);
    polygon(g,willowTones[3],[
      [cx-wide*.91,cy+10],[cx-wide*.67,high-1],[cx-wide*.14,high-5],[cx+wide*.35,high-4],
      [cx+wide*.16,cy+5],[cx-wide*.27,cy+7],[cx-wide*.22,cy+14],[cx-wide*.55,cy+12],[cx-wide*.77,cy+19]
    ]);
    for(let i=0;i<23;i++){
      const x=cx+(random()-.56)*wide*1.65,y=high-3+random()*17;
      const tone=x<cx?3+i%3:2+i%2;
      pixel(g,x,y,1+random()*4,1+random()*2,willowTones[tone]);
    }
    for(let i=0;i<26;i++){
      let dx=(random()-.5)*wide*2;
      let px=cx+dx,py=high+random()*20;
      const length=12+random()*(drop-1);
      const bend=2+random()*4;
      const width=random()<.62?1:2;
      const tone=Math.min(6,1+Math.floor(random()*4)+(dx<-wide*.1?1:0));
      const end=py+length;
      for(;py<end;py+=2+Math.floor(random()*3)){
        px+=bend/length*3;
        pixel(g,px,py,width,2+random()*4,willowTones[tone]);
        if(random()<.23) pixel(g,px-1,py,1,2,willowTones[tone-1]);
      }
    }
    g.restore();
    for(let i=0;i<3;i++){
      const x=cx+(random()-.5)*wide;
      const y=low-9+random()*10;
      detailLine(g,x,y,x+2,y+5+random()*5,willowTones[1]);
      pixel(g,x+2,y+5,1,3,willowTones[3]);
    }
  }
  g.restore();
}

export function drawWillow(g,x,y,scale=1,seed=1) {
  treeSprite(g,x,y,scale,seed,willows,willowCrown);
}

function blossomCanopy(g,random) {
  const clusters=[
    [-47,-56,14,12],[-36,-70,20,15],[-18,-84,19,15],[5,-87,21,16],[24,-77,21,15],[46,-65,16,14],
    [36,-57,18,15],[-23,-61,20,14],[-3,-71,21,15],[15,-65,17,16],[-43,-42,12,9],[37,-42,13,8]
  ];
  const petals=[[-1,-1,3,1],[-2,0,5,2],[-1,2,3,1]];
  const lean=random()<.5?-1:1;
  g.save();
  g.scale(lean,1);
  roots(g,24);
  branchingTrunk(g,random);
  detailLine(g,-13,-40,-26,-44,'#6f584d',3);
  detailLine(g,-24,-44,-43,-48,'#6a534b',2);
  detailLine(g,9,-41,29,-42,'#564741',3);
  detailLine(g,29,-42,43,-47,'#6b534b',2);

  for(const [cx,cy,rx,ry] of clusters){
    const x=cx+(random()-.5)*6,y=cy+(random()-.5)*5;
    const edge=Array.from({length:24},(_,i)=>{
      const a=i/24*Math.PI*2,d=.77+random()*.3;
      return [Math.round(x+rx*Math.cos(a)*d),Math.round(y+ry*Math.sin(a)*d)];
    });
    polygon(g,blossomTones[0],edge);
    g.save();
    g.clip();
    ellipse(g,blossomTones[2],x-1,y-3,rx*.94,ry*.86);
    ellipse(g,blossomTones[3],x-4,y-5,rx*.74,ry*.6);
    for(let i=0;i<74;i++){
      const angle=random()*Math.PI*2,d=Math.sqrt(random());
      const px=x+Math.cos(angle)*rx*d,py=y+Math.sin(angle)*ry*d;
      const light=(py<y-2?3:1)+(px<x-1?1:0);
      const tone=light+Math.floor(random()*3);
      pixel(g,px,py,2+random()*3,1+random()*2,blossomTones[tone]);
      if(i%9!==0) continue;
      for(const [u,v,w,h] of petals) pixel(g,px+u,py+v,w,h,blossomTones[tone+1]);
      pixel(g,px,py+1,1,1,'#a36f79');
    }
    g.restore();
  }
  for(let i=0;i<37;i++){
    const d=random()>.55?1:-1;
    const x=(10+random()*22)*d,y=(random()-.5)*10;
    pixel(g,x,y,1+random()*2,1,i%5===0?'#c18e9a8c':'#775a687f');
  }
  g.restore();
}

export function drawBlossomTree(g,x,y,scale=1,seed=1) {
  treeSprite(g,x,y,scale,seed,blossoms,blossomCanopy);
}

function pixelPolygon(g,points,color) {
  const ys=points.map(([,y])=>y);
  g.fillStyle=color;
  for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
    const row=y+.5, edges=[];
    for(let i=0;i<points.length;i++){
      const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
      if((ay>row)!==(by>row)) edges.push(ax+(row-ay)*(bx-ax)/(by-ay));
    }
    edges.sort((a,b)=>a-b);
    for(let i=0;i<edges.length;i+=2){
      const left=Math.round(edges[i]),right=Math.round(edges[i+1]);
      if(right>left) g.fillRect(left,y,right-left,1);
    }
  }
}

function lotusLeaf(g,x,y,rx,ry,r,random) {
  const rise=random()<.26?3+random()*5:0;
  ellipse(g,'#224d5273',x+1,y+1,rx+1,ry+.5);
  if(rise) detailLine(g,x,y,x-1,y-rise,'#699472');
  const cos=Math.cos(r),sin=Math.sin(r);
  const at=([u,v])=>[x+u*rx*cos-v*ry*sin,y-rise+u*rx*sin+v*ry*cos];
  const body=[[-.25,-1],[-.73,-.81],[-1,-.27],[-.95,.46],[-.6,.84],[.12,1],
    [.68,.72],[1,.23],[.84,-.49],[.5,-.83],[.27,-.98],[.02,-.13]];
  const face=[[-.27,-.93],[-.71,-.73],[-.93,-.23],[-.82,.36],[-.48,.69],[.1,.72],
    [.65,.49],[.89,.12],[.68,-.5],[.31,-.88],[.02,-.12]];
  const light=[[-.28,-.88],[-.68,-.71],[-.85,-.24],[-.78,.23],[-.5,.38],
    [-.41,.13],[.01,-.08]];
  pixelPolygon(g,body.map(at),leafTones[0]);
  pixelPolygon(g,face.map(at),leafTones[2]);
  pixelPolygon(g,light.map(at),leafTones[3]);
  detailLine(g,...at([.06,.03]),...at([.69,.25]),leafTones[1]);
  detailLine(g,...at([-.04,.05]),...at([-.39,.53]),leafTones[1]);
  detailLine(g,...at([-.7,-.62]),...at([-.47,-.76]),leafTones[4]);
  pixel(g,...at([-.12,-.04]),1,1,leafTones[3]);
}

function lotusFlower(g,x,y,size,palette) {
  detailLine(g,x,y+4,x-1,y-4,'#4b7358');
  detailLine(g,x-2,y+4,x-2,y,'#6f9168');
  const at=([u,v])=>[x+u*size,y-4+v*size];
  const outer=[[-8,-2],[-4,-2],[-5,-6],[-2,-4],[0,-8],[2,-4],[5,-6],[4,-2],[8,-3],[6,1],[2,3],[-3,3],[-6,1]];
  const petals=[[-7,-2],[-3,-1],[-4,-5],[-1,-3],[0,-7],[2,-3],[4,-4],[3,-1],[7,-2],
    [4,1],[1,2],[-3,2]];
  pixelPolygon(g,outer.map(at),palette[0]);
  pixelPolygon(g,petals.map(at),palette[1]);
  detailLine(g,...at([-3,-1]),...at([-1,1]),palette[2]);
  pixel(g,...at([0,-2]),2,1,palette[3]);
  pixel(g,...at([-.8,-5]),1,1,palette[2]);
}

export function drawLotus(g,x,y,scale=1,seed=1) {
  const random=randomFrom(seed);
  const leaves=[
    [-8+random()*2,3+random()*2,6+random()*4,3+random()*2],
    [8+random()*3,0,6+random()*3,3+random()*2],
    [-1+random()*4,-6,5+random()*3,2.5+random()*3]
  ];
  const w=46,h=36,originX=23,originY=21;
  lotusPaint??=canvas(w,h).getContext('2d');
  lotusPaint.clearRect(0,0,w,h);
  lotusPaint.save();
  lotusPaint.translate(originX,originY);
  for(const [px,py,rx,ry] of leaves.reverse()) lotusLeaf(lotusPaint,px,py,rx,ry,(random()-.5)*.6,random);
  if(random()<.73){
    const colors=random()<.27
      ?['#927c9e','#dfcbd9','#fff0e8','#f7dfa6']
      :['#a46e8b','#e9a7bf','#ffd9df','#f4d499'];
    lotusFlower(lotusPaint,2,2,.75+random()*.22,colors);
  }
  if(random()<.16) lotusFlower(lotusPaint,-9,7,.57,['#8c668d','#ce9cc4','#f3d4dc','#edceac']);
  lotusPaint.restore();

  g.save();
  g.imageSmoothingEnabled=false;
  g.drawImage(lotusPaint.canvas,Math.round(x-originX*scale),Math.round(y-originY*scale),
    Math.round(w*scale),Math.round(h*scale));
  g.restore();
}

export function drawShorePlants(g,x,y,scale=1,seed=1) {
  const random=randomFrom(seed);
  g.save();
  g.translate(Math.round(x),Math.round(y));
  g.scale(scale,scale);
  ellipse(g,'#294d3d5c',-1,1,12,3);
  const tones=['#3d5542','#55714d','#738456','#8b9b64'];
  for(let i=0;i<17;i++){
    const px=(random()-.5)*21,py=(random()-.4)*5,bend=(random()-.47)*8;
    const height=6+random()*15;
    const color=tones[i%tones.length];
    detailLine(g,px,py,px+bend*.33,py-height*.66,color,i%3===0?2:1);
    detailLine(g,px+bend*.33,py-height*.66,px+bend,py-height,color);
    if(i%7===0) pixel(g,px+bend,py-height-3,1,4,'#a29368');
  }
  g.restore();
}
