import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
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

export const tileSize=256;
const tileColumns=Math.ceil(mapWidth/tileSize);
const tileRows=Math.ceil(mapHeight/tileSize);
const tileKey=(x,y)=>y*tileColumns+x;
const groundColors=[
  [113,144,93],[160,170,139],[98,147,146],
  [130,154,94],[147,125,166],[99,94,116],[150,171,185]
];
const cliffColors=[
  [96,105,97],[107,123,128],[82,112,113],
  [101,126,80],[116,96,146],[75,71,93],[97,124,155]
];
const cliffDepths=[12,28,48,73,106,155,224,300];
const cliffMist=[0,.03,.12,.24,.41,.57,.73,.86];

export function terrainNoise(x,y) {
  return Math.sin(x*.042+y*.023)*.36+Math.sin(x*.112-y*.067)*.24+
    Math.sin(x*.177+y*.139)*.13;
}

function cloudColor(x,y,n) {
  const ribbons=Math.sin(y*.036+x*.008+Math.sin(x*.004)*2.6)*.48+
    Math.sin(y*.067-x*.015)*.17+Math.cos(y*.016+x*.023)*.21;
  const light=clamp((ribbons+.48)*43,0,48);
  const far = Math.max(0,
    82-Math.abs(x-1002)*.26-Math.abs(y-460)*.6,
    65-Math.abs(x-1900)*.17-Math.abs(y-514)*.51,
    66-Math.abs(x-3050)*.21-Math.abs(y-649)*.55,
    55-Math.abs(x-1130)*.22-Math.abs(y-1740)*.55);
  const basin=clamp((y-1670)/340,0,1), cedar=Math.sin(x*.045+y*.039)*basin*8;
  const lunar=clamp(1-Math.hypot((x-moonIslet.x)/575,(y-490)/750),0,1);
  const twilight=lunar*clamp((930-y)/570,0,1);
  return [157+light+n-far*.55-basin*50+cedar-lunar*67-twilight*65,
    192+light*.73+n-far*.39-basin*39+cedar-lunar*55-twilight*62,
    216+light*.59+n-far*.29-basin*57+cedar-lunar*31-twilight*44];
}

function makeBase(ctx,land,left,top,w,h,stepX=1,stepY=1) {
  const art=ctx.createImageData(w,h), data=art.data;
  for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
    const x=left+col*stepX,y=top+row*stepY,margin=land.marginAt(x,y), biome=land.biomeAt(x,y);
    const grain=(((x*739 ^ y*1531 ^ (x*y*71))>>>3)&7)*.57-2;
    const n=terrainNoise(x&~1,y&~1)*12+grain;
    let color;
    if(margin>0) {
      const base=groundColors[biome];
      const fade=Math.max(0,1-margin/28);
      const blooms=Math.sin(x*.019+Math.sin(y*.017)*3)*Math.cos(y*.021)*9;
      const grassPatch=Math.sin(x*.038+Math.cos(y*.052)*1.5)*Math.cos(y*.048-x*.026)*6;
      const light=Math.max(0,1-Math.hypot((x-1720)/560,(y-1765)/610))*7;
      color=[base[0]+n+blooms+grassPatch+light+fade*17,
        base[1]+n+blooms+grassPatch+light*.8+fade*16,base[2]+n+grassPatch*.6+light*.52+fade*13];
    } else {
      let depth=0, sourceY=y;
      for(;depth<cliffDepths.length;depth++) {
        sourceY=y-cliffDepths[depth];
        if(land.marginAt(x,sourceY)>depth*2.3) break;
      }
      if(depth<cliffDepths.length) {
        const base=cliffColors[land.biomeAt(x,sourceY)];
        const stratum=Math.sin(x*.164+Math.sin(y*.12)*2+depth*3)*7;
        const seam=(Math.floor((x+y*.13)/9)%5===0?-8:0);
        const mist=clamp(cliffMist[depth]+(depth>1?Math.sin(y*.062+x*.016)*.10:0),0,.93);
        const cloud=cloudColor(x,y,n*.4);
        color=base.map((value,i)=>(value+n*.52+stratum+seam-depth*(i===2?2:4))*(1-mist)+cloud[i]*mist);
      } else color=cloudColor(x,y,n*.4);
    }
    const i=(row*w+col)*4;
    data[i]=color[0];data[i+1]=color[1];data[i+2]=color[2];data[i+3]=255;
  }
  ctx.putImageData(art,0,0);
}

