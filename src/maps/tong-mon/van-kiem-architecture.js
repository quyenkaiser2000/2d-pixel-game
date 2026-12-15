import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {libraryHallFootprints,libraryHallGroundY,libraryStairCheek,libraryStairFlights,libraryStairLandings,
  stairHalfWidthAt,swordExitStair,swordHallFootprints,swordHallGroundY,swordPlaza,swordStairCheek,swordStairFlights,
  swordStairLandings} from './island-layout.js';
import {beveled,diamond,outline,wash} from './inlay-art.js';
import {stoneCourse,jewel} from './seal-stone-art.js';
import {stairTreadAt} from './layout.js';
import {drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow,moonStone} from './masonry-art.js';

import {swordPalette} from './van-kiem-palette.js';

const {ice,ink,gold,ivory:glint}=swordPalette;
const basalt=['#344659','#637287','#24334c','#77879c','#c3cfd8'];
const silver=['#758da4','#aec1cc','#465b76','#afc7d4','#fff0d4'];

// Small hip roof and chamfered glass panes share the stone post's footprint.
function stairLantern(ctx) {
  stoneCourse(ctx,0,5.5,4,2,14,16,basalt);
  stoneCourse(ctx,0,4.7,3.6,1.7,16,24,['#ffc26b','#ffdf90','#bf682e','#ed9950',glint]);
  for(const u of [-3,3]) pixel(ctx,u,-23,1,9,'#91613a');
  pixel(ctx,-1,-22,2,7,'#fffad1');
  wash(ctx,0,-19,17,19,'#ffbc4f83');
  const eave=stoneCourse(ctx,0,7.4,5,2,24,25.5,basalt);
  const tip=[0,-31];
  for(let i=2;i<7;i++) {
    const a=eave[i],b=eave[i+1];
    polygon(ctx,i<4?'#223352':i===4?'#33537c':'#497493',[tip,a,b]);
    outline(ctx,[a,b],glint,.85,false);
    outline(ctx,[a,[a[0]*.5,-27],tip],gold,.75,false);
  }
  diamond(ctx,0,-31,1.7,2.7,gold);
  diamond(ctx,-.4,-31.5,.8,1.4,glint);
}

function railPost(ctx,x,y,finial) {
  ctx.save();
  ctx.translate(x,y);
  const h=finial==='jade'?19:14;
  ellipse(ctx,'#0e263780',2,1,9,3.5);
  stoneCourse(ctx,0,6,5,2,0,4,basalt);
  stoneCourse(ctx,0,4,4,2,4,h-4,silver);
  pixel(ctx,-1,5-h,2,h-8,ink);
  stoneCourse(ctx,0,5.5,4,2,h-4,h-2,basalt);
  stoneCourse(ctx,0,5,4,2,h-2,h,silver);
  if(finial==='lamp') stairLantern(ctx);
  else if(finial==='jade') {
    jewel(ctx,0,-h-3,3.2,5,ice);
    wash(ctx,0,-h-4,10,12,'#689eff75');
  } else diamond(ctx,0,-h,2.8,1.5,gold);
  ctx.restore();
}

function wallPanel(ctx,x,y,w) {
  const frame=beveled(x,y,w,6,2);
  polygon(ctx,'#172b47',frame);
  outline(ctx,frame,ink,2.6);
  outline(ctx,frame,gold,.8);
  for(const side of [-1,1]) {
    const curl=[[2,1],[5,-2],[w-4,-2],[w-2,0],[w-4,2],[w-6,1],[w-5,0]]
      .map(([dx,dy])=>[x+dx*side,y+dy]);
    outline(ctx,curl,'#96b9cf',1,false);
  }
  jewel(ctx,x,y,2.6,3.4,ice);
}

