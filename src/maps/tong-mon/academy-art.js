import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {islandCompounds,islandStructures,libraryPond} from './island-layout.js';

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
  const colors=stone[theme],random=randomFrom(theme==='sword'?4109:7312);
  for(let i=0;i<outline.length;i++){
    const [ax,ay]=outline[i],[bx,by]=outline[(i+1)%outline.length];
    if(bx>ax+2) continue;
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/17));
    for(let k=0;k<n;k++){
      const x0=ax+(bx-ax)*k/n,y0=ay+(by-ay)*k/n,x1=ax+(bx-ax)*(k+1)/n,y1=ay+(by-ay)*(k+1)/n;
      if(withinOpening(theme,(x0+x1)/2,(y0+y1)/2)) continue;
      polygon(ctx,colors.dark,[[x0,y0],[x1,y1],[x1,y1+12],[x0,y0+12]]);
      polygon(ctx,colors.face,[[x0,y0+2],[x1,y1+2],[x1,y1+9],[x0,y0+9]]);
      detailLine(ctx,x0,y0+2,x1,y1+2,colors.edge);
      detailLine(ctx,x0,y0+7,x1,y1+7,colors.dark);
      detailLine(ctx,(x0+x1)/2,(y0+y1)/2+8,(x0+x1)/2,(y0+y1)/2+11,colors.joint);
      if(random()<.34) pixel(ctx,(x0+x1)/2,(y0+y1)/2+7,2+random()*7,2,colors.moss);
    }
  }
}

