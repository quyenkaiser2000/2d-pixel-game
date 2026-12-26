import {canvas,clamp,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {
  cliffBase,deepChannels,dock,dockSteps,dryShapes,fallsShelf,inside,islands,mapHeight,mapWidth,
  pavilionAnchor,shoreline,trees,waterAt
} from './layout.js';
import {drawMoonLantern,drawMoonLanternGroundLight} from '../tong-mon/moon-lantern-art.js';
import {garden,lakeTree,createLilies,meadow,rock} from './garden.js';
import {fieldRow,field} from '../tong-mon/terrain-field.js';
import {drawWater as pondWater} from '../van-moc/water-art.js';
import {WATER,GRASS} from '../van-moc/layout.js';
import {northernRidge,waterfalls} from './falls.js';
import {drawLotusBank,drawSubmergedPlants} from './reeds.js';
import {drawPavilion,drawPavilionFooting} from './scenery.js';

function bound(points) {
  return points.reduce(([l,t,r,b],[x,y])=>[
    Math.min(l,x),Math.min(t,y),Math.max(r,x),Math.max(b,y)
  ],[Infinity,Infinity,-Infinity,-Infinity]);
}

function edges(points) {
  return points.map(([x,y],i)=>{
    const [nx,ny]=points[(i+1)%points.length];
    const dx=nx-x,dy=ny-y;
    return {x,y,dx,dy,length:Math.hypot(dx,dy),projection:1/(dx*dx+dy*dy)};
  });
}

function coastDistance(x,y,segments,best) {
  for(const segment of segments){
    const px=x-segment.x,py=y-segment.y;
    const t=clamp((px*segment.dx+py*segment.dy)*segment.projection,0,1);
    best=Math.min(best,(px-t*segment.dx)**2+(py-t*segment.dy)**2);
  }
  return best;
}

function waterMask(){
  const mask=canvas(mapWidth,mapHeight),g=mask.getContext('2d');
  polygon(g,'#fff',shoreline);
  g.globalCompositeOperation='destination-out';
  for(const shape of dryShapes) polygon(g,'#fff',shape);
  polygon(g,'#fff',[[0,0],[mapWidth,0],...cliffBase.slice().reverse()]);
  return mask;
}

function depthField(step,width,height) {
  const shore=edges(shoreline);
  const banks=dryShapes.map(points=>({limits:bound(points),edges:edges(points)}));
  const channels=deepChannels.map(points=>({limits:bound(points),edges:edges(points),points}));
  const shallows=new Float32Array(width*height);
  const depth=new Float32Array(width*height);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const wx=x*step,wy=y*step,i=y*width+x;
    let shoreDistance=coastDistance(wx,wy,shore,112**2);
    for(const {limits:[l,t,r,b],edges:bank} of banks){
      if(wx<l-112||wx>r+112||wy<t-112||wy>b+112) continue;
      shoreDistance=coastDistance(wx,wy,bank,shoreDistance);
    }
    shallows[i]=Math.sqrt(shoreDistance);
    for(const {limits:[l,t,r,b],edges:channel,points} of channels){
      if(wx<l-24||wx>r+24||wy<t-24||wy>b+24) continue;
      const gap=Math.sqrt(coastDistance(wx,wy,channel,24**2));
      depth[i]=Math.max(depth[i],.5+(inside(wx,wy,points)?gap:-gap)/48);
    }
  }
  return {shallows,depth};
}

