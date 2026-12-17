import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {graphics} from '../../engine/graphics.js';
import {frontRect,paintTextureSample,slab} from './architecture-materials.js';
import {libraryHallPlan,libraryHallView,libraryStairFlights} from './island-layout.js';
import {arc,beveled,diamond,outline,path,TAU,wash} from './inlay-art.js';
import {drawArchiveRoof} from './tang-van-roof.js';
import {animateCrest,archiveCrest} from './archive-crest.js';

export const libraryHallHeight=365;
export {bay as archiveBay,lamp as archiveLamp};

const ink='#1d172e',gold='#efbf79',ivory='#fff2ba',iris='#ceb3ff';
const stone={edge:'#27213c',face:'#665e7a',pale:'#c9bcd3',bevel:'#f4e1d5',shade:'#433b58'};
const trim={edge:ink,light:'#beafcc',face:'#706583',dark:'#443954',trim:'#e6caa7'};
const walnut={edge:ink,light:'#985465',face:'#623447',dark:'#342139',trim:gold};
const textures={carving:[.171,.869,.075,.064]};
const edge=(g,p,c,w=1)=>outline(g,p,c,w,false);
function fade(g,x,y,u,v,tones) {
  const grad=g.createLinearGradient(x,y,u,v);
  tones.forEach((tone,i)=>grad.addColorStop(i/(tones.length-1),tone));
  return grad;
}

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
  polygon(ctx,'#a69bb9',[[left,back,0],[right,back,0],[right,front,0],[left,front,0]].map(p=>project(...p)));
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
      outline(ctx,frame,'#25203f',2);
      outline(ctx,frame,'#d4b68a',.8);
      const cx=(x+end)/2,cy=(y+bottom)/2;
      for(const [half,c] of [[6,ink],[5,gold],[4,'#5f477e'],[2,iris]]) diamond(ctx,cx,cy,half,half,c);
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

function pillar(g,p,x,d,lo,hi,r) {
  const [l,t]=p(x-r,d,hi),[u,b]=p(x+r,d,lo);
  const varnish=fade(g,l,0,u,0,['#45203d','#a65a5d','#e6a377','#884356','#45233d','#291935']);
  frontRect(g,p,x-r-1,x+r+1,d,lo,hi,ink);
  frontRect(g,p,x-r,x+r,d,lo,hi,varnish);
  slab(g,p,x-r-2,x+r+2,d-4,d+2,lo,lo+5,trim,1);
  slab(g,p,x-r-1,x+r+1,d-3,d+1,lo+5,lo+8,walnut,1);
  for(const h of [t+8,b-8]) {
    edge(g,[[l-1,h],[u+1,h]],ink,3);
    edge(g,[[l-1,h-.5],[u+1,h-.5]],gold,1.4);
  }
  slab(g,p,x-r-1,x+r+1,d-3,d+1,hi-9,hi-5,walnut,1);
  slab(g,p,x-r-3,x+r+3,d-3,d+3,hi-5,hi,walnut,1.3);
}

function bookshelf(g,l,t,w,h) {
  const rand=randomFrom(Math.round(31*l+13*t));
  const cloth=['#a95752','#e8bd81','#8966a4','#c4946a','#50918c','#7b7896'];
  const rows=Math.max(2,Math.round(h/10));
  for(let row=1;row<=rows;row++) {
    const b=t+h*row/rows;
    let x=l+1;
    if(rand()<.52 && w>14) {
      const stack=5+rand()*3;
      for(let i=0;i<3;i++) {
        g.fillStyle=cloth[Math.floor(rand()*cloth.length)];
        g.fillRect(x,b-3-i*2,stack,1.85);
        g.fillStyle='#d9aa7b';g.fillRect(x+1,b-3-i*2,stack-2,.74);
      }
      x+=stack+.6;
    }
    while(x<l+w-2) {
      const r=1.45+rand()*1.4,height=(h/rows-1.3)*(.69+rand()*.29);
      const lean=rand()<.16?1.7:0;
      polygon(g,cloth[Math.floor(rand()*cloth.length)],
        [[x,b],[x+lean,b-height],[x+lean+r,b-height],[x+r,b]]);
      g.fillStyle=rand()<.75?'#ffdeb0':'#97695d';
      g.fillRect(x+lean+.2,b-height+1,r-.45,1.42);
      x+=r+.45+lean;
    }
    g.fillStyle=fade(g,0,b-h/rows,0,b,['#1a0c24cf','#35193400','#43213c62']);
    g.fillRect(l,b-h/rows,w,h/rows);
    edge(g,[[l,b],[l+w,b]],'#3b2034',2.1);
    edge(g,[[l,b-1],[l+w,b-1]],'#e0a15e',.78);
  }
}

