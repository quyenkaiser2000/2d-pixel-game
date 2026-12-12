import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {libraryHallFootprints,libraryHallGroundY,libraryStairCheek,libraryStairFlights,libraryStairLandings,
  swordHallFootprints,swordHallGroundY,swordPlaza,swordStairCheek,swordStairFlights,
  swordStairLandings} from './island-layout.js';
import {outline} from './inlay-art.js';
import {drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';

export function drawSwordFoundation(ctx) {
  const {x,y,w,face,bottom}=swordPlaza.plinth;
  const right=x+w, axis=swordPlaza.x;
  polygon(ctx,'#364e50',[[x-7,y+10],[x,y],[x,bottom-5],[x-17,bottom+5],[x-17,face+3]]);
  polygon(ctx,'#526760',[[right,y],[right+9,y+8],[right+15,face+2],[right+15,bottom+4],[right,bottom-6]]);
  drawRetainingEdge(ctx,[[x,face],[right,face]],bottom-face,swordStairStone,4379);

  // Contact shadows use the same footprint as the visible stone bases.
  for(const {left,right,front,back} of swordHallFootprints) {
    const a=axis+left,b=axis+right,near=swordHallGroundY(front),far=swordHallGroundY(back);
    polygon(ctx,'#354d4962',[[a,far],[b,far],[b+11,near+5],[b+8,near+10],[a+6,near+8]]);
  }

  const posts=[65,104,149,193,215];
  for(const side of [-1,1]) {
    for(let i=0;i<posts.length-1;i++) {
      const p=axis+side*posts[i], q=axis+side*posts[i+1];
      const left=Math.min(p,q)+6, right=Math.max(p,q)-6, mid=(left+right)/2, py=face+11;
      const frame=[[left+2,py],[right-2,py],[right,py+2],[right,py+11],[right-2,py+13],
        [left+2,py+13],[left,py+11],[left,py+2]];
      polygon(ctx,'#4d6359',frame);
      pixel(ctx,left+2,py+2,right-left-4,9,'#778775');
      outline(ctx,frame.slice(7).concat(frame.slice(0,3)),'#adb8a0',1,false);
      for(const flank of [-1,1]) {
        outline(ctx,[[mid,py+10],[mid+flank*2,py+5],[mid+flank*5,py+4],[mid+flank*7,py+7],
          [mid+flank*4,py+8],[mid+flank*3,py+6]],'#adb69d',.8,false);
      }
      polygon(ctx,'#c0c5a8',[[mid,py+4],[mid+1.6,py+6],[mid,py+8],[mid-1.6,py+6]]);
    }
    for(const offset of posts) {
      const px=axis+side*offset;
      pixel(ctx,px-4,face+6,8,bottom-face-7,'#556d61');
      pixel(ctx,px-3,face+7,5,bottom-face-9,'#899b87');
      pixel(ctx,px-3,face+7,1,bottom-face-10,'#b8c0a8');
      pixel(ctx,px-5,face+5,10,3,'#bdc6ae');
      pixel(ctx,px-5,bottom-6,10,3,'#a9b59f');
    }
  }
}

function stairStone(ctx,x,y0,y1,upper,lower,color) {
  polygon(ctx,color,[[x-upper,y0],[x+upper,y0],[x+lower,y1],[x-lower,y1]]);
}

const swordStairStone={
  wall:['#3d5352','#74867c','#687c73','#b5c0a9','#9cad9d','#d9dfbf','#677d70','#7d8e7c','#657870','#bfcaaf'],
  finial:['#51635b','#9aab95','#c4cbb0','#d5d8b6','#355a55','#81b8a0','#c0dbb4'],
  tread:['#bcc2ad','#c4c7af','#b3beaa'], riser:['#60766e','#667e74'],
  nose:'#e4e2c8',shadow:'#435b55',joint:'#8e9e8e',riserJoint:'#536961',fleck:'#879b8755',
  landing:['#bfc2aa','#a2af9b','#8d9e8d','#7b9786','#c7d0b1'],groundShadow:'#2b414766'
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

export function drawSwordApproach(ctx) {
  drawApproach(ctx,swordStairFlights,swordStairLandings,swordStairCheek,swordStairStone,76237,(g,x,top,bottom,ink,trim)=>{
    const mark=[[x,top+2],[x+16,(top+bottom)/2],[x,bottom-3],[x-16,(top+bottom)/2]];
    polygon(g,ink,mark);
    outline(g,mark,trim);
  });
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
