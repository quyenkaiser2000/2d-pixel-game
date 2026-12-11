import {ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beam,column,frontRect,lattice,paintTextureSample,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {outline} from './inlay-art.js';
import {citadelFlights,citadelPlan,citadelView} from './plaza-layout.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

export const citadelHallHeight=478;

const lacquer={edge:'#382a32',dark:'#532e35',face:'#863f37',light:'#d1875e',trim:'#d4a265',
  paper:['#826540','#c8a567']};
const brass={edge:'#503832',dark:'#825a3d',face:'#a57749',light:'#d5a669',trim:'#eccf8d'};
const marble={edge:'#41494a',dark:'#64675f',face:'#8c8a78',light:'#b4b39d',trim:'#d1c8a5'};
const navy={
  glaze:[
    {bands:['#333e58','#2d3a55','#29344c','#252d43'],texture:.48},
    {bands:['#3b526d','#364a66','#2e415e','#2a3651'],texture:.62},
    {bands:['#333f5a','#2e3c55','#293650','#273047'],texture:.49},
    {bands:['#384e6d','#3d5578','#354c71','#304467','#293c5d'],texture:.72}
  ],tileSample:[.433,.104,.046,.078],highlights:'#8eafce89',caps:['#2b364e','#acb8c2','#627693'],gilt:'#e4b773'
};
const carvedDoor=[.445,.587,.112,.15];
const screen=[.668,.627,.031,.052];
const giltLintel=[.371,.257,.032,.017];
const gildedCorbel=[.398,.526,.025,.041];
const pillarLacquer=[.251,.590,.014,.119];
const stoneCarving=[.249,.854,.092,.039];

function panel(ctx,project,texture,sample,left,right,d,low,high) {
  if(!texture) return;
  const [x,y]=project(left,d,high),[end,bottom]=project(right,d,low);
  paintTextureSample(ctx,texture,sample,x,y,end-x,bottom-y);
}

function medallion(ctx,x,y,r,h) {
  const frame=[[x-r,y],[x-r*.52,y-h*.67],[x,y-h],[x+r*.52,y-h*.67],
    [x+r,y],[x+r*.52,y+h*.67],[x,y+h],[x-r*.52,y+h*.67]];
  polygon(ctx,brass.edge,frame);
  outline(ctx,frame,brass.light,1.25);
  for(const side of [-1,1]) outline(ctx,[[x,y],[x+side*r*.43,y-h*.27],
    [x+side*r*.57,y],[x+side*r*.27,y+h*.23],[x+side*r*.21,y]],brass.trim,1,false);
  pixel(ctx,x-1,y-1,2,2,brass.trim);
}

function chamber(ctx,project,texture,{left,right,back,front},z,height,bays,entry=false) {
  const axes=entry?[left+6,-158,-102,-47,47,102,158,right-6]:
    Array.from({length:bays+1},(_,i)=>left+5+i*(right-left-10)/bays);
  const a=z+height;
  const stairHalf=citadelFlights[0].topWidth/2;
  const spans=entry?[[left,-stairHalf-5],[stairHalf+5,right]]:[[left,right]];
  for(const [start,end] of spans) {
    slab(ctx,project,start-5,end+5,back-3,front+8,z-13,z-8,marble);
    slab(ctx,project,start-3,end+3,back-1,front+5,z-8,z,marble);
  }
  frontRect(ctx,project,left,right,front,z,a,lacquer.edge);
  polygon(ctx,lacquer.dark,[[left,back-1,z],[left,front,z],[left,front,a],[left,back-1,a]]
    .map(point=>project(...point)));
  for(let i=0;i<axes.length-1;i++) {
    const l=axes[i],r=axes[i+1],x=(l+r)/2,d=front+1;
    frontRect(ctx,project,l+3,r-3,d,z+2,a-8,'#6e3933');
    frontRect(ctx,project,l+5,r-5,d,z+3,z+9,'#63463e');
    if(entry && x===0) {
      frontRect(ctx,project,-36,36,d,z,z+62,'#35272b');
      frontRect(ctx,project,-32,32,d,z+1,z+58,'#79543a');
      panel(ctx,project,texture,carvedDoor,-30,30,d,z+2,z+57);
      frontRect(ctx,project,-.9,.9,d,z+2,z+58,'#33272b');
      for(const offset of [-8,8]) ellipse(ctx,brass.trim,...project(offset,d,z+24),1.8,2.2);
    } else {
      const half=Math.min((r-l)*.32,19),base=z+height*.24,windowHeight=height*.47;
      lattice(ctx,project,x,d,base,half,windowHeight,lacquer);
      panel(ctx,project,texture,screen,x-half+1,x+half-1,d,base+2,base+windowHeight-2);
      frontRect(ctx,project,x-.7,x+.7,d,base,base+windowHeight,lacquer.dark);
      if(height>47) panel(ctx,project,texture,stoneCarving,l+9,r-9,d,z-6,z-1);
    }
    panel(ctx,project,texture,giltLintel,l+6,r-6,d,a-16,a-9);
  }
  for(const x of axes) {
    const half=entry?6.2:height>54?5:3.8,d=front+4;
    column(ctx,project,x,d,z,height,half,lacquer,marble);
    panel(ctx,project,texture,pillarLacquer,x-half*.72,x+half*.72,d,z+8,a-9);
    slab(ctx,project,x-half,x+half,d-3,d+3,z+9,z+11,brass,1);
    slab(ctx,project,x-half,x+half,d-3,d+3,a-12,a-10,brass,1);
  }
  beam(ctx,project,left-1,right+1,front+5,a-5,axes,lacquer);
  for(const x of axes) panel(ctx,project,texture,gildedCorbel,x-(entry?14:9),x+(entry?14:9),
    front+7,a-(entry?19:13),a+1);
}

function ridgeEmblem(ctx,x,y) {
  outline(ctx,[[x-24,y],[x-18,y-2],[x-13,y-8],[x-9,y-8],[x-7,y-5],[x,y-7],
    [x+7,y-5],[x+9,y-8],[x+13,y-8],[x+18,y-2],[x+24,y]],brass.edge,4,false);
  outline(ctx,[[x-24,y],[x-18,y-2],[x-13,y-8],[x-9,y-8],[x-7,y-5],[x,y-7],
    [x+7,y-5],[x+9,y-8],[x+13,y-8],[x+18,y-2],[x+24,y]],brass.light,1.65,false);
  medallion(ctx,x,y-9,9,12);
}

export function paintCitadelHall(ctx,texture,item,paintSign) {
  const {doorY,depthScale,heightScale}=citadelView;
  const project=(x,d,z)=>[item.width/2+x,citadelHallHeight+doorY-item.y+d*depthScale-z*heightScale];
  const roof=dimensions=>drawProjectedRoof(ctx,project,texture,dimensions,navy);
  const {main,wings,wingsEnd}=citadelPlan;
  for(const wing of wings) {
    chamber(ctx,project,texture,wing,0,60,5);
    roof({left:wing.left-11,right:wing.right+11,front:wing.front+12,back:wing.back-10,eave:69,rise:31,hip:42,backInset:8});
  }
  for(const tower of wingsEnd) {
    const mid=(tower.left+tower.right)/2;
    chamber(ctx,project,texture,tower,0,68,2);
    warmLantern(ctx,...project(mid,tower.front+7,51),.63);
    roof({left:tower.left-10,right:tower.right+10,front:tower.front+11,back:tower.back-11,eave:78,rise:29,hip:31,backInset:7});
    const upper={left:tower.left+10,right:tower.right-10,back:tower.back+8,front:tower.front-25};
    chamber(ctx,project,texture,upper,96,31,2);
    ridgeEmblem(ctx,...roof({left:upper.left-8,right:upper.right+8,front:upper.front+8,back:upper.back-8,
      eave:137,rise:26,hip:30,backInset:6}));
  }

  chamber(ctx,project,texture,main,0,94,7,true);
  for(const x of [-115,-63,63,115]) warmLantern(ctx,...project(x,8,73),.83);
  roof({left:-242,right:242,front:16,back:-228,eave:108,rise:56,hip:79,backInset:21});

  chamber(ctx,project,texture,{left:-166,right:166,front:-45,back:-188},132,39,7);
  roof({left:-188,right:188,front:-31,back:-207,eave:185,rise:43,hip:69,backInset:17});
  const [signX,signY]=project(0,-39,168);
  paintSign(signX,signY);

  chamber(ctx,project,texture,{left:-117,right:117,front:-83,back:-177},207,33,5);
  const [cx,cy]=roof({left:-138,right:138,front:-62,back:-194,eave:255,rise:42,hip:65,backInset:14});
  ridgeEmblem(ctx,cx,cy);
  for(const side of [-1,1]) medallion(ctx,cx+side*31,cy-1,5.8,3.8);
}
