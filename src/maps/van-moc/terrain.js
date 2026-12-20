import {floorProfile,understory} from './forest-floor.js';
import {drawHabitats} from './habitats.js';
import {crest,bank as mountainFoot,west,east} from './spring.js';
import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {wash} from '../tong-mon/inlay-art.js';
import {surveyRoad,layRoadStone} from '../snow-road-art.js';
import {createSnowBridge} from '../snow-bridge.js';
import {den as cave,landscape,cols,rows,FOREST,GRASS,PATH,WATER,DECK,bridges,paths} from './layout.js';

const span=320;
const paving=['#83968a','#839184','#a0a48b','#869688','#74877c'];
const decks=bridges.map(()=>createSnowBridge(56,17,()=>0,false));
const roads=paths.flatMap((route,r)=>surveyRoad(route,()=>25).map((p,i)=>({...p,seed:719*r+31*i})));
const grass=[54,94,71],shade=[23,57,56],marsh=[48,82,79],poison=[67,72,92];
const water=[22,78,79],bank=[101,160,140],trail=[116,122,92];
const blend=(a,b,t)=>a+(b-a)*t;

// Only the navigation mask is quantized. Interpolate shorelines and derive the
// colour channels in world space so neighbouring cached tiles always agree.
function paintTile(left,top){
  const base=canvas(span,span),soil=base.getContext('2d'),{at}=landscape();
  const rng=randomFrom(left*811+top*47+329);
  const profile=floorProfile(left,top,span,at);
  const pixels=soil.createImageData(span,span),d=pixels.data;
  for(let j=0;j<span;j+=2)for(let i=0;i<span;i+=2){
    const x=left+i,y=top+j,u=x-x%8,v=y-y%8;
    const a=at(u,v),b=at(u+8,v),c=at(u,v+8),e=at(u+8,v+8);
    const weight=k=>blend(blend(+(a===k),+(b===k),(x-u)/8),blend(+(c===k),+(e===k),(x-u)/8),(y-v)/8);
    const broad=field(x/104,y/77,772),medium=field(x/29,y/18,615),grain=field(x/8,y/5,873);
    // Broad stepped colour fields, with small breaks only along their edges.
    const relief=broad*.68+medium*.24+grain*.08;
    const noise=relief<.27?-8:relief<.42?-4:relief<.61?0:relief<.75?4:7;
    const fringe=(broad-.5)*155+(medium-.5)*45;
    const toxin=Math.min(1,Math.max(0,1.42-((x-4580)/1540)**2-((y-720)/1120)**2+fringe/430));
    const bog=Math.min(1,Math.max(0,1.48-((x-5860)/1460)**2-((y-2800)/1100)**2+fringe/510));
    const wet=weight(WATER)+weight(DECK);
    const stream=y<2100&&y>1290&&x>1380&&x<2140;

    const den=Math.max(0,1-((x-cave[0])/430)**2-((y-cave[1]+50)/285)**2);
    const glade=Math.max(0,1-((x-1580)/445)**2-((y-905)/315)**2);
    const gladeSoil=Math.min(1,glade*(1.1+medium*.8));
    const road=weight(PATH)*(.28+.42*medium)*(1-Math.min(1,2*(den+glade)));
    const slope=x>west-200 && x<east+200 && y>1400 && y<2590;
    const side=slope?Math.max(0,Math.min(1,(x-west+200)/255,(east+200-x)/255)):0;
    const shelf=slope?side*Math.min(1,(y-1400)/350,Math.max(0,(crest(x)-y+26)/85)):0;
    const shadow=slope?side*Math.max(0,1-Math.abs(y-mountainFoot(x)-21)/107):0;
    const {value,soil:exposed}=profile(i,j);
    const terrainLight=(1-wet)*(1-weight(FOREST))*(1-.6*weight(PATH));
    const purple=Math.max(toxin,den);
    const flecks=grain>.72?8:grain<.24?-6:0;
    const rim=wet>.01&&wet<1;
    for(let k=0;k<3;k++){
      const ground=blend(blend(grass[k],marsh[k],bog),poison[k],toxin);
      let color=blend(ground,shade[k],weight(FOREST)*.81);
      color=blend(color,trail[k],road)+noise;
      if(den>0)color=blend(color,[62,56,79][k]+noise,Math.min(1,den*1.42));
      if(glade>0)color=blend(color,[93,103,68][k]+noise+12*grain,gladeSoil);
      if(slope){
        color+=shelf*([21,26,8][k]+medium*14)+noise*shelf*.45;
        color-=shadow*26;
      }
      const earth=blend(blend([112,94,62][k],[80,85,66][k],bog),[90,66,79][k],purple);
      color=blend(color,earth+noise+flecks,exposed*terrainLight*.76);
      color+=value*terrainLight*(k===2 ? .62 : 1);
      if(wet>.05){
        const lake=blend(stream?blend(water[k],[34,104,92][k],Math.max(0,Math.min(1,(y-1550)/525))):water[k],bank[k],(1-wet)*.8)+noise*.52+9*field(x*.035,y*.27,57);
        color=rim&&wet<.43?color*.66:wet<.68?bank[k]+35:lake-shadow*23;
      }
      const z=(j*span+i)*4+k;
      d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=color;
    }
    const z=(j*span+i)*4+3;
    d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=255;
  }
  soil.putImageData(pixels,0,0);
  // Keep the soil pixel grid, but resolve reeds, silk and paving at PC density.
  const image=canvas(span*2,span*2),g=image.getContext('2d');
  g.imageSmoothingEnabled=false;
  g.scale(2,2);
  g.drawImage(base,0,0);
  g.translate(-left,-top);
  // Pad the survey on all sides so broken stones meet over tile boundaries.
  for(const {x,y,point,seed,drift} of roads){
    if(x<left-50||y<top-44||x>left+span+50||y>top+span+50||at(x,y)!==PATH)continue;
    const rand=randomFrom(seed+734);
    const gap=Math.min(Math.hypot(x-cave[0],y-cave[1]),Math.hypot(x-1580,y-850));
    const density=Math.max(0,Math.min(1,(gap-140)/220));
    if(!density)continue;
    g.globalAlpha=density;
    wash(g,x,y,49,31,'#ab996a42');
    // Transverse treads carry the road up both sides of the pass.
    if(y>2010 && y<2110 && (x>900 && x<1020 || x>2150 && x<2250)){
      for(const offset of [-3,3]){
        const slab=(a,b)=>[point(a,-30),point(a,30),point(b,30),point(b,-30)];
        polygon(g,'#263b3d',slab(offset-3.4,offset+3.4));
        polygon(g,'#76877a',slab(offset-2.6,offset+1.5));
        polygon(g,'#b9b89b',slab(offset-2.6,offset-1.6));
      }
      continue;
    }
    for(let m=-1;m<=1;m++){
      if(rand()>density*(m ? .73 : .91))continue;
      layRoadStone(g,point,m*16+drift+rand()*3,5+rand()*1.7,6+rand()*2,rand,paving);
    }
  }
  g.globalAlpha=1;
  understory(g,left,top,span,at);
  drawHabitats(g,left,top,span,at);
  for(let i=0;i<420;i++){
    const x=left+Math.floor(rng()*span),y=top+Math.floor(rng()*span),k=at(x,y);
    if(k===WATER){
      if(i%28||y<2100&&x>1380&&x<2140)continue;
      if(at(x+10,y)!==WATER||at(x,y-10)!==WATER){
        ellipse(g,'#173b45',x,y,7,4);ellipse(g,'#789483',x,y-2,6,3);
      }else if(rng()<.4){
        ellipse(g,'#10434d',x,y+2,7,4);ellipse(g,'#488878',x,y,7,3);
        ellipse(g,'#7aaf87',x-1,y-1,5,1);
        if(i%36===0)ellipse(g,'#ffc3b5',x,y-3,2,2);
      }
      continue;
    }
    if(k!==GRASS || i%3)continue;
    const n=field(x/46,y/42,45);
    if(n<.61)continue;
    wash(g,x,y,11,5,'#0e29264a');
    const h=4+rng()*5;
    for(let j=-2;j<=2;j++){
      const u=x+j*1.5,v=y-rng()*h;
      const tint=field(x/180,y/140,192)>.52;
      const blade=j%2?(tint?'#829965':'#679876'):'#4d7956';
      const rise=Math.round(y-v)+1;
      g.fillStyle='#203e35';g.fillRect(Math.round(u),y-rise+2,2,rise);
      g.fillStyle=blade;g.fillRect(Math.round(u),y-rise,2,rise-1);
      g.fillRect(Math.round(u)+Math.sign(j),y-rise-1,2,2);
      if(n>.7&&rng()<.13)ellipse(g,rng()<.5?'#ffd78d':'#e7c7f8',u+j*1.45,v,1.5,1.3);
    }
  }
  // Scatter stones and reeds on both sides of cache boundaries using world coordinates.
  for(let y=top-16;y<=top+span+16;y+=8)for(let x=left-16;x<=left+span+16;x+=8){
    if(at(x,y)===WATER||at(x,y)===DECK)continue;
    if(at(x+8,y)!==WATER&&at(x-8,y)!==WATER&&at(x,y+8)!==WATER&&at(x,y-8)!==WATER)continue;
    const rand=randomFrom(x*137+y*379);
    if(rand()<.46)continue;
    const u=x+rand()*6-3,v=y+rand()*6-3,r=2+rand()**2*10;
    ellipse(g,'#102934ad',u,v+3,r+2,r*.58);
    ellipse(g,'#324847',u,v,r,r*.65);
    ellipse(g,'#5b706a',u,v-2,r*.96,r*.48);
    ellipse(g,'#8ca67b',u-1,v-3,r*.77,r*.28);
    if(rand()<.3)for(let n=-2;n<=2;n++){
      const h=4+rand()*9;
      polygon(g,n%2?'#517546':'#96b45e',[[u+n,v-2],[u+n+2,v-2],[u+n*3,v-h]]);
    }
  }
  // Litter settles beneath the canopy, thinning towards the combat lane.
  if(left<2050 && left+span>1100 && top<1210 && top+span>690){
    const leaf=randomFrom(51102);
    for(let i=0;i<1350;i++){
      const a=leaf()*Math.PI*2,r=.64+leaf()*.47;
      const x=1580+Math.cos(a)*r*372,y=865+Math.sin(a)*r*231;
      const length=2+leaf()*5,dy=leaf()*6-3;
      const color=['#b8a755','#998a40','#92a75a','#d5b85d','#546e41'][i%5];
      if(x<left-8||x>left+span+8||y<top-8||y>top+span+8||y<698)continue;
      ellipse(g,'#212f3066',x,y+1,length*.61,1.6);
      polygon(g,color+'a1',[[x-length*.5,y],[x,y-1+dy*.5],[x+length*.5,y+dy],[x,y+1+dy*.5]]);
    }
  }
  return image;
}

