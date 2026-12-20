import {canvas,randomFrom,ellipse,polygon} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {wash,arc,diamond,TAU,beveled,outline,path} from '../tong-mon/inlay-art.js';
import {surveyRoad,layRoadStone} from '../snow-road-art.js';
import {createSnowBridge} from '../snow-bridge.js';
import {landscape,cols,rows,RIDGE,ROAD,LAVA,DECK,bridges,paths,courts} from './layout.js';

const span=320;
const paving=['#796459','#69595a','#8b7160','#725f59','#64545a'];
const roads=paths.flatMap((route,r)=>surveyRoad(route,()=>25).map((p,i)=>({...p,seed:719*r+31*i})));
const magma=[[61,32,46],[94,35,39],[158,42,28],[207,54,20],[244,77,18],[255,125,24],[255,182,47],[255,227,117]];
const blend=(a,b,t)=>a+(b-a)*t;
function paintTile(left,top){
  const base=canvas(span,span),soil=base.getContext('2d'),{at,dry}=landscape();
  // Retain the exact hot spans so the road survey and gravel can never
  // stamp a stray stone on the interpolated edge of a lava channel.
  const mask=new Path2D();
  mask.rect(0,0,span,span);
  let start=-1;
  const pixels=soil.createImageData(span,span),d=pixels.data;
  for(let j=0;j<span;j+=2)for(let i=0;i<span;i+=2){
    const x=left+i,y=top+j,u=x-x%8,v=y-y%8;
    const a=at(u,v),b=at(u+8,v),c=at(u,v+8),e=at(u+8,v+8);
    const weight=k=>blend(blend(+(a===k),+(b===k),(x-u)/8),blend(+(c===k),+(e===k),(x-u)/8),(y-v)/8);
    const broad=field(x/104,y/77,772),medium=field(x/29,y/18,615),grain=field(x/8,y/5,873);
    // Broad stepped colour fields, with small breaks only along their edges.
    const relief=broad*.68+medium*.24+grain*.08;
    const hot=weight(LAVA)+weight(DECK),road=weight(ROAD),ridge=weight(RIDGE);
    if(hot&&start<0)start=i;
    if(start>=0&&(!hot||i===span-2)){
      mask.rect(start,j,i-start+(hot?2:0),2);
      start=-1;
    }
    const light=Math.round(relief*6)*6-17+(grain>.75?6:grain<.23?-5:0);
    const vein=Math.abs(.52-field(x/43+medium*.6,y/24+broad,53));
    const flow=vein<.047?7:Math.floor((.48*medium+.35*broad+.17*grain)*8);
    const glow=(at(x-48,y)===LAVA)+(at(x+48,y)===LAVA)+(at(x,y+40)===LAVA)+(at(x,y-40)===LAVA);
    const lava=magma[hot<.28?0:hot<.8?6:flow];
    for(let k=0;k<3;k++){
      const ash=[62,53,59][k]+light+glow*[26,6,-3][k]+road*[38,29,19][k]*(.45+medium);
      const color=blend(ash,[28,23,37][k],ridge*.92);
      const z=(j*span+i)*4+k;
      d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=hot?lava[k]+light*.6:color;
    }
    const z=(j*span+i)*4+3;
    d[z]=d[z+4]=d[z+span*4]=d[z+span*4+4]=255;
  }
  soil.putImageData(pixels,0,0);
  const g=soil;
  g.clip(mask,'evenodd');
  g.translate(-left,-top);
  for(const {x,y,point,seed,drift} of roads){
    if(x<left-54||y<top-54||x>left+span+54||y>top+span+54||at(x,y)!==ROAD)continue;
    const rand=randomFrom(seed+734);
    g.globalAlpha=.84;
    for(let m=-2;m<=2;m++){
      if(rand()>.93-.22*Math.abs(m))continue;
      layRoadStone(g,point,m*16+drift+rand()*3,5+rand()*1.7,6+rand()*2,rand,paving);
    }
  }
  g.globalAlpha=1;
  for(let y=top-16;y<top+span+16;y+=8)for(let x=left-16;x<left+span+16;x+=8){
    const rand=randomFrom(x*137+y*379);
    if(rand()>.095||!dry(x-12,y-10,x+12,y+10))continue;
    const u=x+rand()*6-3,v=y+rand()*6-3,r=1+rand()**3*6;
    ellipse(g,'#160f1eab',u,v+2,r+1,r*.6);
    ellipse(g,'#322633',u,v,r,r*.59);
    ellipse(g,'#79605b',u-1,v-r*.32,r*.84,r*.24);
    if(rand()<.15){g.fillStyle='#ff8c42';g.fillRect(u,v,2,1);}
  }
  return base;
}