function stoneFloor(ctx,outline,theme) {
  const colors=stone[theme];
  polygon(ctx,colors.shade+'55',outline.map(([x,y])=>[x+3,y+10]));
  steppedFacing(ctx,outline,theme);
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

function lakeWater(ctx,pond) {
  const {x,y,rx,ry,outline}=pond;
  const curb=outline.map(([px,py])=>[x+(px-x)*1.067,y+(py-y)*1.09]);
  polygon(ctx,'#57585a',curb.map(([px,py])=>[px+1,py+3]));
  polygon(ctx,'#b4a99a',curb);
  for(let i=0;i<curb.length;i++){
    const [ax,ay]=curb[i],[bx,by]=curb[(i+1)%curb.length];
    const n=Math.ceil(Math.hypot(bx-ax,by-ay)/15);
    for(let k=1;k<=n;k++){
      const t=k/n,px=ax+(bx-ax)*t,py=ay+(by-ay)*t;
      detailLine(ctx,px,py,x+(px-x)*.92,y+(py-y)*.9,'#7d7681');
    }
  }
  polygon(ctx,'#38525a',outline);
  ctx.save();
  ctx.clip();
  const grad=ctx.createLinearGradient(x-rx,y-ry,x+rx,y+ry);
  grad.addColorStop(0,'#65847c');
  grad.addColorStop(.3,'#416971');
  grad.addColorStop(.75,'#3e6474');
  grad.addColorStop(1,'#67867e');
  ctx.fillStyle=grad;
  ctx.fillRect(x-rx-2,y-ry-2,rx*2+4,ry*2+4);
  const random=randomFrom(64159);
  for(let k=0;k<520;k++){
    const px=x+(random()-.5)*rx*2,py=y+(random()-.5)*ry*2;
    const glints=['#a5c0b12d','#aebca66c','#2f4d5b4c','#779c9d4a','#e3cba25a'];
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
  const wetRim=outline.map(([px,py])=>[x+(px-x)*.977,y+(py-y)*.977]);
  for(let i=0;i<outline.length;i++){
    const a=wetRim[i],b=wetRim[(i+1)%outline.length];
    detailLine(ctx,...a,...b,i<8?'#aac0aca0':'#294c5c99');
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
  if(item.id==='library-gallery'){
    // Broad central threshold stays clear and visibly open to the main stairs.
    for(let py=y-depth+1;py<y;py+=12){
      const h=Math.min(11,y-py),shade=py>y-15?'#a6a1a4':'#87838d';
      pixel(ctx,x-27,py,53,h,shade);
      pixel(ctx,x-25,py,49,1,'#c4b8ad80');
    }
    detailLine(ctx,x-29,y-depth,x-29,y,'#544a50',2);
    detailLine(ctx,x+27,y-depth,x+27,y,'#544a50',2);
  }
  detailLine(ctx,l,y,l+span,y,colors.edge);
  if(item.posts) for(const post of item.posts) ellipse(ctx,colors.dark+'70',post.x+1,post.y+1,6,3);
}

function gardenDetails(ctx) {
  const colors=stone.library;
  // Shelter and human scale along the pond's western bend.
  for(const [x,y,rx] of [[3140,554,10],[3132,584,12],[3160,651,16],[3198,687,14],
    [3308,698,9],[3372,656,8],[3386,583,11]]){
    ellipse(ctx,'#77768155',x,y+3,rx+2,5);
    polygon(ctx,'#72806a',[[x-rx,y+2],[x-rx*.6,y-4],[x+rx*.46,y-5],[x+rx,y-1],[x+rx*.65,y+3]]);
    for(let i=0;i<5;i++){
      const px=x+(i-2)*rx*.33,py=y-(i%3)*2;
      detailLine(ctx,px,py+1,px+2,py-3,'#4d6a5b');
      pixel(ctx,px+1,py-4,3,2,i%2?'#9eaa85':'#c0a0ab');
    }
  }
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
  entrancePlinth(ctx,hall,theme);
  if(theme==='sword') trainingGround(ctx);
  else {
    lakeWater(ctx,libraryPond);
    gardenDetails(ctx);
  }
  for(const item of islandStructures) if(item.theme===theme) timberWalk(ctx,item);
}

const timber={
  sword:{dark:'#31433e',face:'#728779',edge:'#b2c2a5',post:'#536b5b',shadow:'#314642',
    roof:['#35524d','#4f7165','#668579','#84a18c'],gold:'#b4ab76',paper:'#94b396'},
  library:{dark:'#453846',face:'#806276',edge:'#c8a99c',post:'#775449',shadow:'#493940',
    roof:['#554258','#6d536c','#866981','#9e8399'],gold:'#c4a073',paper:'#e3bb82'}
};

function drawColumn(g,x,y,height,c) {
  pixel(g,x-5,y-2,10,4,c.dark);
  pixel(g,x-4,y-3,8,3,c.edge);
  pixel(g,x-2,y-height,5,height,c.post);
  pixel(g,x-2,y-height,1,height,c.edge);
  pixel(g,x+2,y-height,1,height,c.shadow);
  pixel(g,x-4,y-height+3,9,3,c.post);
  pixel(g,x-4,y-height+2,8,1,c.gold);
}

function roof(g,x,y,w,h,c) {
  const l=x-w/2,r=x+w/2,ridge=y-h;
  const shape=[[l-2,y-3],[l+5,y-11],[l+4,y-18],[l+14,y-15],[l+25,ridge+4],
    [l+37,ridge],[r-35,ridge],[r-23,ridge+5],[r-13,y-15],[r-4,y-18],[r-5,y-11],[r+2,y-3],
    [r-7,y],[l+7,y]];
  polygon(g,c.dark,shape.map(([px,py])=>[px,py+4]));
  polygon(g,c.roof[0],shape);
  g.save();
  g.clip();
  for(let py=Math.round(ridge);py<y;py+=5){
    pixel(g,l-3,py,w+6,3,c.roof[1]);
    pixel(g,l-3,py+3,w+6,1,c.roof[2]);
    const offset=((py-Math.round(ridge))/5%2)*3;
    for(let x=l+2+offset;x<r;x+=7) {
      pixel(g,x,py,2,4,c.roof[0]);
      pixel(g,x+2,py+1,1,2,c.roof[3]);
    }
  }
  g.restore();
  for(let i=1;i<shape.length;i++){
    if(i===11) continue;
    detailLine(g,...shape[i-1],...shape[i],c.gold+'ce');
  }
  detailLine(g,l+8,y+1,r-8,y+1,c.dark,2);
  for(let px=l+11;px<r-7;px+=9) pixel(g,px,y+1,3,3,c.face);
  pixel(g,x-5,ridge-2,10,3,c.gold);
  pixel(g,x-1,ridge-5,3,4,c.edge);
}

function buildStructure(item) {
  const {kind,x,y,w,h,depth,theme}=item,l=x-w/2-5,top=y-h;
  const base=canvas(w+10,h+9),cap=canvas(w+10,h+9);
  const g=base.getContext('2d'),roofCtx=cap.getContext('2d'),c=timber[theme];
  g.translate(-l,-top);
  roofCtx.translate(-l,-top);
  if(kind==='arcade'){
    for(const post of item.posts) drawColumn(g,post.x,post.y,Math.max(14,post.y-y+35),c);
    pixel(roofCtx,x-w/2+4,y-37,w-8,7,c.shadow);
    pixel(roofCtx,x-w/2+6,y-35,w-12,1,c.gold);
    for(const post of item.posts.filter(post=>post.y>y-depth*.5)) {
      pixel(roofCtx,post.x-5,y-31,11,4,c.post);
      pixel(roofCtx,post.x-4,y-30,9,1,c.edge);
      pixel(roofCtx,post.x-3,y-28,7,3,c.post);
    }
  } else {
    const {x:left,w:span}=item.wall;
    pixel(g,left,y-42,span,40,c.shadow);
    pixel(g,left+1,y-38,span-2,35,c.face);
    pixel(g,left-1,y-4,span+2,4,c.dark);
    pixel(g,left-1,y-5,span+2,1,c.edge);
    for(let px=left+7;px<left+span-10;px+=19){
      pixel(g,px-2,y-27,15,22,c.shadow);
      pixel(g,px,y-25,11,17,c.paper);
      for(let a=px+2;a<px+11;a+=4) pixel(g,a,y-25,1,17,c.post);
      pixel(g,px,y-20,11,2,c.post);
      pixel(g,px,y-14,11,1,c.post);
      pixel(g,px+1,y-24,2,2,'#f2d39b');
    }
    for(const px of [left+2,x,left+span-2]) drawColumn(g,px,y-2,35,c);
  }
  roof(roofCtx,x,y-32,w,theme==='library'?35:25,c);
  if(kind==='annex' && depth>29) roof(roofCtx,x,y-51,w*.64,28,c);
  return {base,cap,l,top};
}

const sprites=new WeakMap();

export function drawIslandStructure(ctx,item,hero) {
  let art=sprites.get(item);
  if(!art){
    art=buildStructure(item);
    sprites.set(item,art);
  }
  ctx.drawImage(art.base,art.l,art.top);
  ctx.save();
  if(Math.abs(hero.x-item.x)<item.w*.48 && hero.y>=art.top+9 && hero.y<item.y+2)
    ctx.globalAlpha*=.36;
  ctx.drawImage(art.cap,art.l,art.top);
  ctx.restore();
}
