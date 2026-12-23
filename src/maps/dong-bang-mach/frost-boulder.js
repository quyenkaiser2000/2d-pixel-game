import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {outline,path} from '../tong-mon/inlay-art.js';

// Each outcrop has its own bedding and silhouette. From back to front:
// foot x/y, half-width, height, crown offset, crown half-width, tilt.
const formations=[
  [[1,-1,37,38,-6,24,-5],[25,6,16,22,-4,11,4],[-25,9,12,11,-1,8,-1]],
  [[13,-4,22,46,4,12,7],[-6,1,26,71,-12,13,9],[-25,6,13,26,-8,7,3],[19,9,15,15,3,10,3]],
  [[-8,-6,28,39,5,21,6],[1,-1,39,28,1,33,6],[-8,7,35,17,-3,27,4]],
  [[-15,-2,19,49,-7,12,7],[12,0,22,65,11,11,-9],[29,4,12,26,6,6,-4],[-3,9,21,16,-2,13,-2]],
  [[-16,-3,23,25,-3,17,-3],[5,0,32,54,15,17,-12],[-19,6,18,21,4,13,-7]],
  [[0,-6,23,39,4,14,-2],[19,1,19,29,6,10,-6],[-12,2,25,44,-7,15,8],[-3,10,17,13,1,10,-3]]
];
const palettes={
  frost:['#101e33','#203651','#34516e','#486782','#63829b','#91abba','#c3e4ed'],
  garden:['#0d2230','#1a3643','#294e56','#406969','#638882','#8aa99e','#c6e6ca'],
  mine:['#18182e','#322e51','#48456e','#5c5981','#75759c','#9696b9','#dbd3f2'],
  cavern:['#10152c','#212943','#2f4060','#465577','#606f92','#8a97b3','#c7ceec']
};
const line=(g,points,color,w=1)=>outline(g,points,color,w,false);
const mix=([x,y],[u,v],t)=>[x+(u-x)*t,y+(v-y)*t];
const offset=(pts,x,y)=>pts.map(([u,v])=>[u+x,v+y]);

// A broken lip holds a thin shelf of ice. Snow follows its angle and
// casts a blue shadow on the facets below it. Moss clings to damp joints.
function cover(g,rng,edge,moss,depth,crest){
  const grains=moss?['#153844','#23504e','#35756a','#599777','#b0da98']:
    ['#3a6081','#7196b2','#abcbdc','#d1eaf3','#f2ffff'];
  const back=[],front=[];
  for(let j=1;j<edge.length;j++){
    const a=edge[j-1],b=edge[j];
    const n=Math.max(2,Math.ceil(Math.abs(a[0]-b[0])/2.6));
    for(let k=0;k<n;k++){
      const [x,y]=mix(a,b,k/n);
      const w=Math.min(1,.25+(j-1+k/n)*2,.24+(edge.length-j-k/n)*2);
      const start=crest&&crest[j-1],end=crest&&crest[j];
      const height=crest?(y-mix(start,end,k/n)[1]):depth*w;
      back.push([x,y-height*(.73+rng()*.28)-rng()]);
      front.push([x,y+w*(.6+rng()*2.1-.28*height)]);
    }
  }
  back.push(edge.at(-1));front.push(edge.at(-1));
  line(g,offset(front,.6,2.2),'#071a3382',2.4);
  polygon(g,grains[1],[...back,...offset(front,0,1.2).reverse()]);
  polygon(g,grains[2],[...back,...front.slice().reverse()]);
  const drift=front.map((p,j)=>mix(p,back[j],.11+rng()*.38));
  polygon(g,grains[3],[...back,...drift.reverse()]);
  line(g,front,grains[2],1.5);
  for(let j=1;j<front.length-1;j++){
    const [x,y]=front[j],[u,v]=back[j];
    const r=.9+rng()*1.8;
    if(moss){
      const h=1+rng()**2*8;
      line(g,[[x,y],[x-.8,y+h*.5],[x,y+h]],grains[1],1.4);
      pixel(g,x-.6,y+h*.45,2,1.5,grains[2]);
      pixel(g,x+.4,y+h*.78,1.4,1.3,grains[3]);
    }else if(rng()<.14&&depth>4){
      const h=3+rng()*6;
      polygon(g,'#8dd7edc2',[[x-1.4,y],[x+1.1,y],[x,y+h]]);
      line(g,[[x-.8,y],[x,y+h*.68]],'#d9fcff',.7);
    }
    ellipse(g,grains[2],x,y-.5,r,1.4);
    ellipse(g,grains[moss&&rng()<.6?2:3],u,v+.45,r,1.5);
    if(rng()<.65)pixel(g,u-1.2,v-1,r*1.54,1,grains[4]);
    if(moss&&j%3===0)pixel(g,x,y,2,1,grains[4]);
  }
}

