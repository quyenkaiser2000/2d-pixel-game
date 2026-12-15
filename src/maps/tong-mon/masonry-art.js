import {pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline} from './inlay-art.js';
import {stairHalfWidthAt} from './island-layout.js';
import {stairPitch,stairRiserHeight} from './layout.js';

export const courtStone={tread:['#c4bfaa','#d1c9b3','#bebca8'],riser:['#737e75','#778478'],
  nose:'#e9dfc3',shadow:'#495e59',joint:'#92968a',riserJoint:'#5a6e64',fleck:'#7c8a785a',
  wall:['#455e5c','#81948a','#5f786f','#afbaaa','#9fac9e','#d4d8c0','#667e74','#878f7f','#677d74','#bac5b1'],
  groundShadow:'#364d4f75'};
export const jadeCourtStone={...courtStone,tread:['#9da998','#aeb29a','#91a49a'],
  riser:['#5d7977','#567071'],nose:'#e4d8aa',shadow:'#253c46',joint:'#72847b',
  wall:['#192e3e','#4a6566','#324f57','#738a7c','#617e76','#cdd3a9','#223d49','#456163','#2a484c','#879f90'],
  groundShadow:'#1426369e'};
export const moonStone={tread:['#a9b7c8','#bbcad7','#a3b2c5'],riser:['#74869f','#7e91a8'],
  nose:'#cedce6',shadow:'#465e7b',joint:'#8596ac',riserJoint:'#536a85',fleck:'#e6edf256',
  wall:['#405772','#7e95aa','#5c748e','#a2b5c7','#92a5bc','#d2dee5','#59738e','#8295ab','#5d758f','#bccbdb'],
  groundShadow:'#3b56706c'};
export const sealStone={tread:['#aba6b9','#b8b1c4','#a39cb1'],riser:['#645d76','#6b627b'],
  nose:'#ded1df',shadow:'#434458',joint:'#89839a',riserJoint:'#575368',fleck:'#ddd1da4b',
  wall:['#49465e','#868099','#656180','#b0a8be','#a098b1','#d4c8dd','#6d6485','#8e829d','#6c6585','#bcacc6'],
  groundShadow:'#3930436e'};

const interpolate=([x,y],[px,py],t)=>[x+(px-x)*t,y+(py-y)*t];

function treadBand(ctx,stair,top,bottom,paint) {
  const {x}=stair,a=stairHalfWidthAt(stair,top),b=stairHalfWidthAt(stair,bottom);
  polygon(ctx,paint,[[x-a,top],[x+a,top],[x+b,bottom],[x-b,bottom]]);
}

export function drawStairFootShadow(ctx,{x,bottom,width},cheek,stone) {
  const edge=width/2+cheek;
  const gradient=ctx.createLinearGradient(0,bottom-2,0,bottom+11);
  gradient.addColorStop(0,stone.groundShadow);
  gradient.addColorStop(1,'#34464e00');
  polygon(ctx,gradient,[[x-edge,bottom-2],[x+edge,bottom-2],[x+edge+4,bottom+8],
    [x+edge-3,bottom+11],[x-edge+4,bottom+11],[x-edge-2,bottom+7]]);
}

export function drawMasonryFlight(ctx,stair,stone,random=randomFrom(stair.x*19+stair.top*31)) {
  const {x,top,bottom,reverse}=stair;
  const pitch=stairPitch(stair),rows=Math.round((bottom-top)/pitch);
  for(let row=0;row<rows;row++) {
    const y=top+Math.round(row*pitch),end=top+Math.round((row+1)*pitch);
    const riser=stairRiserHeight(end-y),nose=reverse?y+riser:end-riser;
    const treadTop=reverse?nose:y,treadEnd=reverse?end:nose;
    treadBand(ctx,stair,treadTop,treadEnd,stone.tread[row%stone.tread.length]);
    const face=ctx.createLinearGradient(0,reverse?y:nose,0,reverse?nose:end);
    face.addColorStop(0,stone.riser[row%stone.riser.length]);
    face.addColorStop(1,stone.shadow);
    treadBand(ctx,stair,reverse?y:nose,reverse?nose:end,face);
    const half=stairHalfWidthAt(stair,nose),back=stairHalfWidthAt(stair,treadTop);
    pixel(ctx,x-half,nose-(reverse?0:1),half*2,1,stone.nose);
    if(treadEnd-treadTop>2) pixel(ctx,x-back,treadTop,back*2,1,stone.joint);
    const usable=Math.min(stairHalfWidthAt(stair,y),stairHalfWidthAt(stair,end));
    for(let seam=x-usable+13+(row%2)*11;seam<x+usable-7;seam+=26) {
      pixel(ctx,seam,treadTop+1,1,Math.max(1,treadEnd-treadTop-2),stone.joint);
      if(riser>=3) pixel(ctx,seam,reverse?y+1:nose+1,1,riser-1,stone.riserJoint);
    }
    for(let fleck=0;fleck<5 && treadEnd-treadTop>2;fleck++) {
      const px=x-usable+4+random()*(2*usable-11),py=treadTop+1+random()*(treadEnd-treadTop-2);
      pixel(ctx,px,py,2+random()*4,1,stone.fleck);
    }
  }
}

