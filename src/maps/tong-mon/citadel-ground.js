import {canvas,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beveled,diamond,outline,path,wash} from './inlay-art.js';
import {jewel,mirrored,stoneCourse} from './seal-stone-art.js';
import {citadelFlights,citadelLandings,citadelPlatform,citadelStairCheek,citadelView,citadelWallFootY,
  citadelWallHeight,courtAxis} from './plaza-layout.js';
import {drawMasonryFlight,drawStairFootShadow,jadeCourtStone} from './masonry-art.js';
import {stairTreadAt} from './layout.js';

const stairStone={
  ...jadeCourtStone,
  tread:['#b7c3ac','#acbda9','#b7bca1'],riser:['#456265','#526966'],
  shadow:'#142d3b',nose:'#f2deb1',riserJoint:'#223f47'
};
const ink='#162d3b',gold='#d3a561',glint='#fce2a0',jade='#7cffe0';
const basalt=['#365861','#5b8079','#1c3445','#6a8783','#b7c8a5'];
const bronze=['#925e38','#c2834f','#5f4136','#ce995f','#ffe3a3'];
const widthAtTop=citadelFlights[0].topWidth/2;
const paleStone=['#557475','#597878','#5a7270','#63827d','#4f706f'];
const darkStone=['#34515a','#405c62','#354f5d','#3c585d','#456365'];
const deckStone=['#788c80','#85988c','#789185','#8a9f8d'];

function deck(ctx,points,seed) {
  const random=randomFrom(seed);
  const left=Math.min(...points.map(([x])=>x)),right=Math.max(...points.map(([x])=>x));
  const top=Math.min(...points.map(([,y])=>y)),bottom=Math.max(...points.map(([,y])=>y));
  polygon(ctx,'#445961',points);
  ctx.save();
  path(ctx,points);
  ctx.clip();
  for(let y=top,row=0;y<bottom;y+=14,row++) {
    for(let x=left-17*(row%2);x<right;x+=34) {
      pixel(ctx,x,y,33,13,deckStone[Math.floor(random()*deckStone.length)]);
      pixel(ctx,x+1,y,30,1,'#dfdfc77b');
      pixel(ctx,x+5+random()*13,y+6+random()*5,3+random()*7,1,'#70857955');
    }
  }
  ctx.restore();
}

function wallFace(ctx,a,b,height,stones,seed) {
  const [left,right]=a[0]<b[0]?[a,b]:[b,a];
  const span=right[0]-left[0],random=randomFrom(seed);
  ctx.save();
  ctx.transform(1,(right[1]-left[1])/span,0,1,...left);
  ctx.beginPath();
  ctx.rect(0,0,span,height);
  ctx.clip();
  pixel(ctx,0,0,span,height,ink);
  const block=span<40?15:39;
  for(let y=7,row=0;y<height-4;y+=9,row++) {
    for(let x=-(row%2)*Math.floor(block*.45);x<span;x+=block) {
      const shade=stones[Math.floor(random()*stones.length)];
      pixel(ctx,x,y,block-1,8,shade);
      pixel(ctx,x+1,y,block-3,1,'#e0d7b848');
      pixel(ctx,x+block-2,y+1,1,7,'#40565355');
      pixel(ctx,x+3+random()*(block-10),y+4,3+random()*3,1,'#c3c8ad55');
    }
  }
  const shade=ctx.createLinearGradient(0,5,0,height);
  shade.addColorStop(0,'#09172abc');
  shade.addColorStop(.5,'#0c263900');
  shade.addColorStop(1,'#13243e8e');
  pixel(ctx,0,5,span,height-5,shade);
  pixel(ctx,0,0,span,2,'#c3c8a2');
  pixel(ctx,0,2,span,3,stones[0]);
  pixel(ctx,0,5,span,2,ink);
  pixel(ctx,0,5,span,1,gold);
  pixel(ctx,0,height-6,span,2,'#98b09a');
  pixel(ctx,0,height-4,span,3,stones[1]);
  pixel(ctx,0,height-1,span,1,ink);
  ctx.restore();
}

