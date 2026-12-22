import {ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {field,fieldNode} from '../tong-mon/terrain-field.js';
import {arc,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {LAVA} from './layout.js';
import {flowAt,stream,heatPulse,clearance} from './lava-flow.js';
import {drawFalls} from './lava-falls.js';
export {drawBanks} from './lava-banks.js';

const {sin,cos,PI,abs}=Math;
const slag=[[39,23,33],[65,26,35],[101,31,34],[135,33,30],[158,36,24],
  [181,45,21],[205,52,18],[225,61,16],[245,79,18],[255,112,24],
  [255,164,38],[255,196,66],[255,222,104],[255,241,167]];

// A broken floating skin over an incandescent substrate. Broad folds steer the
// thinner seams, with the hottest filaments kept narrower than the red margins.
export function magmaPixel(x,y,hot,broad,medium,grain){
  if(hot<.32)return slag[0];
  if(hot<.78)return slag[4];
  const axis=stream(x,y);
  // Folds run along the three channels, then wrap around the lake island.
  const across=axis?x-axis[y]*.81:x>5540?Math.sqrt((x-6216)**2+((y-3240)*1.7)**2)*.68:y;
  const u=across+broad*47+medium*14+grain*2.4;
  const v=axis?y:x+y*.32;
  const fold=field(u/29,v/80,447),crust=field(u/13+fold*.45,v/32+medium*.24,117);
  const phase=u/49+fold*.92;
  const gap=abs(phase-Math.round(phase));
  const heat=medium*.25+broad*.13+crust*.38+grain*.08+fold*.16;
  // Slower, cooler folds raft into islands of dusky crust. Fine incandescent
  // fractures remain between the plates as the substrate opens up.
  const crustMask=Math.max(0,.45-crust)*Math.max(0,.58-broad)*30;
  const temp=4.1+(heat-.5)*20-crustMask;
  const seam=Math.max(0,1-gap*5.3,.55-abs(crust-.54)*9);
  return slag[Math.max(0,Math.min(13,Math.floor(temp+(5+medium*9+fold*1.2-temp)*seam)))];
}

const heatHaze=smallSprite(182,59,59,g=>wash(g,0,0,90,58,'#ff66147a'),{density:1});
// A raft of broken crust rides the surface. Its low, hot leading edge and
// glowing gaps remain visible against both the red and yellow currents.
const rafts=Array.from({length:7},(_,i)=>smallSprite(42,16,16,g=>{
  const rand=randomFrom(92841+i*739);
  for(let j=0;j<3+i%3;j++){
    const x=j?(rand()-.5)*25:0,y=j?(rand()-.5)*15:0;
    const size=j?1+rand()*4:5+rand()*4;
    const points=[];
    for(let k=0;k<7;k++){
      const a=k*TAU/7,r=(.56+rand()*.49)*size;
      points.push([x+cos(a)*r,y+.64*sin(a)*r]);
    }
    outline(g,points,'#b6311391',1.8);
    outline(g,points.slice(1,j?3:4),j?'#e54918':'#ff982e',1.15,false);
    polygon(g,j?'#511727':'#431724',points);
    polygon(g,j?'#8a2720':'#702022',[points[3],[x,y+1],points[0],...points.slice(4).reverse()]);
    if(!j)outline(g,[points[2],[x-1,y],[x+3,y-1]],'#ed4812',.8,false);
  }
},{density:2}));

function bubble(g,x,y,age,phase){
  const life=age/.61,bearing=TAU*phase;
  const r=3+phase*6;
  if(life<1){
    const d=r*Math.sqrt(life),h=d*(.9+.12*sin(life*12));
    const z=y-h*.32;
    g.globalAlpha=Math.min(1,age*10);
    ellipse(g,'#fb5617',x,y,d*1.3,d*.58);
    ellipse(g,'#9b2117',x,z,d,h*.78);
    ellipse(g,'#d33912',x-.12*d,z-.21*h,d*.83,h*.56);
    arc(g,x,y,d,d*.55,.12,2.8,'#ffba33',1.45);
    arc(g,x,z,d*.74,h*.61,3.44,4.7,'#ffdd61',1.4);
    arc(g,x,z,d*.82,h*.66,4.81,5.21,'#fff19a',1);
    return;
  }
  const f=(age-.61)/.39,ring=r*(.79+f*1.66);
  g.globalAlpha=1-f;
  ellipse(g,'#ffcf49',x,y,r*1.3*(1-f),r*.68*(1-f));
  for(let i=0;i<3;i++){
    const a=bearing+i*TAU/3;
    arc(g,x,y,ring,ring*.45,a,a+1.4,'#ffe986',1.3);
    if(i*33>=graphics.particles)continue;
    const u=x+cos(a)*(r+f*11),v=y+sin(a)*ring*.44-50*f*(1-f);
    ellipse(g,'#fa571e',u,v,1.9,2);
    ellipse(g,'#ffe177',u,v,1.3,1.3);
  }
}

// Thin, torn filaments of hot melt converge in the direction of travel.
// A cached tapered path keeps the moving highlights small even on the lake.
const slip=smallSprite(32,24,24,g=>{
  outline(g,[[-7,-20],[-4,-8],[0,2],[0,8],[3,17]],'#ef451878',4,false);
  outline(g,[[-6,-16],[-1,-4],[1,4],[1,10],[4,15]],'#ffb326',1.6,false);
  outline(g,[[-6,-18],[-2,-7],[0,-4]],'#ffe571',1,false);
  outline(g,[[5,-5],[7,1],[7,8]],'#ff791a',1.4,false);
},{density:1.5});

// Shore clearance and the direction at the source are invariant. Cache
// rejected cells too, so walking through a dry district does no river work.
const step=48;
const streams=new WeakMap();
function sample(at,i,j){
  const a=i+Math.floor(fieldNode(i,j,51)*step),b=j+Math.floor(fieldNode(i,j,32)*step);
  if(at(a,b)!==LAVA||at(a,b-40)!==LAVA||at(a,b+25)!==LAVA||
     at(a-24,b)!==LAVA||at(a+24,b)!==LAVA)return null;
  const seed=fieldNode(i,j,95),phase=fieldNode(i,j,20);
  const {dx:vx,dy:vy}=flowAt(a,b);
  const limit=seed<.13?5:28;
  if(clearance(at,a-vx*limit,b-vy*limit)<.4||
     clearance(at,a+vx*limit,b+vy*limit)<.4)return null;
  return {a,b,seed,phase,vx,vy};
}
function currents(g,{x,y,width,height},t,at,heightAt){
  let flow=streams.get(at);
  if(!flow)streams.set(at,flow=new Map());
  for(let j=Math.floor((y-48)/step)*step;j<y+height+100;j+=step){
    for(let i=Math.floor((x-100)/step)*step;i<x+width+100;i+=step){
      const key=j*16384+i;
      let cell=flow.get(key);
      if(cell===undefined)flow.set(key,cell=sample(at,i,j));
      if(!cell)continue;
      const {a,b,seed,phase,vx,vy}=cell;
      const age=(t*(seed<.13?.4:.158)*(1+phase*.5)+seed)%1;
      const pulse=sin(age*PI);
      const travel=(age-.5)*(seed<.13?9:55);
      const u=a+vx*travel+2.6*sin(phase*TAU+4*age),v=b+vy*travel;
      const z=v-heightAt(u,v);
      if(phase<.28&&graphics.light){
        g.globalAlpha=pulse*(.18+.36*heatPulse(a,b,t));heatHaze(g,u,z);
      }
      if(seed<.13){
        bubble(g,u,z,age,phase);
      }else if(seed<.45){
        g.save();g.translate(u,z);g.rotate(-Math.atan2(vx,vy));g.globalAlpha=pulse*.41;
        slip(g,0,0);g.restore();
      }else{
        const r=2+phase*6,dx=seed*6-3;
        g.globalAlpha=pulse*.8;
        if(seed>.73){
          rafts[Math.floor(phase*rafts.length)](g,u,z);
        }
        g.fillStyle=seed<.73?'#ffb82c':'#ffdd69';
        g.fillRect(u-r,z+1,r,1.25);
        g.fillRect(u+dx,z+r*.5,r*.53,1);
      }
      if(phase<graphics.particles*.0027){
        const f=(t*(.32+seed*.21)+phase*3)%1;
        g.globalAlpha=sin(PI*f);
        g.fillStyle=seed<.68?'#ffc156':'#ffebac';
        g.fillRect(a+f*(16+seed*13)+3*sin(f*8),b-heightAt(a,b)-f*62,1.6,2.7);
      }
    }
  }
  g.globalAlpha=1;
}

export function drawMagma(g,bounds,t,reduced,at,heightAt){
  g.save();
  if(!reduced&&graphics.water)currents(g,bounds,t,at,heightAt);
  drawFalls(g,bounds,t,reduced,at,heightAt);
  g.restore();
}
