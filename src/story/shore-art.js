import {block} from './seal-work.js';
import {ellipse,randomFrom} from '../engine/pixels.js';
import {line,ink,gold,pearl,sample,tint} from '../maps/dong-bang-mach/halls-stone.js';
import {arc,TAU,wash,cloudMark} from '../maps/tong-mon/inlay-art.js';
import {drawShorePlants} from '../maps/lien-vu/foliage.js';
import {at,lantern} from './craft.js';
import {laneAt,laneHalf} from './escort-stage.js';
import {bank} from './marsh.js';

// Banks are outside the ford. Stagger the reeds in clumps rooted on the high side.
function rushes(g,x,y,seed){
  const rand=randomFrom(seed);
  for(let i=0;i<32;i++){
    const u=x+rand()*73,v=y+rand()*13,h=10+rand()*44,d=rand()*28-14;
    line(g,[[u,v],[u+d*.25,v-h*.6],[u+d,v-h]],i%2?'#244930':'#507336',2);
    line(g,[[u,v],[u+d*.2,v-h*.53],[u+d*.8,v-h*.76]],'#a0ae56',1);
    if(i%5===0)line(g,[[u+d*.8,v-h+6],[u+d,v-h-3]],'#8d4825',3);
  }
}

export function landing(g,skiff){
  const rand=randomFrom(709);
  for(let row=-2;row<=2;row++){
    for(let x=-92+18*(row&1);x<1760;x+=36){
      g.save();g.translate(x,laneAt(x));
      g.transform(1,(laneAt(x+18)-laneAt(x-18))/36,0,1,0,0);
      block(g,-18,row*21-10,37,22,'ford',rand);
      g.restore();
    }
  }
  const north=x=>54+16*Math.sin(x/89)+9*Math.cos(x/38);
  const south=x=>611+20*Math.sin(x/77)+13*Math.cos(x/50);
  bank(g,-60,1720,x=>[-196,north(x)],19);
  bank(g,-60,1720,x=>[south(x),780],23);
  for(const x of [15,333,429,748,989,1061,1432])rushes(g,x,north(x)-22,x);
  for(const x of [37,128,449,731,823,1167,1484])rushes(g,x,south(x)+27,x);
  // Wheel tracks between the stone approach and the two landing points.
  for(const x of [198,1256]){
    const end=north(x);
    for(let y=-158;y<end;y+=2){
      const bend=x+Math.sin((y-end)/90)*49;
      for(let j=-24;j<=24;j++){
        const d=j+rand()*5;
        if(Math.abs(d)>19+rand()*6)continue;
        g.fillStyle=Math.abs(d)>11&&Math.abs(d)<16?'#77603e':'#b39c69';
        g.globalAlpha=.35+rand()*.56;
        g.fillRect(bend+j*2,y,3,3);
      }
    }
    g.globalAlpha=1;
  }
  // West ferry: a mooring spur on the east side. The opposite bank has a simple stair landing.
  function deck(x,y,w,h){
    g.fillStyle='#241b1a';g.fillRect(x,y,w,h+7);
    for(let j=0;j<h;j+=10){
      g.fillStyle=tint(g,x,y,x+w,y,'#66402b','#ac7448','#925831','#553323');
      g.fillRect(x,y+j,w,9);
      for(let k=0;k<9;k++){
        const u=x+rand()*(w-15);
        g.fillStyle=k%3?'#4e2a2180':'#f1b27585';
        g.fillRect(u,y+j+rand()*8,rand()*15,1);
      }
      for(const u of [x+4,x+w-4])ellipse(g,ink,u,y+j+4,1,1);
    }
  }
  for(const x of [198,1256]){
    const foot=laneAt(x)-laneHalf+36;
    wash(g,x,foot/2+40,90,foot*.76,'#102137e8');
    deck(x-42,38,84,foot-38);
    if(x===198){
      for(const u of [x-39,x+39]){
        g.fillStyle='#513422';g.fillRect(u-4,92,8,54);
      }
      deck(x+39,85,113,50);
      deck(x-84,16,168,80);
      // A reed awning, lashed directly to the four wharf piles.
      for(const u of [x-66,x+66]){
        line(g,[[u,90],[u,13]],ink,11);
        line(g,[[u-2,87],[u-2,13]],'#aa6638',4);
        for(let j=0;j<4;j++)line(g,[[u-6,65+j*2],[u+6,65+j*2]],'#d3b673',1);
      }
      for(let j=0;j<3;j++)for(let i=-82;i<=82;i++){
        const u=x+i,v=17+j*10+rand()*5-Math.abs(i)*.09;
        line(g,[[x+i*.81,v-26],[u,v]],['#704326','#936430','#a97940','#b78c4a','#d1ac61'][Math.floor(rand()*5)],2);
        line(g,[[u,v],[u,v+3]],'#51311f',2);
      }
      line(g,[[x-72,-11],[x+72,-11]],'#503826',6);
      for(const d of [-1,1])lantern(g,x+66*d,57,'#ff7931');
      at(g,x+129,169,.74,()=>skiff(g));
      for(const [dx,u] of [[60,74],[147,178]]){
        line(g,[[x+dx,119],[x+dx,137]],ink,8);
        ellipse(g,'#d29a59',x+dx,117,5,3);
        line(g,[[x+dx,122],[x+dx+3,143],[x+u,154]],'#d9b371',2);
      }
    }else{
      for(let i=0;i<6;i++){
        g.fillStyle='#343939';g.fillRect(x-52,29+i*8,104,8);
        g.fillStyle='#929784';g.fillRect(x-52,29+i*8,104,5);
      }
    }
    for(const d of [-1,1]){
      const u=x+d*41,start=x===198?144:78;
      for(const lift of [4,18]){
        line(g,[[u,start-lift],[u,foot-lift]],ink,7);
        line(g,[[u,start-lift],[u,foot-lift]],'#ae7342',4);
      }
      for(let j=0;j<=4;j++){
        const y=start+(foot-start)*j/4;
        g.fillStyle='#422922';g.fillRect(u-6,y-25,12,30);
        g.fillStyle='#92532d';g.fillRect(u-4,y-24,4,27);
        ellipse(g,'#e2b670',u,y-25,7,3);
      }
      lantern(g,u,foot-22,'#ff8041');
    }
  }
  for(let i=0;i<86;i++){
    const x=i*19;
    for(const d of [-1,1]){
      const y=laneAt(x)+d*(laneHalf+rand()*9);
      if(Math.abs(x-198)>62&&Math.abs(x-1256)>62)drawShorePlants(g,x,y,.38+rand()*.33,i+3);
    }
  }
}

