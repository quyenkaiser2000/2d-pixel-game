import {ellipse,polygon,randomFrom} from '../engine/pixels.js';
import {dab} from './tong-mon/grove-tree-art.js';
import {outline} from './tong-mon/inlay-art.js';
import {smallSprite} from './tong-mon/static-sprite.js';

const jade=['#1e3945','#30625d','#579584','#95c9ae'];
const sage=['#263e55','#3c6171','#6792a4','#acd9df'];
const straw=['#4c4950','#7d6954','#baa371','#e6d5a6'];

function leaf(g,x,y,dx,dy,c) {
  const tip=[x+dx,y+dy],mid=[x+dx*.49,y+dy*.49];
  const edge=[mid[0]+dy*.28,mid[1]-dx*.28];
  polygon(g,c[0],[[x,y],edge,tip,[mid[0]-dy*.28,mid[1]+dx*.28]]);
  polygon(g,c[2],[[x,y],edge,tip]);
  dab(g,mid[0]-.5,mid[1]-.75,1.2,.68,c[3]);
}

function rime(g,x,y,width) {
  dab(g,x-width*.5,y,width,1.25,'#749ebc');
  dab(g,x-width*.51,y-.64,width,.9,'#c1dfef');
  dab(g,x-width*.44,y-1.16,width*.71,.91,'#f6ffff');
}

function shrub(g,id) {
  const rnd=randomFrom(id*17389+481),c=id%2?jade:sage;
  const bare=id%4===0;
  for(const i of [-2,0,2,-1,1]) {
    const x=i*4.2+rnd()*4-2,y=-9+Math.abs(i)*1.62-rnd()*5.8;
    const side=Math.sign(x);
    const fork=[x*.52+side*(rnd()-.7)*3,y*(.35+rnd()*.25)],u=x*.47+side*3,v=y*.72;
    const stem=[[i,0],fork,[x*.83+(rnd()-.5)*2,y*.75],[x,y]];
    if(bare) {
      outline(g,[[x,y],[x-side*1.64,y-1],[x-side*2,y-3.3]],'#624544',.59,false);
      outline(g,[stem[2],[x+side*2,y-.6]],'#755145',.57,false);
    }
    outline(g,stem,'#362e40',1.23,false);
    outline(g,stem.map(([a,b])=>[a-.31,b-.32]),'#936956',.72,false);
    outline(g,[fork,[u,v]],'#5a4141',.96,false);
    if(!bare) {
      leaf(g,u,v,side*(2+rnd()*2),-.7-rnd()*2,c);
      leaf(g,u,v,side*1.6,-3.8,c);
      leaf(g,x,y,-3,-2.4,c);
      leaf(g,x,y,2.9,-3,c);
      leaf(g,x,y,3.7,.42,c);
      leaf(g,...fork,side*(3+rnd()*2),-2.4,c);
      leaf(g,...fork,-side*1.7,-3.3,c);
      leaf(g,x,y,-1-rnd(),-3-rnd(),c);
    }
    if(id%3!==2 && rnd()>.28) {
      for(const dx of [-1,1]) {
        const a=x+dx,b=y+rnd()*1.6;
        ellipse(g,'#622b3c',a,b,1.39,1.42);
        ellipse(g,'#d94d41',a-.2,b-.24,1.08,.94);
        dab(g,a-.7,b-.83,.76,.7,'#ffcca3');
      }
    }
    if(rnd()>.31) rime(g,x,y-(bare?.43:1.64),bare?1.85:3.44);
    if(!bare && i && rnd()>.35) rime(g,u+side*2,v-1.72,2.6);
  }
  for(let i=-3;i<=3;i++) leaf(g,i*1.29,-.42,i*1.89,-3-rnd()*3,c);
  rime(g,-3,-1,5.7);
  rime(g,2,.2,4.8);
}

function tuft(g,id) {
  const rnd=randomFrom(389+id*19471),c=[sage,straw,jade][id%3];
  for(let i=-5;i<=5;i++) {
    const base=i*.73,tip=i*1.9+rnd()*3-1.5;
    const h=8+rnd()*4-Math.abs(i)*1.09;
    const joint=[base+.33*(tip-base),-h*.68];
    polygon(g,c[0],[[base-.93,0],[joint[0]-.6,joint[1]],[tip,-h],
      [joint[0]+.68,joint[1]],[base+.86,0]]);
    outline(g,[[base,-.7],joint,[tip,-h]],c[i%2?2:3],.83,false);
    if(i%3===0 && id%2) {
      dab(g,tip-.5,-h-2,.88,2.92,c[2]);
      for(let j=0;j<3;j++) {
        const x=tip+(j%2?.12:-1.12);
        dab(g,x,-h-j-1,1.6,1.95,c[1]);
        dab(g,x-.3,-h-j-1.2,1.1,1.1,c[3]);
      }
      rime(g,tip,-h-2.5,1.88);
    } else if(rnd()>.5) dab(g,tip-.5,-h-.26,1,1.7,'#f8ffff');
  }
  for(let i=-1;i<=1;i++) {
    leaf(g,i*2,0,i*4,-2-rnd()*2,c);
    rime(g,i*3,-rnd(),2.6);
  }
}

// Wind shears only the cached shoots. Shadows stay on the ground at the
// depth-sorted anchor, even during the recoil from a sword strike.
function brush(paint,radius,flex) {
  const sprites=Array.from({length:8},(_,id)=>smallSprite(38,22,4,g=>paint(g,id)));
  return (g,{x,y,size},bend)=>{
    const key=Math.imul(Math.floor(x),37)+Math.imul(Math.floor(y),71);
    g.save();
    g.translate(x,y);
    g.scale(size,size);
    ellipse(g,'#4569873e',2,.52,radius,radius*.24);
    ellipse(g,'#354d6d57',0,0,radius*.56,radius*.14);
    g.transform(1,0,-bend*flex,1,0,0);
    sprites[key&7](g,0,0);
    g.restore();
  };
}

export const drawWinterShrub=brush(shrub,11,.88);
export const drawWinterTuft=brush(tuft,7,1.24);
