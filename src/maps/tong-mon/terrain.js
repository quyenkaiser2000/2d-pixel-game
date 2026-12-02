import {canvas,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {herbBeds,herbGarden,mapHeight,mapWidth,roads,segments,stairPitch,stairs} from './layout.js';
import {drawHerb} from './art.js';
import {drawSealIsland,drawHerbIsland,drawHerbStream,drawIslandCompound,drawIslandCourt} from './island-art.js';
import {drawSwordGround,drawSwordLanding,drawSwordPaths,herbConfig,libraryConfig,mainConfig,sealConfig} from './island-detail.js';
import {islandCompounds,islandPools,libraryBeds,swordBeds} from './island-layout.js';
import {drawBridgePaths,drawBridgeStructure,drawIslandBridge} from './bridge-art.js';
import {drawMoonGround,moonArtBounds} from './moon-art.js';
import {moonBasin,moonIslet} from './moon-layout.js';
import {drawPlaza} from './plaza-art.js';
import {drawFootCourt,drawHallCliffFoot,drawMountainLandings} from './mountain-art.js';
import {grounds,hallCliff,ritual,terraces} from './plaza-layout.js';
import {drawRangeSurface} from './range-art.js';

export {terrainNoise} from './range-art.js';

export const tileSize=256;
const tileColumns=Math.ceil(mapWidth/tileSize);
const tileRows=Math.ceil(mapHeight/tileSize);
const tileKey=(x,y)=>y*tileColumns+x;
const palette=['#b8afa1','#c9beac','#aaa092','#bcb0a0'];
const paths=roads.map(road=>({...road,line:segments(road.points)}));
const trailColors={
  meadow:['#70867a','#a3ae95'], stone:['#8c8073','#beb09e'],
  herb:['#81875f','#a5a17b'], library:['#7a6d86','#9e8fa8'], seal:['#6b6471','#847a8b']
};
const trailGravel={
  meadow:['#61776286','#c3c2a762','#7b8e7585'],
  herb:['#786d5267','#c9bd895e','#8a825d88'],
  library:['#73678099','#c4b4c570','#8a7a998a'],
  seal:['#605b6caa','#a69ca263','#716674a5']
};

export function createTerrainOverview(land) {
  const width=560,height=Math.round(width*mapHeight/mapWidth);
  const art=canvas(width,height),ctx=art.getContext('2d');
  drawRangeSurface(ctx,land,0,0,width,height,mapWidth/width,mapHeight/height);
  ctx.scale(width/mapWidth,height/mapHeight);
  for(const {x,y,w,h} of [...terraces,herbGarden]) {
    ctx.fillStyle='#aaa896';
    ctx.fillRect(x,y,w,h);
  }
  for(const {x,y,rx,ry,deckX,deckY} of [ritual,moonBasin]) {
    ellipse(ctx,'#426f79',x,y,rx,ry);
    ellipse(ctx,'#aebdb6',x,y,deckX,deckY);
  }
  for(const {x,y,rx,ry} of islandPools) ellipse(ctx,'#426f79',x,y,rx,ry);
  for(const {court:{x,y,rx,ry},deckX,deckY} of Object.values(islandCompounds)) {
    ellipse(ctx,'#426f79',x,y,rx,ry);
    ellipse(ctx,'#aebdb6',x,y,deckX,deckY);
  }
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const road of roads) {
    const surface=road.stone?'stone':road.surface ?? 'meadow';
    ctx.strokeStyle=trailColors[surface][1];
    ctx.lineWidth=road.width*2;
    ctx.beginPath();
    for(const [x,y] of road.points) ctx.lineTo(x,y);
    ctx.stroke();
  }
  for(const bridge of land.crossings) {
    drawBridgePaths(ctx,bridge,trailColors);
    drawIslandBridge(ctx,bridge);
  }
  for(const {x,top,bottom,width:stairWidth} of stairs) {
    ctx.fillStyle='#d5ccaf';
    ctx.fillRect(x-stairWidth/2,top,stairWidth,bottom-top);
  }
  return art;
}

