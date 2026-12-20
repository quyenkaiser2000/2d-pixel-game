import {bridgeOffset} from '../tong-mon/bridges.js';
import {floorProfile,understory} from '../van-moc/forest-floor.js';
import {drawStoneChip} from '../tong-mon/rock-art.js';
import {canvas,randomFrom,ellipse,clamp} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {drawBridgeStructure,drawIslandBridge} from '../tong-mon/bridge-art.js';
import {surveyRoad,layRoadStone} from '../snow-road-art.js';
import {landscape,cols,rows,LAND,ROAD,POOL} from './layout.js';

const span=320;
const paving=['#828996','#727d92','#9296a2','#7e8799','#788697'];
const stone=[72,83,104],moss=[52,94,99],pool=[25,86,143],road=[110,115,130];
const blend=(a,b,t)=>a+(b-a)*t;

// Bake connected beds under the groves, clipping every patch to the land.
function gardenFloor(g,left,top,props,at,bank){
  const colors={pine:['#113e3e80','#356658','#759b76'],maple:['#683f7266','#915983','#edbfe9'],
    peak:['#2e154c80','#544374','#9173a5'],dead:['#25233a55','#635762','#988480']};
  for(const {kind,x,y,w} of props){
    if(!colors[kind]||x<left-w||x>left+span+w||y<top-w||y>top+span+w)continue;
    const [shade,mid,light]=colors[kind],rand=randomFrom(x*719+y);
    for(let i=0;i<310;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand())*w*.86;
      const u=Math.round((x+Math.cos(a)*r)/3)*3,v=Math.round((y+Math.sin(a)*r*.53)/3)*3;
      const size=i<170?Math.ceil(w*.06*(1-r/w)):2;
      if(at(u,v)!==LAND||bank(u,v)<size+3||at(u-size,v)!==LAND||at(u+size,v)!==LAND)continue;
      g.fillStyle=i<170?shade:i%5?mid:light;
      g.fillRect(u-size,Math.floor(v-size*.5),size*2,size);
    }
  }
}

// Fade the shoulder from the surveyed centre line rather than painting
// the rectangular edges of the walk grid. Include samples across tile seams.
function roadWear(left,top,roads){
  const size=span/2,wear=new Float32Array(size*size);
  for(const {x,y} of roads){
    const u=(x-left)/2,v=(y-top)/2;
    if(u<-34||v<-26||u>size+34||v>size+26)continue;
    for(let j=Math.max(0,Math.ceil(v-26));j<Math.min(size,v+26);j++){
      const dy=((j-v)/26)**2;
      for(let i=Math.max(0,Math.ceil(u-34));i<Math.min(size,u+34);i++){
        const n=j*size+i;
        wear[n]=Math.max(wear[n],1-dy-((i-u)/34)**2);
      }
    }
  }
  return wear;
}

