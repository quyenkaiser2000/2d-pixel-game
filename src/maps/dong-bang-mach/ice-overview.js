import {canvas,ellipse,randomFrom,polygon} from '../../engine/pixels.js';
import {outline,diamond,arc,wash,TAU} from '../tong-mon/inlay-art.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {createIceHalls} from './ice-halls.js';
import {entranceFloor} from './frost-court.js';
import {mineProps} from './branch-details.js';
import {createGroves} from './groves.js';
import {groundPalette} from './frost-bed.js';
import {loop,spur,halfGauge} from './mine-track.js';
import {paving} from './ice-paving.js';
import {bays} from './ground-bridge.js';
import {batThreshold} from './bat-veil.js';
import {crystalApron} from './crystal-court.js';
import {crystalPads} from './crystal-pads.js';
import {iceBatIds} from './bat-rules.js';
import {
  mapWidth,mapHeight,iceGates,batGatePosts,iceCrystal,rooms,temple,pillars,elevation,bankField,unprojectY,shrineSite,bridgeInfo,
  gardenStream,streamWidth,gardenBridges,beds
} from './layout.js';

const pitch=6;
const ink='#12263e',gold='#e3c182',blue='#8cf5ff';
const line=(g,p,c,w)=>outline(g,p,c,w,false);

// The overlay, click targets and exploration mask all live in plan coordinates.
// Scan from north to south to extrude just the exposed return of each bank.
function relief(g,w,h){
  const img=g.createImageData(w,h),data=img.data;
  const lip=new Int16Array(w).fill(-999);
  for(let v=0;v<h;v++){
    const y=(v+.5)*pitch;
    const zone=groundPalette(y);
    for(let u=0;u<w;u++){
      const x=(u+.5)*pitch;
      const i=(u+v*w)*4;
      const edge=bankField(x,y);
      const tone=field(x/224,y/132,724);
      let r,b,k;
      if(edge>=0){
        lip[u]=v;
        const grain=fieldNode(u,v,818);
        const grainSize=field(x/43,y/21,728);
        const cap=edge<9?53:edge<21+grainSize*23?18:0;
        const snow=Math.min(1,Math.max(0,(tone+zone.frost+grainSize*.38-.64)*3));
        const light=cap+tone*24+grain*9+16*grainSize-11+snow*(23+zone.powder*33);
        r=zone.red+light;k=zone.green+light;b=zone.blue+light;
      }else{
        const depth=(v-lip[u])*pitch;
        const ice=Math.max(0,1-depth/(217+tone*140));
        const fluting=ice>0?field(x/31,y/186,821):0;
        const light=13*tone+ice*(20+42*fluting);
        r=6+light*.61+ice*zone.ore*19;
        k=16+light+ice*zone.herb*17;b=34+light*1.38+ice*zone.ore*18;
      }
      data[i]=r;data[i+1]=k;data[i+2]=b;data[i+3]=255;
    }
  }
  g.putImageData(img,0,0);
}

function landing(g){
  const {x,y,rx,ry}=rooms.lake;
  const fill=g.createRadialGradient(x,y,34,x,y,rx);
  fill.addColorStop(0,'#1d5e85');fill.addColorStop(.73,'#34829d');fill.addColorStop(1,'#53adc3');
  ellipse(g,fill,x,y,rx,ry);
  for(const [r,c,w] of [[1,ink,39],[1,gold,12],[.96,'#b0ebfa',8],[.80,'#417199',14],[.45,'#96eeff9c',8],[.27,'#d6f5ff92',12]]){
    arc(g,x,y,rx*r,ry*r,0,TAU,c,w);
  }
  const rand=randomFrom(873);
  for(let i=0;i<42;i++){
    const a=i*TAU/42;
    const pts=Array.from({length:5},(_,j)=>{
      const t=1-.057*j,b=a+(rand()-.5)*.068;
      return [x+rx*t*Math.cos(b),y+ry*t*Math.sin(b)];
    });
    line(g,pts,'#a6f5ff6e',7);
  }
  for(const p of pillars){
    line(g,[[p.x,p.y],[(p.x+x)/2,p.y], [x,y]],'#89e8fd88',9);
    ellipse(g,ink,p.x,p.y,71,41);
    arc(g,p.x,p.y,67,37,0,TAU,gold,8);
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    const ray=(f,t)=>[x+rx*f*Math.cos(a+t),y+ry*f*Math.sin(a+t)];
    outline(g,[ray(.06,0),ray(.17,.21),ray(.31,0),ray(.17,-.21)],'#b9fefa',9);
  }
}