export function drawMasonryCheeks(ctx,stair,cheek,stone) {
  const {x,top,bottom}=stair;
  const [shade,leftFace,rightFace,leftTop,rightTop,light,edge,,joint,jointLight]=stone.wall;
  for(const side of [-1,1]) {
    const near=x+side*stairHalfWidthAt(stair,bottom),far=x+side*stairHalfWidthAt(stair,top),outer=side*cheek;
    const topEdge=[[far,top-5],[far+outer,top-4],[near+outer,bottom-5],[near,bottom-6]];
    polygon(ctx,side<0?leftFace:rightFace,[topEdge[1],topEdge[2],[near+outer,bottom+2],[far+outer,top+2]]);
    polygon(ctx,shade,[topEdge[2],topEdge[3],[near,bottom+2],[near+outer,bottom+3]]);
    polygon(ctx,side<0?leftTop:rightTop,topEdge);
    outline(ctx,[topEdge[0],topEdge[3]],light,1,false);
    outline(ctx,[topEdge[1],topEdge[2]],edge,1,false);
    for(let y=top+17;y<bottom-7;y+=18) {
      const px=x+side*stairHalfWidthAt(stair,y);
      outline(ctx,[[px,y-5],[px+outer,y-4]],joint,1,false);
      outline(ctx,[[px,y-4],[px+outer,y-3]],jointLight,.75,false);
    }
  }
}

export function drawRetainingEdge(ctx,edge,height,stone,seed=1) {
  const [shade,leftFace,rightFace,leftTop,rightTop,light,trim,,joint,jointLight]=stone.wall;
  const random=randomFrom(seed);
  for(let i=1;i<edge.length;i++) {
    const a=edge[i-1],b=edge[i],slope=b[1]-a[1];
    const left=slope*(b[0]-a[0])>0,front=Math.abs(slope)<1;
    const face=front?leftFace:left?leftTop:rightFace;
    const surface=left?leftTop:rightTop;
    const cap=Math.min(height*.30,7),foot=Math.min(height*.20,4),faceTop=Math.min(height*.28,4);
    const drop=([x,y],d)=>[x,y+d];
    const strip=(top,bottom,color)=>polygon(ctx,color,[drop(a,top),drop(b,top),drop(b,bottom),drop(a,bottom)]);
    strip(height-1,height+3,stone.groundShadow);
    strip(0,height,shade);
    const courses=Math.max(1,Math.round((height-foot)/8));
    const course=(height-foot-faceTop)/courses;
    const blocks=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],slope)/31));
    for(let row=0;row<courses;row++) {
      const y=faceTop+row*course,end=faceTop+(row+.90)*course;
      for(let col=0;col<=blocks;col++) {
        const shift=row%2?.47:0,from=Math.max(0,(col-shift)/blocks),to=Math.min(1,(col+.95-shift)/blocks);
        if(to<=from) continue;
        const l=interpolate(a,b,from),r=interpolate(a,b,to);
        polygon(ctx,random()<.23?joint:face,[drop(l,y),drop(r,y),drop(r,end),drop(l,end)]);
        if(row>0) outline(ctx,[drop(l,y+.4),drop(r,y+.4)],jointLight+'75',.7,false);
      }
    }
    strip(0,-cap,surface);
    strip(0,faceTop*.55,trim);
    strip(height-foot,height-foot*.35,trim);
    strip(height-foot*.35,height,shade);
    outline(ctx,[a,b],light,1,false);
    for(let block=1;block<blocks;block++) {
      const p=interpolate(a,b,block/blocks);
      outline(ctx,[drop(p,-cap),p],joint,.8,false);
    }
  }
}
