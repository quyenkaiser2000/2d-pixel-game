import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {surveyRoad} from '../snow-road-art.js';
import {paintAltar} from './altar.js';
import {paintSpring} from './spring.js';
import {cols,cell,rows,valley,forest,crossing,onCourt,landscape,altar,forge,tomb,spring,lock,pool,paths,kindAt,WATER} from './layout.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const select=(a,rand)=>a[Math.floor(rand()*a.length)];
const heat=(x,y)=>Math.abs(x-forge[1])+1.15*Math.abs(y-forge[2]+34)<538+200*field(x/96,y/79,66);
const shale=['#55677b','#697685','#637586','#516171','#637082'];
const russet=['#6e565c','#806266','#786261','#705659'];
const quartz=['#56637c','#616d83','#566983','#505978'];
const fern=['#123d3b','#206055','#4d8c69','#8ab977'];
const dry=['#422733','#75372d','#984931','#bc763c'];
const iris=['#1c3147','#264965','#51779b','#86aab5'];

// Round the bends in the same plane as the stone courts. Two neighbouring
// courses share their end section so there are no seams at a turn.
function bend(route){
  const out=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const [x,y]=route[i];
    const approach=([u,v])=>{
      const f=Math.min(.4,64/Math.hypot(u-x,v-y));
      return [(u-x)*f,(v-y)*f];
    };
    const [a,b]=approach(route[i-1]),[c,d]=approach(route[i+1]);
    for(let j=0;j<=8;j++){
      const f=(1-j/8)**2,h=(j/8)**2;
      out.push([x+a*f+c*h,y+b*f+d*h]);
    }
  }
  return [...out,route.at(-1)];
}

// The two paths on either side of the spring meet on open ground, unlike
// the other junctions that are hidden under a terrace.
const routes=paths.filter(p=>p[0][0]!==spring[1]).map(p=>p.at(-1)[0]===spring[1]?
  [...p,...paths.find(r=>r[0][0]===spring[1]).slice(1)]:p);
const roads=routes.map(p=>surveyRoad(bend(p),()=>34));
function paving(g,at,lo,hi,rand,tones){
  const p=(u,v)=>at(.025+.947*u,lo+(hi-lo)*(.018+.964*v));
  const chip=.06+rand()*.17;
  const rim=[p(0,chip),p(.12,0),p(.93,0),p(1,.08),p(1,.84),p(.88,1),p(chip,1),p(0,.94)];
  polygon(g,'#182335',lower(rim,2));
  polygon(g,select(tones,rand),rim);
  const [x,y]=p(.5,.5);
  for(let j=0;j<8;j++){
    const a=rim[j],b=rim[(j+1)%8];
    const lit=a[1]+b[1]-2*y+(a[0]+b[0]-2*x)*.45<0;
    if(lit&&j%2)polygon(g,'#e0ffff19',[a,b,[(a[0]+x)*.5,(a[1]+y)*.5]]);
    line(g,[a,b],lit?'#bedce192':'#2832448e',1);
  }
  if(rand()>.64){
    const fault=[p(0,.43),p(.32,.29),p(.44,.4),p(.6,.34)];
    line(g,lower(fault,1),'#95b7bd9c');
    line(g,fault,'#1b2738a8');
  }
  for(let i=0;i<4;i++)pixel(g,...p(.12+rand()*.77,.12+rand()*.77),rand()*2+1,1,i%2?'#1b273862':'#d0dbdf53');
}

function causeway(g,visible){
  for(const track of roads)for(let j=0;j<track.length-2;j+=2){
    const a=track[j],b=track[j+2],{x,y}=a;
    if(!visible(x,y,88,68))continue;
    const rand=randomFrom(7117+Math.floor(x)*239+Math.floor(y)*37);
    const exposed=field(x/125,y/95,291);
    const bank=Math.hypot((x-pool.x)/pool.rx,(y-pool.y)/pool.ry);
    const w=(31+exposed*13)*Math.max(.56,Math.min(1,(bank-1)*3.6));
    const at=(u,v)=>{
      const [ax,ay]=a.point(0,a.drift+w*v),[bx,by]=b.point(0,b.drift+w*v);
      return [ax+u*(bx-ax),ay+u*(by-ay)];
    };
    const tones=heat(x,y)?russet:x>tomb[1]-906&&y<tomb[2]+774?quartz:shale;
    const cuts=j%4?[-1,0,1]:[-1,-.45,.48,1];
    for(let k=1;k<cuts.length;k++){
      if(bank>1.72&&exposed<.32&&rand()<.31)continue;
      if(bank<1.4&&kindAt(...at(.5,(cuts[k-1]+cuts[k])*.5))===WATER)continue;
      paving(g,at,cuts[k-1],cuts[k],rand,tones);
    }
    for(const s of [-1,1]){
      if(exposed>.43){
        const edging=[at(0,s*1.03),at(1,s*1.03),at(.96,s*1.22),at(.05,s*1.22)];
        polygon(g,'#1e283c',lower(edging,2));
        polygon(g,'#435066',edging);
        line(g,edging.slice(0,2),'#b19066');
        line(g,edging.slice(2),'#798192');
      }
      if(rand()<.54){
        const [u,v]=at(rand(),s*1.2);
        for(let n=0;n<6;n++){
          const dx=u+rand()*16-8,dy=v+rand()*8-4;
          ellipse(g,'#172c35ae',dx,dy,3,2);
          ellipse(g,tones===russet?'#844836':n%2?'#386251':'#617e5e',dx,dy-1.2,2,1);
        }
      }
    }
  }
}

