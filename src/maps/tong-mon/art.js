import {sealGateSprite} from './tran-uyen-art.js';
import {canvas, detailLine, ellipse, pixel, polygon, randomFrom} from '../../engine/pixels.js';
import {entranceGate,warmLantern} from './gate-art.js';

const architecture={
  small:{tile:'#3f6460',shadow:'#243e40',edge:'#88aaa0',beam:'#693f34',gold:'#cfa66e'},
  great:{tile:'#286d70',shadow:'#193f49',edge:'#8dc5b1',beam:'#794432',gold:'#e5bc75'},
  sword:{tile:'#5e8484',shadow:'#345259',edge:'#afd0c7',beam:'#65584b',gold:'#d3cea0'},
  herb:{tile:'#618357',shadow:'#314e39',edge:'#a9c18a',beam:'#735642',gold:'#e6c48a'},
  library:{tile:'#686187',shadow:'#3b3859',edge:'#ab9bbf',beam:'#5b484d',gold:'#ddba82'}
};

function roof(ctx,x,y,w,depth,colors) {
  const left=x-w/2,right=x+w/2;
  polygon(ctx,colors.shadow,[[left-13,y-15],[left+13,y-11],[left+34,y-depth+3],
    [right-34,y-depth+3],[right-13,y-11],[right+13,y-15],[right+10,y-2],
    [right-20,y+4],[left+20,y+4],[left-10,y-2]]);
  polygon(ctx,colors.tile,[[left-10,y-14],[left+13,y-15],[left+34,y-depth-2],[right-34,y-depth-2],
    [right-13,y-15],[right+11,y-17],[right+3,y-6],[right-21,y-1],[left+20,y-1],[left-6,y-6]]);
  for(let i=0;i<=w-20;i+=5) {
    const u=i/(w-20);
    const peak=left+34+(w-68)*u, eave=left+10+(w-20)*u;
    detailLine(ctx,peak,y-depth,eave,y-5,i%10?'#092f3b54':'#b0d9c267');
    if(i%15===0) pixel(ctx,eave,y-6,2,3,colors.edge);
    for(let band=1;band<4;band++) {
      const cross=band/4;
      pixel(ctx,peak+(eave-peak)*cross,y-depth+(depth-5)*cross,2,1,'#123f4d65');
    }
  }
  detailLine(ctx,left+34,y-depth-2,right-34,y-depth-2,colors.gold);
  detailLine(ctx,left+19,y+3,right-20,y+3,colors.gold);
  for(const side of [-1,1]) {
    const edge=x+side*w/2;
    polygon(ctx,colors.edge,[[edge-side*5,y-11],[edge+side*13,y-17],[edge+side*11,y-23],
      [edge+side*16,y-18],[edge+side*11,y-10],[edge,y-5]]);
    pixel(ctx,edge+side*9,y-15,5,2,colors.gold);
  }
}

function pillar(ctx,x,y,height,w,colors) {
  pixel(ctx,x-w/2-2,y-4,w+4,6,'#6a7671');
  pixel(ctx,x-w/2-3,y-8,w+6,4,'#b9c0ae');
  pixel(ctx,x-w/2,y-height,w,height-8,colors.beam);
  pixel(ctx,x-w/2+1,y-height,2,height-8,'#d29368');
  pixel(ctx,x+w/2-2,y-height,2,height-8,'#432d2c');
  pixel(ctx,x-w/2-2,y-height+1,w+4,4,colors.gold);
  pixel(ctx,x-w/2,y-19,w,2,colors.gold);
}

function nameBoard(ctx,name,y,gold) {
  if(!name) return;
  ctx.font='bold 8.5px serif';
  ctx.textAlign='center';
  const w=ctx.measureText(name).width+16;
  pixel(ctx,-w/2,y,w,15,'#312a24');
  pixel(ctx,-w/2+1,y+1,w-2,13,gold);
  pixel(ctx,-w/2+3,y+3,w-6,9,'#334743');
  ctx.fillStyle='#fff1c3';
  ctx.fillText(name,0,y+10);
}

