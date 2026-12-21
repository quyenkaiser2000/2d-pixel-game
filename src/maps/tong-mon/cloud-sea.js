import {canvas,clamp,pixel} from '../../engine/pixels.js';
import {createSoftLayer,repeatingLayer,vaporNoise} from '../../effects/cloud-light.js';
import {mapHeight,mapWidth} from './layout.js';
import {ascentY} from './ascent-layout.js';
import {courtAxis,summitBounds} from './plaza-layout.js';

// The deep cloud deck moves more slowly than the sunlit wisps. Lighting
// comes from the slope on the upper left side of each billow.
export function cloudDeck(seed,w,h) {
  const noise=vaporNoise(seed),fold=vaporNoise(seed+17);
  const image=canvas(392,152),g=image.getContext('2d');
  const density=(u,v)=>noise(u,v)*.82+.18*(1-Math.abs(fold(2*u,v)*2-1));
  const tex=g.createImageData(image.width,image.height);
  for(let y=0;y<image.height;y++) for(let x=0;x<image.width;x++) {
    const u=x/image.width,v=y/image.height;
    const d=density(u,v);
    const light=clamp(.34+(d-density(u-.018,v-.066))*3.43+(d-.55)*1.43,0,1);
    const rim=clamp((d-density(u-.006,v-.018))*8,0,1);
    const k=(y*image.width+x)*4;
    tex.data[k]=74+light*148+rim*47;
    tex.data[k+1]=88+light*149+rim*27;
    tex.data[k+2]=143+light*107;
    tex.data[k+3]=255*clamp((d-.468)*5.8,0,1);
  }
  g.putImageData(tex,0,0);
  return repeatingLayer(image,w,h);
}

