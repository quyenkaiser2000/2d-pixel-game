import {standingHeight,scale} from './character.js';
import {swordStrikePose} from '../../skills/sword-poses.js';
import {locomotionPose} from './locomotion.js';
import {front,frontBlades} from './anchors-front.js';
import {back,backBlades} from './anchors-back.js';
import {side,sideBlades} from './anchors-side.js';
import {soleData} from './sole-data.js';

const keys=['e','se','s','sw','w','nw','n','ne'];
const heights={e:365,se:414,s:414,sw:394,w:383,nw:399,n:365,ne:390};
const bodies={...front,...back,...side};
const blades={...frontBlades,...backBlades,...sideBlades};
export const combatFrames=keys.map(key=>bodies[key].map(([ax,ay,x,y,w,h],i)=>{
  const k=standingHeight/scale/heights[key];
  const [tx,ty,hx,hy]=blades[key][i];
  // Blade sockets in world space relative to the contact foot.
  return {id:'fight-'+key,x,y,w,h,ax,ay,k,slot:i,
    tip:[(tx-ax)*scale*k,(ty-ay)*scale*k],guard:[(hx-ax)*scale*k,(hy-ay)*scale*k]};
}));
const cells=[2,1,0,7,6,5,4,3];
const lowRoots=[[955,483],[585,483],[224,483],[1308,975],[946,970],[560,978],[176,988],[1328,465]];
const highRoots=[[954,484],[585,484],[225,484],[1307,970],[945,972],[559,980],[177,992],[1326,475]];
function transition(id,roots) {
  return cells.map((slot,i)=>{
    const [ax,ay]=roots[i],y=Math.floor(slot/4)*512;
    const x=slot===1?369:slot%4*384;
    return {id,x,y,w:slot===0?369:slot===1?399:384,h:512,ax,ay,k:standingHeight/scale/472};
  });
}
const low=transition('transition',lowRoots),high=transition('high',highRoots);
// The game's casting track uses four phases. Each action shares the grip
// and planted stance of its matching sword row, with a distinct guard.
export function castPose(s){
  const g=s.gesture,d=s.heading,row=combatFrames[d];
  const cel=[[low[d],row[0],row[1],row[2]],
    [row[3],row[3],row[4],row[5]],[high[d],row[6],row[7],row[8]]][g.row][g.frame];
  const soles=soleData[d][cel.slot??(cel===low[d]?9:10)];
  const roll=s.dx*(.055*g.lean+g.arm*.002);
  return {cel,x:0,y:0,face:1,roll,pivot:soles.slice(0,2),soles,altitude:g.height};
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// Root, blade and collision use different coordinate systems. Keep the
// simulation moving, then solve the drawing's origin from one planted shoe.
// Pivoting on the ball of that foot lets the other heel lift under load.
function supportPose(s,cel){
  const {technique:tech,heading:d,index:i,age:t,plant,brace}=s;
  const soles=soleData[d][cel.slot];
  const elapsed=t-tech.strike;
  const lead=i===2?5.8:i===1?3.6:2.7;
  const drive=smooth((t-tech.cue)/(tech.strike-tech.cue));
  const release=[.050,.052,.079][i];
  const settle=smooth((elapsed-release)/(tech.release+.032-tech.strike-release));
  let x=0,y=0,roll=0;
  const toe=elapsed<0?2:0;
  if(!plant){
    const back=1-smooth((t-tech.cue)/(tech.strike-tech.cue)*1.38);
    x=s.dx*lead*drive-(brace?.dx??0)*back;
    y=s.dy*lead*drive*.75-(brace?.dy??0)*back;
    roll=-.023*s.dx*Math.sin(Math.PI*drive);
  }else{
    // The follow-through swaps cels. Match its measured sole to the
    // contact cel, except when the anatomical legs cross or step through.
    const [fx,fy]=soleData[d][i*3+1];
    const dx=fx-soles[0],dy=fy-soles[1];
    const sameFoot=Math.hypot(dx,dy)<6;
    const hold=sameFoot?1-settle:1-smooth((elapsed-release)/.035);
    x=(s.dx*lead-plant.dx+(sameFoot?dx:0))*hold;
    y=(s.dy*lead*.75-plant.dy+(sameFoot?dy:0))*hold;
    roll=.049*s.dx*Math.sin(Math.PI*smooth(elapsed/(tech.release-tech.strike)));
  }
  return {cel,face:1,x:x/scale,y:y/scale,roll,pivot:[soles[toe],soles[toe+1]],soles};
}

export function bladePoint(pose,point){
  if(!pose.roll)return point;
  const [x,y]=pose.pivot,c=Math.cos(pose.roll),s=Math.sin(pose.roll);
  return [x+c*(point[0]-x)-s*(point[1]-y),y+s*(point[0]-x)+c*(point[1]-y)];
}
export function swordPose(s,time){
  const {heading:d,age:t,technique:tech,index:i}=s;
  const row=combatFrames[d];
  let cel=low[d],x=0,y=0;
  if(s.action==='attack'){
    const {recovery=0}=swordStrikePose(tech,t,s.freeze);
    const running=s.runDir!=null&&s.pace>.06&&!s.braking;
    if(running&&((s.fromRun&&t<.017)||(!s.buffer&&recovery>.72))){
      return locomotionPose({...s,action:'run',continued:true},time);
    }
    if(i===0){
      // Low step → draw back → cut across the centre → finish low.
      cel=t<tech.build+.009?low[d]:t<tech.strike-.024?row[0]:t<tech.strike+.051?row[1]:row[2];
    }else if(i===1){
      // Continue the previous low finish. No return to idle between strikes.
      cel=t<.036?row[2]:t<tech.strike-.032?row[3]:t<tech.strike+.053?row[4]:row[5];
    }else{
      // Fold the high guard in, aim from the waist, lunge and draw back.
      // Turn the shoulders through the nearest diagonal as the point
      // comes back. A late steering change never rotates the live thrust.
      const turn=running?(s.runDir-d+12)%8-4:0;
      const pivot=(d+Math.round(turn*.5)+8)%8;
      const out=Math.abs(turn)>1&&t<.411?pivot:running?s.runDir:d;
      cel=t<.032?row[5]:t<.091?high[d]:t<tech.strike-.031?row[6]:
          t<.308?row[7]:t<.367?row[8]:low[out];
    }
    if(cel.slot!=null)return supportPose(s,cel);
  }else if(s.action==='skill'){
    cel=t<.042?low[d]:t<.095?row[6]:t<.278?row[7]:row[8];
    y=-2.4*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-.075)/.203)));
  }else if(s.previous==='attack'&&s.lastStrike===1&&t<.05){
    cel=high[d];
  }
  return {cel,face:1,x,y};
}
