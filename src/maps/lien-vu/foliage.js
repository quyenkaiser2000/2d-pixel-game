import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';

const leafTones=['#2a5148','#426e54','#609064','#81a973','#a9c28a'];
let lotusPaint;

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
