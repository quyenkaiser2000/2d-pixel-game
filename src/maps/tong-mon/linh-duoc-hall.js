import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beam,column,frontRect,lattice,paintTextureSample,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {herbHallFlights,herbHallHeight,herbHallPlan,herbHallView} from './herb-hall-layout.js';
import {outline} from './inlay-art.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

const cedar={edge:'#3f3327',dark:'#594433',face:'#7c573e',light:'#bc9061',trim:'#d9b981',
  paper:['#846545','#caa56b']};
const stone={edge:'#4e5643',dark:'#77745c',face:'#a19d80',light:'#c2baa0',trim:'#e1d7ab'};
const moss={edge:'#444f3e',dark:'#626b4c',face:'#7d8160',light:'#a9aa7e',trim:'#c8c28d'};
const roofMaterial={
  glaze:[
    {bands:['#425748','#415442','#3d503e','#374737'],texture:.48},
    {bands:['#596b4e','#516449','#445640','#3d4e36'],texture:.62},
    {bands:['#465942','#3d503b','#394833','#334332'],texture:.44},
    {bands:['#5b6e50','#687b53','#65794f','#5b6e4a','#4b603f'],texture:.78}
  ],
  tileSample:[.416,.172,.115,.151],highlights:'#bcc9938c',
  caps:['#424f36','#aebf81','#758b59']
};
const doorSample=[.406,.540,.181,.292];
const screenSample=[.177,.616,.099,.124];

function supportedFloor(ctx,project,{left,right,back,front},doorWidth=0) {
  const base=herbHallView.groundHeight,half=doorWidth/2;
  const spans=doorWidth?[[left,-half],[half,right]]:[[left,right]];
  for(const [a,b] of spans) {
    slab(ctx,project,a,b,back,front,base,base+6,moss,2.5);
    slab(ctx,project,a+1.5,b-1.5,back+2,front-1.5,base+6,-5,stone);
    slab(ctx,project,a,b,back,front,-5,0,stone,2.5);
    const d=front-1;
    for(let x=a+6,i=0;x+11<b;x+=21,i++) {
      frontRect(ctx,project,x,x+14,d,base+9,-9,i%2?'#8d8b70':'#929175');
      frontRect(ctx,project,x,x+14,d+.2,-11,-9,'#c3ba91');
      const [px,py]=project(x+7,d+.4,-18);
      outline(ctx,[[px-5,py+2],[px-2,py-3],[px+3,py-4],[px+5,py],[px+2,py+2],[px,py]],
        i%2?'#777e57':'#b6aa7e',.85,false);
      if(i%3===1) pixel(ctx,px-3,py+4,6,1,'#747d55');
    }
  }
}

function texturePanel(ctx,project,texture,sample,left,right,d,low,high,opacity) {
  if(!texture) return;
  const [x,y]=project(left,d,high),[end,bottom]=project(right,d,low);
  ctx.save();
  ctx.globalAlpha*=opacity;
  paintTextureSample(ctx,texture,sample,x,y,end-x,bottom-y);
  ctx.restore();
}

function chamber(ctx,project,texture,part,z,height,bays,entry=false) {
  const {left,right,back,front:d}=part,width=(right-left)/bays;
  slab(ctx,project,left-2,right+2,back,d+2,z-3,z,stone);
  frontRect(ctx,project,left,right,d,z,z+height,cedar.dark);
  frontRect(ctx,project,left+1,right-1,d+.2,z+2,z+height-8,cedar.face);
  for(let i=0;i<bays;i++) {
    const x=left+(i+.5)*width;
    if(entry && i===Math.floor(bays/2)) {
      const half=width*.41;
      frontRect(ctx,project,x-half-2,x+half+2,d+.3,z,z+height-10,cedar.edge);
      frontRect(ctx,project,x-half,x+half,d+.4,z+1,z+height-12,'#90694b');
      texturePanel(ctx,project,texture,doorSample,x-half,x+half,d+.5,z+1,z+height-13,.86);
      frontRect(ctx,project,x-.7,x+.7,d+.9,z+1,z+height-14,cedar.edge);
      for(const side of [-1,1]) {
        const [px,py]=project(x+side*5,d+1,z+height*.36);
        ellipse(ctx,'#d6a652',px,py,1.65,1.8);
        ellipse(ctx,'#6c5335',px,py+.1,.72,.85);
      }
    } else {
      const half=Math.min(12,width*.29),windowZ=z+height*.20,windowH=height*.52;
      lattice(ctx,project,x,d+.7,windowZ,half,windowH,cedar);
      texturePanel(ctx,project,texture,screenSample,x-half,x+half,d+.66,windowZ+1,windowZ+windowH-1,.53);
    }
  }
  const axes=Array.from({length:bays+1},(_,i)=>i===0?left+4:i===bays?right-4:left+i*width);
  for(const x of axes) column(ctx,project,x,d+1,z,height,height>50?4.4:3.2,cedar,stone);
  beam(ctx,project,left-2,right+2,d+1,z+height-4,axes,cedar);
}

