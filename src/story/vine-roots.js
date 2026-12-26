import {ellipse,pixel,polygon,randomFrom} from '../engine/pixels.js';
import {smallSprite} from '../maps/tong-mon/static-sprite.js';
import {wash} from '../maps/tong-mon/inlay-art.js';
import {nest} from './vine-stage.js';

const bark=['#131c21','#272027','#40282a','#59372b','#795036','#996943','#b88a53','#d9ac68'];
const vine=['#0c2225','#12312b','#214332','#356039','#508340','#81a346','#b3c751','#e7dc76'];
const crisp={density:1,smooth:false};
const {sin,cos,round}=Math;

// Radius at each fork governs both silhouette and longitudinal grain.
function wood(g,path,seed,green=false){
  const palette=green?vine:bark;
  const points=[];
  let length=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-2]??path[0],b=path[i-1],c=path[i],d=path[i+1]??c;
    const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*1.5);
    for(let j=0;j<steps;j++){
      const t=j/steps;
      const [x,y]=[0,1].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))));
      const last=points.at(-1);
      if(last)length+=Math.hypot(x-last.x,y-last.y);
      const r=(b[2]+(c[2]-b[2])*t)*(1+.068*sin(length*.23+seed));
      points.push({x,y,r,length});
    }
  }
  // Back-to-front sections keep grooves following the bend even through a fork.
  for(const outline of [true,false])for(let i=0;i<points.length;i++){
    const {x,y,r,length:s}=points[i];
    const a=points[Math.max(0,i-2)],b=points[Math.min(points.length-1,i+2)];
    const angle=Math.atan2(b.y-a.y,b.x-a.x),nx=-sin(angle),ny=cos(angle);
    const radius=outline?r+1:r-.2;
    for(let d=-radius;d<=radius;d+=.62){
      const u=d/r;
      const grain=sin(18*u+seed+s*.062+1.4*sin(s*.098+u*3))+.5*sin(33*u-s*.12);
      const light=4.7-2.8*u*u-1.7*u*(ny+nx*.6)+grain*1.28+.53*sin(s*.16+seed);
      pixel(g,x+nx*d,y+ny*d,2,2,palette[outline?0:Math.min(7,Math.max(1,round(light)))]);
    }
  }
}

function moss(g,x,y,w,seed){
  const rand=randomFrom(seed);
  for(let i=0;i<w*1.65;i++){
    const u=x+(rand()-.5)*w,v=y+rand()*6+2*sin(u*.23),s=1+rand()*4;
    pixel(g,u,v,s,3,'#132d25');
    pixel(g,u,v-2,s,3,vine[2+Math.floor(rand()*3)]);
    pixel(g,u,v-3,s*.8,1,vine[5+Math.floor(rand()*2)]);
    if(rand()<.09)pixel(g,u,v-4,2,2,'#fff3ab');
  }
  for(let i=0;i<4;i++){
    const u=x+(rand()-.5)*w*.76,v=y+2,h=5+rand()*10;
    for(const d of [-1,1]){
      polygon(g,'#153f30',[[u,v],[u+d*9,v-h],[u+d*3,v-2]]);
      polygon(g,'#81ae49',[[u,v],[u+d*8,v-h],[u+d*3,v-4]]);
    }
  }
}