export function drawSwordFoundation(ctx) {
  const {x,y,w,face,bottom}=swordPlaza.plinth;
  const axis=swordPlaza.x;
  // Keep the top paving visible under each recessed gallery. The stepped
  // silhouette at the base casts a shorter shadow than the timber eaves.
  pixel(ctx,x,y,w,face-y,'#2659645e');
  for(const {left,right,front,back} of swordHallFootprints) {
    const a=axis+left,b=axis+right,near=swordHallGroundY(front),far=swordHallGroundY(back);
    polygon(ctx,'#132c4091',[[a,far],[b,far],[b+11,near+5],[b+8,near+10],[a+6,near+8]]);
    const contact=ctx.createLinearGradient(0,near,0,near+13);
    contact.addColorStop(0,'#0f1f32c9');
    contact.addColorStop(1,'#0f1f3200');
    pixel(ctx,a,near,b-a,13,contact);
  }
  const baseShade=ctx.createLinearGradient(0,bottom,0,bottom+15);
  baseShade.addColorStop(0,'#081728ae');
  baseShade.addColorStop(1,'#11283600');
  pixel(ctx,x,bottom,w,15,baseShade);
  drawRetainingEdge(ctx,[[x,face],[x+w,face]],bottom-face,swordStairStone,4379);
  const posts=[60,99,139,179,w/2-6];
  for(const side of [-1,1]) {
    // The return rises directly over the solid masonry at the platform edge.
    const out=axis+side*w/2;
    const edge=[[out-side*3,y+8],[out-side*3,face]];
    for(const [width,color] of [[9,ink],[6,side<0?'#73889c':'#475c79'],[1,gold]])
      outline(ctx,edge,color,width,false);
    for(let v=y+12;v<face-12;v+=28) railPost(ctx,out-side*3,v,v===y+12?'jade':'cap');
    const span=posts.at(-1)-posts[0],start=axis+side*posts[0];
    const left=Math.min(start,start+side*span);
    pixel(ctx,left,face-4,span,4,ink);
    pixel(ctx,left,face-4,span,1,gold);
    pixel(ctx,left,face-12,span,4,ink);
    pixel(ctx,left,face-12,span,1,glint);
    pixel(ctx,left,face-11,span,1,'#8ba6be');
    pixel(ctx,left,face+3,span,1,gold);
    for(let i=1;i<posts.length;i++) {
      const dist=posts[i]-posts[i-1],mid=axis+side*(posts[i]+posts[i-1])/2;
      wallPanel(ctx,mid,face+16,dist/2-7);
      for(const dx of [-10,10]) {
        pixel(ctx,mid+dx-1,face-9,3,6,ink);
        pixel(ctx,mid+dx-1,face-9,1,5,'#a2b8c7');
      }
      diamond(ctx,mid,face-6,7,4,ink);
      diamond(ctx,mid,face-6,5,3,gold);
      diamond(ctx,mid,face-6,3,1.7,'#305480');
    }
    for(const offset of posts) {
      const px=axis+side*offset;
      ctx.save();
      ctx.translate(px,bottom-2);
      stoneCourse(ctx,0,7,5,2,0,5,basalt);
      stoneCourse(ctx,0,4.5,5,2,5,25,silver);
      pixel(ctx,-1,-24,3,20,ink);
      diamond(ctx,.5,-13,1.5,5,gold);
      stoneCourse(ctx,0,6,5,2,24,29,basalt);
      ctx.restore();
      railPost(ctx,px,face-1,offset===posts[0] || offset===posts.at(-1)?'jade':'cap');
    }
  }
}

function stairStone(ctx,x,y0,y1,upper,lower,color) {
  polygon(ctx,color,[[x-upper,y0],[x+upper,y0],[x+lower,y1],[x-lower,y1]]);
}

export const swordStairStone={
  ...moonStone,
  tread:['#a8bbd3','#b5c7da','#abbcd3'],groundShadow:'#09162cda',
  wall:['#192a41','#465a75','#304765','#768caa','#5e7391','#e4e8e3','#233754','#445d79','#253b53','#97aabd']
};
const libraryStairStone={
  wall:['#48415d','#82788f','#685d7b','#b8acc3','#a599b4','#ded0de','#7a6d8c','#867b97','#726482','#c6b7cd'],
  finial:['#504665','#9e90b1','#cdbbd2','#e2cadb','#6d567f','#b4a0d3','#e6d8f5'],
  tread:['#b6acc7','#c2b6cf','#ada3c1'], riser:['#675a81','#746589'],
  nose:'#e5d6e6',shadow:'#51455d',joint:'#8d809f',riserJoint:'#605472',fleck:'#8c7da755',
  landing:['#b8acc9','#998daf','#867992','#80728e','#d4bf98'],groundShadow:'#38324e66'
};

function stairFinial(ctx,x,y,near,{finial}) {
  const [edge,face,light,cap,gemEdge,gem,gemLight]=finial;
  const height=near?21:15;
  ellipse(ctx,'#273d3e65',x+3,y+2,10,4);
  polygon(ctx,edge,[[x-6,y-3],[x-5,y-height+4],[x+5,y-height+4],[x+6,y-3],[x+4,y],[x-5,y]]);
  pixel(ctx,x-4,y-height+4,7,height-6,face);
  pixel(ctx,x-4,y-height+5,2,height-8,light);
  pixel(ctx,x-5,y-height+4,10,3,cap);
  polygon(ctx,gemEdge,[[x,y-height-7],[x+5,y-height-1],[x+3,y-height+4],[x-3,y-height+4],[x-5,y-height-1]]);
  polygon(ctx,gem,[[x,y-height-6],[x+3,y-height-1],[x,y-height+2],[x-3,y-height-1]]);
  pixel(ctx,x-1,y-height-3,2,2,gemLight);
}