function paving(ctx,x,y,w,h,seed=9,shade=palette) {
  const random=randomFrom(seed);
  pixel(ctx,x-4,y-4,w+8,h+8,'#897d72');
  pixel(ctx,x-1,y-1,w+2,h+2,'#ddd2bc');
  pixel(ctx,x,y,w,h,'#93897c');
  for(let row=0;row*14<h;row++) {
    for(let col=-1;col*25<w;col++) {
      const left=Math.max(0,col*25+row%2*12);
      const right=Math.min(w,col*25+row%2*12+24);
      const py=y+row*14, tw=right-left, th=Math.min(13,h-row*14);
      if(tw<2) continue;
      pixel(ctx,x+left+1,py+1,tw-1,th-1,shade[Math.floor(random()*shade.length)]);
      pixel(ctx,x+left+1,py+1,tw-1,1,'#dce0c690');
      if(random()>.62 && tw>4) pixel(ctx,x+left+4,py+th-2,Math.min(tw-4,4),1,'#647e785e');
    }
  }
}

function weatherTrail(ctx,segment,half,surface,random) {
  const {ax,ay,dx,dy,length}=segment;
  const colors=trailGravel[surface];
  ctx.save();
  ctx.translate(ax,ay);
  ctx.transform(dx/length,dy/length,-dy/length,dx/length,0,0);
  for(let t=4;t<length-3;t+=4+random()*3) {
    const cross=(random()-.5)*half*1.77;
    const span=2+random()*6, thick=1+random()*2;
    polygon(ctx,colors[t%3<1?2:0],
      [[t-1,cross],[t+span*.38,cross-thick],[t+span,cross-1],[t+span+1,cross+1],[t+2,cross+thick]]);
    pixel(ctx,t+1,cross-thick,span*.53,1,colors[1]);
    if(Math.abs(cross)<half*.64) continue;
    const edge=Math.sign(cross)*(half-1-random()*2);
    pixel(ctx,t,edge,span+2,1,colors[0]);
  }
  ctx.restore();
}

function drawRoads(ctx,left,top,w,h) {
  const visible=paths.filter(road=>road.line.some(segment=>touches(segment,left,top,w,h,road.width+12)));
  ctx.save();
  ctx.lineJoin='round';
  for(const [layer,extra] of [[0,5],[1,0]]) {
    for(const road of visible) {
      const surface=road.stone?'stone':road.surface ?? 'meadow';
      ctx.strokeStyle=trailColors[surface][layer];
      ctx.lineCap=road.stone?'butt':'round';
      ctx.lineWidth=road.width*2+extra;
      ctx.beginPath();
      for(const [x,y] of road.points) ctx.lineTo(x,y);
      ctx.stroke();
    }
  }
  for(const road of visible) for(const segment of road.line) {
    if(!touches(segment,left,top,w,h,road.width+6)) continue;
    const {ax,ay,dx,dy,length}=segment, random=randomFrom(Math.round(ax*157+ay*89));
    if(road.stone) {
      const half=road.width;
      ctx.save();
      ctx.translate(ax,ay);
      ctx.transform(dx/length,dy/length,-dy/length,dx/length,0,0);
      for(const edge of [-half+3,half-5]) {
        pixel(ctx,0,edge,length,2,'#958072');
        pixel(ctx,0,edge+2,length,1,'#d8c8ae');
      }
      for(let t=12,row=0;t<length-5;t+=15,row++) {
        pixel(ctx,t,-half+6,1,half*2-12,'#98897b');
        pixel(ctx,t+1,-half+6,1,half*2-12,'#e1d0b6');
        for(let joint=-half+21+(row%2)*15;joint<half-7;joint+=28) {
          pixel(ctx,t-12,joint,12,1,'#98897b');
        }
      }
      ctx.restore();
    } else weatherTrail(ctx,segment,road.width,road.surface ?? 'meadow',random);
    for(let t=5;t<length;t+=5) {
      const off=(random()-.5)*road.width*1.8;
      const x=ax+(dx*t-dy*off)/length, y=ay+(dy*t+dx*off)/length;
      pixel(ctx,x,y,1+random()*4,1,random()<.6?'#d6d4b356':'#61786642');
      if(t%15===0) pixel(ctx,x-1,y+1,3,1,'#d9d7b969');
    }
  }
  ctx.restore();
}

