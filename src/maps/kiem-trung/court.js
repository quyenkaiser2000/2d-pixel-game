import {plans,flights,brokenSword} from './layout.js';
import {canvas,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,outline,path,TAU,wash,cloudMark} from '../tong-mon/inlay-art.js';
import {jewel} from '../tong-mon/seal-stone-art.js';

// The lip of each landing follows the route on the shared movement grid.
// cx, cy, half-spans, corner, radius, offset of floor seal, enamel, exits.
export const courtPad=64;
export const courts=plans.map(p=>p.slice(0,4));

const ink='#0c1527',metal='#b98c50',gold='#efc275',ivory='#ffefbb';
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const band=(g,r,c,w=1)=>arc(g,0,0,r,r,0,TAU,c,w);
function trace(g,pts,c=metal,w=1){
  line(g,pts,ink,w+2.4);line(g,pts,c,w);
}
function face(g,p,c,edge=ink,w=1.3){
  polygon(g,c,p);outline(g,p,edge,w);
}
function rim(w,h,c){
  return [[-w+c,-h],[w-c,-h],[w,-h+c/2],[w,h-c/2],[w-c,h],[-w+c,h],[-w,h-c/2],[-w,-h+c/2]];
}
function slab(g,x,y,w,h,rng,palette){
  const n=()=>1+6*rng()**3;
  const p=[[x+n(),y],[x+w-n(),y],[x+w,y+n()],[x+w,y+h-n()],[x+w-n(),y+h],[x+n(),y+h],[x,y+h-n()],[x,y+n()]];
  face(g,p,palette[Math.floor(rng()*palette.length)],'#101729cb',1);
  line(g,[p[6],p[7],p[0],p[1]],'#bbdbe14a',1.2);
  line(g,p.slice(2,6),'#16152b7a',1.8);
  polygon(g,'#d3f4fb09',[p[7],p[0],[x+w*.7,y],[x+w*.45,y+h*.45],p[6]]);
  if(rng()<.16){
    const u=x+w*(.25+.5*rng());
    line(g,[[u,y],[u-4,y+6],[u+2,y+10],[u,y+14]],'#16182b98',.8);
  }
  for(let i=0;i<17;i++){
    g.fillStyle=i%3?'#0e152431':'#e6ead928';
    g.fillRect(x+rng()*(w-4),y+rng()*(h-2),.7+3*rng(),.8);
  }
}
function sideStairs(g,{half,run}){
  const start=-18,pitch=(run-start)/4;
  for(let i=0;i<4;i++){
    const x=start+i*pitch,y=(i-3)*6;
    const end=x+pitch;
    face(g,[[x,y+half],[end,y+half],[end,half+13],[x,half+13]],'#1b283b');
    for(let j=0;j<4;j++){
      const v=y-half+j*half/2;
      const color=['#677b8d','#506479','#596f82','#637689'][(j+i*3)%4];
      face(g,[[x,v],[end,v],[end,v+half/2],[x,v+half/2]],color,'#303e52',.9);
      line(g,[[x+1,v+2],[end-2,v+2]],'#a3b6bd');
    }
    g.fillStyle='#273448';g.fillRect(end-3,y-half,3,half*2);
    line(g,[[end-4,y-half],[end-4,y+half]],'#b7c7c9',1.4);
  }
  for(const sign of [-1,1]){
    const v=sign*(half+3);
    const rail=[[start,v-24],[0,v-24],[run,v-6],[run,v+2],[0,v-16],[start,v-16]];
    face(g,rail.map(([x,y])=>[x,y+7]),'#202b40');
    face(g,rail,'#69798a');
    trace(g,[[start,v-20],[0,v-20],[run,v-2]],gold,1.5);
    jewel(g,run,v-2,5,4,'#9bdbd5');
  }
}

