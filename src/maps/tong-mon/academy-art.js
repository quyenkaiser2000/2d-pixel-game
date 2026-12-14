import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {islandCompounds,islandStructures,libraryPond,libraryPondWaterline} from './island-layout.js';
import {outline} from './inlay-art.js';
import {courtStone,drawRetainingEdge,sealStone} from './masonry-art.js';

const stone={
  sword:{joint:'#787f75',edge:'#c5c2ac',dark:'#525e5b',face:'#6e7a72',
    tiles:['#a5aa9b','#b6b8a9','#989f93','#adb1a0'],shade:'#485d53',moss:'#78886b'},
  library:{joint:'#74737b',edge:'#cbc0ac',dark:'#4e4f5c',face:'#716d77',
    tiles:['#a29ca5','#ada6ae','#96929e','#aaa2a8'],shade:'#4f465b',moss:'#7c747d'}
};

function withinOpening(theme,x,y){
  return theme==='sword'
    ? (x>1084 && y>898 && y<952) || (Math.abs(x-785)<42 && y>1053)
    : (x<3045 && y>678 && y<728) || (Math.abs(x-3475)<29 && y>779);
}

function steppedFacing(ctx,outline,theme) {
  const masonry=theme==='sword'?courtStone:sealStone;
  for(let i=0;i<outline.length;i++){
    const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length];
    if(bx>ax+2) continue;
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/17));
    const point=k=>[ax+(bx-ax)*k/n,ay+(by-ay)*k/n];
    let start=0;
    for(let k=0;k<=n;k++){
      if(k<n && !withinOpening(theme,...point(k+.5))) continue;
      if(k>start) drawRetainingEdge(ctx,[point(start),point(k)],12,masonry,7312+i*17+start);
      start=k+1;
    }
  }
}

function stoneFloor(ctx,outline,theme) {
  const colors=stone[theme];
  polygon(ctx,colors.shade+'55',outline.map(([x,y])=>[x+3,y+10]));
  polygon(ctx,colors.joint,outline);
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
  const left=Math.min(...xs),top=Math.min(...ys),right=Math.max(...xs),bottom=Math.max(...ys);
  const random=randomFrom(theme==='sword'?12219:80171);
  const width=theme==='sword'?54:32,height=theme==='sword'?19:15;
  ctx.save();
  ctx.clip();
  for(let y=top;y<bottom;y+=height){
    const shift=((y-top)/height%2)*Math.round(width/2);
    for(let x=left-width+shift;x<right;x+=width){
      const tile=colors.tiles[Math.floor(random()*colors.tiles.length)];
      pixel(ctx,x,y,width-1,height-1,tile);
      pixel(ctx,x+1,y,width-3,1,colors.edge+'88');
      pixel(ctx,x+1,y+height-2,width-3,1,colors.shade+'67');
      for(let j=0;j<6;j++){
        const px=x+2+random()*(width-5),py=y+2+random()*(height-4);
        pixel(ctx,px,py,1+random()*5,1,j%2?colors.edge+'48':colors.shade+'48');
      }
      if(random()<.16){
        const px=x+width*.5,py=y+height*.24;
        detailLine(ctx,px,py,px+6,py+3,colors.shade+'71');
        detailLine(ctx,px+6,py+3,px+7,py+8,colors.shade+'71');
      }
    }
  }
  ctx.restore();
  steppedFacing(ctx,outline,theme);
}

function entrancePlinth(ctx,{x,y,width},theme) {
  const c=stone[theme],random=randomFrom(Math.round(x+y));
  for(const [spread,drop,k] of [[13,14,0],[8,7,1],[3,0,2]]) {
    const l=x-width/2-spread,r=x+width/2+spread,py=y+drop;
    polygon(ctx,c.dark+'bb',[[l-2,py-10],[r+2,py-10],[r+3,py+3],[r-1,py+7],[l+1,py+7],[l-3,py+3]]);
    polygon(ctx,c.tiles[k],[[l,py-9],[r,py-9],[r,py-1],[r-4,py+2],[l+4,py+2],[l,py-1]]);
    pixel(ctx,l+4,py+2,r-l-7,4,c.face);
    detailLine(ctx,l+4,py+1,r-4,py+1,c.edge);
    for(let px=l+9+k*6;px<r-6;px+=23) {
      pixel(ctx,px,py+2,1,4,c.dark);
      pixel(ctx,px+1,py+3,1,2,c.joint);
      if(random()<.36) pixel(ctx,px+2,py+5,3+random()*4,1,c.moss);
    }
  }
}