function buttress(ctx,x,y,foot,half) {
  const width=half+2;
  polygon(ctx,'#1424357a',[[x+half,y],[x+half+6,y+5],[x+width+6,foot],[x+width,foot]]);
  polygon(ctx,ink,[[x-half,y],[x+half,y],[x+width,foot],[x-width,foot]]);
  polygon(ctx,'#8eaa9b',[[x-half+1,y],[x+half-2,y],[x+width-3,foot-4],[x-width+2,foot-4]]);
  outline(ctx,[[x-half+2,y+4],[x-width+3,foot-4]],'#c3d6af',1,false);
  pixel(ctx,x-2,y+5,4,foot-y-10,'#2b4956');
  pixel(ctx,x-width,foot-6,width*2,5,'#314852');
  pixel(ctx,x-width,foot-6,width*2,1,gold);
  pixel(ctx,x-half-1,y,2*half+2,3,'#9eb19a');
  pixel(ctx,x-half-1,y+3,2*half+2,2,'#6c4d35');
  pixel(ctx,x-half-1,y+3,2*half+2,1,glint);
}

const footprintLeft=Math.min(...citadelPlatform.map(([x])=>x));
const footprintBack=Math.min(...citadelPlatform.map(([,y])=>y));
const footprintHalfWidth=courtAxis-footprintLeft,footprintHalfDepth=(citadelWallFootY-footprintBack)/2;
const footprintCenterY=footprintBack+footprintHalfDepth;

function rampartOutline(inset,depthInset,rise) {
  const widthScale=1-inset/footprintHalfWidth,depthScale=1-depthInset/footprintHalfDepth;
  return citadelPlatform.map(([x,y])=>[courtAxis+(x-courtAxis)*widthScale,
    footprintCenterY+(y-footprintCenterY)*depthScale-rise]);
}

// Every course is projected from the same plan as the walkability footprint.
const footing=rampartOutline(1,1,5);
// Keep the chamfer vertical in the camera projection. Only the coping
// and the plinth step out from the masonry.
const footBevel=rampartOutline(5,5,9);
const wallBase=rampartOutline(5,5,12);
const wallTop=rampartOutline(5,5,citadelWallHeight-9);
const cornice=rampartOutline(2,2,citadelWallHeight-5);
const corniceTop=rampartOutline(2,2,citadelWallHeight);
const terraceDeck=rampartOutline(9,9,citadelWallHeight+2);
const visibleFaces=[4,5,6];
// Follow one continuous stone cap from the back of the east wing around
// both chamfers to the back of the west wing.
const coping=[2,3,4,5,6,7,0,1];
const join=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

function rampartCourse(ctx,upper,lower,materials) {
  for(const [n,i] of visibleFaces.entries()) {
    const j=i+1;
    polygon(ctx,materials[n],[upper[i],upper[j],lower[j],lower[i]]);
  }
}

function rampartMasonry(ctx,i,stones) {
  const random=randomFrom(1660+i),j=i+1;
  const courseCount=5,blockCount=i===5?25:3;
  polygon(ctx,'#172938',[wallTop[i],wallTop[j],wallBase[j],wallBase[i]]);
  for(let row=0;row<courseCount;row++) {
    const top=row/courseCount,bottom=(row+.88)/courseCount;
    const a=join(wallTop[i],wallBase[i],top),b=join(wallTop[j],wallBase[j],top);
    const c=join(wallTop[i],wallBase[i],bottom),d=join(wallTop[j],wallBase[j],bottom);
    const stagger=row%2?.48:0;
    for(let block=0;block<=blockCount;block++) {
      const left=Math.max(0,(block-stagger)/blockCount),right=Math.min(1,(block+.95-stagger)/blockCount);
      if(right<=left) continue;
      const topLeft=join(a,b,left),topRight=join(a,b,right);
      const bottomLeft=join(c,d,left),bottomRight=join(c,d,right);
      polygon(ctx,stones[Math.floor(random()*stones.length)],[topLeft,topRight,bottomRight,bottomLeft]);
      outline(ctx,[topLeft,topRight],'#ded7bd46',.85,false);
      const joint=join(topLeft,bottomLeft,.62),grain=join(joint,join(topRight,bottomRight,.62),.42+random()*.35);
      outline(ctx,[join(joint,grain,.48),grain],'#495e5652',.85,false);
    }
  }
  const shade=ctx.createLinearGradient(0,wallTop[i][1],0,wallBase[i][1]);
  shade.addColorStop(0,'#263d4a8c');
  shade.addColorStop(.38,'#314d540e');
  shade.addColorStop(1,'#18374225');
  polygon(ctx,shade,[wallTop[i],wallTop[j],wallBase[j],wallBase[i]]);
}

