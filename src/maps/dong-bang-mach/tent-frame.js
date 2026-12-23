import {polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,path} from '../tong-mon/inlay-art.js';
import {gold,ink,line,pearl,sample,shape,tint} from './halls-stone.js';

const posts=[[-43,78],[43,78],[88,35],[88,-35],[43,-78],[-43,-78],[-88,-35],[-88,35]];
const cloths=[
  ['#271e36','#522634','#973d36','#c55938','#ffab63','#12334a','#2e726e'],
  ['#151d36','#162e49','#205263','#33868a','#78c6c2','#392036','#9e4235']
];
export const between=([x,y],[u,v],f)=>[x+(u-x)*f,y+(v-y)*f];
export const shift=(p,x,y)=>p.map(([a,b])=>[a+x,b+y]);
const sin=t=>Math.sin(t*Math.PI);

// One footprint for the skirting, poles, eaves, lanterns and guy lines.
// Local +d points out through the door. Vertical poles stay plumb after yaw.
export function tentFrame(index){
  const angle=index?-.32:.42,c=Math.cos(angle),s=Math.sin(angle);
  const height=index?76:82,peak=index?149:158;
  function at(x,d,h=0){
    return [x*c+d*s,(d*c-x*s)*.56-h];
  }
  function point(i,u,k,h){
    const [x,d]=between(posts[i],posts[(i+1)%8],u);
    return at(k*x,k*d,h);
  }
  const faces=posts.map((_,i)=>{
    const foot=u=>point(i,u,1,0);
    const wall=(u,t)=>point(i,u,1-t*.17-.022*sin(t),t*height);
    // Slight sag between load-bearing ribs and a raised, snow-catching hip.
    const roof=(u,t)=>point(i,u,.116+.978*t-.046*sin(t),
      peak+(height+8-peak)*t-9*sin(t)-sin(u)*t*(4+3*sin(t)));
    const left=foot(0),right=foot(1);
    return {i,foot,wall,roof,near:right[0]>left[0],depth:(left[1]+right[1])*.5,
      light:(left[1]-right[1])/Math.hypot(left[0]-right[0],left[1]-right[1])};
  });
  const order=[...faces].sort((a,b)=>a.depth-b.depth);
  return {index,at,faces,order,colors:cloths[index],peak,height};
}

export function spar(g,p,r){
  line(g,p,ink,r+1.6);line(g,p,'#653745',r);
  line(g,shift(p,-.45,-.55),'#bf7245',r*.62);
  line(g,shift(p,-.95,-1.08),'#ffcf7c',r*.21);
}

// Snow settles into the low spots of the outer hem and hangs below it.
function snow(g,at,rng,size){
  const lip=[],top=[];
  for(let i=0;i<=19;i++){
    const u=i/19,[x,y]=at(u),h=size*Math.sqrt(sin(u))*(.63+sin(4*u+.2)*.15+rng()*.34);
    lip.push([x,y+rng()*1.3]);top.unshift([x,y-h]);
  }
  const cap=lip.concat(top);
  polygon(g,'#101f3a9c',shift(cap,1,2.2));
  polygon(g,'#779cbd',shift(cap,0,1.2));
  polygon(g,'#bfdce7',cap);
  line(g,top,'#f7ffff',1.35);
  for(let i=2;i<18;i+=4){
    const [x,y]=lip[i];
    if(rng()<.52)continue;
    const h=2+rng()*5;
    polygon(g,'#7eaccb',[[x-1.2,y],[x+1.2,y],[x,y+h]]);
    line(g,[[x-.65,y],[x,y+h*.72]],'#d2fbff',.85);
  }
}

