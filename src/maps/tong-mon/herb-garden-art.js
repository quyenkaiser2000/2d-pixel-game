import {detailLine,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,beveled,diamond,outline,path,TAU} from './inlay-art.js';
import {herbBeds,herbChannels,herbGarden,herbGardenBasins,herbGardenIntakes,herbGardenSluices,
  herbGardenTiers,herbs} from './herb-garden-layout.js';
import {courtStone,drawMasonryCheeks,drawMasonryFlight,drawRetainingEdge,drawStairFootShadow} from './masonry-art.js';

const stone={...courtStone,
  tread:['#c5bba0','#cec2a7','#bcaf94'],riser:['#838375','#787b6e'],nose:'#e5d5ae',
  joint:'#918b75',wall:['#47564c','#7b8473','#526757','#b7b399','#a6aa90','#d9d1ae',
    '#657961','#7d8571','#607360','#bbc2a5']};
const cropColors=[
  {soil:'#414936',furrow:'#5e5539',litSoil:'#8a764b',shade:'#243e30',stem:'#869b54',
    leaf:'#547c41',light:'#8daf56',crest:'#d4e187',mist:'#c7ef8f'},
  {soil:'#394d42',furrow:'#465b4b',litSoil:'#73927b',shade:'#244e47',stem:'#77ac83',
    leaf:'#477f6e',light:'#78b69e',crest:'#d2f0d8',mist:'#b8efdb'},
  {soil:'#524234',furrow:'#664d3c',litSoil:'#a07a55',shade:'#492e29',stem:'#b88760',
    leaf:'#883e33',light:'#c36648',crest:'#e6ad70',mist:'#f3bf87'}
];

function crop(ctx,x,y,kind,size,variation) {
  const {shade,stem,leaf,light,crest}=cropColors[kind];
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(size,size);
  ellipse(ctx,'#273b326c',1,1,6,2.1);
  if(kind===0) {
    for(const side of [-1,1]) {
      const reach=5+variation+(side===1?1:0);
      polygon(ctx,shade,[[0,0],[-side,-5],[side*reach,-11],[side*(reach+1),-8],[side*3,-3]]);
      polygon(ctx,leaf,[[0,-1],[side,-6],[side*reach,-11],[side*reach,-8],[side*3,-3]]);
      detailLine(ctx,side,-3,side*(reach-1),-9,light);
    }
    polygon(ctx,light,[[-1,-1],[-3,-7],[-1,-14+variation],[2,-10],[2,-6]]);
    detailLine(ctx,0,-4,-1,-11,crest);
  } else if(kind===1) {
    for(const side of [-1,1]) {
      const reach=5+variation;
      polygon(ctx,shade,[[0,0],[side*3,1],[side*(reach+3),-2],[side*reach,-5],[side*3,-5]]);
      polygon(ctx,leaf,[[0,-1],[side*3,0],[side*(reach+2),-2],[side*reach,-6],[side*2,-5]]);
      detailLine(ctx,side,-2,side*(reach-1),-4,light);
      detailLine(ctx,side,-2,side*3,-8,stem);
      polygon(ctx,light,[[side*2,-7],[side*2,-10],[side*4,-11],[side*6,-9],[side*4,-7]]);
      pixel(ctx,side*4,-10,1,1,crest);
    }
    pixel(ctx,0,-9,1,7,stem);
    diamond(ctx,0,-10,2,3,crest);
  } else {
    const caps=[[variation-2,-6,5],[4,-3,4],[-4,-2,3]];
    for(const [a,b,r] of caps) {
      pixel(ctx,a-1,b,2,-b+1,stem);
      polygon(ctx,shade,[[a-r-1,b],[a-r,b-3],[a-r+2,b-5],[a+r-1,b-5],[a+r+1,b-2],
        [a+r+1,b+1],[a,b+2]]);
      polygon(ctx,leaf,[[a-r,b-1],[a-r+1,b-4],[a-1,b-5],[a+r-1,b-4],[a+r,b-2],[a+r-2,b]]);
      detailLine(ctx,a-r+2,b-3,a+r-1,b-2,light);
      detailLine(ctx,a-r+1,b,a+r-1,b,crest);
    }
  }
  ctx.restore();
}