function rampartPillar(ctx,x) {
  const top=corniceTop[5][1]-2,foot=citadelWallFootY;
  polygon(ctx,'#0d203680',[[x+4,top],[x+19,top+10],[x+21,foot-4],[x+7,foot-2]]);
  ctx.save();
  ctx.translate(x,foot-4);
  const h=foot-4-top;
  stoneCourse(ctx,0,14,8,4,0,5,basalt);
  stoneCourse(ctx,0,12,7,3,5,8,bronze);
  stoneCourse(ctx,0,10,6,3,8,h-8,basalt);
  pixel(ctx,-7,-h+12,2,h-22,'#a7baa0');
  pixel(ctx,5,-h+12,2,h-22,'#213942');
  stoneCourse(ctx,0,11,6,3,h-8,h-5,bronze);
  stoneCourse(ctx,0,13,8,4,h-5,h+2,basalt);
  ctx.restore();
}

function lowerRampart(ctx) {
  const edge=citadelPlatform.slice(4);
  const contact=ctx.createLinearGradient(0,citadelWallFootY-5,0,citadelWallFootY+15);
  contact.addColorStop(0,'#253c4491');
  contact.addColorStop(.43,'#32494d60');
  contact.addColorStop(1,'#3a535300');
  polygon(ctx,contact,[...edge,...edge.map(([x,y])=>[x+6,y+14]).reverse()]);

  deck(ctx,terraceDeck,25184);
  for(const i of [4,7]) {
    polygon(ctx,'#284450',[cornice[i],wallTop[i],wallBase[i],footBevel[i],footing[i]]);
  }
  rampartCourse(ctx,footing,citadelPlatform,['#27384a','#354b53','#2f414a']);
  rampartCourse(ctx,footBevel,footing,['#6c8580','#99af9a','#779288']);
  rampartCourse(ctx,wallBase,footBevel,['#2a4951','#486667','#405a60']);
  rampartMasonry(ctx,4,darkStone);
  rampartMasonry(ctx,5,paleStone);
  rampartMasonry(ctx,6,darkStone);
  rampartCourse(ctx,cornice,wallTop,['#162838','#1c3942','#233f48']);
  rampartCourse(ctx,corniceTop,cornice,['#35575f','#506c6c','#456765']);
  for(let n=0;n<coping.length-1;n++) {
    const i=coping[n],j=coping[n+1];
    polygon(ctx,i===5?'#bdc5b1':'#9daf9f',[terraceDeck[i],terraceDeck[j],corniceTop[j],corniceTop[i]]);
    const count=i===5?24:(i===3 || i===7 ? 7 : 2);
    for(let mark=1;mark<count;mark++) {
      outline(ctx,[join(terraceDeck[i],terraceDeck[j],mark/count),
        join(corniceTop[i],corniceTop[j],mark/count)],'#75887a',.8,false);
    }
  }
  outline(ctx,coping.map(i=>corniceTop[i]),gold,1,false);
  outline(ctx,coping.map(i=>terraceDeck[i]),'#73877d',1,false);
  for(const side of [-1,1]) {
    for(const offset of [119,226,334,430]) rampartPillar(ctx,courtAxis+side*offset);
  }
}

function upperRampart(ctx,side) {
  const x=offset=>courtAxis+side*offset,door=citadelView.doorY,height=44;
  const offsets=[[widthAtTop,door],[224,door],[249,415],[354,415],[383,398],[450,398]];
  const edge=offsets.map(([offset,y])=>[x(offset),y]);
  const shadow=edge.map(([px,y])=>[px+3,y+height+5]);
  polygon(ctx,'#162a4094',[...edge,...shadow.reverse()]);
  deck(ctx,[...edge,[x(450),328],[x(widthAtTop),315]],7500+side);
  for(let i=0;i<edge.length-1;i++) {
    wallFace(ctx,edge[i],edge[i+1],height,i%2?darkStone:paleStone,71830+i);
  }
  for(const [offset,y] of [[109,door],[218,door],[255,415],[349,415],[391,398],[443,398]])
    buttress(ctx,x(offset),y,y+height,5);
  for(const [offset,base,w] of [[305,383,53],[415,389,31]]) {
    const fall=ctx.createLinearGradient(0,base,0,base+27);
    fall.addColorStop(0,'#0a172bbb');
    fall.addColorStop(1,'#0a172b00');
    pixel(ctx,x(offset)-w,base,w*2,27,fall);
  }
}

