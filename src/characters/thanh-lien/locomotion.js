import {standingHeight,scale} from './character.js';
import {strideAt} from './stride.js';

// Clockwise in screen space. The angle is computed from player input before
// the ground plane foreshortens a vertical step.
export const directions=[
  ['Đông','→',1,0],['Đông Nam','↘',1,1],['Nam','↓',0,1],['Tây Nam','↙',-1,1],
  ['Tây','←',-1,0],['Tây Bắc','↖',-1,-1],['Bắc','↑',0,-1],['Đông Bắc','↗',1,-1]
];
export function heading(dx,dy,previous){
  if(!dx&&!dy)return previous??0;
  const sector=Math.atan2(dy,dx)*4/Math.PI+8;
  // A small dead band keeps analogue sticks stable near a sector boundary.
  if(previous!=null&&Math.abs((sector-previous+12)%8-4)<.58)return previous;
  return Math.round(sector)%8;
}

// Source rectangles and sole anchors for all eight views. No runtime flips.
const homeHeight=standingHeight/scale;
const idle=[
  // sheet cell, root x/y, top, stance soles, eyes, fluttering ribbon root
  [2,957,483,13,[[935,478],[982,449]],[[976,109,16]],[866,141,-1]],
  [1,612,483,12,[[555,476],[663,461]],[[618,111,19],[637,109,9]],[515,138,-1]],
  [0,222,483,12,[[166,477],[271,476]],[[217,111,16],[242,111,16]],[145,135,-1]],
  [7,1280,996,524,[[1236,969],[1327,991]],[[1253,623,9],[1274,623,17]],[1385,645,1]],
  [6,901,995,524,[[876,961],[918,987]],[[880,621,15]],[980,632,1]],
  [5,551,993,526,[[510,986],[595,961]],[],[620,657,1]],
  [4,180,990,524,[[126,985],[230,985]],[],[237,651,1]],
  [3,1310,480,13,[[1274,447],[1352,477]],[],[1248,130,-1]]
].map(([i,ax,ay,top,soles,eyes,ribbon])=>({
  id:'guard8',x:i===7?1125:i%4*384,y:Math.floor(i/4)*512,w:i===7?411:i===6?357:384,h:512,ax,ay,
  k:homeHeight/(ay-top),soles,eyes,ribbon
}));

function strip(id,height,anchors,order=[1,2,3,4,5,6,7,8]){
  const edges=id==='west'?[0,400,800,1254]:[0,418,836,1254];
  const frames=anchors.map(([ax,ay],i)=>({
    id,x:edges[i%3],y:Math.floor(i/3)*418,w:edges[i%3+1]-edges[i%3],h:418,
    ax,ay,k:homeHeight/height
  }));
  return {ready:frames[0],loop:order.map(i=>frames[i])};
}
function axial(first,anchors,order){
  const frames=anchors.map(([ax,ay],i)=>{
    const j=i+first, x=Math.round(j%4*313.5), y=Math.round(Math.floor(j/4)*313.5);
    return {id:'ns',x,y,w:Math.round((j%4+1)*313.5)-x,h:Math.round((Math.floor(j/4)+1)*313.5)-y,
      ax,ay,k:homeHeight/300};
  });
  return {ready:frames[0],loop:order.map(i=>frames[i])};
}
// Each loop starts at flight. Passing poses fall on slots 2 and 6. The
// cel height is calibrated once per sheet to keep head size stable.
const run=[
  strip('run',375,[[232,386],[635,381],[1050,377],[239,805],[635,800],[1057,780],[236,1226],[640,1230],[1055,1233]]),
  strip('se',400,[[237,401],[642,398],[1064,400],[231,816],[641,806],[1064,815],[229,1240],[641,1230],[1064,1240]]),
  axial(8,[[169,932],[478,933],[791,930],[1105,925],[166,1246],[481,1244],[797,1240],[1106,1242]],[3,4,5,6,7,0,1,2]),
  strip('sw',407,[[196,401],[604,405],[1025,407],[201,822],[603,812],[1024,825],[197,1247],[603,1240],[1029,1241]]),
  strip('west',396,[[178,394],[604,389],[1023,387],[199,816],[594,815],[1003,804],[188,1236],[594,1236],[1008,1238]]),
  strip('nw',390,[[202,381],[621,391],[1038,375],[206,805],[610,808],[1039,810],[206,1220],[611,1234],[1039,1239]]),
  axial(0,[[157,308],[474,302],[790,306],[1104,301],[160,619],[470,617],[790,618],[1105,617]],[3,4,5,6,7,0,1,2]),
  strip('northEast',387,[[251,392],[645,385],[1055,372],[244,802],[639,808],[1059,791],[235,1230],[643,1230],[1059,1236]])
];

const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*(3-2*t));
export function locomotionPose(s,time){
  const dir=s.runDir??s.heading??heading(s.dx,s.dy),sheet=run[dir];
  const pose={face:1,x:0,y:0,dir,time};
  if(s.action==='idle'){
    pose.cel=idle[dir];
    pose.breath=smooth(s.age/.26)*(.5-.5*Math.cos(time*2.52));
    return pose;
  }
  const strength=smooth(s.pace);
  if((!s.continued&&s.age<.038)||(s.braking&&s.pace<.32)){
    pose.cel=sheet.ready;
    return pose;
  }
  const {slot,half,t,land,off,contact}=strideAt(s.phase,dir);
  pose.cel=sheet.loop[slot];
  if(contact){
    if(s.support){
      pose.foot=s.support;
      pose.passing=slot===2||slot===6;
      pose.boot=sheet.loop[half*4+1];
    }
    return pose;
  }
  // The split pose already has clearance in the artwork. Keep the extra
  // rise small and reserve it for flight, between toe-off and landing.
  const flight=(t<land?1+t-off:t-off)/(1+land-off);
  pose.y=-2.1*Math.sin(Math.PI*flight)**2*strength;
  return pose;
}

// Hand-authored secondary movement in source-pixel coordinates. The lower
// body stays planted. The sash covers the overlap with the upper cel.
export function drawRest(ctx,img,p){
  const {cel:c,time}=p;
  const {x,y,w,h,eyes}=c;
  const breath=p.breath*3.8;
  const belt=196;
  ctx.drawImage(img,x,y+belt,w,h-belt,x,y+belt,w,h-belt);
  ctx.drawImage(img,x,y,w,belt+1,x,y+breath,w,belt+1);
  const blink=time%8.9;
  const close=Math.min(Math.abs(blink-1.48),Math.abs(blink-5.58));
  if(close<.082){
    const amount=smooth((.082-close)/.054);
    for(const [ex,ey,width] of eyes){
      const ey0=ey+breath-4;
      ctx.fillStyle='#ffcfaf';ctx.fillRect(ex-width/2,ey0,width,9*amount);
      ctx.beginPath();
      ctx.moveTo(ex-width*.52,ey0+7*amount);
      ctx.quadraticCurveTo(ex,ey0+11*amount,ex+width*.52,ey0+7*amount);
      ctx.strokeStyle='#50202c';ctx.lineWidth=2.6;ctx.stroke();
    }
  }
}