function hall(ctx,item,colors) {
  const tower=item.type==='tower';
  ellipse(ctx,'#1f2a2b4f',8,2,110,13);
  polygon(ctx,'#82948e',[[-100,-7],[-88,-18],[87,-18],[103,-7],[91,4],[-91,4]]);
  pixel(ctx,-91,-4,182,4,'#c1c8b3');
  pixel(ctx,-88,-12,176,3,'#d9d9b8');
  pixel(ctx,-80,-59,160,47,'#744939');
  for(let x=-76;x<77;x+=14) {
    pixel(ctx,x,-57,10,42,'#986647');
    pixel(ctx,x+1,-55,8,25,'#313b36');
    for(let y=-53;y<-32;y+=5) pixel(ctx,x+1,y,8,1,'#ba9863');
    pixel(ctx,x+5,-54,1,23,'#ca9e68');
  }
  pixel(ctx,-17,-53,34,41,'#28362f');
  polygon(ctx,'#3f4637',[[-13,-12],[-10,-45],[12,-45],[13,-12]]);
  for(const x of [-78,-52,-24,24,52,78]) pillar(ctx,x,-9,55,6,colors);
  roof(ctx,0,-67,192,28,colors);
  if(tower || item.style==='great') {
    pixel(ctx,-43,-108,86,36,colors.beam);
    for(const x of [-31,-17,14,29]) {
      pixel(ctx,x,-101,6,20,'#283c3c');
      pixel(ctx,x+1,-99,1,16,colors.gold);
    }
    roof(ctx,0,-103,121,24,colors);
    if(tower) {
      pixel(ctx,-28,-131,56,25,colors.beam);
      roof(ctx,0,-128,70,18,colors);
      pixel(ctx,-1,-151,2,8,colors.gold);
    }
  }
  nameBoard(ctx,item.name,-59,colors.gold);
  for(const x of [-43,43]) warmLantern(ctx,x,-43,.82);
  for(let y=-9;y<=6;y+=3) {
    pixel(ctx,-21-y/2,y,42+y,2,'#a6b3a6');
    pixel(ctx,-20-y/2,y,40+y,1,'#dde0c7');
  }
}

function seal(ctx,item) {
  ellipse(ctx,'#30224167',0,1,98,17);
  polygon(ctx,'#40344c',[[-80,0],[-86,-32],[-66,-68],[-51,-82],[-36,-65],[-30,-38],[-33,0]]);
  polygon(ctx,'#6d5878',[[-86,-32],[-66,-68],[-51,-82],[-53,-48],[-59,-30],[-53,0],[-80,0]]);
  polygon(ctx,'#40344c',[[82,0],[86,-34],[68,-70],[49,-82],[37,-68],[29,-36],[30,0]]);
  polygon(ctx,'#75607e',[[82,0],[86,-34],[68,-70],[49,-82],[53,-48],[60,-29],[54,0]]);
  polygon(ctx,'#282435',[[-56,-69],[-34,-91],[39,-91],[59,-72],[32,-65],[-35,-65]]);
  polygon(ctx,'#9781aa',[[-52,-73],[-32,-87],[35,-87],[54,-73],[25,-75],[-24,-73]]);
  for(const x of [-64,65]) {
    detailLine(ctx,x,-49,x+4,-37,'#deb0d3');
    detailLine(ctx,x+4,-37,x-2,-27,'#deb0d3');
    pixel(ctx,x-3,-43,10,2,'#dca8cb');
  }
  nameBoard(ctx,item.name,-72,'#c6a0ba');
}

const entranceCuts={
  hall:[1378,48,794,642]
};
const precinctCuts={
  hall:[7,4,1522,472],
  pavilion:[161,511,425,493],
  'bell-arch':[804,510,620,488]
};
const peakCuts={
  herb:[23,265,704,453],
  library:[741,0,698,720],
  seal:[1450,176,722,540]
};

// Each pair gives the end of a mirrored slice and the row below its overhead art.
const entranceRoofLines={
  bell:[[.138,.69],[.283,.14],[.50,.69]],
  fallback:[[.20,.52],[.40,.58],[.50,.75]]
};

