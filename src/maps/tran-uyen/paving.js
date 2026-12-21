import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {bridgeOffset} from '../tong-mon/bridges.js';
import {outline,arc,TAU,wash,diamond} from '../tong-mon/inlay-art.js';
import {sealPathRows} from '../tong-mon/tran-uyen-ground.js';
import {field} from '../tong-mon/terrain-field.js';
import {axis,sides} from './layout.js';
import {tones} from './relief.js';

const ink='#211f32',gold='#d5af77';
const flags=['#797584','#807b89','#756f81','#908997','#84828e','#787585'];
const deckFlags=['#75758b','#686580','#6e6c86','#777389','#817e96'];
const trim=['#535064','#676178','#58566e','#71697b'];
const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const lerp=(a,b,t)=>a+(b-a)*t;

// A cross section is shared by both adjacent courses. Its endpoints are
// measured from the same normal as the collision rails, including on turns.
function section(x,y,dx,dy){
  return t=>[x+t*dx,y+t*dy];
}
function approach(a,b,forwardA,forwardB,count){
  const rows=[];
  for(let i=0;i<=count;i++){
    const t=i/count,u=1-t;
    const at=s=>a(s).map((v,k)=>v*u*u*(1+2*t)+b(s)[k]*t*t*(1+2*u)+
      3*t*u*(u*forwardA[k]-t*forwardB[k]));
    rows.push(at);
  }
  return rows;
}
export function crossingRows(b,lane){
  const {x,side}=lane;
  const deck=d=>s=>bridgeOffset(b.along(d),s*b.width/2);
  const north=section(x,-620,-44,0);
  const south=section(x,250,-68,0);
  const a=b.along(0),z=b.along(b.length);
  const bend=section(x+side*38,-507,-71,-side*6);
  const upper=approach(north,bend,[0,39],[0,42],9);
  upper.push(...approach(bend,deck(0),[0,85],[a.tx*72,a.ty*72],18).slice(1));
  const first=upper.length-1+Math.round(b.start/12);
  const last=first+Math.round((b.end-b.start)/12);
  for(const [from,to,n] of [[0,b.start,first-upper.length+1],[b.start,b.end,last-first],[b.end,b.length,Math.round((b.length-b.end)/12)]]){
    for(let j=1;j<=n;j++)upper.push(deck(lerp(from,to,j/n)));
  }
  upper.push(...approach(deck(b.length),south,[z.tx*23,z.ty*23],[0,30],7).slice(1));
  return {rows:upper,first,last};
}

// As on Vạn Mộc, chipped corners, a short vertical face and directional
// highlight give every stone a front edge independent of travel direction.
function stone(g,a,b,left,right,palette,rng,wear){
  // Project both sides of a bend from the same light direction.
  const point=(u,v)=>{
    const s=lerp(left,right,u),p=a(s),q=b(s);
    return [lerp(p[0],q[0],v),lerp(p[1],q[1],v)];
  };
  const chip=.04+rng()*.13*wear;
  const face=[[.02,chip],[chip,.02],[.91,.02],[.986,.14],[.98,.87],[1-chip,.965],[.09,.96],[.015,.82]].map(([u,v])=>point(u,v));
  const lowered=h=>face.map(([x,y])=>[x,y+h]);
  polygon(g,'#1a1427df',lowered(1.4));
  polygon(g,'#4e495e',lowered(.88));
  polygon(g,palette[Math.floor(rng()*palette.length)],face);
  for(let i=0;i<face.length;i++){
    const p=face[i],q=face[(i+1)%face.length];
    line(g,[p,q],q[0]-p[0]-(q[1]-p[1])*.58<0?'#f4dfc6a8':'#42394fc7',.84);
  }
  if(rng()<.31*wear){
    const u=.26+rng()*.49;
    const fault=[point(u,.02),point(u-.08,.25),point(u+.02,.34),point(u-.03,.64)];
    line(g,fault.map(([x,y])=>[x,y+.8]),'#ffe8cd77',.66);
    line(g,fault,'#352e45d9',.8);
  }
  for(let j=0;j<8;j++){
    const [x,y]=point(.09+rng()*.81,.14+rng()*.69);
    ellipse(g,j%2?'#2a223e60':'#fff4da61',x,y,.45+rng()*1.45,.34+rng()*.28);
  }
}