function stair(g,f,cx,cy){
  g.save();
  g.translate(f.x-cx,f.y-cy);
  g.scale(f.dx||1,f.dy||1);
  if(f.dx){
    sideStairs(g,f);
    g.restore();
    return;
  }
  g.translate(0,f.run-54);
  for(let i=4;i>=0;i--){
    const width=f.half-1+i*1.7,y=i*10;
    face(g,[[-width,y],[width,y],[width+2,y+14],[-width-2,y+14]],'#1c2639');
    g.fillStyle=i%2?'#46546a':'#3a4b64';g.fillRect(-width,y,width*2,9);
    line(g,[[-width,y+8],[width,y+8]],'#a2b6c3',1);
    line(g,[[i%2?-20:16,y],[i%2?-20:16,y+9]],ink,.8);
    for(const d of [-1,1]){
      const x=width*d;
      face(g,[[x,y],[x+d*10,y-3],[x+13*d,y+11],[x+d*2,y+13]],'#44526c');
      line(g,[[x+d*5,y],[x+d*7,y+10]],metal,1.3);
    }
  }
  g.restore();
}

function floor(g,w,h,cut,k,rng){
  const warm=k===4||k===2, colors=warm?['#49383d','#523e42','#48353e','#534142']:
    k===5?['#373552','#3e3f5d','#393954']:['#29394c','#324155','#34455b','#293a50'];
  wash(g,0,h,w+56,52,'#020919d9');
  for(const [y,c] of [[17,ink],[14,'#283045'],[11,'#4c5a74'],[8,ink],[4,'#677589'],[0,'#202b41']]){
    g.save();g.translate(0,y);face(g,rim(w,h,cut),c);g.restore();
  }
  g.save();path(g,rim(w-9,h-7,cut));g.clip();
  for(let j=0;j<2*h/24;j++){
    for(let x=-w-(j%2)*25;x<w;){
      const width=47+Math.floor(rng()*32);
      slab(g,x,-h+j*24,width,24,rng,colors);x+=width;
    }
  }
  wash(g,0,-h,w*1.3,h*1.24,'#080d20b3');
  g.restore();
  for(const [n,c,b] of [[2,'#71849a',2],[7,ink,5],[7,'#61738a',2],[13,ink,6],[13,metal,1.5],[18,'#0f1c2e',2],[20,'#708290',.75]])
    outline(g,rim(w-n,h-n*.8,Math.max(0,cut-n*.45)),c,b);
  for(const d of [-1,1])for(const v of [-1,1]){
    g.save();g.scale(d,v);g.translate(w-27,h-23);
    const a=cut*.76;
    trace(g,[[-a-17,0],[-a,0],[0,-a/2],[0,-a/2-15]],metal,1.4);
    trace(g,[[-a+6,-9],[-a-10,-4],[-a-16,-9],[-a+12,-9],[-11,-a/2-5],[-11,-a/2-15],[-6,-a/2-12],[-11,-a/2-7]],gold,.9);
    jewel(g,-a*.5,-a*.25,5,3,plans[k][7]);
    g.restore();
  }

}

