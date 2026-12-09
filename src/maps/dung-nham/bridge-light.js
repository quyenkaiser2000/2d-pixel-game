import {canvas,clamp,pixel,randomFrom} from '../../engine/pixels.js';
import {bridge} from './layout.js';

// The deck outline is shared with collision. Only the existing cliff pixels below it receive light.
const backRim=bridge.slice(1,24);
const frontRim=bridge.slice(26).reverse();
const bounds={x:252,y:316,width:602,height:220};

function edgeHeight(points,x) {
  let i=1;
  while (i<points.length-1 && x>points[i][0]) i++;
  const [left,top]=points[i-1], [right,bottom]=points[i];
  return top+(bottom-top)*clamp((x-left)/(right-left),0,1);
}

const molten=(r,g,b)=>r>100 && r>g*1.45 && r>b*2.25;
const fade=(value,start,end)=>clamp((value-start)/(end-start),0,1);

export function createBridgeLight(source,caldera) {
  const {width,height}=bounds;
  const x=caldera.x+bounds.x, y=caldera.y+bounds.y;
  const shade=canvas(width,height), light=canvas(width,height);
  const sampler=shade.getContext('2d',{willReadFrequently:true}), glow=light.getContext('2d');
  sampler.drawImage(source,x,y,width,height,0,0,width,height);
  const original=sampler.getImageData(0,0,width,height).data;
  const shadows=sampler.createImageData(width,height), bounce=glow.createImageData(width,height);

  function liquidAt(col,row) {
    if (col<0 || col>=width || row<0 || row>=height) return false;
    const i=(row*width+col)*4;
    return molten(original[i],original[i+1],original[i+2]);
  }

  for (let col=0;col<width;col++) {
    const localX=bounds.x+col;
    const back=edgeHeight(backRim,localX)-bounds.y;
    const lip=edgeHeight(frontRim,localX)-bounds.y;
    const endFade=Math.min(fade(col,0,52),1-fade(col,width-56,width));
    const heat=.44+.29*Math.exp(-((localX-561)**2)/10400)+.26*Math.exp(-((localX-685)**2)/5650);
    let contact;
    for (let row=Math.round(lip+9);row<Math.min(height-5,lip+60);row++) {
      if (liquidAt(col,row) && liquidAt(col,row+2) && liquidAt(col,row+4)) {
        contact=row;
        break;
      }
    }
    const top=Math.max(0,Math.floor(back-2));
    const bottom=Math.min(height,Math.ceil(lip+79));
    for (let row=top;row<bottom;row++) {
      const i=(row*width+col)*4;
      const r=original[i], g=original[i+1], b=original[i+2];
      const depth=row-lip;
      if (molten(r,g,b)) {
        // The lava next to the stone stays in shadow. Only the exposed surface catches the current's light.
        if (contact!==undefined && row>=contact) {
          shadows.data[i]=42;
          shadows.data[i+1]=11;
          shadows.data[i+2]=27;
          shadows.data[i+3]=Math.round(74*(1-fade(row-contact,0,23))*endFade);
        }
        continue;
      }
      if (contact!==undefined && row>contact+5) continue;
      const facet=fade(r*.44+g*.36+b*.20,26,71);
      const upper=fade(row-back,0,3)*(1-fade(row-back,4,16))*(1-fade(depth,-12,-4));
      const lower=fade(depth,-11,9)*(1-fade(depth,43,65));
      if (upper>0) {
        bounce.data[i]=129;
        bounce.data[i+1]=113;
        bounce.data[i+2]=115;
        bounce.data[i+3]=Math.round(upper*(16+facet*22)*endFade);
      }
      if (lower>0) {
        const nearHeat=liquidAt(col,row+5) || liquidAt(col,row+10);
        const edge=nearHeat ? 1 : .67;
        const ridge=liquidAt(col-2,row+3) || liquidAt(col+2,row+3);
        bounce.data[i]=Math.round(191+facet*53);
        bounce.data[i+1]=Math.round(79+facet*48);
        bounce.data[i+2]=Math.round(39+facet*20);
        bounce.data[i+3]=Math.round(lower*heat*edge*(37+facet*120+Number(ridge)*32)*endFade);
        const recess=1-fade(depth,0,18);
        shadows.data[i]=27;
        shadows.data[i+1]=15;
        shadows.data[i+2]=26;
        shadows.data[i+3]=Math.round(recess*lower*(36-facet*22)*endFade);
      }
    }
  }
  sampler.putImageData(shadows,0,0);
  glow.putImageData(bounce,0,0);

  const random=randomFrom(6231);
  const currents=[{x:555,y:441,drift:56,fall:86},{x:635,y:424,drift:-38,fall:88}];
  const streaks=currents.flatMap(channel=>Array.from({length:12},()=>({
    channel, start:random(), speed:.4+random()*.30, offset:(random()-.5)*44,
    length:3+random()*8, shine:.25+random()*.35
  })));

  function drawCurrents(ctx,time,opacity) {
    for (const {channel,start,speed,offset,length,shine} of streaks) {
      const phase=(start+time*speed)%1;
      const col=Math.round(channel.x+channel.drift*phase+offset-bounds.x);
      const row=Math.round(channel.y+channel.fall*phase-bounds.y);
      if (!liquidAt(col,row)) continue;
      ctx.globalAlpha=opacity*shine*Math.sin(Math.PI*phase);
      for (let i=0;i<length;i++) {
        const px=col+Math.round(i*channel.drift/channel.fall);
        if (liquidAt(px,row+i)) pixel(ctx,x+px,y+row+i,1,1,i<3?'#ffc876':'#eb732e');
      }
    }
  }

  return (ctx,view,time)=>{
    if (view.x>=x+width || view.y>=y+height || view.x+view.width<=x || view.y+view.height<=y) return;
    ctx.save();
    const opacity=ctx.globalAlpha;
    ctx.drawImage(shade,x,y);
    drawCurrents(ctx,time,opacity);
    const heat=.83+.08*Math.sin(time*2.35)+.06*Math.sin(time*4.8+.6);
    ctx.globalAlpha=opacity*heat;
    ctx.drawImage(light,x,y);
    ctx.restore();
  };
}
