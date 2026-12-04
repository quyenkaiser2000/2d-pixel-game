const dark='#130c10', bronze='#65412d', amber='#cf9044', gold='#ffda89';
const lerp=(a,b,t)=>a+(b-a)*t;

function polygon(ctx, points, fill, edge) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle=edge;
    ctx.stroke();
  }
}

function trace(ctx, points, color, width=1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}

function head(ctx, point, next, time, size, sealLevel, reduced) {
  const [x,y]=point;
  const angle=Math.atan2(y-next[1],x-next[0]);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size,size);
  ctx.lineWidth=1.15;
  // Antler branches and cheek spines follow the head instead of the spine.
  trace(ctx,[[-8,-6],[-14,-17],[-23,-23],[-21,-17],[-16,-13],[-15,-20]],dark,3.5);
  trace(ctx,[[-8,-6],[-14,-17],[-23,-23]],gold,1.1);
  trace(ctx,[[-13,-16],[-16,-21]],amber,1.0);
  trace(ctx,[[-12,-6],[-22,-9],[-27,-16],[-25,-8],[-17,-4]],amber,1.45);
  trace(ctx,[[-12,3],[-23,12],[-30,12]],amber,1.25);
  trace(ctx,[[-8,-8],[-5,-15],[0,-17]],amber,1.2);
  polygon(ctx,[[-19,1],[-15,-9],[-11,-7],[-6,-12],[1,-9],[9,-5],[20,-4],[24,0],[18,3],[10,2],[7,6],[17,8],[14,11],[4,10],[-7,6],[-16,6]],dark,gold);
  polygon(ctx,[[-15,0],[-9,-6],[-3,-8],[3,-5],[9,-3],[18,-3],[20,0],[10,1],[5,1],[-2,5],[-12,4]],bronze);
  polygon(ctx,[[-12,-2],[-10,-6],[-6,-8],[-1,-8],[3,-5],[-3,-6],[-7,-4]],amber);
  polygon(ctx,[[13,1],[15,1],[12,4]],gold);
  polygon(ctx,[[10,7],[13,8],[12,5]],gold);
  polygon(ctx,[[-9,-4],[-3,-6],[1,-3],[-3,-1],[-7,-2]],'#ff633a');
  ctx.fillStyle='#fff2aa';
  ctx.fillRect(-4,-4,2,1.2);
  if (!reduced && sealLevel>=2) {
    ctx.globalAlpha*=.86;
    ctx.lineWidth=1;
    ctx.strokeStyle=gold;
    for (const direction of [-1,1]) {
      ctx.beginPath();
      ctx.moveTo(16,direction*2);
      ctx.bezierCurveTo(27,direction*2,26,direction*12,37+(Math.sin(time*10)*3),direction*7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Spine points are already projected from the map. The same head, taper and
// traveling scales are used by the strike, flight, coil and descending dragon.
export function drawBronzeDragon(ctx, points, {time=0,size=1,seals=0,alpha=1,reduced=false}={}) {
  if (points.length<2 || alpha<=0) return;
  ctx.save();
  ctx.globalAlpha*=alpha;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for (let i=points.length-1;i>=1;i--) {
    const a=points[i-1], b=points[i];
    const taper=lerp(1,.16,i/points.length);
    const width=14*size*taper;
    const pulse=(1+Math.cos(i*.64-time*16))*.5;
    trace(ctx,[a,b],dark,width+2);
    trace(ctx,[a,b],bronze,width*.73);
    trace(ctx,[a,b],pulse>.67?gold:amber,Math.max(.9,width*.16));
    if (!reduced && i%2===0 && taper>.3) {
      const mx=(a[0]+b[0])*.5, my=(a[1]+b[1])*.5;
      ctx.save();
      ctx.translate(mx,my);
      ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
      const d=width*.45;
      polygon(ctx,[[-d,0],[0,-d],[d,0],[0,d]],pulse>.71?gold:bronze,amber);
      trace(ctx,[[d*.46,0],[-d*.15,-d*.55],[-d*.65,0]],pulse>.64?gold:amber,.65);
      ctx.restore();
    }
  }
  const next=points.find(pt=>Math.hypot(pt[0]-points[0][0],pt[1]-points[0][1])>4) ?? points[1];
  head(ctx,points[0],next,time,size,seals,reduced);
  ctx.restore();
}