function blade(g,broken,tone){
  const seam=broken?[[9,-7],[-1,0],[1,-5],[-9,-1]]:[[9,-40],[-9,-40]];
  face(g,[[-10,32],[-9,-1],...seam.slice().reverse(),[10,32]],'#345268',metal,2);
  if(broken){
    g.save();g.translate(-6,-11);g.rotate(-.15);
    face(g,[[0,-53],[9,-26],...seam],tone,metal,2);
    polygon(g,'#3b5269',[[0,-53],[9,-26],[9,-7],[0,-2]]);
    g.restore();
  }else{
    face(g,[[-9,-40],[0,-68],[9,-40]],tone,metal,2);
  }
  diamond(g,0,broken?16:0,3,broken?12:43,tone);
  face(g,[[-27,23],[-22,36],[-6,40],[-3,63],[3,63],[6,40],[22,36],[27,23],[14,30],[0,26],[-14,30]],metal);
  jewel(g,0,35,6,8,tone);
}
function spokes(g,n,fn){
  for(let i=0;i<n;i++){
    g.save();g.rotate(i*TAU/n);fn(i);g.restore();
  }
}
function crest(g,k,c){
  if(k===0||k===1){
    spokes(g,2,()=>{
      cloudMark(g,70,3,18,gold);cloudMark(g,64,21,12,metal);
      trace(g,[[46,-35],[62,-43],[79,-22],[45,-25],[28,-14]],metal,1.7);
    });
    for(let i=0;i<2;i++){
      g.save();g.scale(i?-1:1,1);
      for(const side of [-1,1]){
        const p=[[15,53*side],[37,44*side],[40,30*side],[51,23*side],[62,26*side],[46,41*side]];
        trace(g,p,'#aa905f',1.4);
        diamond(g,40,39*side,3,4,c);
      }
      g.restore();
    }
    g.rotate(k===1?.58:0);blade(g,k===1,c);
  }else if(k===3){
    // Eight inscribed stone tablets arranged like trigrams.
    spokes(g,8,i=>{
      face(g,[[-7,-20],[-15,-65],[0,-79],[15,-65],[7,-20]],'#142d40',metal,1);
      for(let j=0;j<3;j++){
        const y=-61+j*7;
        if(i&(1<<j)){line(g,[[-9,y],[-2,y]],gold,3);line(g,[[2,y],[9,y]],gold,3);}
        else line(g,[[-9,y],[9,y]],gold,3);
      }
      diamond(g,0,-32,3,8,c);
      g.rotate(Math.PI/8);diamond(g,0,-51,3,22,'#637f87');
    });
    band(g,19,metal,2);diamond(g,0,0,10,14,c);
  }else if(k===4){
    spokes(g,3,()=>{
      face(g,[[0,-4],[-27,-39],[-13,-30],[-24,-65],[-8,-55],[9,-78],[5,-46],[22,-55],[9,-21]],'#9e482d',gold,1.5);
      polygon(g,'#e78933',[[0,-9],[-10,-35],[-3,-28],[1,-49],[5,-29]]);
    });
    band(g,11,ink,6);band(g,11,c,2);
  }else if(k===5){
    spokes(g,8,()=>{
      face(g,[[0,-5],[-14,-34],[0,-76],[14,-34]],'#4a527d',metal);
      diamond(g,0,-41,5,18,c);
      g.rotate(Math.PI/8);diamond(g,0,-55,5,13,'#987cb1');
    });
    band(g,15,ink,7);band(g,15,ivory,2);
  }else{
    spokes(g,4,()=>{
      for(let j=0;j<3;j++){
        const y=-67+j*15;
        outline(g,rim(8,12,5).map(([x,v])=>[x,y+v]),ink,6);
        outline(g,rim(8,12,5).map(([x,v])=>[x,y+v]),metal,2);
      }
    });
    face(g,rim(22,22,12),'#0e3144',gold,2);
    jewel(g,0,0,9,17,c);
  }
}
function medallion(g,k,r,dy,tone){
  g.save();g.translate(0,dy);g.scale(r/100,r*.55/100);
  ellipse(g,'#101c2beb',0,0,100,100);
  wash(g,0,0,93,93,tone+'2b');
  for(const [s,w,c] of [[100,3,ink],[99,1.2,metal],[96,1,'#8191a4'],[92,5,'#0a1323'],[90,1,metal],[81,1,metal]])
    band(g,s,c,w);
  spokes(g,12,()=>{
    line(g,[[-16,-84],[-11,-87],[0,-83],[11,-87],[16,-84]],metal,.95);
    diamond(g,0,-86,3,1.8,tone);
    diamond(g,21,-80,2,4,gold);
  });
  for(let j=0;j<4;j++)arc(g,0,0,75,75,j*TAU/4+.15,(j+1)*TAU/4-.15,'#837657',.75);
  band(g,80,ink,2);
  crest(g,k,tone);
  g.restore();
}