export function drawApproach(ctx,flights,landings,cheek,stone,seed,paintMark) {
  const lower=flights.at(-1), axis=lower.x, random=randomFrom(seed);
  drawStairFootShadow(ctx,lower,cheek,stone);

  for(const section of [...flights,...landings].sort((a,b)=>a.top-b.top)) {
    const {x,top,bottom,run,topWidth,width}=section;
    if(!run) {
      const [tile,ledge,joint,ink,trim]=stone.landing;
      stairStone(ctx,x,top,bottom,topWidth/2,width/2,tile);
      pixel(ctx,x-topWidth/2,top,topWidth,2,ledge);
      for(const sign of [-1,1]) detailLine(ctx,x+sign*24,top+1,x+sign*25,bottom-1,joint);
      paintMark(ctx,x,top,bottom,ink,trim);
    } else {
      drawMasonryFlight(ctx,section,stone,random);
    }
    drawMasonryCheeks(ctx,section,cheek,stone);
  }
  for(const side of [-1,1]) for(const [flight,near] of [[flights.at(-2),false],[lower,true]]) {
    stairFinial(ctx,axis+side*(flight.width/2+4),flight.bottom+1,near,stone);
  }
}

const approach=[...swordStairFlights,...swordStairLandings].sort((a,b)=>a.top-b.top);

// The whole change in projected width occurs on the horizontal tread.
// The stone face and the folded cloth below its nose are both vertical.
function swordSteps(ctx,section,random) {
  const {x,top,bottom}=section;
  for(let y=top,row=0;y<bottom;row++) {
    const {nose,end}=stairTreadAt(section,y);
    const a=stairHalfWidthAt(section,y),b=stairHalfWidthAt(section,end);
    const stone=ctx.createLinearGradient(0,y,0,nose);
    stone.addColorStop(0,'#506585');
    stone.addColorStop(.38,'#91a5c0');
    stone.addColorStop(1,swordStairStone.tread[row%3]);
    stairStone(ctx,x,y,nose,a,b,stone);
    const face=ctx.createLinearGradient(0,nose,0,end);
    face.addColorStop(0,'#192842');
    face.addColorStop(.52,'#455e81');
    face.addColorStop(1,'#243955');
    stairStone(ctx,x,nose,end,b,b,face);
    pixel(ctx,x-b,nose-1,b*2,1,'#e5ebeb');
    pixel(ctx,x-b,end-1,b*2,1,'#10203bbd');
    for(let u=-a+12+(row%2)*9;u<a-6;u+=23) {
      const seam=x+u*b/a;
      outline(ctx,[[x+u,y],[seam,nose],[seam,end]],'#263958ad',.8,false);
      pixel(ctx,seam+1,nose+1,1,1,'#869bb8');
    }
    for(let k=0;k<6;k++) {
      pixel(ctx,x-a+random()*(2*a-5),y+1+random()*(nose-y-3),1+random()*3,1,
        k%2?'#435a805e':'#e2eeff72');
    }
    y=end;
  }
}

// The rail shades the inside of the steps, farther on the sunward side.
function stairSides(ctx,section,cheek) {
  const {x,top,bottom,topWidth,width}=section;
  for(const side of [-1,1]) {
    const u=x+side*topWidth/2,v=x+side*width/2;
    const reach=side<0?13:7;
    const shadow=ctx.createLinearGradient(u,top,u-side*reach,top+(v-u)*side*reach/(bottom-top));
    shadow.addColorStop(0,'#0a1934db');
    shadow.addColorStop(1,'#10254600');
    polygon(ctx,shadow,[[u,top],[v,bottom],[v-side*reach,bottom],[u-side*reach,top]]);
  }
  drawMasonryCheeks(ctx,section,cheek,swordStairStone);
}

