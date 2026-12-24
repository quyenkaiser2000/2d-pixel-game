import {canvas,clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {wash,TAU} from '../tong-mon/inlay-art.js';

// The root fan is planted on the forest shelf, not at the centre of the
// boss fight. Branch joints and veins below are in the artwork's coordinates.
const W=1536,H=1024,foot=1008,scale=720/W;
const rootLine=988;
const {sin,cos,PI}=Math;
const fract=x=>x-Math.floor(x);

// Flatten the shadows onto the ground. Separate contact patches follow the
// rocks and root tips instead of floating under the whole tree like a disc.
export const rootShade=smallSprite(880,225,54,g=>{
  g.translate(0,(rootLine-foot)*scale);
  wash(g,18,-64,418,145,'#08292d68');
  wash(g,-112,-29,231,79,'#05262a69');
  wash(g,127,-31,219,74,'#05262a75');
  for(const [x,y,r] of [[-260,-14,89],[-175,-5,105],[-94,6,88],[-14,0,143],
    [48,4,62],[147,-1,74],[233,-11,85],[282,-19,67]]){
    wash(g,x+4,y-7,r,24,'#09282f94');
    wash(g,x,y,r*.84,12,'#06141ba9');
  }
},{density:1});

// Short, irregular banks of moss lap over the contact edge of the stones.
// No clump extends into the inlaid circle in front of the tree.
const rootBed=smallSprite(1512,80,36,g=>{
  const rand=randomFrom(51442);
  for(const [x,y,w] of [[-657,-28,39],[-565,-7,67],[-475,-1,46],[-391,7,36],
    [-292,12,38],[-238,19,46],[-122,10,35],[-47,14,61],[81,19,23],
    [207,3,46],[287,6,59],[439,-14,52],[533,-20,52],[624,-38,77]]){
    wash(g,x,y,w*1.62,20,'#28676299');
    for(let i=0;i<w*1.19;i++){
      const dx=(rand()-.5)*2*w,b=y+(rand()-.5)*18+sin(12*dx/w)*6;
      const a=x+dx,r=1+rand()*4;
      g.fillStyle='#0b2528';g.fillRect(a-r,b,r*2,4);
      g.fillStyle=['#21524a','#2e5953','#275046','#386656'][i%4];
      g.fillRect(a-r,b-2,r*2,3.5);
      if(rand()<.35){
        g.fillStyle=rand()<.3?'#72ae81':'#528967';
        g.fillRect(a-r,b-3,r,2);
      }
    }
    for(let i=0;i<5;i++){
      const a=x+(rand()-.5)*w,b=y+rand()*6;
      for(let j=0;j<6;j++){
        const dx=rand()*35-17,dy=rand()*15+3-Math.abs(dx)*.28;
        polygon(g,'#0c3237',[[a,b+2],[a+dx*.3-5,b-dy*.5],[a+dx,b-dy],[a+dx*.7+3,b-dy*.4]]);
        polygon(g,j%2?'#417e5e':'#2e6052',[[a,b],[a+dx*.3-3,b-dy*.56],[a+dx,b-dy],[a+dx*.7+2,b-dy*.42]]);
        if(j%3===1)polygon(g,'#79be8d',[[a,b],[a+dx*.33-2,b-dy*.62],[a+dx,b-dy]]);
      }
    }
  }
},{density:1});

// Push the more distant trees back where they show through the forks.
const shadeUnderCrown=smallSprite(W,0,H,g=>{
  g.translate(-W/2,0);
  wash(g,855,342,663,339,'#071c30a8');
  wash(g,409,507,390,312,'#103041b8');
  wash(g,1183,487,349,290,'#103041ac');
  wash(g,375,536,349,205,'#28605d73');
  wash(g,1208,594,291,181,'#3c907343');
},{density:.25});

const skylight=smallSprite(416,7,414,g=>{
  g.save();
  g.transform(1,0,-.37,1,56,0);
  const c=g.createLinearGradient(0,0,0,368);
  c.addColorStop(0,'#8afcf400');c.addColorStop(.24,'#8afcf424');
  c.addColorStop(.72,'#b7ffda12');c.addColorStop(1,'#b7ffda00');
  for(const [x,w] of [[0,104],[-20,38],[11,14],[-59,4],[51,17],[72,4]])
    polygon(g,c,[[x*.8-w*.36,0],[x*.8+w*.36,0],[x+w,379],[x-w,379]]);
  g.restore();
  wash(g,-64,303,128,48,'#78ffd22e');
},{density:.5});

const corona=smallSprite(460,187,187,g=>{
  wash(g,0,0,228,186,'#2abbb72b');
  wash(g,0,0,116,113,'#00edcc3a');
  wash(g,0,0,49,51,'#00e9d456');
},{density:.5});
const gleam=smallSprite(84,42,42,g=>{
  wash(g,0,0,41,41,'#04ebec48');
  wash(g,0,0,15,15,'#09ffd665');
  wash(g,0,0,6,6,'#bdfff0aa');
},{density:1});
const mote=smallSprite(42,21,21,g=>{
  wash(g,0,0,20,20,'#17ecb73c');
  wash(g,0,0,7,7,'#31ffd594');
  g.fillStyle='#dcfff8';g.fillRect(-1.6,-2,3.2,4);
},{density:1});

// A pulse follows the exposed grain in each buttress. Interpolate by distance
// to keep the flow even on the sharp turns between root and trunk.
function vein(points){
  let length=0;
  const stops=points.map(([x,y],i)=>{
    if(i)length+=Math.hypot(x-points[i-1][0],y-points[i-1][1]);
    return {x,y,d:length};
  });
  return (g,u)=>{
    const d=u*length,i=stops.findIndex(p=>p.d>d);
    if(i<1)return;
    const a=stops[i-1],b=stops[i],f=(d-a.d)/(b.d-a.d);
    gleam(g,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
  };
}
const veins=[
  vein([[262,984],[318,938],[369,895],[430,871],[497,856],[553,831],[582,784],[611,751],[658,720],[710,677],[776,605],[836,588],[858,549]]),
  vein([[444,984],[483,918],[508,901],[549,876],[565,840],[594,810],[622,791],[637,758],[678,732],[713,685]]),
  vein([[1160,984],[1114,954],[1073,939],[1048,897],[1053,865],[1021,834],[945,797],[914,760],[887,722],[854,702],[824,642]]),
  vein([[929,995],[881,966],[822,931],[774,903],[716,883],[668,849],[622,843],[570,812]])
];

function sap(g,t){
  const pulse=sin(t*1.72);
  g.save();
  g.globalCompositeOperation='lighter';
  if(graphics.light){
    g.globalAlpha=.68+.21*pulse;
    corona(g,770,777);
    g.globalAlpha=.22+.09*pulse;
    corona(g,764,936);
  }
  if(graphics.treeAura){
    for(const [i,path] of veins.entries()){
      for(let j=0;j<5;j++){
        const u=fract(t*(.146+.023*i)+i*.41-j*.019);
        g.globalAlpha=sin(PI*u)*(.91-j*.173);
        path(g,u);
      }
    }
    g.globalAlpha=.68+.3*pulse;
    gleam(g,770,776);
    for(let i=0;i<8;i++){
      const u=fract(t*.23+i*.375+i*i*.03);
      g.globalAlpha=.8*sin(PI*u);
      mote(g,770+(15+22*u)*sin(i*52+u*3.8),797-105*u);
    }
  }
  g.restore();
}

// New growth hangs from sockets on the underside of each branch. The stem
// is a chain of fixed-length segments, projected at the same pitch as the
// ground seals. A gust reaches the tip later than the base.
const sprigs=Array.from({length:18},(_,i)=>
  smallSprite(38,7,24,g=>{
    const rand=randomFrom(5108+i*8450);
    g.fillStyle='#14473d';g.fillRect(-1,0,2,13);
    for(let j=0;j<2+i%3;j++){
      const x=(j%2?-1:1)*(4+rand()*11),y=rand()*11-3,h=6+rand()*6;
      const w=1.6+rand()*2.1;
      const a=x*.55,b=y+h*.43;
      polygon(g,'#0c363b',[[0,y],[a-w-1,b],[x,y+h+1],[a+w+1,b+2]]);
      polygon(g,['#156255','#268572','#31927b','#59bf98'][(j+i)%4],
        [[0,y],[a-w,b],[x,y+h],[a+w,b+1]]);
      polygon(g,'#91efbd9e',[[0,y],[a-w,b],[x,y+h-2]]);
    }
  },{density:1}));
const buds=smallSprite(20,6,14,g=>{
  polygon(g,'#13747b',[[0,-4],[-7,4],[-2,11],[6,3]]);
  polygon(g,'#33cabe',[[0,-4],[-5,4],[-1,8],[4,3]]);
  polygon(g,'#c2fff5',[[0,-4],[-4,3],[0,6],[2,3]]);
  polygon(g,'#85efe0',[[1,-3],[6,0],[7,5],[3,2]]);
},{density:1});

const tendrils=[
  [55,566,13],[116,545,20],[185,680,12],[255,527,11],[289,527,18],
  [371,483,14],[437,612,17],[702,392,13],[755,429,11],[925,326,19],
  [1094,440,18],[1121,435,11],[1235,198,13],[1320,622,19],
  [1349,226,17],[1391,455,15],[1436,517,13]
];
function newGrowth(g,t,viewX,viewY){
  for(const [ax,ay,count] of tendrils){
    const phase=ax*.061,wind=t*1.46-ax*.007;
    let x=ax,y=ay;
    for(let i=0;i<count;i++){
      const f=i/count;
      const roll=wind-1.64*f;
      const bend=.14*sin(phase+f*6)+f*(.26*sin(roll)+.13*sin(t*.74+phase)+viewX);
      const pitch=.24*sin(roll*.8+phase)+f*viewY;
      x+=9*sin(bend)*cos(pitch);
      y+=9*(.835*cos(bend)*cos(pitch)+.55*sin(pitch));
      const variant=(i*7+ay)%sprigs.length;
      const tip=i===count-1,bloom=ay%3!==1;
      if(tip||i===count-2&&variant%2){
        if(bloom)buds(g,x,y);
        else {g.fillStyle='#418f6f';g.fillRect(x-1,y,2,6);}
        if(graphics.treeAura&&tip&&bloom){
          g.globalAlpha=.47+.31*sin(phase+t*1.83);
          gleam(g,x,y+4);g.globalAlpha=1;
        }
      }else{
        sprigs[variant](g,x,y);
        if(bloom&&f>.5&&variant%4===0)buds(g,x+6*sin(variant),y+6);
      }
    }
  }
}

const rng=randomFrom(5542);
const drifting=Array.from({length:52},(_,i)=>{
  const [x,y]=tendrils[i%tendrils.length];
  return {x,y,seed:rng()*TAU,period:4.2+rng()*4.4,depth:rng()};
});

function drift(g,t,viewX,viewY){
  for(let i=0;i<drifting.length*graphics.particles/100;i++){
    const {x,y,seed,period,depth}=drifting[i],u=fract(t/period+seed);
    const a=seed*5+u*8;
    const dx=34*sin(a)+u*85,dy=18*cos(a*.63);
    const px=x+dx+viewX*depth*96;
    const py=y+dy+viewY*depth*127+u*(927-y);
    g.globalAlpha=sin(PI*u)*(.5+depth*.48);
    if(i%3){
      mote(g,px,py);
    }else{
      // The leaf turns edge-on, then exposes its lighter underside.
      const turn=sin(a*1.7),w=(5+depth*7)*cos(a),h=sin(a*.8)*6;
      polygon(g,turn<0?'#58bd97':'#acffdc',[[px-w,py-h],[px+2,py-turn*5],[px+w,py+h],[px-2,py+turn*5]]);
    }
  }
  g.globalAlpha=1;
}

// Keep the outer crown opaque. Only the material immediately between the
// camera and an actor is cut away, including the actor's overhead name.
function reveal(g,x,y,boss){
  g.save();
  // At the flanks, crossing the depth plane only touches the very tips.
  // Bring the cutaway in gradually instead of popping an entire root away.
  g.globalAlpha=clamp((foot-y)*scale/68,0,1);
  g.translate(x,y-(boss?103:32)/scale);
  g.scale((boss?270:130)/scale,(boss?236:112)/scale);
  const fade=g.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,'#000');
  fade.addColorStop(.43,'#000000f9');
  fade.addColorStop(.66,'#000000a1');
  fade.addColorStop(1,'#00000000');
  g.globalCompositeOperation='destination-out';
  g.fillStyle=fade;
  g.fillRect(-1,-1,2,2);
  g.restore();
}

export function spiritTree(p,image){
  const {x,y}=p;
  const behind=a=>a.y<y&&a.y>y-foot*scale-80&&Math.abs(a.x-x)<W*scale/2+135;
  let layer;
  function drawGrove(ctx,hero,hunts,t,reduced){
    if(reduced)t=0;
    const masked=behind(hero)||hunts.some(h=>h.hp&&behind(h));
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.translate(-W/2,-foot);
    ctx.imageSmoothingEnabled=true;
    // Allocate a separate compositing surface only on the far side. Most
    // frames (including the usual fight) draw straight to the scene.
    if(masked)layer??=canvas(W,H).getContext('2d');
    const g=masked?layer:ctx;
    if(masked)g.clearRect(0,0,W,H);
    if(graphics.shadows)shadeUnderCrown(g,W/2,0);
    g.drawImage(image,0,0,W,H);
    rootBed(g,W/2,rootLine);
    if(graphics.rays){
      g.save();
      g.globalCompositeOperation='lighter';
      g.globalAlpha=.74+.21*sin(t*.63);
      skylight(g,377+sin(t*.72)*13,457);
      g.globalAlpha=.61+.18*cos(t*.54);
      skylight(g,1240+cos(t*.55)*17,418);
      g.restore();
    }
    sap(g,t);
    if(graphics.foliage){
      const viewX=reduced?0:.19*clamp((x-hero.x)/360,-1,1);
      const viewY=reduced?0:.27*clamp((hero.y-y)/340,-1,1);
      newGrowth(g,t,viewX,viewY);
      if(!reduced&&graphics.particles)drift(g,t,viewX,viewY);
    }
    if(masked){
      if(behind(hero))reveal(g,W/2+(hero.x-x)/scale,foot+(hero.y-y)/scale,false);
      for(const h of hunts)if(h.hp&&behind(h))reveal(g,W/2+(h.x-x)/scale,foot+(h.y-y)/scale,true);
      ctx.drawImage(layer.canvas,0,0);
    }
    ctx.restore();
  }
  return {...p,drawGrove,size:440,h:H*scale,anchor:(H-foot)*scale,w:W*scale};
}