// A fissure cuts through the weapon and continues across the surrounding flags.
function fracture(g){
  const fault=[brokenSword.hilt,[248,-139],[228,-141],[195,-112],[180,-114],[158,-94],
    [129,-91],[96,-57],[79,-60],[65,-39],[31,-27],[22,-12],[0,0],[-17,17],
    [-52,23],[-72,47],[-93,43],[-123,67],[-134,66],[-180,105]];
  for(let i=1;i<fault.length;i++){
    const [x,y]=fault[i],segment=[fault[i-1],fault[i]],w=6-i*.25;
    line(g,segment.map(([u,v])=>[u,v+2]),'#afbdbe',w+1);
    line(g,segment,ink,w+1);
    if(i<13)line(g,segment,'#56ded4',w*.4);
    if(i%3===0){
      const d=i%2?1:-1;
      line(g,[[x,y],[x+6*d,y+15*d],[x+2*d,y+21*d],[x+12*d,y+32*d]],ink,1.7);
    }
  }
}

// A low grave of displaced concentric masonry, with wild red lilies growing
// along the buried courses. No raised podium or entrance steps in the valley.
function burial(g,rng){
  g.save();g.scale(1,.57);
  wash(g,0,0,237,227,'#190d1bff');
  for(let j=0;j<3;j++){
    const n=18+j*5,r=86+j*31;
    for(let i=0;i<n;i++){

      const a=TAU*(i+.35*j)/n,b=a+TAU/n-.012;
      const u=r+rng()*6,v=u+28+rng()*6;
      const at=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
      const p=[at(u,a+.025),at(u,b),at(v-5,b),at(v,b-.024),at(v,a),at(u+7,a)];
      face(g,p.map(([x,y])=>[x,y+6]),'#221c2b');
      face(g,p,['#50404a','#393645','#3f3847','#564853'][i%4]);
      line(g,p.slice(2,6),'#af8880',1.4);
      if(j===0){
        arc(g,0,0,u+12,u+12,a+.03,b-.03,metal,1.5);
        diamond(g,...at(u+12,(a+b)/2),4,5,gold);
      }
    }
  }
  ellipse(g,'#17141e',0,0,94,94);
  for(let j=0;j<16;j++){
    const a=Math.PI+j*TAU/32;
    arc(g,0,0,89,89,a,a+.18,j%2?'#55404b':'#70535a',8);
  }
  g.translate(0,13);g.scale(.86,.86);
  ellipse(g,'#241e2c',0,0,94,94);
  band(g,92,metal,2);band(g,86,'#843537',4);
  spokes(g,6,()=>{
    face(g,[[0,-4],[-9,-33],[-24,-46],[-26,-71],[-18,-54],[-1,-49],[16,-73],[14,-47],[5,-29]],'#a03731',gold,1.1);
    line(g,[[0,-18],[0,-41],[-11,-56],[-5,-71]],'#f5ac58',1.6);
    diamond(g,-5,-73,2,4,ivory);
  });
  jewel(g,0,0,9,11,ivory);g.restore();
}
function lily(g,x,y,rng){
  const h=10+rng()*14;
  line(g,[[x,y],[x+1,y-h/2],[x-1,y-h]],'#96a366',1);
  for(const side of [-1,1]){
    polygon(g,'#376050',[[x,y],[x+side*6,y-8],[x+side*11,y-10],[x+side*5,y-4]]);
    for(let i=0;i<3;i++){
      const u=x+side*(3+i*3),v=y-h+i*2;
      line(g,[[x,y-h+2],[u,v-4],[u+2*side,v-2],[u,v+2]],'#bc242d',2);
      line(g,[[x,y-h],[u,v-7],[u+side*4,v-6]],'#fc5633',1);
      g.fillStyle=ivory;g.fillRect(u+side*4,v-7,1.5,1);
    }
  }
}
function graveFlowers(g,rng){
  for(let i=0;i<158;i++){
    const a=i*TAU/158,r=183+rng()*14;
    const x=Math.cos(a)*r,y=Math.sin(a)*r*.54;
    if(i%4===0)wash(g,x,y-6,35,21,'#b91d2899');
    lily(g,x,y,rng);
  }
}
function entranceRail(g,w,h,cut){
  const end=w-cut;
  const posts=[-end,-134,-68,0,68,134,end];
  g.save();g.translate(0,h);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    const points=[[end,0],[w,-cut/2]];
    line(g,points,ink,12);
    line(g,points,'#627389',8);
    line(g,points,metal,2);
    g.restore();
  }
  for(let i=1;i<posts.length;i++){
    const a=posts[i-1],b=posts[i];
    face(g,[[a,-17],[b,-17],[b,5],[a,5]],'#253447');
    face(g,[[a+7,-13],[b-7,-13],[b-7,0],[a+7,0]],'#41566a');
    const mid=(a+b)/2;
    for(const d of [-1,1])line(g,[[mid+d*20,-7],[mid+d*11,-7],[mid+d*7,-4]],metal);
    diamond(g,mid,-7,5,3,gold);
    face(g,[[a,-21],[b,-21],[b,-16],[a,-16]],'#83929c');
    line(g,[[a,-21],[b,-21]],'#ced4d0');
  }
  for(const x of posts){
    face(g,[[x-8,-26],[x+8,-26],[x+8,6],[x-8,6]],'#42536a');
    line(g,[[x-6,-24],[x-6,3]],'#8c9aa4',2);
    face(g,[[x-11,-25],[x,-32],[x+11,-25],[x,-20]],'#8999a3');
    diamond(g,x,-26,6,3,gold);
    diamond(g,x,-11,4,6,'#d26a43');
  }
  g.restore();
}
function tombRail(g,w,h,stairs){
  const post=(x,y)=>{
    face(g,[[x-6,y-24],[x+6,y-24],[x+6,y+3],[x-6,y+3]],'#4b4e68');
    line(g,[[x-4,y-23],[x-4,y]],'#a4a6bc',2);
    diamond(g,x,y-24,10,6,'#a3a4bf');
    diamond(g,x,y-25,5,3,'#ded8ec');
    diamond(g,x,y-12,3,5,'#bcace0');
  };
  const rail=(x,y,u,v)=>{
    const n=Math.ceil(Math.hypot(x-u,y-v)/68);
    for(const lift of [5,17]){
      const pts=[[x,y-lift],[u,v-lift]];
      line(g,pts,ink,10);line(g,pts,'#626480',6);
      line(g,[[x-2,y-lift-2],[u-2,v-lift-2]],'#abaac0',2);
    }
    for(let j=0;j<=n;j++)post(x+(u-x)*j/n,y+(v-y)*j/n);
  };
  const [west,south]=stairs;
  const gap=south.half+15,center=west.y-plans[5][1];
  rail(-w,-h,w,-h);
  rail(w,-h,w,h);
  rail(-w,-h,-w,center-west.half-15);
  rail(-w,center+west.half+15,-w,h);
  for(const d of [-1,1])rail(d*w,h,d*gap,h);
}

