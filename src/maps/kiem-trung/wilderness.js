import {paintMound} from './necropolis.js';
import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,wash} from '../tong-mon/inlay-art.js';
import {field} from '../tong-mon/terrain-field.js';
import {paintAltar} from './altar.js';
import {paintSpring} from './spring.js';
import {cols,cell,rows,valley,forest,crossing,onCourt,landscape,altar,forge,tomb,lock,sealY,pool,paths,roadRadius,fork} from './layout.js';

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const lower=(p,h)=>p.map(([x,y])=>[x,y+h]);
const select=(a,rand)=>a[Math.floor(rand()*a.length)];
const heat=(x,y)=>Math.abs(x-forge[1])+1.15*Math.abs(y-forge[2]+34)<538+200*field(x/96,y/79,66);
const shale=['#768798','#697685','#637586','#758291','#637082'];
const russet=['#997777','#806266','#786261','#705659'];
const quartz=['#7885a0','#616d83','#566983','#505978'];
const fern=['#123d3b','#206055','#4d8c69','#8ab977'];
const dry=['#422733','#75372d','#984931','#bc763c'];
const straw=['#403436','#695341','#958064','#bd9969'];
const iris=['#1c3147','#264965','#51779b','#86aab5'];

// Shared cross sections meet exactly at every joint. Split long runs into
// courses, retaining the exact first and last sections at the stair feet.
function sections(route){
  const rows=[route[0]];
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i-1],[u,v]=route[i];
    const count=Math.max(1,Math.round(Math.hypot(u-x,v-y)/29));
    for(let j=1;j<=count;j++)rows.push([x+(u-x)*j/count,y+(v-y)*j/count]);
  }
  return rows.map(([x,y],i)=>{
    const [a,b]=rows[i-1]??rows[i],[u,v]=rows[i+1]??rows[i];
    const scale=roadRadius/Math.hypot(u-a,v-b);
    return {x,y,dx:(b-v)*scale,dy:(u-a)*scale};
  });
}
const roads=paths.map(sections);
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

function roundel(g){
  g.save();g.translate(fork[0],fork[1]);
  const r=fork[2],gold='#d9aa66',ink='#172639';
  for(const [radius,color] of [[r,ink],[r-3,'#8f9dac'],[r-17,ink],[r-20,gold],[r-23,'#34475c']]){
    ellipse(g,color,0,0,radius,radius);
  }
  for(let i=0;i<24;i++){
    g.rotate(Math.PI/12);
    line(g,[[0,-r+3],[0,-r+16]],ink,2);
    if(i%3===0)polygon(g,gold,[[0,-65],[6,-57],[0,-48],[-6,-57]]);
  }
  for(let i=0;i<16;i++){
    g.rotate(Math.PI/8);
    line(g,[[0,-65],[0,-60]],'#829698',2);
    if(i%2){
      polygon(g,'#52667a',[[0,-58],[7,-43],[0,-33],[-7,-43]]);
      line(g,[[0,-58],[-7,-43],[0,-35]],'#99aab8');
    }else{
      ellipse(g,ink,0,-80,5,5);ellipse(g,gold,0,-80,3,3);
    }
  }
  const blade=[[0,-55],[10,-32],[7,17],[32,10],[26,22],[5,27],[5,44],[0,53],[-5,44],[-5,27],[-26,22],[-32,10],[-7,17],[-10,-32]];
  polygon(g,gold,blade);outline(g,blade,ink,3);
  polygon(g,'#caf5ec',[[0,-50],[0,17],[-5,15],[-8,-31]]);
  polygon(g,'#598d99',[[0,-50],[8,-31],[5,15],[0,17]]);
  ellipse(g,ink,0,21,6,6);ellipse(g,'#8de3d8',0,21,4,4);
  g.restore();
}

