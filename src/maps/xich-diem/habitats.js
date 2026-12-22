import {ellipse,randomFrom} from '../../engine/pixels.js';
import {graphics} from '../../engine/graphics.js';
import {diamond,outline,wash,TAU} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {ASH,bridges,camps,canWalk,landscape} from './layout.js';
import {terraces,onPavement,frontRun} from './court-plan.js';
import {surfaceHeightAt,tangentAt} from './elevation.js';
import {nest,fallenScales,guardSeal} from './nest-art.js';

// The packs patrol the road. Look for an undisturbed pocket to one side
// of it, never on a stair, behind a trunk, or inside a wall. Where there
// is only dressed stone, leave tracks instead of planting a den in a court.
const clear=(x,y,u,v,w,h)=>Math.abs(x-u)>w||Math.abs(y-v)>h;
function pocket(at,props,x,y){
  if(terraces.some(p=>!clear(x,y,p.x,p.y,p.w+90,p.h+70))||
     bridges.some(([u,v,w,h])=>!clear(x,y,u,v,w/2+72,h/2+48))||
     props.some(p=>!clear(x,y,p.x,p.y,p.width*.48+52,p.size*.29+27)))return false;
  for(let v=-24;v<=24;v+=12)for(let u=-48;u<=48;u+=16){
    if(at(x+u,y+v)!==ASH||!canWalk(x+u,y+v))return false;
  }
  return true;
}

let sites;
export function habitats(){
  if(sites)return sites;
  const {at,props}=landscape();
  const result=[];
  for(const [type,a,b,guard] of camps){
    const seed=a*701+b*71,rand=randomFrom(seed);
    const court=terraces.find(p=>onPavement(p,a,b));
    let x=a,y=b,den=false;
    if(!court){
      const start=TAU*rand();
      for(let i=0;i<64;i++){
        const angle=start+i*2.39996,r=134+i*1.83;
        const u=Math.round(a+Math.cos(angle)*r),v=Math.round(b+Math.sin(angle)*r*.72);
        if(!pocket(at,props,u,v)||result.some(p=>!clear(u,v,p.x,p.y,128,72)))continue;
        x=u;y=v;den=true;break;
      }
    }else{
      x=court.x+(b>court.y?1:-1)*court.w*.59;
      y=court.y+court.h*(b>court.y?.54:-.34);
    }
    if(!den&&!court){
      // The final patrol is on the southern steps. The discarded scales
      // should lie on the apron, not float across multiple risers.
      const flight=terraces.flatMap(p=>p.flights).find(f=>f.ny===1&&Math.abs(a-f.x)<f.half&&b>=f.y&&b<=f.y+frontRun);
      if(flight){
        x=flight.x+flight.half*.65;
        y=flight.y+frontRun+34;
      }
    }
    const sign=x>a?-1:1;
    const heading=Math.atan2((b-y)/.61,a-x);
    result.push({type,x,y,a,b,den,guard:!!guard,seed,sign,heading,plane:tangentAt(x,y),foot:y-surfaceHeightAt(x,y)});
  }
  return sites=result;
}

const line=(g,p,c,w=1)=>outline(g,p,c,w,false);
const dark='#190f1e';
// A short trail curves out of each hollow. Put its contact points on the
// local tangent plane. A few soot prints also survive on the stone courts.
const tracks=[0,1,2,3].map(type=>smallSprite(96,18,18,g=>{
  for(let j=0;j<5;j++){
    const x=j*18-36,y=(j%2?4:-4)+Math.sin(j*1.3)*2;
    g.globalAlpha=.72-.09*j;
    for(const s of [-1,1]){
      if(type===3){
        ellipse(g,'#bf8b6366',x,y+s*2.5+1,4.1,1.94);
        ellipse(g,dark,x,y+s*2.5,4,1.86);
      }else if(type===0){
        ellipse(g,dark,x,y,3.4,2.3);
        line(g,[[x+1,y],[x+6,y+s*4]],dark,1.4);
        line(g,[[x,y],[x+8,y]],dark,1.25);
      }else{
        const u=x+s*1.5,v=y*.4+s*7;
        for(let i=0;i<(type===1?3:4);i++){
          line(g,[[u-i*3,v],[u-i*3+2,v+s*4]],dark,1.5);
        }
      }
    }
    if(type===2)line(g,[[x-9,y*.57],[x,y*.45],[x+9,-y*.57]],'#392030',1.42);
  }
},{density:2}));

const glow=smallSprite(80,23,23,g=>wash(g,0,0,39,22,'#ff5113ad'),{density:1});

// The full room snapshot carries [x,y,rank] beyond the actor draw radius.
// 248 covers the patrol radius (155) plus the largest spawn offset (88).
// Only ash nests have living occupants. Paved courts retain loose scales.
export function activity(site,room){
  if(room?.open)return 0;
  const max=Number(site.den)+(site.guard?2:0);
  if(!room?.dots||!max)return max;
  let mask=0;
  for(const [x,y,rank] of room.dots){
    if(!(max&(1<<rank)))continue;
    if((x-site.a)**2+(y-site.b)**2>248**2)continue;
    mask|=1<<rank;
    if(mask===max)break;
  }
  return mask;
}

