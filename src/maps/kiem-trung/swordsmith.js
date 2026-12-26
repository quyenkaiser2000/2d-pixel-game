import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,path,TAU,wash} from '../tong-mon/inlay-art.js';
import {jewel} from '../tong-mon/seal-stone-art.js';
import {gold,ink,line,pearl,shape,tint} from '../dong-bang-mach/halls-stone.js';
import {inscription} from './inscriptions.js';

const bronze='#935533',copper='#603c35',jade='#85efda';
const steel=['#b0d7da','#bed0d0','#a3becb','#9baac1','#b7c9c2','#abe1da'];

// The two cutting edges, bevels and central groove all taper into the same
// socket. Break the silhouette itself at nicks, leaving a bright exposed lip.
function edge(s,w,h,rng,wear){
  const run=[[s*w*.64,2]];
  for(let i=0;i<3;i++){
    const u=.12+.23*i+.13*rng(),y=-u*h,x=s*w*(.64+.36*u);
    const chip=1.2+rng()*(2+wear*4);
    run.push([x,y+4],[x-chip*s,y],[x-s*chip*.38,y-1],[x+s*.25,y-5]);
  }
  run.push([s*w*.95,-h+32],[s*w*1.09,-h+24],[s*w,-h]);
  return run;
}
function blade(g,h,w,v,rng,wear,broken){
  const left=edge(-1,w,h,rng,wear),right=edge(1,w,h,rng,wear);
  const cut=broken?[[-w,-h+6],[-w*.58,-h+18],[-w*.19,-h+7],[0,-h+11],[w*.33,-h+1],[w*.66,-h+8],[w,-h+3]]:[];
  const body=left.concat(right.slice().reverse());
  if(broken){
    g.save();path(g,[...cut,[2*w,-h],[2*w,10],[-2*w,10],[-2*w,-h]]);g.clip();
  }
  shape(g,body,tint(g,-w,0,w,0,'#364858',steel[v],'#77939f','#1f3745','#37465d','#6a828e'),3.5);
  g.save();path(g,body);g.clip();
  for(const s of [-1,1]){
    const poly=[[s*w*.45,4],[s*w*.69,-h],[s*w*1.2,-h],[s*w,4]];
    polygon(g,tint(g,0,-h,0,0,...(s<0?['#506d7a','#f1f4dc','#9db9bd','#edffff','#576d78']:
      ['#283348','#819298','#566777','#a4babe','#182b3a'])),poly);
    line(g,poly.slice(0,2),s<0?'#496a7c':'#132338',1.3);
    line(g,s<0?left:right,s<0?'#f9ffe9':'#718a92',1.6);
    for(let j=0;j<3;j++){
      const a=(s<0?left:right).slice(1+j*4,4+j*4);
      line(g,a,'#17283d',1.8);line(g,a.slice(1),'#ffe8bb',.89);
    }
  }
  for(let i=0;i<8;i++){
    const y=-h*rng();
    polygon(g,i%3?'#c9fcff24':'#13263838',[[-w,y],[-w,y-4],[w,y-24],[w,y-6]]);
  }
  for(let j=0;j<165;j++){
    const x=(rng()-.5)*w*2,y=-rng()*h;
    line(g,[[x,y],[x+rng()*1.4,y-1-rng()*7]],j%2?'#0b193048':'#eafff739',rng()+.3);
  }
  // Rust runs down the face in streaks from the nicks, strongest near damp rock.
  for(let i=0;i<12+48*wear;i++){
    const f=rng()**1.46,x=(i%2?1:-1)*w*(.43+f*.14+rng()*.38),y=-h*f,r=1+rng()*(1.4+2*wear);
    polygon(g,i%3?'#61382ca4':'#a56f419b',[[x-r,y],[x+r,y-r],[x+r*.3,y+r*4],[x,y+2*r]]);
    line(g,[[x-r,y],[x+r*.6,y-r]],'#ffcf825f',.75);
  }
  const a=w*.34;
  shape(g,[[0,-3],[-a,-h*.62],[-a,-h],[a,-h],[a,-h*.62]],'#102338',1);
  line(g,[[-a,-h*.82],[-a,-h*.62],[0,-6],[a,-h*.62],[a,-h*.82]],'#caa465',.95);
  line(g,[[0,-17],[0,-h*.63]],wear?'#59948c':'#73d3cd',1.2);
  if(!broken){
    for(const s of [-1,1]){
      const fillet=[[s*a,-h+66],[s*(w*.56),-h+55],[s*(w*.56),-h+39],[s*w,-h+26]];
      line(g,fillet,ink,3.7);line(g,fillet,gold,1.4);
    }
    inscription(g,[0,2,5,3,4,0][v],0,-h+48,Math.min(w*.67,15),wear?'#dcad75':jade);
    diamond(g,0,-h+65,2,5,gold);
    g.fillStyle=tint(g,0,-h+14,0,-h+61,'#0a1129e6','#10192e00');
    g.fillRect(-w*1.2,-h,w*2.4,62);
  }
  g.restore();
  if(broken){
    g.restore();
    shape(g,cut.concat(cut.slice().reverse().map(([x,y])=>[x-1,y-5])),'#82979c',1.6);
    line(g,cut,'#f2d19f',2);
    line(g,[[0,-h+11],[5,-h+22],[1,-h+24],[6,-h+40]],ink,2.3);
  }
}

