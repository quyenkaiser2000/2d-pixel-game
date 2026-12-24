import {graphics} from '../../engine/graphics.js';
import {polygon,randomFrom} from '../../engine/pixels.js';
import {diamond,wash} from '../tong-mon/inlay-art.js';
import {smallSprite} from '../tong-mon/static-sprite.js';

const {sin,cos}=Math;
const tones=['#85f9e7','#ffd183','#a0b8ff','#ff7952'];
function atmosphere(color){
  const mist=smallSprite(560,90,90,g=>{
    const rng=randomFrom(433);
    for(let n=0;n<24;n++){
      const x=rng()*330-165,y=12*cos(x/29)+rng()*18-9;
      wash(g,x,y,43+64*rng(),14+33*rng(),color+'10');
    }
  },{density:.5});
  const rays=smallSprite(640,480,90,g=>{
    const shaft=g.createLinearGradient(0,-472,0,46);
    shaft.addColorStop(0,color+'00');shaft.addColorStop(.5,color+'1c');shaft.addColorStop(1,color+'00');
    for(const [x,w] of [[-50,14],[0,40],[-9,63],[22,12],[64,5],[90,27]]){
      polygon(g,shaft,[[x+174,-472],[x+w+174,-472],[x+w,36],[x-w,36]]);
    }
    wash(g,-16,-4,144,55,color+'22');
  },{density:.5});
  return {mist,rays};
}
const air=tones.map(atmosphere);
// These pools of light stay attached to openings in the ravine as the eye moves.
const lights=[
  [2275,3435,1],[2650,3400,1],[2220,2890,0],[1000,2710,3],[3930,2670,0],
  [2190,2120,0],[2670,2040,0],[3904,1550,2],[2340,1370,2],[2600,700,0],
  [1840,2820,1],[3140,2860,0],[808,2020,1],[4110,2220,2],[2470,2468,0]
];
export function drawAir(g,x,y,w,h,t,reduced){
  g.save();
  if(graphics.mist||graphics.rays){
    for(const [u,v,i] of lights){
      if(u<x-360||u>x+w+360||v<y-130||v>y+h+485)continue;
      const dx=16*sin(t*.25+u*.43);
      g.globalAlpha=i===3?.32:.57;
      if(graphics.rays&&i!==3)air[i].rays(g,u+dx,v);
      if(graphics.mist){
        air[i].mist(g,u+dx*2-133,v+18);
        air[i].mist(g,u-dx*2+170,v-63);
      }
    }
  }
  if(!reduced&&graphics.particles){
    // Stable cells keep the same leaves and spirit lights while zooming.
    for(let j=Math.floor((y-25)/120);j<=(y+h+170)/120;j++){
      for(let i=Math.floor((x-84)/120);i<=(x+w+30)/120;i++){
        const k=i*11+j*79,f=(t*.13+k*.309)%1;
        if(k%100>=graphics.particles)continue;
        const u=i*120+60+38*cos(k)+f*38,v=j*120-145*f+43*sin(k);
        const red=u<1520||v>3200,blue=u>3350&&v<2140;
        g.globalAlpha=.76*sin(f*Math.PI)**2;
        if(red&&k%3){
          g.save();g.translate(u,v+240*f-120);g.rotate(k+t*2);
          diamond(g,0,0,4,1.3+.7*cos(t*4),'#ff854b');
          g.restore();
        }else{
          const c=tones[red?1:blue?2:0];
          if(graphics.light)wash(g,u,v,10,12,c+'7d');
          diamond(g,u,v,1.5,3.1,'#fffce4');
        }
      }
    }
  }
  g.restore();
}