// Render at the same resolution as the courtyard and before its corner posts.
export function drawSwordExit(ctx) {
  const stair=swordExitStair,{cheek}=stair;
  drawStairFootShadow(ctx,stair,cheek,swordStairStone);
  swordSteps(ctx,stair,randomFrom(7083));
  stairSides(ctx,stair,cheek);
  for(const s of [-1,1]) {
    const u=stair.x+s*(stair.topWidth+cheek)/2,v=stair.x+s*(stair.width+cheek)/2;
    const rail=[[u,stair.top-6],[v,stair.bottom-6]];
    outline(ctx,rail,ink,4,false);
    outline(ctx,rail,gold,1,false);
    ctx.save();
    ctx.translate(v,stair.bottom+1);
    stoneCourse(ctx,0,6,5,2,0,4,basalt);
    stoneCourse(ctx,0,5,4,2,4,10,silver);
    stoneCourse(ctx,0,6,5,2,10,12,basalt);
    jewel(ctx,0,-7,2.3,3,ice);
    ctx.restore();
  }
}

// The embroidered guard sits on the deep landing. Its blade follows the same
// axis as the sword on the practice floor, pointing up the steps to the door.
function runnerCrest(ctx) {
  const [upper,lower]=swordStairLandings;
  const foot=swordStairFlights.at(-1).bottom;
  const y=(upper.top+upper.bottom)/2;
  ctx.save();
  ctx.translate(swordPlaza.x,0);
  for(const s of [-1,1]) {
    const curl=[[3,y],[8,y-2],[12,y],[8,y+2],[6,y+1]];
    outline(ctx,curl.map(([u,v])=>[s*u,v]),gold,1,false);
    const hem=[[1,-5],[7,-9],[14,-9],[17,-12],[15,-15],[11,-15],[10,-13],[13,-13]];
    outline(ctx,hem.map(([u,v])=>[s*u,foot+v]),gold,1.2,false);
    outline(ctx,[[s*5,foot-5],[s*9,foot-7],[s*18,foot-7]],gold,.9,false);
  }
  diamond(ctx,0,y,5,3,gold);
  diamond(ctx,0,y,3,1.7,glint);
  diamond(ctx,0,foot-10,4,6,gold);
  diamond(ctx,0,foot-10,2,3.5,'#98e7ff');
  outline(ctx,[[-21,foot-4],[21,foot-4]],glint,1,false);

  const guard=(lower.top+lower.bottom)/2+1;
  ctx.translate(0,guard);
  const tip=upper.bottom+3-guard;
  const blade=[[0,tip],[3.2,tip+9],[2,0],[-2,0],[-3.2,tip+9]];
  polygon(ctx,'#81c7e6',blade);
  polygon(ctx,glint,[[0,tip],[0,0],[-2,0],[-3.2,tip+9]]);
  outline(ctx,blade,gold,.9);
  for(const s of [-1,1]) {
    const wing=[[2,1],[6,-2],[8,-6],[14,-7],[11,-5],[10,-1],[6,2]];
    const cloud=[[6,4],[11,1],[14,1],[15,3],[13,4],[12,3]];
    polygon(ctx,gold,wing.map(([u,v])=>[s*u,v]));
    outline(ctx,cloud.map(([u,v])=>[s*u,v]),glint,1,false);
    for(const d of [-9,-15,-21]) diamond(ctx,s*7,d,1,1.6,gold);
  }
  pixel(ctx,-1,2,2,12,gold);
  jewel(ctx,0,0,3.2,4.2,'#95ecff');
  diamond(ctx,0,15,2.8,3.5,glint);
  ctx.restore();
}

// A vertical riser has no depth, so both ends of its gold braid use the
// same width. Shade the cloth and the embroidered crest together at each fold.
function stairInlay(ctx) {
  const folds=[];
  for(const section of approach) {
    const {x,top,bottom,run}=section;
    for(let y=top;y<bottom;) {
      const {end,nose}=run?stairTreadAt(section,y):{end:bottom,nose:bottom};
      const a=stairHalfWidthAt(section,y)*.44,b=stairHalfWidthAt(section,end)*.44;
      const silk=ctx.createLinearGradient(0,y,0,nose);
      silk.addColorStop(0,'#172c55');
      silk.addColorStop(.55,'#2b518c');
      silk.addColorStop(1,'#416aa0');
      stairStone(ctx,x,y,nose,a,b,silk);
      if(run) stairStone(ctx,x,nose,end,b,b,'#304f87');
      for(const side of [-1,1]) {
        for(const [inset,color,width] of [[0,ink,1.6],[1.6,gold,1.6],[4,glint,.7]]) {
          const start=x+side*(a-inset),stop=x+side*(b-inset);
          outline(ctx,[[start,y],[stop,nose],[stop,end]],color,width,false);
        }
      }
      if(run) folds.push({x,nose,end,b});
      y=end;
    }
  }
  runnerCrest(ctx);
  for(const {x,nose,end,b} of folds) {
    ctx.fillStyle='#b8dfff89';
    ctx.fillRect(x-b,nose-.8,2*b,.8);
    ctx.fillStyle='#071535a6';
    ctx.fillRect(x-b,nose,2*b,end-nose);
    ctx.fillStyle='#090f2999';
    ctx.fillRect(x-b,end-1,2*b,1);
  }
}