function balustrade(g,a,b,y) {
  const bays=Math.round((b-a)/25),span=(b-a)/bays;
  pixel(g,a,y-3,b-a,5,ink);
  pixel(g,a,y-2,b-a,2,'#769484');
  for(let i=0;i<bays;i++) {
    const mid=a+(i+.5)*span;
    for(const s of [-1,1]) {
      const x=mid+s*5;
      pixel(g,x-1,y-11,3,8,'#243b46');
      pixel(g,x,y-10,1,7,'#afc5ac');
    }
    diamond(g,mid,y-7,5,5,'#153043');
    diamond(g,mid,y-7,4,4,gold);
    diamond(g,mid,y-7,3,3,'#407277');
  }
  pixel(g,a,y-14,b-a,4,ink);
  pixel(g,a,y-14,b-a,1,glint);
  pixel(g,a,y-13,b-a,2,'#688f83');
  for(let i=0;i<=bays;i++) {
    const x=a+i*span;
    pixel(g,x-3,y-16,6,16,ink);
    pixel(g,x-2,y-16,4,15,'#65867e');
    pixel(g,x-2,y-15,1,12,'#bdd2ae');
    pixel(g,x-4,y-17,8,3,ink);
    pixel(g,x-4,y-17,8,1,gold);
    if(i===0 || i===bays) jewel(g,x,y-18,2.3,4,jade);
    else diamond(g,x,y-17,3,3,glint);
  }
}

function landing(g,{x,top,bottom,topWidth,width}) {
  const corners=[[x-topWidth/2,top],[x+topWidth/2,top],[x+width/2,bottom],[x-width/2,bottom]];
  deck(g,corners,top);
  pixel(g,x-topWidth/2,top,topWidth,2,'#233e4980');
  pixel(g,x-width/2,bottom-1,width,1,'#c6ccae');
}

// The cloth widens with distance travelled on horizontal surfaces only.
// The border turns straight down each riser and resumes on the next tread.
function runner(g) {
  const x=courtAxis;
  let radius=28;
  function band(y,end,face=false) {
    const next=radius+(face?0:(end-y)*.115);
    const quad=(a,b,c,d,color)=>polygon(g,color,[[x+a,y],[x+b,y],[x+c,end],[x+d,end]]);
    quad(-radius,radius,next,-next,face?'#133d43':'#296461');
    for(const side of [-1,1]) {
      const stripe=(u,v,color)=>quad(side*(radius-u),side*(radius-v),side*(next-v),side*(next-u),color);
      stripe(-1,5,'#122f38');
      stripe(0,1.5,face?'#8d7046':'#edca82');
      stripe(3,4,face?'#7b643d':'#cba567');
    }
    pixel(g,x-radius,y,2*radius,1,face?'#0b202988':'#142c385c');
    if(!face) pixel(g,x-next,end-1,2*next,1,'#b9ead36b');
    radius=next;
  }
  for(const section of stairSections) {
    if(!section.run) {
      band(section.top,section.bottom);
      const y=(section.top+section.bottom)/2;
      diamond(g,x,y,15,6,gold);
      diamond(g,x,y,12,5,ink);
      diamond(g,x,y,7,3,jade);
      for(const s of [-1,1]) {
        outline(g,[[x+s*13,y],[x+s*20,y-2],[x+s*25,y],[x+s*20,y+2]],gold);
      }
      continue;
    }
    for(let y=section.top;y<section.bottom;) {
      const {nose,end}=stairTreadAt(section,y);
      band(y,nose);
      band(nose,end,true);
      y=end;
    }
  }
  const foot=citadelFlights.at(-1).bottom;
  band(foot,foot+5);
  pixel(g,x-radius,foot+4,2*radius,1,gold);
  for(let u=-radius+1;u<radius;u+=3) pixel(g,x+u,foot+5,1,2,'#cca963');
}

// Each rail follows the actual flight widths. The cap is raised vertically
// from the curb, so the horizontal returns meet the rakes at their posts.
const stairSections=[...citadelFlights,...citadelLandings].sort((a,b)=>a.top-b.top);
function stairPost(g,x,y,terminal) {
  g.save();
  g.translate(x,y);
  const h=terminal?22:18;
  stoneCourse(g,0,6,6,2,0,4,basalt);
  stoneCourse(g,0,4.6,5,2,4,h-3,basalt);
  pixel(g,-2,5-h,4,h-12,ink);
  diamond(g,0,(-h+1)/2,1.6,3.1,jade);
  stoneCourse(g,0,5.3,5,2,h-3,h-1,bronze);
  stoneCourse(g,0,6,6,2,h-1,h+1,basalt);
  if(terminal) {
    diamond(g,0,-h-4,4,6,ink);
    diamond(g,0,-h-4,3,4.5,gold);
    diamond(g,0,-h-4,2,3,jade);
    pixel(g,-1,-h-6,1,2,'#ffffe1');
  }
  g.restore();
}