// Two tiers of chased feathers, separately lit top planes and a return
// below each tip. The stud on the inner tier also holds the cloth knot.
function quillon(g,v,r){
  const rise=[25,-7,17,30,-1,23][v];
  const curve=[[7,-13],[22,-7],[37,-7],[49,-13-rise*.25],[59,-rise],[54,12-rise*.48],[42,14],[23,16],[9,27]];
  for(const d of [-1,1]){
    g.save();g.scale(d*r/60,1);
    shape(g,curve.map(([x,y])=>[x,y+4]),'#3c3034',2.5);
    shape(g,curve,tint(g,0,-17,0,24,'#f7d38a',bronze,'#312b35',gold,copper),2.2);
    line(g,curve.slice(0,5),d<0?pearl:gold,2.1);
    line(g,curve.slice(5),gold,1.3);
    const inset=[[12,-5],[29,0],[43,-3],[54,-rise+8],[49,7-rise*.19],[37,11],[21,10],[11,16]];
    shape(g,inset,'#163042',1);
    line(g,inset.slice(0,4),'#e9b773',1.15);
    for(let j=0;j<3;j++){
      const x=19+j*7,y=3+j*.9;
      line(g,[[x,y-2],[x+2,y+2],[x+6,y+1-j]],j===2?jade:'#bc894b',1.4);
    }
    const spur=[[10,-10],[17,-18],[22,-12],[30,-9],[38,-11],[31,-5],[20,-6],[12,1]];
    shape(g,spur,'#4d4550',1.6);line(g,spur.slice(0,5),gold,1.7);
    jewel(g,41,4,3.1,4,jade);
    g.restore();
  }
  shape(g,[[0,-23],[15,-11],[18,3],[11,16],[0,32],[-11,16],[-18,3],[-15,-11]],
    tint(g,-16,-6,17,1,bronze,pearl,bronze,copper,gold),2);
  diamond(g,0,1,15,20,ink);
  jewel(g,0,1,10,15,v===1?'#ffc773':jade);
  diamond(g,-1,0,2.1,7.6,'#e8fffa');
}
function grip(g,v){
  const wrap=v%2?'#743730':'#294451';
  shape(g,[[-10,-4],[-7,-63],[7,-63],[10,-4]],tint(g,-9,0,8,0,ink,wrap,ink),2);
  for(let i=0;i<7;i++){
    const y=-16-i*6,w=9-i*.24;
    line(g,[[-w,y],[w,y-6]],ink,5);
    line(g,[[-w,y],[w,y-6]],v%2?'#a65538':'#637989',3);
    line(g,[[-w,y-1.4],[-2,y-3.6]],'#c4b08b',1);
    line(g,[[w,y],[3,y-3]],'#1d2030',2);
  }
  for(const y of [-14,-55,-59]){
    const w=y===-14?12:9;
    line(g,[[-w,y],[w,y]],ink,6);
    line(g,[[-w,y],[w,y]],gold,3);line(g,[[-w+2,y-1],[0,y-1]],pearl,1);
  }
  if(v%2){
    for(const [r,c] of [[11,ink],[9,bronze],[7,gold],[5,ink]])arc(g,0,-68,r,r,0,TAU,c,2.5);
    arc(g,0,-68,8,8,3.5,5.1,pearl,1.5);diamond(g,0,-68,2,4,jade);
  }else{
    shape(g,[[0,-81],[13,-67],[8,-58],[-8,-58],[-13,-67]],'#38485a',2);
    jewel(g,0,-68,8,11,jade);
  }
}

