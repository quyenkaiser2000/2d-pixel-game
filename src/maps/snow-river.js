import {clamp} from '../engine/pixels.js';

// Surveyed in ground coordinates from the northwest headwaters to the
// southeast outlet. Each entry sets y, centre x, and dx/dy. Slow bends at
// the bridge and the four fords keep the abutments square to the paths.
const channel=[
  [0,92,1.22],[63,177,.98],[112,198,0],[165,194,.18],[238,226,.24],
  [292,231,0],[350,224,-.19],[430,209,.06],[508,241,.49],[565,249,.12],
  [627,311,1.64],[676,429,2.57],[735,555,2.01],[790,625,.12],
  [844,766,3.65],[899,941,2.08],[970,1018,.72],[1056,1046,.19],
  [1112,1089,1.74],[1167,1281,4.5],[1204,1493,6.32],[1238,1711,5.7],
  [1272,1815,.1],[1340,1834,.42],[1424,1874,-.28],[1514,1838,.02],
  [1614,1905,.63],[1688,1932,.51],[1740,1945,.05],[1804,1997,2.39],
  [1871,2166,1.74],[1940,2245,1.18]
];

export function sampleChannel(y,i,points=channel) {
  const [a,x,u]=points[i],[b,z,v]=points[i+1];
  const t=(y-a)/(b-a),s=1-t;
  return x+(z-x)*t*t*(3-2*t)+(b-a)*s*t*(s*u-t*v);
}

const end=channel.at(-1)[0];
const center=new Float64Array(end+1),width=new Float32Array(end+1),open=new Float32Array(end+1);
for(let y=0,i=0;y<=end;y++) {
  if(y>channel[i+1][0]) i++;
  center[y]=sampleChannel(y,i);
}
for(let y=0;y<=end;y++) {
  const a=Math.max(0,y-8),b=Math.min(end,y+8);
  // Project the cross-section along x. Steep reaches narrow between
  // the cliffs while their horizontal span grows with the tangent.
  const tangent=(center[b]-center[a])/(b-a);
  const flare=clamp(Math.abs(y-292)/35-.42,0,1);
  const gorge=clamp(1-Math.abs(y-1193)/76,0,1);
  width[y]=30+flare*(Math.min(59,12*(Math.hypot(1,tangent)-1))+2.1+2*Math.sin(y*.034))+26*gorge;
  open[y]=width[y]*(.625+.041*Math.sin(y*.071)+.034*Math.sin(y*.033));
}

function interpolate(values,y) {
  if(y<=0) return values[0];
  if(y>=end) return values[end];
  const i=Math.floor(y);
  return values[i]+(values[i+1]-values[i])*(y-i);
}
export const riverX=y=>interpolate(center,y);
export const bankWidth=y=>interpolate(width,y);
export const openWidth=y=>interpolate(open,y);

// At the narrow turn below the pass, a second bridge crosses north to
// south. The deck is flush with the snow on both sides of the gorge.
export const passBridge={x:1414,y:1192,halfWidth:13,halfLength:35};
export function onPassBridge(x,y) {
  return Math.abs(x-passBridge.x)<=passBridge.halfWidth &&
    Math.abs(y-passBridge.y)<=passBridge.halfLength;
}

// A vertical offset along a steep diagonal is a much shorter distance
// from water than its x displacement. Test the whole base of a prop.
export function clearOfRiver(x,y,rx,ry) {
  const side=x<riverX(y)?-1:1;
  for(let j=-2;j<=2;j++) {
    const v=y+ry*j*.5;
    if((x-riverX(v))*side<bankWidth(v)+rx*Math.sqrt(1-j*j*.25)+4) return false;
  }
  return true;
}

// Distance along the channel in the oblique projection. A fleck travels
// at the same ground speed in both long traverses and short bends.
const stations=[0];
let arcLength=0;
for(let y=1;y<=end;y++) {
  const start=arcLength;
  arcLength+=Math.hypot(1,(center[y]-center[y-1])*.56);
  for(let d=stations.length;d<=arcLength;d++) stations.push(y-1+(d-start)/(arcLength-start));
}
export const riverLength=stations.length-1;
export function downstream(distance,lane) {
  const y=interpolateChannel(distance%riverLength);
  return [riverX(y)+lane*openWidth(y),y];
}
function interpolateChannel(value) {
  const i=Math.floor(value);
  return stations[i]+(stations[i+1]-stations[i])*(value-i);
}