function paintGround(g,mask) {
  // Broad depth gradients are inexpensive to sample. The shoreline mask and
  // the final sand and water grains are resolved at one pixel per world unit.
  const step=5,width=Math.ceil(mapWidth/step)+1,height=Math.ceil(mapHeight/step)+1;
  const {shallows,depth}=depthField(step,width,height);
  const alpha=mask.getContext('2d').getImageData(0,0,mapWidth,mapHeight).data;
  const img=g.createImageData(mapWidth,mapHeight);
  const layers=[[212,131],[61,37],[27,9],[8,4]].map(([sx,sy],i)=>({
    row:fieldRow(0,mapWidth,sx,361+i),sy,values:new Float32Array(mapWidth)
  }));
  for(let y=0;y<mapHeight;y++){
    const row=Math.floor(y/step)*width,fy=(y%step)/step;
    const [sky,cloud,wave,grain]=layers.map(l=>l.row(y/l.sy,l.values));
    for(let x=0;x<mapWidth;x++){
      const col=Math.floor(x/step),fx=(x%step)/step,near=row+col,far=near+width;
      const a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,d=fx*fy;
      const edge=shallows[near]*a+shallows[near+1]*b+shallows[far]*c+shallows[far+1]*d;
      const i=(y*mapWidth+x)*4;
      const light=(sky[x]-.5)*36+(cloud[x]-.5)*19+(wave[x]-.5)*12+(grain[x]-.5)*7;
      const noise=(((Math.imul(x,11699)^Math.imul(y,31337)^Math.imul(x*y,3121))>>>7)&15)-7;
      let red,green,blue;
      if(alpha[i+3]>=128){
        const drop=depth[near]*a+depth[near+1]*b+depth[far]*c+depth[far+1]*d;
        const channel=drop*drop*(3-2*drop);
        const shoal=Math.max(0,1-edge/108)**2;
        const shadow=Math.max(0,1-edge/13);
        const sun=light*(1-channel*.52)-shadow*32;
        red=15+shoal*49-channel*8+sun*.48;
        green=83+shoal*43-channel*38+sun;
        blue=94+shoal*9-channel*28+sun*.91;
      }else{
        const sand=Math.max(0,1-edge/19)*26;
        const moss=light+grain[x]*15+noise*.6;
        red=50+moss+sand;
        green=79+moss*1.13+sand*.46;
        blue=56+moss*.64;
      }
      img.data[i]=red+noise*.24;
      img.data[i+1]=green+noise*.26;
      img.data[i+2]=blue+noise*.23;
      img.data[i+3]=255;
    }
  }
  g.putImageData(img,0,0);
}

function paintEdges(g,stamp,random){
  const plants=[];
  for(const shape of [shoreline,...islands]){
    for(const {x,y,dx,dy,length} of edges(shape)){
      for(let d=0;d<length;d+=2+random()*4){
        const u=x+dx*d/length,v=y+dy*d/length;
        if(v<268||v>1780&&Math.abs(u-1310)<85)continue;
        const cover=field(u/62,v/49,9);
        const px=u+random()*9-4,py=v+random()*8-4;
        const size=8+random()**2*(9+cover*24);
        const wet=waterAt(px,py);
        if(wet&&random()<.12)drawSubmergedPlants(g,px,py+6,.65,Math.floor(px));
        if(random()<.32+cover*.38)plants.push({x:px,y:py,size,wet,stone:wet||random()<.27});
        if(cover>.47){
          const a=u+random()*38-19,b=v+random()*32-16;
          if(!waterAt(a,b))plants.push({x:a,y:b,size:size*1.2});
          else if(random()<.17)drawLotusBank(g,a,b,.68,Math.floor(a+b));
        }
      }
    }
  }
  // Frame the outside of the lake without planting trees on walkable islands.
  for(let i=0;i<2400;i++){
    const x=random()*mapWidth,y=280+random()*(mapHeight-280);
    if(waterAt(x,y)||y>1770&&Math.abs(x-1310)<88)continue;
    const size=7+random()*15;
    plants.push({x,y,size,stone:random()<.15});
  }
  for(const {x,y,size,wet,stone} of plants.sort((a,b)=>a.y-b.y)){
    if(stone)rock(stamp,g,x,y,size,random()<.6,wet);
    else meadow(stamp,g,x,y,size,random()<.5);
  }
}

const flowerBeds=[
  [339,1544,71,46,24],[512,1515,80,56,18],[1291,340,124,41,28],[1457,1811,118,48,22],
  [1077,1795,85,53,23],[2071,1352,74,27,22],[914,869,96,39,19],[1823,685,82,59,21],
  [175,484,128,186,47],[327,707,153,132,40],[229,1209,153,138,47],[421,1704,265,112,69],
  [609,1124,158,103,46],[721,291,153,86,44],[797,1020,174,104,64],[995,523,145,114,60],
  [1128,1104,190,114,63],[1118,1653,123,97,51],[1258,691,100,114,48],[1345,974,88,121,36],
  [1450,1338,154,145,72],[1501,1737,112,103,47],
  [1710,536,118,76,47],[1752,766,143,91,47],[1728,1241,155,98,51],[1880,1408,155,103,45],
  [1964,285,147,81,39],[2232,909,150,130,51],[2239,1301,164,131,61],[2278,1754,243,115,71],
  [2401,516,132,165,48],[2481,1150,92,165,40],[2490,1545,93,163,47]
];

