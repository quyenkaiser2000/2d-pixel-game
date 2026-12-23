import {ellipse,pixel,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {arc,diamond,outline,path,wash} from '../tong-mon/inlay-art.js';
import {cell,landscape,POOL,VOID} from './layout.js';

const line=(g,points,c,w=1)=>outline(g,points,c,w,false);
const {max,min}=Math;

// Follow only the dry neighbours of the main lake. The missing edges
// over the void deliberately leave an open contour at the waterfall.
function traceShore(){
  const {at}=landscape(),edges=new Map(),ends=new Set(),r=cell/2;
  const key=(x,y)=>y*10000+x;
  for(let y=2656;y<=3728;y+=cell)for(let x=6928;x<=7680;x+=cell){
    if(at(x,y)!==POOL)continue;
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
      const k=at(x+cell*dx,y+cell*dy);
      if(k===POOL||k===VOID)continue;
      const u=x+r*(dx+dy),v=y+r*(dy-dx);
      const next=key(u-dy*cell,v+dx*cell);
      edges.set(key(u,v),{u,v,next});
      ends.add(next);
    }
  }
  let id=[...edges.keys()].find(k=>!ends.has(k));
  const chain=[];
  while(edges.has(id)){
    const {u,v,next}=edges.get(id);
    chain.push([u,v]);edges.delete(id);id=next;
  }
  // Smooth across cell corners in both directions. Limit the displacement
  // to keep the apparent waterline on the walkable grid's actual edge.
  const points=chain.map(([x,y],i)=>{
    let dx=0,dy=0;
    for(let j=-3;j<=3;j++){
      const [a,b]=chain[i+j]??chain[i],f=(4-Math.abs(j))/16;
      dx+=(a-x)*f;dy+=(b-y)*f;
    }
    const s=4/Math.max(4,Math.hypot(dx,dy));
    return [x+dx*s,y+dy*s];
  });
  const shore=points.map(([x,y],i)=>{
    const [a,b]=points[Math.max(0,i-2)],[u,v]=points[Math.min(points.length-1,i+2)];
    const len=Math.hypot(u-a,v-b)||1;
    const nx=(b-v)/len,ny=(u-a)/len;
    // The far wall drops into the water. The near wall disappears behind
    // its own top plane, leaving only a narrow, backlit edge.
    const mass=field(x/65,y/53,187)*.7+field(x/24,y/18,188)*.3;
    const lift=1+max(0,ny)*(6+15*mass)+mass*3;
    const base=[x+nx*2,y+ny*2],lip=[x-nx,y-ny-lift];
    const d=5+mass*7;
    return {x,y,nx,ny,mass,base,lip,turf:[x-nx*d,y-ny*d-lift*.73]};
  });
  // Bind each seam of ore to its recess even if the outlet shape changes.
  for(const [u,v,h] of [[7319,3534,19],[7214,3305,25],[7006,2910,22],
    [7140,2788,47],[7400,2756,17],[7497,2798,42],[7620,2950,26],[7523,3300,32]]){
    const p=shore.find(({x,y})=>(x-u)**2+(y-v)**2<36);
    if(p)p.height=h;
  }
  return shore;
}

// Broad deposits of submerged scree, followed by the shadow cast over
// them. Clip only the wet layers so the inlet remains open at the falls.
function shallows(g,shore,visible){
  g.save();
  const wet=shore.map(p=>p.base);
  path(g,wet);g.clip();
  line(g,wet,'#69eeff18',19);
  for(let i=2;i<shore.length-3;i+=3){
    const p=shore[i];
    if(!visible(p))continue;
    const r=16+38*field(p.x/75,p.y/48,554);
    wash(g,p.x+p.nx*6,p.y+p.ny*6,r,r*.73,p.mass>.47?'#51deb949':'#63d4ff54');
  }
  for(let i=3;i<shore.length-3;i++){
    const p=shore[i];
    if(!visible(p))continue;
    const rng=randomFrom(i*i*17433),{x,y,nx,ny,mass}=p;
    const d=5+rng()**2*29,u=x+d*nx,v=y+d*ny;
    if(mass>.46&&rng()<.71){
      const r=1+9*rng()**2;
      g.globalAlpha=.49-d*.009;
      basalt(g,u,v,r,r*(.24+rng()*.35),rng);
      if(r>5)basalt(g,u+r*rng(),v+r*.41,2+rng()*2,1,rng);
      g.globalAlpha=1;
    }
    if(rng()<.43)pixel(g,u-2,v,2+rng()*6,1,'#99e6ff80');
    const a=2+max(ny,0)*7+mass*6;
    ellipse(g,'#0a10373b',x+nx*4,y+ny*3,a*1.55,a);
  }
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i];
    if(!visible(b))continue;
    const rng=randomFrom(97647*i);
    const d=3+rng()*3;
    if(rng()<.58)line(g,[[a.x+a.nx*d,a.y+a.ny*d],[b.x+b.nx*d,b.y+b.ny*d]],
      b.ny>.5?'#98cfff70':'#a3fcffbd',.8+rng()*.7);
  }
  g.restore();
}