function route(g){
  g.lineJoin='round';
  const {ax,ay,bx,by,halfWidth}=bridgeInfo;
  // Undo the camera lift for the actual paving edges, including the flared
  // approach to the bridge. Keep all map clicks in the same plan as the fog.
  const plan=([x,y])=>[x,unprojectY(x,y)];
  const left=paving.map(p=>plan(p.left)),right=paving.map(p=>plan(p.right));
  const bed=[...left,...right.slice().reverse()];
  polygon(g,'#8298ad',bed);
  outline(g,bed,ink,9);
  line(g,paving.map(p=>[p.x,p.planY]),'#b2c4ce',58);
  for(let i=1;i<paving.length;i++){
    line(g,[left[i],right[i]],'#394c6566',4);
    if(i%7===0)diamond(g,paving[i].x,paving[i].planY,16,12,'#3b5f83');
  }
  const inlet=[[shrineSite.x,shrineSite.y],[shrineSite.x,rooms.garden.y-40]];
  line(g,inlet,ink,102);line(g,inlet,'#92aeb2',85);
  for(const [w,c] of [[streamWidth*2+22,'#1d3546'],[streamWidth*2,'#167994'],[streamWidth*1.36,'#46c3ca']]){
    line(g,gardenStream,c,w);
  }
  for(const {x,y,w,h} of gardenBridges){
    const bar=[[x-w/2,y],[x+w/2,y]];
    line(g,bar,ink,h+8);line(g,bar,gold,h-5);line(g,bar,'#829ab6',h-28);
    for(let j=1;j<9;j++){
      const u=x+w*(j/9-.5);
      line(g,[[u,y-h/2+12],[u,y+h/2-12]],'#223956ac',5);
    }
  }
  for(const {x,y,w,h} of beds){
    ellipse(g,'#17373f',x,y,w*.62,h*.7);
    ellipse(g,'#488478',x,y,w*.55,h*.57);
  }
  for(const track of [loop,spur]){
    const rail=n=>track.map(row=>row.plan(n));
    polygon(g,'#463b4c',[...rail(-30),...rail(30).reverse()]);
    for(let i=0;i<track.length;i+=5){
      line(g,[track[i].plan(-31),track[i].plan(31)],'#ac8667',8);
    }
    for(const n of [-halfGauge,halfGauge]){
      const head=rail(n);
      line(g,head,ink,15);line(g,head,'#c6d2dd',7);
    }
  }
  const span=[[ax,ay],[bx,by]];
  for(const [w,c] of [[halfWidth*2,ink],[halfWidth*2-18,gold],[halfWidth*2-42,'#7696b3'],[92,ink],[73,'#255a77']]){
    line(g,span,c,w);
  }
  const len=Math.hypot(bx-ax,by-ay);
  for(let i=0;i<=bays;i++){
    const x=ax+(bx-ax)*i/bays,y=ay+(by-ay)*i/bays;
    for(const s of [-1,1]){
      const u=x+s*(by-ay)*(halfWidth-12)/len;
      const v=y-s*(bx-ax)*(halfWidth-12)/len;
      ellipse(g,ink,u,v,25,23);
      diamond(g,u,v,18,19,i%4?gold:blue);
    }
    if(i%2)diamond(g,x,y,26,27,blue);
  }
}

