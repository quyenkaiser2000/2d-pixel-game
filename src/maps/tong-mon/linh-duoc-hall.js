import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beam,column,frontRect,paintTextureSample,slab} from './architecture-materials.js';
import {herbHallCheek,herbHallCrownRoof,herbHallFlights,herbHallHeight,herbHallPlan,
  herbHallView} from './herb-hall-layout.js';
import {paintHerbCrown} from './herb-crown.js';
import {beveled,contour,diamond,outline,path,wash} from './inlay-art.js';
import {jewel,stoneCourse} from './seal-stone-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

const shadow='#1a302d',gold='#c89d55',gilt='#f1d39a',ivory='#fff0c6',jade='#326959',sap='#a8cc8d';
const limestone={edge:'#5d5c4b',dark:'#7e826c',face:'#aaa68a',light:'#ddd5b5',trim:'#f5e4bb'};
const footing={edge:'#343d34',dark:'#55604f',face:'#75816c',light:'#aea98a',trim:'#d9ce9f'};
const marble={edge:'#5d6258',dark:'#8a8f78',face:'#c5bd9e',light:'#f2e5bd',trim:'#ead194'};
const bronze={edge:'#392e22',dark:'#68513b',face:'#9e754a',light:'#d4a76a',trim:gilt};
const jadeWood={edge:'#172c2b',dark:'#31463a',face:'#4e7160',light:'#8ca88a',trim:gilt};
const seat=['#5d654f','#ada687','#3f4940','#c9c4a4','#ecdbad'];
const gilded=['#896442','#ca9c5d','#5c4730','#d4b978','#fff0b5'];

function leaf(ctx,x,y,span,rise,tone,shine=gilt) {
  const blade=[[x,y],[x+span*.12,y-rise*.62],[x+span*.64,y-rise*.86],
    [x+span,y-rise],[x+span*.78,y-rise*.45],[x+span*.42,y-rise*.04]];
  polygon(ctx,tone,blade);
  outline(ctx,[[x,y],[x+span*.45,y-rise*.42],[x+span,y-rise]],shine,.7,false);
}

function sprig(ctx,x,y,scale,palette=[sap,gilt]) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  const [blade,vein]=palette;
  outline(ctx,[[0,2],[-.5,-3],[1,-8],[.4,-14]],vein,1.05,false);
  leaf(ctx,0,0,-6,6,blade,vein);
  leaf(ctx,0,-3,7,6,blade,vein);
  leaf(ctx,.5,-6,-4.5,6,blade,vein);
  leaf(ctx,.8,-9,4.1,4.8,blade,vein);
  leaf(ctx,.6,-11,-1,5,blade,vein);
  ctx.restore();
}

function floralBadge(ctx,x,y,r) {
  ellipse(ctx,shadow,x,y,r+1,r*.72+1);
  ellipse(ctx,gold,x,y,r,r*.72);
  ellipse(ctx,'#254e40',x,y,r-1.3,r*.72-1.3);
  sprig(ctx,x,y+r*.34,r*.077);
}