function stairRail(g,side) {
  const span=citadelStairCheek;
  const axis=width=>courtAxis+side*(width+span)/2;
  const last=stairSections.at(-1);
  for(const {top,bottom,topWidth,width} of stairSections) {
    const a=axis(topWidth),b=axis(width);
    const strip=(u,v,rise,drop,color)=>{
      polygon(g,color,[[a+side*u,top-rise],[a+side*v,top-drop],
        [b+side*v,bottom-drop],[b+side*u,bottom-rise]]);
    };
    strip(-span/2,span/2,1,1,'#213b47');
    strip(-5,5,4,4,'#819585');
    strip(-5,-3,4,7,'#425e5d');
    strip(-3,3,7,7,'#506f69');
    const x=(a+b)/2,y=(top+bottom)/2;
    if(bottom-top>22) {
      pixel(g,x-2,y-13,5,9,ink);
      pixel(g,x-1,y-13,3,8,'#92a994');
    }
    strip(-4,4,11,11,'#1a3945');
    strip(-5,-4,11,15,ink);
    strip(-4,4,15,15,'#9fb49b');
    strip(-3,3,15,15,'#527971');
    strip(-1,0,15,15,gold);
    outline(g,[[a-side*4,top-15],[b-side*4,bottom-15]],'#e5d49f',1,false);
  }
  stairPost(g,axis(stairSections[0].topWidth),stairSections[0].top,true);
  for(const {top,bottom,topWidth,width} of citadelLandings) {
    stairPost(g,axis((topWidth+width)/2),(top+bottom)/2,false);
  }
  stairPost(g,axis(last.width),last.bottom-2,true);
}

export function drawCitadelGround(ctx) {
  lowerRampart(ctx);
  for(const side of [-1,1]) upperRampart(ctx,side);
  const x=courtAxis,door=citadelView.doorY;
  polygon(ctx,'#ad9e74',[[x-61,door-4],[x+61,door-4],[x+widthAtTop,door],[x-widthAtTop,door]]);
  drawStairFootShadow(ctx,citadelFlights.at(-1),citadelStairCheek,stairStone);
  const random=randomFrom(71831);
  for(const section of stairSections) {
    if(section.run) drawMasonryFlight(ctx,section,stairStone,random);
    else landing(ctx,section);
  }
  runner(ctx);
  for(const {top,bottom,topWidth,width} of stairSections) {
    for(const side of [-1,1]) {
      const a=x+side*topWidth/2,b=x+side*width/2;
      polygon(ctx,'#11263577',[[a+side*10,top],[b+side*10,bottom],
        [b-side*6,bottom],[a-side*6,top]]);
    }
  }
  const {top,bottom,topWidth}=citadelFlights[0];
  const shine=ctx.createLinearGradient(0,top,0,bottom);
  shine.addColorStop(0,'#ffc98140');
  shine.addColorStop(.55,'#f6b86b20');
  shine.addColorStop(1,'#e6a75400');
  polygon(ctx,shine,[[x-33,top],[x+33,top],[x+topWidth/2-12,bottom],[x-topWidth/2+12,bottom]]);
}

