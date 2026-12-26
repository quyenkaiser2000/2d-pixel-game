import {clamp,ellipse,polygon,randomFrom} from '../../engine/pixels.js';
import {field} from '../tong-mon/terrain-field.js';
import {arc,diamond,outline,TAU,wash} from '../tong-mon/inlay-art.js';
import {surveyRoad} from '../snow-road-art.js';
import {paths,bridges,bossSeat,den,PATH} from './layout.js';
import {onPass,passCourses,drawPass} from './pass-art.js';
import {directions} from '../../characters/directions.js';

// Round the inside of a bend within the cleared trail. Shared forks have
// a single apron instead of three rows of flagstones on top of each other.
const forks=paths.flat().filter((p,i,all)=>all.findIndex(q=>q[0]===p[0]&&q[1]===p[1])!==i)
  .filter(([x,y])=>!bridges.some(([u,v,w])=>Math.abs(y-v)<50&&Math.abs(x-u)<w/2+64));
function bends(route){
  const points=[route[0]];
  for(let i=1;i<route.length-1;i++){
    const [x,y]=route[i];
    const toward=([u,v])=>{
      const k=Math.min(.32,57/Math.hypot(x-u,y-v));
      return [(u-x)*k,(v-y)*k];
    };
    const [ax,ay]=toward(route[i-1]),[bx,by]=toward(route[i+1]);
    for(let j=0;j<=6;j++){
      const a=(1-j/6)**2,b=(j/6)**2;
      points.push([x+a*ax+b*bx,y+a*ay+b*by]);
    }
  }
  return [...points,route.at(-1)];
}

const surveys=paths.map((route,r)=>surveyRoad(bends(route),()=>30).map((p,i)=>({...p,seed:7919*(r+1)+2137*i})));
const passes=surveys.flatMap(track=>passCourses(track.filter(onPass)));

// Lift the pose as a foot crosses an actual stone lip, including on bends.
// The camera, shadow and hitboxes stay on the continuous grade.
export function stepLift(hero){
  if(!hero.stride||hero.mounted||!onPass(hero))return 0;
  const axis=directions[hero.moveDirection||hero.direction];
  if(!axis)return 0;
  let lift=0;
  for(const {lip,rise} of passes){
    const u=hero.x-lip.x,v=hero.y-lip.y;
    if(Math.abs(u)>50||Math.abs(v)>40)continue;
    const {dx,dy}=lip,len=Math.hypot(dx,dy);
    const across=Math.abs(u*dx+v*dy)/(len*len);
    const distance=Math.abs(u*dy-v*dx)/len;
    if(across>1.1||distance>=7)continue;
    const speed=(axis.x*dy-axis.y*dx)/len;
    const pace=Math.abs(speed)*(speed*dx>0?.5:.32);
    const edge=clamp((1.1-across)*5,0,1);
    lift=Math.max(lift,rise*pace*edge*Math.cos(distance*Math.PI/14)**2);
  }
  return lift;
}

const rows=surveys.flat().filter(p=>!onPass(p));
const limestone=['#939577','#818976','#98997e','#a7a388','#8f927b'];
const shale=['#686b71','#787876','#898388','#878684','#7d767b'];
const line=(g,path,color,w)=>outline(g,path,color,w,false);

