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
  wall:['#2e2742','#716786','#524762','#c3b6cf','#9e90af','#f3e3e5','#524866','#867b97','#685a7d','#dfd3de'],
  tread:['#bcb1c8','#cabed5','#b4a9c2'],riser:['#655978','#716385'],
  nose:'#f3e3df',shadow:'#302541',joint:'#918098',riserJoint:'#483957',fleck:'#8574966b',
  groundShadow:'#180e32be'
};
const archiveBronze=['#84573e','#c78d54','#5f3845','#edbc7d','#fff4c7'];
const archiveLimestone=['#746685','#b0a2bd','#4a3e5e','#cebfd8','#f9e4dd'];

function archiveFinial(g,x,y,near) {
  g.save();
  g.translate(x,y);
  const h=near?15:11;
  ellipse(g,'#190f3280',2,1,8,3);
  stoneCourse(g,0,5.35,4,1.9,0,3,archiveLimestone);
  stoneCourse(g,0,4.1,3.6,1.4,3,h-3,archiveLimestone);
  stoneCourse(g,0,5,4,1.8,h-3,h-1,archiveBronze);
  stoneCourse(g,0,4,3,1.2,h-1,h,archiveLimestone);
  if(near) jewel(g,0,-h-2,1.95,3.65,'#ceb4ff');
  else diamond(g,0,-h,2.6,1.35,'#ffdc94');
  g.restore();
}

// Both the marble joints and the brocade turn at the collision tread nose.
// The fabric spreads out on the tread but drops straight down the riser.
function archiveRunner(g,section) {
  const {x,top,bottom,run}=section;
  const gold='#efbf79',ivory='#ffebbb';
  for(let y=top;y<bottom;) {
    const {nose,end}=run?stairTreadAt(section,y):{nose:bottom,end:bottom};
    const a=stairHalfWidthAt(section,y)*.447,b=stairHalfWidthAt(section,end)*.447;
    const silk=g.createLinearGradient(0,y,0,nose);
    silk.addColorStop(0,'#291e47');
    silk.addColorStop(.5,'#473771');
    silk.addColorStop(1,'#67549a');
    stairStone(g,x,y,nose,a,b,silk);
    if(run) stairStone(g,x,nose,end,b,b,'#3e2f61');
    for(const side of [-1,1]) {
      for(const [offset,tone,w] of [[0,'#241a3d',1.6],[1.3,gold,1.1],[3.4,ivory,.6]]) {
        const u=x+side*(a-offset),v=x+side*(b-offset);
        outline(g,[[u,y],[v,nose],[v,end]],tone,w,false);
      }
    }
    if(run) {
      const mid=(y+nose)*.5;
      diamond(g,x,mid,3.1,1.8,gold);
      diamond(g,x,mid,1.3,.85,ivory);
      if(end===bottom) for(const s of [-1,1]) {
        const leaf=[[3,0],[7,-1.5],[11,-1],[13,.5],[10,1.5],[9,.5]];
        outline(g,leaf.map(([u,v])=>[x+s*u,mid+v]),gold,.87,false);
      }
      g.fillStyle='#f8deff7a';g.fillRect(x-b,nose-.8,2*b,.8);
      g.fillStyle='#10072da8';g.fillRect(x-b,nose,2*b,end-nose);
    } else {
      // An open scroll on the flat landing echoes the ridge above the door.
      const ym=(top+bottom)*.5;
      for(const s of [-1,1]) {
        const page=[[0,-1],[4,-3],[10,-2],[10,2],[5,1],[0,3]].map(([u,v])=>[x+s*u,ym+v]);
        polygon(g,'#8764aa',page);
        outline(g,page,gold,1);
        outline(g,[[x+s*10,ym-3],[x+s*10,ym+3]],ivory,1.25,false);
      }
      diamond(g,x,ym,1.7,3.6,ivory);
    }
    y=end;
  }
}

function archiveSteps(g,section,rand) {
  const {x,top,bottom,width,topWidth,run}=section;
  if(run) drawMasonryFlight(g,section,libraryStairStone,rand);
  else {
    stairStone(g,x,top,bottom,topWidth/2,width/2,'#b1a4be');
    for(const s of [-1,1]) outline(g,[[x+s*23,top],[x+s*25,bottom]],'#746684',.8,false);
    pixel(g,x-width/2,bottom-1,width,1,'#f4ead7');
  }
  archiveRunner(g,section);
  for(const s of [-1,1]) {
    const u=x+s*topWidth/2,v=x+s*width/2;
    const reach=s<0?11:7;
    const shade=g.createLinearGradient(u,top,u-s*reach,top+(v-u)*s*reach/(bottom-top));
    shade.addColorStop(0,'#1a0e35e3');shade.addColorStop(1,'#20143700');
    polygon(g,shade,[[u,top],[v,bottom],[v-s*reach,bottom],[u-s*reach,top]]);
  }
  drawMasonryCheeks(g,section,libraryStairCheek,libraryStairStone);
}

// The upper flight is recessed between the two solid plinths. Continue the
// guard from their front edge around the turn to the two lower finials.
function archiveGuard(g,side) {
  const [upper,lower]=libraryStairFlights;
  const post=(s,y)=>[s.x+side*(stairHalfWidthAt(s,y)+libraryStairCheek/2),y];
  const line=[post(upper,upper.bottom),post(lower,lower.top),post(lower,lower.bottom)];
  g.save();
  g.translate(...post(lower,(lower.top+lower.bottom)/2));
  stoneCourse(g,0,2.6,2,1,4,11,archiveLimestone);
  g.restore();
  const rail=line.map(([x,y])=>[x,y-10]);
  for(const [w,tone] of [[7,'#251c38'],[5,'#80748d'],[2.7,'#48375d'],[1,'#e5b874']])
    outline(g,rail,tone,w,false);
  outline(g,rail.map(([x,y])=>[x-2,y]),'#efdeec',.95,false);
  archiveFinial(g,...line[1],false);
  archiveFinial(g,...line[2],true);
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
  const [upper,lower]=libraryStairFlights;
  const axis=upper.x,rand=randomFrom(81671);
  ctx.save();
  ctx.lineJoin='round';
  for(const {left,right,front,back} of libraryHallFootprints) {
    const a=axis+left,b=axis+right,near=libraryHallGroundY(front),far=libraryHallGroundY(back);
    polygon(ctx,'#25193666',[[a,far],[b,far],[b+12,near+5],[b+8,near+10],[a+3,near+7]]);
    const shade=ctx.createLinearGradient(0,near,0,near+12);
    shade.addColorStop(0,'#1e1532c9');shade.addColorStop(1,'#21163800');
    pixel(ctx,a,near,b-a,12,shade);
  }
  drawStairFootShadow(ctx,lower,libraryStairCheek,libraryStairStone);
  for(const section of [upper,libraryStairLandings[0],lower]) archiveSteps(ctx,section,rand);
  for(const side of [-1,1]) archiveGuard(ctx,side);
  ctx.restore();
}