// Project a continuous face below each southern lip. Start each column a
// full drop above the tile so strata and hanging roots meet across seams.
function tile(left,top,roads){
  const {at,bank,props}=landscape(),s=span/2,img=canvas(span,span),g=img.getContext('2d');
  const wear=roadWear(left,top,roads);
  const profile=floorProfile(left,top,span,(x,y)=>at(x,y)===POOL?POOL:LAND,[]);
  const pixels=g.createImageData(span,span),d=pixels.data;
  for(let i=0;i<s;i++){
    const x=left+i*2;
    let drop=Infinity,height=0;
    const ridge=field(x/78,1,32),column=field(x/19,3,21),joint=field(x/5,4,917);
    for(let j=-145;j<s;j++){
      const y=top+j*2,u=x-x%8,v=y-y%8;
      const m=blend(blend(bank(u,v),bank(u+8,v),(x-u)/8),
        blend(bank(u,v+8),bank(u+8,v+8),(x-u)/8),(y-v)/8);
      if(m>=0){
        drop=0;height=68+ridge*138+column*54+joint*18;
      }else drop+=2;
      if(j<0||drop>height)continue;
      const k=at(x,y),grain=field(x/9,y/6,915),broad=field(x/133,y/91,238),med=field(x/38,y/22,641);
      const light=(drop?0:profile(i*2,j*2).value*1.04)+Math.round((broad*.43+med*.32+grain*.25)*8)*5-20;
      const a=(j*span+i)*8;
      if(drop){
        const layer=(drop+Math.floor(column*5)*5+ridge*31)%49;
        const face=Math.floor((column*.45+ridge*.25+joint*.12+grain*.06+med*.12)*7)*10;
        const tint=face+(layer<3?-17:layer<6?8:0)-drop/height*22;
        const vine=joint>.72&&drop<height*.54&&grain>.34;
        d[a]=tint+9;d[a+1]=tint+15+(vine?28:0);d[a+2]=tint+37;
        d[a+3]=255*clamp((height-drop)/65,0,1);
      }else{
        const turf=clamp((field(x/119,y/58,123)+grain*.15-.51)*3+(m<40?.46:0),0,1);
        const wet=k===POOL,edge=wet&&[at(x-8,y),at(x+8,y),at(x,y-8),at(x,y+8)].some(n=>n!==POOL&&n!==0);
        for(let c=0;c<3;c++){
          const rock=blend(stone[c],moss[c],turf);
          const base=blend(rock,road[c],wear[j*s+i]*(.34+med*.46));
          d[a+c]=wet?pool[c]+light+Math.floor(field(x/29,y/4,19)*4)*6+(edge?58:0):
            base+light+(m<8?32:m<14?-11:0);
        }
        d[a+3]=255;
      }
      for(let c=0;c<4;c++)d[a+c+4]=d[a+c+4*span]=d[a+c+4*span+4]=d[a+c];
    }
  }
  g.putImageData(pixels,0,0);g.translate(-left,-top);
  for(const {x,y,point,seed,drift} of roads){
    if(x<left-60||x>left+span+60||y<top-60||y>top+span+60||at(x,y)!==ROAD||bank(x,y)<48)continue;
    const rand=randomFrom(seed+734);
    g.globalAlpha=.96;
    for(let m=-2;m<=2;m++){
      if(rand()>.99-.14*Math.abs(m))continue;
      layRoadStone(g,point,m*16+drift+rand()*3,5+rand()*1.7,6+rand()*2,rand,paving);
    }
  }
  g.globalAlpha=1;
  gardenFloor(g,left,top,props,at,bank);
  understory(g,left,top,span,at);
  const rand=randomFrom(left*731+top*53);
  for(let i=0;i<236;i++){
    const x=left+8+rand()*304,y=top+8+rand()*304;
    if(bank(x,y)<7||at(x,y)!==1)continue;
    if(i%5===0){
      const r=rand()*4+1;
      ellipse(g,'#202b478c',x,y,r+1,r*.6);
      drawStoneChip(g,x,y,r,.3,['#293247',null,null,'#717f8c','#a5adc3']);
    }else if(field(x/62,y/48,2)>.46){
      for(let j=0;j<4;j++){
        const u=Math.floor(x+j*2),v=Math.floor(y),h=2+Math.floor(rand()*5);
        g.fillStyle='#172f40';g.fillRect(u-1,v-h+1,3,h);
        g.fillStyle=j%2?'#527875':'#45615e';g.fillRect(u,v-h,2,h-1);
        g.fillStyle=j===3&&i%7===0?'#ead6ff':'#8db5a0';g.fillRect(u+(j<2?-1:1),v-h-1,2,1);
      }
    }
  }
  return img;
}
// The chains hang below the deck along the near edge of the ravine.
function chain(g,b){
  const length=b.end-b.start,count=Math.ceil(length/15);
  const side=Math.sign(b.along((b.start+b.end)/2).tx);
  function anchor(f){
    return bridgeOffset(b.along(b.start+f*length),side*(b.width/2-6),0,8+360*f*(1-f));
  }
  let [x,y]=anchor(0);
  for(let i=1;i<=count;i++){
    const [u,v]=anchor(i/count);
    g.save();g.translate((x+u)/2,(y+v)/2);g.rotate(Math.atan2(v-y,u-x));
    g.beginPath();g.ellipse(0,0,Math.hypot(v-y,u-x)/2+2,i%2?4:1,0,0,Math.PI*2);
    g.strokeStyle='#12172a';g.lineWidth=5;g.stroke();
    g.strokeStyle=i%6?'#728099':'#cea05b';g.lineWidth=2;g.stroke();
    g.restore();x=u;y=v;
  }
}
export function createGround(){
  const {paths,bridges,bank}=landscape(),cache=new Map(),decks=new Map();
  const roads=paths.flatMap((route,r)=>surveyRoad(route,()=>25).map((p,i)=>({...p,seed:719*r+31*i})));
  return (g,{x,y,width,height})=>{
    for(let v=Math.floor(y/span)*span;v<y+height;v+=span)for(let u=Math.floor(x/span)*span;u<x+width;u+=span){
      const key=v*10000+u,img=cache.get(key)??tile(u,v,roads);
      cache.delete(key);cache.set(key,img);
      if(cache.size>72)cache.delete(cache.keys().next().value);
      g.drawImage(img,u,v);
    }
    for(const b of bridges){
      const start=b.along(b.start),end=b.along(b.end),pad=Math.abs(b.end-b.start)*.15+145;
      const l=Math.floor(Math.min(start.x,end.x)-pad),t=Math.floor(Math.min(start.y,end.y)-pad);
      const w=Math.ceil(Math.abs(start.x-end.x)+2*pad),h=Math.ceil(Math.abs(start.y-end.y)+2*pad);
      if(l>x+width||t>y+height||l+w<x||t+h<y)continue;
      if(!decks.has(b)){
        // Bound the backing surface of long diagonal bridges.
        const scale=Math.min(2,Math.sqrt(4000000/(w*h)));
        const img=canvas(Math.ceil(w*scale),Math.ceil(h*scale)),ctx=img.getContext('2d');
        ctx.scale(img.width/w,img.height/h);ctx.translate(-l,-t);
        drawBridgeStructure(ctx,b,bank);
        if(b.chained)chain(ctx,b);
        drawIslandBridge(ctx,b,bank);
        decks.set(b,img);
      }
      const deck=decks.get(b);
      decks.delete(b);decks.set(b,deck);
      if(decks.size>4)decks.delete(decks.keys().next().value);
      g.drawImage(deck,l,t,w,h);
    }
  };
}
export function overview(){
  const img=canvas(cols,rows),g=img.getContext('2d'),{grid}=landscape();
  const colors=['#161e40','#667c8a','#c2bbae','#338ad2','#fff5be'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=colors[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return img;
}