function trainingGround(ctx) {
  const c=stone.sword;
  for(const x of [671,900]){
    pixel(ctx,x-4,821,7,218,c.dark+'52');
    pixel(ctx,x-3,827,4,210,c.edge+'b0');
    for(let y=837;y<1034;y+=34){
      pixel(ctx,x-6,y,11,8,c.joint);
      pixel(ctx,x-5,y,9,6,c.edge);
      pixel(ctx,x-2,y+2,3,2,'#6f826c');
    }
  }
  for(const x of [705,785,865]){
    polygon(ctx,'#9da99a',[[x-23,887],[x+23,887],[x+25,973],[x-25,973]]);
    detailLine(ctx,x-20,890,x-22,968,'#6d8679',2);
    detailLine(ctx,x+20,890,x+22,968,'#d3c8a7',2);
    for(let y=927;y<967;y+=13)
      polygon(ctx,'#bdc4a7',[[x-8,y+3],[x,y],[x+8,y+3],[x,y+5]]);
  }
  const x=785,y=998;
  polygon(ctx,'#637e70',[[x-34,y+4],[x-12,y-14],[x+12,y-14],[x+34,y+4],[x+13,y+20],[x-13,y+20]]);
  polygon(ctx,'#d2ccb0',[[x,y-10],[x+5,y-1],[x+5,y+12],[x-5,y+12],[x-5,y-1]]);
  detailLine(ctx,x-12,y+9,x+12,y+9,'#b3a883',2);
  detailLine(ctx,x,y-8,x,y+14,'#819884');
  for(const [a,b] of [[742,1042],[744,1064]]){
    detailLine(ctx,a,b,x*2-a,b,'#c6c6a8aa');
    detailLine(ctx,a,b+1,x*2-a,b+1,'#535f5c88');
  }
}

function drawLibraryPond(ctx) {
  const {x,y,rx,ry,outline:bank}=libraryPond;
  const waterline=libraryPondWaterline;
  const curb=bank.map(([px,py])=>[x+(px-x)*1.075,y+(py-y)*(py>y?1.095:1.085)]);
  polygon(ctx,'#4c435766',curb.map(([px,py])=>[px+2,py+5]));
  drawRetainingEdge(ctx,curb.slice(5,13),5,sealStone,9173);
  polygon(ctx,'#807b84',curb);
  polygon(ctx,'#37535e',bank);
  const split=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
  for(let i=0;i<curb.length;i++){
    const next=(i+1)%curb.length;
    const [a,b]=[curb[i],curb[next]],[c,d]=[bank[i],bank[next]];
    const pieces=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/17);
    const near=(a[1]+b[1])/2>y;
    const tones=near?['#bab1a7','#b1a9a3','#c2b7a9']:['#a6a0a0','#ada6a7','#b8b0aa'];
    for(let k=0;k<pieces;k++){
      const t=k/pieces,s=(k+.95)/pieces;
      const start=split(a,b,t),end=split(a,b,s),insideStart=split(c,d,t),insideEnd=split(c,d,s);
      polygon(ctx,tones[(i+k)%tones.length],[start,end,insideEnd,insideStart]);
      outline(ctx,[start,end],near?'#d7c9b6':'#c0b7ac',1,false);
      outline(ctx,[insideStart,insideEnd],near?'#7e777d':'#d6c6ad',1,false);
    }
    const lowA=waterline[i],lowB=waterline[next];
    polygon(ctx,near?'#2c4153':'#55737d',[c,d,lowB,lowA]);
    if(!near) {
      const midA=split(c,lowA,.54),midB=split(d,lowB,.54);
      polygon(ctx,'#3f5967',[midA,midB,lowB,lowA]);
      outline(ctx,[midA,midB],'#293f51',1,false);
      outline(ctx,[c,lowA],'#384f5f',.8,false);
    }
  }
  polygon(ctx,'#37535e',waterline);
  ctx.save();
  ctx.clip();
  const grad=ctx.createLinearGradient(x-8,y-ry,x+24,y+ry);
  grad.addColorStop(0,'#537987');
  grad.addColorStop(.29,'#355569');
  grad.addColorStop(.61,'#244357');
  grad.addColorStop(.87,'#365f6d');
  grad.addColorStop(1,'#496f76');
  ctx.fillStyle=grad;
  ctx.fillRect(x-rx-2,y-ry-2,rx*2+4,ry*2+4);
  const random=randomFrom(64159);
  for(let k=0;k<283;k++){
    const px=x+(random()-.5)*rx*2,py=y+(random()-.5)*ry*2;
    const glints=['#a5c0b12d','#aebca650','#2f4d5b4c','#779c9d3d','#b5b6a039'];
    pixel(ctx,px,py,1+random()*12,1,glints[k%glints.length]);
  }
  for(const [px,py] of [[3216,558],[3221,562],[3223,567],[3336,646],[3349,635],
    [3328,655],[3298,666],[3193,605],[3200,608],[3203,622],[3323,550]]){
    const r=3+random()*4;
    ellipse(ctx,'#344e51',px+.8,py+2,r,r*.52);
    ellipse(ctx,'#68876d',px,py,r,r*.55);
    ellipse(ctx,'#8fab81',px-1,py-.7,r*.79,r*.39);
    polygon(ctx,'#50787a',[[px,py],[px+r+.5,py-1],[px+r,py+1]]);
    if(random()<.43){
      pixel(ctx,px-2,py-3,5,2,'#b690a6');
      pixel(ctx,px-1,py-5,3,3,'#edc4c1');
      pixel(ctx,px,py-3,1,1,'#d8bd87');
    }
  }
  ctx.restore();
  for(let i=0;i<waterline.length;i++){
    const a=waterline[i],b=waterline[(i+1)%waterline.length];
    outline(ctx,[a,b],(a[1]+b[1])/2<y?'#7eafb88a':'#1c334a',1.2,false);
  }
}

