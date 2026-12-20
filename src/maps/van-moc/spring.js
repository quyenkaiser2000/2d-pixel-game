import {sampleChannel} from '../snow-river.js';

const channel=[
  [1320,2050,-.6],[1520,1830,-.35],[1670,1750,-.1],[1760,1750,0],
  [1866,1730,-.5],[1955,1535,-.56],[1984,1522,.25],[2040,1540,0],[2080,1540,0]
];
export const spring=[];
for(let y=1320,i=0;y<=2080;y+=8){
  if(y>channel[i+1][0])i++;
  spring.push([sampleChannel(y,i,channel),y]);
}
export const lip=2072,centre=1540;

// Each section gives the horizontal position, upper shelf and foot of the
// slope. The gorge tapers into the two passes instead of ending at the pool.
const profile=[
  [1120,2184,2187],[1155,2100,2205],[1208,1954,2213],[1268,1928,2238],
  [1302,1965,2302],[1370,2017,2320],[1420,2044,2288],[1495,2046,2242],
  [1540,2072,2254],[1600,2035,2236],[1660,2061,2274],[1712,2008,2282],
  [1800,1970,2360],[1860,1920,2340],[1930,1894,2260],[1986,1956,2170],
  [2066,1968,2140],[2112,2064,2070]
];
export const west=profile[0][0],east=profile.at(-1)[0];
function heightAt(x,k){
  const i=profile.findIndex(p=>p[0]>=x);
  if(i<=0)return profile[i===0?0:profile.length-1][k];
  const a=profile[i-1],b=profile[i],t=(x-a[0])/(b[0]-a[0]);
  return a[k]+(b[k]-a[k])*t+Math.sin(Math.PI*t)*(5*Math.sin(x*.076)+3*Math.cos(x*.18));
}
export const crest=x=>heightAt(x,1);
export const bank=x=>heightAt(x,2);