// Cover the camera's full northern reach, with a texel to spare for the
// soft layer's filtering when the player looks up at the citadel.
const step=5,north=(Math.ceil(-summitBounds.y/step)+1)*step;
function valleyMask(land,north) {
  const mask=canvas(Math.ceil((land.cloudRight??mapWidth)/step),Math.ceil((Math.max(mapHeight,land.cloudBottom??0)+north)/step));
  const g=mask.getContext('2d'),tex=g.createImageData(mask.width,mask.height);
  for(let row=0;row<mask.height;row++) for(let col=0;col<mask.width;col++) {
    const margin=land.marginAt((col+.5)*step,(row+.5)*step-north);
    const t=clamp((-margin-3)/62,0,1);
    tex.data[(row*mask.width+col)*4+3]=255*t*t*(3-2*t);
  }
  g.putImageData(tex,0,0);
  // Carve out the deck, rails and upper masonry. The lower arches can
  // disappear in the mist, but crossings remain readable from either bank.
  g.globalCompositeOperation='destination-out';
  g.scale(1/step,1/step);
  g.translate(0,north);
  // The high ridges project beyond the island's shoreline. Leave the
  // lower cloud deck in the gaps and feather it up the foot of each spur.
  g.save();
  g.translate(courtAxis,-44);
  g.scale(summitBounds.w*.49,468);
  const highlands=g.createRadialGradient(0,0,0,0,0,1);
  highlands.addColorStop(0,'#000');
  highlands.addColorStop(.61,'#000');
  highlands.addColorStop(.81,'#0009');
  highlands.addColorStop(1,'#0000');
  g.fillStyle=highlands;
  g.fillRect(-1,-1,2,2);
  g.restore();
  // Reveal the Vấn Kiếm spires, western karst and Dược Đảo waterfall
  // through the foreground deck while keeping a moving layer of mist.
  for(const [x,y,w,h] of [[452,347,337,190],[825,328,363,181],[125,1378,208,284],[614,1942,228,116]]) {
    g.save();
    g.translate(x,y);
    g.scale(w,h);
    g.globalAlpha=.53;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  g.lineCap='round';
  g.lineJoin='round';
  for(const {stations,width} of land.crossings) {
    g.beginPath();
    for(const {x,y} of stations) g.lineTo(x,y);
    for(const [extra,opacity] of [[54,.32],[38,.50],[24,1]]) {
      g.lineWidth=width+extra;
      g.globalAlpha=opacity;
      g.stroke();
    }
  }
  // A fully opaque island hides both decks and the cranes. Keep conservative
  // bounds for each strip of the valley, including the bilinear filter fringe.
  const strips=[];
  for(let y=0;y<mask.height;y+=12) {
    let start=-1;
    for(let x=0;x<=mask.width;x++) {
      let visible=false;
      for(let v=y;x<mask.width && v<Math.min(y+12,mask.height);v++) {
        if(tex.data[(v*mask.width+x)*4+3]) {visible=true;break;}
      }
      if(visible && start<0) start=x;
      if(!visible && start>=0) {
        strips.push([start*step-12,y*step-north-12,x*step+12,(y+12)*step-north+12]);
        start=-1;
      }
    }
  }
  return {mask,strips};
}

// Distant cranes fly below the peaks. Composite them into the valley mask
// so a flock can pass behind a cliff or bridge, never across the path.
const routes=[
  [1195,ascentY(1865),981,-101,39,.67],[715,1204,704,-108,35,.15],
  [1970,1054,810,-130,42,.41],[2680,510,800,-70,46,.28],
  [2960,1164,764,-194,40,.86],[2022,644,666,-211,36,.69]
];
function drawCranes(g,{x,y,width,height},t) {
  for(const [left,top,dx,dy,period,phase] of routes) {
    const u=(phase+t/period)%1,cx=left+dx*u,cy=top+dy*u+Math.sin(u*7)*22;
    if(cx<x-18 || cx>x+width+100 || cy<y-55 || cy>y+height+55) continue;
    g.globalAlpha=clamp(Math.min(u,1-u)*8,0,.88);
    for(let i=0;i<5;i++) {
      const rank=Math.ceil(i/2);
      const px=cx-rank*27+Math.sin(t*.68+i)*6,py=cy+(i%2?-15:19)*rank+Math.sin(t+i)*3;
      const beat=Math.sin(t*4.36+i*1.25);
      pixel(g,px-9,py,9,2,'#364667');
      pixel(g,px-3,py-2,7,3,'#fff6db');
      pixel(g,px+3,py-3,6,2,'#ffecd4');
      pixel(g,px+8,py-3,2,1,'#b67350');
      for(const side of [-1,1]) {
        for(let j=0;j<4;j++) {
          const wing=side*j*(2.2+.45*beat);
          pixel(g,px-1-j*.9,py-1+wing-beat*j,4,3,j===3?'#364667':'#e9f4ff');
        }
      }
    }
  }
  g.globalAlpha=1;
}

export function createCloudSea(land) {
  const offset=land.cloudTop==null?north:-land.cloudTop;
  const {mask,strips}=valleyMask(land,offset);
  const far=cloudDeck(8217,1202,396),near=cloudDeck(6351,808,287);
  const draw=createSoftLayer((g,b,{time,reduced},view)=>{
    far(g,b,time*6,time*.73,land.abyss?.22:.84);
    if(!reduced && !land.abyss) drawCranes(g,view,time);
    near(g,b,time*13,time*1.4,land.abyss?.15:.62);
    g.globalCompositeOperation='destination-in';
    g.drawImage(mask,0,-offset,mask.width*step,mask.height*step);
  });
  return (ctx,b,sky)=>{
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const [x,y,u,v] of strips) {
      if(u<b.x || x>b.x+b.width || v<b.y || y>b.y+b.height) continue;
      left=Math.min(left,x);
      top=Math.min(top,y);
      right=Math.max(right,u);
      bottom=Math.max(bottom,v);
    }
    if(left===Infinity) return;
    left=Math.max(left,b.x);
    top=Math.max(top,b.y);
    draw(ctx,{x:left,y:top,width:Math.min(right,b.x+b.width)-left,
      height:Math.min(bottom,b.y+b.height)-top},sky,b);
  };
}