function splitEntrance(sprite,kind) {
  const {image}=sprite, {width,height}=image;
  const base=canvas(width,height), upper=canvas(width,height);
  const lowerCtx=base.getContext('2d'), upperCtx=upper.getContext('2d');
  lowerCtx.drawImage(image,0,0);
  upperCtx.drawImage(image,0,0);
  let start=0;
  for(const [fraction,roofLine] of entranceRoofLines[kind]) {
    const end=Math.round(width*fraction), row=Math.round(height*roofLine);
    for(const left of [start,width-end]) {
      lowerCtx.clearRect(left,0,end-start,row);
      upperCtx.clearRect(left,row,end-start,height-row);
    }
    start=end;
  }
  return {...sprite,entranceLayers:{base,upper}};
}

export function drawEntranceBase(ctx,{x,y,w,h,anchor,entranceLayers}) {
  ctx.drawImage(entranceLayers.base,x-w/2,y+anchor-h,w,h);
}

export function drawEntranceUpper(ctx,{x,y,w,h,anchor,entranceLayers},opacity=1) {
  ctx.save();
  ctx.globalAlpha*=opacity;
  ctx.drawImage(entranceLayers.upper,x-w/2,y+anchor-h,w,h);
  ctx.restore();
}

function paintedBuilding(item,image,cut) {
  const [sx,sy,sw,sh]=cut, w=item.width;
  const h=Math.round(w*sh/sw*.92);
  const density=Math.max(2,Math.min(4,sw/w));
  const art=canvas(Math.round(w*density),Math.round(h*density)), ctx=art.getContext('2d');
  ctx.scale(art.width/w,art.height/h);
  ctx.imageSmoothingQuality='high';
  if(item.style==='citadel' || item.style==='precinct') ctx.filter='saturate(1.08) contrast(1.05) brightness(1.09)';
  ctx.save();
  if(item.type==='pavilion' && item.style==='precinct') {
    const edge=[[0,0],[425,0],[425,379],[388,382],[362,397],[318,408],[275,412],
      [148,412],[106,407],[61,397],[34,382],[0,379]];
    ctx.beginPath();
    for(const [x,y] of edge) ctx.lineTo(x*w/425,y*h/493);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(image,sx,sy,sw,sh,0,0,w,h);
  ctx.restore();
  ctx.filter='none';
  if(item.name) {
    const scale=item.compound?1.18:item.style==='citadel'?1.55:w/200;
    const fraction=item.compound?(item.style==='sword'?.58:.617):
      item.type==='seal'?.25:item.style==='library'?.61:item.style==='citadel'?.556:.54;
    ctx.translate(w/2,h*fraction);
    ctx.scale(scale*.88,scale*.88);
    nameBoard(ctx,item.name,0,architecture[item.style]?.gold ?? '#d0b18a');
  }
  return {image:art,w,h,anchor:2};
}

export function buildingSprite(item,atlases={}) {
  if(item.type==='gate') return entranceGate(item);
  if(item.type==='seal') return sealGateSprite(item);
  const selected=item.compound ? (item.style==='sword'?atlases.swordHall:atlases.libraryHall)
    : item.style==='citadel' ? atlases.sectHall
    : item.style==='moon' ? atlases.moonPavilion
    : item.type==='bell-arch' ? atlases.bellArch
    : item.style==='precinct' && item.type==='pavilion' ? atlases.courtPavilion
    : item.style==='herb' ? atlases.herbHall
    : item.type==='seal' ? atlases.sealGate : undefined;
  if(selected) {
    const sprite=paintedBuilding(item,selected,[0,0,selected.naturalWidth,selected.naturalHeight]);
    return item.type==='bell-arch' ? splitEntrance(sprite,'bell') : sprite;
  }
  if(atlases.sectPrecinct && (item.style==='citadel' || item.style==='precinct')) {
    const sprite=paintedBuilding(item,atlases.sectPrecinct,precinctCuts[item.type]);
    return item.type==='bell-arch' ? splitEntrance(sprite,'bell') : sprite;
  }
  if(atlases.sectGates) {
    if(item.type==='hall' && (item.style==='great' || item.style==='citadel')) return paintedBuilding(item,atlases.sectGates,entranceCuts.hall);
  }
  if(atlases.sectPeaks) {
    if(item.style==='herb') return paintedBuilding(item,atlases.sectPeaks,peakCuts.herb);
    if(item.type==='tower' && item.style==='library') return paintedBuilding(item,atlases.sectPeaks,peakCuts.library);
    if(item.type==='seal') return paintedBuilding(item,atlases.sectPeaks,peakCuts.seal);
  }
  const scale=item.width/200, image=canvas(Math.ceil(234*scale*2),Math.ceil(168*scale*2));
  const ctx=image.getContext('2d');
  ctx.translate(image.width/2,156*scale*2);
  ctx.scale(scale*2,scale*2);
  const colors=architecture[item.style] ?? architecture.great;
  if(item.type==='seal') seal(ctx,item);
  else hall(ctx,item,colors);
  const sprite={image,w:image.width/2,h:image.height/2,anchor:image.height/2-156*scale};
  return item.type==='bell-arch' ? splitEntrance(sprite,'fallback') : sprite;
}

export function groveTreeSprite(seed,kind) {
  const image=canvas(103,120),ctx=image.getContext('2d'),random=randomFrom(seed);
  ctx.translate(51,111);
  const shade=kind==='autumn'?['#715c54','#8f784f','#af944f','#cfac5c','#dbc17d']
    :kind==='cloud'?['#545268','#716382','#8a7898','#b398aa','#c8b0bf']
    :kind==='silver'?['#455f6c','#748e9c','#a3bdc5','#cadee0','#eef3eb']
    :kind==='jade'?['#32545c','#41776f','#5cb9a0','#a5e0b8','#ccedd0']
    :kind==='coral'?['#694f50','#a06f5a','#d58565','#e6b163','#ffe0a5']
    :kind==='crimson'?['#3b2830','#6e2634','#a83a44','#d6655e','#f29a86']
    :kind==='plum'?['#40283a','#7a3452','#b05474','#de8aa4','#f6c2d0']
    :kind==='orchid'?['#493754','#74547c','#a87eb2','#d6a1c9','#edcbdf']
      :['#4c4655','#675c6c','#847487'];
  ellipse(ctx,'#25383a43',12,0,37,6);
  polygon(ctx,shade[0],[[-5,2],[-2,-16],[-5,-42],[-1,-58],[2,-93],[6,-97],[4,-66],
    [4,-53],[8,-37],[4,-17],[7,3]]);
  detailLine(ctx,-3,0,2,-53,shade[1],2);
  for(const [x,y,tipX,tipY] of [[0,-39,-28,-68],[4,-47,29,-72],[0,-56,-20,-85],
    [2,-65,21,-93],[4,-76,6,-108]]) {
    detailLine(ctx,x,y,(x+tipX)/2,tipY+10,shade[0],3);
    detailLine(ctx,(x+tipX)/2,tipY+10,tipX,tipY,shade[1]);
    if(kind==='withered') {
      detailLine(ctx,tipX,tipY,tipX-4,tipY-9,shade[1]);
      detailLine(ctx,(x+tipX)/2,tipY+10,tipX+8,tipY-5,shade[2]);
      ellipse(ctx,'#a18c9b4c',tipX-2,tipY,3,1);
      continue;
    }
    const radius=9+random()*9;
    polygon(ctx,shade[1],[[tipX-radius,tipY],[tipX-radius+3,tipY-radius*.49],[tipX-3,tipY-radius*.88],
      [tipX+radius*.51,tipY-radius*.62],[tipX+radius,tipY-2],[tipX+radius*.74,tipY+6],
      [tipX,tipY+radius*.68],[tipX-radius*.70,tipY+radius*.48]]);
    for(let i=0;i<68;i++) {
      const angle=random()*Math.PI*2, distance=Math.sqrt(random())*radius;
      const px=tipX+Math.cos(angle)*distance,py=tipY+Math.sin(angle)*distance*.63;
      const color=shade[py<tipY?2+i%3:1+i%3];
      pixel(ctx,px,py,1+random()*4,1+random()*3,color);
      if(i%7===0) pixel(ctx,px-1,py-1,2,1,shade[4]);
    }
  }
  return image;
}

export function createRockSprite(seed,palette) {
  const image=canvas(188,158),ctx=image.getContext('2d'),random=randomFrom(seed);
  ctx.scale(2,2);
  ctx.translate(47,70);
  const h=27+random()*28, lean=(random()-.5)*16;
  const shell=[[-43,-3],[-35,-h*.55],[-16+lean,-h],[1+lean,-h-5],
    [23,-h*.77],[37,-h*.36],[42,-5],[29,2],[13,5],[-21,4]];
  polygon(ctx,palette[0],shell);
  ctx.save();
  ctx.beginPath();
  for(const [x,y] of shell) ctx.lineTo(x,y);
  ctx.closePath();ctx.clip();
  polygon(ctx,palette[1],[[-36,-h*.63],[-16+lean,-h],[3+lean,-h-6],[24,-h*.77],
    [35,-h*.40],[18,-h*.27],[1,-h*.35],[-12,-h*.21],[-24,-h*.28]]);
  polygon(ctx,palette[2],[[-36,-h*.48],[-15+lean,-h],[4+lean,-h-6],[15,-h*.79],
    [4,-h*.60],[-5,-h*.65],[-13,-h*.43],[-26,-h*.35]]);
  polygon(ctx,'#203b4561',[[17,-h*.69],[25,-h*.69],[37,-h*.39],[42,-5],
    [28,2],[12,5],[19,-7],[23,-h*.25]]);
  polygon(ctx,'#344d4e54',[[-32,-h*.53],[-23,-h*.25],[-12,-h*.21],[-10,-5],
    [-21,5],[-39,-1],[-29,-10]]);
  for(let i=0;i<32;i++) {
    const x=-35+random()*69,y=-h-3+random()*(h+2),w=2+random()*7;
    const color=i%5===0?'#4c664c72':i%3===0?'#c7c7aa4f':'#283f4550';
    polygon(ctx,color,[[x,y],[x+w*.72,y-2],[x+w,y],[x+w*.33,y+2]]);
  }
  for(const [x,y,dx,dy] of [[-29,-h*.43,13,-7],[-16,-h*.19,13,-4],[4,-h*.52,13,-4],
    [20,-h*.30,10,-3],[-2,-h*.34,9,-4],[18,-h*.10,14,-4]]) {
    detailLine(ctx,x,y,x+dx,y+dy,'#2e444a77');
    detailLine(ctx,x,y+.8,x+dx,y+dy+.8,'#bdc2ae73');
  }
  ctx.restore();
  return {image,outline:shell.map(([x,y])=>[x/94,y/79])};
}

export function drawSign(ctx,item) {
  const {x,y,text}=item;
  ctx.save();
  ctx.font='bold 7px serif';
  const half=Math.ceil(ctx.measureText(text).width/2)+7;
  ellipse(ctx,'#27363863',x+2,y+1,9,2.2);
  polygon(ctx,'#667167',[[x-5,y-2],[x-3,y-5],[x+3,y-5],[x+6,y-2],[x+5,y+1],[x-4,y+1]]);
  pixel(ctx,x-4,y-3,8,1,'#a5af95');
  pixel(ctx,x-2,y-26,4,24,'#473832');
  pixel(ctx,x-1,y-21,1,18,'#957153');
  polygon(ctx,'#3f3531',[[x-half,y-24],[x-half+2,y-26],[x+half-2,y-26],[x+half,y-24],
    [x+half,y-12],[x+half-2,y-11],[x-half+2,y-11],[x-half,y-12]]);
  pixel(ctx,x-half+1,y-25,half*2-2,11,'#795a43');
  pixel(ctx,x-half+2,y-24,half*2-4,1,'#b99669');
  pixel(ctx,x-half+2,y-13,half*2-4,1,'#503f35');
  for(const side of [-1,1]) pixel(ctx,x+side*(half-3),y-21,1,2,'#dcc08b');
  ctx.textAlign='center';ctx.fillStyle='#fff0c7';
  ctx.fillText(text,x,y-15);
  ctx.restore();
}

let pillarLanternSprite;

export function drawPillarLantern(ctx,x,y) {
  if(!pillarLanternSprite) {
    const sprite=canvas(32,48), stone=sprite.getContext('2d');
    stone.translate(13,43);
    ellipse(stone,'#30433f51',4,1,11,2.6);
    polygon(stone,'#4e5959',[[-9,-3],[-6,-8],[6,-8],[9,-4],[9,0],[6,2],[-7,2],[-9,0]]);
    polygon(stone,'#88998a',[[-9,-3],[-6,-8],[6,-8],[9,-4],[6,-2],[-7,-2]]);
    pixel(stone,-6,-3,12,1,'#c3c2a5');
    pixel(stone,-6,0,12,1,'#74837a');
    pixel(stone,-5,-10,10,4,'#5c6c61');
    pixel(stone,-5,-10,10,1,'#b9c0a7');
    pixel(stone,-3,-26,6,17,'#899b8b');
    pixel(stone,-3,-24,1,12,'#bdc8ad');
    pixel(stone,2,-23,1,12,'#546d68');
    pixel(stone,-1,-19,2,5,'#627d71');
    pixel(stone,-4,-12,8,1,'#a7b69d');
    polygon(stone,'#64766f',[[-6,-30],[6,-30],[5,-24],[-5,-24]]);
    pixel(stone,-6,-29,12,1,'#b6b9a1');
    const glow=stone.createRadialGradient(0,-30,0,0,-30,12);
    glow.addColorStop(0,'#f4b76d70');glow.addColorStop(1,'#f4b76d00');
    ellipse(stone,glow,0,-30,12,12);
    pixel(stone,-6,-35,12,11,'#5c453d');
    warmLantern(stone,0,-30,.56);
    pixel(stone,-5,-34,1,8,'#6c5140');
    pixel(stone,4,-34,1,8,'#62463c');
    polygon(stone,'#354951',[[-9,-34],[-6,-38],[-2,-39],[0,-43],[3,-39],[7,-38],[9,-34],
      [6,-32],[-6,-32]]);
    polygon(stone,'#6b8477',[[-7,-35],[-5,-38],[-2,-39],[0,-42],[2,-38],[-1,-36],[-5,-35]]);
    detailLine(stone,-6,-35,0,-41,'#a7b39a');
    detailLine(stone,0,-41,6,-35,'#59716d');
    pixel(stone,-7,-34,14,1,'#a6ac91');
    pixel(stone,-1,-43,2,1,'#bbad84');
    pillarLanternSprite=sprite;
  }
  ctx.drawImage(pillarLanternSprite,x-13,y-43);
}

const guideCuts={
  escort:[205,56,188,409],instructor:[1126,51,215,414],trainer:[657,49,223,417],elder:[1126,51,215,414],
  smith:[1117,560,218,418],herbalist:[212,570,209,407],librarian:[675,560,189,418],warden:[1117,560,218,418]
};

export function guideSprite(item,image) {
  if(!image) return item;
  const [sx,sy,sw,sh]=guideCuts[item.id];
  const h=item.id==='trainer' || item.id==='warden'?46:43;
  const w=Math.round(h*sw/sh), art=canvas(w*2,h*2), ctx=art.getContext('2d');
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,sx,sy,sw,sh,0,0,art.width,art.height);
  return {...item,image:art,w,h};
}