// The gilt branches follow the curved tile field and curl into the centre
// of the fascia. The pendants hang vertically from its underside.
function lotusEave(ctx,surface,width) {
  const main=width>200;
  const [mid,hem]=surface(.5,1);
  for(const side of [-1,1]) {
    const spine=Array.from({length:16},(_,i)=>surface(.5+side*.335,i/15));
    outline(ctx,spine.map(([x,y])=>[x+1.25,y+1]),'#071f20a8',3.1,false);
    outline(ctx,spine,'#234139',3.6,false);
    outline(ctx,spine,'#ca924f',1.9,false);
    outline(ctx,spine.map(([x,y])=>[x-.48,y]),'#ffeba9',.75,false);
    const [px,py]=surface(.5+side*.452,1);
    ctx.save();
    ctx.translate(px,py+3);
    ctx.scale(main?1:.78,main?1:.78);
    outline(ctx,[[0,0],[0,11]],'#293426',2.6,false);
    outline(ctx,[[0,0],[0,10]],gilt,.85,false);
    ellipse(ctx,'#8c5932',0,1,2.6,1.75);
    ellipse(ctx,gilt,-.4,.55,1.5,1);
    jewel(ctx,0,10,2.7,4.3,'#a2f4cb');
    diamond(ctx,0,17,1.4,4.2,'#79c3a2');
    wash(ctx,0,12,9,14,'#81edb964');
    ctx.restore();
  }
  ctx.save();
  ctx.translate(mid,hem);
  const scale=main?1:.69;
  ctx.scale(scale,scale);
  ctx.lineJoin='round';
  for(const side of [-1,1]) {
    ctx.save();
    ctx.scale(side,1);
    const branch=[[0,0],[6,-6],[12,-8],[20,-6],[28,-4],[34,-6],[35,-9],[32,-10],[31,-8]];
    for(const [tone,w] of [[shadow,4.25],['#b47b40',2.8],[gilt,1.1]]) {
      contour(ctx,branch);
      ctx.strokeStyle=tone;
      ctx.lineWidth=w;
      ctx.stroke();
    }
    leaf(ctx,8,-6,7,-3,'#81a070');
    leaf(ctx,13,-8,10,4,'#598963');
    leaf(ctx,23,-5,5,4,'#7f9963');
    const petal=[[0,0],[4,-8],[12,-12],[9,-4],[4,0]];
    polygon(ctx,'#245649',petal);
    outline(ctx,petal,gold,1.3);
    outline(ctx,[[2,-2],[9,-9]],'#afcf94',1,false);
    ctx.restore();
  }
  for(const [r,h,c] of [[6.8,12,shadow],[5.7,10.7,gold],[4.6,9,'#136355'],[2.7,5.7,'#b7efbf']])
    diamond(ctx,0,-6,r,h,c);
  wash(ctx,0,-6,14,17,'#9bffb25e');
  ctx.restore();
}

function roofTrim(ctx,surface,width) {
  const course=depth=>Array.from({length:45},(_,i)=>surface(i/44,depth));
  for(const depth of [.29,.57,.81]) {
    const band=course(depth);
    outline(ctx,band,'#0e322dba',1.35,false);
    outline(ctx,band.map(([x,y])=>[x,y+.82]),'#91d5b79c',.7,false);
  }
  const rail=course(.92);
  const lower=course(.974);
  polygon(ctx,'#173531',[...rail,...lower.slice().reverse()]);
  outline(ctx,rail,gold,1.1,false);
  outline(ctx,lower,gilt,.7,false);
  for(let i=1,n=Math.floor(width/9);i<n;i++) {
    const [x,y]=surface(i/n,.956);
    if(i%2) leaf(ctx,x-1.8,y+1.7,3.7,2,'#6b9d77',gilt);
    else diamond(ctx,x,y+.9,1.5,1.12,gold);
  }
  // Caps overlap the fascia return, leaving a dark recess under the nose.
  for(const u of [.12,.27,.73,.88]) {
    const [x,y]=surface(u,1);
    polygon(ctx,'#3a3d2e',[[x-3.5,y+3],[x+3.5,y+3],[x+2,y+8],[x-2,y+8]]);
    outline(ctx,[[x-3.5,y+3],[x-2,y+7.8],[x+2,y+7.8]],gold,.8,false);
    diamond(ctx,x,y+5,1.5,1.8,'#88a67c');
  }
  if(width>120) lotusEave(ctx,surface,width);
}

const roofMaterial={
  glaze:[
    {bands:['#317066','#30605a','#204e48','#183b39','#102f30'],texture:.16},
    {bands:['#71b097','#589a83','#3c806c','#2d655c','#17463f'],texture:.19},
    {bands:['#296664','#1b5250','#144442','#0c3537','#092e31'],texture:.13},
    {bands:['#2b776d','#45a58b','#358972','#236b60','#14534c','#0e3638'],texture:.16}
  ],
  tileSample:[.416,.172,.115,.151],highlights:'#b9dcc083',caps:['#1e3d36',gilt,'#689784'],gilt,
  curl:17,groove:'#0b2326de',glazeRim:'#befad0ad',frontTrim:roofTrim
};
const doorSample=[.406,.540,.181,.292];
const screenSample=[.177,.616,.099,.124];

const foundationStone={
  sun:['#a9aa8e','#a1a185','#b3b095','#9ca18b'],
  shade:['#5f7466','#657a6b','#6c816f','#71806d'],
  edge:'#364a3f',
  joint:'#536453'
};

