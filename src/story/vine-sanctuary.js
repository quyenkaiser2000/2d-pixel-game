import {canvas,pixel,ellipse,randomFrom} from '../engine/pixels.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {prepareScenery,contact,drawTree} from '../maps/van-moc/trees.js';
import {leafShadows,forestLight} from '../maps/van-moc/forest-light.js';
import {spiritTree} from '../maps/van-moc/spirit-tree.js';
import {createGorge} from '../maps/van-moc/gorge.js';
import {bank,centre} from '../maps/van-moc/spring.js';
import {drawWater} from '../maps/van-moc/water-art.js';
import {channels,nest} from './vine-stage.js';
import {paintShore,basinGrid,scale,ox,oy,world,drift,pebble} from './vine-shore.js';

const cache=new WeakMap();
const bounds={x:ox-65,y:oy-40,width:2040,height:1190};

function forest(g,grid){
  const rand=randomFrom(8583),props=[];
  for(const [x,y,w,h,count] of [
    [20,58,96,72,10],[327,26,70,34,5],[-35,258,66,146,12],
    [949,69,94,60,14],[1044,216,78,150,20],[1132,372,109,205,18],
    [1001,507,81,99,15],[890,605,76,82,16],[808,686,112,33,12],
    [159,675,144,42,22],[38,598,65,78,10],[457,696,99,40,9]
  ]){
    for(let j=0;j<count;j++){
      const u=x+(rand()*2-1)*w,v=y+(rand()*2-1)*h;
      const size=90+rand()*79;
      if(grid.wet(u,v)||u>365&&u<950&&v<116)continue;
      if(u+size*.34>110&&u-size*.34<850&&v>83&&v-size/scale<553)continue;
      const [tx,ty]=world(u,v);
      props.push({x:tx,y:ty,size,kind:rand()<.56?'jade':rand()<.75?'pine':'fern',variant:1+Math.floor(rand()*3)});
    }
  }
  for(const p of prepareScenery(props,{})){
    contact(g,p);drawTree(g,p,{x:-500,y:-500},0,true);
  }
}

function foot(g){
  const rand=randomFrom(324);
  function clump(x,y){
    for(let j=0;j<5;j++)pebble(g,x+rand()*14-7,y+rand()*4,2+rand()*4);
    for(let j=0;j<10;j++){
      const u=x+rand()*15-8,h=rand()*13+3;
      g.strokeStyle=j%2?'#798e4b':'#365942';g.lineWidth=1;
      g.beginPath();g.moveTo(u,y);g.lineTo(u+(rand()-.5)*5,y-h);g.stroke();
    }
  }
  for(const {x,y} of channels)for(const side of [-1,1]){
    wash(g,x+side*32,y-9,21,8,'#041924f4');
    clump(x+side*40,y-9);
  }
  wash(g,nest.x,nest.y,156,19,'#031b22ec');
  wash(g,nest.x,nest.y+6,40,52,'#44f4c05a');
}

// Only this encounter submerges the tree. The mask follows the spread
// of the roots and leaves translucent wood visible below the surface.
const shoreline=x=>-7*(x/130)**2+2*Math.cos(x*.15)+1.2*Math.sin(x*.37);
function floodedGrove(image){
  const tree=spiritTree({x:0,y:0},image);
  const size=284/tree.w,drop=12;
  const layer=canvas(640,440),ctx=layer.getContext('2d');
  const mask=canvas(layer.width,layer.height),m=mask.getContext('2d');
  const rand=randomFrom(173),ripples=[];
  for(let i=0;i<mask.width;i++){
    const x=i/2-160,h=380+2*shoreline(x)+rand()*2;
    const fade=m.createLinearGradient(0,h-3,0,h+25);
    fade.addColorStop(0,'#fff');
    fade.addColorStop(.13,'#ffffff91');
    fade.addColorStop(.64,'#ffffff3c');
    fade.addColorStop(1,'#ffffff00');
    m.fillStyle=fade;m.fillRect(i,0,1,mask.height);
    if(Math.abs(x)<126&&rand()<.18)
      ripples.push([x,shoreline(x)+rand()**2*9,2+rand()*10,rand()*6.28]);
  }
  return (g,hero,t)=>{
    const viewer={x:(hero.x-nest.x)/size,y:(hero.y-nest.y-drop)/size};
    ctx.clearRect(0,0,layer.width,layer.height);
    ctx.save();
    ctx.translate(320,380+drop*2);ctx.scale(2*size,2*size);
    tree.drawGrove(ctx,viewer,[],t,t===0);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation='destination-in';
    ctx.drawImage(mask,0,0);
    ctx.restore();
    g.save();g.translate(nest.x,nest.y);
    g.imageSmoothingEnabled=true;
    g.drawImage(layer,-160,-190,320,220);
    for(const [x,y,w,p] of ripples){
      const wave=Math.sin(t*2+p);
      g.globalAlpha=.35+.24*wave;
      g.fillStyle=Math.abs(x)<27?'#89ffe0':'#70cbc1';
      g.fillRect(x+wave*2-w/2,y+wave*.65,w,.65);
    }
    g.restore();
  };
}