export function forgeSword(g,h,w,r,v,wear=0,broken=false){
  const rng=randomFrom(2351+v*888+Math.floor(w*23));
  g.save();g.lineJoin='round';g.lineCap='round';
  blade(g,h,w,v,rng,wear,broken);
  if(!broken){
    g.translate(0,-h);grip(g,v);quillon(g,v,r);
  }
  g.restore();
}

// The cliff relief carries the tang on a shelf of the same local rock.
// Draw on the terrain surface directly (including in the tile worker).
export function buriedBlade(g,[x,y,a,height,w,reach],i){
  const rng=randomFrom(9634+i),r=w+13;
  g.save();g.translate(x,y);g.lineJoin='round';
  wash(g,0,6,r*1.9,33,'#070e20d5');
  const face=[[-r,2],[-r*.7,-11],[-6,-15],[r*.69,-10],[r,-3],[r*.74,10],[4,15],[-r*.7,9]];
  // Keep the shelf joined to the wall: a broad irregular shoulder at
  // the fracture, tapering off into the same vertical grain below it.
  for(let j=0;j<15;j++){
    const f=rng()*2-1,u=r*1.23*f,k=6+rng()*13;
    const v=7-f*f*14+rng()*14,b=35+rng()*52;
    const rock=[[u-k,v+1],[u-k*.66,v-11],[u+k*.24,v-15],[u+k,v-4],[u+k*.56,b-3],[u-k*.39,b+4]];
    polygon(g,tint(g,0,v-14,0,b,'#435252','#1e2d39','#15263300'),rock);
    polygon(g,tint(g,0,v,0,b,'#56636c','#3443510a'),[rock[0],rock[1],[u-k*.4,b]]);
    line(g,rock.slice(0,3),'#a0ab9a6e',1);
  }
  for(let j=0;j<6;j++){
    const u=r*(.79-j*.32),b=27+rng()*41;
    const fin=[[u-10,2],[u+10,2],[u+6,b*.52],[u-6,b]];
    polygon(g,tint(g,0,5,0,b,'#0e1623','#29364898','#15273300'),fin);
    line(g,[fin[0],[u-8,b*.67]],'#69788157',1.6);
  }
  shape(g,face,tint(g,0,-16,0,14,'#33404a','#687272','#283343'),1.2);
  ellipse(g,'#09111e',0,1,w,7);
  g.save();g.rotate(a);
  if(i===5)g.scale(.55,.55);
  forgeSword(g,i===0?height-91:i===5?218:height-80,i===5?20:w,i===5?56:reach,[3,2,1,4,0,5][i],.95,i===0);
  g.restore();
  for(let j=0;j<19;j++){
    const d=(j%2?1:-1)*rng(),u=d*r*.91,v=8-5*d*d+rng()*4;
    const k=2+rng()*5,h=k*(.65+Math.abs(d));
    shape(g,[[u-k,v],[u-k*.6,v-h],[u+.45*k,v-h*.8],[u+k,v+1],[u,v+3]],j%2?'#2e3946':'#434c56',1);
    line(g,[[u-k,v],[u-k*.6,v-h],[u+.45*k,v-h*.8]],i===2?'#af8465':'#83908b',1.2);
    if(i!==2&&j%3===1){
      const n=3+Math.floor(rng()*9);
      for(let t=0;t<n;t++){
        g.fillStyle=t===0?'#87a16c':t%3?'#293e39':'#486355';
        g.fillRect(u-t*.15+rng()*2,v-1+2*t,1+rng()*3,2);
      }
    }
  }
  g.restore();
}