// The faces share the height of the footing and the porch. Stone courses
// stay level along each turn, and only the near side reads as the lit front.
function foundationWall(ctx,project,from,to,low,high,front,random) {
  const dx=to[0]-from[0],dd=to[1]-from[1];
  const at=(t,z)=>project(from[0]+dx*t,from[1]+dd*t,z);
  const section=(l,r,b,t)=>[at(l,t),at(r,t),at(r,b),at(l,b)];
  const count=Math.max(1,Math.round(Math.hypot(dx,dd)/24));
  const palette=front?foundationStone.sun:foundationStone.shade;
  polygon(ctx,foundationStone.edge,section(0,1,low,high));
  const courses=Math.ceil((high-low)/10),rise=(high-low)/courses;
  for(let row=0;row<courses;row++) {
    const bottom=low+row*rise,top=bottom+rise;
    for(let j=0;j<=count;j++) {
      const start=(j-(row%2)*.5)/count,end=start+1/count;
      const l=Math.max(0,start),r=Math.min(1,end);
      if(r<=l) continue;
      const block=section(l,r,bottom+.35,top-.27);
      polygon(ctx,palette[Math.floor(random()*palette.length)],block);
      outline(ctx,block,foundationStone.joint,.52);
      if(front || row===courses-1)
        outline(ctx,[at(Math.min(r,l+.014),top-1.1),at(Math.max(l,r-.014),top-1.1)],'#e7d9af76',.62,false);
      if(random()<.34) {
        const t=l+(r-l)*(.18+.4*random()),z=bottom+rise*(.22+random()*.31);
        const [x,y]=at(t,z);
        pixel(ctx,x,y,1+random()*3,1,row?'#515d516b':'#45664c8e');
        if(!row) pixel(ctx,x+1,y-1,2,1,'#89956d92');
      }
    }
  }
  polygon(ctx,'#263a35a6',section(0,1,high-3,high));
  const [x,y]=at(0,low),[,top]=at(0,high);
  const aging=ctx.createLinearGradient(x,top,x,y);
  aging.addColorStop(0,'#59493600');
  aging.addColorStop(.52,'#5e654400');
  aging.addColorStop(1,'#364d3698');
  polygon(ctx,aging,section(0,1,low,high));
}

function foundationFootprint({left,right,back,front},doorWidth=0) {
  const half=doorWidth/2;
  return doorWidth?[
    {left,right:-half,back,front,cut:1},
    {left:half,right,back,front,cut:-1}
  ]:[{left,right,back,front,cut:0}];
}

function contactShadow(ctx,project,part,doorWidth) {
  const z=herbHallView.groundHeight;
  for(const {left,right,front,cut} of foundationFootprint(part,doorWidth)) {
    const [a,y]=project(left,front,z),[b]=project(right,front,z);
    const dark=ctx.createLinearGradient(0,y-2,0,y+15);
    dark.addColorStop(0,'#243528cf');
    dark.addColorStop(.36,'#26392d87');
    dark.addColorStop(.68,'#29433233');
    dark.addColorStop(1,'#2d433000');
    polygon(ctx,dark,[[a-3,y-3],[b+2,y-3],[b+(cut===1?0:11),y+11],[b+(cut===1?0:6),y+15],
      [a+(cut===-1?0:3),y+15]]);
  }
}

function foundationCarving(ctx,project,l,r,d) {
  const [a,y]=project(l,d,-20);
  const [b]=project(r,d,-20);
  const x=(a+b)/2,half=(b-a)/2-4;
  if(half<10) return;
  const bed=beveled(x,y,half,7.1,3.4);
  outline(ctx,bed,'#ece2b7',2.2);
  polygon(ctx,'#617968',bed);
  outline(ctx,bed,'#394f46',1.2);
  outline(ctx,beveled(x,y,half-2.1,5.3,2.5),'#babe95',.84);
  for(const s of [-1,1]) {
    const vine=[[3,0],[6,-2.5],[half*.45,-2.5],[half*.61,.4],[half*.77,1.9],[half*.8,-.8]];
    outline(ctx,vine.map(([u,v])=>[x+s*u,y+v]),'#d7c88e',.85,false);
    if(half>20) leaf(ctx,x+s*7,y-1,s*6,-4,'#a8b08a','#cdd2a8');
  }
  diamond(ctx,x,y,4.4,4.5,'#36574a');
  diamond(ctx,x,y,3.2,3.4,gilt);
  diamond(ctx,x,y,2,2.3,'#8cbd8d');
}

