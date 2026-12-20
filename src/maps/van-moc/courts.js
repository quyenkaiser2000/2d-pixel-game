import {polygon,ellipse,randomFrom} from '../../engine/pixels.js';
import {smallSprite} from '../tong-mon/static-sprite.js';
import {drawForestCourt} from '../snow-arrival-court.js';
import {drawFrostSeal} from '../snow-transit.js';
import {drawRitualPlatform} from '../tong-mon/ritual-array.js';
import {ritual} from '../tong-mon/plaza-layout.js';
import {drawMountainLamp} from '../tong-mon/gate-art.js';
import {courtGardenLayers} from '../tong-mon/court-gardens.js';
import {gardens} from '../tong-mon/plaza-layout.js';
import {beds} from './landmarks.js';
import {drawSectBrazier,drawBrazierGround,ritualBrazierHeight} from '../tong-mon/stair-brazier.js';
import {layPlazaStone} from '../tong-mon/plaza-art.js';
import {paintSign} from '../tong-mon/art.js';
import {beveled,cloudMark,diamond,path,outline,wash} from '../tong-mon/inlay-art.js';

const slate=['#536d69','#5e7772','#667f77','#637975','#577474'];
const ink='#162e36',gold='#d2aa69';
function terrace(g,w,h,cut){
  const rim=(d,y=0)=>beveled(0,y,w-d,h-d,cut-d*.57);
  wash(g,0,6,w*1.14,h*1.35,'#061e26eb');
  for(const [y,color] of [[9,ink],[7,'#365258'],[5,'#7e9285'],[4,ink]])polygon(g,color,rim(0,y));
  g.save();path(g,rim(1));g.clip();
  layPlazaStone(g,-w,-h,2*w,2*h,slate,16);
  for(const [r,c,d] of [[4,ink,8],[1,'#b8c6a6',1.2],[6,gold,1],[12,ink,2],[14,'#b1ab76',.9]])outline(g,rim(r),c,d);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*(w-cut-9),y=t*(h-9);
      diamond(g,x,y,13,7,ink);diamond(g,x,y,9,5,gold);diamond(g,x,y,6,4,'#205454');diamond(g,x,y,3,2,'#a5ffce');
      cloudMark(g,s*(w-cut-44),t*(h-27),17,'#e3ba77b0');
    }
  }
  const rand=randomFrom(w*53);
  for(let i=0;i<750;i++){
    const x=rand()*w*2-w,y=rand()*h*2-h;
    if(Math.max(Math.abs(x)/w,Math.abs(y)/h)<.81)continue;
    ellipse(g,i%5?'#314f3e55':'#b8ce745c',x,y,rand()*5,rand()*2);
  }
  g.restore();
}
function steps(g,x,y,turn){
  g.save();g.translate(x,y);g.rotate(turn);
  for(let i=0;i<6;i++){
    const y=i*6;
    g.fillStyle=ink;g.fillRect(-49,y,98,7);
    g.fillStyle=i%2?'#677e78':'#71837a';g.fillRect(-46,y,92,4);
    g.fillStyle='#a7b2a1';g.fillRect(-46,y+3,92,1);
    g.fillStyle='#304748';g.fillRect(-46,y+4,92,2);
  }
  for(const u of [-49,49]){
    g.fillStyle=ink;g.fillRect(u-6,-2,12,41);
    g.fillStyle='#476267';g.fillRect(u-4,0,8,37);
    g.fillStyle=gold;g.fillRect(u-1,0,2,34);
    diamond(g,u,34,7,5,ink);diamond(g,u,34,5,3,gold);diamond(g,u,34,3,2,'#287678');
  }
  g.restore();
}
const sanctuary=smallSprite(576,234,210,g=>{
  g.save();g.translate(0,-135);g.scale(1,-1.6);steps(g,0,0,0);g.restore();
  terrace(g,250,138,58);
  for(const s of [-1,1]){
    g.save();g.scale(s,1);
    polygon(g,'#2c484c',beveled(173,0,72,32,10));
    for(const v of [-30,-25,25,30])outline(g,[[96,v],[236,v]],gold,.85,false);
    for(const x of [172,195,218]){
      diamond(g,x,0,12,7,ink);diamond(g,x,0,9,5,gold);diamond(g,x,0,7,4,'#216261');
    }
    g.restore();
  }
  steps(g,0,132,0);steps(g,243,-20,-Math.PI/2);
  g.save();g.scale(1.48,1.43);g.translate(-ritual.x,-ritual.y-5);
  drawRitualPlatform(g);g.restore();
});
const planting=courtGardenLayers.map((layer,i)=>smallSprite(218,68,62,g=>{
  const {x,y,w,h}=gardens[i];
  g.translate(-x-w/2,-y-h/2);
  layer.paint(g);
}));
export function drawCourts(g,b){
  const near=(x,y)=>x>b.x-300&&x<b.x+b.width+300&&y>b.y-205&&y<b.y+b.height+240;
  if(near(1580,882))sanctuary(g,1580,882);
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
  else if(kind==='fire'){
    const fire={x,y,type:'ritual-brazier',phase:p.index*17,h:ritualBrazierHeight};
    drawBrazierGround(g,fire,t,reduced);drawSectBrazier(g,fire,t,reduced,hero);
  }else if(kind==='sign'){
    g.save();g.translate(x,y);g.scale(1.45,1.45);
    paintSign(g,{x:0,y:0,text:p.text,mountain:true});g.restore();
  }else return false;
  return true;
}