function causeway(g,visible){
  for(const track of roads)for(let j=1;j<track.length;j++){
    const a=track[j-1],b=track[j],{x,y}=a;
    if(!visible(x,y,104,104))continue;
    const rand=randomFrom(7117+Math.floor(x)*239+Math.floor(y)*37);
    const at=(u,v)=>[x+(b.x-x)*u+v*(a.dx+(b.dx-a.dx)*u),y+(b.y-y)*u+v*(a.dy+(b.dy-a.dy)*u)];
    const tones=heat(x,y)?russet:x>tomb[1]-906&&y<tomb[2]+774?quartz:shale;
    const slab=(l,h)=>[at(0,l),at(1,l),at(1,h),at(0,h)];
    const bed=slab(-1,1);
    polygon(g,'#263448',bed);outline(g,bed,'#263448',1);
    const cuts=j%2?[-.81,0,.81]:[-.81,-.4,.4,.81];
    for(let k=1;k<cuts.length;k++)paving(g,at,cuts[k-1],cuts[k],rand,tones);
    for(const side of [-1,1]){
      const curb=slab(side*.82,side);
      polygon(g,'#465569',curb);
      polygon(g,'#68798c',lower(curb,-3));
      line(g,lower(curb.slice(0,2),-3),'#c3cbd0',1.5);
      line(g,lower(curb.slice(1,3),-3),'#344258',2);
      if(j%6===0){
        const [u,v]=at(.5,.91*side);
        ellipse(g,'#303747',u,v-3,4,4);ellipse(g,'#dfb674',u,v-3,2.5,2.5);
      }
    }
  }
  // Sloping retaining courses taper toward the foot of the altar.
  const top=altar.y+346,bottom=sealY-54;
  if(visible(altar.x,(top+bottom)/2,90,270)){
    for(const side of [-1,1]){
      const at=(y,d)=>[altar.x+side*(roadRadius+d),y];
      for(let i=0;i<18;i++){
        const y=top+(bottom-top)*i/18,end=y+(bottom-top)/18;
        const w=12+14*i/18;
        polygon(g,'#222d42',[at(y,0),at(y,w),at(end,w+1),at(end,0)]);
        polygon(g,i%2?'#546076':'#606d80',[at(y,0),at(y,9),at(end-2,9),at(end-2,0)]);
        line(g,[at(y,0),at(end,0)],'#bbc3c9',2);
        line(g,[at(y,9),at(y,w)],'#78859a',1.5);
      }
    }
  }
  if(visible(fork[0],fork[1],fork[2],fork[2]))roundel(g);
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

// Northern sockets, measured from the centres of the five clearings.
export const relics=[
  [valley,334,-534,-.29,301,22,58],
  [forest,-1210,-504,-.26,326,20,67],[forge,-732,-416,-.21,289,27,53],
  [tomb,-1120,-462,.18,312,16,62],[crossing,420,-358,.38,264,24,44]
].map(([site,dx,dy,...shape])=>[site[1]+dx,site[2]+dy,...shape]);

function buriedBlade(g,[x,y,angle,height,w,reach],i){
  const rand=randomFrom(662+i),h=height-80;
  g.save();g.translate(x,y);g.rotate(angle);
  // A jagged fracture in the valley, a half-buried blade at the eastern tomb.
  if(i===0){
    const edge=[[-w,-h+38],[-8,-h+52],[2,-h+41],[5,-h+56],[w,-h+49]];
    line(g,edge,'#f5cd95',4);
    g.beginPath();
    for(const [u,v] of [...edge,[w,6],[-w,6]])g.lineTo(u,v);
    g.clip();
  }else if(i===4){
    g.beginPath();g.rect(-reach-20,-height-10,2*reach+40,height+10);g.clip();
    g.translate(0,height*.5);
  }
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
      const colors=Math.hypot((x-valley[1])/930,(y-valley[2])/580)<1.08?straw:heat(x,y)?dry:y<lock[2]+204||x>tomb[1]-756&&y<tomb[2]+894?iris:fern;
      if(margin[k]>71&&visible(x,y,71,53)&&road[k]>78&&shore[k]<-10){
        if(y<altar.y+560&&Math.abs(x-altar.x)<1100){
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
        const patch=field(x/110,y/65,85);
        if(Math.hypot(x-forge[1],(y-forge[2]+34)*1.15)<390+rand()*140){
          if(!onCourt(x,y,36)){
            wash(g,x,y,33+rand()*20,13+rand()*10,'#100e1aa8');
            for(let j=0;j<18;j++){
              const u=x+rand()*42-21,v=y+rand()*19-9;
              pixel(g,u,v,2+rand()*4,2+rand()*2,j%3?'#181521':'#51424a');
              if(rand()<.11)pixel(g,u,v,2,1.5,'#ee7736');
            }
          }
          continue;
        }
        if(patch<.37)continue;
        if(colors===dry&&rand()<.23){
          wash(g,x,y,44,20,'#d7362042');
          line(g,[[x-14,y+3],[x-2,y-2],[x+5,y+1],[x+15,y-4]],'#f9823075',1);
        }
        for(let n=0;n<patch*3;n++){
          herb(g,x+rand()*33-16,y+rand()*16-8,5+rand()*9,colors,rand,colors!==straw&&patch>.73&&rand()<.17);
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
    if(visible(blade[0],blade[1]-165,210,200))buriedBlade(g,blade,i===0?0:i+1);
  });
  for(const [dx,dy,angle,h,w] of [[-395,-28,-.29,159,11],[-453,98,.17,142,8],[399,64,.23,168,10],[465,-56,-.19,130,8]]){
    const x=lock[1]+dx,y=lock[2]+dy;
    if(visible(x,y-65,110,118))buriedBlade(g,[x,y,angle,h,w,31],3);
  }
  causeway(g,visible);
  if(visible(tomb[1],tomb[2]-484,300,200))paintMound(g);
  if(visible(altar.x,altar.y,565,360))paintAltar(g);
  if(visible(pool.x,pool.y,560,600))paintSpring(g);
}
