import {dropFraction} from '../tong-mon/cliff-waterfall.js';
import {field} from '../tong-mon/terrain-field.js';
import {pixel} from '../../engine/pixels.js';
import {wash} from '../tong-mon/inlay-art.js';

const glints=['#5ee2ff','#e786ff','#ff723b'];
const strata=[[41,67,87],[57,40,72],[75,43,54]];
export function paintRifts(g,land,west,north){
  const {beds}=land.rifts;
  for(const {x0,y0,w,h,kind,depth} of beds){
    const image=g.getImageData(x0-west,y0-north,w,h),data=image.data;
    const rock=strata[kind],drop=[13,39,20][kind];
    for(let i=0;i<w;i++){
      let wall=0;
      for(let j=0;j<h;j++){
        const x=x0+i,y=y0+j,z=depth[j*w+i]/4,p=(i+j*w)*4;
        if(z<=0)wall=0;
        if(z< -18||land.marginAt(x,y)<5)continue;
        const ridge=field(x/13,y/7,132),grain=field(x/4,y/3,15);
        const e=field(x/47,y/16,93)*.52+ridge*.34+grain*.14;
        let color,mix=1;
        if(z<2){
          const shade=z>-1?45:z>-4?-16:Math.floor(6*e)*8-26;
          color=rock.map(c=>c+shade);
          mix=Math.min(1,(18+z)/13);
        }else if(++wall<drop&&depth[(j+3)*w+i]>0){
          const seam=field((x+wall*.19)/11,y/60,641);
          const shade=Math.floor(seam*6)*8-23+grain*15-wall*.95+(wall<3?16:0);
          color=rock.map(c=>c+shade);
          if(kind===2)color[0]+=wall*3;
        }else{
          const ripple=field(x/14,y/1.7,419);
          const edge=Math.max(0,1-z/20);
          if(kind===0){
            const v=18*e+13*ripple+edge*36+(ripple>.86?36:0);
            color=[6+v*.42,45+v*1.45,69+v*1.4];
          }else if(kind===1){
            const v=Math.max(0,1-z/32)*(.54+.65*e);
            color=[13+v*90,7+v*25,22+v*119];
          }else{
            const heat=Math.min(1,(1-edge*.8)*.55+e*.75);
            color=e<.43?[68+e*88,27,38]:[heat*302,heat**3*132,24+heat*14];
            if(e>.69||e>=.43&&e<.46)color=[255,156,57];
          }
          if(z<4)color=rock.map(c=>c+38);
        }
        for(let k=0;k<3;k++)data[p+k]+=(color[k]-data[p+k])*mix;
      }
    }
    g.putImageData(image,x0-west,y0-north);
  }
  // Bake the body into the cliff, leave only the moving glints for the frame loop.
  g.save();
  for(const {cx,kind,streams} of land.rifts.falls){
    const hot=kind===2;
    for(const {x,y,span,seed} of streams){
      const color=hot?(seed%5<2?'#ac281a':'#ff5315'):(seed%5<2?'#145870':'#248da8');
      const ramp=g.createLinearGradient(x,y-7,x,y+span);
      ramp.addColorStop(0,color+'00');ramp.addColorStop(.07,color+'fa');
      ramp.addColorStop(.48,color+'af');ramp.addColorStop(.92,color+'00');
      g.fillStyle=ramp;
      g.fillRect(x,y-7,2,span+7);
      pixel(g,x,y-2+Math.sin(x)*2,1,seed%5+1,hot?'#ffbf63':'#a4ecff');
    }
    wash(g,cx,streams[19].y+165,86,76,hot?'#fd4d1c42':'#6bd9ff47');
  }
  g.restore();
}

export function drawVents(g,b,land,time,reduced){
  for(const {cx,kind,streams} of land.rifts.falls){
    if(cx<b.x-60||cx>b.x+b.width+60||b.y>98||b.y+b.height< -340)continue;
    g.save();
    const hot=kind===2,t=reduced?0:time;
    const palette=hot?['#ff8c22','#ffda6b']:['#3fc4df','#b9fcff'];
    wash(g,cx,streams[19].y+62,99,147,hot?'#fb441364':'#42beff59');
    for(const {x,y,span,seed} of streams){
      for(let j=0;j<4;j++){
        const f=(seed+t*(hot ? .47 : .83)+j*.25)%1;
        const u=dropFraction(f);
        g.globalAlpha=.95*(1-u)**1.8;
        pixel(g,x+u*4*Math.sin(seed),y+u*span,1+seed%2,3+f*19,palette[j%2]);
      }
    }
    g.restore();
  }
  if(reduced)return;
  g.save();
  for(const {x,y,seed,kind} of land.rifts.vents){
    if(x<b.x-50||y<b.y-16||x>b.x+b.width+50||y>b.y+b.height+60)continue;
    const t=(time*(.23+seed%1*.21)+seed)%1;
    const u=x+4*Math.sin(seed+t*5),v=y-t*(kind===0?5:34);
    g.globalAlpha=.64*Math.sin(t*Math.PI);
    if(seed%4<1)wash(g,x,y,39,15,glints[kind]+'88');
    pixel(g,u,v,kind===0?6:1.5,kind===0?1:2,kind===2?'#ffe18a':glints[kind]);
  }
  g.restore();
}