function basalt(g,x,y,r,h,rng){
  const cut=r*(.41+rng()*.3),tilt=r*(rng()-.5)*.25;
  const a=[x-r,y-h],b=[x-cut,y-h+.28*r],c=[x+r*.33,y-h+.33*r+tilt];
  const d=[x+r,y-h+tilt],e=[x+r*.6,y-h-r*.31],f=[x-r*.31,y-h-.43*r];
  const foot=[x-r*.91,y],k=[x-cut*.82,y+r*.3],l=[x+r*.31,y+r*.31],m=[x+r*.88,y];
  ellipse(g,'#0c12329c',x+1,y+r*.16,r*1.18,r*.39);
  polygon(g,'#131931',[a,f,e,d,m,l,k,foot]);
  polygon(g,'#414967',[a,b,k,foot]);
  polygon(g,rng()<.5?'#242c4b':'#333755',[b,c,l,k]);
  polygon(g,'#555977',[a,b,c,d,e,f]);
  polygon(g,'#777b9a',[a,[x-cut*.4,y-h-r*.03],e,f]);
  line(g,[a,f,e],'#a8c1db',.9);
  if(r>8){
    const joint=[[x-r*.18,f[1]+1],[x-r*.32,y-h],[x-r*.19,b[1]],[x-r*.23,k[1]-1]];
    line(g,joint,'#151d37aa',1.4);
    line(g,[k,l,m],'#4376929e');
    line(g,[b,c],'#a89ecd9e');
    pixel(g,x-r*.71,y-h-1,r*.22,1,'#cedcfd97');
    if(h>8)line(g,[a,[x-r*.75,b[1]+1],foot],'#a4bde35e');
  }
}

// A prismatic vein catches sky light on the upper left. The warm metal
// stroke is an incised thunder seal on the long facet, not a separate prop.
function prism(g,x,y,h,slope,engraved){
  const w=h*.19,tx=x+h*slope,ty=y-h;
  const a=[x-w,y-1],b=[x+w*.08,y+1],c=[x+w,y-1];
  const l=[tx-w,ty+h*.29],r=[tx+w,ty+h*.24],tip=[tx,ty],ridge=[tx-w*.23,ty+h*.34];
  polygon(g,'#141733',[a,l,tip,r,c,b]);outline(g,[a,l,tip,r,c,b],'#151734',2);
  polygon(g,'#443785',[b,ridge,r,c]);
  polygon(g,'#8175e5',[a,l,ridge,b]);
  polygon(g,'#b1c0ff',[l,tip,ridge]);
  polygon(g,'#6a6fde',[ridge,tip,r]);
  polygon(g,'#514bba',[a,[tx-w*.75,ty+h*.45],b]);
  polygon(g,'#9ddcff73',[l,[tx-w*.42,ty+h*.35],[x-w*.16,y-2]]);
  polygon(g,'#8874ff82',[r,[x+w*.44,y-h*.13],c]);
  line(g,[b,[x+w*.26,y-h*.1],c],'#9075ff');
  line(g,[a,l,tip],'#8ceaff',1.1);
  line(g,[l,tip,r],'#efe5ff',1.35);
  line(g,[l,ridge,r],'#d9faff',.85);
  line(g,[ridge,b],'#aaa6ff');
  if(engraved){
    g.save();g.translate(x+h*slope*.46+w*.37,y-h*.46);
    g.transform(1,-.24,-slope,1,0,0);
    const bolt=[[1,-6],[-2,0],[1,0],[-1,6]];
    line(g,bolt,'#462d79',2.8);line(g,bolt,'#ffe9aa',1.25);
    diamond(g,0,9,1.4,1.8,'#f6d19a');g.restore();
  }
}