const stairTrim={
  treadShadow:'#88796e',riser:'#796d64',riserLight:'#a09284',
  riserBottom:'#5b5863',nosing:'#fff0cd',joint:'#786c63',
  cheekShadow:'#776c61',cheek:'#a99a89',cheekLight:'#bdc1a9',
  cheekEdge:'#938476',cheekJoint:'#7e6f64',cheekBevel:'#bfc5ac',
  baseShadow:'#827465',baseLight:'#acb4a0'
};
const moonStairTrim={
  treadShadow:'#8a8ea6',riser:'#767a92',riserLight:'#9ca0b8',
  riserBottom:'#5c6078',nosing:'#e4e6f0',joint:'#6e7290',
  cheekShadow:'#6a6e88',cheek:'#a4a8c0',cheekLight:'#d8dae8',
  cheekEdge:'#8c90a8',cheekJoint:'#72768e',cheekBevel:'#d2d4e4',
  baseShadow:'#62667e',baseLight:'#c0c4d6'
};

const islandStairs={
  sword:{treadShadow:'#8e927f',riser:'#7d8270',riserLight:'#9fa28e',riserBottom:'#565c52',
    nosing:'#ddd9bd',joint:'#6f7464',cheekShadow:'#5f665a',cheek:'#a8aa95',cheekLight:'#d6d3b8',
    cheekEdge:'#8b8e7b',cheekJoint:'#757a68',cheekBevel:'#d0cdb2',baseShadow:'#5f665a',baseLight:'#b9b8a0',
    stones:['#b0b29d','#bdbea7','#a2a791','#b6b8a2']},
  library:{treadShadow:'#8f87a0',riser:'#7c7392',riserLight:'#a097b4',riserBottom:'#585070',
    nosing:'#ddd6ea',joint:'#6f6886',cheekShadow:'#5f5878',cheek:'#a9a1bd',cheekLight:'#d8d0e6',
    cheekEdge:'#8a829e',cheekJoint:'#766e8c',cheekBevel:'#d0c8e0',baseShadow:'#5f5878',baseLight:'#bab2cc',
    stones:['#b4a9c8','#beb3d1','#a99ebf','#b9aecc']}
};

function drawStaircase(ctx,stair) {
  const {x,top,bottom,width,worn,moon,stone}=stair;
  const left=x-width/2, right=x+width/2, length=bottom-top;
  const pitch=stairPitch(stair), rows=Math.round(length/pitch);
  const random=randomFrom(x*9+top*13);
  const trim=islandStairs[stone] ?? (moon?moonStairTrim:stairTrim);
  const stones=trim.stones ?? (moon?['#b4b8cc','#aeb2c6','#babed2','#a8acc0']:
    worn?['#9d978b','#aaa294','#a49e90','#958e84']:
    ['#decfb4','#d4c3a8','#e2d4b9','#d3c6af']);
  const precinct=!stone && !moon;
  if(precinct){
    const contact=ctx.createLinearGradient(0,bottom-3,0,bottom+12);
    contact.addColorStop(0,'#35464fa0');
    contact.addColorStop(.35,'#3b4d5168');
    contact.addColorStop(1,'#3b4d5100');
    polygon(ctx,contact,[[left-10,bottom-3],[right+10,bottom-3],
      [right+14,bottom+8],[right+7,bottom+12],[left-6,bottom+12],[left-13,bottom+7]]);
  }
  pixel(ctx,left-12,top+1,width+26,length+2,'#32484575');
  for(let row=0;row<rows;row++) {
    const y=top+Math.round(row*pitch);
    const run=top+Math.round((row+1)*pitch)-y;
    const nose=y+run-6;
    pixel(ctx,left,y,width,run,stones[row%stones.length]);
    pixel(ctx,left,y,width,2,trim.treadShadow);
    pixel(ctx,left,nose,width,6,trim.riser);
    pixel(ctx,left,nose+2,width,3,trim.riserLight);
    pixel(ctx,left,nose+5,width,1,trim.riserBottom);
    pixel(ctx,left,nose-1,width,2,trim.nosing);
    for(let joint=left+18+(row%2)*10;joint<right-8;joint+=28) {
      pixel(ctx,joint,y+2,1,run-9,'#8c7c6f');
      pixel(ctx,joint+1,y+2,1,run-9,'#d0ceb27d');
      pixel(ctx,joint,nose+2,1,3,trim.joint);
    }
    for(let fleck=0;fleck<12;fleck++) {
      const px=left+4+random()*(width-13), py=y+2+random()*(run-9);
      pixel(ctx,px,py,2+random()*4,1,fleck%2?'#d1cfb57a':'#637b725e');
    }
    if(precinct){
      // Short exposed chips break the nosing without breaking the tread.
      for(let chip=0;chip<3;chip++){
        const px=left+7+((row*43+chip*53+13)%(width-15));
        pixel(ctx,px,nose-1,3+((row+chip)%4),1,'#feeed36a');
        pixel(ctx,px+2,nose,2,1,'#6f69614d');
      }
      pixel(ctx,left,y+1,4,Math.max(1,run-3),'#384c5146');
      pixel(ctx,right-4,y+1,4,Math.max(1,run-3),'#384c5157');
    }
    if(worn && row%4===1) {
      const side=row%8===1?left:right-14;
      pixel(ctx,side+1,y+3,9,2,'#849071');
      pixel(ctx,side+5,y+5,8,1,'#798b6e');
    }
  }
  for(const wall of [left-10,right]) {
    pixel(ctx,wall-1,top,12,length+3,trim.cheekShadow);
    pixel(ctx,wall,top,9,length,trim.cheek);
    pixel(ctx,wall+1,top,2,length,trim.cheekLight);
    pixel(ctx,wall+8,top,2,length,trim.cheekEdge);
    for(let row=1;row<rows;row+=2) {
      const y=top+Math.round(row*pitch);
      pixel(ctx,wall,y,10,2,trim.cheekJoint);
      pixel(ctx,wall+1,y+2,7,1,trim.cheekBevel);
    }
    pixel(ctx,wall-1,bottom-4,12,6,trim.baseShadow);
    pixel(ctx,wall-2,bottom-4,14,4,trim.baseLight);
  }
}