function supportedFloor(ctx,project,part,doorWidth=0) {
  const low=herbHallView.groundHeight;
  for(const {left,right,back,front,cut} of foundationFootprint(part,doorWidth)) {
    const bevel=3;
    const random=randomFrom(Math.round((left+205)*97+front*31));
    slab(ctx,project,left-(cut===-1?0:1.5),right+(cut===1?0:1.5),back,front+1.5,low,low+5,footing,bevel);
    const l=left+1.4,r=right-1.4,d=front-.65;
    foundationWall(ctx,project,[r,back+bevel],[r,d-bevel],low+5,-6,false,random);
    foundationWall(ctx,project,[r,d-bevel],[r-bevel,d],low+5,-6,false,random);
    foundationWall(ctx,project,[l,back+bevel],[l,d-bevel],low+5,-6,false,random);
    foundationWall(ctx,project,[l,d-bevel],[l+bevel,d],low+5,-6,true,random);
    foundationWall(ctx,project,[l+bevel,d],[r-bevel,d],low+5,-6,true,random);
    foundationCarving(ctx,project,l+bevel+3,r-bevel-3,d);
    // Short pilasters return the column loads to the base course.
    for(const x of [l+3.4,r-3.4]) {
      slab(ctx,project,x-2.5,x+2.5,d-1,d+1.9,low+5,-6,limestone,1);
      slab(ctx,project,x-3.1,x+3.1,d-1,d+2.6,low+5,low+9,footing,1);
    }
    // The coping returns into the walkway and casts its own narrow shadow.
    slab(ctx,project,left,right,back,front,-6,-3,footing,bevel);
    slab(ctx,project,left,right,back,front,-3,0,limestone,bevel);
    const frontLine=[project(l+2,d+.57,-4.15),project(r-2,d+.57,-4.15)];
    outline(ctx,frontLine,'#e7d0a18c',.8,false);
  }
}

function texturePanel(ctx,project,texture,sample,left,right,d,low,high,opacity) {
  if(!texture) return;
  const [x,y]=project(left,d,high),[end,bottom]=project(right,d,low);
  ctx.save();
  ctx.globalAlpha*=opacity;
  paintTextureSample(ctx,texture,sample,x,y,end-x,bottom-y);
  ctx.restore();
}

function gourd(ctx,x,y,r,tone,light) {
  ellipse(ctx,'#283630c5',x,y+1,r+1,r*.42);
  ellipse(ctx,tone,x,y-r*.38,r,r*.84);
  ellipse(ctx,tone,x,y-r*1.38,r*.62,r*.63);
  ellipse(ctx,light,x-r*.24,y-r*.53,r*.37,r*.55);
  ellipse(ctx,light,x-r*.16,y-r*1.43,r*.24,r*.35);
  ellipse(ctx,gold,x,y-r*.95,r*.67,r*.19);
  pixel(ctx,x-r*.14,y-r*2.34,1,r*.6,'#8d7147');
}

function windowBay(ctx,project,texture,x,d,z,half,height,index) {
  const [px,b]=project(x,d,z);
  const w=half*2,h=height*.79;
  const glass=[[px-half,b],[px-half,b-h*.69],[px-half*.65,b-h*.86],[px,b-h],
    [px+half*.65,b-h*.86],[px+half,b-h*.69],[px+half,b]];
  polygon(ctx,shadow,glass);
  const glow=ctx.createLinearGradient(px,b-h,px,b);
  glow.addColorStop(0,'#425445');
  glow.addColorStop(.43,index%3===1?'#dfb66e':'#ddb97a');
  glow.addColorStop(.77,index%3===1?'#ffeac5':'#fbd69a');
  glow.addColorStop(1,'#8e6f43');
  ctx.save();
  path(ctx,glass);
  ctx.clip();
  pixel(ctx,px-half,b-h,w,h,glow);
  texturePanel(ctx,project,texture,screenSample,x-half,x+half,d,z,z+height,.2);
  for(const level of [.17,.51]) {
    const shelf=b-h*level;
    pixel(ctx,px-half,shelf,w,1.5,'#665138');
    pixel(ctx,px-half,shelf+.3,w,1,'#947449');
    for(const shift of [-.60,.23,.67]) {
      const jar=px+half*shift;
      const size=Math.max(1.1,1.5+(1+shift)*(index%3)*.25);
      ellipse(ctx,'#645c3b',jar,shelf-size*.7,size,size*.84);
      pixel(ctx,jar-.5,shelf-size*1.6,2,1,'#998964');
      pixel(ctx,jar-.65,shelf-size*1.04,1,1,'#ffe2a4a8');
    }
  }
  for(const s of [-1,1]) {
    outline(ctx,[[px+s*half*.45,b],[px+s*half*.45,b-h*.8],[px,b-h]],'#354b3d',1.1,false);
    outline(ctx,[[px+s*half,b-h*.55],[px+s*half*.45,b-h*.74],[px,b-h*.55]],'#794e30',.9,false);
  }
  pixel(ctx,px-.5,b-h,1,h,'#493f2e');
  ctx.restore();
  outline(ctx,glass,'#172b21',2.45);
  outline(ctx,glass.slice(1,-1),gilt,1.1,false);
  pixel(ctx,px-half-2,b,w+4,1.8,'#d4ba8f');
  pixel(ctx,px-half-2,b+1.8,w+4,2.2,'#263d30');
  wash(ctx,px,b-h*.35,half*1.65,h*.95,'#ffc3605c');
}

