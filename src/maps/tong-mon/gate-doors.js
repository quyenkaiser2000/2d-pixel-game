import {clamp,ellipse,pixel,randomFrom} from '../../engine/pixels.js';
import {arc,diamond,TAU,wash} from './inlay-art.js';
import {carveStone,etch,jewel,mirrored} from './seal-stone-art.js';

const half=68,height=101,sill=-7;
const ink='#102434',gold='#d5a960',jade='#78ffdf';

// Twin cloud trails loop from the bronze lock to the corners of each leaf.
function relief(g) {
  // The flame tips stay pointed while the body curves continuously around the lock.
  g.beginPath();
  g.moveTo(8,-25);
  g.bezierCurveTo(29,-32,50,-54,30,-69);
  g.quadraticCurveTo(33,-65,32,-61);
  g.bezierCurveTo(27,-72,12,-70,8,-82);
  g.bezierCurveTo(7,-65,32,-66,30,-50);
  g.quadraticCurveTo(29,-43,24,-39);
  g.bezierCurveTo(30,-50,21,-59,15,-56);
  g.bezierCurveTo(24,-50,19,-37,8,-25);
  g.closePath();
  const enamel=g.createLinearGradient(0,-75,0,-26);
  enamel.addColorStop(0,'#81ffe2');
  enamel.addColorStop(.48,'#166d6b');
  enamel.addColorStop(1,'#41deae');
  g.fillStyle=enamel;
  g.fill();
  g.strokeStyle=ink;
  g.lineWidth=3.2;
  g.stroke();
  g.strokeStyle='#a3ffe0';
  g.lineWidth=1.1;
  g.stroke();
  g.beginPath();
  g.moveTo(11,-29);
  g.bezierCurveTo(31,-40,48,-55,16,-69);
  g.strokeStyle='#caffef';
  g.lineWidth=1.35;
  g.stroke();
  g.beginPath();
  g.moveTo(15,-22);
  g.bezierCurveTo(33,-24,31,-33,44,-36);
  g.bezierCurveTo(57,-40,45,-56,43,-45);
  g.strokeStyle=ink;
  g.lineWidth=3;
  g.stroke();
  g.strokeStyle=gold;
  g.lineWidth=1.35;
  g.stroke();
  jewel(g,42,-30,3.4,5.2,jade);
}

export function carveDoors() {
  return carveStone(half*2,height,0,305,[],g=>{
    const rng=randomFrom(2136);
    mirrored(g,()=>{
      pixel(g,0,-height,half,height,ink);
      const wood=g.createLinearGradient(0,-height,0,0);
      for(const [t,c] of [[0,'#0d1e2b'],[.45,'#174956'],[.84,'#185652'],[1,'#173342']])
        wood.addColorStop(t,c);
      pixel(g,2,-height,half-3,height,wood);
      for(let x=4;x<half;x+=10) pixel(g,x,-height,1,height,'#0c2e3d99');
      for(let i=0;i<130;i++) {
        const x=2+rng()*63,y=-height*rng();
        pixel(g,x,y,1,1+rng()*8,i%3?'#08193336':'#9bdca529');
      }
      for(const x of [3,55,61]) pixel(g,x,-height,1,height,gold);
      for(const y of [-4,-10,-86]) pixel(g,2,y,61,1,gold);
      for(let y=-15;y>-90;y-=13) diamond(g,58,y,1.5,1.7,'#ffdb8d');
      etch(g,[[6,-11],[15,-11],[20,-16],[39,-16],[45,-22],[54,-22]]);
      relief(g);
    });
    ellipse(g,ink,0,-39,18,18);
    for(const [r,c,w] of [[17,gold,2],[14,'#936439',1],[11,jade,1]]) arc(g,0,-39,r,r,0,TAU,c,w);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8;
      diamond(g,14*Math.cos(a),-39+14*Math.sin(a),1.8,2.3,'#ffefad');
    }
    jewel(g,0,-39,7,11,jade);
    diamond(g,0,-39,3,7,'#fff9b2');
    wash(g,0,-39,25,27,'#5cffe06e');
    pixel(g,-1,-height,2,height,'#a3ffe3');
  },3);
}

// Keep the old approach from both sides. A wider exit zone prevents a
// direction change at the boundary from repeatedly starting the mechanism.
export function gateOpening(dx,dy,wasOpen=false) {
  const distance=Math.max(Math.abs(dx)-half,dy,-dy-90);
  return distance<=(wasOpen?76:62)?1:0;
}

export function createGateMotion() {
  let target=0,travel=0;
  return (dx,dy,dt,reduced=false)=>{
    target=gateOpening(dx,dy,target);
    // A dash, teleport or spawn on the threshold must clear both leaves at once.
    if(reduced || (Math.abs(dx)<=half+10 && dy<=10 && dy>=-100)) travel=target;
    else travel=clamp(travel+(target?dt/.38:-dt/.56),0,1);
    return travel*travel*(3-2*travel);
  };
}

export function drawDoors(ctx,{x,y,doors,open}) {
  if(open>=1) return;
  const remaining=(1-open)*doors.width/2;
  const w=remaining*half*2/doors.width;
  const top=y+sill-height;
  for(const side of [-1,1]) {
    const left=side<0?x-half:x+half-w;
    const src=side<0?doors.width/2-remaining:doors.width/2;
    ctx.drawImage(doors,src,0,remaining,doors.height,left,top,w,height);
    wash(ctx,x+side*(half-w),y+sill-39,6,58,'#4dffdb62');
  }
}
