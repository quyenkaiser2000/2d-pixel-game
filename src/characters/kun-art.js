import {kunFrames} from './kun-frames.js';
import {kunFiles,kunRiderFile} from './mounts.js';
import {loadAtlases} from '../engine/assets.js';
import {kunMountIds} from './kun.js';
import {directions} from './directions.js';

const pending=new WeakMap();
export function kunReady(atlases,id,riding=true) {
  if (!kunFiles[id] || (atlases[id] && (!riding || atlases.kunRiders))) return true;
  if (!pending.has(atlases)) pending.set(atlases,new Set());
  const loading=pending.get(atlases);
  if (!loading.has(id)) {
    loading.add(id);
    const files={[id]:kunFiles[id]};
    if (riding) files.kunRiders=kunRiderFile;
    loadAtlases(files).then(images=>{
      Object.assign(atlases,images);
      loading.delete(id);
    }).catch(()=>setTimeout(()=>loading.delete(id),5000));
  }
  return false;
}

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

export function drawYoungKun(ctx,atlases,actor,tier,pose,rider) {
  const rank=tier-1;
  const [x,y,w,h,left,top]=kunFrames[rank][pose.index];
  const image=atlases[kunMountIds[rank]];
  ctx.save();
  ctx.translate(0,-kunHeights[rank]+pose.lift);
  const row=views.indexOf(actor.direction);
  const view=row<0?0:Math.min(row,8-row);
  const layered=rider && view>1 && view<4;
  if (layered) drawRider(ctx,atlases.kunRiders,actor.player,row,view,rank,pose.lean,true);
  ctx.drawImage(image,x,y,w,h,left/1.5,top/1.5,w/1.5,h/1.5);
  if (rider) drawRider(ctx,atlases.kunRiders,actor.player,row,view,rank,pose.lean,false);
  ctx.restore();
}

const views=[2,3,1,4,-2,-3,-1,-4];
const skins={'thanh-van':0,'nu-kiem-tu':1,'lam-phong':2,'nguyet-hoa':3,'truc-anh':4};
const tile=304;
function drawRider(ctx,art,player,row,view,rank,lean,far) {
  const skin=skins[player.skin]??Number(player.appearance==='female');
  ctx.save();
  if (row>4) ctx.scale(-1,1);
  // The diagonal art already leans into the stroke. Align the grip to the dorsal ridge.
  if (view===1) {
    ctx.translate([-5,-5,-4,-3][rank],2);
    ctx.rotate(.08+lean*.45);
  } else if (view===2 || view===3) ctx.rotate(lean);
  if (view>1 && view<4) {
    // Put the distant boot behind the animal. Follow the inside seam from
    // the saddle to the cuff, keeping the rounded knee with the foreground.
    ctx.beginPath();
    ctx.rect(-36,-42,72,68);
    if (view===2) {
      ctx.moveTo(2,24);
      ctx.lineTo(3,7);
      ctx.lineTo(6,1);
      ctx.lineTo(14,-1);
      ctx.lineTo(20,24);
    } else {
      ctx.moveTo(-22,24);
      ctx.lineTo(-19,2);
      ctx.quadraticCurveTo(-10,9,-3,4);
      ctx.lineTo(-2,24);
    }
    ctx.closePath();
    if (far) ctx.rect(-40,-45,80,75);
    ctx.clip('evenodd');
  }
  ctx.scale(.201,.201);
  ctx.imageSmoothingEnabled=Math.abs(ctx.getTransform().a)<1;
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(art,view*tile,skin*tile,tile,tile,-152,-190,tile,tile);
  ctx.restore();
}
