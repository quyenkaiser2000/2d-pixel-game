import {canvas,clamp,polygon,randomFrom} from '../../engine/pixels.js';
import {playerClearance} from './huyet-phong-qi.js';

// Landmarks in the 1012 × 875 tree sprite: each cluster moves about its own branch.
const sourceWidth=1012,sourceHeight=875;
const clusters=[
  {pivot:[523,179],patches:[[475,73,253,102],[345,170,151,88],[621,112,125,93]],phase:.3,reach:1},
  {pivot:[803,310],patches:[[811,198,194,101],[927,277,107,98],[691,212,127,68]],phase:2.4,reach:.85},
  {pivot:[359,489],patches:[[153,454,185,127],[234,370,142,88],[97,530,103,66]],phase:4,reach:1.12},
  {pivot:[492,466],patches:[[404,360,135,90],[522,392,112,64]],phase:5.5,reach:.72}
];

export const mapleCanopy={
  sourceWidth,sourceHeight,clusters,
  foliage:(red,green,blue)=>clamp((red-green-30)/45,0,1)*clamp((red-blue-23)/30,0,1)
};

const redLeaves=[
  ['#a33d43','#e38167','#f2ae78'],['#913c56','#cc6874','#ed9a96'],['#ae463d','#e48554','#f6b478']
];
let leafArt;
function makeLeaves() {
  return redLeaves.map(([base,light,edge])=>{
    const image=canvas(27,25),ctx=image.getContext('2d');
    polygon(ctx,base,[[13,1],[16,8],[21,5],[20,11],[26,10],[21,16],[17,17],[16,20],
      [14,19],[13,24],[11,24],[12,18],[8,17],[2,13],[1,7],[7,10],[7,5],[11,9]]);
    polygon(ctx,light,[[13,3],[15,10],[20,7],[18,12],[23,12],[17,17],[13,18],[8,15],[4,10],[11,12]]);
    polygon(ctx,edge,[[12,18],[13,7],[14,13],[18,11],[16,15]]);
    return image;
  });
}

const leafSources=[[420,298,-104],[895,181,-12],[1121,397,170],[340,598,-81],[739,585,-31],[1289,451,32]];
const random=randomFrom(62381);
const fallers=Array.from({length:13},(_,i)=>({
  source:leafSources[i%leafSources.length],phase:random(),turn:random()*6.28,speed:.12+random()*.095,
  size:13+random()*9,color:i%redLeaves.length,drift:random()*87
}));

export function drawFallingMapleLeaves(ctx,time,player) {
  leafArt??=makeLeaves();
  const opacity=ctx.globalAlpha;
  for(const {source,phase,turn,speed,size,color,drift} of fallers) {
    const [sx,sy,wind]=source,t=(phase+time*speed)%1;
    const x=sx+wind*t+drift*t*t+Math.sin(t*8+turn)*t*45;
    const y=sy+t*(196+drift*1.35)+Math.sin(t*9+turn)*t*14;
    const fade=clamp(t*6,0,1)*clamp((1-t)*3.4,0,1)*playerClearance(x,y,player);
    if(fade<.06) continue;
    ctx.save();
    ctx.globalAlpha=opacity*fade*.89;
    ctx.translate(x,y);
    ctx.rotate(Math.sin(t*12+turn)*.83+t*1.8);
    const turnEdge=.23+Math.abs(Math.cos(time*3.5+turn))*.77;
    ctx.drawImage(leafArt[color],-size*.5,-size*.5,size,size*turnEdge);
    ctx.restore();
  }
}
