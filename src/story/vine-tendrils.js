import {canvas,randomFrom,ellipse,polygon} from '../engine/pixels.js';
import {captive,nest} from './vine-stage.js';

// Stations indicate bends, not line segments. Subdivide each span with
// smaller kinks, then build a bark ribbon with asymmetric ridges.
function split(points,rand,rough){
  const out=[points[0]];
  function bend([x,y],[u,v]){
    const dx=u-x,dy=v-y;
    if(dx*dx+dy*dy<26){out.push([u,v]);return;}
    const f=(rand()-.5)*rough,t=.4+rand()*.2;
    const mid=[x+t*dx-f*dy,y+t*dy+f*dx];
    bend([x,y],mid);bend(mid,[u,v]);
  }
  for(let i=1;i<points.length;i++)bend(points[i-1],points[i]);
  return out;
}

function root(g,points,radius,rand,depth,above=false){
  const path=split(points,rand,above?.17:.18);
  const bark=path.map(([x,y],i)=>{
    const [a,b]=path[Math.max(0,i-1)],[u,v]=path[Math.min(path.length-1,i+1)];
    const length=Math.hypot(v-b,u-a)||1;
    const r=.25+radius*(1-i/(path.length-1))**.74*(.73+rand()*.46);
    return {x,y,r,nx:(b-v)/length,ny:(u-a)/length};
  });
  if(depth){
    for(let i=depth===2?18+Math.floor(rand()*15):5;i<bark.length-4;i+=Math.floor(10+rand()*15)){
      const {x,y,r,nx,ny}=bark[i],side=rand()<.5?-1:1;
      const len=(.6+rand()*.8)*Math.min(depth===2?56:23,r*16);
      const spur=[[x,y]];
      for(let j=1;j<=3;j++){
        const a=len*j/3,b=side*a*(1+rand()*.5);
        spur.push([x+ny*a*.66+nx*b,y-nx*a*.66+ny*b]);
      }
      root(g,spur,r*.36,rand,depth-1);
    }
  }
  function ridge(color,w,offset,dy){
    const side=k=>bark.map(({x,y,nx,ny,r})=>[x+nx*r*k,y+ny*r*k+dy]);
    polygon(g,color,[...side(offset-w),...side(offset+w).reverse()]);
  }
  ridge(above?'#180f09':'#031923',1.18,0,above?.8:1);
  ridge(above?'#503428':'#133839',.83,0,0);
  ridge(above?'#956637':'#2b5550',.39,.09,-.45);
  ridge(above?'#ba9a58':'#3e6c59',.13,-.07,-.85);
  if(above)for(const p of bark)if(rand()<.28){
    ellipse(g,'#304022',p.x,p.y-p.r*.5,2,1.3);
    ellipse(g,'#91a349',p.x-.4,p.y-p.r*.6,1.25,.7);
  }
}

export function submergedRoots(g){
  const rand=randomFrom(728);
  const trunks=[
    [6,[157,211],[123,242],[116,295],[80,348]],
    [7,[177,226],[168,303],[179,350],[139,416],[155,504]],
    [7,[211,227],[238,290],[279,339],[262,409],[320,468]],
    [9,[245,210],[319,271],[391,314],[425,391],[451,469],[392,526],[267,524]],
    [7,[262,241],[344,287],[421,400],[558,413],[607,460],[649,509]],
    [9,[295,200],[398,241],[485,312],[566,317]],
    [9,[339,211],[480,275],[578,294],[643,266],[753,230],[806,196]],
    [8,[327,196],[471,242],[555,287],[643,302],[703,264],[724,334],[817,391],[839,452]]
  ];
  // Fan out from the individual buttresses under Mộc Tâm's waterline.
  const feet=[[-106,-73],[-71,-58],[-39,-27],[-12,-1],[12,27],[39,47],[69,83],[104,115]];
  trunks.forEach(([r,...bends],i)=>{
    const [a,b]=feet[i];
    root(g,[[nest.x+a,nest.y-12],[nest.x+b,nest.y+15],...bends],r,rand,2);
  });
}

let vines;
export function drawBindings(g){
  if(!vines)vines=makeBindings();
  g.drawImage(vines,captive.x-132,captive.y-12,176,96);
}

function makeBindings(){
  const layer=canvas(352,192),g=layer.getContext('2d');
  g.scale(2,2);
  g.translate(132,12);
  const rand=randomFrom(302),paths=[
    [3.7,[-6,-2],[-24,8],[-48,8],[-68,19],[-89,22],[-121,37]],
    [3,[-8,2],[-28,24],[-57,35],[-91,64]],
    [2.6,[6,0],[3,21],[11,32],[-3,52],[2,72]],
    [1.9,[11,2],[27,20],[26,39],[1,53]]
  ];
  for(const [r,...points] of paths)root(g,points,r,rand,0,true);
  // Fade the tips through the waterline.
  g.globalCompositeOperation='destination-in';
  const fade=g.createRadialGradient(0,0,33,0,0,74);
  fade.addColorStop(0,'#fff');fade.addColorStop(1,'#ffffff70');
  g.scale(1.7,1);g.fillStyle=fade;g.fillRect(-78,-12,110,96);
  return layer;
}
