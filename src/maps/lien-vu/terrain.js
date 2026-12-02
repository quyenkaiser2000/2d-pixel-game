import {canvas,clamp,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {
  cliffBase,deepChannels,dock,dockSteps,dryShapes,falls,fallsShelf,inside,islands,mapHeight,mapWidth,
  pavilionAnchor,shoreline,trees,waterAt,waterDepthAt
} from './layout.js';
import {drawBlossomTree,drawLotus,drawShorePlants,drawWillow} from './foliage.js';
import {drawLotusBank,drawSubmergedPlants} from './reeds.js';
import {drawNorthernCliffs,drawPavilion,drawPavilionFooting} from './scenery.js';

function trace(g,points) {
  g.beginPath();
  for(const point of points) g.lineTo(...point);
  g.closePath();
}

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
  const waveBend=Array.from({length:mapWidth},(_,x)=>Math.sin(x*.024)*2.55);
  for(let y=0;y<mapHeight;y++){
    const row=Math.floor(y/step)*width,fy=(y%step)/step;
    const swell=Math.cos(y*.008)*2;
    for(let x=0;x<mapWidth;x++){
      const col=Math.floor(x/step),fx=(x%step)/step,near=row+col,far=near+width;
      const a=(1-fx)*(1-fy),b=fx*(1-fy),c=(1-fx)*fy,d=fx*fy;
      const edge=shallows[near]*a+shallows[near+1]*b+shallows[far]*c+shallows[far+1]*d;
      const i=(y*mapWidth+x)*4;
      const grain=(((Math.imul(x,11699)^Math.imul(y,31337)^Math.imul(x*y,3121))>>>7)&15)-7;
      const fieldNoise=Math.sin(x*.016+swell)*2+Math.cos(y*.041+x*.013)*2;
      let red,green,blue;
      if(alpha[i+3]>=128){
        const drop=depth[near]*a+depth[near+1]*b+depth[far]*c+depth[far+1]*d;
        const channel=drop*drop*(3-2*drop);
        const shoal=Math.max(0,1-edge/110)**1.43;
        const silt=(Math.sin(x*.012-y*.014)+Math.cos(y*.011+x*.005))*3.15;
        const wave=Math.sin(y*.113+waveBend[x]+Math.sin((x+y)*.012)*1.47);
        const ripple=Math.max(0,wave-.64)*shoal*15;
        const wetSand=Math.max(0,1-Math.abs(edge-5)/5)*(3+wave*2.4);
        red=49+shoal*47-channel*26+silt*.65+wave*1.45+ripple+wetSand;
        green=104+shoal*27-channel*36+silt+wave*2.15+ripple+wetSand;
        blue=103-shoal*5-channel*24+silt*.8+wave*2.3+ripple*.55;
      }else{
        const moss=Math.min(1,edge/26);
        const wash=(Math.sin(x*.03+y*.022)*Math.cos(x*.016-y*.012)+Math.sin(x*.008+y*.01))*6;
        red=106-moss*36+wash;
        green=113-moss*12+wash*.94;
        blue=75-moss*12+wash*.43;
      }
      img.data[i]=red+fieldNoise+grain*.42;
      img.data[i+1]=green+fieldNoise+grain*.45;
      img.data[i+2]=blue+fieldNoise*.68+grain*.35;
      img.data[i+3]=255;
    }
  }
  g.putImageData(img,0,0);
}

function stone(g,x,y,w,h,underwater) {
  const shade=underwater?['#31574d81','#829a7d94','#c3bf928a']:['#3d574b','#7c8870','#b6bc97'];
  polygon(g,shade[0],[[x-w,y],[x-w*.68,y-h],[x+w*.5,y-h*.85],[x+w,y-1],[x+w*.56,y+h*.5],[x-w*.56,y+h*.44]]);
  polygon(g,shade[1],[[x-w*.86,y-h*.14],[x-w*.61,y-h],[x+w*.45,y-h*.85],[x+w*.7,y-h*.38],[x+w*.14,y+.1],[x-w*.54,y+.1]]);
  pixel(g,x-w*.56,y-h*.7,w*.9,1,shade[2]);
}