function herb(g,x,y,h,colors,rand,bloom){
  ellipse(g,'#10192b80',x,y+1,h*.86,h*.21);
  for(let k=-4;k<=4;k++){
    const length=h*(.46+rand()*.58),u=x+k*.8,v=y+rand()*3-2;
    const dx=length*k*.23,dy=length*(1-Math.abs(k)*.11);
    const tip=[u+dx,v-dy],mid=[u+dx*.39-1.6,v-dy*.71];
    polygon(g,colors[k%2?1:0],[[u-1,v],mid,tip,[mid[0]+3,mid[1]+2],[u+1,v]]);
    line(g,[mid,tip],colors[2+k%2],.82);
    if(bloom&&k%3===0){
      const [a,b]=tip;
      ellipse(g,colors===iris?'#a699de':colors===dry?'#df6b38':'#93dbe0',a,b,2,1.8);
      pixel(g,a-1,b-1,1,1,'#fff7c6');
    }
  }
}

// Northern sockets, measured from the centres of the six clearings.
export const relics=[
  [valley,334,-534,-.29,301,22,58],[spring,-300,-578,.23,274,17,45],
  [forest,-622,-504,-.26,326,20,67],[forge,110,-466,-.21,289,27,53],
  [tomb,-230,-426,.18,312,16,62],[crossing,420,-358,.38,264,24,44]
].map(([site,dx,dy,...shape])=>[site[1]+dx,site[2]+dy,...shape]);

function buriedBlade(g,[x,y,angle,height,w,reach],i){
  const rand=randomFrom(662+i),h=height-80;
  g.save();g.translate(x,y);g.rotate(angle);
  const metal=(p,c)=>{polygon(g,c,p);outline(g,p,'#171e2a',2);};
  const sweep=[-18,15,-29,6,26,-10][i];
  const steel=['#879297','#7394a1','#83919e','#ab8b75','#78859d','#999799'][i];
  metal([[-w*.63,0],[-w,-h],[w,-h],[w*.67,0]],'#35404d');
  polygon(g,steel,[[-w*.63,0],[-w,-h],[0,-h],[0,-19]]);
  line(g,[[-w*.6,-5],[-w+2,-h]],'#dfd4b7',3);
  line(g,[[0,-19],[0,-h]],'#1d2835',5);
  for(let n=0;n<65;n++){
    const u=(rand()-.5)*w*1.46,v=-rand()*h;
    polygon(g,n%3?'#804332':'#c07441',[[u,v],[u+rand()*6,v-3],[u+2,v+rand()*21],[u-3,v+6]]);
  }
  // A recessed fuller, chased shoulders and broken bands of bronze.
  for(const side of [-1,1]){
    g.save();g.scale(side,1);
    line(g,[[1,-24],[5,-h+52],[w-4,-h+28]],'#242637',4);
    line(g,[[1,-45],[5,-h+52],[w-4,-h+28]],'#b99461',1.4);
    for(let j=0;j<=i%3;j++){
      const v=-h+21+j*8;
      line(g,[[0,v+14],[w-2,v]],'#251e2a',5);
      line(g,[[0,v+14],[w-2,v]],'#ce9254',2);
    }
    g.restore();
  }
  g.translate(0,-h);
  metal([[-8,0],[-6,-68],[7,-68],[9,0]],'#532e2c');
  for(let j=0;j<8;j++)line(g,[[-7,-10-j*7],[7,-15-j*7]],j%2?'#bd8653':'#764938',4);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    metal([[0,-13],[reach*.6,-6],[reach,-sweep-10],[reach-6,8-sweep],[w,12],[0,18]],'#804731');
    line(g,[[0,-12],[reach*.6,-5],[reach-2,-sweep-9]],'#e2b475',3);
    line(g,[[9,5],[reach*.62,1],[reach-9,-sweep]],'#c3874b',2);
    for(let j=1;j<5;j++){
      const t=j/6,u=reach*t,v=2-sweep*t*t;
      ellipse(g,'#332630',u,v,3,3);ellipse(g,'#dca860',u-1,v-1,1.6,1.6);
    }
    g.restore();
  }
  for(const [v,r] of [[-68,11+i],[0,17]]){
    metal([[0,v-r],[r,v],[0,v+r],[-r,v]],'#c48748');
    polygon(g,'#343442',[[0,v-r*.66],[r*.62,v],[0,v+r*.66],[-r*.62,v]]);
    line(g,[[-4,v],[0,v-6],[4,v]],'#ffcf86',2);
  }
  g.restore();
  for(let j=0;j<10;j++){
    const u=x+(rand()-.5)*w*2,v=y+rand()*9;
    polygon(g,'#293442',[[u-11,v],[u-6,v-14*rand()],[u+9,v-4],[u+13,v+4]]);
    line(g,[[u-11,v],[u-5,v-7],[u+4,v-5]],'#7d8181');
  }
}