// Place ice on the same crown as the block, including the receding sides.
function ledgeAt([x,y,,h,lean,q,slope],s){
  const bow=1-s*s,depth=Math.min(q*.71,h*.35);
  return [x+lean+q*s,y-h+Math.abs(slope)*.45+s*slope*.59+depth*(.25+bow*.72)];
}

export function dripLedge(variant,scale){
  const crown=formations[variant].reduce((a,b)=>a[3]>b[3]?a:b);
  if(crown[3]*scale<32||crown[3]<32)return;
  const [x,y]=ledgeAt(crown,.18);
  return {dx:x*scale,dy:(y+1)*scale,scale,
    slope:(ledgeAt(crown,.53)[1]-ledgeAt(crown,-.17)[1])/(crown[5]*.7),
    length:Math.min(24,-y*.43)*scale};
}

function block(g,rng,form,c,region,vein,exposed){
  const [x,y,r,h,lean,q,slope]=form;
  const depth=Math.min(q*.71,h*.35);
  const level=y-h+Math.abs(slope)*.45;
  // The crown, the front edge and the toe use the same indexed ridges.
  // Split each ridge in two so adjacent faces meet along a chipped bevel.
  const points=[-1,-.72,-.28,.18,.69,1].map(s=>{
    const bow=1-s*s;
    const ledge=ledgeAt(form,s);
    ledge[1]+=rng()*1.6;
    const toe=[x+r*s,y+bow*r*.34+rng()*2];
    const knee=mix(toe,ledge,.27+rng()*.22);
    knee[0]+=r*((rng()-.5)*.16+s*.15);
    const bevel=mix(knee,ledge,.64+rng()*.15);
    bevel[0]+=q*(rng()-.52)*.21;
    return [toe,knee,bevel,ledge];
  });
  const toe=points.map(p=>p[0]),lip=points.map(p=>p[3]);
  const back=[-.75,-.2,.56].map(s=>[x+lean+q*s,level+s*slope*.59-depth*(1-s*s)*.26-rng()*1.8]);
  const peak=[...lip,...back.slice().reverse()];
  const rim=[...toe,...points[5].slice(1),...back.slice().reverse(),...points[0].slice(1).reverse()];
  polygon(g,c[0],rim);
  outline(g,rim,c[0],1.9);
  g.save();
  path(g,rim);g.clip();
  for(let i=0;i<5;i++){
    const a=points[i],b=points[i+1],v=[3,4,3,2,1][i];
    polygon(g,c[v],[...a,...b.slice().reverse()]);
    polygon(g,c[v-1],[a[0],a[1],mix(a[1],b[1],.33),b[2],b[0]]);
    polygon(g,'#b8d7ef32',[a[3],a[2],mix(a[1],b[2],.67),b[3]]);
    line(g,a,i===1?c[5]:c[1],1.1);
    // Longitudinal striations stop at the next bedding plane.
    for(let j=0;j<5;j++){
      const section=Math.floor(rng()*3),u=rng();
      const p=mix(a[section],b[section],u),t=mix(a[section+1],b[section+1],u);
      line(g,[p,mix(p,t,.12+.84*rng())],j%2?'#10182e73':'#bedff342',.65+rng());
    }
  }
  const shade=g.createLinearGradient(x,y-h,x,y+4);
  shade.addColorStop(0,'#859eca40');shade.addColorStop(.55,'#151e3400');shade.addColorStop(1,'#071628a9');
  polygon(g,shade,rim);
  for(let j=0;j<(h>40?2:1);j++){
    const t=.23+j*.22+rng()*.12;
    const seam=points.map(([a,b,d])=>mix(b,d,t+rng()*.21));
    const seg=seam.slice(j%2,4+Math.floor(rng()*3));
    seg[1][1]+=rng()*4-2;
    seg.splice(2,0,mix(seg[1],seg[2],.5));
    seg[2][1]-=rng()*3;
    line(g,offset(seg,0,-1),'#b8d9f067');
    line(g,seg,c[0],1.1);
  }
  polygon(g,c[4],peak);
  polygon(g,c[5],[lip[0],lip[1],lip[2],back[1],back[0]]);
  polygon(g,c[3],[lip[3],lip[4],lip[5],back[2]]);
  line(g,lip,c[1],2.3);
  line(g,offset(lip,0,-1),c[6]);
  line(g,[lip[0],...back],c[6],1.35);
  if(vein||r>17&&rng()<.53){
    const i=1+Math.floor(rng()*3),ridge=points[i];
    const crack=[mix(back[0],back[1],rng()),mix(lip[i-1],back[1],.43),ridge[3],
      mix(ridge[2],points[i+1][2],.08+rng()*.44),ridge[1],mix(ridge[0],ridge[1],.15+rng()*.77)];
    line(g,offset(crack,-1,0),c[5],1.15);
    line(g,crack,c[0],2);
    if(vein){
      line(g,crack.slice(1,-1),region==='mine'?'#ccafff':'#8ce8ff',1.2);
      // Retain just the exposed crest. The lower seam may be behind
      // a second rock, so a glimmer there would pass through its face.
      if(exposed)exposed.edge=crack.slice(1,3);
      pixel(g,...crack[3],1.6,1.6,'#f8faff');
    }
  }
  for(let j=0;j<r*3.4;j++){
    const t=rng(),u=x+t*lean+(rng()-.5)*r*2,v=y-t*h;
    pixel(g,u,v,.7+rng()*2,1,j%3?'#0b183447':'#ddf9ff61');
  }
  g.restore();
  const moss=region==='garden';
  const snow=region==='frost';
  const start=Math.floor(rng()*(snow?2:3));
  if(snow||moss||rng()<.52){
    const stop=snow?6:Math.min(6,start+2+Math.floor(rng()*3));
    const crest=[lip[0],back[0],mix(back[0],back[1],.82),mix(back[1],back[2],.4),back[2],lip[5]];
    cover(g,rng,lip.slice(start,stop),moss,depth*.7,snow?crest.slice(start):null);
  }
  if(moss)cover(g,rng,points.slice(0,3).map(p=>p[1]),true,2.3);
  if(h>38&&snow&&rng()<.72)cover(g,rng,points.slice(0,3).map(p=>p[1]),moss,2.8);
}

