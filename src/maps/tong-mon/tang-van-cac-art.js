import {detailLine,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {frontRect,paintTextureSample} from './architecture-materials.js';
import {libraryHallPlan,libraryHallView,libraryStairFlights} from './island-layout.js';
import {outline,path} from './inlay-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

export const libraryHallHeight=249;

export const libraryRoofMaterial={
  glaze:[
    {bands:['#51466d','#493e63','#453859','#403455','#3a304e','#34294a'],texture:.52},
    {bands:['#62527e','#5a4a78','#51446e','#4c3d65','#483757','#413251'],texture:.66},
    {bands:['#4b426d','#463961','#42355e','#3d3157','#382d50','#342945'],texture:.55},
    {bands:['#574973','#6b578d','#69588e','#604c81','#594675','#4c3c67'],texture:.87}
  ],
  tileSample:[.417,.447,.043,.030],
  highlights:'#d5bee78a',
  caps:['#483a58','#b6a0cb','#8f79aa']
};
const textures={
  vault:[.414,.486,.172,.344],
  fan:[.448,.167,.104,.095],
  shelves:[.166,.680,.049,.147],
  carving:[.171,.869,.075,.064],
  column:[.346,.545,.018,.204]
};
const stone={edge:'#443958',face:'#746585',pale:'#c6b5d0',bevel:'#dfcfde',shade:'#594969'};

function drawCoping(ctx,project,left,right,depth,z,width=3) {
  const front=depth+width;
  polygon(ctx,stone.pale,[[left,depth,z],[right,depth,z],[right,front,z],[left,front,z]]
    .map(p=>project(...p)));
  frontRect(ctx,project,left,right,front,z-2.5,z,'#92809f');
  const [ax,ay]=project(left,front,z),[bx,by]=project(right,front,z);
  detailLine(ctx,ax,ay,bx,by,stone.bevel);
}

function drawBase(ctx,project,texture,{left,right,front,back},posts,porch) {
  const base=libraryHallView.groundHeight;
  const spans=porch ? [[left,-porch.topWidth/2,left,-porch.width/2],
    [porch.topWidth/2,right,porch.width/2,right]] : [[left,right,left,right]];
  polygon(ctx,'#a599b2',[[left,back,0],[right,back,0],[right,front,0],[left,front,0]].map(p=>project(...p)));
  for(const [a,b,footL,footR] of spans) {
    ctx.save();
    path(ctx,[[a,front,4],[b,front,4],[footR,front+4,base],[footL,front+4,base]]
      .map(p=>project(...p)));
    ctx.clip();
    frontRect(ctx,project,a,b,front,base,0,stone.edge);
    frontRect(ctx,project,a+.75,b-.75,front,base+3,-2,stone.face);
    drawCoping(ctx,project,a,b,front,base+6,3);
    drawCoping(ctx,project,a,b,front,-4,2);
    drawCoping(ctx,project,a,b,front,0,4);
    for(let i=0;i<posts.length-1;i++) {
      const l=Math.max(a,posts[i]+4),r=Math.min(b,posts[i+1]-4);
      if(r-l<12) continue;
      const [x,y]=project(l,front,-10),[end,bottom]=project(r,front,base+9);
      const frame=[[x+2,y],[end-2,y],[end,y+2],[end,bottom-2],
        [end-2,bottom],[x+2,bottom],[x,bottom-2],[x,y+2]];
      polygon(ctx,stone.shade,frame);
      if(texture) paintTextureSample(ctx,texture,textures.carving,x+1,y+1,end-x-2,bottom-y-2);
      outline(ctx,frame,'#a198a9',.8);
    }
    for(const col of posts) {
      if(col<a || col>b) continue;
      frontRect(ctx,project,col-3.8,col+3.8,front+2,base+5,-3,'#a391b2');
      frontRect(ctx,project,col+1.5,col+3.8,front+2,base+5,-3,'#625173');
      drawCoping(ctx,project,col-4.4,col+4.4,front+2,base+7,1);
    }
    ctx.restore();
  }
}

function drawColumn(ctx,project,texture,x,depth,base,top,wide) {
  const height=top-base, radius=wide?3.8:2.5, block=Math.min(7,height*.20);
  const [lx,ty]=project(x-radius,depth,top-block),[rx,by]=project(x+radius,depth,base+block);
  const shaft=ctx.createLinearGradient(lx,0,rx,0);
  shaft.addColorStop(0,'#a395b3');
  shaft.addColorStop(.24,'#e4d6e5');
  shaft.addColorStop(.58,'#baabc8');
  shaft.addColorStop(1,'#685676');
  frontRect(ctx,project,x-radius-1,x+radius+1,depth,base+block,top-block,stone.edge);
  frontRect(ctx,project,x-radius,x+radius,depth,base+block,top-block,shaft);
  if(texture) {
    ctx.save();
    ctx.globalAlpha*=.56;
    paintTextureSample(ctx,texture,textures.column,lx+.6,ty+1,rx-lx-1.2,by-ty-2);
    ctx.restore();
  }
  for(const z of [base+block,top-block*.45]) {
    drawCoping(ctx,project,x-radius-1.8,x+radius+1.8,depth,z,1.7);
    frontRect(ctx,project,x-radius-1.5,x+radius+1.5,depth+1.7,z-3,z-2,'#cfac78');
  }
  frontRect(ctx,project,x-radius-2,x+radius+2,depth+2,base,base+block*.55,'#7e698e');
  drawCoping(ctx,project,x-radius-2,x+radius+2,depth+1,base+block*.58,2.1);
}

function arch(ctx,l,t,r,b) {
  const x=(l+r)/2, shoulder=t+(b-t)*.40;
  ctx.beginPath();
  ctx.moveTo(l,b);
  ctx.lineTo(l,shoulder);
  ctx.bezierCurveTo(l,t+(shoulder-t)*.39,x-(r-l)*.28,t,x,t);
  ctx.bezierCurveTo(x+(r-l)*.28,t,r,t+(shoulder-t)*.39,r,shoulder);
  ctx.lineTo(r,b);
  ctx.closePath();
}

function drawArch(ctx,project,texture,kind,left,right,depth,base,top) {
  const [l,t]=project(left,depth,top),[r,b]=project(right,depth,base);
  arch(ctx,l-1.4,t-1,r+1.4,b+1);
  ctx.fillStyle='#caa87b';
  ctx.fill();
  arch(ctx,l,t+1,r,b);
  ctx.fillStyle=kind==='fan'?'#916688':'#463754';
  ctx.fill();
  if(texture) {
    ctx.save();
    ctx.clip();
    paintTextureSample(ctx,texture,textures[kind],l-1,t-1,r-l+2,b-t+2);
    ctx.restore();
  }
  arch(ctx,l,t+1,r,b);
  ctx.strokeStyle='#e0c39a';
  ctx.lineWidth=.8;
  ctx.stroke();
}

function drawStorey(ctx,project,texture,{left,right,front},low,high,bays,entry=false) {
  const posts=bays.map((x,i)=>i===0?x+3:i===bays.length-1?x-3:x);
  frontRect(ctx,project,left,right,front,low,high,'#53405d');
  if(low>0) drawCoping(ctx,project,left-1,right+1,front,low+1,2.5);
  for(let i=0;i<bays.length-1;i++) {
    const center=bays[i]<0 && bays[i+1]>0;
    const kind=entry && center ? 'vault' : low>0 ? 'fan' : 'shelves';
    const inset=entry && center ? 3 : 5;
    drawArch(ctx,project,texture,kind,bays[i]+inset,bays[i+1]-inset,front+.7,
      kind==='vault'?low:low+4,high-5);
  }
  for(const col of posts) drawColumn(ctx,project,texture,col,front+3,low,high,right-left>100);
  frontRect(ctx,project,left-2,right+2,front+4,high-3.2,high,'#63516e');
  frontRect(ctx,project,left-2,right+2,front+4,high-1,high,'#c6a47b');
}

function archiveOrnament(ctx,x,y,size) {
  const ring=[[x,y-size],[x+size*.61,y-size*.45],[x+size*.31,y+size*.3],
    [x,y+size*.65],[x-size*.31,y+size*.3],[x-size*.61,y-size*.45]];
  polygon(ctx,'#493d5d',ring);
  outline(ctx,ring,'#d3af83',1.1);
  ellipse(ctx,'#8c70ad',x,y-size*.28,size*.35,size*.39);
  ellipse(ctx,'#bca2dc',x-1,y-size*.36,size*.21,size*.25);
  polygon(ctx,'#f3d9ac',[[x,y-size*.66],[x+size*.13,y-size*.30],[x,y+size*.05],[x-size*.13,y-size*.30]]);
  for(const side of [-1,1]) {
    outline(ctx,[[x+side*size*.28,y+size*.23],[x+side*size*.63,y+.5],[x+side*size*.81,y-size*.27],
      [x+side*size*.53,y-size*.35]],'#c6a57a',1,false);
  }
  pixel(ctx,x,y-size-1,1,1,'#efcf9d');
}

function readingLantern(ctx,x,y) {
  detailLine(ctx,x,y-5,x,y+4,'#976d53');
  polygon(ctx,'#463b51',[[x-3,y],[x+3,y],[x+4,y+3],[x+3,y+9],[x-3,y+9],[x-4,y+3]]);
  polygon(ctx,'#b58265',[[x-2,y+1],[x+2,y+1],[x+3,y+4],[x+2,y+8],[x-2,y+8],[x-3,y+4]]);
  pixel(ctx,x-1,y+2,2,5,'#f1d39d');
  pixel(ctx,x,y+9,1,3,'#b28c6b');
}

export function paintLibraryHall(ctx,texture,item,paintSign) {
  const {main,galleries,towers}=libraryHallPlan;
  const {doorY,depthScale,heightScale}=libraryHallView;
  const project=(x,d,z)=>[item.width/2+x,libraryHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  const roof=dimensions=>drawProjectedRoof(ctx,project,texture,dimensions,libraryRoofMaterial);
  for(const gallery of galleries) {
    const {left,right,front,back}=gallery,span=(right-left)/3;
    const bays=[left,left+span,right-span,right];
    drawBase(ctx,project,texture,gallery,[left+3,...bays.slice(1,-1),right-3]);
    drawStorey(ctx,project,texture,gallery,0,36,bays);
    roof({left:left-7,right:right+7,front:front+9,back:back-9,eave:36,rise:12,hip:14});
  }
  for(const tower of towers) {
    const {left,right,front,back}=tower;
    drawBase(ctx,project,texture,tower,[left+3,right-3]);
    drawStorey(ctx,project,texture,tower,0,47,[left,right]);
    const crest=roof({left:left-7,right:right+7,front:front+11,back:back-10,eave:46,rise:22,hip:21});
    archiveOrnament(ctx,...crest,6);
  }

  const bays=[main.left,-37,37,main.right];
  drawBase(ctx,project,texture,main,[main.left+3,-37,37,main.right-3],libraryStairFlights[0]);
  drawStorey(ctx,project,texture,main,0,72,bays,true);
  for(const x of [-57,57]) readingLantern(ctx,...project(x,9,51));
  roof({left:-99,right:99,front:15,back:-124,eave:70,rise:31,hip:44});

  const middle={left:-62,right:62,front:-35,back:-103};
  drawStorey(ctx,project,texture,middle,89,120,[middle.left,-27,27,middle.right]);
  roof({left:-73,right:73,front:-28,back:-113,eave:119,rise:26,hip:31});

  const upper={left:-44,right:44,front:-56,back:-100};
  drawStorey(ctx,project,texture,upper,133,162,[upper.left,-22,22,upper.right]);
  const crown=roof({left:-56,right:56,front:-49,back:-111,eave:161,rise:23,hip:24});
  archiveOrnament(ctx,...crown,11);
  paintSign(...project(0,9,61));
}