function bay(g,l,t,r,b,books) {
  const w=r-l,h=b-t,c=(l+r)/2;
  const frame=beveled(c,(b+t)/2,w/2,h/2,Math.min(w*.27,h*.2));
  polygon(g,'#2c182b',frame);
  outline(g,frame,ink,4);
  outline(g,frame,gold,1.2);
  g.save();path(g,frame);g.clip();
  const cutoff=books?t+h*.38:b;
  g.fillStyle=fade(g,0,t,0,cutoff,['#91505a','#ffd290','#fff3b4','#c57651']);
  g.fillRect(l,t,w,cutoff-t);
  const panes=Math.round(w/5);
  for(let i=1;i<panes;i++) {
    const x=l+w*i/panes;
    edge(g,[[x,t],[x,cutoff]],'#623443',1.1);
    if(i%2) edge(g,[[x-4,t+5],[x,t+9],[x+4,t+5]],'#623443',1);
  }
  for(const y of [t+4,cutoff-4,cutoff-2]) edge(g,[[l,y],[r,y]],'#693843',1.2);
  if(books) bookshelf(g,l,cutoff,w,b-cutoff);
  g.fillStyle=fade(g,l,0,r,0,['#201122a8','#3e1f2b00','#35193400','#201122b0']);
  g.fillRect(l,t,w,h);
  g.restore();
  wash(g,c,t+(cutoff-t)*.55,w*.84,18,'#ffb65a54');
}

function chamber(g,p,part,lo,hi,bays,entrance=false) {
  const {left,right,front:d}=part;
  const deep=hi-lo>55;
  const [x,y]=p(left,d,hi);
  frontRect(g,p,left,right,d,lo,hi,'#462640');
  if(lo>0) {
    const [u,v]=p(0,d,lo);
    polygon(g,'#120c2daa',[[x,v-3],[u+right,v-3],[u+right+9,v+11],[x-4,v+11]]);
    slab(g,p,left-2,right+2,d-2,d+7,lo-4,lo+1,walnut,1.5);
  }
  for(let i=1;i<bays.length;i++) {
    if(entrance && bays[i-1]<0 && bays[i]>0) continue;
    const pad=entrance?7:5;
    const [l,t]=p(bays[i-1]+pad,d,hi-13),[r,b]=p(bays[i]-pad,d,lo+5);
    bay(g,l,t,r,b,deep);
  }
  for(let i=0;i<bays.length;i++) {
    const x=bays[i]+(i===0?3:i===bays.length-1?-3:0);
    pillar(g,p,x,d+3,lo,hi,entrance?4.5:2.6);
  }
  slab(g,p,left-2,right+2,d,d+7,hi-6,hi+1,walnut,1.5);
  const shadow=fade(g,0,y,0,y+22,['#130c25fa','#160c28c8','#150a2200']);
  pixel(g,x,y,right-left,22,shadow);
  if(lo>0) {
    const n=Math.round((right-left)/11);
    for(let i=0;i<=n;i++) {
      const col=left+(right-left)*i/n;
      slab(g,p,col-1,col+1,d+4,d+7,lo,lo+10,trim,.5);
    }
    slab(g,p,left-1,right+1,d+4,d+8,lo+8,lo+10,walnut,.8);
  }
}