export function paintBoulder(g,variant,region,exposed){
  const c=palettes[region],rng=randomFrom(9221+57361*variant+157*c[2].charCodeAt(2));
  g.save();g.lineJoin='round';
  const blocks=formations[variant];
  for(const form of blocks){
    const [x,y,r]=form;
    ellipse(g,'#0b172c91',x+2,y+2,r,r*.39);
    const vein=(region==='mine'||region==='cavern')&&form[3]>36&&variant%2===1;
    block(g,rng,form,c,region,vein,exposed);
  }
  // Blue-grey talus is grouped at the toes of the fracture, never in a ring.
  for(let i=0;i<14;i++){
    const x=(i%3?1:-1)*(14+rng()*28),y=16-Math.abs(x)*.22+rng()*6;
    const r=1+rng()**2*5,h=r*(.43+rng()*.61);
    const lip=[[x-r,y],[x-r*.43,y-h],[x+r*.44,y-h*.82],[x+r,y],[x+.29*r,y+1.5]];
    ellipse(g,'#08173099',x+.8,y+1.2,r+.9,r*.48);
    polygon(g,c[2],lip);
    polygon(g,c[4],[lip[0],lip[1],lip[2],[x-.15*r,y]]);
    line(g,lip.slice(0,3),region==='frost'?'#c4e3f4':c[5],.92);
  }
  g.restore();
}
