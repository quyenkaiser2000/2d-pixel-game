import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {cell,cols,inArena,landscape,mapHeight,mapWidth,onCourt,plans} from './layout.js';
import {heightAt} from './elevation.js';
import {meadowColors} from './meadow.js';
import {field} from '../tong-mon/terrain-field.js';
import {outline} from '../tong-mon/inlay-art.js';

// A travelling gust reaches the upper branch before the sheltered grass.
// Sample in world coordinates; panning or pausing cannot reseed the wind.
export function windAt(x,y,time){
  const u=time-x*.0038+y*.0016;
  return (.73+.27*Math.sin(u*.56))*(.83*Math.sin(1.59*u)+.32*Math.sin(2.61*u+.7))+.18;
}

const clumps=new Map();
function rush(c,style){
  if(!clumps.has(c))clumps.set(c,[]);
  const bank=clumps.get(c);
  return bank[style]??=smallSprite(64,44,6,g=>{
    const rand=randomFrom(2523+style*1763);
    for(let i=-5;i<=5;i++){
      const x=i*4+rand()*6-3,y=-(1-Math.abs(i)*.12)*(20+rand()*14);
      const k=Math.sign(i)||1;
      const a=[i,0],b=[x*.47-2*k,y*.75],tip=[x,y],d=[x*.52+1.4*k,y*.68];
      polygon(g,c[1],[a,b,tip,d]);
      polygon(g,c[i%2?2:3],[a,b,tip,[x*.5,y*.69]]);
      if(i===style-1){
        for(let j=0;j<4;j++){
          const u=x+j*.58,v=y-j*2;
          polygon(g,c[j===3?6:5],[[u,v+3],[u-2,v-1],[u+1,v],[u+2,v-3],[u+2,v+1]]);
        }
      }
    }
  },{density:1.5});
}

// Curled spider lilies. Each flower leans from its stem and has a few
// long, much finer filaments that curl back over the petals.
const lilies=Array.from({length:6},(_,i)=>smallSprite(40,42,4,g=>{
  const rand=randomFrom(81512+i*473),x=rand()*8-4,h=-16-rand()*9;
  outline(g,[[0,0],[x+2,h*.5],[x,h]],'#9a8744',1.6,false);
  for(let j=0;j<8;j++){
    const a=j*Math.PI*.25+i*.4,dx=Math.cos(a),dy=Math.sin(a);
    const u=x+dx*9,v=h+dy*4;
    polygon(g,j%2?'#ce2432':'#941c37',[[x,h+1],[u,v-4],[u+dx*3,v],[u,v+5],[u,v-1],[x,h+3]]);
    outline(g,[[x,h],[u-dx*2,v-4],[u+dx*2,v-2]],j%3?'#fa4330':'#ff8656',1.4,false);
    const tip=[u+dx*5,v-rand()*7-4];
    outline(g,[[x,h],[u-dx*3,v-6],tip],'#ff6e47',.82,false);
    ellipse(g,'#ffdb75',...tip,1,.69);
  }
},{density:2}));

// Select a few taller flowering stems on sheltered soil. The small ferns
// and lichen remain on the permanent tiles, even on reduced settings.
export function createRushes(){
  const {solid,margin,road,shore}=landscape(),stems=[];
  const rand=randomFrom(172711);
  for(let j=0;j*64<mapHeight;j++)for(let i=0;i*74<mapWidth;i++){
    const x=i*74+rand()*74,y=j*64+rand()*64;
    const k=Math.round(y/cell)*cols+Math.round(x/cell);
    if(x>=mapWidth||y>=mapHeight||solid[k]||margin[k]<25||road[k]<92||shore[k]>-28||onCourt(x,y,54)||inArena(x,y))continue;
    if(field(x/107,y/86,531)<.57)continue;
    stems.push({x,y,v:y-heightAt(x,y),size:.56+rand()*.53,phase:rand()*6.28,
      draw:rush(meadowColors(x,y),Math.floor(rand()*3))});
  }
  const [cx,cy]=plans[2];
  for(let i=0;i<74;i++){
    const phase=(i+rand()*.77)*2*Math.PI/74,r=180+rand()*16;
    const x=cx+.73*r*Math.cos(phase),y=cy+.68*(8+r*.54*Math.sin(phase));
    stems.push({x,y,v:y-heightAt(x,y),size:.5+rand()*.32,phase,draw:lilies[i%6]});
  }
  stems.sort((a,b)=>a.v-b.v);
  return (g,left,top,w,h,t,reduced)=>{
    const moving=graphics.foliage&&!reduced;
    for(const {x,y,v,size,phase,draw} of stems){
      if(v>top+h+52)break;
      if(x<left-36||x>left+w+36||v<top-6)continue;
      const bend=moving?windAt(x,y,t-.21)*.132+.042*Math.sin(t*3.3+phase):0;
      g.save();g.translate(x,v);g.scale(size,size);
      ellipse(g,'#0d19297a',1,1,15,4);
      g.transform(1,0,-bend,1,0,0);draw(g,0,0);
      g.restore();
    }
  };
}