function pave(g,rows,seed,first=-2,last=-1,side=0){
  const rng=randomFrom(seed),edge=s=>rows.map(row=>row(s));
  const base=[...edge(-1),...edge(1).reverse()];
  for(const s of sides){
    const shoulder=edge(s);
    for(let i=0;i<rows.length;i++){
      if(i>=first&&i<=last)continue;
      const [x,y]=shoulder[i];
      wash(g,x,y+2,38,18,'#140c205e');
      wash(g,x,y+1,19,9,'#0c0a1661');
    }
  }
  polygon(g,'#120e21b0',base.map(([x,y])=>[x,y+4]));
  polygon(g,'#373245',base);
  const courses=[];
  for(let i=0;i<rows.length-1;i++){
    const a=rows[i],b=rows[i+1],deck=i>=first&&i<last;
    const narrow=Math.abs(a(1)[0]-a(-1)[0])+Math.abs(a(1)[1]-a(-1)[1])<101;
    const n=narrow?3:deck?4:4+(i%2);
    let lo=-.81;
    for(let k=1;k<=n;k++){
      const hi=k===n ? .81:-.81+1.62*(k+(rng()-.5)*.74)/n;
      courses.push({a,b,lo,hi,tone:deck?deckFlags:flags,wear:deck ? .35:1});
      lo=hi;
    }
    for(const s of sides){
      courses.push({a,b,lo:.84*s,hi:.995*s,tone:trim,wear:.6});
      if(deck)continue;
      // A crumbled shoulder grades into soil, never across the bridge.
      const [x,y]=a(s);
      const wear=field(x/60,y/31,323);
      for(let j=0;j<10+wear*35;j++){
        const t=rng(),d=s*(.98+rng()**2*(.11+.28*wear));
        const [u,v]=a(d),[m,n]=b(d),px=lerp(u,m,t),py=lerp(v,n,t);
        const r=.38+rng()**3*3;
        ellipse(g,'#130f249a',px,py+1,r*1.1,r*.66);
        ellipse(g,j%3?'#55475e':'#8c8090',px,py,r,r*.58);
        line(g,[[px-r*.76,py],[px,py-r*.48]],'#d6c9b866',.75);
      }
    }
  }
  // Sort the stones by their projected centres, not by the road's direction.
  for(const tile of courses)tile.y=(tile.a((tile.lo+tile.hi)/2)[1]+tile.b((tile.lo+tile.hi)/2)[1])/2;
  courses.sort((a,b)=>a.y-b.y);
  for(const {a,b,lo,hi,tone,wear} of courses)stone(g,a,b,lo,hi,tone,rng,wear);
  for(const s of sides){
    line(g,edge(.823*s),'#211b31',2.5);
    line(g,edge(.823*s),'#b39b7f',.87);
    if(first<0)continue;
    // Twin load-bearing stringers and their bolted seats sit under the posts.
    const section=d=>edge(d*s).slice(first,last+1);
    const rim=section(.89);
    for(const [d,width,c] of [[.79,11,'#1a162ad1'],[.79,6,'#826243'],[.79,3,'#413349'],[.75,1.4,'#e2c08b'],[.71,1.1,tones[side+1]]]){
      line(g,section(d),c,width);
    }
    for(let n=first;n<last;n++){
      const p=rows[n](s*.75),q=rows[n+1](s*.75);
      if((n-first)%2===0)diamond(g,(p[0]+q[0])/2,(p[1]+q[1])/2,2.5,3.5,gold);
    }
    line(g,rim,ink,7);line(g,rim,gold,4);line(g,rim,'#48384d',2);
    for(const i of [first,last]){
      const f=i===first?1:-1;
      const end=rows[i];
      line(g,[end(.85*s),end(.47*s),rows[i+f](s*.38)],ink,4);
      line(g,[end(.85*s),end(.47*s),rows[i+f](s*.38)],gold,1.7);
      for(let j=0;j<4;j++){
        const [x,y]=rows[i+j*f](s*.89);
        diamond(g,x,y,4,3,ink);diamond(g,x,y,2.4,1.8,tones[side+1]);
      }
    }
  }
}
export function paveCrossing(g,b,lane){
  const {rows,first,last}=crossingRows(b,lane);
  pave(g,rows,lane.x,first,last,lane.side);
}

export function southRoad({x,side}){
  // Match the full stair width before the splay towards the common fork.
  if(!side)return sealPathRows([[x,580,68],[x,687,71],[x,916,64],[x,1110,54]],21);
  const points=[[0,580,68],[23,631,70],[111,684,73],[460,880,75],[790,999,66],[1080,1122,53]];
  const rows=sealPathRows(points.map(([u,y,w])=>[x-side*u,y,w]),21);
  // The stair is horizontal even when the road begins to curve.
  const start=section(x,580,-68,0);
  return rows.map((row,i)=>i>=6?row:s=>{
    const p=row(0),q=row(s),t=i/6;
    return [p[0]+lerp(start(s)[0]-x,q[0]-p[0],t),p[1]+(q[1]-p[1])*t];
  });
}

export function paveSouth(g,lane){
  pave(g,southRoad(lane),lane.x+23);
}

export function crossroads(g){
  pave(g,sealPathRows([[axis,1122,51],[axis,1176,46],[axis,1204,45]],20),852);
  // One flush landing for all four arms. No wall across any approach.
  g.save();g.translate(axis,1122);g.scale(1,.6);
  const rng=randomFrom(606);
  wash(g,0,4,170,162,'#1f132a80');
  ellipse(g,ink,0,0,128,128);
  for(let j=0;j<3;j++){
    const n=18+j*6,a=49+j*26;
    for(let i=0;i<n;i++){
      const angle=(i+j*.45)*TAU/n;
      const radial=t=>s=>[Math.cos(t)*lerp(a,a+26,s),Math.sin(t)*lerp(a,a+26,s)];
      stone(g,radial(angle),radial(angle+TAU/n),0,1,j===2?trim:flags,rng,.5);
    }
  }
  for(const r of [49,100,125])arc(g,0,0,r,r,0,TAU,gold,1.6);
  for(let i=0;i<12;i++){
    g.rotate(TAU/12);
    diamond(g,112,0,8,5,ink);
    diamond(g,112,0,5,3,gold);
  }
  g.restore();
}
