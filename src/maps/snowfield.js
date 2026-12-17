import {canvas,clamp} from '../engine/pixels.js';
import {field} from './tong-mon/terrain-field.js';
import {dryCreekEdge,lakeEdge,trailWidth} from './snow-expansion.js';
import {bankWidth,riverX} from './snow-river.js';

const step=3;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=u=>clamp(u,0,1);

// Sample the ground plane, not screen coordinates. Wind cuts through the
// long drifts at an angle. A second frequency breaks up their exposed rims.
function groundGrid(width,height,trailDistance) {
  const stride=Math.ceil(width/step)+3,rows=Math.ceil(height/step)+3;
  const create=()=>new Float32Array(stride*rows);
  const snow=create(),trail=create(),stone=create(),basin=create();
  for(let j=0;j<rows;j++) for(let i=0;i<stride;i++) {
    const x=(i-1)*step,y=(j-1)*step,k=j*stride+i;
    const floor=field(x/183,y/102,21);
    const turn=field(x/72,y/55,119)-.5;
    const swell=field(x/49+turn*.63,(y+x*.12)/21+turn*1.36,34);
    const crust=field(x/17,(y+.17*x)/9,803);
    const cut=field((x-y*.45)/11,y/4.8,326);
    const h=floor*.53+turn*.27+swell*.37+crust*.13+cut*.046;
    const d=trailDistance(x,y);
    const path=d-trailWidth(x,y)+turn*6+(crust-.5)*5+(cut-.5)*1.8;
    trail[k]=path;
    basin[k]=floor;
    stone[k]=turn*.83+crust*.49+cut*.4;
    // Packed tracks sink below the unbroken cover. Broad steps are
    // softened near the paths so their banks never read as a barrier.
    const shelf=ramp((h-.48)*25)*.65+ramp((h-.72)*37)*.36;
    snow[k]=(h+shelf*.095)*(.64+.36*ramp((path+14)/29))+.12*ramp((path+8)/10);
  }
  return {stride,snow,trail,stone,basin};
}

function sample(row,k,stride,u,v) {
  return mix(mix(row[k],row[k+1],u),mix(row[k+stride],row[k+stride+1],u),v);
}

export function paintSnowfield(g,width,height,trailDistance) {
  const picture=g.createImageData(width,height),rgba=picture.data;
  const {stride,snow,trail,stone,basin}=groundGrid(width,height,trailDistance);
  for(let y=0;y<height;y++) {
    const row=(1+Math.floor(y/step))*stride+1,v=(y%step)/step;
    const center=riverX(y),bank=bankWidth(y);
    for(let x=0;x<width;x++) {
      const k=row+Math.floor(x/step),u=(x%step)/step;
      const grain=(((Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(x*y,73))>>>7)&255)/255-.5;
      const h=sample(snow,k,stride,u,v);
      const base=sample(basin,k,stride,u,v);
      const wear=sample(stone,k,stride,u,v);
      const path=sample(trail,k,stride,u,v)+grain*1.67;
      // Directional light gives each lip a cool, recessed underside.
      const dx=mix(snow[k+1]-snow[k],snow[k+stride+1]-snow[k+stride],v);
      const dy=mix(snow[k+stride]-snow[k],snow[k+stride+1]-snow[k+1],u);
      const relief=clamp(dy*126+dx*61,-25,21);
      const edge=Math.abs(x-center)-bank;
      const bankShade=ramp(1-(edge-1)/19);
      const hollow=ramp(1-((x-2060)/490)**2-((y-1280)/460)**2);
      const shade=4*Math.floor((relief+(h-.58)*44+(base-.5)*18+grain*6)/4);
      let r=193+shade+hollow*13-bankShade*18;
      let green=216+shade*.81+hollow*6-bankShade*10;
      let b=233+shade*.54-bankShade*6;
      if(path<10) {
        const core=ramp((3-path)*.103),drift=ramp((wear+.19)*.8);
        const side=Math.abs(path-2);
        const rim=side<1.65?16:side<4?6:0;
        const grit=5*Math.floor((wear*20+grain*12+base*12)/5);
        const earth=124+grit+drift*25;
        const tread=ramp(1-Math.abs(path+13)*.12);
        const broken=ramp((wear-.62)*3.1);
        const strength=core*(.95-.41*broken);
        const cut=ramp(1-Math.abs(path+2)*.31)*12;
        r=mix(r,earth+8*tread,strength)+rim-cut;
        green=mix(green,earth+14+5*tread,strength)+rim*.87-cut;
        b=mix(b,earth+25+3*tread,strength)+rim*.66-cut*.74;
      }
      const ice=lakeEdge(x,y)+(wear-.48)*.084;
      const creek=dryCreekEdge(x,y)+(wear-.48)*4;
      if(ice<1.06) {
        const rim=ramp((ice-.83)*4);
        r=117+shade*.59+rim*82;green=169+shade*.5+rim*39;b=198+shade*.4+rim*26;
      } else if(creek<29) {
        const depth=ramp((29-creek)/15);
        r-=29*depth;green-=39*depth;b-=43*depth;
      }
      const i=(y*width+x)*4;
      rgba[i]=r;rgba[i+1]=green;rgba[i+2]=b;rgba[i+3]=255;
    }
  }
  const terrain=canvas(width,height);
  terrain.getContext('2d').putImageData(picture,0,0);
  g.imageSmoothingEnabled=false;
  g.drawImage(terrain,0,0);
}