function portal(g,x,y,title) {
  g.save();g.translate(x,y);
  // The threshold lies on the uppermost tread. Project the jambs forward
  // from the inset doors so the light shaft stops short of the columns.
  g.fillStyle=ink;g.fillRect(-32,-68,64,68);
  const floor=fade(g,0,-9,0,0,['#8f5660','#f8c784','#fff5cb']);
  polygon(g,floor,[[-23,-9],[23,-9],[28,0],[-28,0]]);
  for(const s of [-1,1]) {
    g.save();g.scale(s,1);
    polygon(g,'#572e44',[[22,-7],[22,-55],[28,-61],[28,0]]);
    edge(g,[[27,0],[27,-60]],gold,1.5);
    const panel=beveled(11.6,-32,10.6,24,3);
    polygon(g,fade(g,1,0,22,0,['#804661','#402349','#251633']),panel);
    outline(g,panel,gold,1.2);
    outline(g,beveled(11.6,-32,8,21,2),'#ba865e',.7);
    for(const h of [-15,-46]) {
      diamond(g,12,h,3,4,gold);
      diamond(g,12,h,1.5,2.5,iris);
    }
    arc(g,1,-30,15,13,-Math.PI*.5,Math.PI*.5,gold,1.3);
    arc(g,1,-30,12,10,-Math.PI*.5,Math.PI*.5,'#9d6c83',1);
    for(let i=-4;i<=4;i++) {
      const a=i*Math.PI/10;
      diamond(g,1+13.6*Math.cos(a),-30+11.6*Math.sin(a),.8,1,ivory);
    }
    const cloud=[[1,-41],[4,-38],[7,-38],[9,-35],[6,-34],[5,-36]];
    edge(g,cloud,gold,.9);edge(g,cloud.map(([u,v])=>[u,-60-v]),gold,.9);
    for(const h of [-13,-50,-42]) edge(g,[[18,h],[24,h]],gold,2);
    ellipse(g,'#ba7942',5,-30,2.9,2.9);
    diamond(g,5,-30,2,2.6,ivory);
    arc(g,5,-27,1.8,2.4,0,TAU,ink,1.9);
    arc(g,5,-27,1.8,2.4,0,TAU,ivory,.8);
    g.restore();
  }
  edge(g,[[0,-8],[0,-53]],ivory,1.4);
  wash(g,0,-9,26,24,'#ffba55aa');
  diamond(g,0,-30,1.4,15,ivory);
  // Inset plaque and jade clasps hang on the main lintel.
  g.font=gameFont(11);
  const w=Math.max(39,g.measureText(title).width/2+8),v=-63;
  const board=beveled(0,v,w,10,4);
  polygon(g,fade(g,0,v-10,0,v+10,['#1e1632','#45295a','#261a41']),board);
  outline(g,board,ink,5);outline(g,board,gold,2.6);
  outline(g,beveled(0,v,w-2,8,3),'#a36b51',.8);
  for(const s of [-1,1]) {
    diamond(g,s*w,v,5,8,ink);diamond(g,s*w,v,4,6,gold);diamond(g,s*w,v,2.5,4,iris);
  }
  g.textAlign='center';g.fillStyle=ivory;g.fillText(title,0,v+3.9);
  g.restore();
}

function lamp(g,x,y,size) {
  g.save();g.translate(x,y);g.scale(size,size);
  edge(g,[[0,-12],[0,17]],ink,2.1);
  edge(g,[[0,-12],[0,17]],gold,.85);
  const silk=beveled(0,0,5.3,8,2.6);
  polygon(g,fade(g,-5,0,5,0,['#9d4544','#ffa454','#ffee96','#ffa454','#963341']),silk);
  outline(g,silk,ink,2.5);outline(g,silk,gold,1);
  for(const h of [-8,8]) ellipse(g,gold,0,h,4,1.2);
  for(const s of [-1,1]) edge(g,[[s,-8],[s*2.5,-5],[s*2.5,5],[s,8]],'#a15247aa',.8);
  diamond(g,0,0,1.75,5.8,'#fff6bd');
  diamond(g,0,12,2.3,3,iris);diamond(g,0,16,1.1,4,gold);
  g.restore();
}