function court(x,y,w,h){
  const img=canvas(4*w+160,4*h+160),g=img.getContext('2d'),rng=randomFrom(x+y);
  g.scale(2,2);g.translate(w+40,h+40);
  const cut=Math.round(h*.42),rim=r=>beveled(0,0,w-r,h-r,cut-r*.5);
  polygon(g,'#191320',rim(-6));
  g.save();path(g,rim(0));g.clip();
  for(let j=-h;j<h;j+=21)for(let i=-w-55;i<w;i+=56){
    const a=i+(j+h)%42;
    polygon(g,['#51454a','#493f47','#53464b','#58494b'][Math.floor(rng()*4)],beveled(a+28,j+10,27.6,10,2));
    g.fillStyle='#c48c7055';g.fillRect(a+2,j,51,1);
    for(let n=0;n<6;n++){g.fillStyle=n%2?'#201b2626':'#d4a87613';g.fillRect(a+rng()*48,j+rng()*18,rng()*8+1,2);}
  }
  g.restore();
  for(const r of [0,4,13,17]){
    outline(g,rim(r),'#241c26',4);outline(g,rim(r),r===4?'#e5a45f':'#966448',1.5);
  }
  for(const [u,v] of rim(8)){diamond(g,u,v,12,7,'#2c1a29');diamond(g,u,v,8,4,'#ffb84b');}
  g.scale(1,.59);
  const radius=Math.min(w*.68,h*1.27);
  ellipse(g,'#201a29ba',0,0,radius,radius);
  for(const r of [1,.96,.78,.74,.37,.33]){
    arc(g,0,0,r*radius,r*radius,0,TAU,'#190f1a',5);
    arc(g,0,0,r*radius,r*radius,0,TAU,'#cf8750',2);
  }
  for(let i=0;i<16;i++){
    g.rotate(TAU/16);
    const r=radius;
    outline(g,[[.37*r,0],[.57*r,-r*.084],[.74*r,0],[.52*r,.056*r]],'#ba7144',2);
    diamond(g,.87*r,0,.08*r,.12*r,'#986039');
    diamond(g,.87*r,0,.065*r,.092*r,i%2?'#342330':'#ff812f');
    for(const a of [-.16,.16])g.fillStyle='#dfa467',g.fillRect(.8*r,a*r,.1*r,2);
  }
  wash(g,0,0,radius*.45,radius*.45,'#ff6924bb');
  return img;
}
export function createGround(){
  const cache=new Map();
  const deck=createSnowBridge(56,17,()=>0,false,{density:10,smooth:false}),plazas=new Map();
  const draw=(g,{x,y,width,height})=>{
    for(let v=Math.floor(y/span)*span;v<y+height;v+=span)for(let u=Math.floor(x/span)*span;u<x+width;u+=span){
      const key=v*10000+u;
      const tile=cache.get(key)??paintTile(u,v);
      cache.delete(key);cache.set(key,tile);
      if(cache.size>80)cache.delete(cache.keys().next().value);
      g.drawImage(tile,u,v,span,span);
    }
    courts.forEach(([u,v,w,h],i)=>{
      if(u+w+40<x||u-w-40>x+width||v+h+40<y||v-h-40>y+height)return;
      const image=plazas.get(i)??court(u,v,w,h);
      plazas.delete(i);plazas.set(i,image);
      if(plazas.size>3)plazas.delete(plazas.keys().next().value);
      g.drawImage(image,u-w-40,v-h-40,2*w+80,2*h+80);
    });
    bridges.forEach(([u,v,w,h])=>{
      if(Math.abs(u-x-width/2)>width/2+w||Math.abs(v-y-height/2)>height/2+h)return;
      g.save();g.translate(u,v);g.scale(w/112,h/34);
      deck.deck(g,0,0);
      // Cast iron plates between the two lantern rails.
      for(let n=-56;n<56;n+=8){
        for(const j of [-10,0,10]){
          const plate=beveled(n+4,j,4,5,.5);
          polygon(g,n%16?'#49404a':'#51464a',plate);
          outline(g,plate,'#221e2a',.48);
          for(const side of [-1,1])ellipse(g,'#ce9054',n+4+side*2.9,j-3.6,.31,.28);
        }
      }
      for(const side of [-1,1]){
        g.fillStyle='#cc8245';g.fillRect(-56,side*14,112,.45);
      }
      deck.drawRail(g,0,-17,true);g.restore();
    });
  };
  draw.front=(g,hero)=>frontRails(g,deck,hero);
  return draw;
}

function frontRails(g,deck,hero){
  bridges.forEach(([x,y,w,h])=>{

    g.save();g.translate(x,y);g.scale(w/112,h/34);
    if(hero&&Math.abs(hero.x-x)<w/2&&Math.abs(hero.y-y-h/2)<30)g.globalAlpha=.48;
    deck.drawRail(g,0,17,false);g.restore();
  });
}
export function overview(){
  const map=canvas(cols,rows),g=map.getContext('2d'),{grid}=landscape();
  const key=['#1c1725','#544148','#b58c72','#ef561c','#f5c783'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=key[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return map;
}
