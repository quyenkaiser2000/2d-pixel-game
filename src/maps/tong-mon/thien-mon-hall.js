import {canvas,ellipse,pixel,polygon} from '../../engine/pixels.js';
import {beam,column,frontRect,lattice,paintTextureSample,slab} from './architecture-materials.js';
import {warmLantern} from './gate-art.js';
import {diamond,outline,TAU,wash} from './inlay-art.js';
import {citadelFlights,citadelPlan,citadelView} from './plaza-layout.js';
import {drawProjectedRoof} from './van-kiem-roof.js';

export const citadelHallHeight=538;

const lacquer={edge:'#382a32',dark:'#532e35',face:'#863f37',light:'#d1875e',trim:'#d4a265',
  paper:['#826540','#c8a567']};
const brass={edge:'#503832',dark:'#825a3d',face:'#a57749',light:'#d5a669',trim:'#eccf8d'};
const marble={edge:'#41494a',dark:'#64675f',face:'#8c8a78',light:'#b4b39d',trim:'#d1c8a5'};
const balconyStone={edge:'#404f56',dark:'#59666a',face:'#828f8c',light:'#afbaad',trim:'#d7cfaa'};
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
const attic={left:-121,right:121,front:-78,back:-174,z:211,height:67};
const atticRoof={left:-144,right:144,front:-59,back:-190,eave:294,rise:53,hip:64,backInset:19};
const mainLamps=[-115,-63,63,115].map(x=>({x,d:8,z:73,size:.83}));
const wings=citadelPlan.wingsEnd.map(tower=>{
  const mid=(tower.left+tower.right)/2;
  const upper={left:tower.left+10,right:tower.right-10,front:tower.front-22,back:tower.back+8,z:121,height:63};
  const lights=[{x:mid,d:tower.front+7,z:77,size:.74},
    ...[-18,18].map(offset=>({x:mid+offset,d:upper.front+7,z:upper.z+42,size:.56}))];
  return {tower,upper,lights};
});
const lamps=[...mainLamps,...wings.flatMap(wing=>wing.lights)];

const projectHall=(x,d,z)=>[x,citadelView.doorY+d*citadelView.depthScale-z*citadelView.heightScale];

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
      frontRect(ctx,project,x-half-1,x+half+1,d+1,base-4,base-1,'#756051');
      frontRect(ctx,project,x-half-1,x+half+1,d+1,base-2,base-1,'#c2a178');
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
  const [,lintelY]=project(0,front,a),[,shadeEnd]=project(0,front,a-29);
  const underEave=ctx.createLinearGradient(0,lintelY,0,shadeEnd);
  underEave.addColorStop(0,'#152539b5');
  underEave.addColorStop(.37,'#24263377');
  underEave.addColorStop(1,'#25203200');
  frontRect(ctx,project,left,right,front+5,a-29,a,underEave);
  beam(ctx,project,left-1,right+1,front+5,a-5,axes,lacquer);
  for(const x of axes) panel(ctx,project,texture,gildedCorbel,x-(entry?14:9),x+(entry?14:9),
    front+7,a-(entry?19:13),a+1);
}

function balcony(ctx,project,{left,right,front,z},bays) {
  const d=front+11;
  slab(ctx,project,left-6,right+6,front-2,d+1,z-7,z-1,balconyStone,4);
  frontRect(ctx,project,left-3,right+3,d,z,z+3,balconyStone.dark);
  frontRect(ctx,project,left-3,right+3,d,z+9,z+12,balconyStone.face);
  frontRect(ctx,project,left-3,right+3,d+.3,z+11,z+12.5,balconyStone.trim);
  for(let px=left+4;px<right;px+=6) frontRect(ctx,project,px,px+1.4,d,z+2,z+10,balconyStone.face);
  for(let i=0;i<=bays;i++) {
    const x=left+i*(right-left)/bays;
    slab(ctx,project,x-2.4,x+2.4,d-2,d+1,z,z+12,balconyStone,1);
    slab(ctx,project,x-3.2,x+3.2,d-2.5,d+1.5,z+12,z+14.5,brass,1);
  }
}