function pillar(ctx,project,x,d,z,height,half) {
  column(ctx,project,x,d,z,height,half,marble,footing);
  const [px,py]=project(x,d,z+height*.55);
  const shaft=[[x-half+.8,z+7],[x+half-.9,z+7],[x+half*.82-.9,z+height-8],[x-half*.82+.8,z+height-8]];
  const polish=ctx.createLinearGradient(px-half,0,px+half,0);
  for(const [u,tone] of [[0,'#647867'],[.22,'#e4d6ad'],[.36,'#fff0c7'],[.61,'#cfcdad'],[1,'#586e60']])
    polish.addColorStop(u,tone);
  polygon(ctx,polish,shaft.map(([u,v])=>project(u,d,v)));
  if(height>42) {
    slab(ctx,project,x-half-.5,x+half+.5,d-1,d+1,z+7,z+10,bronze,1);
    slab(ctx,project,x-half,x+half,d-1,d+1,z+height-12,z+height-8,jadeWood,1);
    for(const h of [12,height-14])
      outline(ctx,[project(x-half+.8,d,z+h),project(x+half-.8,d,z+h)],gold,1.1,false);
    floralBadge(ctx,px,py,half-.85);
  }
}

function brackets(ctx,project,x,d,z) {
  const [px,py]=project(x,d,z);
  for(const s of [-1,1]) {
    const corbel=[[px,py+8],[px+s*3.2,py+7],[px+s*6,py+2],[px+s*9,py+2],
      [px+s*10,py-2],[px+s*2,py-2]];
    polygon(ctx,'#3d5446',corbel);
    outline(ctx,corbel,gold,.8,false);
    pixel(ctx,px+s*4-1,py+1,3,1,gilt);
  }
}

function chamber(ctx,project,texture,part,z,height,bays,{entry=false,recess=0}={}) {
  const {left,right,back,front:d}=part,width=(right-left)/bays;
  const screenDepth=d-recess;
  slab(ctx,project,left-2,right+2,back,d+2,z-5,z,limestone);
  slab(ctx,project,left-1,right+1,back,screenDepth,z,z+height-4,jadeWood);
  frontRect(ctx,project,left,right,screenDepth+.3,z+4,z+height-5,'#2c4c40');
  if(recess) {
    // Flagstones and dark returns separate the gallery columns from its walls.
    const floor=[[left,screenDepth,z],[right,screenDepth,z],[right,d+2,z],[left,d+2,z]].map(p=>project(...p));
    polygon(ctx,'#627964',floor);
    outline(ctx,[floor[0],floor[1]],'#263c30',1.25,false);
    outline(ctx,[floor[3],floor[2]],'#dbd1ad',.95,false);
    for(let x=left+width/2;x<right;x+=width)
      outline(ctx,[project(x,screenDepth,z),project(x,d+2,z)],'#354a40',.8,false);
    for(const [x,c] of [[left,'#536956'],[right,'#263b32']])
      polygon(ctx,c,[[x,screenDepth,z],[x,d,z],[x,d,z+height-6],[x,screenDepth,z+height-6]].map(p=>project(...p)));
  }
  for(let i=0;i<bays;i++) {
    const x=left+(i+.5)*width;
    if(entry && i===Math.floor(bays/2)) continue;
    windowBay(ctx,project,texture,x,screenDepth+.8,z+height*.15,Math.min(15,width*.34),height*.62,i);
  }
  if(recess) {
    const [x,top]=project(left,screenDepth,z+height-6);
    const [rightX,bottom]=project(right,screenDepth,z+10);
    const shade=ctx.createLinearGradient(0,top,0,bottom);
    shade.addColorStop(0,'#142522d9');
    shade.addColorStop(.6,'#14252254');
    shade.addColorStop(1,'#14252205');
    pixel(ctx,x,top,rightX-x,bottom-top,shade);
  }
  const axes=Array.from({length:bays+1},(_,i)=>i===0?left+4:i===bays?right-4:left+i*width);
  for(const x of axes) pillar(ctx,project,x,d+2,z,height,height>65?5.8:3.8);
  beam(ctx,project,left-2,right+2,d+3,z+height-5,axes,bronze);
  for(const x of axes) brackets(ctx,project,x,d+4,z+height-5);
  const [x,y]=project(left,d,z+height);
  const [rightX]=project(right,d,z+height);
  const shadowPaint=ctx.createLinearGradient(0,y,0,y+Math.min(height*.39,26));
  shadowPaint.addColorStop(0,'#112622e8');
  shadowPaint.addColorStop(1,'#10232200');
  pixel(ctx,x,y,rightX-x,Math.min(height*.39,26),shadowPaint);
}

