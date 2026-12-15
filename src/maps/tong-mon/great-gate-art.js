import {drawStaticSprite} from './static-sprite.js';
import {canvas,clamp,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {gameFont} from '../../engine/game-font.js';
import {arc,beveled,contour,diamond,outline,TAU,wash} from './inlay-art.js';
import {carveStone,etch,jewel,mirrored,scroll,stoneCourse} from './seal-stone-art.js';
import {glazedRoof,lotusWings} from './mountain-roof.js';
import {drawGateFlags} from './gate-flags.js';
import {gateGuardian} from './gate-guardian.js';
import {gateGuardianX,gateTowerX,gateWallEnd,greatGatePosts} from './plaza-layout.js';
import {carveDoors,drawDoors} from './gate-doors.js';

const ink='#142237',gold='#deb06b',ivory='#fff1bf',jade='#88ffe1';
const marble=['#788c90','#9bada3','#415368','#a4b4ae','#eee4c5'];
const basalt=['#344758','#617475','#223247','#627579','#a7b9aa'];
const brass=['#916342','#d4995a','#624035','#d9a662','#ffeaab'];
const line=(g,points,color,w=1)=>outline(g,points,color,w,false);

function stroke(g,color,width) {
  g.strokeStyle=color;
  g.lineWidth=width;
  g.stroke();
}

function cartouche(g,x,y,r) {
  ellipse(g,ink,x,y,r,r);
  arc(g,x,y,r-1,r-1,0,TAU,gold,1.35);
  arc(g,x,y,r-3,r-3,0,TAU,'#4c9388',.9);
  g.save();
  g.translate(x,y);
  for(let i=0;i<8;i++) {
    g.rotate(TAU/8);
    g.beginPath();
    g.moveTo(0,0);
    g.bezierCurveTo(-1,-4,-5,-6,0,3-r);
    g.bezierCurveTo(5,-6,1,-4,0,0);
    g.fillStyle=i%2?'#279983':'#195c61';
    g.fill();
    stroke(g,i%2?ivory:gold,.9);
    diamond(g,0,-r*.54,1.1,2.6,jade);
  }
  jewel(g,0,0,r*.22,r*.27,jade);
  diamond(g,0,0,1.8,2.8,ivory);
  g.restore();
}

function outerWall(g) {
  const end=gateWallEnd;
  pixel(g,202,-73,end-202,70,ink);
  for(let row=0;row<5;row++) {
    const y=-65+row*11;
    for(let x=201+row%2*14;x<end;x+=29) {
      const w=Math.min(28,end-x);
      pixel(g,x,y,w,10,row%2?'#586976':'#63757e');
      pixel(g,x,y,w,1,'#a2b3a3');
    }
  }
  for(const x of [235,281]) {
    pixel(g,x-6,-65,12,57,basalt[2]);
    pixel(g,x-5,-63,8,54,marble[0]);
    pixel(g,x-5,-63,2,54,marble[1]);
    pixel(g,x-7,-18,14,8,basalt[0]);
    jewel(g,x,-33,3.2,7,'#69b3a4');
  }
  for(const [y,h,color] of [[-12,8,basalt[0]],[-13,2,marble[1]],[-8,1,gold],[-66,6,ink],[-62,1,gold]])
    pixel(g,201,y,end-201,h,color);
  for(let x=232;x<=end-12;x+=18) {
    pixel(g,x,-9,1,5,ink);
    pixel(g,x+1,-7,1,3,marble[0]);
  }
  // A projecting stone buttress finishes the wall at the approach to each bridge.
  g.save();
  g.translate(end-7,-3);
  stoneCourse(g,0,8,10,3,5,13,basalt);
  stoneCourse(g,0,7,9,3,13,16,brass);
  stoneCourse(g,0,6,8,3,16,60,marble);
  stoneCourse(g,0,8,10,3,60,63,brass);
  jewel(g,0,-33,3.2,7,jade);
  g.restore();
  g.save();
  g.translate(274,0);
  glazedRoof(g,{half:71,span:50,crown:-85,depth:19,lift:8,cols:24});
  g.restore();
}

// Raised bronze glyphs are independent of installed CJK fonts.
function glyphs(g) {
  const strokes=[
    [[-7,-4],[2,-7],[-2,0],[7,-2],[1,3],[1,8],[-3,5]],
    [[-6,-6],[6,-6],[0,-1],[-6,2],[5,2],[0,8],[0,-8]],
    [[-6,-4],[0,-7],[6,-4],[0,1],[-6,-4],[0,1],[0,8],[5,4]],
  ];
  for(const [i,path] of strokes.entries()) {
    const points=path.map(([x,y])=>[x,y-110+i*24]);
    contour(g,points,false,.32);
    stroke(g,'#189c8f',4.2);
    stroke(g,'#ceffef',1.65);
    diamond(g,-6,-103+i*24,1.2,1.8,jade);
  }
}

function watchtower(g) {
  g.save();
  g.translate(gateTowerX,0);
  stoneCourse(g,0,28,22,6,10,18,basalt);
  stoneCourse(g,0,26,20,6,18,25,marble);
  stoneCourse(g,0,24,17,5,25,29,brass);
  stoneCourse(g,0,22,17,4,29,139,marble);
  for(let y=-119;y<-23;y+=17) {
    line(g,[[-22,y-2],[-18,y],[18,y],[22,y-2]],'#415368',.9);
    pixel(g,-17,y+1,34,1,'#b8c5b7');
  }
  polygon(g,ink,beveled(0,-81,15,53,5));
  outline(g,beveled(0,-81,13.3,51,4),gold,1.4);
  polygon(g,'#153b49',beveled(0,-81,11,48,4));
  glyphs(g);
  jewel(g,0,-40,5,8,jade);
  stoneCourse(g,0,26,20,5,134,140,basalt);
  stoneCourse(g,0,29,20,5,140,143,brass);
  pixel(g,-24,-149,48,17,ink);
  for(let x=-20;x<=20;x+=8) {
    pixel(g,x-2,-145,4,10,'#b56936');
    pixel(g,x-1,-142,2,7,'#ffd984');
  }
  glazedRoof(g,{half:46,span:24,crown:-166,depth:21,lift:9,cols:16});
  lotusWings(g,-168,.54);
  jewel(g,0,-171,5.5,10,jade);
  g.restore();
}

function guardianPlinth(g) {
  g.save();
  g.translate(gateGuardianX,0);
  stoneCourse(g,0,36,25,6,9,14,basalt);
  stoneCourse(g,0,34,23,5,14,18,marble);
  stoneCourse(g,0,32,20,5,18,32,basalt);
  mirrored(g,()=>{
    etch(g,[[5,-15],[13,-19],[22,-19],[24,-16],[21,-13],[18,-15]]);
    pixel(g,26,-20,1,11,marble[1]);
  });
  jewel(g,0,-15,5,4,jade);
  stoneCourse(g,0,34,20,6,32,35,brass);
  stoneCourse(g,0,36,21,6,35,39,marble);
  g.translate(0,-32);
  gateGuardian(g);
  g.restore();
}

function post(g,{offset,halfWidth,front,back,rear}) {
  g.save();
  const r=halfWidth,d=front-back;
  g.translate(offset,front-d*.5);
  stoneCourse(g,0,r,d,6,0,6,basalt);
  stoneCourse(g,0,r-2,d-2,5,6,17,marble);
  stoneCourse(g,0,r,d,6,17,20,brass);
  stoneCourse(g,0,r-4,d-6,4,20,119,rear?basalt:marble);
  if(!rear) {
    const panel=beveled(0,-44,11,40,5);
    polygon(g,ink,panel);
    outline(g,panel,gold,1.6);
    mirrored(g,()=>{
      etch(g,[[0,-8],[6,-16],[6,-28],[2,-24]]);
      etch(g,[[0,-80],[6,-73],[6,-60],[2,-65]]);
      line(g,[[0,-70],[7,-46],[0,-18]],'#51b39f',1.4);
    });
    jewel(g,0,-45,5,14,jade);
    diamond(g,0,-45,2,8,ivory);
    stoneCourse(g,0,r-1,d-4,4,99,104,brass);
    stoneCourse(g,0,r+2,d,6,104,114,basalt);
  }
  g.restore();
}

function lantern(g,x,y) {
  g.save();
  g.translate(x,y);
  line(g,[[0,-34],[0,-9]],ink,3.2);
  line(g,[[0,-34],[0,-9]],gold,1.2);
  const body=beveled(0,0,9,13,3);
  polygon(g,'#e77929',body);
  outline(g,body,ink,2.2);
  polygon(g,'#ffce6d',beveled(0,0,7,11,2));
  diamond(g,0,0,4,11,'#ffffce');
  mirrored(g,()=>{
    pixel(g,5,-11,1,23,'#97441c');
    etch(g,[[0,-17],[7,-12],[12,-12],[13,-15]]);
    etch(g,[[0,16],[7,12],[11,12]]);
  });
  pixel(g,-1,15,2,9,'#c1512a');
  diamond(g,0,17,2,3,gold);
  wash(g,0,0,22,26,'#ffae416e');
  g.restore();
}

function lintel(g) {
  pixel(g,-146,-127,292,28,ink);
  for(const y of [-116,-101]) {
    pixel(g,-145,y,290,4,'#965138');
    pixel(g,-144,y,288,1,gold);
  }
  mirrored(g,()=>{
    for(let x=5;x<144;x+=14) {
      pixel(g,x-4,-119,9,13,'#694037');
      pixel(g,x-3,-118,7,2,'#ab6845');
      jewel(g,x,-108,2,3.3,jade);
    }
    // Deep stepped corbels connect the central plaque to the piers.
    const brace=[[17,-98],[83,-98],[77,-72],[67,-63],[58,-69],[54,-76],
      [43,-79],[39,-83],[25,-85]];
    contour(g,brace,true,.3);
    g.fillStyle=basalt[0];
    g.fill();
    stroke(g,ink,2.5);
    stroke(g,gold,1.15);
    contour(g,[[22,-89],[37,-87],[51,-82],[60,-75],[69,-72]]);
    stroke(g,ink,3);
    stroke(g,gold,1.4);
    scroll(g,44,-83,.81);
    scroll(g,61,-76,.95);
    lantern(g,54,-62);
    lantern(g,116,-74);
  });
}

function inscription(g,name) {
  g.save();
  g.translate(0,-103);
  const edge=beveled(0,0,76,17,6);
  polygon(g,'#153646',edge);
  outline(g,edge,ink,6);
  outline(g,edge,'#a86f3d',3.8);
  outline(g,edge,'#ffe1a0',1.3);
  outline(g,beveled(0,0,72,14,5),'#95ab88',1);
  wash(g,0,-2,64,17,'#228d7880');
  mirrored(g,()=>{
    etch(g,[[43,16],[51,19],[63,19],[78,10],[81,1],[87,-3]]);
    etch(g,[[44,-17],[63,-19],[78,-14],[83,-16],[85,-20]]);
    jewel(g,65,0,5,9,jade);
    diamond(g,55,0,3,2,gold);
  });
  lotusWings(g,16,.59);
  jewel(g,0,16,5,8,jade);
  g.font=gameFont(20);
  g.textAlign='center';
  g.fillStyle='#110f20';
  g.fillText(name,1,7);
  g.fillStyle='#ffebaa';
  g.fillText(name,0,6);
  g.restore();
}

function upperStorey(g) {
  pixel(g,-90,-181,180,30,ink);
  mirrored(g,()=>{
    for(let x=15;x<84;x+=12) {
      pixel(g,x,-172,9,15,'#99482a');
      pixel(g,x,-168,9,9,'#ffbb69');
      outline(g,[[x,-164],[x+4.5,-170],[x+9,-164],[x+4.5,-158]],'#59292b',1.2);
      pixel(g,x-2,-173,1,17,gold);
    }
    pixel(g,1,-158,90,1,gold);
  });
  glazedRoof(g,{half:111,span:66,crown:-201,depth:26,lift:15,cols:34,dragonScale:.78});
  glazedRoof(g,{half:158,span:103,crown:-153,depth:32,lift:20,cols:50,dragonScale:1});
  lotusWings(g,-203,.97);
  jewel(g,0,-205,7,16,jade);
  diamond(g,0,-205,2.6,10,ivory);
  // The lower ridge supports a lotus fan, visible against the darker tiles.
  lotusWings(g,-139,1.36);
  mirrored(g,()=>{
    const leaf=[[0,-134],[12,-156],[26,-167],[22,-151],[13,-142]];
    contour(g,leaf,true,.22);
    g.fillStyle='#285b60';
    g.fill();
    stroke(g,ink,3.4);
    stroke(g,gold,1.45);
    line(g,[[9,-142],[19,-157]],jade,1.5);
    scroll(g,16,-134,1.08);
  });
  jewel(g,0,-159,6,13,jade);
  cartouche(g,0,-137,17);
  wash(g,0,-137,30,28,'#51fcd83d');
}

const haloY=-141,haloRX=135,haloRY=86;
function skySeal(g) {
  wash(g,0,-181,161,54,'#46ffd37d');
  for(const [r,c,w] of [[1,'#37fccd33',13],[1,'#45e1c48a',6],[1,'#cefff5',1.6],
    [.95,'#eed896',.9],[.85,'#79f3ce',1]]) {
    arc(g,0,haloY,haloRX*r,haloRY*r,Math.PI,TAU,c,w);
  }
  for(let i=0;i<=60;i++) {
    const a=Math.PI+i*Math.PI/60;
    const x=Math.cos(a)*haloRX,y=Math.sin(a)*haloRY;
    if(i%6===0) diamond(g,x*.95,haloY+y*.95,2.3,3.6,ivory);
    else line(g,[[x*.95,haloY+y*.95],[x*.90,haloY+y*.90]],'#98ffddc0',.85);
  }
  // Broken bands of cloud wrap around the rising arc.
  mirrored(g,()=>{
    for(const [x,y,k] of [[113,-186,.84],[58,-217,.58]]) {
      g.save();
      g.translate(x,y);
      g.scale(k,k);
      const cloud=[[-25,4],[-14,0],[-10,-6],[-3,-7],[0,-12],[7,-14],[14,-11],
        [17,-5],[23,-5],[29,-2],[39,-1],[25,1],[11,0],[7,-5],[4,-4],[6,0],[1,3]];
      contour(g,cloud,true);
      g.fillStyle='#50b7ab';
      g.fill();
      contour(g,cloud.slice(0,12));
      stroke(g,'#d6fff0',2);
      contour(g,[[-8,-3],[-3,-5],[2,-3],[2,0],[-3,1]]);
      stroke(g,'#b4ffed',1.3);
      g.restore();
    }
  });
}

function gateFacade(g,name) {
  g.lineCap='round';
  skySeal(g);
  // Flush sill on the existing stair. The central seam remains visible when open.
  wash(g,0,-9,99,16,'#112132a1');
  polygon(g,basalt[0],beveled(0,-5,68,4.5,3));
  pixel(g,-65,-8,130,1,gold);
  pixel(g,-65,-3,130,1,'#aaaf91');
  for(let x=-56;x<=56;x+=14) diamond(g,x,-5.5,4,1.7,x%28?gold:jade);
  mirrored(g,()=>{
    wash(g,gateTowerX,-4,153,12,'#081830a6');
    outerWall(g);
    for(const postInfo of greatGatePosts) if(postInfo.main && postInfo.rear) post(g,postInfo);
    // The connecting bay is recessed behind both the tower and the statue.
    pixel(g,88,-109,103,38,'#26354a');
    for(let x=108;x<186;x+=13) {
      pixel(g,x,-98,8,18,'#6e4432');
      pixel(g,x+1,-96,6,12,'#e7a055');
      pixel(g,x+3,-96,2,12,ink);
    }
    g.save();
    g.translate(143,0);
    glazedRoof(g,{half:64,span:41,crown:-123,depth:21,lift:9,cols:20});
    g.restore();
    watchtower(g);
    for(const postInfo of greatGatePosts) if(postInfo.main && !postInfo.rear) post(g,postInfo);
  });
  lintel(g);
  upperStorey(g);
  inscription(g,name);
  mirrored(g,()=>guardianPlinth(g));
}

export function greatGateSprite({width:w,name}) {
  const h=244,anchor=8;
  const seams=[[-94,-6],[87,-13],[179,-11],[-315,-8],[253,-10],[-183,-97],[216,-75]];
  const image=carveStone(w,h-anchor,anchor,3629,seams,g=>gateFacade(g,name),3);
  return {image,w,h,anchor,doors:carveDoors(),open:0};
}

function guardianMist(ctx,side,t) {
  // Tangents match across the bends as the narrow tail drifts with the air.
  const sway=Math.sin(t*1.9+side)*4;
  const tail=4*Math.cos(t*2.4-side);
  ctx.save();
  ctx.translate(side*(gateGuardianX-30),-66);
  ctx.scale(side,1);
  const mist=ctx.createLinearGradient(0,0,0,36);
  mist.addColorStop(0,'#c7fff7');
  mist.addColorStop(.5,'#61ffe0b3');
  mist.addColorStop(1,'#32ebcd00');
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(-17,4,-10+sway,15,3+sway,17);
  ctx.bezierCurveTo(16+sway,19,10+tail,29,32+tail,34);
  ctx.bezierCurveTo(9+tail,34,15+sway,23,2+sway,21);
  ctx.bezierCurveTo(-11+sway,19,-20,4,0,0);
  ctx.fillStyle=mist;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(-17,4,-10+sway,15,3+sway,17);
  ctx.bezierCurveTo(16+sway,19,10+tail,29,32+tail,34);
  stroke(ctx,mist,1.6);
  ctx.beginPath();
  ctx.moveTo(-3,2);
  ctx.bezierCurveTo(-22,10,-1,30+sway,8,25+sway);
  ctx.bezierCurveTo(17,20+sway,8,17+sway,6,21+sway);
  stroke(ctx,mist,.85);
  wash(ctx,0,0,10,6,'#a2ffe983');
  ctx.restore();
}

function haloLights(ctx,t) {
  // Twin comets rise along the same ellipse as the carved seal.
  for(let i=0;i<3;i++) {
    const age=(i/3+t*.24)%1;
    const a=age*Math.PI/2;
    const x=haloRX*Math.cos(a),y=haloY-haloRY*Math.sin(a);
    ctx.save();
    ctx.globalAlpha*=Math.sin(age*Math.PI)**.65;
    for(const side of [-1,1]) {
      const head=side<0?Math.PI+a:TAU-a;
      const length=Math.min(.37,a);
      for(let j=0;j<4;j++) {
        const other=head+side*length*(j+1)/4;
        arc(ctx,0,haloY,haloRX,haloRY,Math.min(head,other),Math.max(head,other),'#b3fff763',1+j*.7);
      }
      wash(ctx,side*x,y,17,14,'#53ffdbd9');
      diamond(ctx,side*x,y,1.6,4,ivory);
      diamond(ctx,side*x,y,4,1,'#fffced');
    }
    ctx.restore();
  }
}

function greatGateLight(ctx,time,reduced,open) {
  const t=reduced?0:time;
  const pulse=Math.sin(t*1.47);
  ctx.lineCap='round';
  wash(ctx,0,-205,34+4*pulse,30,'#44ffd665');
  for(const side of [-1,1]) {
    const flame=Math.sin(t*3.2+side)+.4*Math.sin(t*5.4+side*2);
    wash(ctx,side*54,-62,29,34+flame*3,'#ffae465e');
    wash(ctx,side*116,-74,26,30-flame*3,'#ffb4395e');
    wash(ctx,side*gateTowerX,-88+16*pulse,18,54,'#39fcd852');
    wash(ctx,side*gateTowerX,-171,25,24,'#63ffd058');
    wash(ctx,side*(gateGuardianX-22),-73,11,11,'#72ffcc71');
    if(!reduced) guardianMist(ctx,side,t);
  }
  if(reduced) return;
  haloLights(ctx,t);
  if(open>0 && open<1) {
    ctx.save();
    ctx.globalAlpha*=Math.sin(open*Math.PI);
    wash(ctx,0,-137,44,33,'#83ffdc9c');
    wash(ctx,0,-6,77,9,'#88ffe5cb');
    for(const side of [-1,1]) {
      const tip=side*open*65;
      ctx.beginPath();
      ctx.moveTo(0,-5);
      ctx.quadraticCurveTo(tip*.65,-6,tip,-5);
      stroke(ctx,'#dcfff7',1.6);
      diamond(ctx,tip,-5,3,5,ivory);
    }
    ctx.restore();
  }
  for(let i=0;i<32;i++) {
    const side=i%2?1:-1,age=(t*.22+i*.382)%1;
    const x=side*(gateGuardianX-25+Math.sin(t+i+age*4)*9+age*42);
    const size=Math.sin(age*Math.PI);
    diamond(ctx,x,-60-age*55,size,size*2,i%3?jade:ivory);
  }
}

export function drawGreatGate(ctx,item,hero,time,reduced) {
  const {x,y,image,h,w,anchor}=item;
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  const depth=y-hero.y;
  const cover=clamp((w/2+9-Math.abs(x-hero.x))/26,0,1)*clamp(depth/12,0,1)*
    clamp((h-anchor-depth)/20,0,1);
  if(cover>0) drawGateCutaway(ctx,item,image,hero,cover,time,reduced);
  else {
    drawDoors(ctx,item);
    drawStaticSprite(ctx,image,x-w/2,y+anchor-h,w,h);
    ctx.translate(x,y);
    drawGateFlags(ctx,time,reduced);
    greatGateLight(ctx,time,reduced,item.open);
  }
  ctx.restore();
}

const cutaways=new WeakMap();
export function drawGateCutaway(ctx,item,upper,hero,opacity,time,reduced) {
  const {x,y,w,h,anchor}=item;
  const left=x-w/2,top=y+anchor-h,density=upper.width/w;
  let cutaway=cutaways.get(upper);
  if(!cutaway) {
    cutaway=canvas(upper.width,upper.height);
    cutaways.set(upper,cutaway);
  }
  const layer=cutaway.getContext('2d');
  layer.clearRect(0,0,upper.width,upper.height);
  if(item.doors) {
    layer.save();
    layer.setTransform(density,0,0,density,-left*density,-top*density);
    drawDoors(layer,item);
    layer.restore();
  }
  layer.drawImage(upper,0,0);
  // Cut through both the masonry and the moving embroidery behind the player.
  if(item.doors) {
    layer.save();
    layer.setTransform(density,0,0,density,upper.width/2,(h-anchor)*density);
    drawGateFlags(layer,time,reduced);
    greatGateLight(layer,time,reduced,item.open);
    layer.restore();
  }
  layer.save();
  layer.translate((hero.x-left)*density,(hero.y-top-31-(hero.jumpHeight??0))*density);
  const inside=item.doors?clamp((y-hero.y-10)/62,0,1):0;
  layer.scale((29+inside*182)*density,(53+inside*101)*density);
  layer.globalCompositeOperation='destination-out';
  layer.globalAlpha=opacity;
  const fade=layer.createRadialGradient(0,0,.25,0,0,1);
  fade.addColorStop(0,inside?'#000':'#000000ee');
  fade.addColorStop(.55,'#000000b9');
  fade.addColorStop(1,'transparent');
  layer.fillStyle=fade;
  layer.fillRect(-1,-1,2,2);
  layer.restore();
  ctx.save();
  ctx.globalAlpha*=1-inside*opacity*.57;
  ctx.drawImage(cutaway,left,top,w,h);
  ctx.restore();
}
