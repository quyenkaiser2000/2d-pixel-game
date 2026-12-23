import {ellipse,polygon,randomFrom,pixel} from '../../engine/pixels.js';
import {wash,outline,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {dripLedge,paintBoulder} from './frost-boulder.js';
import {crystalCluster,illuminate,veinLight} from './frost-prisms.js';
import {fieldNode} from '../tong-mon/terrain-field.js';
import {graphics} from '../../engine/graphics.js';
import {beds,projectY,scenery,bankField,spawn} from './layout.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const choose=(rng,array)=>array[Math.floor(rng()*array.length)];
const cache=new Map();

// Each whorl grows from a knot. Distant fans sit above the wood and their
// shorter, nearer companions overlap it in the direction of the camera.
function pine(g,rng){
  const bend=rng()*38-19,bow=(rng()-.5)*23,spread=.74+rng()*.24;
  const cold=rng(),wind=rng()*2-1;
  const xAt=y=>bend*(y/186)**1.7+Math.sin(y*.021)*bow;
  const bark=(p,w)=>{
    line(g,p,'#101c2f',w+2.5);line(g,p,'#5a4948',w);
    line(g,p.map(([x,y])=>[x-w*.2,y-w*.24]),'#937767',Math.max(.8,w*.28));
  };
  const moss=choose(rng,['#34676a','#355c73','#3a7071','#33586d']);
  const lit=choose(rng,['#85a9b0','#629aab','#6cafa6']);
  for(let j=0;j<8;j++){
    const a=j*2.4,s=17+rng()*14;
    const x=Math.cos(a)*s,y=Math.sin(a)*s*.36;
    bark([[0,-24],[x*.33,-6],[x*.6,y-1],[x,y]],4-rng()*2);
    for(let k=0;k<9;k++){
      const reach=.37+rng()*.66;
      const u=x*reach+rng()*11-6,v=y*reach+rng()*4;
      ellipse(g,k%2?'#9fbccc':'#728da6',u,v,1+rng()*5,1+rng()*1.5);
      pixel(g,u-1,v-2,1+rng()*4,1+rng()*2,'#e2f5ffbc');
    }
  }
  const knots=Array.from({length:16},(_,j)=>[xAt(j*13),-j*13]);
  polygon(g,'#162231',[...knots.map(([x,y],j)=>[x-9+.51*j,y]),...knots.map(([x,y],j)=>[x+9-.51*j,y]).reverse()]);
  for(let k=0;k<7;k++){
    const ribs=knots.map(([x,y],j)=>[x+(k*2.15-7)*(1-j/16)+rng()*1.7,y]);
    line(g,ribs,['#644f52','#a4897e','#675454','#584447','#393340','#5f5351','#252636'][k],1.9);
  }
  const tuft=(x,y,w,snow,near)=>{
    const slope=rng()*.57-.285;
    const height=w*(.51+rng()*.45);
    const at=u=>[x+w*u,y+w*u*slope+height*.36*u*u];
    const color=near?moss:'#24475a';
    // Tapered sprays hang beneath the drift. Individual drooping tips
    // break up the silhouette even where two snow caps touch.
    for(let k=-9;k<=9;k++){
      const f=(k+(rng()-.5)*.88)/9;
      const [u,v]=at(f);
      const top=[x+f*w*.36,y-height*.58];
      const tip=[u+f*w*.16,v+height*(.31+.79*rng())];
      polygon(g,k%2?'#102838':'#19384a',[top,[u-3.2,v],tip,[u+3.2,v]]);
      line(g,[top,[u,v],tip],k%3?color:'#29545c',1.4);
      if(k%2)line(g,[[u,v],[u+f*3,tip[1]-1]],'#8bc4c585',.9);
    }
    if(!snow){
      for(let k=0;k<16;k++){
        const f=rng()*1.85-.925,[u,v]=at(f);
        line(g,[[x,y-4],[u,v+rng()*3]],k%3?color:lit,1.45);
      }
      return;
    }
    const crust=[],back=[];
    for(let k=-6;k<=6;k++){
      const f=k/6,[u,v]=at(f),d=(1-f*f)*height;
      crust.push([u,v+2*rng()-d*.06]);
      back.unshift([u,v-d*(.39+rng()*.41)-rng()*1.1]);
    }
    const cap=crust.concat(back);
    polygon(g,'#395a73',cap.map(([u,v])=>[u+.4,v+3.3]));
    polygon(g,near?'#92b8ca':'#7c9faf',cap.map(([u,v])=>[u,v+1.7]));
    polygon(g,near?'#d3e8f1':'#b7d4e1',cap);
    line(g,back.slice(2,12),near?'#f8ffff':'#d7f0ff',1.3);
    for(let k=0;k<12;k++){
      const [u,v]=crust[k];
      pixel(g,u,v-rng()*3.7,1+rng()*5,1,k%3?'#ffffff88':'#8ab4cb8a');
      if(rng()<.08)line(g,[[u,v],[u+.5,v+2+rng()*6]],'#bfe6ffbe',1.1);
    }
  };
  for(let i=0;i<10;i++){
    const y=46+i*15+rng()*7,x=xAt(y),radius=(72-4.9*i)*spread;
    for(const side of [-1,1]){
      if(i<6&&rng()<.11)continue;
      const dx=side*radius*(.78+.3*rng()+side*.12*wind);
      const rise=rng()*19-8,depth=rng()*7;
      const branch=f=>[x+f*dx,-y+(rise-depth)*f+Math.sin(f*Math.PI)*8];
      bark([branch(0),branch(.3),branch(.67),branch(1)],Math.max(1.2,4-i*.26));
      const forks=4+Math.floor((10-i)*.38);
      for(let j=0;j<forks;j++){
        const f=1-j/forks,[u,v]=branch(f),w=11+rng()*7-i*.34;
        tuft(u-3*side,v-4-rng()*5,w*.94,rng()<.45+cold*.27,false);
        tuft(u,v+3+rng()*5,w,rng()<.52+cold*.33,true);
      }
    }
    for(let k=0;k<3;k++)tuft(x+(rng()-.5)*radius*.8,-y+7+rng()*10,14-i*.24,rng()>.23,true);
  }
  for(let k=0;k<5;k++)tuft(xAt(190),-187-k*5,17-k*2.9,true,true);
}

function bloom(g,rng,wild){
  const petal=wild?'#bea3f3':'#75ecd2',heart=wild?'#fff0c3':'#fffac9';
  const blade=(x,y,u,v,w,front)=>{
    const mid=[(x+u)*.5,(y+v)*.5-4];
    const edge=[mid[0]+w,mid[1]-2];
    polygon(g,front?'#207679':'#155263',[[x,y],edge,[u,v],[mid[0]-w,mid[1]+1]]);
    polygon(g,front?'#62b798':'#459394',[[x,y],edge,[u,v],mid]);
    line(g,[[x,y],mid,[u,v]],front?'#a6db9f':'#67beb5',.85);
  };
  for(let i=0;i<12;i++)blade(0,1,rng()*38-19,-11-rng()*13,2.7,false);
  for(let j=0;j<(wild?2:3);j++){
    const x=(j-1)*9+rng()*6-3,y=-19-rng()*16, r=(j===1?8:4)+rng()*2;
    line(g,[[0,0],[x*.3,y*.7],[x,y]],'#9dc89c',1.5);
    wash(g,x,y,r*2.6,r*2,petal+'77');
    for(let i=0;i<9;i++){
      const a=i*TAU/9,dx=Math.cos(a),dy=Math.sin(a);
      const tip=[x+dx*r,y+dy*r*.64-r*.55];
      const left=[x+dx*r*.55-dy*r*.36,y+dy*r*.37-r*.26];
      const base=[x,y+2],right=[left[0]+dy*r*.7,left[1]+2];
      polygon(g,i%2?petal:'#dbeeff',[base,left,tip,right]);
      polygon(g,'#24647791',[base,tip,right]);line(g,[left,tip],'#efffff',.9);
    }
    ellipse(g,'#a3a05e',x,y,2.9,2);ellipse(g,heart,x,y-1,2.7,1.9);
  }
  for(let i=-2;i<=2;i++)blade(0,3,i*8+rng()*7-3,-5-rng()*7,3,true);
}

const shapes={pine:[202,235,22],boulder:[122,92,30],crystals:[160,142,32],ore:[160,142,32],herb:[70,58,12],lotus:[70,58,12]};

function mineralRegion(kind,y){
  if(kind==='ore')return y>5784?'mine':'cavern';
  if(kind==='crystals'&&y<3500)return 'lake';
  if(y>7220&&y<8510)return 'garden';
  if(kind==='boulder'&&y>4614&&y<7220)return y>5784?'mine':'cavern';
  return 'frost';
}

// A local outcrop should not echo its immediate neighbours. Keep the
// choice in the renderer, independent from obstacle and loot generation.
function variants(props){
  const placed=[];
  return props.map(({x,y,sprite},index)=>{
    const rock=sprite==='boulder';
    if(!rock&&sprite!=='ore'&&sprite!=='crystals')return index%(sprite==='pine'?10:7);
    const n=rock?6:8;
    const start=Math.floor(fieldNode(x,y,917)*n);
    const seen=placed.filter(v=>v.rock===rock&&Math.abs(x-v.x)<415&&Math.abs(y-v.y)<245);
    let variant=start;
    for(let i=0;i<n;i++){
      variant=(start+i)%n;
      if(!seen.some(v=>v.variant===variant))break;
    }
    placed.push({x,y,rock,variant});
    return variant;
  });
}

function art(kind,seed,region){
  const key=kind+region+seed;
  if(!cache.has(key)){
    const rng=randomFrom(740916+seed*1567);
    const cluster=kind==='crystals'||kind==='ore'?crystalCluster(seed,region):null;
    const exposed=kind==='boulder'?{}:null;
    const paint=smallSprite(...shapes[kind],g=>{
      if(cluster)cluster.paint(g);
      else if(kind==='pine')pine(g,rng);
      else if(kind==='boulder')paintBoulder(g,seed,region,exposed);
      else bloom(g,rng,kind==='lotus');
    },{density:1.5,smooth:false});
    cache.set(key,{key,paint,exposed,light:cluster&&illuminate(cluster,seed)});
  }
  return cache.get(key);
}
// A projected copy of each real silhouette, cached per variation. Only the
// ground pass receives it, so shadows never darken a passing actor.
const shadowCache=new Map();
function cast(key,paint,w,h){
  if(!shadowCache.has(key)){
    shadowCache.set(key,smallSprite(w+h*.9,22,h*.32+16,g=>{
      g.save();g.transform(.86,0,-.39,-.27,1,1);paint(g,0,0);g.restore();
      g.globalCompositeOperation='source-in';
      const color=g.createLinearGradient(0,1,h*.38,h*.28);
      color.addColorStop(0,'#0a163595');color.addColorStop(1,'#13294e36');
      g.fillStyle=color;g.fillRect(-w,-22,w*2+h,h*.32+40);
    },{density:1}));
  }
  return shadowCache.get(key);
}

function item({x,y,sprite,scale=1},index,variant=index%7){
  const py=projectY(x,y),[w,h]=shapes[sprite],phase=fieldNode(x,y,332)*TAU;
  const tree=sprite==='pine';
  const big=sprite!=='lotus'&&sprite!=='herb';
  const region=big&&!tree?mineralRegion(sprite,y):'';
  const {key,paint,exposed,light}=art(sprite,variant,region);
  // Keep the pines below the arrival circle, without moving their roots.
  const vertical=tree&&y>spawn[1]&&Math.abs(x-spawn[0])<228?
    Math.min(1,(y-spawn[1]-80)/(h*scale)):1;
  const shadow=big?cast(key,paint,w,h):null;
  const reach=big?Math.min(1,bankField(x,y)/(h*.53*scale)):0;
  const ledge=sprite==='boulder'?dripLedge(variant,scale):null;
  const mirror=light?{paint,scale}:null;
  return {x,y,ledge,mirror,w:w*scale,h:h*scale*vertical,shadow:shadow&&function(g,{time,reduced}){
    if(graphics.shadows){
      g.save();g.translate(x,py);g.scale(scale*reach,scale*reach*vertical);shadow(g,0,0);g.restore();
    }
    if(light&&graphics.light){
      g.save();g.translate(x,py);g.scale(scale*reach,scale*reach);
      light.reflection(g,reduced?0:time,phase);g.restore();
    }
  },draw(g,{time:t,reduced}){
    g.save();g.translate(x,py);g.scale(scale,scale*vertical);
    if(light){
      wash(g,4,3,53,16,'#071530a6');
      ellipse(g,'#09172a62',0,4,32,8);
    }else{
      wash(g,10,4,w*.65,h*.24,'#071530a6');
      ellipse(g,tree?'#071e2b4a':'#09172a62',0,3,w*(tree?.14:.225),h*.039);
    }
    if(graphics.foliage&&(tree||!big)){
      g.transform(1,0,.017*Math.sin(t*1.3+x*.005+y*.003)+.007*Math.sin(t*2+index*1.883),1,0,0);
    }
    paint(g,0,0);
    if(graphics.light){
      if(light)light.radiance(g,t,phase,reduced);
      else if(!reduced&&exposed?.edge)veinLight(g,exposed.edge,region,t,phase);
    }
    g.restore();
  }};
}
export function createGroves(){
  const rng=randomFrom(51724);
  const props=scenery(),seeds=variants(props);
  const objects=props.map((p,i)=>item(p,i,seeds[i]));
  for(const {x,y,w,h} of beds){
    for(let i=0;i<8;i++)objects.push(item({x:x+(i%4-1.5)*w*.213+rng()*14-7,
      y:y+Math.floor(i/4)*h*.39-h*.21+rng()*8-4,sprite:i%4?'herb':'lotus',scale:.73+rng()*.43},objects.length));
  }
  return objects;
}
