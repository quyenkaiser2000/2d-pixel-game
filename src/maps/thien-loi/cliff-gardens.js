import {clamp,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';

// Match the same outcrop across columns, even where two islands overlap.
function bankAt(columns,x,lip){
  let nearest,distance=32;
  for(const bank of columns[x]??[]){
    const d=Math.abs(bank.lip-lip);
    if(d<distance){nearest=bank;distance=d;}
  }
  return nearest?.clear?nearest:undefined;
}
const supported=(bank,y)=>bank&&y>=bank.lip-9&&y<bank.base&&y<bank.lip+bank.reach-12;

export function dressCliff(data,left,top,size,columns){
  const right=left+size,bottom=top+size,roots=[],quartz=[];
  function dot(x,y,r,g,b,weight=1){
    if(x<left||x>=right||y<top||y>=bottom)return;
    const i=((y-top)*size+x-left)*4;
    // Never extend the silhouette or brighten the part lost in mist.
    weight*=data[i+3]/255;
    data[i]+=(r-data[i])*weight;
    data[i+1]+=(g-data[i+1])*weight;
    data[i+2]+=(b-data[i+2])*weight;
  }

  // Staggered anchors in world space. Both tiles regenerate a shared
  // shelf and its trailing plants from the same seed before clipping.
  for(let n=Math.floor((left-64)/36);n*36<right+64;n++){
    const x=n*36+Math.floor(fieldNode(n,0,515)*32);
    for(const bank of columns[x]??[]){
      const {lip,wet,clear,base}=bank;
      if(!clear||lip<top-170||lip>bottom+45||base-lip<14)continue;
      const rand=randomFrom(x*67139+lip*293),lower=rand()<.41;
      if(rand()<.17)continue;
      const a=bankAt(columns,x-8,lip),b=bankAt(columns,x+8,lip);
      if(!a||!b||Math.abs(a.lip-b.lip)>27)continue;
      const dip=lower?rand()*.29-.24:(b.lip-a.lip)/23;
      const level=lip+(lower?18+rand()*59:rand()*5);
      const width=10+Math.floor(rand()*(lower?21:13)),count=1+Math.floor(rand()*2.6);
      for(let j=0;j<count;j++){
        const cx=x+(j===0?0:j===1?-width:width);
        const radius=j?Math.floor(width*(.32+rand()*.41)):width;
        const rise=8+rand()*18,depth=3+rand()*5;
        const y=level+(j?rand()*13-4:0),tint=rand()*18-6-(lower?9:0);
        for(let u=cx-radius;u<=cx+radius;u++){
          const wall=bankAt(columns,u,lip);
          if(!wall)continue;
          const t=(u-cx)/radius,corner=Math.max(0,Math.abs(t)*2-1);
          const split=field(u/6,y/4,423),grain=fieldNode(u,lip,556);
          const nose=Math.round(y+dip*(u-x)+split*4+grain-4*corner);
          const rear=Math.max(wall.lip-9,Math.floor(nose-depth*(1-.69*corner)));
          const foot=Math.min(wall.base,Math.floor(nose+rise*(1-.77*corner)));
          if(nose<=rear||nose<wall.lip-2||foot<=nose||!supported(wall,foot-1))continue;
          const plane=t<-.7?20:t<-.55?9:t<.27?0:t<.67?-11:-24;
          const lichen=clamp((wall.wet+.59*split+.17*grain-.83)*4,0,1);
          for(let v=Math.max(top,rear);v<Math.min(bottom,foot);v++){
            const h=v-nose,chip=fieldNode(u,v,433);
            const cap=h===-1?46:v===rear?-8:h<0?17:h===0?-32:h<3?-19:-6;
            const value=tint+cap+plane*(h<0?.4:1)+chip*14+split*12;
            const moss=lichen*(h<1?1:Math.max(0,1-h/5));
            const weight=h<1?.91:.85*(foot-v)/(foot-nose);
            dot(u,v,52+value-23*moss,64+value+31*moss,94+value+7*moss,weight);
          }
          if(u!==cx)continue;
          if(!j&&lower&&nose-wall.lip>28&&field(cx/145,lip/110,411)>.57)
            quartz.push({x:cx,y:nose-1,lip:wall.lip,radius,dip});
          else if(wall.wet>.34&&rand()<wall.wet+.19)
            roots.push({x:cx,y:nose-1,lip:wall.lip,wet:wall.wet});
        }
      }
    }
  }

  // Small crystal fans emerge from the exposed bed, below the walkable rim.
  for(const {x,y,lip,radius,dip} of quartz){
    const rand=randomFrom(x*4291+y*137),scale=7+rand()*10;
    const cold=rand()<.43;
    const baseAt=u=>y+Math.round((u-x)*dip+field(u/3,y,684)*2)-1;
    for(let dx=-radius;dx<=radius;dx++){
      const u=x+dx,v=baseAt(u),wall=bankAt(columns,u,lip);
      const t=dx/radius,root=1-t*t;
      for(let h=-2;h<root*14;h++){
        if(!supported(wall,v+h))continue;
        const chip=field(u/5,v+h*.13,686),shadow=h<0?31:h<2?-20:0;
        const value=shadow+chip*38-t*15;
        dot(u,v+h,31+value,37+value,62+value,root*(.8-h*.045));
      }
    }
    for(const side of [-1,1,0]){
      const height=Math.round(scale*(side?.45+rand()*.36:1));
      const base=x+Math.round(side*radius*.22),tilt=side*.51+rand()*.34-.16;
      const width=height*.18+.5;
      for(let h=0;h<=height;h++){
        const u=Math.round(base+h*tilt),v=baseAt(base)-h;
        const r=Math.round(width*Math.min(1,(1-h/height)*3));
        for(let p=-r;p<=r;p++){
          if(v>baseAt(u+p)||!supported(bankAt(columns,u+p,lip),v))continue;
          const cap=h>height*.69;
          const light=(cap&&p<=0?139:p===-r?82:p<=0?30:p===r?-28:0)-52*(1-h/height);
          dot(u+p,v,(cold?53:103)+light,(cold?112:90)+light,179+light,.93);
        }
      }
    }
  }

  // A fan of silver-tipped leaves takes root on the flat upper plane.
  // Stems hang under gravity and narrow towards the last pair of leaves.
  for(const {x,y,lip,wet} of roots){
    const rand=randomFrom(x*74333+y*709),bloom=wet>.58&&rand()<.44;
    function leaf(u,v,r,g,b,weight){
      if(supported(bankAt(columns,u,lip),v))dot(u,v,r,g,b,weight);
    }
    for(let i=-3;i<=3;i++){
      const height=3+Math.floor(rand()*6-Math.abs(i)*.5);
      for(let h=0;h<height;h++){
        const u=x+Math.round(i*h*.46),v=y-h;
        leaf(u+1,v+1,18,32,58,.8);
        leaf(u,v,33+h*9,84+h*12,94+h*11);
        if(h===height-1)leaf(u,v,153,218,221,.81);
      }
    }
    const strands=1+Math.floor(rand()*4);
    for(let i=0;i<strands;i++){
      const length=Math.round((i?9:24)+rand()*wet*34);
      const phase=rand()*6,lean=rand()*.27-.135,flower=bloom&&rand()<.72;
      let u=x+Math.floor(rand()*10)-5,side=1;
      for(let h=0;h<length;h++){
        const px=Math.round(u),v=y+h,t=h/length;
        if(!supported(bankAt(columns,px,lip),v))break;
        leaf(px+1,v+1,12,24,50,.76);
        leaf(px,v,65,114,124,1-t*.48);
        if(rand()<.57){
          side*=-1;
          const bud=flower&&t>.34;
          const width=Math.ceil((1-.73*t)*(2+rand()*3)),sun=rand()*34;
          for(let k=1;k<=width;k++){
            const p=px+side*k,q=v+Math.floor(k*.56);
            leaf(p,q+1,17,25,58,.8);
            leaf(p,q,bud?116:35,bud?78:94,bud?167:111);
            leaf(p,q-1,(bud?177:60)+sun,(bud?124:127)+sun,(bud?218:137)+sun);
          }
          if(bud&&rand()<.45)leaf(px+side,v,253,208,255);
        }
        u+=lean+Math.cos(phase+h*.23)*.48;
      }
    }
  }
}
