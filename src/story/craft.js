// Static reliefs are painted into the court's own canvas once, below combat telegraphs.
import {ellipse} from '../engine/pixels.js';
import {arc,diamond,outline,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {bronze,course,gold,ink,line,pearl,roof,sample,schist,shape,tint} from '../maps/dong-bang-mach/halls-stone.js';
import {jewel,scroll} from '../maps/tong-mon/seal-stone-art.js';

export function at(g,x,y,scale,paint){
  g.save();g.translate(x,y);g.scale(scale,scale);paint();g.restore();
}
export function chain(g,x,y,u,v,sag){
  const n=Math.ceil(Math.hypot(u-x,v-y)/8);
  for(let i=0;i<=n;i++){
    const t=i/n;
    at(g,x+(u-x)*t,y+(v-y)*t+4*sag*t*(1-t),1,()=>{
      g.rotate(Math.atan2(v-y+4*sag*(1-2*t),u-x));
      for(const [w,c] of [[4,ink],[1.6,i%2?'#897155':'#e6bf82']])arc(g,0,0,5,i%2?1:3,0,TAU,c,w);
    });
  }
}
export function lantern(g,x,y,c){
  at(g,x,y,1,()=>{
    line(g,[[0,-39],[0,11]],ink,3);
    for(let i=-2;i<=2;i++)line(g,[[i,6],[i*1.7,16-Math.abs(i)]],i%2?'#af492e':gold,1.2);
    ellipse(g,ink,0,-10,11,16);
    for(let i=0;i<3;i++)ellipse(g,[c,'#ffbc54',pearl][i],-i,-11,10-i*3,15-i);
    for(const h of [-26,-21,-1,4])line(g,[[-7,h],[7,h]],'#62342f',2);
    wash(g,0,-10,45,57,c+'75');
  });
}
export function shrine(g,w,h,color){
  for(const s of [-1,1])at(g,s*w*.66,0,1,()=>{
    course(g,18,0,9,schist);
    course(g,11,9,h,schist);
    for(const b of [9,15,h-12,h-5])course(g,14,b,b+3,bronze);
    jewel(g,0,-h*.5,5,11,color);
    scroll(g,-3,-h+24,.48);
  });
  line(g,[[-w*.84,-h+6],[w*.84,-h+6]],ink,14);
  for(const i of [0,7,11])line(g,[[-w*.84,-h+i],[w*.84,-h+i]],gold,1.4);
  for(const s of [-1,1])lantern(g,s*w*.85,-h+37,color);
  roof(g,-h,w,w*.31,.55);
}

// Pierced bronze rail with mortises, top edge and a recessed wave pattern.
export function rail(g,x,y,length){
  at(g,x,y,1,()=>{
    for(const b of [-3,-23]){
      g.fillStyle=ink;g.fillRect(0,b-5,length,8);
      g.fillStyle='#91613e';g.fillRect(0,b-4,length,5);
      g.fillStyle=gold;g.fillRect(0,b-4,length,1.6);
    }
    const n=Math.round(length/38);
    for(let i=0;i<n;i++){
      const u=(i+.5)*length/n;
      diamond(g,u,-13,length/n*.52,10,ink);
      diamond(g,u,-13,length/n*.41,8,gold);
      diamond(g,u,-13,length/n*.32,6,ink);
      jewel(g,u,-13,3,4,'#8bdbda');
    }
  });
}
export function medallion(g,x,y,r,ratio,count,color,pattern){
  at(g,x,y,1,()=>{
    g.scale(1,ratio);
    ellipse(g,'#0b1a2ec9',0,0,r,r);
    for(const [k,w,c] of [[1,8,ink],[1,2,gold],[.97,1,pearl],[.83,3,ink],[.82,1,color],[.44,2,gold],[.4,1,color]])
      arc(g,0,0,k*r,k*r,0,TAU,c,w);
    for(let i=0;i<count;i++){
      g.rotate(TAU/count);
      const a=Math.PI/count;
      const polar=(k,t)=>[r*k*Math.cos(a*t),r*k*Math.sin(a*t)];
      const tip=pattern==='wave'?1.8:0;
      const panel=[polar(.44,0),polar(.61,-.64),polar(.79,tip),polar(.61,.64)];
      shape(g,panel,tint(g,r*.44,0,r*.79,0,ink,'#335365',color));
      outline(g,panel,gold,1);
      line(g,[polar(.46,0),polar(.69,tip*.65)],pearl,1.4);
      jewel(g,r*.898,0,r*.052,Math.min(12,r*.17),color);
      for(const j of [-.74,.74])line(g,[polar(.86,j),polar(.94,j)],gold,1.4);
    }
    if(pattern==='moon'){
      ellipse(g,color,0,0,.32*r,.32*r);
      ellipse(g,ink,.09*r,-.06*r,.29*r,.29*r);
    }else if(pattern==='ice'){
      for(let i=0;i<6;i++){
        g.rotate(TAU/6);
        line(g,[[0,0],[r*.38,0]],color,3);
        line(g,[[r*.28,-13],[r*.18,0],[r*.28,13]],color,2);
      }
    }else if(pattern==='sword'){
      g.rotate(-.56);
      diamond(g,0,-r*.06,8,r*.37,color);
      line(g,[[-21,r*.2],[21,r*.2]],gold,6);
      line(g,[[0,r*.2],[0,r*.39]],gold,6);
    }else{
      for(let i=0;i<3;i++){
        g.rotate(TAU/3);
        const curl=sample(44,t=>[r*(.18+.21*(1-t)*Math.cos(t*6)),r*.21*(1-t)*Math.sin(t*6)]);
        line(g,curl,color,3);
      }
    }
  });
}