export function moonGarden(g){
  at(g,480,330,1,()=>{
    g.scale(1,.634);
    for(let i=0;i<3;i++){
      g.save();g.rotate(-TAU/4+i*TAU/3);
      const ribbon=sample(64,t=>{
        const a=t*1.46,r=87+272*t;
        return [Math.cos(a)*r,Math.sin(a)*r];
      });
      for(const [w,c] of [[14,'#344475'],[10,'#be9b6b'],[7,'#304473'],[2,'#bddfff']])line(g,ribbon,c,w);
      for(const k of [22,39,54])cloudMark(g,...ribbon[k],24,gold);
      g.restore();
    }
    for(const [r,c] of [[136,ink],[132,gold],[129,'#344571'],[118,pearl],[115,'#152542']])
      ellipse(g,c,0,0,r,r);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      arc(g,0,0,123,123,a+.02,a+.22,i%3?gold:pearl,3);
    }
    wash(g,-21,12,112,108,'#80b4ffc4');
    ellipse(g,'#fff0af',0,0,92,92);
    ellipse(g,'#d6f6ff',0,0,88,88);
    ellipse(g,'#162848',23,-18,72,72);
    for(let i=0;i<6;i++)cloudMark(g,39-i*13,38+i*6,16,pearl);
  });
}