function runner(g,k,h,r,dy){
  const warm=k===4||k===0;
  const color=k===0?'#9b2832':warm?'#733036':'#194353';
  const w=k===0?50:36;
  const v=dy-r*(k===0?.39:.52);
  face(g,[[-w,-h+17],[w,-h+17],[w,v],[-w,v]],color);
  for(const d of [-1,1]){
    for(const n of [3,8])line(g,[[d*(w-n),-h+17],[d*(w-n),v]],metal,1.3);
    line(g,[[d*(w-13),v-39],[d*(w-13),v-28],[0,v-15],[0,v]],gold,1.2);
    for(let y=-h+27;y<v;y+=13)diamond(g,d*(w-6),y,1.7,3.5,ivory);
  }
  for(let y=-h+32;y<v-26;y+=22){
    diamond(g,0,y,12,7,'#11172972');diamond(g,0,y,6,3,metal);
  }
}
function channels(g,k,w,r,dy,c){
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    const y=dy;
    const v=w-49;
    for(const s of [-1,1]){
      const p=[[r*.78,y+s*r*.21],[v-17,y+s*r*.21],[v,y+s*(r*.21+13)],[v,y+s*(r*.21+24)]];
      trace(g,p,metal,1.5);
      trace(g,[[r*.88,y+6*s],[v-24,y+6*s],[v-14,y+13*s]],'#94a7a7',1);
      jewel(g,v,y+s*(r*.21+24),4,4,c);
    }
    trace(g,[[r-2,y],[v+5,y]],c,1.2);
    jewel(g,(r+v)/2,y,11,5,c);
    if(k===4||k===5){
      for(const s of [-1,1])trace(g,[[r*.58,dy+s*r*.35],[r*.74,dy+s*r*.52],[v-38,dy+s*r*.52]],metal,1.4);
    }
    g.restore();
  }
}

