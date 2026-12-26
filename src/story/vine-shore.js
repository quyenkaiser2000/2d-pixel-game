import {field} from '../maps/tong-mon/terrain-field.js';
import {canvas,ellipse,pixel,randomFrom} from '../engine/pixels.js';
import {drawLotus,drawShorePlants} from '../maps/lien-vu/foliage.js';
import {rootBeds} from './vine-roots.js';
import {nest,sandbars,channels} from './vine-stage.js';

// Distances in world pixels. The two low passes follow the sluice inlets.
function margin(x,y){
  const bend=field(x/87,y/69,28)*49+field(x/28,y/22,73)*16-32;
  const north=57-y-56*Math.exp(-(((x-616)/62)**2));
  const south=y-592-62*Math.exp(-(((x-640)/64)**2));
  const sides=Math.abs(x-480)-422;
  const corner=Math.abs(x-480)+Math.abs(y-320)*.7-536;
  // Wet shelf below the nest. Its exposed centre follows the blocked footprint.
  const shelf=1-Math.hypot((x-nest.x)/nest.rx,(y-nest.y)/nest.ry);
  const inlet=Math.hypot((x-183)/46,(y-107)/87);
  return Math.max(Math.max(north,south,sides,corner)+bend,27*shelf,22*(1-inlet)-2);
}
const turf=['#153438','#1c4638','#28533d','#38613a','#547739','#779344','#9bb35b'];
const clay=['#67512f','#876738','#a48450','#b99a61','#ceb37a','#dec78c','#ead6a0'];
const mud=['#142c30','#283c31','#483f2c','#5f5133','#887047'];
const pick=(colors,f)=>colors[Math.max(0,Math.min(colors.length-1,Math.floor(f*colors.length)))];

// Derive shallow water, exposed soil, bank face and the shadow below it from one height field.
export function paintShore(g){
  const w=1072,h=736,ox=-56,oy=-48;
  const layer=canvas(w,h),p=layer.getContext('2d'),rand=randomFrom(418);
  const land=new Float32Array(w*h),sand=new Uint8Array(w*h),grass=[],flowers=[];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i+ox,y=j+oy;
    let d=margin(x,y);
    for(const [index,bar] of sandbars.entries()){
      if(Math.abs(x-bar.x)>bar.rx*(1+70/bar.ry)||Math.abs(y-bar.y)>bar.ry+70)continue;
      const dist=(1-Math.hypot((x-bar.x)/bar.rx,(y-bar.y)/bar.ry))*bar.ry;
      if(dist>d){
        d=dist;
        sand[j*w+i]=index+1;
      }
    }
    land[j*w+i]=d+(field(x/12,y/7,32)-.5)*6+rand()*1.6;
  }
  for(let i=0;i<w;i++){
    let fall=99;
    for(let j=0;j<h;j++){
      const x=i+ox,y=j+oy,k=j*w+i,d=land[k];
      fall=d>=0?0:fall+1;
      if(d < -63)continue;
      const patch=.54*field(x/43,y/23,51)+.29*field(x/13,y/7,63)+.17*rand();
      const wet=field(x/11,y/3,4);
      if(d>=0){
        const bar=sand[k]&&sandbars[sand[k]-1];
        const beach=bar&&((x-bar.x)*[0,1,-1,-.35][sand[k]]+(y-bar.y)*.92>20);
        const wear=bar&&(beach||d>7+18*(field(x/48,y/27,71)-.33));
        const slope=(d-land[Math.max(0,k-2*w-2)])*.048;
        pixel(p,i,j,1,1,pick(wear?clay:turf,patch+slope+(wear?.13:0)));
        if(!wear&&d<9&&rand()<(bar?.009:.02))grass.push([x,y]);
        if(wear&&rand()<.025)pixel(p,i,j,rand()*4+1,1,rand()<.5?'#f4df995e':'#50391c61');
      }else if(fall<6+patch*7){
        pixel(p,i,j,1,1,pick(mud,field(x/6,j/17,13)*.64+wet*.25-fall*.022));
      }else{
        const q=Math.max(0,1+d/61);
        p.globalAlpha=q*(.33+wet*.44);
        pixel(p,i,j,1,1,fall<16?'#0a2630':pick(['#245451','#3b7563','#639077','#99ae79'],patch+wet*.17));
        if(wet>.84&&d>-16&&rand()<.24)pixel(p,i,j,3,1,'#b0e6c5');
        p.globalAlpha=1;
        if(d<-15&&d>-43&&patch>.57&&rand()<.0017)flowers.push([x,y]);
      }
    }
  }
  g.save();g.imageSmoothingEnabled=false;g.drawImage(layer,ox,oy);g.restore();
  for(const [x,y] of grass)drawShorePlants(g,x,y,.3+rand()*.55,x+2*y+500);
  for(const [x,y] of flowers)drawLotus(g,x,y,.5+rand()*.56,x+y+500);
  rootBeds(g);
  for(const {x,y} of channels)for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      const u=x+side*(32+rand()*13),v=y-18+rand()*9;
      ellipse(g,'#163536',u,v,6,3);
      ellipse(g,'#697858',u,v-2,5,3);
      pixel(g,u-3,v-4,5,1,'#afbb82');
    }
    drawShorePlants(g,x+side*40,y-18,.8,x+side);
  }
}