function stairRails(ctx,side,sections) {
  const axis=swordPlaza.x;
  const edge=(section,y)=>[axis+side*(stairHalfWidthAt(section,y)+swordStairCheek/2),y];
  const feet=[edge(sections[0],sections[0].top),...sections.map(section=>edge(section,section.bottom))];
  const cap=feet.map(([x,y])=>[x,y-11]);
  ctx.save();
  ctx.lineJoin='round';
  for(const section of sections) {
    const count=Math.round((section.bottom-section.top)/15);
    for(let i=1;i<count;i++) {
      const [x,y]=edge(section,section.top+(section.bottom-section.top)*i/count);
      pixel(ctx,x-2,y-11,5,10,ink);
      pixel(ctx,x-1,y-10,2,8,'#8b9eba');
      pixel(ctx,x-3,y-5,7,2,'#435977');
    }
  }
  for(const [width,color] of [[8,ink],[6,'#617f9c'],[3,'#2a405b'],[1,gold]])
    outline(ctx,cap,color,width,false);
  outline(ctx,cap.map(([x,y])=>[x-2,y]),'#e1ecf6',1.2,false);
  for(const section of sections) if(section.run)
    railPost(ctx,...edge(section,section.bottom),section===swordStairFlights[0]?'jade':'lamp');
  ctx.restore();
}

// The upper railing overlaps the portico in projection. Draw that part on
// the sprite so it remains visible in front of the carved stone foundation.
export function drawPorchRails(ctx) {
  for(const side of [-1,1]) stairRails(ctx,side,[swordStairFlights[0]]);
}

export function drawSwordApproach(ctx) {
  const lower=swordStairFlights.at(-1),random=randomFrom(76237);
  // The shadow narrows as the stairs over the pond descend to court level.
  for(const s of [-1,1]) {
    const x=lower.x+s*(lower.topWidth/2+swordStairCheek);
    const v=lower.x+s*(lower.width/2+swordStairCheek);
    polygon(ctx,'#08152e9c',[[x,lower.top-10],[x+(s<0?-5:19),lower.top-10],
      [v+(s<0?-2:7),lower.bottom+3],[v,lower.bottom],[x,lower.top]]);
    ctx.save();
    ctx.translate(x,lower.top+6);
    stoneCourse(ctx,0,6,5,3,0,7,basalt);
    stoneCourse(ctx,0,6.5,5,3,7,9,silver);
    ctx.restore();
  }
  drawStairFootShadow(ctx,lower,swordStairCheek,swordStairStone);
  for(const section of approach) {
    const {x,top,bottom,run,topWidth,width}=section;
    if(run) swordSteps(ctx,section,random);
    else {
      stairStone(ctx,x,top,bottom,topWidth/2,width/2,'#9daec1');
      pixel(ctx,x-topWidth/2,top,topWidth,2,'#2c4561');
      for(const sign of [-1,1]) detailLine(ctx,x+sign*35,top+1,x+sign*35,bottom-1,'#62778d');
      pixel(ctx,x-width/2,bottom-1,width,1,glint);
    }
    stairSides(ctx,section,swordStairCheek);
  }
  stairInlay(ctx);
  for(const side of [-1,1]) stairRails(ctx,side,approach.slice(1));
}

export function drawLibraryApproach(ctx) {
  const axis=libraryStairFlights[0].x;
  for(const {left,right,front,back} of libraryHallFootprints) {
    const a=axis+left,b=axis+right,near=libraryHallGroundY(front),far=libraryHallGroundY(back);
    polygon(ctx,'#39324a55',[[a,far],[b,far],[b+9,near+4],[b+7,near+8],[a+5,near+6]]);
  }
  drawApproach(ctx,libraryStairFlights,libraryStairLandings,libraryStairCheek,libraryStairStone,81671,(g,x,top,bottom,ink,trim)=>{
    const y=(top+bottom)/2, mark=[[x-11,y+1],[x-9,y-3],[x,y-1],[x+9,y-3],[x+11,y+1],
      [x+9,y+3],[x,y+2],[x-9,y+3]];
    polygon(g,ink,mark);
    outline(g,mark,trim);
    pixel(g,x,y,1,2,trim);
  });
}