// The old heart of the marsh: a lightning-split bole, hollow on the water side.
function heart(g){
  for(const [i,path] of [
    [[-14,-35,19],[-45,-51,15],[-58,-79,9],[-83,-92,2]],
    [[-54,-63,9],[-48,-84,6],[-53,-103,1]],
    [[5,-27,21],[22,-52,14],[51,-62,9],[61,-87,2]],
    [[42,-60,8],[66,-59,5],[86,-72,.4]],
    [[-18,-24,22],[-50,-23,16],[-76,-7,10],[-106,-10,5],[-128,1,.4]],
    [[-72,-11,7],[-87,6,4],[-106,12,.4]],
    [[15,-32,18],[41,-20,15],[74,-28,8],[95,-10,6],[121,-3,.4]],
    [[68,-26,7],[87,-35,4],[105,-30,.4]]
  ].entries())wood(g,path,11+i);
  ellipse(g,'#14221e',0,-25,40,32);
  ellipse(g,'#081a20',0,-20,29,29);
  for(const d of [-1,1]){
    wood(g,[[d*11,-73,7],[d*17,-49,16],[d*32,-31,13],[d*40,-5,12],[d*69,9,6],[d*93,13,.5]],33+d);
    wood(g,[[d*31,-23,8],[d*24,-6,8],[d*33,13,5],[d*57,23,.5]],22+d);
    wood(g,[[d*42,-12,6],[d*62,-13,5],[d*76,-3,3],[d*99,-4,.3]],23+d);
    moss(g,d*51,-23,27,50+d);
  }
  wood(g,[[-32,-16,5],[-27,-38,8],[2,-54,8],[25,-42,6],[39,-32,.3]],42);
  moss(g,-10,-62,38,72);moss(g,-59,-47,19,65);moss(g,70,-33,22,29);
  moss(g,-38,-3,25,57);moss(g,39,-6,16,68);
  wash(g,0,-6,36,37,'#41eec077');
  // Water in the hollow, under hanging rootlets.
  for(const [y,w,c] of [[6,25,'#0e403e'],[8,22,'#19736a'],[9,16,'#40b49b'],[10,9,'#99f3c0']])
    ellipse(g,c,0,y,w,3);
  for(let i=-4;i<=4;i++){
    const u=i*5,v=-44+Math.abs(i)*2;
    const len=round(13+7*sin(i*3.3)+Math.abs(i)*3);
    pixel(g,u,v,1,len,'#36572d');
    for(let j=3;j<len;j+=4)pixel(g,u+(j%8===3?-2:0),v+j,3,2,'#669539');
  }
  moss(g,23,-48,19,174);
  moss(g,-76,-16,22,176);
  moss(g,6,-53,14,186);
  wood(g,[[-55,-11,4],[-74,1,3],[-108,3,2],[-118,16,.2]],49);
  wood(g,[[49,-12,4],[67,-2,3],[87,-5,2],[104,3,.2]],54);
}

// Irregular lateral runners, each attached to its own ledge.
const fans=[
  [46,231,[[[-113,-107,3],[-81,-101,14],[-53,-70,19],[-28,-44,14],[-28,-14,12],[6,-3,9],[32,17,5],[59,16,.4]],
    [[-32,-38,9],[-4,-32,7],[21,-13,4],[51,-9,.5]],[[-26,-16,9],[-35,8,6],[-21,29,4],[-26,48,.3]]]],
  [834,58,[[[67,-106,3],[44,-93,11],[41,-72,19],[28,-42,14],[1,-25,11],[-14,-2,8],[-46,7,5],[-68,0,.4]],
    [[26,-43,11],[35,-22,8],[23,2,6],[28,25,.4]],[[2,-26,6],[-32,-30,5],[-60,-14,.4]]]],
  [925,396,[[[116,-98,2],[83,-85,14],[57,-63,19],[21,-34,14],[11,-8,10],[-15,4,7],[-51,0,.4]],
    [[22,-35,10],[-3,-30,6],[-16,-14,5],[-45,-10,.4]],[[12,-5,8],[22,16,5],[5,36,.4]]]],
  [335,607,[[[-125,62,2],[-89,52,12],[-70,45,18],[-33,19,11],[-26,-6,8],[10,-13,6],[37,-5,.4]],
    [[-36,22,7],[4,15,5],[18,1,3],[45,4,.5]]]]
];
const sites=[[nest.x,nest.y],...fans].map(([x,y,paths],i)=>{
  const image=smallSprite(276,118,70,g=>{
    if(!paths)heart(g);
    else for(const [j,path] of paths.entries()){
      wood(g,path,i*51+j);
      const [u,v,r]=path[1];
      moss(g,u,v-r,r*2,73*i+j);
    }
    if(paths){
      const [u,v]=paths[0][2];
      moss(g,u,v-9,34,115+i);
      moss(g,u-12,v+3,19,152+i);
      for(const path of paths){
        const [a,b]=path.at(-2),[c,d]=path.at(-1);
        wood(g,[[a,b,2],[a-3,b+9,1.6],[c,d+9,.1]],a+59);
      }
    }
    const rand=randomFrom(335+i);
    for(const path of paths??[[[-104,12]],[[78,14]],[[-48,21]],[[45,21]],[[0,4]]]){
      const [u,v]=path.at(-1);
      for(let j=0;j<17;j++)pixel(g,u+rand()*23-15,v+rand()*6-2,2+rand()*8,1,j%4?'#286459a1':'#99dac48f');
    }
  },crisp);
  return {x,y,image,paths};
});