function drawDock(g,random) {
  polygon(g,'#495f52',dock.map(([x,y])=>[x,y+5]));
  polygon(g,'#303f40',dock);
  g.save();
  g.clip();
  for(let y=1795;y<1896;y+=13){
    const shift=((y-1808)/13%2)*13;
    for(let x=1193+shift;x<1415;x+=26){
      const color=['#74857a','#657970','#899184','#687c74'][Math.floor(random()*4)];
      polygon(g,color,[[x+2,y],[x+23,y],[x+25,y+2],[x+25,y+10],[x+22,y+12],[x+1,y+12],[x,y+9],[x,y+2]]);
      pixel(g,x+1,y,23,1,'#d1c4a482');
      pixel(g,x+1,y+10,23,1,'#344b4687');
      for(let i=0;i<3;i++) pixel(g,x+random()*21,y+2+random()*7,1+random()*4,1,'#50695b75');
    }
  }
  g.restore();
  const [[x],[,y],[right]]=dockSteps;
  for(let i=0;i<9;i++){
    const width=right-x;
    pixel(g,x,y+i*4,width,4,i<6?['#6893859c','#739782b6','#7d977fdc'][Math.floor(i/2)]:'#9c9b83');
    pixel(g,x,y+i*4,width,1,i<6?'#bad4b7a0':'#d3c6a1');
    pixel(g,x,y+i*4+3,width,1,i<6?'#325e5796':'#4d6054');
  }
}

function reflections(g,objects){
  for(const item of objects){
    if(item.h<48) continue;
    const sprite=canvas(item.w*2+10,item.h+12),s=sprite.getContext('2d');
    s.translate(-item.x+item.w+5,-item.y+item.h+3);
    item.draw(s);
    g.save();
    g.translate(item.x-item.w-5,item.y+3);
    g.scale(1,.63);
    for(let v=0;v<sprite.height;v+=3){
      const y=sprite.height-1-v;
      g.save();
      g.translate(Math.round(Math.sin(v*.43)*3),v+3);
      g.scale(1,-1);
      g.globalAlpha=.17*(1-v/sprite.height*.6);
      g.drawImage(sprite,0,Math.max(0,y-2),sprite.width,3,0,0,sprite.width,3);
      g.restore();
    }
    g.restore();
  }
}

export function createTerrain(sheet){
  const stamp=garden(sheet);
  const art=canvas(mapWidth,mapHeight),g=art.getContext('2d'),random=randomFrom(815493);
  const surface=canvas(mapWidth,mapHeight),wet=surface.getContext('2d');
  const mask=waterMask();
  paintGround(g,mask);
  const [px,py]=pavilionAnchor;
  const foliage=trees.map(tree=>lakeTree(stamp,tree));
  const pavilion={x:px,y:py-7,w:83,h:117,draw:drawPavilion};
  const lamps=[[1255,1834],[1369,1833],[445,1539]];
  const objects=[...foliage,pavilion,
    ...lamps.map(([x,y])=>({x,y,w:32,h:64,draw:c=>drawMoonLantern(c,{x,y},0,true)}))
  ].sort((a,b)=>a.y-b.y);
  reflections(wet,objects);
  const drawLilies=createLilies(stamp,flowerBeds);
  wet.globalCompositeOperation='destination-in';
  wet.drawImage(mask,0,0);
  g.drawImage(surface,0,0);
  paintEdges(g,stamp,random);
  for(let i=0;i<48;i++){
    const x=1280+random()*203,y=237+random()*82;
    if(inside(x,y,fallsShelf))meadow(stamp,g,x,y,6+random()*14,i%2);
  }
  northernRidge(g,stamp);
  drawDock(g,random);
  drawPavilionFooting(g);
  for(const [x,y] of lamps)drawMoonLanternGroundLight(g,{x,y});
  for(const [x,y] of [[1224,1840],[1399,1851],[1377,1889],[1245,1891],[460,1532],[345,1516]]){
    rock(stamp,g,x,y,28,true);
    meadow(stamp,g,x-11,y+3,19,false);
    meadow(stamp,g,x+10,y+4,14,true);
  }
  for(let x=0;x<mapWidth;x+=43+random()*65){
    if(Math.abs(x-1310)>188)stamp(g,2,x,1979+random()*48,122,112,random()<.5);
  }
  for(let y=415;y<1890;y+=76+random()*138){
    stamp(g,2,-20,y,101,96);
    stamp(g,2,mapWidth+17,y+53,112,97,true);
  }

  const grid={patches:new Map()},cascade=waterfalls();
  const at=(x,y)=>waterAt(x,y)?WATER:GRASS;
  function drawWater(ctx,time,x,y,width,height){
    const bounds={x,y,width,height};
    pondWater(ctx,bounds,time,!time,at,null,grid);
    cascade(ctx,bounds,time);
  }
  return {art,objects,drawWater,drawLilies,stamp};
}
