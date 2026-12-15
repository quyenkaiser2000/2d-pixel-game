import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {libraryHallFootprints,libraryHallGroundY,libraryStairCheek,libraryStairFlights,libraryStairLandings,
  stairHalfWidthAt,swordHallFootprints,swordHallGroundY,swordPlaza,swordStairCheek,swordStairFlights,
  swordStairLandings} from './island-layout.js';
import {beveled,diamond,outline,wash} from './inlay-art.js';
import {stoneCourse,jewel} from './seal-stone-art.js';
import {stairTreadAt} from './layout.js';
import {drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow,jadeCourtStone} from './masonry-art.js';

const jade='#80f4da',ink='#112938',gold='#d4ac70',glint='#fee6b5';
const basalt=['#3a5960','#69847b','#203c49','#6f928a','#bcd3bb'];
const silver=['#74968b','#a8bfa8','#3a5d60','#aac2b2','#e7efcb'];

function railPost(ctx,x,y,terminal) {
  ctx.save();
  ctx.translate(x,y);
  const h=terminal?19:14;
  ellipse(ctx,'#0e263780',2,1,9,3.5);
  stoneCourse(ctx,0,6,5,2,0,4,basalt);
  stoneCourse(ctx,0,4,4,2,4,h-4,silver);
  pixel(ctx,-1,5-h,2,h-8,ink);
  stoneCourse(ctx,0,5.5,4,2,h-4,h-2,basalt);
  stoneCourse(ctx,0,5,4,2,h-2,h,silver);
  if(terminal) {
    jewel(ctx,0,-h-3,3.2,5,jade);
    wash(ctx,0,-h-4,10,12,'#6effe575');
  } else diamond(ctx,0,-h,2.8,1.5,gold);
  ctx.restore();
}

function wallPanel(ctx,x,y,w) {
  const frame=beveled(x,y,w,6,2);
  polygon(ctx,'#183442',frame);
  outline(ctx,frame,ink,2.6);
  outline(ctx,frame,gold,.8);
  for(const side of [-1,1]) {
    const curl=[[2,1],[5,-2],[w-4,-2],[w-2,0],[w-4,2],[w-6,1],[w-5,0]]
      .map(([dx,dy])=>[x+dx*side,y+dy]);
    outline(ctx,curl,'#8cb5a4',1,false);
  }
  jewel(ctx,x,y,2.6,3.4,jade);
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
    for(const [width,color] of [[9,ink],[6,side<0?'#6e8c80':'#44666b'],[1,gold]])
      outline(ctx,edge,color,width,false);
    for(let v=y+12;v<face-12;v+=28) railPost(ctx,out-side*3,v,v===y+12);
    const span=posts.at(-1)-posts[0],start=axis+side*posts[0];
    const left=Math.min(start,start+side*span);
    pixel(ctx,left,face-4,span,4,ink);
    pixel(ctx,left,face-4,span,1,gold);
    pixel(ctx,left,face-12,span,4,ink);
    pixel(ctx,left,face-12,span,1,glint);
    pixel(ctx,left,face-11,span,1,'#89aa96');
    pixel(ctx,left,face+3,span,1,gold);
    for(let i=1;i<posts.length;i++) {
      const dist=posts[i]-posts[i-1],mid=axis+side*(posts[i]+posts[i-1])/2;
      wallPanel(ctx,mid,face+16,dist/2-7);
      for(const dx of [-10,10]) {
        pixel(ctx,mid+dx-1,face-9,3,6,ink);
        pixel(ctx,mid+dx-1,face-9,1,5,'#9bb1a2');
      }
      diamond(ctx,mid,face-6,7,4,ink);
      diamond(ctx,mid,face-6,5,3,gold);
      diamond(ctx,mid,face-6,3,1.7,'#2c6366');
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
      railPost(ctx,px,face-1,offset===posts[0] || offset===posts.at(-1));
    }
  }
}

function stairStone(ctx,x,y0,y1,upper,lower,color) {
  polygon(ctx,color,[[x-upper,y0],[x+upper,y0],[x+lower,y1],[x-lower,y1]]);
}

const swordStairStone={
  ...jadeCourtStone,
  tread:['#aabaae','#bcc8ba','#a8b8a6'],riser:['#456269','#567472'],
  nose:'#f9edc3',shadow:'#1c3640',riserJoint:'#29424a'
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

// Use the projected step boundaries for the inlaid spine. The leading edge
// of each tread meets a vertical riser before the border turns outwards.
function stairInlay(ctx,section) {
  const {x,top,bottom,run}=section;
  const band=(a,b,start,end,face)=>{
    stairStone(ctx,x,a,b,start,end,face?'#183745':'#325961');
    for(const side of [-1,1]) {
      const points=[[x+side*(start-2),a],[x+side*(end-2),b]];
      outline(ctx,points,ink,4,false);
      outline(ctx,points,face?'#907555':gold,1.25,false);
    }
    if(!face) outline(ctx,[[x-end,b-.5],[x+end,b-.5]],'#b4d7c3',1,false);
  };
  for(let y=top;y<bottom;) {
    const {end,nose}=run?stairTreadAt(section,y):{end:bottom,nose:bottom};
    const a=stairHalfWidthAt(section,y)*.55,b=stairHalfWidthAt(section,end)*.55;
    band(y,nose,a,b,false);
    if(run) band(nose,end,b,b,true);
    else {
      const h=Math.min(5,(end-y-2)/2),cy=(y+end)/2;
      diamond(ctx,x,cy,16,h,gold);
      diamond(ctx,x,cy,13,h-.7,ink);
      diamond(ctx,x,cy,5,h-1,jade);
    }
    y=end;
  }
}

function stairRails(ctx,side,sections) {
  const axis=swordPlaza.x;
  const edge=(section,y)=>[axis+side*(stairHalfWidthAt(section,y)+swordStairCheek/2),y];
  const feet=[edge(sections[0],sections[0].top),...sections.map(section=>edge(section,section.bottom))];
  const cap=feet.map(([x,y])=>[x,y-11]);
  ctx.save();
  ctx.lineJoin='round';
  for(const [width,color] of [[8,ink],[6,'#577b76'],[3,'#283e4d'],[1,gold]])
    outline(ctx,cap,color,width,false);
  outline(ctx,cap.map(([x,y])=>[x-2,y]),'#d6e5c9',1.2,false);
  for(const section of sections) if(section.run)
    railPost(ctx,...edge(section,section.bottom),section===sections.at(-1));
  ctx.restore();
}

// The upper railing overlaps the portico in projection. Draw that part on
// the sprite so it remains visible in front of the carved stone foundation.
export function drawPorchRails(ctx) {
  for(const side of [-1,1]) stairRails(ctx,side,[swordStairFlights[0]]);
}

export function drawSwordApproach(ctx) {
  const lower=swordStairFlights.at(-1),random=randomFrom(76237);
  drawStairFootShadow(ctx,lower,swordStairCheek,swordStairStone);
  for(const section of approach) {
    const {x,top,bottom,run,topWidth,width}=section;
    if(run) drawMasonryFlight(ctx,section,swordStairStone,random);
    else {
      stairStone(ctx,x,top,bottom,topWidth/2,width/2,'#99aa9d');
      pixel(ctx,x-topWidth/2,top,topWidth,2,'#294450');
      for(const sign of [-1,1]) detailLine(ctx,x+sign*35,top+1,x+sign*35,bottom-1,'#627b73');
      pixel(ctx,x-width/2,bottom-1,width,1,glint);
    }
    stairInlay(ctx,section);
    drawMasonryCheeks(ctx,section,swordStairCheek,swordStairStone);
  }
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