// Carve in the tangent plane of the track. Drop the riser in screen space,
// independent of travel direction, so both passes are lit from the same side.
export function flag(g,point,offset,w,h,rise,tones,rand) {
  const skew=rand()*.17-.085;
  const at=(s,t)=>point(s*h+t*skew*w,offset+t*w);
  const a=.55+rand()*.35,b=.72+rand()*.24;
  const face=[at(-1,-a),at(-a,-1),at(.6,-.98),at(.99,-b),at(.96,.7),
    at(.75,.97),at(-a,1),at(-1,.69)];
  const drop=n=>face.map(([x,y])=>[x,y+n]);
  polygon(g,'#1c2d32a1',drop(rise+1));
  polygon(g,'#394948',drop(rise));
  polygon(g,'#586358',drop(rise*.55));
  polygon(g,tones[Math.floor(rand()*tones.length)],face);
  for(let i=0;i<face.length;i++){
    const p=face[i],q=face[(i+1)%face.length];
    const light=q[0]-p[0]-(q[1]-p[1])*.63;
    line(g,[p,q],light>0?'#f6e9bc9c':'#4a52486b',light>0?.95:.7);
  }
  if(rand()<.44) {
    const fault=[at(-.92,.37),at(-.26,.28),at(-.05,.42),at(.39,.21)];
    line(g,fault.map(([x,y])=>[x+.5,y+.9]),'#efffca6b',.7);
    line(g,fault,'#33403bc4',.85);
  }
  for(let i=0;i<6;i++) {
    const [x,y]=at(rand()*1.66-.83,rand()*1.74-.87);
    ellipse(g,i%2?'#48574975':'#fdf5bf5c',x,y,1.3*rand()+.3,.56);
  }
  if(rand()<.6) {
    const side=rand()>.5?1:-1;
    for(let i=0;i<7;i++) {
      const [x,y]=at(.54-rand()*1.2,side*(1-rand()*.32));
      ellipse(g,'#334e3ed6',x,y+.7,2.5,1.25);
      ellipse(g,i%2?'#667d46':'#859554',x-.5,y,2,1.1);
    }
  }
}
export function drawOldRoad(g,left,top,span,at) {
  for(const {x,y,point,seed,drift} of rows){
    if(x<left-70||y<top-68||x>left+span+70||y>top+span+68||at(x,y)!==PATH)continue;
    if(forks.some(([u,v])=>(x-u)**2+((y-v)/.58)**2<36**2))continue;
    const rand=randomFrom(seed);
    const gap=Math.min(Math.hypot(x-den[0],y-den[1]),Math.hypot(x-bossSeat[0],y-bossSeat[1]));
    const strength=clamp((gap-195)/165,0,1);
    if(!strength)continue;
    const approach=bridges.some(([u,v,w])=>Math.abs(y-v)<42&&Math.abs(x-u)<w/2+90)
      || Math.abs(x-3600)<60&&y>4660 || Math.abs(x-1580)<48&&Math.abs(y-1420)<120;
    const tones=(y<1630&&x>3200||x>6120&&y>4110)?shale:limestone;
    const wear=field(x/103,y/88,73);
    g.globalAlpha=strength;
    wash(g,x,y,59,34,tones===shale?'#b29abc25':'#c9ab7040');
    const width=approach?37:24+11*wear+rand()*5;
    const split=width*(rand()-.5)*.89+drift;
    for(const side of [-1,1]){
      const edge=side*width+rand()*3;
      const [u,v]=point(0,edge+side*6);
      if(at(u,v)!==PATH)continue;
      for(let i=0;i<8;i++){
        const [a,b]=point(rand()*15-7,edge+side*rand()*15);
        const r=.6+rand()**3*2.4;
        ellipse(g,'#2c393777',a,b+.9,r,r*.56);
        ellipse(g,rand()>.5?'#bfa87c97':'#555e499e',a,b,r,r*.52);
      }
      if(!approach&&rand()>(.22+.84*wear)*strength)continue;
      const center=(edge+split)/2,half=Math.abs(edge-split)*.48;
      const reach=4.3+rand()*1.9;
      if(half>12&&rand()<.66){
        const cut=rand()*.54-.27;
        for(const side of [-1,1])flag(g,point,center+half*(side+cut)*.5,
          half*(1-side*cut)*.47,reach,1+rand()*.82,tones,rand);
      }else flag(g,point,center,half,reach,1+rand()*.82,tones,rand);
    }
  }
  g.globalAlpha=1;
  drawPass(g,passes,left,top,span);
  for(const [x,y] of forks){
    if(x<left-70||x>left+span+70||y<top-50||y>top+span+50||at(x,y)!==PATH)continue;
    g.save();g.translate(x,y);g.scale(1,.58);
    const rand=randomFrom(x*73+y);
    wash(g,0,4,65,61,'#142825ba');
    ellipse(g,'#263934',0,5,46,46);
    ellipse(g,'#48594d',0,2,46,46);
    for(let i=0;i<14;i++){
      const a=i*TAU/14;
      g.save();g.rotate(a);
      const r=43+rand()*4;
      const p=[[23,-4],[r-4,-9],[r,-7],[r,7],[r-3,9],[23,4]];
      polygon(g,y<1530&&x>3200?shale[i%5]:limestone[i%5],p);
      line(g,p.slice(1,4),'#d0c497',1.3);
      line(g,[p[0],p[1]],'#2f433c',1);
      arc(g,0,0,38,38,-.184,.18,'#394940',3);
      arc(g,0,0,38,38,-.184,.18,'#c6ad6a',1.25);
      if(i%2===1)diamond(g,38,0,3.5,3,'#e6c57c');
      for(let j=0;j<9;j++){
        g.fillStyle=j%2?'#ded18eaa':'#3443315c';
        g.fillRect(25+rand()*16,rand()*12-6,1.3+rand(),1.4);
      }
      if(rand()<.5)for(let j=0;j<14;j++){
        const px=r+rand()*7-4,py=rand()*16-9;
        ellipse(g,'#203735',px,py+1,2.9,2.3);
        ellipse(g,j%2?'#728349':'#556b43',px,py,2.6,2.1);
      }
      g.restore();
    }
    ellipse(g,'#152f30',0,0,26,26);
    ellipse(g,'#295045',0,0,22,22);
    diamond(g,0,0,6,6,'#d5bf82');
    diamond(g,0,0,4,4,'#7bd9ab');
    arc(g,0,0,23,23,0,TAU,'#c4ad6b',1.3);
    for(let i=0;i<4;i++){
      g.rotate(TAU/4);diamond(g,12,0,9,4,'#bdb37e');diamond(g,12,0,6,2,'#628772');
    }
    g.restore();
  }
}
