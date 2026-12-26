import {canvas,ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';
import {line,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {mound} from './layout.js';

const {rx,height}=mound;
const top=x=>-height*Math.sqrt(Math.max(0,1-(x/rx)**2));

function moss(g,r,x,y,radius){
  for(let i=0;i<21;i++){
    const dx=(r()*2-1)*radius,dy=(r()-.5)*radius*.58;
    const tone=i%4===0?'#aba1bf':i%3?'#596962':'#384352';
    pixel(g,x+dx,y+dy,1+r()*3,1+r()*1.5,tone);
  }
}

// Back retaining course, broad bed for the offerings, then a lower riser.
// Adjacent wedge stones share joints. A vertical drop separates each tread.
function course(g,r,radius,rise,base,drop,n){
  const at=(i,d)=>[(radius-d)*Math.cos(i*Math.PI/n),base-(rise-d*.65)*Math.sin(i*Math.PI/n)];
  for(let i=0;i<n;i++){
    const a=at(i,0),b=at(i+1,0),c=at(i+1,11),d=at(i,11);
    const e=[c[0],c[1]+drop],f=[d[0],d[1]+drop];
    const m=[(c[0]+d[0])*.5,(c[1]+d[1])*.5];
    const worn=r()<.32;
    polygon(g,'#19182da6',[c,d,[f[0]+2,f[1]+4],[e[0]+2,e[1]+4]]);
    shape(g,[c,d,f,e],i>n*.57?'#484658':'#303044',.9);
    line(g,[e,f],'#171726',1.3);
    const edge=worn?[c,[m[0]-3,m[1]],[m[0],m[1]-2],[m[0]+2,m[1]],d]:[c,d];
    shape(g,[a,b,...edge],['#697082','#65657b','#787788','#596172'][Math.floor(r()*4)],.85);
    line(g,edge,'#a3a5b4',1.1);
    line(g,[[a[0]-1,a[1]],[d[0]-1,d[1]]],'#a8a3b080',.85);
    if(worn)line(g,[m,[m[0]-2,m[1]+3],[m[0]+2,m[1]+drop-1]],'#211f31',1);
    if(r()<.27)moss(g,r,...e,4+r()*4);
  }
}

function drawMound(g){
  const r=randomFrom(7083),ridge=[];
  for(let x=-rx;x<=rx;x+=4)ridge.push([x,top(x)-r()*5]);
  shape(g,[...ridge,[rx,22],[-rx,22]],tint(g,-62,-180,0,15,'#67616d','#494353','#292938'));
  for(let j=0;j<1800;j++){
    const x=(r()*2-1)*rx,y=top(x)+(20-top(x))*r();
    pixel(g,x,y,r()*4+1,r()+1,j%3?'#241b3055':'#dfc8bc44');
    if(j%22===0)moss(g,r,x*.95,y,4+r()*8);
  }
  course(g,r,rx-3,height-6,0,8,38);
  course(g,r,241,height-49,9,14,30);
  course(g,r,208,height-82,10,11,27);
  // Large fractured scree gives way to small loose chips at either toe.
  for(const s of [-1,1])for(let j=0;j<49;j++){
    const x=s*(158+r()*89),y=9-(254-Math.abs(x))*.58-r()*26+j*.27;
    const w=(4+r()*11)*(1-j*.012),h=w*(.4+r()*.67);
    const a=[x-w,y-h*.42],b=[x-w*.5,y-h],c=[x+w*.67,y-h*.78],d=[x+w,y-h*.3];
    const e=[x+w*.37,y+h*.31],f=[x-w*.8,y+h*.2],v=[x+w*.18,y-h*.4];
    shape(g,[a,b,c,d,e,f],'#343442',.9);
    polygon(g,'#55576b',[a,v,e,f]);polygon(g,'#77778a',[a,b,c,v]);
    line(g,[a,b,c],'#aaa8b5',.9);
    if(j%4===1)moss(g,r,...a,5);
  }
  wash(g,0,-21,233,95,'#9379df29');
}
let barrow;
export function paintMound(g){
  if(!barrow){
    barrow=typeof OffscreenCanvas==='function'?new OffscreenCanvas(566,256):canvas(566,256);
    const ctx=barrow.getContext('2d');ctx.translate(283,210);drawMound(ctx);
  }
  g.drawImage(barrow,mound.x-283,mound.y-210);
}
