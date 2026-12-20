import {smallSprite} from '../tong-mon/static-sprite.js';
import {drawForestCourt} from '../snow-arrival-court.js';
import {drawFrostSeal} from '../snow-transit.js';
import {drawMountainLamp} from '../tong-mon/gate-art.js';
import {courtGardenLayers} from '../tong-mon/court-gardens.js';
import {gardens} from '../tong-mon/plaza-layout.js';
import {beds} from './landmarks.js';
import {paintSign} from '../tong-mon/art.js';

const planting=courtGardenLayers.map((layer,i)=>smallSprite(218,68,62,g=>{
  const {x,y,w,h}=gardens[i];
  g.translate(-x-w/2,-y-h/2);
  layer.paint(g);
}));
export function drawCourts(g,b){
  const near=(x,y)=>x>b.x-300&&x<b.x+b.width+300&&y>b.y-205&&y<b.y+b.height+240;
  if(near(3600,4840)){
    drawForestCourt(g,3600,4840);
    drawFrostSeal(g,3600,4840);
  }
  for(const {x,y,model,scale} of beds){
    if(!near(x,y))continue;
    g.save();g.translate(x,y);g.scale(scale,scale);
    planting[model](g,0,0);g.restore();
  }
}
export function drawFixture(g,p,t,reduced,hero){
  const {x,y,kind}=p;
  if(kind==='lamp')drawMountainLamp(g,p,t,reduced);
  else if(kind==='sign'){
    g.save();g.translate(x,y);g.scale(1.45,1.45);
    paintSign(g,{x:0,y:0,text:p.text,mountain:true});g.restore();
  }else return false;
  return true;
}