const upperRoof={left:-66,right:66,front:-44,back:-111,eave:228,rise:27,hip:28,gable:9};
const {doorY,depthScale,heightScale}=libraryHallView;
const screenY=(depth,z)=>doorY+depth*depthScale-z*heightScale;
const summit=screenY((upperRoof.front+upperRoof.back)/2,upperRoof.eave+upperRoof.rise);
const lamps=[[47,screenY(15,84),1],[108,screenY(-30,48),.81],[57,screenY(-22,151),.78]];

export function paintLibraryHall(g,texture,item) {
  const {main,galleries,towers}=libraryHallPlan;
  const p=(x,d,z)=>[item.width/2+x,libraryHallHeight+screenY(d,z)-item.y];
  const roof=plan=>drawArchiveRoof(g,p,plan);
  g.save();g.lineJoin='round';g.lineCap='round';
  for(const gallery of galleries) {
    const {left,right,front,back}=gallery,span=(right-left)/3;
    const bays=[left,left+span,right-span,right];
    drawBase(g,p,texture,gallery,[left+3,...bays.slice(1,-1),right-3]);
    chamber(g,p,gallery,0,75,bays);
    roof({left:left-7,right:right+7,front:front+10,back:back-10,eave:75,rise:22,hip:19});
  }
  for(const tower of towers) {
    const {left,right,front,back}=tower;
    drawBase(g,p,texture,tower,[left+3,right-3]);
    chamber(g,p,tower,0,86,[left,right]);
    roof({left:left-6,right:right+6,front:front+9,back:back-3,eave:86,rise:22,hip:15});
    const upper={left:left+4,right:right-4,front:front-13};
    chamber(g,p,upper,101,141,[upper.left,upper.right]);
    const [x,y]=roof({left:left-2,right:right+2,front:front-5,back:front-46,eave:141,rise:24,hip:14});
    edge(g,[[x,y],[x,y-21]],ink,3.2);
    edge(g,[[x,y],[x,y-20]],gold,1.4);
    for(const [r,c] of [[2.3,ink],[1.6,gold],[.73,ivory]]) diamond(g,x,y-19,r,1.65*r,c);
    for(const [r,c] of [[4.8,ink],[3.8,gold],[2.6,'#935cb9'],[1.5,iris]]) ellipse(g,c,x,y-9,r,1.48*r);
    ellipse(g,ivory,x-.55,y-10.4,.87,1.52);
    for(const [r,k,c] of [[6,0,ink],[5,-1,gold],[4,-3,ink],[3,-3,gold]]) ellipse(g,c,x,y+k,r,1.5);
  }

  drawBase(g,p,texture,main,[main.left+3,-37,37,main.right-3],libraryStairFlights[0]);
  chamber(g,p,main,0,106,[main.left,-37,37,main.right],true);
  roof({left:-104,right:104,front:15,back:main.back-4,eave:106,rise:34,hip:42,gable:11});
  portal(g,...p(0,0,0),item.name);
  chamber(g,p,{left:-69,right:69,front:-34},129,171,[-69,-41,-14,14,41,69]);
  roof({left:-84,right:84,front:-23,back:-109,eave:171,rise:28,hip:34,gable:9});
  chamber(g,p,{left:-51,right:51,front:-55},192,228,[-51,-18,18,51]);
  const crest=roof(upperRoof);
  archiveCrest(g,...crest);
  for(const [x,y,size] of lamps) for(const s of [-1,1]) lamp(g,item.width/2+s*x,libraryHallHeight+y-item.y,size);
  g.restore();
}

export function drawArchiveHallEffects(g,{x},time,reduced) {
  const t=reduced?0:time;
  g.save();
  g.globalCompositeOperation='lighter';
  animateCrest(g,x,summit,t,reduced);
  if(!graphics.light) {g.restore();return;}
  for(const [dx,y,size] of lamps) for(const s of [-1,1]) {
    const r=size*(16+1.5*Math.sin(t*1.5+dx*s));
    wash(g,x+dx*s,y,r,r*1.25,'#ffbc5973');
    wash(g,x+dx*s,y,r*.43,r*.71,'#ffe58bc2');
  }
  wash(g,x,doorY,29,9,'#ffd98670');
  g.restore();
}