function door(ctx,project,texture) {
  const [x,y]=project(0,0,0);
  const frame=beveled(x,y-28,26,28,8);
  const inset=beveled(x,y-28,21,26,7);
  polygon(ctx,'#152d2b',frame);
  outline(ctx,frame,'#29352c',5);
  outline(ctx,frame,gold,2.7);
  outline(ctx,frame,gilt,.92);
  const glass=ctx.createLinearGradient(x-23,y,x+23,y-55);
  glass.addColorStop(0,'#2d5345');
  glass.addColorStop(.51,'#579078');
  glass.addColorStop(1,'#284d42');
  polygon(ctx,glass,inset);
  ctx.save();
  path(ctx,inset);
  ctx.clip();
  texturePanel(ctx,project,texture,doorSample,-21,21,0,2,68,.18);
  for(const side of [-1,1]) {
    const u=x+side*10.2;
    polygon(ctx,'#243d32',beveled(u,y-25,8.5,19.5,3.5));
    outline(ctx,beveled(u,y-25,8.4,19.4,3.5),gold,1);
    ovalVine(ctx,u,y-13,side);
    ellipse(ctx,gilt,x+side*4.6,y-23,1.5,2);
  }
  pixel(ctx,x-1,y-54,2,54,'#24362e');
  outline(ctx,[[x,y-44],[x,y-2]],'#ffe9a3',1.12,false);
  wash(ctx,x,y-20,14,31,'#ffbd5c70');
  ctx.restore();
  polygon(ctx,'#ded2ad',[[x-26,y-1],[x+26,y-1],[x+25,y+1.8],[x-25,y+1.8]]);
  outline(ctx,[[x-25,y+1.8],[x+25,y+1.8]],'#42564a',1,false);
  floralBadge(ctx,x,y-48,5.5);
}

function ovalVine(ctx,x,y,side) {
  const vine=[[x,y],[x+side*4.7,y-7],[x+side*2.6,y-15],
    [x-side*3.7,y-21],[x,y-29]];
  outline(ctx,vine,gold,1.15,false);
  leaf(ctx,x+side*4,y-7,-side*7,8,'#75996c');
  leaf(ctx,x+side*3,y-15,side*5,7,'#98ac83');
  leaf(ctx,x-side*3.2,y-20,-side*5,6,'#75996c');
  diamond(ctx,x,y-28,1.4,2.8,ivory);
}