function herbs(ctx,project,x,d,z,index) {
  const [px,py]=project(x,d,z);
  for(const [dx,dy] of [[-4,11],[-2,14],[1,13],[3,10]]) {
    const tip=py+dy+(index%2);
    outline(ctx,[[px,py],[px+dx*.55,py+5],[px+dx,tip]],'#867c46',1,false);
    ellipse(ctx,index%2?'#c9b071':'#a48a9d',px+dx,tip-3,1.35,3.2);
    pixel(ctx,px+dx,tip-6,1,2,index%2?'#e6ca8d':'#c7a9c1');
  }
  pixel(ctx,px-1,py+2,2,2,'#d7bc83');
}

function medicineJar(ctx,x,y,index) {
  const colors=index%2?['#4e6559','#788973','#c0b78d']:['#735440','#a97749','#d6ac70'];
  ellipse(ctx,'#49463583',x+1,y+2,7,2.4);
  ellipse(ctx,colors[0],x,y-5,6,7.5);
  polygon(ctx,colors[1],[[x-4,y-11],[x+2,y-10],[x+4,y-4],[x+1,y+1],[x-4,y-1],[x-5,y-5]]);
  ellipse(ctx,colors[2],x,y-11,4,1.8);
  ellipse(ctx,colors[0],x,y-11,2.8,1);
  pixel(ctx,x-2,y-6,3,4,'#d8c9a2');
  pixel(ctx,x-1,y-5,1,2,colors[0]);
}

function ridgeCrest(ctx,x,y) {
  const frame=[[x-12,y],[x-9,y-5],[x-5,y-8],[x,y-14],[x+5,y-8],[x+9,y-5],[x+12,y],[x,y+2]];
  polygon(ctx,'#41493b',frame);
  outline(ctx,frame,'#b29a60',1.3);
  ellipse(ctx,'#597657',x,y-4,5,5);
  for(const side of [-1,1])
    outline(ctx,[[x,y-2],[x+side*5,y-6],[x+side*6,y-10],[x+side*1,y-8],[x,y-4]],'#b4bf83',1,false);
  outline(ctx,[[x,y-4],[x,y-11]],'#dac695',.9,false);
}

export function paintHerbHall(ctx,texture,item,paintSign) {
  const {doorY,depthScale,heightScale}=herbHallView;
  const project=(x,d,z)=>[item.width/2+x,herbHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  const {main,wings,towers}=herbHallPlan;
  const roof=dimensions=>drawProjectedRoof(ctx,project,texture,dimensions,roofMaterial);
  for(const wing of wings) {
    supportedFloor(ctx,project,wing);
    chamber(ctx,project,texture,wing,0,45,3);
    roof({left:wing.left-9,right:wing.right+9,front:wing.front+9,back:wing.back-11,eave:49,rise:18,hip:18});
  }
  for(const tower of towers) {
    supportedFloor(ctx,project,tower);
    chamber(ctx,project,texture,tower,0,49,1);
    roof({left:tower.left-9,right:tower.right+9,front:tower.front+12,back:tower.back-10,eave:54,rise:21,hip:19});
    const upper={left:tower.left+6,right:tower.right-6,front:tower.front-13,back:tower.back+6};
    chamber(ctx,project,texture,upper,62,24,1);
    const [x,y]=roof({left:upper.left-7,right:upper.right+7,front:upper.front+8,back:upper.back-9,
      eave:90,rise:16,hip:19});
    ellipse(ctx,'#6d7a4d',x,y-3,4,3);
    ellipse(ctx,'#b8a872',x,y-5,2.5,2.5);
    pixel(ctx,x-.5,y-9,1,3,'#cbb479');
  }
  supportedFloor(ctx,project,main,herbHallFlights[0].topWidth);
  chamber(ctx,project,texture,main,0,65,5,true);
  for(const [i,x] of [-81,-63,-48,48,63,81].entries()) herbs(ctx,project,x,2,57,i);
  for(const x of [-28,28]) warmLantern(ctx,...project(x,4,48),.66);
  for(const [i,x] of [-91,-77,75,91].entries()) medicineJar(ctx,...project(x,3,1),i);
  roof({left:-113,right:113,front:15,back:-142,eave:69,rise:29,hip:38});

  const second={left:-80,right:80,front:-32,back:-121};
  chamber(ctx,project,texture,second,82,32,5);
  roof({left:-91,right:91,front:-23,back:-133,eave:118,rise:24,hip:35});

  const attic={left:-50,right:50,front:-56,back:-103};
  chamber(ctx,project,texture,attic,135,23,3);
  const crest=roof({left:-62,right:62,front:-49,back:-111,eave:162,rise:21,hip:29});
  ridgeCrest(ctx,...crest);
  const [x,y]=project(0,3,50);
  paintSign(x,y-4);
}