function garden(ctx,bed,seed) {
  const {x,y,w,h,kind}=bed,left=x-w/2,top=y-h/2;
  const random=randomFrom(seed);
  const [soil,furrow,edge]=[
    ['#627d56','#7d9c62','#bfbd92'],
    ['#506c68','#6b8a81','#aac3a9'],
    ['#815b4f','#a5705b','#dec39a']
  ][kind];
  pixel(ctx,left-4,top-3,w+8,h+9,'#6c5d49');
  pixel(ctx,left-3,top-4,w+6,h+6,edge);
  pixel(ctx,left,top,w,h,soil);
  for(let row=7;row<h;row+=12) {
    pixel(ctx,left+2,top+row-4,w-4,7,'#364d4054');
    pixel(ctx,left+3,top+row-4,w-6,5,furrow);
    for(let col=6;col<w-3;col+=10) {
      const px=left+col+(random()-.5)*4,py=top+row;
      pixel(ctx,px-3,py-4,4+random()*4,1,edge+'65');
      pixel(ctx,px+2,py+2,2+random()*4,1,'#34493a85');
      drawHerb(ctx,px,py,kind,.51+random()*.32);
    }
  }
  for(let col=1;col<w;col+=14) {
    pixel(ctx,left+col,top+h-1,12,6,'#978366');
    pixel(ctx,left+col,top+h-1,12,1,edge);
  }
}

function drawHerbGarden(ctx) {
  const {x,y,w,h,axis}=herbGarden;
  ctx.save();
  polygon(ctx,'#846b50',[[x+13,y],[x+w-13,y],[x+w,y+13],[x+w,y+h-13],
    [x+w-13,y+h],[x+13,y+h],[x,y+h-13],[x,y+13]]);
  ctx.clip();
  paving(ctx,x+3,y+3,w-6,h-6,551,['#b6a584','#c0b28f','#a99e81']);
  paving(ctx,axis-24,y,48,h,607,['#dbc89e','#cdbb96','#d5c4a1']);
  ctx.restore();
  herbBeds.forEach((bed,i)=>garden(ctx,bed,839+i*11));
}

const herbStream=[[540,1410],[529,1432],[545,1451],[535,1480],[521,1504],[518,1538],
  [497,1571],[480,1602],[447,1623],[413,1637]];