const palette=['#b8afa1','#c9beac','#aaa092','#bcb0a0'];
const paths=roads.map(road=>({...road,line:segments(road.points)}));
const trailColors={
  meadow:['#70867a','#a3ae95'], stone:['#8c8073','#beb09e'],
  herb:['#8c916d','#b0ad84'], library:['#796c8c','#ad9db6'], seal:['#686570','#958a99']
};

export function createTerrainOverview(land) {
  const width=560,height=Math.round(width*mapHeight/mapWidth);
  const art=canvas(width,height),ctx=art.getContext('2d');
  makeBase(ctx,land,0,0,width,height,mapWidth/width,mapHeight/height);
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
    }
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
    pixel(ctx,left+2,top+row-4,w-4,6,furrow);
    pixel(ctx,left+2,top+row-5,w-4,1,edge+'85');
    for(let col=7;col<w-3;col+=10) drawHerb(ctx,left+col+(random()-.5)*4,top+row,kind,.47+random()*.25);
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

function scarring(ctx,left,top,w,h,land) {
  const random=randomFrom(left*453+top*237+472);
  for(let i=0;i<490;i++) {
    const x=left+random()*w,y=top+random()*h;
    const margin=land.marginAt(x,y);
    if(margin<2) continue;
    const biome=land.biomeAt(x,y);
    const fleckWidth=1+random()*5;
    const colors=biome===5?['#a296af77','#594a6a77','#85799966']:
      ['#506d5044','#d9d9a475','#435c4d4e','#a7b98a7a'];
    pixel(ctx,x,y,fleckWidth,1,colors[i%colors.length]);
    if(i%11===0) {
      detailLine(ctx,x,y,x+fleckWidth,y-3,biome===5?'#828098':'#7b9974');
      pixel(ctx,x+fleckWidth,y-3,2,1,biome===5?'#afa1a7':'#c4c799');
    }
  }
  for(let i=0;i<43;i++) {
    const x=left+random()*w,y=top+random()*h,margin=land.marginAt(x,y),biome=land.biomeAt(x,y);
    if(margin<8 || biome===5 || land.onRoad(x,y)) continue;
    const shade=biome===3?['#526f49','#96a85e','#ccbe81']:['#455f45','#778f59','#a8af73'];
    ellipse(ctx,'#344f3740',x,y,9,2.6);
    for(let s=0;s<8;s++) {
      const hx=x-8+random()*16,hy=y+(random()-.5)*5,height=2+random()*4,lean=(random()-.5)*5;
      detailLine(ctx,hx,hy,hx+lean,hy-height,shade[s%3]);
      if(s%3===0) pixel(ctx,hx+lean,hy-height,2,1,shade[2]);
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
    makeBase(ctx,land,left,top,w,h);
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
    for(const bridge of crossings) drawBridgeStructure(ctx,bridge);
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
        drawMoonGround(moonCtx,land.crossings);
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
    for(const bridge of crossings) drawIslandBridge(ctx,bridge);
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
      worker.postMessage({cliff},cliff?[cliff]:[]);
    } catch {
      stopWorker();
    }
  }

  function warm(x0,y0,x1,y1) {
    const bounds=[x0,y0,x1,y1].join(',');
    if(!ready || bounds===previousBounds) return;
    previousBounds=bounds;
    const next=[];
    for(let y=Math.max(0,y0-1);y<=Math.min(tileRows-1,y1+1);y++) {
      for(let x=Math.max(0,x0-1);x<=Math.min(tileColumns-1,x1+1);x++) {
        if(cache.has(tileKey(x,y))) continue;
        next.push({x,y,priority:Math.max(x0-x,0,x-x1)+Math.max(y0-y,0,y-y1)});
      }
    }
    next.sort((a,b)=>a.priority-b.priority);
    worker.postMessage({tiles:next});
  }

  function drawGround(ctx,x,y,w,h) {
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
    warm(x0,y0,x1,y1);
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