function paintEdges(g,wet,random) {
  for(const shape of [shoreline,...islands]){
    const coast=edges(shape);
    for(let i=0;i<coast.length;i++){
      const {x,y,dx,dy,length}=coast[i];
      const count=Math.max(2,Math.round(length/4));
      for(let j=0;j<count;j++){
        const t=random(),px=x+dx*t+(random()-.5)*35,py=y+dy*t+(random()-.5)*32;
        const a=waterAt(px,py);
        const ctx=a?wet:g;
        if(j%4===0) {
          stone(ctx,px,py,2+random()*9,2+random()*4,a);
        } else {
          pixel(ctx,px,py,2+random()*4,1,a?'#b7bf9580':'#90926080');
        }
        if(j%11===0){
          const scale=.5+random()*.45,seed=Math.floor(random()*65535);
          if(a) {
            drawSubmergedPlants(wet,px,py,scale,seed);
            if(j%22===0) drawLotusBank(wet,px,py,scale*.91,seed);
          } else {
            drawShorePlants(g,px,py,scale,seed);
          }
        }
      }
    }
  }
  const meadow=['#a7a47766','#566c408b','#355d488a','#76906580'];
  for(let i=0;i<5200;i++){
    const x=random()*mapWidth,y=220+random()*(mapHeight-220);
    if(waterAt(x,y)) continue;
    pixel(g,x,y,2+random()*8,1+random(),meadow[i%4]);
    if(i%7===0) drawShorePlants(g,x,y,.38+random()*.3,i);
  }
}

const flowerBeds=[
  [175,484,128,186,47],[327,707,153,132,40],[229,1209,153,138,47],[421,1704,265,112,69],
  [609,1124,158,103,46],[721,291,153,86,44],[797,1020,174,104,64],[995,523,145,114,60],
  [1128,1104,190,114,63],[1118,1653,123,97,51],[1258,691,100,114,48],[1345,974,88,121,36],
  [1450,1338,154,145,72],[1501,1737,112,103,47],
  [1710,536,118,76,47],[1752,766,143,91,47],[1728,1241,155,98,51],[1880,1408,155,103,45],
  [1964,285,147,81,39],[2232,909,150,130,51],[2239,1301,164,131,61],[2278,1754,243,115,71],
  [2401,516,132,165,48],[2481,1150,92,165,40],[2490,1545,93,163,47]
];

function paintPool(g,random) {
  const pads=[];
  for(const [x,y,rx,ry,count] of flowerBeds) for(let i=0;i<count;i++){
    const angle=random()*Math.PI*2,radial=Math.sqrt(random());
    const px=x+Math.cos(angle)*radial*rx,py=y+Math.sin(angle)*radial*ry;
    if(waterDepthAt(px,py)!==1) continue;
    const seed=Math.floor(random()*100000);
    pads.push([px,py,.54+random()*.9,seed]);
    if(i%9===0) drawSubmergedPlants(g,px-8,py,.66+random()*.35,seed);
  }
  for(const lily of pads.sort((a,b)=>a[1]-b[1])) drawLotus(g,...lily);
  for(let i=0;i<5200;i++){
    const x=random()*mapWidth,y=240+random()*(mapHeight-240);
    const w=3+random()*26;
    pixel(g,x,y,w,1,['#bed7ac32','#a0c5ad30','#235a624c','#8aa9903d'][i%4]);
    if(i%7===0) pixel(g,x+w*.37,y+3,w*.42,1,'#97c6a636');
  }
}

