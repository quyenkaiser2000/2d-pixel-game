import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {beam,column,frontRect,paintTextureSample,slab} from './architecture-materials.js';
import {moonDoor,nameCrest} from './herb-portal.js';
import {herbAttic,herbDoorDepth,herbGallery,herbHallCheek,herbHallCrownRoof,herbHallFlights,
  herbHallHeight,herbHallPlan,herbHallView,herbMainEave,herbProjection,herbSideRoofs} from './herb-hall-layout.js';
import {stairHalfWidthAt} from './island-layout.js';
import {herbRoof} from './herb-roof.js';
import {herbBalustrade,herbRelief,lotusCup} from './herb-lotus.js';
import {paintHerbBud,paintHerbCrown} from './herb-crown.js';
import {arc,beveled,contour,diamond,outline,path,wash} from './inlay-art.js';

const shadow='#1a302d',gold='#c89d55',gilt='#f1d39a',ivory='#fff0c6',jade='#326959';
const limestone={edge:'#5d5c4b',dark:'#7e826c',face:'#aaa68a',light:'#ddd5b5',trim:'#f5e4bb'};
const footing={edge:'#343d34',dark:'#55604f',face:'#75816c',light:'#aea98a',trim:'#d9ce9f'};
const marble={edge:'#5d6258',dark:'#8a8f78',face:'#c5bd9e',light:'#f2e5bd',trim:'#ead194'};
const bronze={edge:'#392e22',dark:'#68513b',face:'#9e754a',light:'#d4a76a',trim:gilt};
const jadeWood={edge:'#172c2b',dark:'#31463a',face:'#4e7160',light:'#8ca88a',trim:gilt};

function leaf(ctx,x,y,span,rise,tone,shine=gilt) {
  ctx.save();
  ctx.translate(x,y);
  const blade=new Path2D();
  blade.moveTo(0,0);
  blade.bezierCurveTo(span*.05,-rise*.88,span*.53,-rise*.68,span,-rise);
  blade.quadraticCurveTo(span*.76,-rise*.04,0,0);
  ctx.fillStyle=tone;
  ctx.fill(blade);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.quadraticCurveTo(span*.26,-rise*.43,span*.87,-rise*.86);
  ctx.strokeStyle=shine;ctx.lineWidth=.62;ctx.stroke();
  ctx.restore();
}

const screenSample=[.177,.616,.099,.124];

const foundationStone={
  sun:['#899684','#97a38e','#abae92','#8e9c83'],
  shade:['#446356','#516a61','#536e61','#647966'],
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
      outline(ctx,block,foundationStone.joint,.62);
      outline(ctx,block.slice(1,4),'#24383175',.87,false);
      for(let k=0;k<Math.floor((r-l)*Math.abs(dx)*.35);k++) {
        const [x,y]=at(l+(r-l)*random(),bottom+1.5+random()*(rise-3));
        ctx.fillStyle=k%2?'#2b443727':'#fff1be48';
        ctx.fillRect(x,y,.4+random()*1.6,.48);
      }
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
  aging.addColorStop(0,'#0d241fe6');
  aging.addColorStop(.26,'#263f3540');
  aging.addColorStop(.55,'#f1c8780f');
  aging.addColorStop(1,'#263e35a8');
  polygon(ctx,aging,section(0,1,low,high));
}

function foundationFootprint({left,right,back,front},doorWidth=0) {
  const half=doorWidth/2;
  return doorWidth?[
    {left,right:-half,back,front,cut:1},
    {left:half,right,back,front,cut:-1}
  ]:[{left,right,back,front,cut:0}];
}