function mountainWater(ctx) {
  const stream=[[540,1410],[529,1432],[545,1451],[535,1480],[521,1504],[518,1538],
    [497,1571],[480,1602],[447,1623],[413,1637]];
  for(const segment of segments(stream)) {
    ctx.save();
    ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(segment.ax,segment.ay);ctx.lineTo(segment.x,segment.y);
    ctx.strokeStyle='#788c73';ctx.lineWidth=31;ctx.stroke();
    ctx.strokeStyle='#668f88';ctx.lineWidth=24;ctx.stroke();
    ctx.strokeStyle='#7faba0';ctx.lineWidth=15;ctx.stroke();
    ctx.restore();
    detailLine(ctx,segment.ax-3,segment.ay,segment.x-3,segment.y,'#a9cdad');
  }
  ellipse(ctx,'#718f70',541,1414,26,16);
  ellipse(ctx,'#719b94',541,1414,21,12);
  ellipse(ctx,'#9ebfad',541,1412,16,8);
  for(let i=0;i<24;i++) pixel(ctx,532+(i%5)*5,1410+Math.floor(i/5)*8,2+i%4,1,'#c0d9b570');
}

const meadowDetails=[
  ['#4c624366','#718a5788','#a5b6819e','#c2bf8a78'],
  ['#5f694e59','#7b875c8e','#b4ba8c9e','#d4c59c6b'],
  ['#355b5b66','#5b8a7a95','#8ab0a099','#c4c4ab75'],
  ['#52694366','#77875795','#a6b77ea3','#cabe807d'],
  ['#66556e70','#8d729b8e','#bd9bc0a6','#e7c3c585'],
  ['#48455565','#766c7c89','#9e93a6a3','#b4a6a577'],
  ['#48677b65','#7492a38f','#a6bdbea3','#c1d3c584']
];

function scarring(ctx,left,top,w,h,land) {
  // Sample a world-aligned grid so adjacent tiles share every outcrop and blade.
  const cell=26;
  for(let gy=Math.floor((top-12)/cell);gy<=Math.floor((top+h+12)/cell);gy++) {
    for(let gx=Math.floor((left-12)/cell);gx<=Math.floor((left+w+12)/cell);gx++) {
      const random=randomFrom(Math.imul(gx+913,5434253)^Math.imul(gy+72,18407257));
      const x=gx*cell+random()*cell,y=gy*cell+random()*cell;
      const margin=land.marginAt(x,y);
      if(margin<4 || land.onRoad(x,y)) continue;
      const biome=land.biomeAt(x,y),colors=meadowDetails[biome];
      const grove=Math.sin(x*.017+Math.cos(y*.013))*Math.cos(y*.021);
      const chance=margin<18?.88:.42+grove*.26;
      if(random()>chance) continue;
      const reach=2+random()*5;
      for(let j=0;j<8;j++) {
        const dx=(random()-.5)*reach*2.3,dy=(random()-.5)*reach;
        if(land.marginAt(x+dx,y+dy)<2) continue;
        pixel(ctx,x+dx,y+dy,1+random()*3,1,colors[j%4]);
      }
      if(random()<.46) {
        const rise=2+random()*5;
        for(let k=0;k<4;k++) {
          const hx=x-3+random()*7,hy=y+(random()-.5)*2,tip=hx+(random()-.45)*5;
          detailLine(ctx,hx,hy,tip,hy-rise,colors[k%3]);
          if(k===1 || (biome===4 && k===3)) pixel(ctx,tip,hy-rise,2,1,colors[3]);
        }
      } else if(margin<22) {
        polygon(ctx,colors[0],[[x-6,y],[x-4,y-3],[x+2,y-4],[x+5,y-1],[x+5,y+2],[x-3,y+3]]);
        polygon(ctx,colors[2],[[x-6,y],[x-4,y-3],[x+2,y-4],[x+3,y-2],[x-1,y]]);
      }
    }
  }
}

function touches(section,left,top,w,h,margin) {
  return Math.min(section.ax,section.x)<left+w+margin && Math.max(section.ax,section.x)>left-margin &&
    Math.min(section.ay,section.y)<top+h+margin && Math.max(section.ay,section.y)>top-margin;
}