function drawDock(g,random) {
  polygon(g,'#495f52',dock.map(([x,y])=>[x,y+5]));
  polygon(g,'#647261',dock);
  g.save();
  g.clip();
  for(let y=1808;y<1896;y+=13){
    const shift=((y-1808)/13%2)*13;
    for(let x=1208+shift;x<1415;x+=26){
      pixel(g,x,y,25,12,['#898d78','#808773','#929582','#8d8f76'][Math.floor(random()*4)]);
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

function stoneLamp(g,x,y) {
  ellipse(g,'#334a4170',x+3,y+2,12,4);
  pixel(g,x-9,y-3,18,4,'#51695f');
  pixel(g,x-6,y-6,12,3,'#76877a');
  pixel(g,x-2,y-22,4,17,'#718579');
  pixel(g,x-2,y-21,1,14,'#afb29a');
  pixel(g,x-5,y-30,10,9,'#6e8276');
  pixel(g,x-2,y-28,4,5,'#e5d3a0');
  polygon(g,'#516f64',[[x-8,y-30],[x-4,y-33],[x,y-37],[x+5,y-32],[x+9,y-30]]);
  pixel(g,x-5,y-31,10,1,'#9ba894');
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

function drawFallsShelf(g,random) {
  polygon(g,'#7d8c77',fallsShelf);
  g.save();
  g.clip();
  for(let i=0;i<165;i++){
    const x=1280+random()*205,y=237+random()*82;
    const w=3+random()*33;
    pixel(g,x,y,w,1+random()*3,['#63796b9c','#9aab92a2','#666f5d53','#b1ad8a59'][i%4]);
    if(i%10===0) stone(g,x,y,4+random()*7,4+random()*4,false);
  }
  g.restore();
}

function fallsArtwork(g,random) {
  for(const {x,top,bottom,width:w} of falls){
    const shape=[[x-w*.47,top],[x-w*.2,top-4],[x+w*.23,top+1],[x+w*.5,top],
      [x+w*.42,top+56],[x+w*.39,bottom-26],[x+w*.61,bottom+4],[x+w*.34,bottom+11],
      [x-w*.6,bottom+9],[x-w*.41,bottom-33],[x-w*.33,top+48]];
    polygon(g,'#5c999bbb',shape);
    g.save();
    g.clip();
    for(let i=0;i<w*2.1;i++){
      const y=top+random()*(bottom-top),px=x+(random()-.5)*w;
      pixel(g,px,y,1+random()*3,8+random()*53,['#bad6cc9c','#deead3a2','#619b9f88','#adcfca82'][i%4]);
    }
    g.restore();
    ellipse(g,'#77b2ae4a',x,bottom+4,w*.95,12);
    ellipse(g,'#c4dfd06b',x,bottom+4,w*.68,6);
    for(let i=0;i<59;i++){
      const y=bottom-8+random()*37,px=x+(random()-.5)*w*2.1;
      pixel(g,px,y,2+random()*7,1+random()*2,'#c4e2d584');
    }
  }
}

export function createTerrain(){
  const art=canvas(mapWidth,mapHeight),g=art.getContext('2d'),random=randomFrom(815493);
  const surface=canvas(mapWidth,mapHeight),wet=surface.getContext('2d');
  const mask=waterMask();
  paintGround(g,mask);
  paintEdges(g,wet,random);
  const [px,py]=pavilionAnchor;
  const foliage=trees.map(({x,y,scale,seed,kind})=>({
    x,y,w:Math.ceil(72*scale),h:Math.ceil(125*scale),
    draw:c=>(kind==='willow'?drawWillow:drawBlossomTree)(c,x,y,scale,seed)
  }));
  const pavilion={x:px,y:py-7,w:83,h:117,draw:drawPavilion};
  const lamps=[[1255,1834],[1369,1833],[445,1539]];
  const objects=[...foliage,pavilion,
    ...lamps.map(([x,y])=>({x,y,w:15,h:40,draw:c=>stoneLamp(c,x,y)}))
  ].sort((a,b)=>a.y-b.y);
  reflections(wet,objects);
  paintPool(wet,random);
  wet.globalCompositeOperation='destination-in';
  wet.drawImage(mask,0,0);
  g.drawImage(surface,0,0);
  drawFallsShelf(g,random);
  drawNorthernCliffs(g);
  fallsArtwork(g,random);
  drawDock(g,random);
  drawPavilionFooting(g);

  const seams=[];
  for(let i=0;i<735;i++){
    const x=32+random()*(mapWidth-64),y=231+random()*(mapHeight-290),w=3+random()*24;
    if(waterAt(x,y) && waterAt(x+w,y)) seams.push({x,y,w,p:random()*6.28});
  }
  function drawWater(ctx,time,left,top,width,height){
    for(const {x,y,w,p} of seams){
      if(x+w<left||x>left+width||y<top||y>top+height) continue;
      ctx.globalAlpha=.14+.12*Math.sin(time*1.22+p);
      pixel(ctx,x,y,w,1,'#c5dfc4');
    }
    for(const {x,top:start,bottom,width:w,phase} of falls){
      if(x+w<left||x-w>left+width||bottom<top||start>top+height) continue;
      for(let i=0;i<15;i++){
        const y=start+((i*29+time*67+phase*87)%(bottom-start));
        const px=x+(Math.sin(i*78.12)*.35)*w;
        ctx.globalAlpha=.22+(y-start)/(bottom-start)*.3;
        pixel(ctx,px,y,1+i%2,Math.min(8+i%5,bottom-y),'#def2db');
      }
      for(let i=0;i<4;i++){
        const age=(time*.49+i/4+phase)%1;
        ctx.globalAlpha=(1-age)*.29;
        ctx.strokeStyle='#b7e1d6';
        ctx.lineWidth=1;
        ctx.beginPath();
        ctx.ellipse(x,bottom+4,8+w*age,2+9*age,0,.12,Math.PI-.12);
        ctx.stroke();
      }
    }
    ctx.globalAlpha=1;
  }
  return {art,objects,drawWater};
}