function debris(g,x,y,rand){
  const straw=['#584336','#876643','#b7955c','#e0bd80'];
  if(rand()<.31)herb(g,x,y,8+rand()*9,straw,rand,false);
  else if(rand()<.055){
    g.save();g.translate(x,y);g.rotate(rand()*2-1);
    polygon(g,'#63372d',[[-4,0],[-3,-22],[4,-17],[3,0]]);
    line(g,[[-3,0],[-3,-21],[3,-17]],'#956344',2);
    line(g,[[-8,-11],[7,-10]],'#795336',3);g.restore();
  }else for(let i=0;i<5;i++){
    const u=x+rand()*15-7,v=y+rand()*8-4,r=1+rand()*5;
    polygon(g,'#252837',[[u-r,v],[u,v-r],[u+r,v],[u+r*.5,v+r*.48]]);
    polygon(g,i%2?'#908778':'#727784',[[u-r,v],[u,v-r*.87],[u+r*.65,v-1]]);
  }
}

export function details(g,left,top,span){
  const visible=(x,y,w,h)=>x+w>=left&&x-w<=left+span&&y+h>=top&&y-h<=top+span;
  const {margin,road,shore}=landscape();
  for(let j=Math.floor((top-128)/32);j<=(top+span+180)/32;j++){
    for(let i=Math.floor((left-148)/42);i<=(left+span+148)/42;i++){
      const rand=randomFrom(i*39719+j*67337);
      const x=i*42+Math.floor(rand()*41),y=j*32+Math.floor(rand()*31);
      const k=Math.round(y/cell)*cols+Math.round(x/cell);
      const colors=heat(x,y)?dry:y<lock[2]+204||x>tomb[1]-756&&y<tomb[2]+894?iris:fern;
      if(margin[k]>71&&visible(x,y,71,53)&&road[k]>43&&shore[k]<-10){
        const patch=field(x/110,y/65,85);
        if(patch<.37)continue;
        if(colors===dry&&rand()<.23){
          wash(g,x,y,44,20,'#d7362042');
          line(g,[[x-14,y+3],[x-2,y-2],[x+5,y+1],[x+15,y-4]],'#f9823075',1);
        }
        for(let n=0;n<patch*3;n++){
          herb(g,x+rand()*33-16,y+rand()*16-8,5+rand()*9,colors,rand,patch>.73&&rand()<.17);
        }
      }
    }
  }
  for(let v=top-32;v<=top+span+32;v+=16)for(let u=left-32;u<=left+span+32;u+=16){
    const rand=randomFrom(Math.imul(u,37871)^Math.imul(v,43217)^5177);
    const x=u+rand()*16,y=v+rand()*16,k=Math.round(y/cell)*cols+Math.round(x/cell);
    if(k<0||k>=rows*cols||margin[k]<6||margin[k]>46||road[k]<67||shore[k]>-15||onCourt(x,y,56))continue;
    debris(g,x,y,rand);
  }
  relics.forEach((blade,i)=>{
    if(visible(blade[0],blade[1]-165,210,200))buriedBlade(g,blade,i);
  });
  causeway(g,visible);
  if(visible(altar.x,altar.y,565,360))paintAltar(g);
  if(visible(pool.x,pool.y-65,380,275))paintSpring(g);
}
