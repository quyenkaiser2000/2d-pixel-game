import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {outline} from '../tong-mon/inlay-art.js';
import {cell,landscape,POOL,VOID} from './layout.js';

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
  return points.map(([x,y],i)=>{
    const [a,b]=points[Math.max(0,i-2)],[u,v]=points[Math.min(points.length-1,i+2)];
    const len=Math.hypot(u-a,v-b)||1;
    const nx=(b-v)/len,ny=(u-a)/len;
    const lift=2.8+Math.max(0,ny)*5+Math.sin(i*.48)*1.2;
    return {x,y,nx,ny,base:[x+nx*2,y+ny*2],lip:[x-nx*2,y-ny*2-lift],
      turf:[x-nx*7,y-ny*7-lift*.7],foam:[x+nx*4,y+ny*4]};
  });
}

function stone(g,x,y,r,rand){
  const h=r*(.27+rand()*.32),s=rand()*.4;
  const face=[[x-r,y],[x-r*.64,y+h*.57],[x+.39*r,y+h*.65],[x+r,y-.1*h],
    [x+.32*r,y-h],[x-r*(s+.31),y-h*.73]];
  ellipse(g,'#09132a77',x+1,y+1,r*1.12,h*.94);
  polygon(g,'#1a2742',face);
  polygon(g,rand()>.5?'#3c5269':'#454c68',[face[0],face[1],face[2],[x+r*.27,y-.14*h],face[5]]);
  polygon(g,'#748297',[face[0],[x-r*.24,y-.06*h],[x+r*.27,y-.14*h],face[3],face[4],face[5]]);
  outline(g,[face[0],face[5],face[4]],'#a1b8c5',.93,false);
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
  if(left+span<6900||left>7700||top+span<2640||top>3760)return;
  shore??=traceShore();
  const visible=({x,y})=>x>=left-40&&x<left+span+40&&y>=top-44&&y<top+span+44;
  g.save();g.lineJoin='round';g.lineCap='round';
  // Localised shallows soften the last two rows of water. The lit strip at
  // the foot of the rock is broken up by stones, shadows and overhangs.
  for(const [layer,w,c] of [['foam',19,'#11375579'],['foam',12,'#215672dc'],
    ['foam',6,'#316e82'],['base',7,'#101f35'],['lip',8,'#1d344a']]){
    outline(g,shore.map(p=>p[layer]),c,w,false);
  }
  for(let i=1;i<shore.length;i++){
    const a=shore[i-1],b=shore[i];
    if(!visible(b))continue;
    const rand=randomFrom(i*7193);
    polygon(g,i%4?'#293d52':'#35475e',[a.lip,b.lip,b.base,a.base]);
    polygon(g,rand()<.54?'#425c61':'#435469',[a.turf,b.turf,b.lip,a.lip]);
    outline(g,[a.lip,b.lip],'#769496',1.2,false);
    if(rand()>.33)outline(g,[a.foam,b.foam],i%3?'#71b6bd':'#9cdee2',.85,false);
  }
  // A separate seed per edge makes the same stone straddling two baked
  // tiles identical even when the tiles are visited in the opposite order.
  for(let i=0;i<shore.length;i++){
    const p=shore[i];
    if(!visible(p))continue;
    const rand=randomFrom(1987+i*72839);
    const {x,y,nx,ny}=p;
    const patch=Math.sin(i*.23)+Math.cos(i*.41);
    if(patch>-.36){
      stone(g,x-nx*3,y-ny*3-2,4+rand()*7,rand);
      if(patch>.3)stone(g,x+nx*5,y+ny*5,2+rand()*4,rand);
    }
    if(rand()<.24)reeds(g,x-nx*7,y-ny*7-1,rand);
    if(rand()<.45){
      const d=8+rand()*7;
      g.fillStyle='#99d3d960';g.fillRect(Math.round(x+nx*d-3),Math.round(y+ny*d),2+rand()*7,1);
    }
  }
  g.restore();
}