function silk(ctx,x,y,side) {
  const body=[[x-11,y],[x+11,y],[x+10,y+31],[x+12,y+56],
    [x+1,y+63],[x-10,y+56],[x-11,y+28]];
  polygon(ctx,'#122924a9',body.map(([u,v])=>[u+3,v+3]));
  const linen=ctx.createLinearGradient(x-11,y,x+11,y-.5);
  for(const [u,tone] of [[0,'#baaf81'],[.14,'#fceabe'],[.25,'#dbcca0'],[.48,'#fff3ce'],
    [.7,'#eee9c1'],[.81,'#c4bb91'],[.95,'#eddcb1'],[1,'#979a73']]) linen.addColorStop(u,tone);
  polygon(ctx,linen,body);
  outline(ctx,body,'#645a3b',1.25);
  const hem=[[x-9,y+1],[x-8,y+54],[x+1,y+60],[x+10,y+54],[x+9,y+1]];
  outline(ctx,hem,jade,2.6,false);
  outline(ctx,hem,gilt,.8,false);
  pixel(ctx,x-14,y,28,2,bronze.edge);
  pixel(ctx,x-12,y,24,1,gilt);
  floralBadge(ctx,x,y+19,8.7);
  sprig(ctx,x+side*.5,y+51,1.08,['#316656','#ab8e49']);
  for(const h of [30,55]) diamond(ctx,x+1,y+h,1.75,2,gold);
  for(const u of [-10,12]) {
    pixel(ctx,x+u,y+56,1,5,bronze.dark);
    diamond(ctx,x+u,y+62,1.45,3,gold);
  }
}

function palaceLamp(ctx,x,y,size) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size,size);
  outline(ctx,[[0,-11],[-.5,-7],[0,-4]],shadow,2,false);
  pixel(ctx,-.5,-10,1,6,gilt);
  wash(ctx,0,6,26,33,'#ffae48d6');
  const frame=beveled(0,5,6.8,9.6,3.3);
  const paper=ctx.createRadialGradient(-1,4,.3,0,5,11);
  paper.addColorStop(0,'#ffffe9');
  paper.addColorStop(.46,'#fff3b3');
  paper.addColorStop(.78,'#ffb451');
  paper.addColorStop(1,'#c4682f');
  polygon(ctx,paper,frame);
  outline(ctx,frame,'#553821',1.7);
  for(const s of [-1,1]) {
    outline(ctx,[[s*2,-4],[s*3.6,-1],[s*3.6,11],[s*2,14]],'#d78338',.85,false);
    polygon(ctx,s<0?'#598a74':'#214b41',[[0,-9],[s*8,-4],[0,-3]]);
  }
  outline(ctx,[[-8,-4],[0,-3],[8,-4]],gilt,1.5,false);
  ellipse(ctx,'#6a482e',0,14.4,4.4,1.7);
  ellipse(ctx,gilt,0,13.7,3.6,1.05);
  pixel(ctx,0,15,1,5,'#7d5838');
  diamond(ctx,0,21,1.8,4,gold);
  wash(ctx,0,4,12,16,'#ffefa463');
  ctx.restore();
}

function apothecaryRack(ctx,project,left,right,d,z) {
  const [a,y]=project(left,d,z);
  const [b]=project(right,d,z);
  const width=b-a;
  polygon(ctx,'#1c2d2c7d',[[a-2,y-1],[b+1,y-1],[b+5,y+3],[a+1,y+4]]);
  for(const x of [a,b-2]) pixel(ctx,x,y-16,2.5,17,bronze.dark);
  for(const top of [y-20,y-8]) {
    pixel(ctx,a-1,top,width+2,3,bronze.dark);
    pixel(ctx,a-1,top,width+2,1,gilt);
    for(let x=a+4;x<b-2;x+=7)
      gourd(ctx,x,top-.25,x%2?2.65:2.2,top===y-20?'#4d7364':'#966441',top===y-20?'#a1b190':'#d4aa68');
  }
}

function finial(ctx,x,y,scale) {
  ctx.save();
  ctx.translate(x,y+1);
  ctx.scale(scale,scale);
  stoneCourse(ctx,0,12,5,3,0,2,gilded);
  stoneCourse(ctx,0,9,4,2,2,5,seat);
  ellipse(ctx,'#285447',0,-5,6,2.2);
  wash(ctx,0,-9,17,17,'#a3ffba6c');
  gourd(ctx,0,-5,4.5,'#75ad82','#e2faca');
  for(const s of [-1,1]) leaf(ctx,s,-5,s*9,6.5,'#527b62');
  ctx.restore();
}

function nameCrest(ctx,x,y,paintSign) {
  const plaque=beveled(x,y+1,45,11,5.5);
  polygon(ctx,'#202c23',plaque);
  outline(ctx,plaque,gold,2.25);
  outline(ctx,beveled(x,y+1,42,9,5),gilt,.8);
  for(const s of [-1,1]) {
    outline(ctx,[[x+s*35,y-8],[x+s*45,y-12],[x+s*45,y-15],[x+s*40,y-15]],gold,1.5,false);
    leaf(ctx,x+s*37,y-5,s*14,10,'#61896c');
  }
  floralBadge(ctx,x,y-12,8.8);
  paintSign(x,y-8);
}

