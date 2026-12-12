import {kunFiles} from './mounts.js';
import {loadAtlases} from '../engine/assets.js';
import {kunMountIds} from './kun.js';
import {directions} from './directions.js';

const pending=new WeakMap();
export function kunReady(atlases,id) {
  if (!kunFiles[id] || atlases[id]) return true;
  if (!pending.has(atlases)) pending.set(atlases,new Set());
  const loading=pending.get(atlases);
  if (!loading.has(id)) {
    loading.add(id);
    loadAtlases({[id]:kunFiles[id]}).then(images=>{
      Object.assign(atlases,images);
      loading.delete(id);
    }).catch(()=>setTimeout(()=>loading.delete(id),5000));
  }
  return false;
}

// Saddle coordinates measured in the painted sheets, including tail lift and foreshortening.
const seats=[
  [[164,120,444,120,716,120,983,120],[179,393,458,394,732,393,1010,396],[186,642,459,644,733,646,1006,647],[148,914,427,915,705,916,981,918],[149,1141,428,1147,705,1148,979,1150]],
  [[200,120,477,119,753,120,1025,119],[201,405,478,403,751,404,1031,400],[219,600,486,610,761,612,1041,609],[143,902,425,902,700,904,979,903],[148,1149,426,1148,702,1147,978,1147]],
  [[172,114,448,116,723,117,978,117],[179,372,454,375,725,380,994,381],[179,634,450,635,720,638,989,636],[149,901,426,903,702,903,980,905],[149,1165,426,1165,702,1165,980,1165]],
  [[179,116,454,116,723,118,1001,116],[192,396,463,396,735,397,1003,397],[207,619,478,621,745,620,1020,619],[150,870,427,871,701,872,975,873],[150,1138,426,1138,703,1138,977,1138]]
];
const edges=[0,262,546,778,1060,1402];
const columns=[0,285,562,838,1122];
export const kunHeights=[51,59,66,76,81];

export function drawTide(ctx,tier,actor,time,reduced) {
  const t=reduced?0:time;
  const axis=directions[actor.direction]??directions[1];
  ctx.save();
  if (tier>=3) {
    ctx.save();
    ctx.scale(1,.31);
    ctx.rotate(t*.22);
    const r=13+tier*7;
    ctx.strokeStyle='#8fefff91';
    ctx.lineWidth=1;
    for (const radius of [r,r-4]) {
      ctx.beginPath();
      ctx.arc(0,0,radius,0,2*Math.PI);
      ctx.stroke();
    }
    // Six stars on the young whale, rising crests on the adult.
    if (tier<5) for (let i=0;i<6;i++) {
      ctx.rotate(Math.PI/3);
      ctx.beginPath();
      if (tier===3) {
        ctx.fillStyle='#a9f3ffce';
        ctx.arc(r-2,0,1.9,0,Math.PI*2);
        ctx.fill();
      } else {
        ctx.moveTo(r-3,0);
        ctx.bezierCurveTo(r-23,2,r-2,22,r-19,12);
        ctx.stroke();
      }
    }
    if (tier===5) for (let i=0;i<8;i++) {
      ctx.rotate(Math.PI/4);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-13,22,0,r-6);
      ctx.quadraticCurveTo(13,22,0,0);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (actor.stride && !reduced) {
    const alpha=ctx.globalAlpha;
    const reach=[0,46,72,79,96,112][tier];
    for (let i=0;i<10;i++) {
      const f=(i*.618+t*.91)%1;
      const side=i%2?1:-1;
      const distance=reach*(.58+.42*f);
      const width=side*(6+f*14+Math.sin(i*13)*4);
      const x=-axis.x*distance-axis.y*width;
      const y=-axis.y*distance*.47+axis.x*width*.5-10-f*(7+i%3*5);
      ctx.globalAlpha=alpha*(1-f)*.76;
      ctx.fillStyle=i%3?'#a2f9ff':'#fff4ce';
      ctx.beginPath();
      ctx.ellipse(x,y,1+i%3*.45,.85,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=alpha;
    if (tier>=2) {
      ctx.translate(0,-kunHeights[tier-1]*.63);
      ctx.scale(1,.56);
      ctx.rotate(Math.atan2(axis.y,axis.x));
      for (const side of [-1,1]) {
        const wave=side*(11+Math.sin(t*5)*3);
        for (let i=0;i<22;i++) {
          const u=i/22;
          ctx.globalAlpha=alpha*(1-u)*.38;
          ctx.fillStyle=i%3?'#8cefff':'#e4ffff';
          ctx.beginPath();
          ctx.ellipse(-reach*(.26+.82*u),wave+side*Math.sin(u*5+t*4)*4,
            3.6,1.8*(1-u),0,0,Math.PI*2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

export function drawYoungKun(ctx,atlases,actor,tier,row,flip,time,reduced,rider) {
  const rank=tier-1;
  const phase=reduced?0:time/(actor.stride ? .52+rank*.09:1.7+rank*.15);
  const frame=[0,1,2,3,2,1][Math.floor(phase*6)%6];
  const [sx,sy]=seats[rank][row].slice(frame*2);
  const x=columns[frame],y=edges[row],w=columns[frame+1]-x,h=edges[row+1]-y;
  const size=[.32,.42,.48,.57][rank];
  const image=atlases[kunMountIds[rank]];
  ctx.save();
  ctx.translate(0,-kunHeights[rank]+Math.sin(phase*2*Math.PI)*2);
  ctx.scale(flip?-1:1,1);
  const draw=(from)=>ctx.drawImage(image,x,from,w,y+h-from,(x-sx)*size,(from-sy)*size,w*size,(y+h-from)*size);
  draw(y);
  if (rider) {
    ctx.save();
    ctx.scale(flip?-.88:.88,.88);
    rider(actor.direction,frame*2,actor.player);
    ctx.restore();
    if (row===3) draw(sy+6);
  }
  ctx.restore();
}