export function drawGuide(ctx,item) {
  const {x,y}=item;
  if(item.image) {
    ellipse(ctx,'#26382d67',x+2,y,9,3);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(item.image,x-item.w/2,y-item.h,item.w,item.h);
    ctx.restore();
    return;
  }
  const robe={jade:'#70a896',red:'#a05b53',gold:'#cfb177',violet:'#a493bd'}[item.style];
  ellipse(ctx,'#28373065',x+2,y,9,3);
  polygon(ctx,'#303133',[[x-8,y-2],[x-10,y-9],[x-8,y-24],[x-4,y-29],[x+5,y-29],[x+9,y-23],[x+10,y-7],[x+7,y-1]]);
  polygon(ctx,robe,[[x-6,y-24],[x+6,y-24],[x+8,y-6],[x+3,y-3],[x-7,y-5]]);
  polygon(ctx,'#384849',[[x-9,y-21],[x-6,y-23],[x-4,y-14],[x-7,y-11],[x-9,y-13]]);
  polygon(ctx,'#b3a38b',[[x+7,y-22],[x+9,y-19],[x+8,y-13],[x+5,y-12],[x+4,y-16]]);
  detailLine(ctx,x-3,y-14,x-5,y-5,'#ece0b95a');
  detailLine(ctx,x+3,y-11,x+6,y-5,'#423d3f84');
  polygon(ctx,'#ded6ad',[[x-6,y-24],[x-1,y-19],[x+5,y-25],[x+5,y-21],[x-2,y-14],[x-6,y-20]]);
  pixel(ctx,x-6,y-12,13,2,'#5d5142');
  ellipse(ctx,'#d2aa85',x,y-32,5,6);
  pixel(ctx,x-3,y-33,2,1,'#63504a');pixel(ctx,x+2,y-33,1,1,'#63504a');
  pixel(ctx,x-3,y-31,2,1,'#e0bc94');pixel(ctx,x,y-29,2,1,'#866b5a');
  polygon(ctx,'#343d40',[[x-6,y-37],[x-2,y-42],[x+4,y-39],[x+6,y-34],[x+3,y-33],[x+1,y-36],[x-3,y-35]]);
  if(item.style==='gold') polygon(ctx,'#dfddd0',[[x-3,y-31],[x+2,y-32],[x+4,y-28],[x,y-23],[x-4,y-28]]);
  pixel(ctx,x-3,y-2,3,3,'#2c3333');pixel(ctx,x+3,y-1,3,2,'#2c3333');
}