function ridgeEmblem(ctx,x,y,grand=false) {
  const curl=[[-24,0],[-18,-2],[-13,-8],[-9,-8],[-7,-5],[0,-7],
    [7,-5],[9,-8],[13,-8],[18,-2],[24,0]].map(([dx,dy])=>[x+dx*(grand?1.45:1),y+dy]);
  outline(ctx,curl,brass.edge,4,false);
  outline(ctx,curl,brass.light,1.65,false);
  medallion(ctx,x,y-(grand?12:9),grand?12:9,grand?16:12);
  if(grand) {
    diamond(ctx,x,y-13,4.1,6.2,'#294858');
    diamond(ctx,x,y-13,2.8,4.4,'#97d8cf');
  }
}

export function paintCitadelHall(ctx,texture,item,paintSign) {
  const project=(x,d,z)=>{
    const [px,py]=projectHall(x,d,z);
    return [item.width/2+px,citadelHallHeight-item.y+py];
  };
  const roof=dimensions=>drawProjectedRoof(ctx,project,texture,dimensions,navy);
  const {main}=citadelPlan;
  for(const wing of citadelPlan.wings) {
    chamber(ctx,project,texture,wing,0,74,5);
    roof({left:wing.left-11,right:wing.right+11,front:wing.front+12,back:wing.back-10,eave:83,rise:36,hip:42,backInset:11});
  }
  for(const {tower,upper,lights} of wings) {
    chamber(ctx,project,texture,tower,0,94,2);
    const lowerLamp=lights[0];
    warmLantern(ctx,...project(lowerLamp.x,lowerLamp.d,lowerLamp.z),lowerLamp.size);
    roof({left:tower.left-10,right:tower.right+10,front:tower.front+11,back:tower.back-11,eave:104,rise:32,hip:31,backInset:9});
    chamber(ctx,project,texture,upper,upper.z,upper.height,2);
    balcony(ctx,project,upper,2);
    for(const {x,d,z,size} of lights.slice(1)) warmLantern(ctx,...project(x,d,z),size);
    ridgeEmblem(ctx,...roof({left:upper.left-8,right:upper.right+8,front:upper.front+8,back:upper.back-8,
      eave:197,rise:34,hip:29,backInset:8}));
  }

  chamber(ctx,project,texture,main,0,94,7,true);
  for(const {x,d,z,size} of mainLamps) warmLantern(ctx,...project(x,d,z),size);
  roof({left:-242,right:242,front:16,back:-228,eave:108,rise:56,hip:79,backInset:21});

  chamber(ctx,project,texture,{left:-166,right:166,front:-45,back:-188},132,39,7);
  roof({left:-188,right:188,front:-31,back:-207,eave:185,rise:43,hip:69,backInset:17});
  const [signX,signY]=project(0,-39,168);
  paintSign(signX,signY);

  chamber(ctx,project,texture,attic,attic.z,attic.height,5);
  balcony(ctx,project,attic,5);
  const [cx,cy]=roof(atticRoof);
  ridgeEmblem(ctx,cx,cy,true);
  for(const side of [-1,1]) medallion(ctx,cx+side*43,cy-1,5.8,3.8);
}

let lanternGlow,crestGlow;

export function drawCitadelLights(ctx,{x},time,reduced) {
  if(!lanternGlow) {
    lanternGlow=canvas(46,46);
    crestGlow=canvas(34,34);
    wash(lanternGlow.getContext('2d'),23,23,23,23,'#ffb56a67');
    wash(crestGlow.getContext('2d'),17,17,17,17,'#a1e7dd92');
  }
  const phase=time%10*TAU/10;
  const [crestX,crestY]=projectHall(0,(atticRoof.front+atticRoof.back)/2,atticRoof.eave+atticRoof.rise);
  ctx.save();
  const opacity=ctx.globalAlpha;
  for(const {x:offset,d,z,size} of lamps) {
    const [px,py]=projectHall(offset,d,z);
    const radius=20*size,flame=reduced?.70:.66+.12*Math.sin(phase+offset*.077+z*.1)+.06*Math.sin(phase*3+offset*.14);
    ctx.globalAlpha=opacity*flame;
    ctx.drawImage(lanternGlow,x+px-radius,py-radius*.84,radius*2,radius*1.85);
  }
  ctx.globalAlpha=opacity*(reduced?.44:.46+.18*Math.sin(phase));
  ctx.drawImage(crestGlow,x+crestX-17,crestY-30);
  ctx.restore();
}
