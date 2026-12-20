import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {beveled,diamond,outline,wash} from '../tong-mon/inlay-art.js';

// The last coordinate is the contact row relative to the crop, measured
// at the roots, plinth or threshold rather than the transparent frame edge.
export const frames={
  gate:[14,0,420,387,382],ruin:[421,30,843,387,342],idol:[864,0,1230,387,382],
  jail:[6,406,434,779,363],forge:[443,399,822,792,388],lion:[876,398,1217,783,376],
  spire:[72,795,359,1228,422],gem:[427,814,806,1228,395],tree:[811,798,1249,1230,412]
};

export function supports(kind,w){
  if(kind==='gate')return [-1,1].map(s=>[s*w*.28,w*.166]);
  if(kind==='forge')return [[-.266*w,.079*w],[0,.075*w],[.251*w,.079*w]];
  const half={tree:.34,gem:.42,needle:.42,spire:.46,ruin:.48,lion:.48,jail:.49,idol:.48};
  return [[0,kind==='sign'?4:kind==='brazier'?14:w*half[kind]]];
}

// A low stone course with a recessed joint. The threshold overlaps the
// top slab and the bottom tread dies into the pavement at world y=0.
function course(g,x,y,r,depth,rise,rand){
  const frame=(extra,dy)=>beveled(x,y-depth+dy,r+extra,depth+extra,Math.min(6,depth));
  for(const [spread,color] of [[5,'#100c2030'],[3,'#110e1977'],[1,'#0e0918aa']])
    polygon(g,color,frame(spread,rise));
  polygon(g,'#1b1522',frame(0,rise));
  const n=Math.max(1,Math.round((2*r-10)/27)),step=(2*r-10)/n;
  for(let i=0;i<n;i++){
    const a=x-r+5+i*step;
    g.fillStyle=rand()<.5?'#433440':'#382e3c';g.fillRect(a,y,step-1,rise-1);
    g.fillStyle='#846052';g.fillRect(a,y+1,step-1,1);
    for(let j=0;j<4;j++){
      g.fillStyle='#221c2a99';g.fillRect(a+rand()*(step-3),y+2+rand()*(rise-3),2,1);
    }
  }
  const top=frame(0,0);
  polygon(g,'#62505a',top);outline(g,top,'#231b2a',1.3);
  outline(g,top.slice(3,7),'#bd8761',1,false);
}

function base(g,kind,w,rand){
  const hall=kind==='jail'||kind==='ruin';
  if(hall||kind==='idol'||kind==='forge'){
    const r=w*(kind==='forge'?.42:.505);
    course(g,0,-9,r+5,22,9,rand);
    course(g,0,-16,r,18,6,rand);
    if(hall){
      for(let j=0;j<3;j++){
        const half=w*.18+j*5,y=-12+j*9;
        course(g,0,y,half,4,5,rand);
        for(const s of [-1,1])diamond(g,s*(half-6),y-3,3,2,'#d49a54');
      }
    }
    return -21;
  }
  if(['gate','lion','spire','brazier'].includes(kind)){
    for(const [x,r] of supports(kind,w))course(g,x,-5,r+2,8,5,rand);
    return -7;
  }
  return 0;
}

function debris(g,w,rand,leaves){
  for(let i=0;i<48;i++){
    const a=rand()*Math.PI*2,dist=.36+rand()*.29;
    const x=Math.round(Math.cos(a)*w*dist),y=Math.round(Math.sin(a)*w*dist*.24);
    const r=1+rand()*Math.min(5,w*.036);
    if(leaves&&i%3){
      polygon(g,i%2?'#9a3423':'#682027',[[x-r,y],[x,y-2],[x+r,y-2],[x+1,y+1]]);
    }else{
      ellipse(g,'#130e1b99',x+1,y+1,r+1,r*.59);
      polygon(g,'#362939',[[x-r,y],[x-r*.5,y-r],[x+r*.5,y-r*.7],[x+r,y+1],[x,y+2]]);
      g.fillStyle='#926453';g.fillRect(x-r*.5,y-r,r,1);
    }
  }
}

// Cache a ground-only layer per shape. The projected silhouette, close
// contact and the upright artwork all use one local coordinate system.
export function makeFooting(p,atlas){
  const {kind,size:w,variant,flip}=p;
  const r=Math.ceil(w*.95+32),h=Math.ceil(w*.4+42);
  const density=w>220?2:1;
  const image=canvas(2*r*density,2*h*density),g=image.getContext('2d');
  const rand=randomFrom(1717+variant);
  g.scale(density,density);g.translate(r,h);
  const frame=frames[kind];
  if(frame){
    const [a,b,c,d,row]=frame,k=w/(c-a);
    g.save();g.transform(.83,0,-.28,-.13,0,-3);
    if(flip)g.scale(-1,1);
    g.drawImage(atlas,a,b,c-a,d-b,-w/2,-row*k,w,(d-b)*k);
    g.restore();
    g.globalCompositeOperation='source-in';
    g.fillStyle='#110c1c57';g.fillRect(-r,-h,r*2,h*2);
    g.globalCompositeOperation='source-over';
  }
  const natural=['tree','gem','needle','ruin'].includes(kind);
  if(natural){
    wash(g,0,0,w*.67,w*.13,'#1e1118d9');
    debris(g,w,rand,kind==='tree');
  }
  const lift=base(g,kind,w,rand);
  for(const [x,rx] of supports(kind,w)){
    const y=lift+(kind==='forge'&&x===0?-w*18/379:0);
    const ry=Math.min(natural?8:12,Math.max(3,rx*.23));
    wash(g,x+2,y,rx*1.35,ry*1.48,'#0b0916dc');
    ellipse(g,'#130e1c87',x,y,rx,ry*.62);
    if(!natural&&kind!=='jail'){
      g.fillStyle='#100c19c2';g.fillRect(x-rx,y-3,rx*2,4);
    }
  }
  return {image,lift,r,h};
}
