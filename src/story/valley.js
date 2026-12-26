import {canvas} from '../engine/pixels.js';
import {field} from '../maps/tong-mon/terrain-field.js';
import {drawRidges} from '../maps/xich-diem/ridges.js';
import {RIDGE,ASH} from '../maps/xich-diem/layout.js';

// Local coastlines sampled in the relief renderer's positive grid. Each
// contour is baked into its scene once, before plants and standing objects.
const slopes={
  frost:{north:58,width:448,tone:[1.48,1.77,2.03],snow:1},
  pine:{north:42,width:448,tone:[1.24,1.55,1.93],snow:1},
  storm:{north:92,width:472,tone:[.54,1.03,1.31]},
  tomb:{north:62,width:454,tone:[1.47,1.04,.7]},
  sluice:{north:63,width:469,tone:[.52,1.12,1.12]},
  grove:{north:12,width:495,tone:[.59,1.19,.92]}
};
export function valley(g,kind){
  const {north,width,tone,snow}=slopes[kind];
  const dx=3072,dy=2304;
  function sample(u,v){
    const x=u-dx,y=v-dy;
    if(x<-340||x>1300||y<-320||y>790)return RIDGE;
    const n=field(x/118,y/95,north)*42+field(x/33,y/26,41)*16;
    const flank=Math.abs(x-480)-width;
    const cap=north+(kind==='storm'?Math.abs(x-480)*.225:0);
    return y<cap+n-37||flank>n-24||y>630+n?RIDGE:ASH;
  }
  const layer=canvas(1600,1120),p=layer.getContext('2d');
  p.translate(320-dx,320-dy);
  for(let y=-320;y<800;y+=320)for(let x=-320;x<1280;x+=320)
    drawRidges(p,dx+x,dy+y,320,sample,canvas);
  const pixels=p.getImageData(0,0,layer.width,layer.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const l=(d[i]+d[i+1]+d[i+2])/3;
    const ice=snow?Math.max(0,Math.min(1,(l-48)/24))*91:0;
    for(let j=0;j<3;j++)d[i+j]=l*tone[j]+ice;
  }
  p.putImageData(pixels,0,0);
  g.save();g.imageSmoothingEnabled=false;g.drawImage(layer,-320,-320);g.restore();
}