const stamp=(x,y,w,h,draw)=>({x,y,w,h,draw});
const landmarks=[
  stamp(1150,1340,1120,760,(ctx,land)=>drawSwordGround(ctx,land,mainConfig)),
  stamp(1560,1880,280,220,ctx=>drawFootCourt(ctx)),
  stamp(300,440,830,760,(ctx,land)=>{
    drawSwordGround(ctx,land);
    drawIslandCompound(ctx,'sword',swordBeds);
    drawSwordPaths(ctx,land);
    drawSwordLanding(ctx);
  }),
  stamp(230,1230,960,690,(ctx,land)=>{
    drawSwordGround(ctx,land,herbConfig);
    drawHerbStream(ctx,herbStream,segments(herbStream));
    drawHerbIsland(ctx,herbGarden);
    herbBeds.forEach((bed,i)=>garden(ctx,bed,839+i*11));
    drawSwordPaths(ctx,land,herbConfig);
  }),
  stamp(2960,180,900,760,(ctx,land)=>{
    drawSwordGround(ctx,land,libraryConfig);
    drawIslandCompound(ctx,'library',libraryBeds);
    drawSwordPaths(ctx,land,libraryConfig);
  }),
  stamp(2480,1000,860,760,(ctx,land)=>{
    drawSwordGround(ctx,land,sealConfig);
    drawSealIsland(ctx);
    drawSwordPaths(ctx,land,sealConfig);
  }),];

export function createTerrainTileRenderer(land,cliffImage,makeCanvas=canvas) {
  const plaza={x:grounds.x-24,y:grounds.y-25,w:grounds.w+48,h:grounds.h+68};
  const landmarkArt=new Map();
  let plazaArt,moonArt;
  return function renderTile(cx,cy) {
    const left=cx*tileSize,top=cy*tileSize;
    const w=Math.min(tileSize,mapWidth-left),h=Math.min(tileSize,mapHeight-top);
    const art=makeCanvas(w,h),ctx=art.getContext('2d');
    const crossings=land.crossings.filter(({bounds})=>bounds.left<left+w && bounds.right>left &&
      bounds.top<top+h && bounds.bottom>top);
    drawRangeSurface(ctx,land,left,top,w,h);
    ctx.translate(-left,-top);
    scarring(ctx,left,top,w,h,land);
    drawRoads(ctx,left,top,w,h);
    for(const bridge of crossings) drawBridgePaths(ctx,bridge,trailColors);
    const {x:cliffX,y:cliffY,w:cliffW,h:cliffH}=hallCliff;
    if(cliffImage && top<cliffY+cliffH && left<cliffX+cliffW+19 && left+w>cliffX-19) {
      drawHallCliffFoot(ctx,hallCliff);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cliffImage,cliffX,cliffY,cliffW,cliffH);
    }
    for(const bridge of crossings) drawBridgeStructure(ctx,bridge,land.marginAt);
    if(plaza.x<left+w && plaza.x+plaza.w>left && plaza.y<top+h && plaza.y+plaza.h>top) {
      if(!plazaArt) {
        plazaArt=makeCanvas(plaza.w,plaza.h);
        const plazaCtx=plazaArt.getContext('2d');
        plazaCtx.translate(-plaza.x,-plaza.y);
        drawPlaza(plazaCtx);
      }
      ctx.drawImage(plazaArt,plaza.x,plaza.y);
    }
    const {x:mx,y:my,w:mw,h:mh}=moonArtBounds;
    if(mx<left+w && mx+mw>left && my<top+h && my+mh>top) {
      if(!moonArt) {
        moonArt=makeCanvas(mw,mh);
        const moonCtx=moonArt.getContext('2d');
        moonCtx.translate(-mx,-my);
        drawMoonGround(moonCtx,land.crossings,land.marginAt);
      }
      ctx.drawImage(moonArt,mx,my);
    }
    for(const item of landmarks) {
      if(item.x>=left+w || item.x+item.w<=left || item.y>=top+h || item.y+item.h<=top) continue;
      if(!landmarkArt.has(item)) {
        const source=makeCanvas(item.w,item.h), target=source.getContext('2d');
        target.translate(-item.x,-item.y);
        item.draw(target,land);
        landmarkArt.set(item,source);
      }
      ctx.drawImage(landmarkArt.get(item),item.x,item.y);
    }
    for(const stair of stairs) {
      if(stair.painted) continue;
      const reach=stair.width/2+15;
      if(stair.x+reach>left && stair.x-reach<left+w && stair.bottom+13>top && stair.top<top+h) {
        drawStaircase(ctx,stair);
        if(stair===stairs[0]) drawMountainLandings(ctx,stair);
      }
    }
    for(const bridge of crossings) drawIslandBridge(ctx,bridge,land.marginAt);
    return art;
  };
}