export function drawGardenHerb(ctx,{x,y,kind},time,reduced) {
  crop(ctx,x,y,kind,1.24,1);
  if(!reduced) {
    const high=kind===2?14:20;
    const dy=Math.sin(time*2+x)*1.5;
    diamond(ctx,x,y-high-dy,1.5,2.5,cropColors[kind].crest+'ba');
  }
}

function tileTerrace(ctx,points,top,left,right,front,seed) {
  const random=randomFrom(seed),colors=['#a9a78c','#b2ae95','#bcb49a','#b6b298','#a3a58c'];
  polygon(ctx,'#747d69',points);
  ctx.save();
  path(ctx,points);
  ctx.clip();
  for(let row=0,y=top;y<=front;y+=15,row++) {
    for(let x=left-(row%2)*17;x<right;x+=34) {
      pixel(ctx,x,y,33,14,colors[Math.floor(random()*colors.length)]);
      pixel(ctx,x+1,y,31,1,'#dcd7b2a0');
      pixel(ctx,x+1,y+13,31,1,'#86917c70');
      pixel(ctx,x+4+random()*21,y+4+random()*6,2+random()*5,1,'#83886e66');
    }
  }
  ctx.restore();
  outline(ctx,points,'#c3c2a4',1);
}

function jadeCap(ctx,x,y,r) {
  ellipse(ctx,'#30463c54',x+1,y+2,r+2,3);
  polygon(ctx,'#576b55',beveled(x,y,r,3,2));
  polygon(ctx,'#a8ae8e',beveled(x,y-3,r,3,2));
  polygon(ctx,'#4e7260',[[x-r+2,y-4],[x-r+2,y-11],[x,y-15],[x+r-2,y-11],[x+r-2,y-4]]);
  polygon(ctx,'#82ae8c',[[x-r+3,y-5],[x-r+3,y-11],[x,y-14],[x+1,y-12],[x,y-5]]);
  diamond(ctx,x+1,y-9,1.4,2.4,'#cee0a8');
  pixel(ctx,x-r+2,y-5,r*2-4,1,'#b9a46e');
}

function terrace(ctx,{top,front,left,right,depth,stair}) {
  const {axis}=herbGarden;
  const points=[[left+12,top],[right-12,top],[right,top+11],[right,front-9],
    [right-14,front],[left+14,front],[left,front-9],[left,top+11]];
  tileTerrace(ctx,points,top,left,right,front,top*17);
  pixel(ctx,axis-25,top,50,front-top,'#c5b79c');
  for(let y=top+5;y<front-2;y+=13) {
    pixel(ctx,axis-24,y,48,1,'#978e78');
    pixel(ctx,axis-23,y+1,46,1,'#ddd1b0');
    pixel(ctx,axis+(y%2?7:-8),y+3,1,10,'#a09781');
  }
  const center=(2*front+top)/3;
  for(const side of [-1,1]) {
    const cloud=[[0,2],[5,2],[7,-1],[12,-2],[15,0],[14,2],[11,2]];
    outline(ctx,cloud.map(([x,y])=>[axis+side*x,center+y]),'#84917c',1.2,false);
  }
  diamond(ctx,axis,center-1,3,2,'#a9a37c');
  for(const side of [-1,1]) {
    const edge=side<0?left:right;
    const a=axis+side*29,b=edge-side*14;
    detailLine(ctx,axis+side*23,top,axis+side*23,front-2,'#a29a76');
    drawRetainingEdge(ctx,[[a,front],[b,front],[edge,front-9]],depth,stone,front+side);
    for(let px=a+side*21;px*side<(b-side*8)*side;px+=side*42) {
      const py=front+Math.round(depth*.49);
      outline(ctx,beveled(px,py,7,3,2),'#9b9e80',1);
      diamond(ctx,px,py,2,1.5,'#aeb18c');
    }
  }
  drawStairFootShadow(ctx,stair,4,stone);
  drawMasonryFlight(ctx,stair,stone);
  drawMasonryCheeks(ctx,stair,4,stone);
}