// Composite the submerged fan once so overlapping bark pixels never turn opaque.
const submerged=smallSprite(1180,412,412,g=>{
  for(const {x,y,paths} of sites){
    g.save();g.translate(x-480,y-320);
    for(const path of paths??[[[-109,9]],[[-48,19]],[[57,21]],[[105,0]]]){
      const [u,v]=path.at(-1),side=Math.sign(u);
      const drift=round(10*sin(u));
      wood(g,[[u-side*13,v-3,4],[u,v+3,4],[u+side*7,v+13,2],[u+side*(24+drift),v+19+drift,1],[u+side*(34+drift),v+24+drift,.1]],u,true);
    }
    g.restore();
  }
},crisp);

export function rootBeds(g){
  g.save();
  g.globalAlpha=.29;
  submerged(g,480,320);
  g.restore();
  for(const {x,y,paths} of sites){
    wash(g,x,y,paths?69:123,27,'#061e22e8');
    for(const path of paths??[[[-69,10],[0,0],[79,11]]]){
      for(const [u,v] of path)wash(g,x+u,y+v+6,31,10,'#071f24b8');
    }
  }
}

export function shoreItems(g,hero){
  return sites.map(({x,y,image})=>({y,draw(){
    g.save();
    if(hero&&hero.y<y&&hero.y>y-90&&Math.abs(hero.x-x)<65)g.globalAlpha=.46;
    image(g,x,y);
    g.restore();
  }}));
}

function thorn(g,x,y,side){
  polygon(g,'#221820',[[x-4,y+5],[x+side*10,y-10],[x+4,y+7]]);
  polygon(g,'#f0b858',[[x-2,y+3],[x+side*8,y-7],[x+2,y+2]]);
}

// Cache only the nine poses; timing, hit boxes and the hold come from the battle.
const poses=Array.from({length:9},(_,frame)=>smallSprite(100,86,18,g=>{
  const cut=frame===8,held=frame===6||frame===7,bud=frame<3;
  const h=cut?10:bud?11+frame*7:held?24:49;
  const sway=held?frame-6:bud?0:(frame-4)*3;
  for(const d of [-1,1]){
    wood(g,[[0,-5,6],[d*13,-8,5],[d*21,0,3],[d*33,1,.4]],23+d);
    if(cut)continue;
    wood(g,[[d*7,0,6],[d*18,-h*.43,5],[d*16+sway,-h*.78,4],[d*25+sway,-h-5,.5]],d+20,true);
    if(!bud)thorn(g,d*17+sway,-h*.73,d);
  }
  if(held){
    for(let i=0;i<2;i++){
      const y=-6-i*12-sway*2;
      wood(g,[[-17,y-6,3],[-7,y,4],[9,y-2,4],[18,y-10,2],[14,y-15,.4]],i+7,true);
    }
    return;
  }
  wood(g,[[0,0,8],[-4,-h*.42,7],[sway,-h,6]],19,true);
  if(cut){
    ellipse(g,'#d5aa68',0,-h,7,3);
    ellipse(g,'#75402c',1,-h,4,2);
    return;
  }
  for(const d of [-1,1]){
    wood(g,[[0,-h+6,5],[d*9+sway,-h,5],[d*12+sway,-h-11,.5]],d+11);
  }
  wash(g,sway,-h,21,18,'#ff80167a');
  for(const d of [-1,1]){
    ellipse(g,'#f47f22',sway+d*4,-h,4,3);
    pixel(g,sway+d*4-2,-h-2,4,3,'#fff599');
  }
},crisp));

export function drawSnare(g,frame,x,y,{alpha=1,stretch=1}={}){
  g.save();
  g.globalAlpha*=alpha;
  g.translate(round(x),round(y));g.scale(1,stretch);
  poses[frame](g,0,0);
  g.restore();
}