export function drawBanner(ctx,x,y,muted=false) {
  ellipse(ctx,'#253b3c55',x+4,y,12,4);
  pixel(ctx,x-4,y-4,9,5,'#849584');
  pixel(ctx,x-1,y-58,3,55,'#6e5340');
  pixel(ctx,x,y-58,1,53,'#b59462');
  pixel(ctx,x-13,y-52,27,3,'#d5b27a');
  polygon(ctx,muted?'#67526e':'#965147',[[x-11,y-50],[x+11,y-50],[x+10,y-22],
    [x+5,y-15],[x-1,y-21],[x-9,y-17]]);
  detailLine(ctx,x-9,y-48,x-8,y-20,'#dab280');
  detailLine(ctx,x+8,y-48,x+7,y-23,'#dab280');
  detailLine(ctx,x-4,y-36,x,y-40,'#edc989');
  detailLine(ctx,x,y-40,x+4,y-36,'#edc989');
  detailLine(ctx,x+4,y-36,x,y-31,'#edc989');
  detailLine(ctx,x,y-31,x-4,y-36,'#edc989');
  pixel(ctx,x-2,y-60,5,3,'#dbb477');
}

export const plantColors=['#91b063','#afd0b9','#c97b77'];
export function drawHerb(ctx,x,y,kind,size=1) {
  ellipse(ctx,'#42573d7d',x,y,4*size,2);
  const color=plantColors[kind];
  for(const side of [-1,1]) {
    detailLine(ctx,x,y,x+side*4*size,y-6*size,'#587c59');
    ellipse(ctx,color,x+side*3*size,y-5*size,2.6*size,1.4*size);
  }
  detailLine(ctx,x,y,x,y-9*size,'#748c59');
  pixel(ctx,x-1,y-10*size,3,2,kind===2?'#e5aaa0':'#e4e7a7');
}

export function drawRune(ctx,item) {
  const {x,y,recoil}=item;
  ellipse(ctx,'#2d294769',x,y,19,5);
  polygon(ctx,'#392f46',[[x-13,y],[x-17,y-21],[x-6,y-36],[x+6,y-38],[x+17,y-24],[x+13,y]]);
  polygon(ctx,'#746689',[[x-14,y-20],[x-5,y-34],[x+6,y-36],[x+13,y-23],[x+4,y-19],[x-6,y-20]]);
  const lit=item.hitCount>0?'#f0cdb0':'#b99ec4';
  ellipse(ctx,recoil>.1?'#dab3ec62':'#ab81bd23',x,y-19,10,12);
  for(const [ax,ay,bx,by] of [[-6,-25,0,-28],[0,-28,6,-22],[6,-22,-4,-17],[-4,-17,2,-11]]) {
    detailLine(ctx,x+ax,y+ay,x+bx,y+by,lit);
  }
}
