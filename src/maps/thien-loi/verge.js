import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {courts,LAND,sites} from './layout.js';
import {cutFor,run,tangentAt} from './elevation.js';

// Root, shaded leaf, upper face, silvered tip and flower.
const jade=['#132935','#28534f','#448576','#86be9f','#fff0bf'];
const sage=['#1f2f38','#405d59','#71886f','#adc196','#f4d492'];
const frost=['#1a263f','#324964','#5f8098','#94c6d0','#b9f1ff'];
const iris=['#252440','#4e436a','#88649b','#c393c9','#ffd2fb'];
const reed=['#122b42','#275663','#49848b','#84bfb6','#d6c6ff'];
const coverKinds=new Set(['pine','maple','peak','gem','dead']);
// Match the dominant canopy, with a second species on exposed soil.
const gardens=[
  [jade,frost,.95],[sage,frost,.83],[jade,sage,1.18],[iris,jade,1.04],
  [frost,iris,.66],[reed,iris,1.2],[frost,jade,.78],[jade,reed,1.08],
  [iris,reed,1.05],[sage,jade,.91],[iris,frost,.82]
];
function habitat(x,y){
  let best=Infinity,site=0;
  for(let i=0;i<sites.length;i++){
    const [,u,v,w,h]=sites[i];
    const d=((x-u)/w)**2+((y-v)/h)**2;
    if(d<best){site=i;best=d;}
  }
  return gardens[site];
}

function shale(g,x,y,r,rand,quartz){
  const h=r*(.29+rand()*.19),pitch=(rand()-.5)*h;
  ellipse(g,'#10162784',x+1,y+1,r*1.25,h*.82);
  const a=[x-r,y-pitch],b=[x-r*.53,y+h*.36],c=[x+r*.49,y+h*.39],d=[x+r,y+pitch];
  const back=[x-r*rand()*.53,y-h];
  polygon(g,'#151e36',[a,back,d,[x+r*.56,y+2],[x-r*.55,y+2]]);
  polygon(g,quartz?'#665983':'#535e73',[a,back,[x+r*.61,y-h*.78],d,c,b]);
  polygon(g,quartz?'#8e80b4':'#79869a',[a,back,[x+r*.61,y-h*.78],b]);
  pixel(g,x-.5*r,y-h,r*.68,1,quartz?'#b6acdd':'#a1b2bcad');
  if(quartz&&rand()<.23){
    pixel(g,x-2,y-h,5,1,'#a3caff');
    pixel(g,x,y-h-1,1,3,'#e1f9ff');
  }
}

function herb(g,x,y,r,rand,c,bloom){
  const {dx,dy}=tangentAt(x,y);
  g.save();
  g.translate(x,y);
  // Undo only the local slope on the upright parts of the plant.
  ellipse(g,'#10192b80',1,1,r*.78,r*.22);
  g.transform(1,-dx/dy,0,1/dy,0,0);
  const low=rand()<.39,lean=rand()*.68-.15;
  const count=3+Math.floor(rand()*4);
  for(let j=0;j<count;j++){
    const f=(j/(count-1)-.5)*1.75;
    const u=(f+lean*.45)*r,v=-r*(.58+rand()*.48)*(low?.5:1-.42*Math.abs(f));
    const w=low?r*.18:.5+r*.061;
    const mid=[u*.43-w,v*.73],base=[f*2,1],tip=[u,v];
    polygon(g,c[0],[base,mid,tip,[u*.56+w,v*.38],[f*2+2,1]]);
    polygon(g,c[j%2?1:2],[base,mid,tip,[u*.53+w,v*.56]]);
    polygon(g,c[j%2?2:3],[[f,-1],mid,tip]);
    if(low&&j%2)pixel(g,u,v,2,1,c[3]);
  }
  if(bloom){
    const h=Math.round(-r*.94),u=Math.round(r*lean*.56);
    polygon(g,c[2],[[0,0],[u-1,h],[u+1,h]]);
    pixel(g,u-2,h,5,2,c[1]);
    pixel(g,u-2,h-1,4,2,c[3]);
    pixel(g,u-1,h-2,2,4,c[4]);
    pixel(g,u,h,1,1,'#ffdb91');
  }
  g.restore();
}

