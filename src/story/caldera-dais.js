import {canvas,polygon,randomFrom} from '../engine/pixels.js';
import {outline,arc,TAU,wash} from '../maps/tong-mon/inlay-art.js';
import {stoneCourse,jewel} from '../maps/tong-mon/seal-stone-art.js';
import {pavePlatform} from '../maps/xich-diem/masonry.js';
import {magmaSlab} from './magma-stage.js';

const {x,y,rx,ry}=magmaSlab;
const plan={w:rx,h:ry,cut:218,r:176,seal:'crown',emblem:shell};
const iron=['#32293a','#443341','#211927','#443a49','#937471'];
const copper=['#563340','#81514a','#321c2a','#c58857','#ffd58c'];

// The six scutes echo the seams and orange core of the boss's armour.
function shell(g){
  for(let i=0;i<6;i++){
    g.rotate(TAU/6);
    const plate=[[23,-12],[50,-27],[64,-14],[71,0],[64,14],[50,27],[23,12]];
    polygon(g,i%2?'#742d30':'#913633',plate);
    outline(g,plate,'#1b1020',4);
    outline(g,plate,'#edac61',1.4);
    outline(g,[[31,-9],[49,-20],[60,-9],[65,0],[60,9],[49,20],[31,9]],'#c66937',1,false);
    jewel(g,49,0,10,5,'#fd6822');
  }
  for(const [r,c] of [[24,'#201326'],[21,'#df9d51'],[19,'#662437']])
    polygon(g,c,Array.from({length:6},(_,i)=>[r*Math.sin(i*TAU/6),r*Math.cos(i*TAU/6)]));
  jewel(g,0,0,9,16,'#ff7926');
}

export const lamps=[[-276,-166],[276,-166],[-276,166],[276,166]].map(([u,v])=>[x+u,y+v]);
let paving;
function platform(){
  if(paving)return paving;
  const pad=44;
  paving=canvas(4*(rx+pad),4*(ry+pad));
  const g=paving.getContext('2d');
  g.scale(2,2);
  g.translate(rx+pad,ry+pad);
  g.lineJoin='round';
  for(const [extra,base,top,stone] of [[7,-29,-23,iron],[1,-23,-7,copper],[4,-7,0,iron]])
    stoneCourse(g,0,rx+extra,2*ry+extra,plan.cut,base,top,stone);
  pavePlatform(g,plan,randomFrom(913));
  for(const [u,v] of lamps){
    g.save();g.translate(u-x,v-y);
    stoneCourse(g,0,35,33,15,-8,-3,iron);
    stoneCourse(g,0,32,31,14,-3,0,copper);
    g.restore();
  }
  return paving;
}
export function drawDais(g,t,still,heat){
  const image=platform();
  g.save();
  g.imageSmoothingEnabled=true;
  g.drawImage(image,x-image.width/4,y-image.height/4,image.width/2,image.height/2);
  g.translate(x,y);g.scale(1,.54);
  g.globalCompositeOperation='lighter';
  g.globalAlpha=.28+heat*.55;
  wash(g,0,0,93,93,'#fa43147a');
  for(let i=0;i<6;i++){
    const a=i*TAU/6+(still?0:t*.23);
    arc(g,0,0,144,144,a,a+.22,'#ff7b34',1.6);
  }
  g.restore();
}
