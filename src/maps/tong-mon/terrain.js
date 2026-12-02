import {canvas,clamp,detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {herbBeds,mapHeight,mapWidth,roads,segments,stairs,tangShift} from './layout.js';
import {drawHerb} from './art.js';
import {drawBridgeStructure,drawIslandBridge} from './bridge-art.js';
import {drawMoonGround,moonArtBounds} from './moon-art.js';
import {moonIslet} from './moon-layout.js';
import {drawPlaza} from './plaza-art.js';
import {grounds,hallCliff} from './plaza-layout.js';

const tileSize=256;
const groundColors=[
  [113,144,93],[160,170,139],[118,151,145],
  [115,147,96],[137,130,151],[100,95,120],[150,171,185]
];
const cliffColors=[
  [96,105,97],[107,123,128],[82,112,113],
  [88,121,90],[96,99,126],[77,70,103],[97,124,155]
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

function makeBase(ctx,land,left,top,w,h) {
  const art=ctx.createImageData(w,h), data=art.data;
  for(let row=0;row<h;row++) for(let col=0;col<w;col++) {
    const x=left+col,y=top+row,margin=land.marginAt(x,y), biome=land.biomeAt(x,y);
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

function courtSeal(ctx,x,y,radius,colors) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,.61);
  const ring=(r,steps=48)=>Array.from({length:steps},(_,i)=>{
    const a=i/steps*Math.PI*2;
    return [Math.cos(a)*r,Math.sin(a)*r];
  });
  polygon(ctx,colors[0],ring(radius));
  polygon(ctx,colors[1],ring(radius-3));
  polygon(ctx,colors[2],ring(radius-6));
  polygon(ctx,colors[1],ring(radius-13));
  polygon(ctx,colors[0],ring(radius-16));
  for(let i=0;i<8;i++) {
    ctx.save();ctx.rotate(i*Math.PI/4);
    polygon(ctx,colors[1],[[0,-radius+10],[7,-radius+23],[3,-radius+39],[0,-radius+44],
      [-3,-radius+39],[-7,-radius+23]]);
    polygon(ctx,colors[2],[[0,-radius+20],[4,-radius+25],[0,-radius+37],[-4,-radius+25]]);
    ctx.restore();
  }
  polygon(ctx,colors[2],ring(radius*.41,8));
  polygon(ctx,colors[1],[[0,-19],[7,-7],[20,0],[7,7],[0,19],[-7,7],[-20,0],[-7,-7]]);
  polygon(ctx,'#557c75',ring(7,8));
  ctx.restore();
}

function drawRoads(ctx,left,top,w,h) {
  const visible=paths.filter(road=>road.line.some(segment=>touches(segment,left,top,w,h,road.width+12)));
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  for(const [color,extra] of [['#70867a',5],['#a3ae95',0]]) {
    for(const road of visible) {
      ctx.strokeStyle=road.stone?(extra?'#8c8073':'#beb09e'):color;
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
  treadShadow:'#6a869b',riser:'#567589',riserLight:'#7f9eae',
  riserBottom:'#426676',nosing:'#dce8e7',joint:'#5b7b8e',
  cheekShadow:'#587789',cheek:'#91abb7',cheekLight:'#d0e0db',
  cheekEdge:'#7594a2',cheekJoint:'#5b7d90',cheekBevel:'#d4e4df',
  baseShadow:'#53758a',baseLight:'#bed2d2'
};

function drawStaircase(ctx,{x,top,bottom,width,run,worn,moon}) {
  const left=x-width/2, right=x+width/2, length=bottom-top;
  const random=randomFrom(x*9+top*13);
  const trim=moon?moonStairTrim:stairTrim;
  const stones=moon?['#abc1c9','#a9bac5','#b8cbd0','#9eb6c2']:
    worn?['#9d978b','#aaa294','#a49e90','#958e84']:
    ['#decfb4','#d4c3a8','#e2d4b9','#d3c6af'];
  pixel(ctx,left-13,top+2,width+28,length+9,'#32484575');
  for(let y=top,row=0;y<bottom;y+=run,row++) {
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
    for(let y=top+run;y<bottom;y+=run*2) {
      pixel(ctx,wall,y,10,2,trim.cheekJoint);
      pixel(ctx,wall+1,y+2,7,1,trim.cheekBevel);
    }
    pixel(ctx,wall-2,bottom-4,14,9,trim.baseShadow);
    pixel(ctx,wall-2,bottom-4,14,4,trim.baseLight);
  }
}

function garden(ctx,bed,seed) {
  const {x,y,w,h,kind}=bed,left=x-w/2,top=y-h/2;
  const random=randomFrom(seed);
  pixel(ctx,left-4,top-3,w+8,h+9,'#687b5c');
  pixel(ctx,left-3,top-4,w+6,7,'#b3bb88');
  pixel(ctx,left,top,w,h,'#737f56');
  for(let row=7;row<h;row+=12) {
    pixel(ctx,left+2,top+row-4,w-4,6,row%3?'#879469':'#788458');
    pixel(ctx,left+2,top+row-5,w-4,1,'#b3b883');
    for(let col=7;col<w-3;col+=10) drawHerb(ctx,left+col+(random()-.5)*4,top+row,kind,.47+random()*.25);
  }
  for(let col=1;col<w;col+=14) {
    pixel(ctx,left+col,top+h-1,12,6,'#8a9774');
    pixel(ctx,left+col,top+h-1,12,1,'#bdc69b');
  }
}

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
  stamp(1570,1910,244,190,ctx=>{
    ctx.save();
    ctx.beginPath();
    for(const [x,y] of [[1649,1935],[1744,1935],[1751,1950],[1746,1972],[1725,1982],
      [1703,1985],[1667,1981],[1645,1969],[1643,1949]]) ctx.lineTo(x,y);
    ctx.closePath();ctx.clip();
    paving(ctx,1641,1935,113,52,338);
    ctx.restore();
    const random=randomFrom(28552);
    for(let y=1987;y<2087;y+=11) {
      const w=22+random()*22,x=1700+(random()-.5)*16;
      polygon(ctx,'#587363',[[x-w/2-2,y+3],[x-w*.38,y-4],[x+w*.37,y-4],
        [x+w/2+2,y+2],[x+w*.33,y+8],[x-w*.35,y+7]]);
      polygon(ctx,y%3?'#889483':'#a0a58c',[[x-w/2,y+2],[x-w*.38,y-4],[x+w*.37,y-4],
        [x+w/2,y+1],[x+w*.33,y+5],[x-w*.34,y+5]]);
      detailLine(ctx,x-w*.34,y-3,x+w*.32,y-3,'#b2b49a');
      pixel(ctx,x-2,y+2,6,1,'#657f68');
    }
  }),
  stamp(610,770,400,278,ctx=>{
    paving(ctx,644,801,308,205,81,['#a5a5a7','#bcbcb8','#98989d','#a9a5a6']);
    courtSeal(ctx,790,907,66,['#516b6c','#bac8b4','#7a9c9e']);
  }),
  stamp(395,1370,700,328,ctx=>{
    mountainWater(ctx);
    herbBeds.forEach((bed,i)=>garden(ctx,bed,839+i*11));
    paving(ctx,520,1465,142,57,184,['#b6a28a','#d0b998','#9e8b76']);
  }),
  stamp(2310+tangShift,501,483,268,ctx=>{
    paving(ctx,2406+tangShift,541,210,152,802,['#aeabc1','#bfb7c6','#9999b1','#aca5b8']);
    courtSeal(ctx,2511+tangShift,641,46,['#5f627e','#c6bfd0','#9293ae']);
    paving(ctx,2604+tangShift,631,111,46,703,['#ada9be','#bdb5c5','#9893a8']);
  }),
  stamp(2622,1190,490,293,ctx=>{
    paving(ctx,2707,1227,275,204,328,['#897f99','#9a8ca3','#746d86','#8d839d']);
    courtSeal(ctx,2845,1340,84,['#51465d','#b092ab','#766884']);
    for(const x of [2693,2994]) {
      for(let t=0;t<7;t++) {
        const y=1247+t*23;
        detailLine(ctx,x,y,x+7,y+10,'#59475b');
        pixel(ctx,x+2,y+11,5,1,'#bea0af');
      }
    }
  })
];

export function createTerrainPainter(land,cliffImage) {
  const cache=new Map();
  const plaza={x:grounds.x-24,y:grounds.y-25,w:grounds.w+48,h:grounds.h+68};
  let plazaArt,moonArt;
  function getChunk(cx,cy) {
    const key=cy*Math.ceil(mapWidth/tileSize)+cx;
    if(cache.has(key)) {
      const hit=cache.get(key);
      cache.delete(key);cache.set(key,hit);
      return hit;
    }
    const left=cx*tileSize,top=cy*tileSize;
    const w=Math.min(tileSize,mapWidth-left),h=Math.min(tileSize,mapHeight-top);
    const art=canvas(w,h),ctx=art.getContext('2d');
    const crossings=land.crossings.filter(({bounds})=>bounds.left<left+w && bounds.right>left &&
      bounds.top<top+h && bounds.bottom>top);
    art.dataset.map='tong-mon';
    makeBase(ctx,land,left,top,w,h);
    ctx.translate(-left,-top);
    scarring(ctx,left,top,w,h,land);
    drawRoads(ctx,left,top,w,h);
    const {x:cliffX,y:cliffY,w:cliffW,h:cliffH}=hallCliff;
    if(cliffImage && top<cliffY+cliffH && left<cliffX+cliffW && left+w>cliffX) {
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(cliffImage,cliffX,cliffY,cliffW,cliffH);
    }
    for(const bridge of crossings) drawBridgeStructure(ctx,bridge);
    if(plaza.x<left+w && plaza.x+plaza.w>left && plaza.y<top+h && plaza.y+plaza.h>top) {
      if(!plazaArt) {
        plazaArt=canvas(plaza.w,plaza.h);
        const plazaCtx=plazaArt.getContext('2d');
        plazaCtx.translate(-plaza.x,-plaza.y);
        drawPlaza(plazaCtx);
      }
      ctx.drawImage(plazaArt,plaza.x,plaza.y);
    }
    const {x:mx,y:my,w:mw,h:mh}=moonArtBounds;
    if(mx<left+w && mx+mw>left && my<top+h && my+mh>top) {
      if(!moonArt) {
        moonArt=canvas(mw,mh);
        const moonCtx=moonArt.getContext('2d');
        moonCtx.translate(-mx,-my);
        drawMoonGround(moonCtx);
      }
      ctx.drawImage(moonArt,mx,my);
    }
    for(const item of landmarks) {
      if(item.x<left+w && item.x+item.w>left && item.y<top+h && item.y+item.h>top) item.draw(ctx);
    }
    for(const stair of stairs) {
      if(stair.painted) continue;
      const reach=stair.width/2+15;
      if(stair.x+reach>left && stair.x-reach<left+w && stair.bottom+13>top && stair.top<top+h) {
        drawStaircase(ctx,stair);
      }
    }
    for(const bridge of crossings) drawIslandBridge(ctx,bridge);
    cache.set(key,art);
    if(cache.size>30) cache.delete(cache.keys().next().value);
    return art;
  }
  function drawGround(ctx,x,y,w,h) {
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    for(let cy=Math.floor(y/tileSize);cy<=Math.min(Math.floor((y+h)/tileSize),Math.ceil(mapHeight/tileSize)-1);cy++) {
      for(let cx=Math.floor(x/tileSize);cx<=Math.min(Math.floor((x+w)/tileSize),Math.ceil(mapWidth/tileSize)-1);cx++) {
        ctx.drawImage(getChunk(cx,cy),cx*tileSize,cy*tileSize);
      }
    }
    ctx.restore();
  }
  return {drawGround};
}