export function createGround(){
  const cache=new Map();
  return (g,{x,y,width,height})=>{
    for(let v=Math.floor(y/span)*span;v<y+height;v+=span)for(let u=Math.floor(x/span)*span;u<x+width;u+=span){
      const key=v*10000+u;
      const tile=cache.get(key)??paintTile(u,v);
      cache.delete(key);cache.set(key,tile);
      g.drawImage(tile,u,v,span,span);
    }
    const limit=Math.max(18,(Math.ceil(width/span)+2)*(Math.ceil(height/span)+2));
    while(cache.size>limit)cache.delete(cache.keys().next().value);
    bridges.forEach(([u,v,w,h],i)=>{
      if(Math.abs(u-x-width/2)>width/2+w||Math.abs(v-y-height/2)>height/2+h)return;
      g.save();g.translate(u,v);g.scale(w/112,h/34);
      decks[i].deck(g,0,0);decks[i].drawRail(g,0,-17,true);g.restore();
    });
  };
}
export function frontRails(g,hero){
  bridges.forEach(([x,y,w,h],i)=>{
    if(Math.abs(x-hero.x)>1250||Math.abs(y-hero.y)>800)return;
    g.save();g.translate(x,y);g.scale(w/112,h/34);
    if(Math.abs(hero.x-x)<w/2&&Math.abs(hero.y-y-h/2)<30)g.globalAlpha=.48;
    decks[i].drawRail(g,0,17,false);g.restore();
  });
}
export function overview(){
  const map=canvas(cols,rows),g=map.getContext('2d'),{grid}=landscape();
  const key=['#142f30','#447754','#c3a664','#288699','#f5c783'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=key[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return map;
}
