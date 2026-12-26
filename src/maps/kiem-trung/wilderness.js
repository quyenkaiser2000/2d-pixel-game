import {buriedBlade} from './swordsmith.js';
import {causeway} from './causeway.js';
import {paintPatch} from './meadow.js';
import {paintMound} from './necropolis.js';
import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {paintAltar} from './altar.js';
import {paintSpring} from './spring.js';
import {cols,cell,rows,valley,forest,crossing,onCourt,landscape,altar,forge,tomb,gates,inArena,pool} from './layout.js';
import {heightAt,project,rise} from './elevation.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const heat=(x,y)=>Math.abs(x-forge[1])+1.15*Math.abs(y-forge[2]+34)<538+200*field(x/96,y/79,66);

// Northern sockets, measured from the centres of the five clearings.
export const relics=[
  [valley,718,-486,-.29,301,22,58],
  [forest,-1090,-288,-.26,326,20,67],[forge,-668,-312,-.21,289,27,53],
  [tomb,-1136,-126,-.23,312,16,62],[crossing,524,-318,.38,264,24,44]
].map(([site,dx,dy,...shape])=>[site[1]+dx,site[2]+dy,...shape]);

// Small talus fans gather where a fissure meets the ground. Keep the
// outer face and the walkable strip clear between clusters.
function debris(g,x,y,rand,arid){
  if(arid&&rand()<.07){
    g.save();g.translate(x,y);g.rotate(rand()*2-1);
    polygon(g,'#63372d',[[-4,0],[-3,-22],[4,-17],[3,0]]);
    line(g,[[-3,0],[-3,-21],[3,-17]],'#956344',2);
    line(g,[[-8,-11],[7,-10]],'#795336',3);g.restore();
  }else for(let i=0;i<3;i++){
    const u=x+rand()*24-12,v=y+rand()*14-7,r=1+rand()*(i?5:10);
    const h=r*(.27+rand()*.3);
    ellipse(g,'#12142377',u+1,v+1,r+2,h+.7);
    const top=[[u-r,v-h*.2],[u-r*.42,v-h],[u+r*.5,v-h*.87],[u+r,v],[u-r*.15,v+h*.35]];
    polygon(g,'#222d38',lower(top,h*.56));
    polygon(g,arid?'#746254':i%2?'#566465':'#515865',top);
    line(g,top.slice(0,3),arid?'#b79873':'#87958f',.9);
  }
}

export function details(g,left,top,span){
  const visible=(x,y,w,h)=>x+w>=left&&x-w<=left+span&&y+h>=top&&y-h<=top+span;
  const {margin,road,shore}=landscape();
  // Scatter in plan space, then lift each root. Use the same lattice in all
  // tiles, including the strip below the tile that can project into view.
  for(let j=Math.floor((top-128)/32);j<=(top+span+rise+180)/32;j++){
    for(let i=Math.floor((left-148)/42);i<=(left+span+148)/42;i++){
      const rand=randomFrom(i*39719+j*67337);
      const x=i*42+Math.floor(rand()*41),v=j*32+Math.floor(rand()*31);
      const k=Math.round(v/cell)*cols+Math.round(x/cell);
      const lift=heightAt(x,v),y=v-lift;
      if(margin[k]>71&&visible(x,y,71,53)&&road[k]>78&&shore[k]<-10){
        if(inArena(x,v)){
          const seam=[[x,y]];
          for(let n=1;n<6;n++)seam.push([x+n*6+rand()*10,y+n*3+rand()*9]);
          line(g,lower(seam,2),"#85909a55",2);line(g,seam,"#181e2e",2);
          if(rand()<.32){
            g.save();g.translate(x,y);g.rotate(rand()*3);
            polygon(g,"#242534",[[-15,3],[-8,-4],[18,-3],[13,4]]);
            polygon(g,"#97847c",[[-14,2],[-8,-3],[17,-2],[10,0]]);
            line(g,[[-10,1],[13,-1]],"#d2b48d",1);g.restore();
          }
          continue;
        }
        const patch=field(x/110,v/65,85);
        if(Math.hypot(x-forge[1],(v-forge[2]+34)*1.15)<390+rand()*140){
          if(!onCourt(x,v,36)){
            wash(g,x,y,33+rand()*20,13+rand()*10,'#100e1aa8');
            for(let j=0;j<18;j++){
              const u=x+rand()*42-21,v=y+rand()*19-9;
              pixel(g,u,v,2+rand()*4,2+rand()*2,j%3?'#181521':'#51424a');
              if(rand()<.11)pixel(g,u,v,2,1.5,'#ee7736');
            }
          }
          continue;
        }
        if(onCourt(x,v,24))continue;
        if(patch>=.46&&heat(x,v)&&rand()<.23){
          wash(g,x,y,44,20,'#d7362042');
          line(g,[[x-14,y+3],[x-2,y-2],[x+5,y+1],[x+15,y-4]],'#f9823075',1);
        }
        paintPatch(g,x,v,rand);
      }
    }
  }
  for(let v=Math.floor(top/16)*16-32;v<=top+span+rise+32;v+=16)for(let u=Math.floor(left/16)*16-32;u<=left+span+32;u+=16){
    const rand=randomFrom(Math.imul(u,37871)^Math.imul(v,43217)^5177);
    const x=u+rand()*16,y=v+rand()*16,k=Math.round(y/cell)*cols+Math.round(x/cell);
    if(k<0||k>=rows*cols||margin[k]<13||margin[k]>70||road[k]<76||shore[k]>-15||onCourt(x,y,56))continue;
    if(field(x/88,y/48,803)+rand()*.35<.67+margin[k]*.0025)continue;
    if(rand()<.23){paintPatch(g,x,y,rand,true);continue;}
    const drySide=Math.hypot(x-valley[1],(y-valley[2])*1.5)<994||heat(x,y);
    debris(g,...project(x,y),rand,drySide);
  }
  relics.forEach(([x,y,...shape],i)=>{
    const foot=y-heightAt(x,y);
    if(visible(x,foot-132,210,226))buriedBlade(g,[x,foot,...shape],i);
  });
  for(const side of [-1,1]){
    const [x,y]=project(gates[1].x+side*364,gates[1].y+8);
    if(visible(x,y-45,110,134))buriedBlade(g,[x,y,.16*side,167,11,31],5);
  }
  causeway(g,visible);
  function stamp(x,y,w,h,paint){
    const lift=heightAt(x,y);
    if(!visible(x,y-lift,w,h))return;
    g.save();g.translate(0,-lift);paint(g);g.restore();
  }
  stamp(tomb[1],tomb[2]-484,300,200,paintMound);
  stamp(altar.x,altar.y,565,360,paintAltar);
  stamp(pool.x,pool.y,560,600,paintSpring);
}