export function createIceOverview(){
  const img=canvas(mapWidth/pitch,mapHeight/pitch),g=img.getContext('2d');
  relief(g,img.width,img.height);
  g.scale(1/pitch,1/pitch);
  route(g);
  entranceFloor(g,temple.x,temple.y);
  landing(g);
  crystalApron(g,iceCrystal.x,iceCrystal.y);
  batThreshold(g,iceGates.bats.x,iceGates.bats.y,true);
  // Reuse the actual silhouettes and positions. Give the overview its own
  // gate closures, so baking the unlocked posts cannot trigger a live opening.
  const env={time:0,reduced:true,progress:{crystal:true,bats:iceBatIds.length}};
  const objects=[...mineProps(),...createGroves(),...createIceHalls().objects].sort((a,b)=>a.y-b.y);
  for(const item of objects){
    g.save();
    g.translate(0,elevation(item.x,item.y));
    item.draw(g,env);
    g.restore();
  }
  return img;
}

export function iceMarkers(progress){
  const count=progress?.bats??0;
  const {required=1,mask=0}=progress?.ritual??{};
  const pads=crystalPads(required),free=pads.filter((p,i)=>!(mask&(1<<i)));
  const site=(r,extra)=>({kind:'site',name:r.name,x:r.x,y:r.y,target:{x:r.x,y:r.y},...extra});
  return [
    site(rooms.entrance,{left:false}),
    site(rooms.garden,{left:true}),
    site(rooms.mine,{left:false,siteName:progress?.crystal?'Đã khai mạch':
      !progress?.ritual?'Hạ hết quái để truyền lực':'Bệ truyền lực · '+(required-free.length)+'/'+required,
      ...(progress?.ritual&&free.length?{target:free[0]}:{})}),
    site(rooms.bats,{kind:'hunt',left:false,siteName:count>=iceBatIds.length?'Kết giới đã mở':`Phá ấn · ${count}/${iceBatIds.length}`}),
    site(rooms.camp,{left:true,siteName:progress?.camp?'Điểm hồi sinh':undefined}),
    site(rooms.bridge,{left:true}),
    site(rooms.lake,{kind:'elite',left:false,siteName:progress?.cleared?'Đã vượt ải':'Hàn Băng Huyền Thú'})
  ];
}

// The viewport provides a world-origin offset and a screen-pixels/world-unit
// ratio. Keep the shackle readable on both the circular and whole-map views.
export function drawIceOverlay(g,x,y,scale,whole,progress){
  const point=p=>[x+p.x*scale,y+p.y*scale];
  const lock=(gate,posts)=>{
    const [u,v]=point(gate),r=whole?6:7,length=216*scale;
    g.save();g.translate(u,v);
    const edge=posts?posts.map(p=>[(p.x-gate.x)*scale,(p.y-gate.y)*scale]):[[-length,0],[length,0]];
    line(g,edge,ink,5);line(g,edge,'#e7abff',2);
    arc(g,0,-r*.25,r*.6,r*.75,Math.PI,TAU,ink,4);
    arc(g,0,-r*.25,r*.6,r*.75,Math.PI,TAU,gold,2);
    g.fillStyle='#271b35';g.strokeStyle=gold;g.lineWidth=1.6;
    g.fillRect(-r,-r*.35,r*2,r*1.28);g.strokeRect(-r,-r*.35,r*2,r*1.28);
    diamond(g,0,r*.26,1.6,2.5,'#ffffcd');g.restore();
  };
  if(!progress?.crystal){
    lock(iceGates.mine);
    const {required=1,mask=0}=progress?.ritual??{};
    if(!whole&&progress?.ritual)for(const [i,p] of crystalPads(required).entries()){
      const [px,py]=point(p);
      diamond(g,px,py,5.5,5.5,ink);
      diamond(g,px,py,4,4,mask&(1<<i)?blue:'#ffdc8d');
    }
    const [u,v]=point(iceCrystal);
    wash(g,u,v,14,14,'#efadffb0');
    arc(g,u,v,8,8,0,TAU,'#f7cbff',1.5);
  }
  if(!(progress?.bats>=iceBatIds.length))lock(iceGates.bats,batGatePosts);
}