function vein(g,p,h){
  const x=p.base[0],y=p.base[1],s=x<7304?1:-1;
  const rng=randomFrom(Math.round(x)*1537);
  wash(g,x,y-h*.54,h*.98,h*.91,'#8065ff9b');
  if(p.ny>-.1){
    wash(g,x+p.nx*7,y+5,h*.53,h*.6,'#7c96ff8a');
    for(let j=0;j<h*.45;j++){
      const d=j*1.25;
      pixel(g,x+(rng()-.6)*13+p.nx*(d*.48+2),y+3+d,1+rng()*7,1,'#adb4ff8e');
    }
  }
  const lean=.04+rng()*.24;
  prism(g,x-h*.14*s,y-2,h*(.41+rng()*.39),-s*(.16+rng()*.53),false);
  prism(g,x,y-2,h,s*lean,h>33);
  if(h>24)prism(g,x+h*.16*s,y,h*(.21+rng()*.41),s*(.35+rng()*.33),false);
  if(h>33)prism(g,x-h*.04*s,y+2,h*.28,-s*.11,false);
  for(let i=0;i<5;i++)basalt(g,x+(rng()-.5)*h*.76,y+2+i*.62,2+rng()*5,1+rng()*3,rng);
  if(h>33){
    wash(g,x+h*lean*s,y-h,13,14,'#badfff8e');
    diamond(g,x+h*lean*s,y-h-2,1.2,3.7,'#fffaff');
  }
}

function reeds(g,x,y,rand){
  for(let i=0;i<8;i++){
    const dx=(rand()-.5)*19,h=(.47+rand())*(12-Math.abs(dx)*.48);
    const u=x+dx*.36;
    polygon(g,'#14323e',[[u-2,y],[u+2,y],[u+dx*.43,y-h*.52],[u+dx,y-h]]);
    polygon(g,i%2?'#53847f':'#799b76',[[u,y-1],[u-1.8,y-h*.39],[u+dx,y-h]]);
    if(rand()<.13){
      g.fillStyle='#c7b6fc';g.fillRect(u+dx-1,y-h-2,2,3);
      g.fillStyle='#ffeef0';g.fillRect(u+dx-1,y-h-2,1,1);
    }
  }
}

let shore;
export function drawLakeBank(g,left,top,span){
  if(left+span<6880||left>7720||top+span<2630||top>3760)return;
  shore??=traceShore();
  const visible=({x,y})=>x>=left-64&&x<left+span+64&&y>=top-64&&y<top+span+80;
  g.save();g.lineJoin='round';g.lineCap='round';
  shallows(g,shore,visible);
  line(g,shore.map(p=>p.base),'#0c1b39',6);
  line(g,shore.map(p=>p.lip),'#202541',8);
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i];
    if(!visible(b))continue;
    const rand=randomFrom(i*7193);
    polygon(g,rand()<.36?'#30375a':'#1e2542',[a.lip,b.lip,b.base,a.base]);
    polygon(g,rand()<.5?'#3c5767':'#565c79',[a.turf,b.turf,b.lip,a.lip]);
    line(g,[a.lip,b.lip],b.ny<0?'#a2eafa':'#a09ec5',1.1);
    if(rand()<.46)line(g,[a.lip,a.base],'#121a36');
    if(rand()<.42)line(g,[a.base,b.base],'#619bbb');
  }
  // A seed per world edge keeps the strata joined across terrain tiles.
  // Taper the stone clusters back to the island at the waterfall mouth.
  for(let i=2;i<shore.length-2;i++){
    const p=shore[i];
    if(!visible(p))continue;
    const rand=randomFrom(1987+i*72839);
    const {x,y,nx,ny,mass}=p;
    const apron=min(1,i/9,(shore.length-1-i)/9);
    if(rand()<mass*.93){
      const r=(4+mass*(6+rand()*10))*apron;
      const h=(3+mass*5+max(0,ny)*mass*(7+rand()*18))*apron;
      basalt(g,x-nx*2,y-ny*2,r,h,rand);
      if(mass>.4){
        basalt(g,x+nx*6,y+ny*5,r*.45,h*.39,rand);
        if(ny>.25)arc(g,x,y+ny*7,r*.8,r*.17,.16,2.34,'#a3ddff8c');
      }
    }
    if(rand()<.34)basalt(g,x+nx*3,y+ny*3,2+rand()*4,1+rand()*2,rand);
    if(rand()>.45+mass*.59)reeds(g,x-nx*9,y-ny*9-1,rand);
  }
  for(const p of shore)if(p.height&&visible(p))vein(g,p,p.height);
  g.restore();
}