function canal(ctx,{points,width}) {
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const [size,color] of [[width+8,'#5b6455'],[width+6,'#bdba97'],[width+2,'#8e9e85'],
    [width,'#324f4a'],[width-3,'#458176']]) outline(ctx,points,color,size,false);
  ctx.restore();
}

function basin(ctx,{x,y,rx,ry}) {
  const lip=beveled(x,y,rx,ry,4);
  drawRetainingEdge(ctx,lip.slice(3,7),5,stone,x*3);
  polygon(ctx,'#c1c5a6',lip);
  polygon(ctx,'#3a6156',beveled(x,y,rx-3,ry-2,3));
  polygon(ctx,'#538c7f',beveled(x,y+1,rx-4,ry-3,3));
  pixel(ctx,x-rx+6,y-3,rx+3,1,'#a0c9aa');
  pixel(ctx,x+5,y+3,7,1,'#84b5a1');
  // The spout is carved from the back wall, with the basin lip in front of the stream.
  const dx=x<herbGarden.axis?-1:1;
  ctx.save();
  ctx.translate(x,y-4);
  ctx.scale(dx,1);
  polygon(ctx,'#3f5c4e',[[-8,2],[-9,-9],[-6,-14],[-2,-18],[2,-15],[7,-18],
    [6,-12],[10,-10],[10,-4],[5,-2],[3,2]]);
  polygon(ctx,'#74937a',[[-7,-8],[-4,-13],[-1,-15],[3,-12],[7,-15],[5,-10],[8,-9],[3,-7],[-1,-5]]);
  polygon(ctx,'#a3b89b',[[-8,-9],[-5,-14],[-2,-17],[0,-14],[-4,-11],[-5,-8]]);
  polygon(ctx,'#58755f',[[-1,-6],[3,-9],[9,-8],[11,-5],[7,-4],[2,-3]]);
  detailLine(ctx,-5,-10,-2,-14,'#d3ce9a');
  pixel(ctx,5,-10,2,1,'#e0da9f');
  pixel(ctx,6,-5,4,2,'#2b5247');
  pixel(ctx,-7,1,13,1,'#acb391');
  detailLine(ctx,8,-4,7,6,'#8cc6a980',1.7);
  pixel(ctx,6,5,4,1,'#bde4cb96');
  ctx.restore();
}

function band(ctx,x,y,half) {
  polygon(ctx,'#646f5a',beveled(x,y+1,half,3.5,2));
  polygon(ctx,'#b1ab89',beveled(x,y-1,half,2.5,2));
  pixel(ctx,x-half+3,y-2,half*2-6,1,'#dad0a6');
  diamond(ctx,x,y-1,2,1.5,'#628c76');
}