function porchHandrails(ctx,project) {
  const upper=herbHallFlights[0];
  const end=upper.bottom-herbHallView.doorY;
  const width=upper.width/2+herbHallCheek*.5,top=upper.topWidth/2+herbHallCheek*.5;
  for(const side of [-1,1]) {
    const a=project(side*top,1,10);
    const b=project(side*width,(end-1)/herbHallView.depthScale,10);
    outline(ctx,[a,b],'#324b3e',5.2,false);
    outline(ctx,[a,b],'#a9b194',3,false);
    outline(ctx,[[a[0],a[1]-1],[b[0],b[1]-1]],gilt,.95,false);
    for(const u of [0,.5,1]) {
      const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u;
      pixel(ctx,x-2,y-1,4.3,10,'#677a6b');
      pixel(ctx,x-1,y,1,9,'#c8c2a3');
      if(u===.5) continue;
      ctx.save();
      ctx.translate(x,y+9);
      stoneCourse(ctx,0,6.3,4.6,2.3,0,2,seat);
      stoneCourse(ctx,0,4.4,3.6,1.6,2,10,seat);
      stoneCourse(ctx,0,5.5,4.1,2.1,10,13,gilded);
      jewel(ctx,0,-14,2.4,3,'#b9dfa3');
      ctx.restore();
    }
  }
}

export function paintHerbHall(ctx,texture,item,paintSign) {
  const {doorY,depthScale,heightScale}=herbHallView;
  const project=(x,d,z)=>[item.width/2+x*(1+Math.min(0,d)*.00047),
    herbHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  const {main,wings,towers}=herbHallPlan;
  const roof=dimensions=>drawProjectedRoof(ctx,project,texture,dimensions,roofMaterial);
  for(const part of [...wings,...towers,main]) contactShadow(ctx,project,part,part===main?herbHallFlights[0].topWidth:0);

  // Recess the connecting galleries behind the pavilions and the main portico.
  for(const wing of wings) {
    supportedFloor(ctx,project,wing);
    chamber(ctx,project,texture,wing,0,58,3,{recess:13});
    roof({left:wing.left-12,right:wing.right+12,front:wing.front+10,back:wing.back-12,eave:61,rise:22,hip:20});
  }
  for(const tower of towers) {
    supportedFloor(ctx,project,tower);
    chamber(ctx,project,texture,tower,0,68,1,{recess:6});
    const axis=(tower.left+tower.right)*.5;
    palaceLamp(ctx,...project(axis,tower.front+4,57),.83);
    roof({left:tower.left-8,right:tower.right+8,front:tower.front+11,back:tower.back-10,eave:71,rise:21,hip:20});
    const upper={left:tower.left+3,right:tower.right-3,front:tower.front-14,back:tower.back+6};
    chamber(ctx,project,texture,upper,81,34,1);
    roof({left:upper.left-7,right:upper.right+7,front:upper.front+8,back:upper.back-13,
      eave:118,rise:22,hip:19});
    finial(ctx,...project(axis,(upper.front+upper.back-5)*.5,140),.67);
  }

  supportedFloor(ctx,project,main,herbHallFlights[0].topWidth);
  chamber(ctx,project,texture,main,0,93,3,{entry:true});
  door(ctx,project,texture);
  for(const side of [-1,1]) {
    silk(ctx,...project(side*60,10,86),side);
    palaceLamp(ctx,...project(side*85,11,79),1.13);
    apothecaryRack(ctx,project,side<0?-95:72,side<0?-72:95,6,1);
  }
  roof({left:-114,right:114,front:17,back:-148,eave:98,rise:33,hip:41,backInset:7,gable:9});
  const [nameX,nameY]=project(0,19,85);
  nameCrest(ctx,nameX,nameY,paintSign);

  const second={left:-83,right:83,front:-29,back:-123};
  chamber(ctx,project,texture,second,108,34,5);
  roof({left:-95,right:95,front:-20,back:-135,eave:147,rise:28,hip:30,backInset:5});
  const attic={left:-62,right:62,front:-55,back:-114};
  chamber(ctx,project,texture,attic,156,29,3);
  const summit=roof(herbHallCrownRoof);
  paintHerbCrown(ctx,...summit);
  porchHandrails(ctx,project);
}