export function createTerrainPainter(land,cliffImage,{preload=false}={}) {
  const cache=new Map(), renderTile=createTerrainTileRenderer(land,cliffImage);
  let worker, ready=false, disposed=false, previousBounds='', visible;

  function remember(key,source) {
    const previous=cache.get(key);
    if(previous!==source) previous?.close?.();
    cache.delete(key);
    cache.set(key,source);
    if(cache.size>72) {
      const oldest=cache.keys().next().value;
      cache.get(oldest).close?.();
      cache.delete(oldest);
    }
  }

  function stopWorker() {
    worker?.terminate();
    worker=undefined;
    ready=false;
  }

  async function start() {
    if(!preload || typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined' ||
      typeof createImageBitmap!=='function') return;
    try {
      worker=new Worker(new URL('./terrain-worker.js',import.meta.url),{type:'module'});
      worker.addEventListener('error',event=>{
        event.preventDefault();
        stopWorker();
      });
      worker.addEventListener('message',({data})=>{
        if(data.ready) {
          ready=true;
        } else if(data.bitmap) {
          const key=tileKey(data.x,data.y);
          if(cache.has(key) || disposed) data.bitmap.close();
          else remember(key,data.bitmap);
        }
      });
      const cliff=cliffImage?await createImageBitmap(cliffImage):null;
      if(!worker) {
        cliff?.close();
        return;
      }
      worker.postMessage({cliff,raster:land.raster},cliff?[cliff]:[]);
    } catch {
      stopWorker();
    }
  }

  function warm(x0,y0,x1,y1,dx,dy) {
    const horizontal=Math.abs(dx)>Math.abs(dy);
    const headingX=horizontal?Math.sign(dx):0,headingY=horizontal?0:Math.sign(dy);
    const bounds=[x0,y0,x1,y1,headingX,headingY].join(',');
    if(!ready || bounds===previousBounds) return;
    previousBounds=bounds;
    const next=[];
    for(let y=Math.max(0,y0-1+(headingY<0?-1:0));y<=Math.min(tileRows-1,y1+1+(headingY>0?1:0));y++) {
      for(let x=Math.max(0,x0-1+(headingX<0?-1:0));x<=Math.min(tileColumns-1,x1+1+(headingX>0?1:0));x++) {
        if(cache.has(tileKey(x,y))) continue;
        const offX=x<x0?x-x0:x>x1?x-x1:0, offY=y<y0?y-y0:y>y1?y-y1:0;
        const distance=Math.abs(offX)+Math.abs(offY);
        const ahead=offX*headingX+offY*headingY>0;
        next.push({x,y,priority:distance-(ahead ? .6 : 0)});
      }
    }
    next.sort((a,b)=>a.priority-b.priority);
    worker.postMessage({tiles:next});
  }

  function drawGround(ctx,x,y,w,h,dx=0,dy=-1) {
    const x0=Math.max(0,Math.floor(x/tileSize)),y0=Math.max(0,Math.floor(y/tileSize));
    const x1=Math.min(tileColumns-1,Math.ceil((x+w)/tileSize)-1);
    const y1=Math.min(tileRows-1,Math.ceil((y+h)/tileSize)-1);
    // Keep the current composite while it still covers the camera.
    if(!visible || x0<visible.x0 || y0<visible.y0 || x1>visible.x1 || y1>visible.y1) {
      const left=x0*tileSize,top=y0*tileSize;
      const image=canvas(Math.min(mapWidth,(x1+1)*tileSize)-left,Math.min(mapHeight,(y1+1)*tileSize)-top);
      image.dataset.map='tong-mon';
      const target=image.getContext('2d');
      for(let cy=y0;cy<=y1;cy++) {
        for(let cx=x0;cx<=x1;cx++) {
          const key=tileKey(cx,cy);
          const tile=cache.get(key) ?? renderTile(cx,cy);
          remember(key,tile);
          target.drawImage(tile,cx*tileSize-left,cy*tileSize-top);
        }
      }
      visible={image,x0,y0,x1,y1,left,top};
    }
    const left=Math.floor(x),top=Math.floor(y);
    const width=Math.min(mapWidth,Math.ceil(x+w))-left;
    const height=Math.min(mapHeight,Math.ceil(y+h))-top;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(visible.image,left-visible.left,top-visible.top,width,height,left,top,width,height);
    ctx.restore();
    warm(x0,y0,x1,y1,dx,dy);
  }

  function dispose() {
    disposed=true;
    stopWorker();
    visible=undefined;
    for(const tile of cache.values()) tile.close?.();
    cache.clear();
  }

  start();
  return {drawGround,dispose};
}