function foundationCarving(ctx,project,l,r,d) {
  const [a,y]=project(l,d,-20);
  const [b]=project(r,d,-20);
  const x=(a+b)/2,half=(b-a)/2-2;
  if(half<10) return;
  const outer=beveled(x,y,half+1,8.6,4);
  const moulding=ctx.createLinearGradient(0,y-9,0,y+9);
  for(const [t,c] of [[0,'#ebdcb4'],[.2,'#97a58d'],[.63,'#6b826e'],[1,'#364f46']])
    moulding.addColorStop(t,c);
  polygon(ctx,'#122822ac',outer.map(([u,v])=>[u+1.3,v+1.5]));
  polygon(ctx,moulding,outer);
  outline(ctx,outer,'#435747',.92);
  outline(ctx,outer.slice(0,3),'#f0dfb3',.83,false);
  herbRelief(ctx,x,y,half-1.3,13);
}

function supportedFloor(ctx,project,part,doorWidth=0) {
  const low=herbHallView.groundHeight;
  for(const {left,right,back,front,cut} of foundationFootprint(part,doorWidth)) {
    ctx.save();
    if(cut) {
      const upper=herbHallFlights[0];
      const outer=cut===1?left-4:right+4;
      const edge=y=>-cut*(stairHalfWidthAt(upper,y)+herbHallCheek-1);
      const at=(x,y)=>project(x,0,(upper.top-y)/herbHallView.heightScale);
      path(ctx,[at(outer,upper.top-2),at(edge(upper.top),upper.top-2),
        at(edge(upper.bottom),upper.bottom),at(edge(upper.bottom),upper.bottom+8),
        at(outer,upper.bottom+8)]);
      ctx.clip();
    }
    const bevel=3;
    const random=randomFrom(Math.round((left+205)*97+front*31));
    slab(ctx,project,left-(cut===-1?0:1.5),right+(cut===1?0:1.5),back,front+1.5,low,low+5,footing,bevel);
    const l=left+1.4,r=right-1.4,d=front-.65;
    foundationWall(ctx,project,[r,back+bevel],[r,d-bevel],low+5,-6,false,random);
    foundationWall(ctx,project,[r,d-bevel],[r-bevel,d],low+5,-6,false,random);
    foundationWall(ctx,project,[l,back+bevel],[l,d-bevel],low+5,-6,false,random);
    foundationWall(ctx,project,[l,d-bevel],[l+bevel,d],low+5,-6,true,random);
    foundationWall(ctx,project,[l+bevel,d],[r-bevel,d],low+5,-6,true,random);
    foundationCarving(ctx,project,l+bevel+3+(cut===-1?15:0),r-bevel-3-(cut===1?15:0),d);
    // Short pilasters return the column loads to the base course.
    for(const x of [l+3.4+(cut===-1?15:0),r-3.4-(cut===1?15:0)]) {
      const [u,v]=project(x,d,-6);
      polygon(ctx,'#1a322c8c',[[u-2,v],[u+4,v],[u+6,v+21],[u+2,v+23],[u-2,v+22]]);
      slab(ctx,project,x-2.9,x+2.9,d-1,d+2,low+5,-6,limestone,1.3);
      frontRect(ctx,project,x-1.3,x+1.3,d+2,low+11,-12,'#486356');
      outline(ctx,[project(x-1.1,d+2,low+11),project(x-1.1,d+2,-12)],'#dfd1ab',.74,false);
      for(const z of [low+5,-11]) {
        slab(ctx,project,x-3.65,x+3.65,d-1,d+2.8,z,z+4,footing,1);
        slab(ctx,project,x-3.42,x+3.42,d-1,d+2.6,z+3,z+4,bronze,1.2);
      }
    }
    // The coping returns into the walkway and casts its own narrow shadow.
    slab(ctx,project,left,right,back,front,-6,-3,footing,bevel);
    slab(ctx,project,left,right,back,front,-3,0,limestone,bevel);
    frontRect(ctx,project,l+2,r-2,front,-3.4,-2.4,'#445c50');
    for(let x=l+16;x<r-5;x+=19) {
      outline(ctx,[project(x,front,0),project(x,front,-3)],'#5e6758',.72,false);
      outline(ctx,[project(x+.6,front,0),project(x+.6,front,-2)],'#d4cea9',.49,false);
    }
    const frontLine=[project(l+2,d+.57,-4.15),project(r-2,d+.57,-4.15)];
    outline(ctx,frontLine,'#e7d0a18c',.8,false);
    ctx.restore();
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
  const w=half*2,h=height*herbHallView.heightScale;
  const glass=[[px-half,b],[px-half,b-h*.69],[px-half*.65,b-h*.86],[px,b-h],
    [px+half*.65,b-h*.86],[px+half,b-h*.69],[px+half,b]];
  polygon(ctx,shadow,glass);
  const glow=ctx.createLinearGradient(px,b-h,px,b);
  glow.addColorStop(0,'#352d1c');
  glow.addColorStop(.4,index%3===1?'#ffac49':'#f4983c');
  glow.addColorStop(.77,index%3===1?'#fff9bb':'#ffdf89');
  glow.addColorStop(1,'#73422a');
  ctx.save();
  path(ctx,glass);
  ctx.clip();
  pixel(ctx,px-half,b-h,w,h,glow);
  texturePanel(ctx,project,texture,screenSample,x-half,x+half,d,z,z+height,.11);
  for(const level of [.17,.51]) {
    const shelf=b-h*level;
    pixel(ctx,px-half,shelf,w,1.5,'#665138');
    pixel(ctx,px-half,shelf+.3,w,1,'#947449');
    for(const shift of [-.60,.23,.67]) {
      const jar=px+half*shift;
      const size=Math.max(1.1,1.5+(1+shift)*(index%3)*.25);
      gourd(ctx,jar,shelf-size*.34,size,shift>0?'#763e23':'#29433a','#bd9764');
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
  wash(ctx,px,b-h*.35,half*1.65,h*.95,'#ffad3933');
}

function pillar(ctx,project,x,d,z,height,half) {
  column(ctx,project,x,d,z,height,half,marble,footing);
  const [px,py]=project(x,d,z+height*.55);
  const shaft=[[x-half+.8,z+7],[x+half-.9,z+7],[x+half*.82-.9,z+height-8],[x-half*.82+.8,z+height-8]];
  const polish=ctx.createLinearGradient(px-half,0,px+half,0);
  for(const [u,tone] of [[0,'#536353'],[.22,'#e4d6ad'],[.36,'#fff0c7'],[.61,'#c8b992'],[1,'#334d45']])
    polish.addColorStop(u,tone);
  polygon(ctx,polish,shaft.map(([u,v])=>project(u,d,v)));
  if(height>42) {
    slab(ctx,project,x-half-.5,x+half+.5,d-1,d+1,z+7,z+10,bronze,1);
    slab(ctx,project,x-half,x+half,d-1,d+1,z+height-12,z+height-8,jadeWood,1);
    for(const h of [12,height-14])
      outline(ctx,[project(x-half+.8,d,z+h),project(x+half-.8,d,z+h)],gold,1.1,false);
    // The gilded collars sit on the shaft rather than floating as flat badges.
    for(const h of [z+height-16,z+13]) {
      const [a,b]=project(x,d,h);
      ellipse(ctx,'#5a4129',a,b,half+.1,1.45);
      ellipse(ctx,gilt,a-.1,b-.42,half,1.04);
      ellipse(ctx,'#896642',a+.68,b-.72,half*.74,.69);
    }
    if(half>5) {
      for(const level of [z+15,z+height-17]) {
        const [u,v]=project(x,d,level);
        const band=beveled(u,v,half-.15,3.1,1.5);
        const lacquer=ctx.createLinearGradient(u-half,0,u+half,0);
        for(const [stop,tone] of [[0,'#152e2a'],[.25,'#477c63'],[.55,'#205247'],[1,'#112d28']])
          lacquer.addColorStop(stop,tone);
        polygon(ctx,lacquer,band);
        outline(ctx,band,'#d3a059',.8);
        ellipse(ctx,gilt,u,v,1.86,2.2);
        ellipse(ctx,'#1a7b64',u,v,1.27,1.62);
        ellipse(ctx,ivory,u-.44,v-.52,.59,.68);
      }
      outline(ctx,[[px,py-17],[px,py+19]],'#b58a4890',.85,false);
      ctx.save();
      ctx.translate(px,py);
      const bud=new Path2D('M0 -6 Q-5 1 0 5 Q5 1 0 -6Z');
      ctx.fillStyle=jade;ctx.fill(bud);
      ctx.lineWidth=.72;ctx.strokeStyle=gold;ctx.stroke(bud);
      ellipse(ctx,'#bbecae',0,.24,1.21,2.86);
      ellipse(ctx,ivory,-.51,-.76,.5,1.09);
      ctx.restore();
    }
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

function chamber(ctx,project,texture,part,z,height,bays,recess) {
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
    windowBay(ctx,project,texture,x,screenDepth+.8,z+height*.1,Math.min(15,width*.36),height*.73,i);
  }
  if(recess) {
    const [x,top]=project(left,screenDepth,z+height-6);
    const [rightX,bottom]=project(right,screenDepth,z+10);
    const shade=ctx.createLinearGradient(0,top,0,bottom);
    shade.addColorStop(0,'#142522d9');
    shade.addColorStop(.6,'#1425222b');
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
  shadowPaint.addColorStop(0,'#071f20fe');
  shadowPaint.addColorStop(.46,'#091d1e9c');
  shadowPaint.addColorStop(1,'#10232200');
  pixel(ctx,x,y,rightX-x,Math.min(height*.39,26),shadowPaint);
}

function porchHandrails(ctx,project) {
  const upper=herbHallFlights[0];
  const [x,y]=project(0,0,0);
  for(const side of [-1,1]) {
    const feet=[upper.top,(upper.top+upper.bottom)/2,upper.bottom].map(v=>
      [x+side*(stairHalfWidthAt(upper,v)+herbHallCheek/2),y+v-upper.top]);
    herbBalustrade(ctx,feet,true);
  }
}

// Drooping racemes are attached to the balcony trough. The leaves shade
// the blooms nearest the stalk, with pale buds at the ends.
function flowerTrail(g,x,y,side,rnd) {
  for(let i=0;i<4;i++) {
    const len=Math.floor(6+rnd()*9)+(i===1?8:0);
    const u=x-side*(i*3-4);
    const bend=(rnd()-.5)*5;
    const at=t=>[u+side*Math.sin(t*Math.PI)*1.6+bend*t,y+len*t];
    outline(g,[[x,y-1],at(0),at(.4),at(1)],'#193629',1.6,false);
    for(let j=len;j>=0;j--) {
      const t=j/len,[a,b]=at(t);
      const size=1.8-t*.96;
      const v=a+(j%2===0?1:-1)*size*.78;
      ellipse(g,'#3b2753',v,b+.5,size+.4,1.5);
      ellipse(g,j%2?'#b67ebf':'#946bb1',v,b,size,1.12);
      pixel(g,v-.62,b-.75,1.3,1,'#f9c6f0');
    }
    for(let k=0;k<5;k++) leaf(g,u,y+2*rnd(),(rnd()-.5)*11,3+rnd()*5,'#37644f','#adc667');
  }
}

function herbBox(g,project,x,d,z,span,seed) {
  const rnd=randomFrom(seed);
  const left=x-span/2,right=x+span/2;
  slab(g,project,left+1,right-1,d-6,d,z,z+4,jadeWood,1.8);
  slab(g,project,left,right,d-7,d+.5,z+4,z+6,bronze,1.4);
  const [a,y]=project(left+1,d-3,z+6),[b]=project(right-1,d-3,z+6);
  ellipse(g,'#392e22',(a+b)/2,y,(b-a)/2,1.5);
  const flora=['#254c36','#347153','#629953','#aac458'];
  for(let i=0;i<span*1.5;i++) {
    const u=a+rnd()*(b-a),rise=2+rnd()*6;
    const reach=(rnd()-.5)*9;
    const [dark,light]=i%3===0?flora.slice(2):flora.slice(0,2);
    leaf(g,u,y+1,reach,rise,dark,light);
    if(i%4===0) {
      const h=y-rise,v=u+reach;
      const bloom=seed%2?'#e3b4f5':'#ffd1c9';
      ellipse(g,'#653859',v,h,2.1,1.4);
      ellipse(g,bloom,v-.7,h-.56,1.22,.89);
      ellipse(g,bloom,v+1,h-.68,1.05,1.27);
      pixel(g,v,h,1,1,ivory);
    }
  }
  for(const u of [a+2,b-2]) {
    const turn=u<b-3?-1:1;
    const drop=5+Math.floor(rnd()*10);
    const branch=[[u,y],[u+turn*3,y+4],[u+turn*2,y+drop]];
    contour(g,branch);
    g.strokeStyle='#233d2e';g.lineWidth=1.4;g.stroke();
    for(let j=0;j<drop-1;j+=2.4) leaf(g,u+turn*2,y+j,turn*(j%3>1?2.7:-2),-3.2,'#306241','#87b562');
  }
  if(z>0) flowerTrail(g,x<0?a+1:b-1,y+1,Math.sign(x),rnd);
}

function entrance(g,project,texture,main,name) {
  const {left,right,back}=main,d=herbDoorDepth;
  slab(g,project,left,right,back,d,0,103,jadeWood);
  frontRect(g,project,left,right,d,0,104,'#0f312e');
  // The rear edge of the flagstones sits inside the colonnade. Orthogonal
  // joints in the gallery turn out towards the steps along the camera axis.
  const floor=[[left,d,0],[right,d,0],[right,0,0],[left,0,0]].map(p=>project(...p));
  const stone=g.createLinearGradient(0,floor[0][1],0,floor[2][1]);
  stone.addColorStop(0,'#253832');stone.addColorStop(.7,'#86927b');stone.addColorStop(1,'#cbc39d');
  polygon(g,stone,floor);
  for(let i=-5;i<=5;i++) outline(g,[project(i*18,d,0),project(i*18,0,0)],'#2f59495e',.91,false);
  for(const depth of [-10,0]) outline(g,[project(left,depth,0),project(right,depth,0)],'#fff0bf80',.94,false);
  for(const side of [-1,1]) {
    const end=side*101;
    polygon(g,side===1?'#122522':'#244238',[[end,d,0],[end,0,0],[end,0,99],[end,d,99]].map(p=>project(...p)));
    for(const [i,x] of [48,67,86].entries()) windowBay(g,project,texture,x*side,d+1,10,8.3,68,i);
    for(const x of [37,57.5,76.5,96]) pillar(g,project,x*side,d+1,0,101,2.65);
    const [u,v]=project(side*69,d,70);
    wash(g,u,v,45,41,'#0d211eaa');
  }
  moonDoor(g,project);
  const axes=[-96,-38,38,96];
  for(const ax of axes) {
    const [x,y]=project(ax,-4,0);
    polygon(g,'#13261f99',[[x-6,y],[x-10,y-9],[x,y-9],[x+7,y]]);
    pillar(g,project,ax,-4,0,105,5.95);
  }
  beam(g,project,left-2,right+2,0,101,axes,bronze);
  for(const ax of axes) brackets(g,project,ax,1,99);
  for(const side of [-1,1]) herbBox(g,project,side*73,-1,0,31,side===1?211:286);
  herbRoof(g,project,herbMainEave,herbGallery);
  const [x,y]=project(0,9,herbMainEave.eave);
  nameCrest(g,x,y,name);
}

function herbRoundel(g,x,y,r) {
  ellipse(g,shadow,x,y,r+2,r+2);
  ellipse(g,gold,x,y,r+.7,r+.7);
  const glass=g.createRadialGradient(x-1,y-1,1,x,y,r);
  glass.addColorStop(0,'#9ce2b3');glass.addColorStop(.54,'#3c9676');glass.addColorStop(1,'#0c362f');
  ellipse(g,glass,x,y,r-.88,r-.88);
  arc(g,x,y,r-2,r-2,0,Math.PI*2,'#ffdc91',.83);
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    diamond(g,x+Math.cos(angle)*(r-1),y+Math.sin(angle)*(r-1),1.18,1.18,ivory);
  }
  arc(g,x,y,r+.45,r+.45,Math.PI,Math.PI*1.76,ivory,.84);
  arc(g,x,y,r+.45,r+.45,.05,Math.PI*.82,'#83532e',1.21);
  lotusCup(g,x,y+r*.38,r/18);
  wash(g,x,y-r*.16,r*1.12,r,'#ceff9c32');
}

function gallery(g,project,texture,part,height,bays) {
  const {left,right,front,z}=part;
  chamber(g,project,texture,part,z,height,bays,9);
  const middle=part===herbGallery;
  const r=height*.29;
  if(middle) herbRoundel(g,...project(0,front+3,z+height*.47),r);
  for(const s of [-1,1]) {
    const outer=s<0?left:right;
    const end=middle?s*(r+5):0;
    const l=Math.min(end,outer),h=Math.max(end,outer);
    slab(g,project,l,h,front+1,front+6,z,z+3,jadeWood,1);
    for(let i=0;i<=4;i++) {
      const u=l+2+(h-l-4)*i/4;
      slab(g,project,u-1.3,u+1.3,front+2,front+5,z+2,z+11,limestone,.7);
    }
    slab(g,project,l,h,front+1,front+6,z+9,z+11,jadeWood,.8);
    if(middle) herbBox(g,project,outer-s*16,front+5,z+8,23,s<0?63:197);
  }
}

export function paintHerbHall(ctx,texture,item) {
  const project=(x,d,z)=>{
    const [u,v]=herbProjection(x,d,z);
    return [item.width/2+u,herbHallHeight+v-item.y];
  };
  const {main,wings,towers}=herbHallPlan;
  ctx.save();
  ctx.lineJoin='round';
  for(const wing of wings) {
    supportedFloor(ctx,project,wing);
    chamber(ctx,project,texture,wing,0,61,3,12);
    herbRoof(ctx,project,{left:wing.left-10,right:wing.right+10,front:wing.front+10,
      back:wing.back-6,eave:64,rise:19,hip:17});
  }
  for(const [i,tower] of towers.entries()) {
    const {left,right,front}=tower,axis=(left+right)/2;
    supportedFloor(ctx,project,tower);
    chamber(ctx,project,texture,tower,0,79,1,11);
    const roof=herbSideRoofs[i],{upper}=roof;
    herbRoof(ctx,project,roof.lower,upper);
    chamber(ctx,project,texture,upper,upper.z,48,1,6);
    const peak=herbRoof(ctx,project,roof);
    paintHerbBud(ctx,...peak);
    herbBox(ctx,project,axis,front,0,28,axis<0?89:340);
  }
  supportedFloor(ctx,project,main,herbHallFlights[0].topWidth);
  entrance(ctx,project,texture,main,item.name);
  gallery(ctx,project,texture,herbGallery,52,5);
  herbRoof(ctx,project,{left:-100,right:100,front:-11,back:-121,eave:181,arch:10},herbAttic);
  gallery(ctx,project,texture,herbAttic,37,3);
  const summit=herbRoof(ctx,project,herbHallCrownRoof);
  paintHerbCrown(ctx,...summit);
  porchHandrails(ctx,project);
  ctx.restore();
}
