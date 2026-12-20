import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {icefall,drawWaterfallFlow} from '../snow-glacier.js';
import {facet,shoulder} from '../snow-cliff-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash,outline,path} from '../tong-mon/inlay-art.js';
import {bank,centre,crest,lip,spring,west,east} from './spring.js';

const stone=['#152e30','#1c3737','#26403d','#304b44','#3f574d','#4b6455','#5c7561','#788a70'];
function moss(g,front,back,depth,room,rand){
  const shape=[...back,...front.slice().reverse()];
  const [x,y]=front[0],span=front.at(-1)[0]-x;
  const tint=rand()>.3?'#355f47':'#3c644c';
  polygon(g,tint,shape);
  g.save();path(g,shape);g.clip();
  for(let i=0;i<span*3;i++){
    const u=x+rand()*span,v=y+(rand()-.65)*32;
    ellipse(g,i%3?'#1e493e85':'#63805e9c',u,v,1+rand()*6,1+rand()*2);
  }
  g.restore();
  for(let i=1;i<front.length;i++){
    const [u,v]=front[i-1],[a,b]=front[i];
    for(let k=0;k<a-u;k+=1+rand()*2){
      const px=u+k,py=v+(b-v)*k/(a-u);
      ellipse(g,'#1837318c',px,py+2,3,2);
      ellipse(g,rand()<.6?tint:'#487250',px,py,2+rand()*3,1+rand()*2);
      if(rand()<.55)ellipse(g,'#82a4659c',px-1,py-1,1.7,1);
      if(rand()>.13)continue;
      const length=Math.min(room,8+rand()*29);
      for(let j=0;j<length;j+=2){
        const dx=Math.sin(j*.2)*1.8;
        ellipse(g,'#163b31b9',px+dx,py+j,2,2);
        ellipse(g,rand()<.5?'#4c7350':'#658756',px+dx-1,py+j,1.4,1.2);
      }
    }
  }
}
const cliff=smallSprite(1280,310,390,g=>{
  const rand=randomFrom(645);
  g.translate(-centre,-lip);
  // Construct the faces between successive samples of the upper and lower banks.
  const ribs=[];
  for(let x=west;x<=east;x+=10+rand()*16){
    const y=crest(x),z=bank(x);
    ribs.push([[x,y],[x+rand()*11-6,y+(z-y)*(.39+.12*rand())],[x+rand()*12-6,z]]);
  }
  ribs.push([[east,crest(east)],[east,crest(east)+2],[east,bank(east)]]);
  for(let i=1;i<ribs.length;i++){
    const a=ribs[i-1],b=ribs[i];
    polygon(g,stone[0],[a[0],b[0],b[2],a[2]]);
    for(let j=0;j<2;j++)facet(g,a[j],b[j],b[j+1],a[j+1],2+Math.floor(rand()*4),stone,rand,[.4,.77],false);
    const [u,v]=a[2];
    wash(g,u,v+2,37,13,'#082932be');
    wash(g,u,v-7,39,30,'#10373775');
    if(Math.abs(u-centre)<36)continue;
    for(let j=0;j<15;j++){
      const px=u+rand()*22,py=bank(px)+rand()*13;
      ellipse(g,'#14313a8c',px,py+1,4,1.9);
      ellipse(g,j%3?'#547276':'#849086',px,py,1+rand()*3,1.4);
    }
    moss(g,[a[0],b[0]],[[a[0][0],a[0][1]-7],[b[0][0],b[0][1]-9]],6,46,rand);
  }
  for(const side of [-1,1]){
    for(let rank=0;rank<3;rank++){
      for(let distance=rank===2?57:88;distance<(side<0?centre-west:east-centre)-24;distance+=32+rand()*26){
        const x=centre+side*distance,w=rank===2?12+rand()*19:23+rand()*24;
        const y=bank(x)-[43,24,4][rank],h=(y-crest(x))*(.84-rank*.34)*(.6+rand()*.54);
        if(h<6)continue;
        shoulder(g,{x,y,w,h,d:10,lean:rand()*12-6,cap:.74,tilt:rand()*12-6,rank},stone,rand,[],bank,moss);
      }
    }
  }
  // Cool the wet base with the lake colour and carry the canopy shade
  // over the upper shelves. Avoid a uniform hard line along the shore.
  for(let x=west;x<east;x+=14){
    wash(g,x,bank(x)-3,41,27,'#12484362');
    if(Math.abs(x-centre)>42)wash(g,x,crest(x)+7,46,41,'#29563c36');
  }
});
const flowScale=(bank(centre)+17-lip)/143;
const column=smallSprite(166,25,247,g=>{
  g.scale(1.48,flowScale);g.translate(-1125,0);
  icefall(g,randomFrom(3493264126),false);
});
export function drawFalls(g,t){
  wash(g,centre-16,bank(centre)+21,97,39,'#34867cce');
  const current=g.createLinearGradient(0,lip-42,0,lip);
  current.addColorStop(0,'#22695c00');
  current.addColorStop(.72,'#2a7166');
  current.addColorStop(1,'#68b19a');
  polygon(g,current,[[centre-29,lip-42],[centre+30,lip-42],[centre+25,lip+2],[centre-26,lip+2]]);
  column(g,centre,lip);
  wash(g,centre,lip,38,14,"#6febe8a9");
  for(let i=-21;i<22;i+=3){
    const y=lip+Math.sin(i*.4+t*4)*1.2;
    ellipse(g,"#a4dbc3a9",centre+i,y,3,1.8);
  }
  g.save();g.translate(centre,lip);g.scale(1.48,flowScale);g.translate(-1125,0);
  g.globalAlpha=.65;drawWaterfallFlow(g,t);g.restore();
}
export function drawGorge(g,b,t){
  if(b.x>east+60||b.x+b.width<west-60||b.y>2460||b.y+b.height<1760)return;
  cliff(g,centre,lip);
  // Surface highlights follow the same tangents as the upstream water mask.
  for(let i=1;i<spring.length;i++){
    const [x,y]=spring[i-1],[u,v]=spring[i];
    if(y<1808||y>lip)continue;
    for(let j=0;j<3;j++){
      const f=(t*3.2+j*.379)%1,lane=Math.sin(j*13.4+i)*20;
      const px=x+(u-x)*f+lane,py=y+(v-y)*f;
      outline(g,[[px,py],[px+(u-x)*.47,py+(v-y)*.47]],'#a2f3d861',1.2,false);
    }
  }
}
