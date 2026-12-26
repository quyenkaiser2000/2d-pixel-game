import {graphics} from '../../engine/graphics.js';
import {drawLakeCourt} from '../snow-arrival-court.js';
import {drawFrostSeal} from '../snow-transit.js';
import {beacon} from '../snow-valley-art.js';
import {createTransitLight} from '../transit-light.js';
import {arc,wash,diamond,TAU} from '../tong-mon/inlay-art.js';
import {spawn} from './layout.js';

const [x,y]=spawn,scale=.56,radius=96*scale,pitch=.55;

export const landingLamps=[-1,1].map(side=>({
  x:x+side*94*scale,y:y+73*scale,w:25,h:48,
  draw(g){
    g.save();
    g.translate(this.x,this.y);
    g.scale(.72,.72);
    beacon(g,0,0);
    if(graphics.light){
      g.globalCompositeOperation='screen';
      wash(g,0,-35,24,24,'#ffb03bb2');
      wash(g,0,0,24,11,'#ffb65789');
    }
    g.restore();
  }
}));

export function createLanding(){
  const light=createTransitLight(x,y,radius,pitch);
  function draw(g,time,left,top,width,height){
    if(x+100<left||x-100>left+width||y+65<top||y-90>top+height)return;
    g.save();
    g.translate(x,y);
    wash(g,2,33,110,41,'#061b26de');
    g.save();
    g.scale(scale,scale);
    drawLakeCourt(g,0,0);
    drawFrostSeal(g,0,0);
    g.restore();
    for(const side of [-1,1]){
      const u=side*28;
      const age=(time*.42+(side+1)*.25)%1;
      arc(g,u,-62,6,1.7,.2,2.8,'#bcf8e680',.55);
      g.globalAlpha=.5*(1-age);
      arc(g,u,-62,7+age*7,2+age*3,.65,3.32,'#9de2da',.45);
      g.globalAlpha=1;
    }
    if(graphics.light){
      g.globalCompositeOperation='lighter';
      wash(g,0,0,43,24,'#119fbd55');
      for(let i=0;i<8;i++){
        const a=(i+.5)*TAU/8,u=79*scale*Math.cos(a),v=79*scale*pitch*Math.sin(a);
        g.globalAlpha=.54+.27*Math.sin(time*1.65-a);
        wash(g,u,v,10,7,'#23cdf7eb');
        diamond(g,u,v,1.7,1,'#adfff9');
      }
      if(time)light.drawRipple(g,light.progress(time));
    }
    g.restore();
    if(graphics.light&&time)light.drawAir(g,time,false);
  }
  return {draw,start:(hero,direction)=>graphics.light&&light.start(hero,direction)};
}
