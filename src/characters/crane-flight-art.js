import {directions} from './directions.js';
import {conRiderCell,riderCell,riderDensity,riderDirections,riderHip,riderSkinRows} from './con-seat-motion.js';
import {craneFlightHeight} from './crane.js';
import {ellipse,polygon} from '../engine/pixels.js';

const rows=[2,3,1,4,-2,-3,-1,-4];
const poses=new WeakMap();

function wing(ctx,side,spread,lift,bright) {
  ctx.save();
  ctx.scale(side,1);
  ctx.translate(0,-42);
  for (let i=4;i>=0;i--) {
    const t=i/4;
    const x=spread*(.39+t*.61),y=lift*(.35+t*.65)-t*9;
    const rootX=spread*(.27+t*.43);
    polygon(ctx,'#304350',[[rootX,y-5],[x+5,y-2],[x+3,y+4],[x-2,y+9],[rootX-4,y+4]]);
    polygon(ctx,bright?'#c8f4e7':'#dbe1de',[[rootX,y-4],[x+4,y-2],[x+1,y+4],[x-2,y+7],[rootX-3,y+3]]);
    polygon(ctx,bright?'#468487':'#718994',[[x-3,y+3],[x+4,y-2],[x+1,y+4],[x-2,y+7]]);
  }
  polygon(ctx,'#344c58',[[0,5],[8,-5],[spread*.56,-7+lift*.62],[spread*.72,-5+lift*.7],[spread*.44,3+lift*.45],[7,10]]);
  polygon(ctx,bright?'#e2f7eb':'#edf0e8',[[0,5],[8,-4],[spread*.56,-6+lift*.62],[spread*.68,-5+lift*.7],[spread*.43,2+lift*.45],[7,8]]);
  ctx.restore();
}

export function drawCrane(ctx,atlases,hero,time,reduced) {
  const row=Math.max(0,rows.indexOf(hero.direction));
  const axis=directions[rows[row]];
  const flight=hero.craneFlight;
  let pose=poses.get(hero);
  if (!pose || time-pose.time>.2) {
    pose={time,started:time,lift:0};
    poses.set(hero,pose);
  }
  const flying=hero.stride>0 || time-pose.started<.46 || Number.isFinite(flight);
  pose.lift+=(Number(flying)-pose.lift)*Math.min(1,(time-pose.time)*9);
  pose.time=time;
  const airborne=flying || pose.lift>.07;
  const glide=Number.isFinite(flight)?craneFlightHeight(flight):0;
  const beat=reduced?0:Math.sin(time*13);
  const lift=glide+(11+beat*1.5)*pose.lift;
  const wingLift=beat*(Number.isFinite(flight)?10:14)*pose.lift;
  const spread=(axis.x===0?42:34)+(Number.isFinite(flight)?9:0);
  const evolved=hero.mounted==='linh-hac';
  const near=axis.x<0?-1:1;

  ctx.save();
  ellipse(ctx,'#17273358',0,2,airborne?25:17,airborne?6:4);
  ctx.translate(0,-lift);
  ctx.scale(evolved?1.1:1,evolved?1.1:1);
  ctx.imageSmoothingEnabled=false;
  if (airborne) wing(ctx,-near,spread,wingLift,evolved);
  const x=row%4*110,y=Math.floor(row/4)*102;
  const art=evolved ? atlases.linhCraneBody??atlases.craneBody : atlases.craneBody;
  ctx.drawImage(art,x,y,110,76,-55,-94,110,76);
  ctx.drawImage(art,x,y+76,110,26,-55,-18,110,26-pose.lift*10);

  const {player}=hero;
  const skin=riderSkinRows[player.skin]??(player.appearance==='female'?0:1);
  const [col,line]=conRiderCell(skin,riderDirections.indexOf(rows[row]),0);
  const size=riderCell*riderDensity;
  const mountedY=-46;
  ctx.drawImage(atlases.conRiders,col*size,line*size,size,size,-riderHip[0]*.84,mountedY-riderHip[1]*.84,riderCell*.84,riderCell*.84);
  // Let the head and neck sit in front when viewing the crane head-on.
  if (axis.y>.6) ctx.drawImage(art,x,y,110,49,-55,-94,110,49);
  if (airborne) wing(ctx,near,spread*.82,wingLift*.86,evolved);
  if (evolved) ellipse(ctx,'#92eed50c',0,-40,25,9);
  ctx.restore();
}