function scatter(g,x,y,rand,c,kind){
  const petals=kind==='maple';
  for(let i=0;i<(petals?7:4);i++){
    const u=x+Math.round(rand()*12)-6,v=y+Math.round(rand()*5)-2;
    const w=rand()>.6?3:2;
    pixel(g,u+1,v+1,w,1,'#11172c8c');
    pixel(g,u,v,w,1,petals?'#bd87bd':kind==='dead'?'#95847a':c[2]);
    if(petals||rand()<.22)pixel(g,u+1,v-1,2,1,petals?'#f0b6d8':c[3]);
  }
}

// Generate the same drift of low plants and fragments on both sides of
// a tile edge. Only the final centre of each sprig is subject to culling.
export function drawVerge(g,left,top,size,{at,bank,props},distance){
  const right=left+size,bottom=top+size;
  const nearby=props.filter(p=>coverKinds.has(p.kind)&&p.x+p.w+45>left&&p.x-p.w-45<right&&
    p.y+p.w+45>top&&p.y-p.w-45<bottom);
  function clear(x,y,r){
    if(x<left-20||x>right+20||y<top-20||y>bottom+20)return false;
    if(bank(x,y)<r+8||at(x,y)!==LAND||distance(x,y)<=71+r)return false;
    for(const [u,v,w,h] of courts){
      const a=Math.abs(x-u)-w,b=Math.abs(y-v)-h;
      if(Math.max(a,b,(a+b+cutFor(h))*Math.SQRT1_2)<run+r+5)return false;
    }
    // The map's 8px cells can leave diagonal notches between axial samples.
    return at(x-r,y)===LAND&&at(x+r,y)===LAND&&at(x,y-r)===LAND&&at(x,y+r)===LAND&&
      at(x-r,y-r)===LAND&&at(x+r,y-r)===LAND&&at(x-r,y+r)===LAND&&at(x+r,y+r)===LAND;
  }
  for(let j=Math.floor((top-44)/26);j*26<bottom+44;j++){
    for(let i=Math.floor((left-52)/39);i*39<right+52;i++){
      const rand=randomFrom(fieldNode(i,j,372)*4294967296);
      const x=i*39+Math.floor(rand()*39),y=j*26+Math.floor(rand()*26);
      if(at(x,y)!==LAND)continue;
      const [main,other,density]=habitat(x,y);
      let kind,nearest=.76;
      for(const p of nearby){
        const d=((p.x-x)/p.w)**2+((p.y-y)/(p.w*.56))**2;
        if(d<nearest){nearest=d;kind=p.kind;}
      }
      const quartz=kind==='peak'||kind==='gem';
      const cover=field((x+y*.38)/99,y/54,738)*.64+field(x/38,y/21,739)*.36;
      const vigor=density*cover+(kind?.14:0);
      if(vigor<.12+rand()*.54)continue;
      const c=rand()<cover+.12?main:other;
      const rocky=rand()<(quartz?.82:kind==='dead'?.62:.25);
      const flowers=!rocky&&rand()<(kind==='pine'?.32:.14);
      const count=2+Math.floor(rand()*4*vigor);
      const tilt=(rand()-.5)*.72;
      for(let k=0;k<count;k++){
        const offset=k?rand()*48-24:0;
        const u=Math.round(x+offset),v=Math.round(y+offset*tilt+rand()*15-7);
        const r=Math.min(13,Math.round(4+rand()**2*(k?6:10)));
        const seed=Math.floor(rand()*4294967296);
        if(!clear(u,v,Math.max(10,r+3)))continue;
        // Keep the group sequence independent of the neighbouring tile's clip.
        const detail=randomFrom(seed);
        if(k===count-1)scatter(g,u,v,detail,c,kind);
        else if(rocky)shale(g,u,v,r*.78,detail,quartz);
        else herb(g,u,v,r,detail,c,flowers&&k===0);
      }
    }
  }
}