function build(grid){
  const sheet=canvas(grid.width,grid.height),g=sheet.getContext('2d');
  paintShore(g,grid);
  // Reproject the original rock sections so the foot stays on the north
  // bank. The same transform positions the source and both waterfall jets.
  const relief=x=>(bank(x)-bank(centre))*.55;
  const gorge=createGorge(x=>relief(x));
  const [x,y]=world(616,90);
  g.save();g.translate(x-centre,y-bank(centre));
  gorge.drawGorge(g,{x:980,y:1600,width:1400,height:900},3);
  g.restore();
  g.save();g.translate(ox,oy);g.scale(scale,scale);foot(g);g.restore();
  forest(g,grid);
  leafShadows(g,bounds,3);
  g.fillStyle='#061a243b';g.fillRect(0,0,grid.width,grid.height);
  forestLight(g,bounds,3,true,grid);
  const rand=randomFrom(4532);
  for(let i=0;i<125;i++){
    const u=75+rand()*825,v=92+rand()*457;
    if(!grid.wet(u,v))continue;
    const [a,b]=world(u,v);
    wash(g,a,b,8,8,'#88efdb57');
    pixel(g,a,b,1.5,1.5,'#c3f4ebc0');
  }
  return {sheet,gorge,x,y};
}

export function createBasin(art){
  if(!cache.has(art.grove)){
    const grid=basinGrid();
    cache.set(art.grove,{grid,...build(grid)});
  }
  const {sheet,grid,gorge,x,y}=cache.get(art.grove);
  function drawGround(g,time,still){
    g.save();
    g.scale(1/scale,1/scale);g.translate(-ox,-oy);
    g.drawImage(sheet,0,0);
    drawWater(g,bounds,time,still,grid.at,undefined,grid);
    g.translate(x-centre,y-bank(centre));
    gorge.drawFalls(g,time,still);
    g.restore();
    drift(g,still?0:time);
    wash(g,nest.x,nest.y+10,36,30,'#65ffc533');
  }
  const grove=floodedGrove(art.grove);
  function items(g,hero,time,still){
    return [{y:nest.y,draw:()=>grove(g,hero,still?0:time)}];
  }
  return {drawGround,items};
}

// Direction reverses at the lower inlet. The combat simulation owns timing.
export function drawSluiceFoam(g,{x,y},index,time,still,remaining){
  g.save();
  const direction=index?-1:1;
  for(let i=0;i<38;i++){
    const p=(i*.618+(still?0:time*1.7))%1;
    g.globalAlpha=Math.min(1,remaining*2)*(1-p)*.76;
    pixel(g,x+Math.sin(i*23)*(23+6*p),y-13+direction*p*30,1+i%3,1,'#c3fff2');
  }
  g.restore();
}

// Sample the same sprite frame as the live boss, mirrored below the waterline.
export function drawReflection(g,image,frame,scale,depth,boss,time,still){
  const t=still?0:time;
  g.save();
  g.translate(Math.round(boss.x),Math.round(boss.y));
  if(boss.facing>0)g.scale(-1,1);
  wash(g,0,2,65,16,'#052131da');
  g.imageSmoothingEnabled=true;
  const opacity=g.globalAlpha;
  for(let i=0;i<14;i++){
    const sy=440-(depth+i*5)/scale;
    if(sy<16)break;
    g.globalAlpha=opacity*.32*(1-i/14);
    const sway=Math.sin(i*2.2+t*4)*(1+i*.31);
    g.drawImage(image,frame*600,sy-5/scale,600,5/scale,sway-300*scale,i*2,600*scale,2);
  }
  g.restore();
}

export function drawWake(g,x,y,time,still){
  g.save();
  const opacity=g.globalAlpha;
  wash(g,x,y,49,7,'#14a89a8a');
  for(let i=0;i<3;i++){
    const t=((still?0:time*.58)+i/3)%1;
    g.globalAlpha=opacity*(1-t)*.7;
    g.beginPath();
    g.ellipse(x,y,39+t*24,5+t*14,0,.1+i*.24,3.1-i*.29);
    g.lineWidth=1.2;
    g.strokeStyle='#84f7e4';
    g.stroke();
  }
  g.restore();
}