// Like the other dungeons, the higher-resolution masonry is cached separately
// from the surrounding earth so scroll and zoom never split the inlay.
export function paintCourt(x,y,w,h,surface=canvas){
  const k=plans.findIndex(([a,b])=>x===a&&y===b);
  const [,,,,cut,r,dy,tone]=plans[k];
  const image=surface((w+courtPad)*4,(h+courtPad)*4),g=image.getContext('2d');
  g.setTransform(2,0,0,2,image.width/2,image.height/2);
  g.lineJoin='round';
  const rng=randomFrom(x*19+y);
  // Expose the back coping above the grass, including both mitres.
  for(const [lift,color] of [[12,ink],[10,'#748797'],[7,'#37495d'],[3,'#182537']]){
    const pts=rim(w,h,cut).map(([u,v])=>[u,v-lift]);
    face(g,pts,color);
  }
  if(k===2){
    face(g,rim(w,h,cut),'#403748');
    outline(g,rim(w-4,h-4,cut),metal,2);
    for(const flight of flights[k])stair(g,flight,x,y);
    g.save();g.scale(.73,.68);
    ellipse(g,'#a38576',0,-10,207,116);
    ellipse(g,'#1b1520',0,-6,205,114);
    for(let i=0;i<38;i++){
      const a=TAU*i/38,u=200*Math.cos(a),v=111*Math.sin(a);
      line(g,[[u,v-5],[u,v+9]],'#635159',3);
    }
    g.translate(0,8);
    burial(g,rng);graveFlowers(g,rng);
    g.restore();

  }else{
    floor(g,w,h,cut,k,rng);
    if([0,4,5,6].includes(k))runner(g,k,h,r,dy);
    if(k!==3)channels(g,k,w,r,dy,tone);
    medallion(g,k,r,dy,tone);
    if(k===1)fracture(g);
    for(let i=0;i<2900;i++){
      const a=rng()*TAU,d=Math.sqrt(rng())*r;
      g.fillStyle=i%4?'#07132429':'#c3d7bf27';
      g.fillRect(Math.cos(a)*d,dy+Math.sin(a)*d*.55,rng()*2.2+.7,.8);
    }
  }
  if(k!==2)for(const flight of flights[k])stair(g,flight,x,y);
  if(k===5)tombRail(g,w,h,flights[k]);
  if(k===0){
    entranceRail(g,w,h,cut);
    // Continue the embroidered runner across the five stair noses.
    for(let i=0;i<5;i++){
      const y=-h+17-i*10;
      g.fillStyle='#581922';g.fillRect(-50,y-10,100,11);
      g.fillStyle='#a83235';g.fillRect(-50,y-9,100,7);
      for(const d of [-1,1]){
        g.fillStyle=gold;g.fillRect(d*45-1,y-10,2,10);
        diamond(g,d*39,y-6,2,2,metal);
      }
    }
  }
  return image;
}