function canopy(g,model,face,rng){
  const {roof,near,light,i}=face;
  const [shadow,dark,base,lit,shine,trim,accent]=model.colors;
  const row=t=>sample(18,u=>roof(u,t));
  const rib=u=>sample(18,t=>roof(u,t));
  const panel=[...row(0),...rib(1),...row(1).reverse(),...rib(0).reverse()];
  const [x,y]=roof(.5,0),[u,v]=roof(.5,1);
  g.save();path(g,panel);g.clip();
  polygon(g,tint(g,x,y,u,v,shadow,dark,base,lit,base,dark),panel);
  polygon(g,light<-.18?'#0d1e3866':light>.12?'#ffdf9830':'#ffd38e0d',panel);
  // Each broad fold has a soft trough and a narrow raised edge.
  for(let j=0;j<9;j++){
    const f=(j+.24+rng()*.5)/9,drift=(rng()-.5)*.072;
    const track=a=>sample(13,t=>roof(f+a+drift*sin(t),t));
    const center=track(0);
    polygon(g,shadow+(j%2?'43':'6e'),[...center,...track(.076).reverse()]);
    polygon(g,shine+(j%2?'53':'30'),[...center,...track(-.053).reverse()]);
    line(g,center,shine+'6b',.75);
  }
  for(let j=0;j<54;j++){
    const f=rng(),t=.12+rng()*.79;
    line(g,[roof(f,t),roof(f,t+.014+rng()*.06)],j%3?'#ffefc222':'#040c2821',.72);
  }
  g.restore();
  line(g,rib(0),shadow,4);line(g,rib(0),'#915340',2.35);
  line(g,shift(rib(0),-.36,-.7),gold,1.1);
  line(g,rib(1),shadow,1.5);
  const edge=row(1);
  if(!near){
    // The receding silhouette includes the two outer rafter ends.
    line(g,edge,ink,3.4);line(g,edge,gold,1.4);
    return;
  }
  line(g,row(.83),shadow+'af',3.1);line(g,row(.83),gold,.95);
  line(g,row(.869),shine,1);
  shape(g,edge.concat(shift(edge,0,12).reverse()),trim,1.65);
  line(g,shift(edge,0,11),gold,1.67);
  line(g,shift(edge,0,2),gold,1.14);
  for(let j=0;j<6;j++){
    const f=(j+.5)/6,[a,b]=roof(f,1);
    const [l,m]=roof(f-.074,1),[r,n]=roof(f+.074,1);
    polygon(g,accent,[[l,m+3],[r,n+3],[a,b+10]]);
    line(g,[[l,m+4],[a,b+8],[r,n+4]],gold,.82);
    diamond(g,a,b+5.5,1.27,1.45,pearl);
  }
  const start=.014+rng()*.12,span=.24+rng()*.23;
  const drift=.1+rng()*.23;
  // Wind scours the high fabric. Long tapered traces follow the slope
  // down to a bank at the eave rather than floating in mid-panel.
  if(i!==0){
    for(let j=0;j<4;j++){
      const f=start+span*(.21+j*.17),length=drift*(.18+.82*rng());
      const side=k=>sample(13,t=>roof(f+k*(.002+t*t*.048)+.012*sin(4*t),1-length*(1-t)));
      const p=side(1).concat(side(-1).reverse());
      polygon(g,j%2?'#c3dfefb2':'#abc9dc69',p);
      line(g,side(-1),'#eefaff9e',.72);
    }
  }
  snow(g,f=>roof(start+f*span,.997),rng,4.2+rng()*2.1);
  if(i!==0||model.index){
    const end=.96-rng()*.1,width=.14+rng()*.16;
    snow(g,f=>roof(end-width*(1-f),.995),rng,3.6+rng()*2.4);
  }
}

function ridge(g,m){
  const y=-m.peak;
  // A vent sits on the eight rafters, capped with a second, smaller fly.
  const ring=(k,h)=>m.faces.map(f=>{
    const [x,d]=f.foot(0);return [x*k,y+d*k-h];
  });
  const rim=ring(.16,0);
  shape(g,shift(rim,0,3),'#15253b');
  line(g,shift(rim.slice(0,3),0,2),gold,1.5);
  for(const face of m.order){
    if(!face.near)continue;
    const i=face.i,j=(i+1)%8;
    shape(g,[rim[i],rim[j],[rim[j][0],rim[j][1]-8],[rim[i][0],rim[i][1]-8]],'#633b38');
    line(g,shift([rim[i],rim[j]],0,-4),'#ffcf79',2);
  }
  const cap=ring(.215,8),tip=[0,y-23];
  for(const f of m.order){
    const i=f.i,a=cap[i],b=cap[(i+1)%8];
    shape(g,[tip,a,b],f.light>0?m.colors[6]:m.colors[5],1);
    line(g,[tip,a],gold,1);line(g,[a,b],pearl,1.2);
  }
  spar(g,[[0,y-22],[0,y-32]],3.6);
  diamond(g,0,y-32,4.8,7.8,ink);diamond(g,0,y-32,3.5,6.2,gold);
  diamond(g,0,y-32,1.9,3.7,'#bcfff1');
}

export function flysheet(g,m){
  const rng=randomFrom(518+83*m.index);
  for(const face of m.order)canopy(g,m,face,rng);
  const roof=m.faces[0].roof;
  const [x,y]=roof(.5,.644),[a,b]=roof(0,.644),[u,v]=roof(1,.644);
  // Gilt lotus seal sewn into the front panel, foreshortened with the cloth.
  g.save();g.translate(x,y);g.transform(1,(v-b)/(u-a),0,1,0,0);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    line(g,[[0,9],[8,7],[12,3],[14,-1],[20,-2],[21,1],[19,2]],m.colors[1],2.6);
    line(g,[[0,9],[8,7],[12,3],[14,-1],[20,-2],[21,1],[19,2]],gold,1);
    shape(g,[[1,5],[5,-2],[11,-5],[9,1],[3,6]],m.colors[5],.8);
    line(g,[[1,5],[5,-2],[11,-5],[9,1],[3,6]],gold,1.1);
    g.restore();
  }
  diamond(g,0,-2,6,12,ink);diamond(g,0,-2,5,10.6,gold);diamond(g,0,-2,3.9,8.5,m.colors[5]);
  diamond(g,0,-2,2.25,5.5,'#ade8df');
  g.restore();
  ridge(g,m);
}