// The front panels echo the peaks in the courtyard medallion. Curved bronze
// fillets join the mountain silhouette to the recess on each side.
function relief(g,x,y,half,peaks) {
  g.save();
  g.translate(x,y);
  const rim=beveled(0,0,half,12,5);
  polygon(g,ink,rim);
  outline(g,rim,'#92ad99',1.1);
  polygon(g,'#295258',beveled(0,1,half-3,9,3));
  outline(g,beveled(0,0,half-2,10,4),gold,1);
  mirrored(g,()=>{
    const k=half/36;
    g.scale(k,1);
    g.beginPath();
    g.moveTo(3,3);
    g.bezierCurveTo(11,7,14,-5,22,-5);
    g.bezierCurveTo(29,-5,28,3,22,2);
    g.bezierCurveTo(18,1,20,-3,23,-2);
    g.moveTo(13,5);
    g.bezierCurveTo(20,3,26,9,31,-2);
    g.strokeStyle=ink;g.lineWidth=2.7;g.stroke();
    g.strokeStyle='#d8bf82';g.lineWidth=1;g.stroke();
  });
  if(peaks) {
    const range=[[-15,5],[-9,-2],[-6,0],[0,-8],[5,-2],[8,-4],[15,5]];
    polygon(g,'#1a3845',range);
    polygon(g,'#96c2a6',[[0,-8],[-9,5],[-2,2]]);
    polygon(g,'#579d8b',[[8,-4],[3,4],[10,3]]);
    outline(g,range,glint,1,false);
    outline(g,[[-14,5],[-5,5],[0,3],[4,5],[14,5]],jade,1,false);
  } else jewel(g,0,0,5,7,jade);
  g.restore();
}

const lampY=corniceTop[5][1]-4;
const lamps=[-430,-119,119,430];
function terraceLamp(g,x) {
  g.save();
  g.translate(x,lampY);
  stoneCourse(g,0,10,6,3,0,4,basalt);
  stoneCourse(g,0,8,5,2,4,7,bronze);
  polygon(g,ink,beveled(0,-16,8,11,3));
  for(const s of [-1,1]) {
    pixel(g,s*7-1,-25,2,18,gold);
    outline(g,[[0,-22],[s*5,-18],[s*5,-14],[0,-10]],'#6ba88e',1,false);
  }
  diamond(g,0,-16,4,7,jade);
  diamond(g,0,-16,2,4,'#fcffda');
  const roof=[[-12,-28],[-8,-27],[-3,-31],[0,-35],[3,-31],[8,-27],[12,-28],[9,-23],[-9,-23]];
  polygon(g,ink,roof);
  outline(g,roof,gold,1.25);
  for(const u of [-6,-3,0,3,6]) outline(g,[[u,-25],[u*.43,-30]],'#71a996',1,false);
  diamond(g,0,-34,2,3,glint);
  g.restore();
}

function carvings(g) {
  g.lineCap=g.lineJoin='round';
  mirrored(g,()=>{
    const door=citadelView.doorY;
    for(const [left,right,y] of [[70,225,door],[249,355,415],[388,442,398]]) balustrade(g,left,right,y);
    for(const [u,y] of [[109,door],[218,door],[255,415],[349,415],[391,398],[443,398]]) {
      jewel(g,u,y+21,3,6,jade);
    }
    relief(g,168,door+22,37,true);
    relief(g,302,437,36,false);
    relief(g,417,420,17,false);
    const panelY=(wallTop[5][1]+wallBase[5][1])/2;
    for(const x of [172,280,382]) relief(g,x,panelY,34,x===280);
    for(const x of [119,226,334,430]) {
      polygon(g,ink,beveled(x,521,5,15,4));
      outline(g,beveled(x,521,5,15,4),gold,.95);
      jewel(g,x,521,3,8,jade);
    }
  });
  for(const x of lamps) terraceLamp(g,x);
  // Draw over the doorway sill so the two upper posts stay visible.
  g.save();
  g.translate(-courtAxis,0);
  for(const side of [-1,1]) stairRail(g,side);
  g.restore();
}

let facing;
export function drawCitadelRails(ctx,time=0,reduced=false) {
  // This layer is composited above the hall. The terrain worker only paints
  // the masonry below it, so it never needs a browser canvas.
  const top=368,w=912,h=citadelFlights.at(-1).bottom+4-top;
  if(!facing) {
    facing=canvas(w*2,h*2);
    const g=facing.getContext('2d');
    g.setTransform(2,0,0,2,w,-top*2);
    carvings(g);
  }
  ctx.save();
  ctx.translate(courtAxis,0);
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(facing,-w/2,top,w,h);
  for(const x of lamps) {
    const pulse=reduced?0:Math.sin(time*1.7+x)*.7+Math.sin(time*2.4+x*.26)*.3;
    wash(ctx,x,lampY-16,17+2*pulse,19+3*pulse,'#40ffcf72');
    if(!reduced) for(let i=0;i<3;i++) {
      const age=(time*.36+x*.013+i/3+8)%1;
      const u=x+Math.sin(age*4+x+i)*9,size=Math.sin(age*Math.PI);
      diamond(ctx,u,lampY-18-24*age,size,size*1.6,'#defedf');
    }
  }
  ctx.restore();
}