function breath(g,type,t,reduced){
  if(type===2){
    // Two small eyes blink together under the lip of the scorpion tunnel.
    const blink=reduced?1:Math.min(1,Math.abs(Math.sin(t*.83))*17);
    const x=-6+(reduced?0:1.95*Math.sin(t*.83)**3);
    for(const s of [-1,1]){
      ellipse(g,'#ce3d22',x+3.8*s,-3,2.1,1.53*blink);
      ellipse(g,'#ffe777',x+3.8*s,-3.3,1.3,.95*blink);
    }
  }
  const pulse=reduced?.5:.5+.5*Math.sin(t*2.5);
  if(graphics.light){
    g.save();
    g.globalAlpha=(type===0?.42:type===1?.32:.15)+.16*pulse;
    g.globalCompositeOperation='lighter';
    glow(g,type===3?-5:0,type===3?-11:-6);
    g.restore();
  }
  if(reduced||!graphics.particles)return;
  if(type===1){
    // Specular points travel across the abandoned wing covers.
    for(const [x,y] of [[-25,2],[18,4]]){
      const f=(t*.34+x+30)%1;
      g.globalAlpha=Math.sin(Math.PI*f)**7;
      diamond(g,x+9*f-4,y-4+f*3,.9,3.7,'#ffdf72');
      diamond(g,x+9*f-4,y-4+f*3,3.3,.87,'#fff2ba');
    }
  }
  for(let i=0;i<5*graphics.particles/100;i++){
    const f=(t*(.29+i*.033)+i*.241)%1;
    g.globalAlpha=Math.sin(f*Math.PI)*.83;
    if(type===2){
      // Ash slips down from the warm recess and settles on the apron.
      const x=(i%2?1:-1)*(i*4+7*f),y=4+f*13-f*(1-f)*28;
      ellipse(g,i%2?'#cf8a55':'#96625b',x,y,1.27,.8);
    }else{
      const x=(type===3?-7:0)+(i-2)*(type===3?2:6)+f*11+Math.sin(f*5.6+i)*3;
      const y=(type===3?-13:-8)-f*(22+i*4);
      g.fillStyle=i===0?'#fff5ab':i%2?'#ff9825':'#bf4422';
      g.fillRect(x,y,1.45,2.1-f*.8);
    }
  }
}

export function drawSpoor(g,b,t,reduced,room){
  for(const site of habitats()){
    const {x,foot:y,den,seed,plane,sign,type,heading,guard}=site;
    if(x<b.x-148||x>b.x+b.width+148||y<b.y-112||y>b.y+b.height+112)continue;
    const active=activity(site,room);
    g.save();g.translate(x,y);g.transform(1,plane.dx,0,plane.dy,0,0);
    g.save();g.scale(1,.61);g.rotate(heading);
    g.globalAlpha=den?.74:.52;
    tracks[type](g,den?81:0,0);
    g.restore();
    g.scale(sign,1);
    if(!den)fallenScales[type]?.(g,0,-7);
    const phase=reduced?1:t+seed%29;
    if(guard){
      const u=den?-30:-22,v=den?15:7;
      guardSeal(g,u,v);
      if(active&2){
        g.save();
        g.globalAlpha=reduced?.85:.75+.23*Math.sin(phase*2.17);
        diamond(g,u,v,3.6,4,'#ff8228');diamond(g,u,v,1.9,2.7,'#fff5ad');
        if(graphics.light){
          g.globalCompositeOperation='lighter';g.globalAlpha*=.68;
          glow(g,u,v);
        }
        g.restore();
      }
    }
    if(den&&(active&1)){
      g.transform(1,-plane.dx*sign/plane.dy,0,1/plane.dy,0,0);
      breath(g,type,phase,reduced);
    }
    g.restore();
  }
}

export function drawHabitats(g,left,top,span){
  for(const site of habitats()){
    const {x,y,seed,sign,den,type}=site;
    if(!den||clear(left+span/2,top+span/2,x,y,span/2+102,span/2+64))continue;
    const rand=randomFrom(seed);
    g.save();g.translate(x,y);g.scale(sign,1);
    wash(g,0,1,94,55,['#9b412b77','#732a367e','#b475476e','#66343289'][type]);
    for(let i=0;i<68;i++){
      const a=rand()*TAU,r=rand()*50+21,u=r*Math.cos(a),v=r*Math.sin(a)*.56;
      ellipse(g,i%3?'#2b1522a4':'#d897655c',u,v,.8+rand()*1.94,.4+rand()*.8);
    }
    nest(g,rand,site);
    g.restore();
  }
}
