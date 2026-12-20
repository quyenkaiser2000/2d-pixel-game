import {canvas,randomFrom,ellipse} from '../../engine/pixels.js';
import {landscape,cols,rows,cell,FOREST,GRASS,PATH,WATER,DECK,bridges} from './layout.js';

const palettes=[
  ['#10282b','#112e2a','#193832','#214339','#264b38'],
  ['#204333','#2b533c','#3a6443','#4b7345','#658249'],
  ['#5e5c40','#746846','#84744f','#927f55','#a49061'],
  ['#104050','#0f5360','#196671','#227980','#399593'],
  ['#805e3c']
];
const marsh=['#132f36','#174143','#26554e','#366956','#568555'];
const venom=['#262c3c','#353647','#394458','#465069','#59567a'];
const span=384;
function paintTile(left,top){
  const image=canvas(span,span),g=image.getContext('2d');
  const {at}=landscape(),rng=randomFrom(left*811+top*47+329);
  const wave=(x,y)=>Math.sin(x*.019+2*Math.sin(y*.024)+y*.008)
    +Math.sin(y*.041+1.8*Math.cos(x*.035)-x*.017)+.74*Math.sin(y*.097+x*.06+Math.sin(x*.11));
  const dab=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  for(let j=0;j<span;j+=cell)for(let i=0;i<span;i+=cell){
    const x=i+left,y=j+top,k=at(x,y);
    const swamp=x>4150&&y>1910&&y<3310;
    const p=k===WATER&&swamp?marsh:k===GRASS&&x>3220+Math.sin(y*.015)*112&&y<1700+Math.sin(x*.009)*90?venom:palettes[k];
    const n=wave(x,y),v=Math.max(0,Math.min(4,Math.floor(2.15+n*.7+rng()*.75)));
    const grove=x<2320&&y<1370;
    dab(i,j,8,8,p[v]??p[0]);
    if(k===FOREST||k===DECK)continue;
    for(let m=0;m<3;m++){
      const u=i+(rng()*7|0),b=j+(rng()*7|0);
      dab(u,b,2+(rng()*5|0),k===WATER?1:2+(rng()*3|0),p[Math.max(0,Math.min(4,v+(rng()<.57?-1:1)))]);
    }
    if(grove && rng()<.105){
      dab(i,j+1,5,2,"#644931");dab(i+1,j,4,2,rng()<.55?"#d8a646":"#acc35e");
    }
    if(k===WATER){
      if(at(x,y-8)!==k || at(x+8,y)!==k || at(x-8,y)!==k){
        dab(i,j,8,5,'#112d31');dab(i,j+5,8,2,'#62bdb0');
      }else if(at(x,y+8)!==k)dab(i,j+5,8,3,'#84c7a5');
      if(rng()<.019){
        ellipse(g,'#0c3a40',i,j+2,8,5);ellipse(g,'#498963',i,j,8,4);
        dab(i-5,j-3,6,1,'#9fc373');
        if(rng()<.2){dab(i-2,j-6,4,6,'#ed9ea9');dab(i-3,j-3,7,2,'#fff0bb');}
      }
    }else if(k===GRASS && rng()<.29){
      const color=rng()<.18?'#9aba62':'#6c9852';
      dab(i,j,7,2,'#183e34');dab(i+2,j-4,2,5,color);dab(i+5,j-2,2,3,color);
      if(rng()<.07){dab(i+1,j-5,4,3,rng()<.5?'#fff1a0':'#e4c9f1');dab(i+6,j-3,2,2,'#ffca68');}
    }else if(k===PATH&&rng()<.1){
      const w=4+(rng()*10|0);
      dab(i,j,w,4,'#534b3b');dab(i,j-1,w,3,'#ae9d77');dab(i+1,j-2,w-3,1,'#c9b68a');
    }
  }
  for(let i=0;i<12;i++){
    const x=rng()*span,y=rng()*span;
    const light=g.createRadialGradient(x,y,0,x,y,76);
    light.addColorStop(0,i%3?'#0a203346':'#ebfa9035');light.addColorStop(1,'#10273000');
    dab(0,0,span,span,light);
  }
  return image;
}

export function createGround(){
  const cache=new Map();
  return (g,{x,y,width,height})=>{
    for(let v=Math.floor((y+4)/span)*span;v<y+height+4;v+=span)for(let u=Math.floor((x+4)/span)*span;u<x+width+4;u+=span){
      const key=v*10000+u;
      const tile=cache.get(key)??paintTile(u,v);
      cache.delete(key);cache.set(key,tile);
      g.drawImage(tile,u-4,v-4);
    }
    while(cache.size>42)cache.delete(cache.keys().next().value);
    for(const [u,v,w,h] of bridges)if(Math.abs(u-x-width/2)<width/2+w && Math.abs(v-y-height/2)<height/2+h)
      drawBridge(g,u,v,w,h);
  };
}

function drawBridge(g,x,y,w,h){
  const rng=randomFrom(x);
  g.save();g.translate(x-w/2,y-h/2);
  g.fillStyle='#071e2ea0';g.fillRect(0,8,w,h+9);
  g.fillStyle='#412f27';g.fillRect(0,0,w,h+5);
  for(let u=0;u<w;u+=16){
    g.fillStyle=['#995f39','#a66d42','#895236'][rng()*3|0];g.fillRect(u,0,15,h);
    g.fillStyle='#d7a35d';g.fillRect(u+1,0,2,h);
    g.fillStyle='#623926';
    for(let j=0;j<9;j++)g.fillRect(u+3+(rng()*11|0),rng()*(h-14)|0,1,14);
  }
  for(const b of [0,h]){
    g.fillStyle='#332727';g.fillRect(-4,b-15,w+8,8);
    g.fillStyle='#d39a55';g.fillRect(-4,b-15,w+8,2);
    for(let i=0;i<=6;i++){
      const u=Math.round(i*w/6);
      g.fillStyle='#37232a';g.fillRect(u-6,b-23,12,30);
      g.fillStyle='#ac6237';g.fillRect(u-4,b-20,4,24);
      g.fillStyle='#dcaa60';g.fillRect(u-7,b-26,14,6);
      g.fillStyle='#ffda81';g.fillRect(u-4,b-29,8,4);
    }
  }
  g.restore();
}

export function overview(){
  const map=canvas(cols,rows),g=map.getContext('2d'),{grid}=landscape();
  const key=['#142f30','#447754','#c3a664','#288699','#f5c783'];
  for(let i=0;i<grid.length;i++){
    g.fillStyle=key[grid[i]];g.fillRect(i%cols,Math.floor(i/cols),1,1);
  }
  return map;
}