function bed(ctx,{x,y,w,h,kind}) {
  const random=randomFrom(x*17+y*31);
  const {soil,furrow,litSoil,leaf,light}=cropColors[kind];
  const frame=beveled(x,y-2,w/2+2,h/2-2,8);
  ellipse(ctx,'#3c4b4157',x+3,y+22,w*.51,13);
  drawRetainingEdge(ctx,frame.slice(3,7),7,stone,x*21+y);
  polygon(ctx,'#b5ae91',frame);
  outline(ctx,frame,'#dbd1ae',1.15);
  const tray=beveled(x,y-2,w/2-4,h/2-6,6);
  polygon(ctx,soil,tray);
  outline(ctx,tray,'#596352',1.2);
  for(let row=0;row<3;row++) {
    const by=y-13+row*15;
    pixel(ctx,x-w/2+8,by-1,w-16,6,furrow);
    for(let i=0;i<11;i++) {
      const sx=x-w/2+9+random()*(w-22);
      pixel(ctx,sx,by+2+random()*3,2+random()*3,1,litSoil+'90');
    }
    for(let col=0;col<7;col++) {
      const px=x+(col-3)*15+(row%2?3:-2)+(random()-.5)*5;
      const py=by+(random()-.5)*4;
      const size=.77+random()*.32,variation=Math.floor(random()*3);
      crop(ctx,px,py,kind,(col+row*3+kind)%9===2?size*.65:size,variation);
    }
  }
  const plaque=y+h/2-2;
  polygon(ctx,'#62735e',beveled(x,plaque,15,3.5,3));
  polygon(ctx,'#b4a67b',beveled(x,plaque-1,13,2.5,3));
  for(const side of [-1,0,1]) diamond(ctx,x+side*6,plaque-1,1.7,1.5,side===0?light:leaf);
}

function entrance(ctx) {
  const {axis,y}=herbGarden;
  const step=y+10;
  polygon(ctx,'#5d6e5b',beveled(axis,step,27,13,5));
  polygon(ctx,'#c0b69b',beveled(axis,step-2,25,11,5));
  const crest=beveled(axis,step-2,16,7,4);
  polygon(ctx,'#4d6c5b',crest);
  outline(ctx,crest,'#d4c494',1);
  for(const side of [-1,1]) {
    polygon(ctx,'#8bb19a',[[axis,step],[axis+side*7,step-4],[axis+side*10,step-4],[axis+side*7,step]]);
    jadeCap(ctx,axis+side*38,step+5,8);
  }
  diamond(ctx,axis,step-2,3,4,'#dbe3a9');
}

export function drawHerbGarden(ctx) {
  for(const tier of herbGardenTiers.slice().reverse()) terrace(ctx,tier);
  for(const channel of herbChannels.slice(1)) canal(ctx,channel);
  for(const pool of herbGardenBasins) basin(ctx,pool);
  for(const {x,y} of herbGardenSluices) band(ctx,x,y,10);
  for(const plot of herbBeds) bed(ctx,plot);
  for(const {x,y} of herbGardenIntakes) band(ctx,x,y,5);
  entrance(ctx);
  for(const {x,y,kind} of herbs) {
    ellipse(ctx,'#9c967b',x,y+1,7,3.5);
    ellipse(ctx,'#d8caa6',x,y,6,3);
    ellipse(ctx,cropColors[kind].shade,x,y,4,1.5);
  }
}

export function drawHerbGardenMotion(ctx,time) {
  ctx.save();
  for(const {x,y,kind} of herbBeds) {
    const {mist}=cropColors[kind];
    for(let i=0;i<5;i++) {
      const clock=time*(.15+i*.017)+(x+i*37+y%51)*.13,age=clock-Math.floor(clock);
      const px=x-47+i*23+Math.sin(age*2.5+i)*5;
      const py=y-12+(i*13)%29-age*(9+(i%2)*5);
      ctx.globalAlpha=Math.sin(Math.PI*age)**2*.62;
      pixel(ctx,px,py,i%4?1:2,1,mist);
    }
  }
  for(const {x,y} of herbGardenBasins) {
    const clock=time*.46+x*.13,age=clock-Math.floor(clock);
    const radius=1+age*10;
    const dx=x<herbGarden.axis?-1:1,drip=time*4.2+x*.17;
    for(let i=0;i<3;i++) {
      const phase=drip+i/3-Math.floor(drip+i/3);
      const fall=phase**1.45;
      ctx.globalAlpha=.47+(1-phase)*.31;
      pixel(ctx,x+dx*(8-fall),y-8+fall*10,1,1+phase*2,'#d3f8e0');
    }
    ctx.globalAlpha=(1-age)**2*.74;
    arc(ctx,x+dx*6,y+2,radius,radius*.30,.15,TAU*.86,'#caf3d6',.9);
  }
  ctx.restore();
}