function timberWalk(ctx,item) {
  const {x,y,w,depth,theme}=item,l=x-w/2+5,span=w-10;
  const colors=stone[theme];
  ellipse(ctx,colors.dark+'58',x+4,y-1,span*.53,9);
  pixel(ctx,l-3,y-depth-1,span+6,depth+5,colors.dark);
  pixel(ctx,l,y-depth,span,depth,theme==='library'?'#625457':'#748075');
  const random=randomFrom(Math.round(x+y));
  const plank=theme==='library'
    ? [['#65545a','#6d5c5e','#71605e'],['#7e6d61','#837366','#8d7c6b'],['#998872','#b09a81','#a18d75']]
    : [['#758176','#7f8a7e','#849088'],['#8f9a89','#96a18e','#9da48e'],['#a6ad98','#b2b4a0','#aab09c']];
  const rowHeight=theme==='library'?7:10;
  for(let py=y-depth+1,row=0;py<y-1;py+=rowHeight,row++){
    const stagger=(row%2)*12,tones=plank[Math.min(2,Math.floor((py-y+depth)*3/depth))];
    for(let px=l-stagger;px<l+span;px+=26){
      const a=Math.max(l+1,px),b=Math.min(l+span-1,px+25),h=Math.min(rowHeight-1,y-1-py);
      if(b<=a) continue;
      pixel(ctx,a,py,b-a,h,tones[Math.floor(random()*tones.length)]);
      pixel(ctx,a+1,py,b-a-1,1,colors.edge+'4a');
      if(b-a>6) pixel(ctx,a+3+random()*(b-a-6),py+1,3+random()*3,1,colors.shade+'63');
    }
  }
  detailLine(ctx,l,y,l+span,y,colors.edge);
  if(item.posts) for(const post of item.posts) ellipse(ctx,colors.dark+'70',post.x+1,post.y+1,6,3);
}

function libraryBenches(ctx) {
  const colors=stone.library;
  for(const [x,y,w] of [[3175,690,34],[3339,695,36],[3412,578,35]]){
    pixel(ctx,x-w/2,y+1,w,6,colors.dark);
    pixel(ctx,x-w/2,y,w,5,'#817065');
    pixel(ctx,x-w/2-1,y-2,w+2,3,'#b49e86');
    for(let px=x-w/2+5;px<x+w/2;px+=7) pixel(ctx,px,y,1,3,'#d3b994');
  }
}

export function drawAcademyGround(ctx,theme) {
  const {hall,outline}=islandCompounds[theme];
  stoneFloor(ctx,outline,theme);
  if(theme==='sword') {
    entrancePlinth(ctx,hall,theme);
    trainingGround(ctx);
  } else {
    drawLibraryPond(ctx);
    libraryBenches(ctx);
  }
  for(const item of islandStructures) if(item.theme===theme) timberWalk(ctx,item);
}
